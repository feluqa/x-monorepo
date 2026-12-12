package node

import (
	"bytes"
	"encoding/json"
	"errors"

	"feluqa.com/panel/request"
)

// Method is a component operation with typed JSON arguments and a write policy.
type Method struct {
	write bool
	run   func(*request.Ctx, json.RawMessage) (MethodResponse, error)
}

// MethodResponse carries a result and optional changes to the enclosing form.
type MethodResponse struct {
	Result any            `json:"result"`
	State  map[string]any `json:"state,omitempty"`
}

// ReadMethod declares a method that reads data without modifying form state.
func ReadMethod[A, R any](fn func(*request.Ctx, A) (R, error)) Method {
	return method(false, func(ctx *request.Ctx, args A) (MethodResponse, error) {
		value, err := fn(ctx, args)
		return MethodResponse{Result: value}, err
	})
}

// WriteMethod declares an operation that may write. State keys address
// fields of the enclosing form. The handler authorizes durable writes.
func WriteMethod[A, R any](fn func(*request.Ctx, A) (R, map[string]any, error)) Method {
	return method(true, func(ctx *request.Ctx, args A) (MethodResponse, error) {
		value, state, err := fn(ctx, args)
		return MethodResponse{Result: value, State: state}, err
	})
}

func method[A any](write bool, fn func(*request.Ctx, A) (MethodResponse, error)) Method {
	return Method{write: write, run: func(ctx *request.Ctx, raw json.RawMessage) (MethodResponse, error) {
		raw = bytes.TrimSpace(raw)
		var args A
		if len(raw) == 0 || raw[0] != '{' || !json.Valid(raw) {
			return MethodResponse{}, request.Unprocessable("Component arguments must be a JSON object.")
		}
		decoder := json.NewDecoder(bytes.NewReader(raw))
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&args); err != nil {
			return MethodResponse{}, request.Unprocessable("Component arguments do not match the method.")
		}
		return fn(ctx, args)
	}}
}

// Valid reports whether the operation has a handler.
func (m Method) Valid() bool { return m.run != nil }

// Writes reports whether this method can change state.
func (m Method) Writes() bool { return m.write }

// Call executes the operation after decoding its arguments.
func (m Method) Call(ctx *request.Ctx, args json.RawMessage) (MethodResponse, error) {
	if m.run == nil {
		return MethodResponse{}, errors.New("panel: component method has no handler")
	}
	return m.run(ctx, args)
}
