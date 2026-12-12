package delivery

import (
	"encoding/json"
	"net/http"
	"strings"

	formsview "feluqa.com/panel/dsl/forms"
	"feluqa.com/panel/dsl/node"
	"feluqa.com/panel/dsl/wire"
	"feluqa.com/panel/internal/httpkit"
	"feluqa.com/panel/page"
	"feluqa.com/panel/request"
	"go.laravel.com/web"
)

// ComponentMethodBodyLimit is the bound used by the router before middleware.
const ComponentMethodBodyLimit = 512 << 10

type methodRequest struct {
	Component []string        `json:"component"`
	Method    string          `json:"method"`
	Arguments json.RawMessage `json:"arguments"`
}

func (p *Server) componentMethod(r *web.Request, path string) *web.Response {
	if r.Method != http.MethodPost {
		return nil
	}
	page, params := FindPage(p.Services.Pages(), path)
	if page == nil {
		return nil
	}
	if _, inertia := r.Header[http.CanonicalHeaderKey("X-Inertia")]; inertia {
		return httpkit.JSONStatus(http.StatusBadRequest, "Component methods expect JSON requests.")
	}
	if denied := p.denyGuest(r, page, true); denied != nil {
		return denied
	}
	if !r.IsJSON() {
		return httpkit.JSONStatus(http.StatusUnsupportedMediaType, "Component methods expect a JSON body.")
	}
	input, err := r.JSON[methodRequest]()
	if err != nil {
		return ErrorResponse(err)
	}
	if len(input.Component) < 3 || len(input.Component) > 32 || !validMethodName(input.Method) {
		return httpkit.JSONStatus(http.StatusUnprocessableEntity, "Invalid component address or method.")
	}
	for _, segment := range input.Component {
		if !validMethodName(segment) {
			return httpkit.JSONStatus(http.StatusUnprocessableEntity, "Invalid component address.")
		}
	}
	res, err := p.resolve(r, page, params)
	if err != nil {
		return ErrorResponse(err)
	}
	c := &endpointCtx{panel: p, r: r, res: res}
	method, field := c.resolveComponentMethod(input.Component, input.Method)
	if !method.Valid() {
		return httpkit.JSONStatus(http.StatusNotFound, "Component method not found.")
	}
	if method.Writes() && field != nil && !field.CoreState().ComponentWritesAllowed(c.ctx()) {
		return httpkit.JSONStatus(http.StatusForbidden, "This component does not accept writes.")
	}
	value, err := method.Call(c.ctx(), input.Arguments)
	if err != nil {
		return ErrorResponse(err)
	}
	body := map[string]any{"result": value.Result}
	if len(value.State) > 0 {
		body["state"] = value.State
	}
	materialized, err := wire.Materialize(c.ctx(), body)
	if err != nil {
		return ErrorResponse(err)
	}
	return web.JSON(materialized)
}

func validMethodName(name string) bool { return len(name) <= 256 && strings.TrimSpace(name) != "" }

func (c *endpointCtx) resolveComponentMethod(address []string, name string) (node.Method, formsview.Field) {
	switch address[0] {
	case "form":
		form, ok := c.res.s.ReachableForm(c.ctx(), address[1])
		if !ok {
			break
		}
		component := findMethodComponent(form.IncludedChildren(), address[2:])
		if field, ok := component.(formsview.Field); ok {
			return c.fieldMethod(field, name), field
		}
		if region, ok := component.(*page.LiveRegion); ok && name == "render" {
			return node.ReadMethod(func(ctx *request.Ctx, args dependencyArguments) (any, error) {
				nodes, err := region.RenderWith(ctx, args.Deps)
				return map[string]any{"nodes": nodes}, err
			}), nil
		}
	case "table":
		if len(address) != 3 || name != "options" {
			break
		}
		table, ok := c.res.s.ReachableTable(c.ctx(), address[1])
		if ok {
			if field := table.FindQueryableSelectFilter(address[2]); field != nil {
				return c.fieldMethod(field, name), field
			}
		}
	}
	return node.Method{}, nil
}

func findMethodComponent(nodes []any, path []string) any {
	for _, item := range nodes {
		if !wire.Includes(nil, item) {
			continue
		}
		switch item := item.(type) {
		case formsview.Field:
			if item.FieldName() != path[0] {
				continue
			}
			if len(path) == 1 {
				return item
			}
			if child := findMethodComponent(item.CoreState().ChildFields(), path[1:]); child != nil {
				return child
			}
		case *page.LiveRegion:
			if len(path) == 1 && item.Name() == path[0] {
				return item
			}
		default:
			if child := findMethodComponent(formsview.Children(item), path); child != nil {
				return child
			}
		}
	}
	return nil
}
