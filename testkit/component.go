package testkit

import "net/http"

// CallComponent sends one JSON method request to the current page.
func (p *Page) CallComponent(path []string, method string, args Bag) *Response {
	if args == nil {
		args = Bag{}
	}
	return p.visit.http.send(http.MethodPost, p.URL(), Bag{
		"component": path, "method": method, "arguments": args,
	}, http.Header{"Accept": {"application/json"}})
}
