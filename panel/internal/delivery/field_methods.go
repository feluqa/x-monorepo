package delivery

import (
	formsview "feluqa.com/panel/dsl/forms"
	"feluqa.com/panel/dsl/node"
	"feluqa.com/panel/request"
)

type dependencyArguments struct {
	Deps map[string]any `json:"deps"`
}

type optionArguments struct {
	dependencyArguments
	Search *string   `json:"search"`
	Value  *string   `json:"value"`
	Values *[]string `json:"values"`
}

func (a optionArguments) input() (map[string]any, error) {
	out := map[string]any{"deps": a.Deps}
	count := 0
	if a.Search != nil {
		if len(*a.Search) > 1024 {
			return nil, request.Unprocessable("The search exceeds 1024 bytes.")
		}
		out["search"] = *a.Search
		count++
	}
	if a.Value != nil {
		out["value"] = *a.Value
		count++
	}
	if a.Values != nil {
		if len(*a.Values) > 100 {
			return nil, request.Unprocessable("Supply at most 100 choice keys.")
		}
		values := make([]any, len(*a.Values))
		for i, value := range *a.Values {
			values[i] = value
		}
		out["values"] = values
		count++
	}
	if count > 1 {
		return nil, request.Unprocessable("Supply only one choice lookup mode.")
	}
	return out, nil
}

type createArguments struct {
	dependencyArguments
	Input map[string]any `json:"input"`
}

func (c *endpointCtx) fieldMethod(field formsview.Field, name string) node.Method {
	if method := field.CoreState().ComponentMethod(name); method.Valid() {
		return method
	}
	switch field := field.(type) {
	case *formsview.SelectField:
		switch {
		case name == "options" && field.SearchClosure() != nil:
			return node.ReadMethod(func(ctx *request.Ctx, args optionArguments) (any, error) {
				input, err := args.input()
				if err != nil {
					return nil, err
				}
				return respondOptions(ctx, field, input)
			})
		case name == "create" && field.CreateClosure() != nil:
			return node.WriteMethod(func(_ *request.Ctx, args createArguments) (any, map[string]any, error) {
				result, err := c.createSelect(field, args.Input)
				return result, nil, err
			})
		}
	case *formsview.RelationField:
		switch {
		case name == "options" && field.QueryClosure() != nil:
			return node.ReadMethod(func(_ *request.Ctx, args optionArguments) (any, error) {
				if args.Values != nil {
					return nil, request.Unprocessable("This relation accepts one choice key.")
				}
				input, err := args.input()
				if err != nil {
					return nil, err
				}
				return c.relationOptions(field, input)
			})
		case name == "create" && field.CreateClosure() != nil:
			return node.WriteMethod(func(_ *request.Ctx, args createArguments) (any, map[string]any, error) {
				result, err := c.createRelation(field, args)
				return result, nil, err
			})
		}
	case *formsview.DaterangeField:
		if name == "ranges" && field.RangesFn != nil {
			return node.ReadMethod(func(ctx *request.Ctx, args dependencyArguments) (any, error) {
				ranges, err := field.RangesWith(ctx, args.Deps)
				return map[string]any{"ranges": ranges}, err
			})
		}
	}
	return node.Method{}
}
