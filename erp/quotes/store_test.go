package quotes

import (
	"errors"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/db/sqlite"
)

func TestQuoteTransaction(t *testing.T) {
	ctx := t.Context()
	pool, _, err := sqlite.Driver.Open(db.Config{URL: "sqlite::memory:"})
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	store := NewStore(pool)
	if err := store.Migrate(ctx); err != nil {
		t.Fatal(err)
	}
	if _, err := pool.ExecContext(ctx, `INSERT INTO erp_quote_accounts VALUES
		('one','personal','person','One'), ('two','personal','person','Two')`); err != nil {
		t.Fatal(err)
	}

	actor := Actor{Tenant: "one", ID: "tester", CanWrite: true}
	in := Input{CustomerType: "person", Account: "personal", Lines: []Line{{Product: "Desk", Quantity: 1}}}
	quote, err := store.Save(ctx, actor, "", "first", in)
	if err != nil {
		t.Fatal(err)
	}
	if again, err := store.Save(ctx, actor, "", "first", in); err != nil || again != quote {
		t.Fatalf("replay returned %q, %v, expected %q", again, err, quote)
	}
	var firstLine string
	if err := pool.QueryRowContext(ctx, `SELECT id FROM erp_quote_lines WHERE quote_id = ?`, quote).Scan(&firstLine); err != nil {
		t.Fatal(err)
	}
	other := actor
	other.Tenant = "two"
	otherQuote, err := store.Save(ctx, other, "", "second", in)
	if err != nil {
		t.Fatal(err)
	}
	var foreignLine string
	if err := pool.QueryRowContext(ctx, `SELECT id FROM erp_quote_lines WHERE quote_id = ?`, otherQuote).Scan(&foreignLine); err != nil {
		t.Fatal(err)
	}

	bad := in
	bad.Lines = []Line{{ID: firstLine, Product: "Must roll back", Quantity: 2}, {ID: foreignLine, Product: "Wrong tenant", Quantity: 1}}
	if _, err := store.Save(ctx, actor, quote, "failed", bad); !errors.Is(err, ErrNotFound) {
		t.Fatalf("foreign child: %v", err)
	}
	var product string
	if err := pool.QueryRowContext(ctx, `SELECT product FROM erp_quote_lines WHERE id = ?`, firstLine).Scan(&product); err != nil || product != "Desk" {
		t.Fatalf("first write was not rolled back: %q, %v", product, err)
	}
	if _, err := store.Save(ctx, other, quote, "foreign", in); !errors.Is(err, ErrNotFound) {
		t.Fatalf("foreign quote: %v", err)
	}
	if _, err := store.Save(ctx, Actor{Tenant: "one", ID: "agent", Agent: true, CanWrite: true}, "", "agent", in); !errors.Is(err, ErrDenied) {
		t.Fatalf("unapproved agent: %v", err)
	}

	update := in
	update.Lines = []Line{{ID: firstLine, Product: "Chair", Quantity: 3}}
	if _, err := store.Save(ctx, actor, quote, "failed", update); err != nil {
		t.Fatal(err)
	}
	if _, err := store.Save(ctx, actor, quote, "first", update); !errors.Is(err, ErrConflict) {
		t.Fatalf("conflicting replay: %v", err)
	}
	for _, table := range []string{"erp_quotes", "erp_quote_audit", "erp_quote_outbox", "erp_quote_requests"} {
		var got int
		want := 3
		if table == "erp_quotes" {
			want = 2
		}
		if err := pool.QueryRowContext(ctx, "SELECT count(*) FROM "+table).Scan(&got); err != nil || got != want {
			t.Errorf("%s: count %d want %d, err %v", table, got, want, err)
		}
	}
}
