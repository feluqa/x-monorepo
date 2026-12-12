// Package migrations registers schema changes owned by this application.
package migrations

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/schema"
)

// All lists application migrations in the order they should run.
var All = []db.Migration{
	{Name: "2026_01_01_000000_create_notes_table", Run: createNotesTable},
}

func createNotesTable(ctx context.Context) error {
	return schema.Create(ctx, "notes", func(table *schema.Blueprint) {
		table.ID()
		table.String("title")
		table.Text("body")
		table.Timestamps()
	})
}
