package quotes

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
)

var (
	ErrDenied   = errors.New("quote operation is not permitted")
	ErrInvalid  = errors.New("invalid quote input")
	ErrNotFound = errors.New("quote or quote line not found")
	ErrConflict = errors.New("idempotency key was already used for another request")
)

// Actor is resolved by the host from authenticated identity and tenant context.
type Actor struct {
	Tenant   string
	ID       string
	CanWrite bool
	Agent    bool
	Approved bool
}

type Line struct {
	ID       string `json:"id,omitempty"`
	Product  string `json:"product"`
	Quantity int    `json:"quantity"`
}

type Input struct {
	CustomerType string  `json:"customer_type"`
	Company      *string `json:"company"`
	Account      string  `json:"account"`
	Lines        []Line  `json:"lines"`
}

type Store struct{ db *sql.DB }

func NewStore(db *sql.DB) *Store { return &Store{db: db} }

// Save creates or replaces an authorized quote. The idempotency key names one
// operation for the actor within the tenant. Audit and outbox rows commit with
// the quote. External delivery can read the outbox after commit.
func (s *Store) Save(ctx context.Context, actor Actor, quoteID, key string, in Input) (string, error) {
	if actor.Tenant == "" || actor.ID == "" || !actor.CanWrite || (actor.Agent && !actor.Approved) {
		return "", ErrDenied
	}
	if err := validateInput(key, &in); err != nil {
		return "", err
	}

	request, err := json.Marshal(struct {
		Quote string
		Input Input
	}{quoteID, in})
	if err != nil {
		return "", err
	}
	hash := fmt.Sprintf("%x", sha256.Sum256(request))
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()

	result, err := tx.ExecContext(ctx, `INSERT INTO erp_quote_requests (tenant, actor, request_key, fingerprint, quote_id)
		VALUES (?, ?, ?, ?, '') ON CONFLICT (tenant, actor, request_key) DO NOTHING`, actor.Tenant, actor.ID, key, hash)
	if err != nil {
		return "", err
	}
	n, err := result.RowsAffected()
	if err != nil {
		return "", err
	}
	if n == 0 {
		var previousHash, previousID string
		err := tx.QueryRowContext(ctx, `SELECT fingerprint, quote_id FROM erp_quote_requests
			WHERE tenant = ? AND actor = ? AND request_key = ?`, actor.Tenant, actor.ID, key).Scan(&previousHash, &previousID)
		if err != nil {
			return "", err
		}
		if previousHash != hash {
			return "", ErrConflict
		}
		return previousID, nil
	}
	var account string
	err = tx.QueryRowContext(ctx, `SELECT id FROM erp_quote_accounts WHERE tenant = ? AND id = ? AND customer_type = ?`,
		actor.Tenant, in.Account, in.CustomerType).Scan(&account)
	if errors.Is(err, sql.ErrNoRows) {
		return "", fmt.Errorf("%w: account", ErrInvalid)
	}
	if err != nil {
		return "", err
	}

	action := "update"
	if quoteID == "" {
		action, quoteID = "create", rand.Text()
		_, err = tx.ExecContext(ctx, `INSERT INTO erp_quotes (tenant, id, customer_type, company, account) VALUES (?, ?, ?, ?, ?)`,
			actor.Tenant, quoteID, in.CustomerType, in.Company, in.Account)
	} else {
		result, err = tx.ExecContext(ctx, `UPDATE erp_quotes SET customer_type = ?, company = ?, account = ?
			WHERE tenant = ? AND id = ?`, in.CustomerType, in.Company, in.Account, actor.Tenant, quoteID)
		if err == nil {
			err = affectedOne(result)
		}
	}
	if err != nil {
		return "", err
	}
	if err := replaceLines(ctx, tx, actor.Tenant, quoteID, in.Lines); err != nil {
		return "", err
	}

	eventID := rand.Text()
	if _, err := tx.ExecContext(ctx, `INSERT INTO erp_quote_audit (id, tenant, quote_id, actor, action)
		VALUES (?, ?, ?, ?, ?)`, eventID, actor.Tenant, quoteID, actor.ID, action); err != nil {
		return "", err
	}
	if _, err := tx.ExecContext(ctx, `INSERT INTO erp_quote_outbox (id, tenant, quote_id, topic)
		VALUES (?, ?, ?, ?)`, eventID, actor.Tenant, quoteID, "quote."+action); err != nil {
		return "", err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE erp_quote_requests SET quote_id = ?
		WHERE tenant = ? AND actor = ? AND request_key = ?`, quoteID, actor.Tenant, actor.ID, key); err != nil {
		return "", err
	}
	if err := tx.Commit(); err != nil {
		return "", err
	}
	return quoteID, nil
}

func validateInput(key string, in *Input) error {
	if key == "" || len(key) > 128 || in.Account == "" || len(in.Account) > 128 || len(in.Lines) == 0 || len(in.Lines) > 100 {
		return ErrInvalid
	}
	switch in.CustomerType {
	case "person":
		in.Company = nil
	case "business":
		if in.Company == nil {
			return ErrInvalid
		}
		name := strings.TrimSpace(*in.Company)
		if name == "" || len(name) > 250 {
			return ErrInvalid
		}
		in.Company = &name
	default:
		return ErrInvalid
	}
	seen := make(map[string]bool, len(in.Lines))
	for _, line := range in.Lines {
		if strings.TrimSpace(line.Product) == "" || len(line.Product) > 250 || line.Quantity < 1 || len(line.ID) > 128 ||
			(line.ID != "" && seen[line.ID]) {
			return ErrInvalid
		}
		seen[line.ID] = true
	}
	return nil
}

func replaceLines(ctx context.Context, tx *sql.Tx, tenant, quote string, lines []Line) error {
	rows, err := tx.QueryContext(ctx, `SELECT id FROM erp_quote_lines WHERE tenant = ? AND quote_id = ?`, tenant, quote)
	if err != nil {
		return err
	}
	defer rows.Close()
	existing := map[string]bool{}
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return err
		}
		existing[id] = true
	}
	if err := rows.Err(); err != nil {
		return err
	}
	if err := rows.Close(); err != nil {
		return err
	}

	for position, line := range lines {
		if line.ID == "" {
			_, err = tx.ExecContext(ctx, `INSERT INTO erp_quote_lines (tenant, quote_id, id, product, quantity, position)
				VALUES (?, ?, ?, ?, ?, ?)`, tenant, quote, rand.Text(), line.Product, line.Quantity, position)
		} else {
			if !existing[line.ID] {
				return ErrNotFound
			}
			delete(existing, line.ID)
			_, err = tx.ExecContext(ctx, `UPDATE erp_quote_lines SET product = ?, quantity = ?, position = ?
				WHERE tenant = ? AND quote_id = ? AND id = ?`, line.Product, line.Quantity, position, tenant, quote, line.ID)
		}
		if err != nil {
			return err
		}
	}
	for id := range existing {
		if _, err := tx.ExecContext(ctx, `DELETE FROM erp_quote_lines WHERE tenant = ? AND quote_id = ? AND id = ?`, tenant, quote, id); err != nil {
			return err
		}
	}
	return nil
}

func affectedOne(result sql.Result) error {
	n, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if n != 1 {
		return ErrNotFound
	}
	return nil
}
