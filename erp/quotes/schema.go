package quotes

import "context"

// Migrate installs the reference SQLite schema. Apply it before opening quote routes.
func (s *Store) Migrate(ctx context.Context) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	for _, ddl := range schema {
		if _, err := tx.ExecContext(ctx, ddl); err != nil {
			return err
		}
	}
	return tx.Commit()
}

var schema = []string{
	`CREATE TABLE IF NOT EXISTS erp_quote_accounts (
		tenant TEXT NOT NULL, id TEXT NOT NULL, customer_type TEXT NOT NULL, name TEXT NOT NULL,
		PRIMARY KEY (tenant, id)
	)`,
	`CREATE TABLE IF NOT EXISTS erp_quotes (
		tenant TEXT NOT NULL, id TEXT NOT NULL, customer_type TEXT NOT NULL, company TEXT, account TEXT NOT NULL,
		PRIMARY KEY (tenant, id), FOREIGN KEY (tenant, account) REFERENCES erp_quote_accounts (tenant, id)
	)`,
	`CREATE TABLE IF NOT EXISTS erp_quote_lines (
		tenant TEXT NOT NULL, quote_id TEXT NOT NULL, id TEXT NOT NULL,
		product TEXT NOT NULL, quantity INTEGER NOT NULL CHECK (quantity > 0), position INTEGER NOT NULL,
		PRIMARY KEY (tenant, quote_id, id), FOREIGN KEY (tenant, quote_id) REFERENCES erp_quotes (tenant, id)
	)`,
	`CREATE TABLE IF NOT EXISTS erp_quote_requests (
		tenant TEXT NOT NULL, actor TEXT NOT NULL, request_key TEXT NOT NULL, fingerprint TEXT NOT NULL,
		quote_id TEXT NOT NULL, PRIMARY KEY (tenant, actor, request_key)
	)`,
	`CREATE TABLE IF NOT EXISTS erp_quote_audit (
		id TEXT PRIMARY KEY, tenant TEXT NOT NULL, quote_id TEXT NOT NULL, actor TEXT NOT NULL,
		action TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
	)`,
	`CREATE TABLE IF NOT EXISTS erp_quote_outbox (
		id TEXT PRIMARY KEY, tenant TEXT NOT NULL, quote_id TEXT NOT NULL, topic TEXT NOT NULL,
		created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, published_at TEXT
	)`,
}
