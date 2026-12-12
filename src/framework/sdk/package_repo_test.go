package sdk

import (
	"encoding/json"
	"testing"
)

func TestPackageRepositories(t *testing.T) {
	const primary = `{"type":"git","url":"https://github.com/feluqa/example"}`
	for _, tc := range []struct {
		name, manifest string
		valid          bool
	}{
		{"omitted", `{}`, true},
		{"mirrors on other hosts", `{"repo":` + primary + `,"mirrors":[{"type":"git","url":"https://gitlab.com/group/subgroup/example"},{"type":"git","url":"ssh://git@gitea.example.org:2222/feluqa/example.git"}]}`, true},
		{"mirror without primary", `{"mirrors":[` + primary + `]}`, false},
		{"duplicate URL", `{"repo":` + primary + `,"mirrors":[` + primary + `]}`, false},
		{"string destination", `{"repo":"feluqa/example"}`, false},
		{"command transport", `{"repo":{"type":"git","url":"ext::example"}}`, false},
		{"inline credentials", `{"repo":{"type":"git","url":"https://user:password@git.example.org/feluqa/example"}}`, false},
		{"missing repository path", `{"repo":{"type":"git","url":"https://git.example.org/"}}`, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			var repos PackageRepositories
			err := json.Unmarshal([]byte(tc.manifest), &repos)
			if err == nil {
				err = repos.Validate()
			}
			if (err == nil) != tc.valid {
				t.Fatalf("Validate() = %v, want valid = %t", err, tc.valid)
			}
		})
	}
}
