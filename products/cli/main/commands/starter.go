package commands

import (
	"archive/zip"
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

const repository = "feluqa/x-monorepo"
const starterAsset = "feluqa-starter.zip"

var starterTag = regexp.MustCompile(`^starter/v[0-9]+\.[0-9]+\.[0-9]+$`)

const maxArchive = 32 << 20
const maxProject = 128 << 20

var projectName = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$`)

func create(ctx context.Context, name, kind string, out io.Writer) error {
	if !projectName.MatchString(name) || !filepath.IsLocal(name) {
		return fmt.Errorf("invalid project name %q", name)
	}
	if _, err := os.Lstat(name); !os.IsNotExist(err) {
		if err != nil {
			return err
		}
		return fmt.Errorf("directory %q already exists", name)
	}
	client := &http.Client{Timeout: 90 * time.Second}
	tag, err := latestStarter(ctx, client, "https://api.github.com/repos/"+repository)
	if err != nil {
		return err
	}
	fmt.Fprintf(out, "Downloading Feluqa %s starter %s\n", kind, strings.TrimPrefix(tag, "starter/"))
	body, err := fetch(ctx, client, "https://github.com/"+repository+"/releases/download/"+url.PathEscape(tag)+"/"+starterAsset, maxArchive)
	if err != nil {
		return err
	}
	archive, err := zip.NewReader(bytes.NewReader(body), int64(len(body)))
	if err != nil {
		return fmt.Errorf("read starter archive: %w", err)
	}
	if err := os.Mkdir(name, 0o755); err != nil {
		return err
	}
	if err := extract(name, kind, archive); err != nil {
		return fmt.Errorf("extract starter into %q (directory may be incomplete): %w", name, err)
	}
	fmt.Fprintf(out, "\nApplication ready\n  cd %s\n", name)
	if kind == "cli" {
		fmt.Fprintln(out, "  go mod tidy")
		fmt.Fprintln(out, "  go run . list")
	} else if kind == "html" {
		fmt.Fprintln(out, "  npm install\n  npm run dev")
	} else {
		fmt.Fprintln(out, "  go mod tidy\n  go run . key:generate\n  go run . migrate\n  go run .")
	}
	return nil
}

// latestStarter scans the release list because the repository hosts several modules.
func latestStarter(ctx context.Context, client *http.Client, api string) (string, error) {
	for page := 1; page <= 20; page++ {
		body, err := fetch(ctx, client, fmt.Sprintf("%s/releases?per_page=100&page=%d", api, page), 8<<20)
		if err != nil {
			return "", fmt.Errorf("resolve stable starter release: %w", err)
		}
		var releases []struct {
			Tag        string `json:"tag_name"`
			Draft      bool   `json:"draft"`
			Prerelease bool   `json:"prerelease"`
			Assets     []struct {
				Name string `json:"name"`
			} `json:"assets"`
		}
		if err := json.Unmarshal(body, &releases); err != nil {
			return "", fmt.Errorf("read starter releases: %w", err)
		}
		for _, release := range releases {
			if release.Draft || release.Prerelease || !starterTag.MatchString(release.Tag) {
				continue
			}
			for _, asset := range release.Assets {
				if asset.Name == starterAsset {
					return release.Tag, nil
				}
			}
		}
		if len(releases) < 100 {
			break
		}
	}
	return "", fmt.Errorf("no stable starter release contains %s", starterAsset)
}

func fetch(ctx context.Context, client *http.Client, address string, limit int64) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, address, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "Feluqa CLI")
	res, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("GitHub returned %s", res.Status)
	}
	body, err := io.ReadAll(io.LimitReader(res.Body, limit+1))
	if err != nil {
		return nil, err
	}
	if int64(len(body)) > limit {
		return nil, fmt.Errorf("response exceeds %d bytes", limit)
	}
	return body, nil
}

func extract(destination, kind string, archive *zip.Reader) error {
	root, err := os.OpenRoot(destination)
	if err != nil {
		return err
	}
	defer root.Close()
	var total uint64
	var prefix string
	kit := "web-app"
	switch kind {
	case "web":
		kit = "web-app"
	case "cli":
		kit = "cli-app"
	case "html":
		kit = "html-app"
	default:
		return fmt.Errorf("unknown starter kind %q", kind)
	}
	for _, entry := range archive.File {
		name := strings.TrimSuffix(entry.Name, "/")
		if !fs.ValidPath(name) || strings.ContainsAny(name, `\:`) {
			return fmt.Errorf("unsafe archive path %q", entry.Name)
		}
		top, rest, nested := strings.Cut(name, "/")
		if prefix == "" {
			prefix = top
		}
		if top != prefix {
			return fmt.Errorf("archive has multiple top-level entries")
		}
		if !nested && entry.Mode().IsDir() {
			continue
		}
		if !nested || !filepath.IsLocal(filepath.FromSlash(rest)) {
			return fmt.Errorf("invalid starter path %q", entry.Name)
		}
		kitPrefix := kit + "/"
		if !strings.HasPrefix(rest, kitPrefix) {
			continue
		}
		rest = strings.TrimPrefix(rest, kitPrefix)
		if rest == "" {
			continue
		}
		path := filepath.FromSlash(rest)
		if entry.Mode().IsDir() {
			if err := root.MkdirAll(path, 0o755); err != nil {
				return err
			}
			continue
		}
		if !entry.Mode().IsRegular() || entry.UncompressedSize64 > maxProject-total {
			return fmt.Errorf("unsupported or oversized archive file %q", entry.Name)
		}
		total += entry.UncompressedSize64
		if err := writeEntry(root, path, entry); err != nil {
			return err
		}
	}
	marker := "go.mod"
	if kind == "html" {
		marker = "package.json"
	}
	_, err = root.Stat(marker)
	return err
}

func writeEntry(root *os.Root, path string, entry *zip.File) error {
	input, err := entry.Open()
	if err != nil {
		return err
	}
	defer input.Close()
	if err := root.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	output, err := root.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o644|entry.Mode().Perm()&0o111)
	if err != nil {
		return err
	}
	_, err = io.Copy(output, input)
	closeErr := output.Close()
	if err != nil {
		return err
	}
	return closeErr
}
