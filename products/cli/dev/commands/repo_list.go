package commands

import (
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"

	"feluqa.com/console"
	"feluqa.com/sdk"
)

type repoList struct {
	root string
}

func (*repoList) Name() string { return "repo:list" }
func (*repoList) Description() string {
	return "List primary and mirror Git destinations for monorepo releases."
}
func (cmd *repoList) Flags(flags *flag.FlagSet) {
	flags.StringVar(&cmd.root, "root", ".", "Path within the monorepo")
}
func (cmd *repoList) Run(ctx context.Context, out *console.Console) error {
	if len(out.Args) != 0 {
		return console.Usagef("repo:list takes no arguments")
	}
	top, err := exec.CommandContext(ctx, "git", "-C", cmd.root, "rev-parse", "--show-toplevel").Output()
	if err != nil {
		return fmt.Errorf("find the monorepo root: %w", err)
	}
	root := strings.TrimRight(string(top), "\r\n")
	files, err := exec.CommandContext(ctx, "git", "-C", root, "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--deduplicate", "--", ":(glob)**/package.json").Output()
	if err != nil {
		return fmt.Errorf("find package manifests: %w", err)
	}

	destinations := make(map[string]string)
	var rows []string
	for _, file := range strings.Split(string(files), "\x00") {
		if file == "" {
			continue
		}
		if strings.Contains("/"+file, "/vendor/") || strings.Contains("/"+file, "/node_modules/") {
			continue
		}
		path := filepath.Join(root, filepath.FromSlash(file))
		info, err := os.Lstat(path)
		if os.IsNotExist(err) {
			continue // A tracked manifest can be absent during a move.
		}
		if err != nil {
			return err
		}
		if !info.Mode().IsRegular() {
			continue
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		var metadata struct {
			Feluqa sdk.PackageRepositories
		}
		if err := json.Unmarshal(data, &metadata); err != nil {
			return fmt.Errorf("%s: %w", file, err)
		}
		if err := metadata.Feluqa.Validate(); err != nil {
			return fmt.Errorf("%s: %w", file, err)
		}
		if metadata.Feluqa.Repo.URL == "" {
			continue
		}
		dir := filepath.ToSlash(filepath.Dir(file))
		repos := append([]sdk.PackageRepo{metadata.Feluqa.Repo}, metadata.Feluqa.Mirrors...)
		for i, repo := range repos {
			if previous, exists := destinations[repo.URL]; exists {
				return fmt.Errorf("split destination %s is declared by both %s and %s", repo.URL, previous, dir)
			}
			destinations[repo.URL] = dir
			role := "mirror"
			if i == 0 {
				role = "primary"
			}
			rows = append(rows, dir+"\t"+role+"\t"+repo.URL+"\n")
		}
	}
	for _, row := range rows {
		if _, err := fmt.Fprint(out.Stdout(), row); err != nil {
			return err
		}
	}
	return nil
}
