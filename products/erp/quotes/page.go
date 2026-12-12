package quotes

import (
	"crypto/rand"
	"errors"
	"net/http"

	"feluqa.com/actions"
	"feluqa.com/forms"
	actionview "feluqa.com/panel/dsl/actions"
	"feluqa.com/panel/dsl/wire"
	"feluqa.com/panel/page"
	"feluqa.com/panel/request"
	"feluqa.com/schemas"
)

type formInput struct {
	Input
	RequestKey string `json:"request_key"`
}

// Page exposes quote creation through the host's panel. actorFor must use
// authenticated request state. When the panel exposes MCP, it invokes the same
// typed handler and the same Store.Save authorization and transaction.
func (s *Store) Page(actorFor func(*request.Ctx) Actor) *page.Page {
	resolve := func(ctx *request.Ctx) Actor {
		if actorFor == nil {
			return Actor{}
		}
		return actorFor(ctx)
	}
	return &page.Page{
		Path: "quotes/new", Title: "New quote",
		Authorize: func(ctx *page.PageCtx) bool {
			actor := resolve(ctx.Ctx)
			return actor.Tenant != "" && actor.ID != "" && actor.CanWrite && (!actor.Agent || actor.Approved)
		},
		View: func(builder *page.PageBuilder, _ *page.PageCtx) (wire.Node, error) {
			business := schemas.CondEq("customer_type", "business")
			return builder.FormFor[formInput]("quote",
				builder.Select("customer_type").Label("Customer type").Required().Default("person").
					Options(forms.Opt("person", "Person"), forms.Opt("business", "Business")),
				builder.Text("company").Label("Company name").HiddenIf(schemas.CondNot(business)).
					OmitIf(schemas.CondNot(business)).RequiredIf(business),
				builder.Select("account").Label("Account").Required().DependsOn("customer_type").Search(
					func(ctx *request.Ctx, lookup forms.OptionLookup) ([]forms.Choice, error) {
						return s.accountChoices(ctx, resolve(ctx), lookup)
					}),
				builder.Repeater("lines").Label("Lines").Required().DefaultItems(1).MinItems(1).MaxItems(100).
					Fields(builder.Text("id").SetMeta("hidden", true), builder.Text("product").Required(),
						builder.Number("quantity").Required().Rules("integer", "min:1").Default(1)),
				builder.Text("request_key").Required().Default(rand.Text()).SetMeta("hidden", true),
				builder.Action("save").Label("Save quote").Submit("quote"),
			).OnSubmit(func(ctx *actionview.ActionCtx, in formInput) (actions.Outcome, error) {
				_, err := s.Save(ctx.Ctx, resolve(ctx.Ctx), "", in.RequestKey, in.Input)
				switch {
				case errors.Is(err, ErrInvalid):
					return nil, forms.Invalid(forms.ValidationErrors{"account": {"Check the quote details and account."}})
				case errors.Is(err, ErrDenied):
					return nil, &request.HTTPError{Status: http.StatusForbidden, Message: err.Error()}
				case errors.Is(err, ErrConflict):
					return nil, &request.HTTPError{Status: http.StatusConflict, Message: err.Error()}
				case err != nil:
					return nil, err
				}
				return actions.NewEffects().Notify("Quote saved").SetFormData(map[string]any{"request_key": rand.Text()}), nil
			}), nil
		},
	}
}

func (s *Store) accountChoices(ctx *request.Ctx, actor Actor, lookup forms.OptionLookup) ([]forms.Choice, error) {
	if actor.Tenant == "" || actor.ID == "" || !actor.CanWrite || (actor.Agent && !actor.Approved) {
		return nil, &request.HTTPError{Status: http.StatusForbidden, Message: ErrDenied.Error()}
	}
	kind := lookup.Deps["customer_type"]
	if kind != "person" && kind != "business" {
		return nil, nil
	}

	rows, err := s.db.QueryContext(ctx, `SELECT id, name FROM erp_quote_accounts
		WHERE tenant = ? AND customer_type = ? AND INSTR(LOWER(name), LOWER(?)) > 0
		ORDER BY name, id LIMIT 50`, actor.Tenant, kind, lookup.Search)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var choices []forms.Choice
	for rows.Next() {
		var id, name string
		if err := rows.Scan(&id, &name); err != nil {
			return nil, err
		}
		choices = append(choices, forms.Opt(id, name))
	}
	return choices, rows.Err()
}
