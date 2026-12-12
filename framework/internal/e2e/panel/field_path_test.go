package panel_test

import formsview "feluqa.com/panel/dsl/forms"
import pagebuilder "feluqa.com/panel/page"
import "feluqa.com/panel/dsl/wire"
import "feluqa.com/panel/request"
import (
	"encoding/json"
	formspkg "feluqa.com/forms"
	"feluqa.com/testkit"
	"net/http"
	"strings"
	"testing"

	panelpkg "feluqa.com/panel"
)

// Two repeaters with a same-named field each answer for their own field:
// the client names a row field by its path, row index left out.
func TestAFieldEndpointFindsARepeaterRowFieldByItsPath(t *testing.T) {
	options := func(labels ...string) formsview.OptionsSearch {
		return func(*request.Ctx, formspkg.OptionLookup) ([]formspkg.Choice, error) {
			out := []formspkg.Choice{}
			for i, l := range labels {
				out = append(out, formspkg.Opt(i+1, l))
			}

			return out, nil
		}
	}
	panel := &panelpkg.Panel{Prefix: "/panel", AllowGuests: true, Pages: []*pagebuilder.Page{{
		Path: "post", Title: "Post",
		View: func(s *pagebuilder.PageBuilder, _ *pagebuilder.PageCtx) (wire.Node, error) {
			return s.Form("post",
				s.Select("products").Search(options("top")),
				s.Section(
					s.Repeater("grid").Fields(s.Select("products").Search(options("phone"))),
				),
				s.Repeater("extras").Fields(
					s.Select("products").Search(options("case")),
					s.Repeater("nested").Fields(s.Select("products").Search(options("cable"))),
				),
			), nil
		},
	}}}
	visit := testkit.New(t, install(t, panel).Client, "/panel").Page("post").AssertOK()
	for field, want := range map[string]string{
		"products":                    "top",
		"grid.products":               "phone",
		"extras.products":             "case",
		"extras.nested.products":      "cable",
		"extras.missing":              "",
		"products.not.a.real.path.at": "",
	} {
		address := append([]string{"form", "post"}, strings.Split(field, ".")...)
		res := visit.CallComponent(address, "options", nil)
		if want == "" {
			if res.Status != http.StatusNotFound {
				t.Errorf("%s: %d, want 404", field, res.Status)
			}

			continue
		}
		var body struct {
			Result struct {
				Options []struct{ Label string } `json:"options"`
			} `json:"result"`
		}
		if err := json.Unmarshal([]byte(res.Body), &body); err != nil || len(body.Result.Options) != 1 || body.Result.Options[0].Label != want {
			t.Errorf("%s: %d %s, want %s", field, res.Status, res.Body, want)
		}
	}
}
