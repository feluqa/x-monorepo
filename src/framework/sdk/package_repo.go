package sdk

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"strings"
)

// PackageRepo is a Git destination declared in a Feluqa package manifest.
type PackageRepo struct {
	Type string `json:"type"`
	URL  string `json:"url"`
}

// Valid reports whether repo declares a Git repository over HTTPS or SSH.
func (repo PackageRepo) Valid() bool {
	if repo.Type != "git" || strings.ContainsAny(repo.URL, " \t\r\n?#") {
		return false
	}
	u, err := url.Parse(repo.URL)
	if err != nil || u.Hostname() == "" || strings.Trim(u.Path, "/") == "" {
		return false
	}
	switch u.Scheme {
	case "https":
		return u.User == nil
	case "ssh":
		if u.User != nil {
			_, hasPassword := u.User.Password()
			return u.User.Username() != "" && !hasPassword
		}
		return true
	default:
		return false
	}
}

// UnmarshalJSON validates a declared repository destination.
func (repo *PackageRepo) UnmarshalJSON(data []byte) error {
	var raw struct {
		Type string `json:"type"`
		URL  string `json:"url"`
	}
	if err := json.Unmarshal(data, &raw); err != nil {
		return err
	}
	destination := PackageRepo(raw)
	if !destination.Valid() {
		return errors.New("expected a Git repository object with an HTTPS or SSH URL and no credentials other than an SSH user")
	}
	*repo = destination
	return nil
}

// PackageRepositories describes the primary split destination and optional
// mirrors for one Feluqa release unit.
type PackageRepositories struct {
	Repo    PackageRepo   `json:"repo,omitzero"`
	Mirrors []PackageRepo `json:"mirrors,omitempty"`
}

// Validate checks that mirrors have a primary destination and that each
// declared destination is valid and unique by URL.
func (repos PackageRepositories) Validate() error {
	if repos.Repo == (PackageRepo{}) {
		if len(repos.Mirrors) > 0 {
			return errors.New("feluqa.mirrors requires feluqa.repo")
		}
		return nil
	}
	if !repos.Repo.Valid() {
		return errors.New("invalid feluqa.repo")
	}
	seen := map[string]bool{repos.Repo.URL: true}
	for i, mirror := range repos.Mirrors {
		if !mirror.Valid() {
			return fmt.Errorf("invalid feluqa.mirrors[%d]", i)
		}
		if seen[mirror.URL] {
			return fmt.Errorf("duplicate Git destination %s", mirror.URL)
		}
		seen[mirror.URL] = true
	}
	return nil
}
