package commands

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"

	"feluqa.com/console"
)

const starterRepository = "feluqa/x-monorepo"
const starterTagPrefix = "starter/"
const starterDirectory = "starter-kits/web-app"
const starterKitsDirectory = "starter-kits"
const starterArtifact = "feluqa-starter.zip"

var stableStarterVersion = regexp.MustCompile(`^v?([0-9]+)\.([0-9]+)\.([0-9]+)$`)

type starterRootKey struct{}
type starterVersionKey struct{}
type starterPublishAuthorizationKey struct{}

type starterCheckCommand struct {
	root, version string
}

func (*starterCheckCommand) Name() string { return "starter:check" }
func (*starterCheckCommand) Description() string {
	return "Verify web, HTML, and console starter kits before release."
}
func (command *starterCheckCommand) Flags(flags *flag.FlagSet) {
	flags.StringVar(&command.root, "starter-root", os.Getenv("FELUQA_STARTER_ROOT"), "Path to starter-kits/web-app in the monorepo")
	flags.StringVar(&command.version, "version", "", "Stable starter release version")
}
func (command *starterCheckCommand) Run(ctx context.Context, out *console.Console) error {
	if len(out.Args) != 0 {
		return console.Usagef("starter:check takes no arguments")
	}
	ctx, err := withStarterReleaseOptions(ctx, command.root, command.version)
	if err != nil {
		return err
	}
	return checkStarterRelease(ctx, out.Stdout(), out.Stderr())
}

type starterReleaseCommand struct {
	root, version string
}

func (*starterReleaseCommand) Name() string { return "starter:release" }
func (*starterReleaseCommand) Description() string {
	return "Create a tagged GitHub release for feluqa/x-monorepo through its publication recipe."
}
func (command *starterReleaseCommand) Flags(flags *flag.FlagSet) {
	flags.StringVar(&command.root, "starter-root", os.Getenv("FELUQA_STARTER_ROOT"), "Path to starter-kits/web-app in the monorepo")
	flags.StringVar(&command.version, "version", "", "Stable starter release version")
}
func (command *starterReleaseCommand) Run(ctx context.Context, out *console.Console) error {
	if len(out.Args) != 0 {
		return console.Usagef("starter:release takes no arguments")
	}
	ctx, err := withStarterReleaseOptions(ctx, command.root, command.version)
	if err != nil {
		return err
	}
	return publishStarterRelease(ctx, out.Stdout(), out.Stderr())
}

func withStarterReleaseOptions(ctx context.Context, root, version string) (context.Context, error) {
	if _, ok := ctx.Value(starterRootKey{}).(string); !ok {
		root = strings.TrimSpace(root)
		if root == "" {
			return ctx, console.Usagef("set --starter-root or FELUQA_STARTER_ROOT to starter-kits/web-app in the monorepo")
		}
		absolute, err := filepath.Abs(root)
		if err != nil {
			return ctx, err
		}
		ctx = context.WithValue(ctx, starterRootKey{}, absolute)
	}
	if _, ok := ctx.Value(starterVersionKey{}).(string); !ok {
		if strings.TrimSpace(version) == "" {
			return ctx, console.Usagef("starter release requires --version, for example --version v0.1.0")
		}
		ctx = context.WithValue(ctx, starterVersionKey{}, version)
	}
	return ctx, nil
}

type starterModule struct {
	Module struct {
		Path string
	} `json:"Module"`
	Require []struct {
		Path    string
		Version string
	} `json:"Require"`
	Replace []struct {
		Old struct {
			Path string
		} `json:"Old"`
	} `json:"Replace"`
}

type starterPackage struct {
	PackageManager  string            `json:"packageManager"`
	Engines         map[string]string `json:"engines"`
	Scripts         map[string]string `json:"scripts"`
	Dependencies    map[string]string `json:"dependencies"`
	DevDependencies map[string]string `json:"devDependencies"`
}

func checkStarterRelease(ctx context.Context, stdout, stderr io.Writer) error {
	root, version, err := starterReleaseInputs(ctx)
	if err != nil {
		return err
	}
	steps := 21
	step := 0
	runStep := func(label, program string, args ...string) error {
		step++
		fmt.Fprintf(stdout, "\n[%d/%d] %s\n", step, steps, label)
		if err := runTool(ctx, program, args, []string{"GOWORK=off"}, root, stdout, stderr); err != nil {
			return fmt.Errorf("%s failed: %w", label, err)
		}
		return nil
	}

	fmt.Fprintf(stdout, "Starter: %s\nRelease: %s\n", root, version)
	fmt.Fprintf(stdout, "\n[%d/%d] Validate starter source and release metadata\n", step+1, steps)
	if err := validateStarterFiles(root); err != nil {
		return err
	}
	step++
	fmt.Fprintf(stdout, "\n[%d/%d] Verify clean main checkout and monorepo origin\n", step+1, steps)
	if err := validateStarterGit(root, version); err != nil {
		return err
	}
	step++
	fmt.Fprintf(stdout, "\n[%d/%d] Check GitHub CLI authentication and repository access\n", step+1, steps)
	if err := runTool(ctx, "gh", []string{"auth", "status", "--hostname", "github.com"}, nil, root, stdout, stderr); err != nil {
		return fmt.Errorf("GitHub authentication check failed; install gh and run 'gh auth login': %w", err)
	}
	if err := runTool(ctx, "gh", []string{"repo", "view", starterRepository, "--json", "nameWithOwner", "--jq", ".nameWithOwner"}, nil, root, stdout, stderr); err != nil {
		return fmt.Errorf("cannot access GitHub repository %s: %w", starterRepository, err)
	}
	step++
	if err := validateStarterToolchain(root, stdout); err != nil {
		return err
	}
	step++
	for _, command := range []struct {
		label   string
		program string
		args    []string
	}{
		{"Check Go module consistency", "go", []string{"mod", "tidy", "-diff"}},
		{"Download Go dependencies", "go", []string{"mod", "download"}},
		{"Build starter packages", "go", []string{"build", "./..."}},
		{"Vet starter packages", "go", []string{"vet", "./..."}},
		{"Run starter tests", "go", []string{"test", "./..."}},
		{"Install frontend dependencies from lockfile", "npm", []string{"ci"}},
		{"Audit frontend dependencies", "npm", []string{"audit", "--audit-level=high"}},
		{"Typecheck starter frontend", "npm", []string{"run", "typecheck"}},
		{"Build starter frontend", "npm", []string{"run", "build"}},
	} {
		if err := runStep(command.label, command.program, command.args...); err != nil {
			return err
		}
	}
	cliRoot := filepath.Join(filepath.Dir(root), "cli-app")
	for _, command := range []struct {
		label string
		args  []string
	}{
		{"Check console starter module consistency", []string{"mod", "tidy", "-diff"}},
		{"Download console starter dependencies", []string{"mod", "download"}},
		{"Build console starter packages", []string{"build", "./..."}},
		{"Vet console starter packages", []string{"vet", "./..."}},
		{"Run console starter tests", []string{"test", "./..."}},
	} {
		step++
		fmt.Fprintf(stdout, "\n[%d/%d] %s\n", step, steps, command.label)
		if err := runTool(ctx, "go", command.args, []string{"GOWORK=off"}, cliRoot, stdout, stderr); err != nil {
			return fmt.Errorf("%s failed: %w", command.label, err)
		}
	}
	htmlRoot := filepath.Join(filepath.Dir(root), "html-app")
	for _, command := range []struct {
		label string
		args  []string
	}{
		{"Install HTML app dependencies from lockfile", []string{"ci"}},
		{"Build HTML app", []string{"run", "build"}},
	} {
		step++
		fmt.Fprintf(stdout, "\n[%d/%d] %s\n", step, steps, command.label)
		if err := runTool(ctx, "npm", command.args, nil, htmlRoot, stdout, stderr); err != nil {
			return fmt.Errorf("%s failed: %w", command.label, err)
		}
	}
	step++
	fmt.Fprintf(stdout, "\n[%d/%d] Confirm verification left the release checkout clean\n", step, steps)
	status, err := runOutput(root, "git", "status", "--porcelain", "--untracked-files=all")
	if err != nil {
		return fmt.Errorf("check release worktree after verification: %w", err)
	}
	if strings.TrimSpace(string(status)) != "" {
		return errors.New("release checks changed tracked or untracked files; review and commit those changes before publishing")
	}
	if step != steps {
		return fmt.Errorf("starter release check has %d steps but completed %d", steps, step)
	}
	fmt.Fprintln(stdout, "\nAll starter release checks passed.")
	return nil
}

func starterReleaseInputs(ctx context.Context) (string, string, error) {
	root, _ := ctx.Value(starterRootKey{}).(string)
	version, _ := ctx.Value(starterVersionKey{}).(string)
	root = strings.TrimSpace(root)
	if root == "" {
		return "", "", errors.New("starter path is missing; set FELUQA_STARTER_ROOT")
	}
	info, err := os.Stat(root)
	if err != nil {
		return "", "", fmt.Errorf("starter path %q: %w", root, err)
	}
	if !info.IsDir() {
		return "", "", fmt.Errorf("starter path %q is not a directory", root)
	}
	match := stableStarterVersion.FindStringSubmatch(strings.TrimSpace(version))
	if match == nil || match[1] == "" {
		return "", "", fmt.Errorf("invalid stable starter version %q; use vMAJOR.MINOR.PATCH", version)
	}
	return root, "v" + match[1] + "." + match[2] + "." + match[3], nil
}

func validateStarterFiles(root string) error {
	for _, path := range []string{"go.mod", "go.sum", "main.go", "bootstrap/app.go", "package.json", "package-lock.json", ".nvmrc"} {
		if _, err := os.Stat(filepath.Join(root, path)); err != nil {
			return fmt.Errorf("starter is missing %s: %w", path, err)
		}
	}
	moduleData, err := runOutput(root, "go", "mod", "edit", "-json")
	if err != nil {
		return fmt.Errorf("read starter go.mod: %w", err)
	}
	var module starterModule
	if err := json.Unmarshal(moduleData, &module); err != nil {
		return fmt.Errorf("decode starter go.mod: %w", err)
	}
	if module.Module.Path != "app" {
		return fmt.Errorf("starter module path must be app, found %q", module.Module.Path)
	}
	frameworkFound := false
	for _, requirement := range module.Require {
		if requirement.Path == "feluqa.com" {
			frameworkFound = requirement.Version != ""
		}
	}
	if !frameworkFound {
		return errors.New("starter go.mod must require a tagged feluqa.com framework version")
	}
	for _, replacement := range module.Replace {
		if replacement.Old.Path == "feluqa.com" {
			return errors.New("starter go.mod must not replace feluqa.com with a local checkout")
		}
	}
	var pkg starterPackage
	data, err := os.ReadFile(filepath.Join(root, "package.json"))
	if err != nil {
		return err
	}
	if err := json.Unmarshal(data, &pkg); err != nil {
		return fmt.Errorf("decode starter package.json: %w", err)
	}
	if pkg.PackageManager == "" || pkg.Engines["node"] == "" || pkg.Engines["npm"] == "" {
		return errors.New("starter package.json must pin packageManager and declare Node/npm engines")
	}
	if pkg.Scripts["typecheck"] == "" || pkg.Scripts["build"] == "" || pkg.Dependencies["@feluqa/frontend"] == "" {
		return errors.New("starter package.json must define frontend typecheck/build scripts and @feluqa/frontend")
	}
	kitsRoot := filepath.Dir(root)
	cliRoot := filepath.Join(kitsRoot, "cli-app")
	for _, path := range []string{"go.mod", "go.sum", "main.go", "bootstrap/app.go", "commands/hello.go"} {
		if _, err := os.Stat(filepath.Join(cliRoot, path)); err != nil {
			return fmt.Errorf("console starter is missing %s: %w", path, err)
		}
	}
	cliData, err := runOutput(cliRoot, "go", "mod", "edit", "-json")
	if err != nil {
		return fmt.Errorf("read console starter go.mod: %w", err)
	}
	var cliModule starterModule
	if err := json.Unmarshal(cliData, &cliModule); err != nil {
		return fmt.Errorf("decode console starter go.mod: %w", err)
	}
	if cliModule.Module.Path != "app" {
		return fmt.Errorf("console starter module path must be app, found %q", cliModule.Module.Path)
	}
	htmlRoot := filepath.Join(kitsRoot, "html-app")
	for _, path := range []string{"package.json", "package-lock.json", ".nvmrc", "index.html", "vite.config.ts", "src/main.js", "src/style.css"} {
		if _, err := os.Stat(filepath.Join(htmlRoot, path)); err != nil {
			return fmt.Errorf("HTML app starter is missing %s: %w", path, err)
		}
	}
	var htmlPackage starterPackage
	data, err = os.ReadFile(filepath.Join(htmlRoot, "package.json"))
	if err != nil {
		return err
	}
	if err := json.Unmarshal(data, &htmlPackage); err != nil {
		return fmt.Errorf("decode HTML app package.json: %w", err)
	}
	if htmlPackage.Scripts["build"] != "vite build" || htmlPackage.DevDependencies["vite"] == "" || htmlPackage.Dependencies["@feluqa/html-elements"] == "" {
		return errors.New("HTML app package.json must depend on @feluqa/html-elements and define its Vite build dependency and script")
	}
	viteConfig, err := os.ReadFile(filepath.Join(htmlRoot, "vite.config.ts"))
	if err != nil {
		return err
	}
	if !strings.Contains(string(viteConfig), "@feluqa/html-elements/vite") {
		return errors.New("HTML app Vite config must use the @feluqa/html-elements plugin")
	}
	markup, err := os.ReadFile(filepath.Join(htmlRoot, "index.html"))
	if err != nil {
		return err
	}
	if !strings.Contains(string(markup), "<feluqa-icon") {
		return errors.New("HTML app must demonstrate at least one Feluqa HTML element")
	}
	if htmlPackage.PackageManager != pkg.PackageManager || htmlPackage.Engines["node"] != pkg.Engines["node"] || htmlPackage.Engines["npm"] != pkg.Engines["npm"] {
		return errors.New("web and HTML starter kits must use the same pinned Node.js and npm toolchain")
	}
	return validateStarterTrackedFiles(kitsRoot)
}

func validateStarterTrackedFiles(root string) error {
	tracked, err := runOutput(root, "git", "ls-files", "-z")
	if err != nil {
		return fmt.Errorf("list starter release files: %w", err)
	}
	for _, name := range strings.Split(string(tracked), "\x00") {
		name = filepath.ToSlash(name)
		base := filepath.Base(name)
		if name == "" {
			continue
		}
		if base == ".env" || (strings.HasPrefix(base, ".env.") && base != ".env.example") || base == ".npmrc" {
			return fmt.Errorf("refusing to publish sensitive configuration file %q", name)
		}
		if strings.Contains(name, "/node_modules/") || strings.Contains(name, "/public/build/") || (strings.Contains(name, "/storage/") && !strings.HasSuffix(name, "/storage/.gitkeep")) {
			return fmt.Errorf("refusing to publish generated or local data file %q", name)
		}
		if base == "id_rsa" || strings.HasSuffix(base, ".pem") || strings.HasSuffix(base, ".key") || base == "app" || base == "app.exe" {
			return fmt.Errorf("refusing to publish credential or binary file %q", name)
		}
	}
	return nil
}

func validateStarterGit(root, version string) error {
	gitRoot, err := runOutput(root, "git", "rev-parse", "--show-toplevel")
	if err != nil {
		return fmt.Errorf("starter checkout must be a Git repository: %w", err)
	}
	if filepath.Join(strings.TrimSpace(string(gitRoot)), filepath.FromSlash(starterDirectory)) != root {
		return fmt.Errorf("starter path %q must be the monorepo's starter-kits/web-app directory", root)
	}
	remote, err := runOutput(root, "git", "remote", "get-url", "origin")
	if err != nil {
		return fmt.Errorf("starter checkout needs an origin remote: %w", err)
	}
	if normalizeGitHubRemote(strings.TrimSpace(string(remote))) != starterRepository {
		return fmt.Errorf("starter origin must point to github.com/%s", starterRepository)
	}
	branch, err := runOutput(root, "git", "branch", "--show-current")
	if err != nil || strings.TrimSpace(string(branch)) != "main" {
		return errors.New("publish the starter from the main branch")
	}
	status, err := runOutput(root, "git", "status", "--porcelain", "--untracked-files=all")
	if err != nil {
		return fmt.Errorf("check starter worktree: %w", err)
	}
	if strings.TrimSpace(string(status)) != "" {
		return errors.New("starter worktree must be clean before publication")
	}
	head, err := runOutput(root, "git", "rev-parse", "HEAD")
	if err != nil {
		return err
	}
	remoteHead, err := runOutput(root, "git", "ls-remote", "origin", "refs/heads/main")
	if err != nil {
		return fmt.Errorf("read origin/main: %w", err)
	}
	remoteFields := strings.Fields(string(remoteHead))
	if len(remoteFields) == 0 || remoteFields[0] != strings.TrimSpace(string(head)) {
		return errors.New("local main must match origin/main before publishing")
	}
	tag, err := runOutput(root, "git", "ls-remote", "origin", "refs/tags/"+starterTagPrefix+version, "refs/tags/"+starterTagPrefix+version+"^{}")
	if err != nil {
		return fmt.Errorf("check remote release tag: %w", err)
	}
	if strings.TrimSpace(string(tag)) != "" {
		return fmt.Errorf("release tag %s already exists", version)
	}
	return nil
}

func validateStarterToolchain(root string, stdout io.Writer) error {
	nodePin, err := os.ReadFile(filepath.Join(root, ".nvmrc"))
	if err != nil {
		return err
	}
	packageData, err := os.ReadFile(filepath.Join(root, "package.json"))
	if err != nil {
		return err
	}
	var pkg starterPackage
	if err := json.Unmarshal(packageData, &pkg); err != nil {
		return err
	}
	nodeRequired := strings.TrimSpace(string(nodePin))
	npmRequired := strings.TrimPrefix(pkg.PackageManager, "npm@")
	nodeActive, err := commandOutputInDir(root, "node", "--version")
	if err != nil {
		return errors.New("Node.js is required; install the version pinned in .nvmrc")
	}
	npmActive, err := commandOutputInDir(root, "npm", "--version")
	if err != nil {
		return errors.New("npm is required; install the version pinned in package.json")
	}
	nodeActive = strings.TrimPrefix(strings.TrimSpace(nodeActive), "v")
	npmActive = strings.TrimSpace(npmActive)
	if nodeActive != nodeRequired || npmActive != npmRequired {
		return fmt.Errorf("starter toolchain mismatch: required Node.js %s/npm %s, active Node.js %s/npm %s", nodeRequired, npmRequired, nodeActive, npmActive)
	}
	fmt.Fprintf(stdout, "\n[%d/%d] Node.js %s and npm %s match starter pins\n", 4, 21, nodeRequired, npmRequired)
	return nil
}

func publishStarterRelease(ctx context.Context, stdout, stderr io.Writer) error {
	if ctx.Value(starterPublishAuthorizationKey{}) != true {
		return errors.New("starter publication is gated; run feluqa-framework recipe starter:publish")
	}
	root, version, err := starterReleaseInputs(ctx)
	if err != nil {
		return err
	}
	if err := validateStarterGit(root, version); err != nil {
		return err
	}
	temp, err := os.MkdirTemp("", "feluqa-starter-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(temp)
	artifact := filepath.Join(temp, starterArtifact)
	repoRoot := filepath.Dir(filepath.Dir(root))
	head, err := runOutput(repoRoot, "git", "rev-parse", "HEAD")
	if err != nil {
		return err
	}
	commit := strings.TrimSpace(string(head))
	if err := runTool(ctx, "git", []string{"archive", "--format=zip", "--prefix=starter/", "--output=" + artifact, commit + ":" + starterKitsDirectory}, nil, repoRoot, stdout, stderr); err != nil {
		return err
	}
	tag := starterTagPrefix + version
	args := []string{"release", "create", tag, artifact, "--repo", starterRepository, "--target", commit, "--title", "Feluqa starter kits " + version, "--generate-notes"}
	fmt.Fprintf(stdout, "Publishing https://github.com/%s/releases/tag/%s\n", starterRepository, tag)
	return runTool(ctx, "gh", args, nil, root, stdout, stderr)
}

func normalizeGitHubRemote(remote string) string {
	remote = strings.TrimSuffix(strings.TrimSpace(remote), ".git")
	remote = strings.TrimPrefix(remote, "https://")
	remote = strings.TrimPrefix(remote, "http://")
	remote = strings.TrimPrefix(remote, "ssh://git@")
	remote = strings.TrimPrefix(remote, "git@")
	remote = strings.Replace(remote, ":", "/", 1)
	return strings.TrimSuffix(strings.TrimPrefix(remote, "github.com/"), "/")
}

func runOutput(dir, program string, args ...string) ([]byte, error) {
	command := exec.Command(program, args...)
	command.Dir = dir
	command.Env = withEnvironment(os.Environ(), []string{"GOWORK=off"})
	output, err := command.CombinedOutput()
	if err != nil {
		return output, fmt.Errorf("%s: %w: %s", program, err, strings.TrimSpace(string(output)))
	}
	return output, nil
}

func commandOutputInDir(dir, program string, args ...string) (string, error) {
	output, err := runOutput(dir, program, args...)
	return string(output), err
}
