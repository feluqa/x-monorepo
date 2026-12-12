package commands

import (
	"io"
	"net/http"
	"strings"
	"testing"
)

type releasesTransport func(*http.Request) (*http.Response, error)

func (f releasesTransport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestLatestStarterSelectsItsPublishedAsset(t *testing.T) {
	client := &http.Client{Transport: releasesTransport(func(r *http.Request) (*http.Response, error) {
		if r.URL.Path != "/repos/feluqa/x-monorepo/releases" || r.URL.Query().Get("page") != "1" {
			t.Fatalf("unexpected release request: %s", r.URL)
		}
		body := `[
			{"tag_name":"framework/v1.0.0","assets":[{"name":"feluqa-starter.zip"}]},
			{"tag_name":"starter/v1.0.3","draft":true,"assets":[{"name":"feluqa-starter.zip"}]},
			{"tag_name":"starter/v1.0.2","prerelease":true,"assets":[{"name":"feluqa-starter.zip"}]},
			{"tag_name":"starter/v1.0.1","assets":[]},
			{"tag_name":"starter/v1.0.0","assets":[{"name":"feluqa-starter.zip"}]}
		]`
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(body))}, nil
	})}
	tag, err := latestStarter(t.Context(), client, "https://example.test/repos/feluqa/x-monorepo")
	if err != nil || tag != "starter/v1.0.0" {
		t.Fatalf("tag %q: %v", tag, err)
	}
}
