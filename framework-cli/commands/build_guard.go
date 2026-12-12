package commands

import (
	"bytes"
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"

	"feluqa.com"
	"feluqa.com/console"
)

type buildGuard struct{ root string }

func (buildGuard) Name() string        { return "buildguard" }
func (buildGuard) Description() string { return "Check that a Go host excludes developer tooling." }
func (guard *buildGuard) Flags(flags *flag.FlagSet) {
	flags.StringVar(&guard.root, "root", ".", "directory of the host Go module")
}
func (buildGuard) Arguments() []feluqa.Argument {
	return []feluqa.Argument{{Name: "HOST", Description: "Production Go package"}}
}

func (guard *buildGuard) Run(ctx context.Context, out *console.Console) error {
	if len(out.Args) > 1 {
		return fmt.Errorf("buildguard accepts one host target")
	}
	target := "."
	if len(out.Args) == 1 {
		target = out.Args[0]
	}
	if target == "" || strings.HasPrefix(target, "-") || strings.Contains(target, "...") {
		return fmt.Errorf("provide a single Go package as the host target")
	}

	mod, err := runGo(ctx, guard.root, "mod", "edit", "-json")
	if err != nil {
		return err
	}
	var moduleFile struct {
		Require []struct{ Path string }
	}
	if err := json.Unmarshal(mod, &moduleFile); err != nil {
		return err
	}
	for _, item := range moduleFile.Require {
		if toolingPackage(item.Path) {
			return fmt.Errorf("host go.mod requires developer tooling %s", item.Path)
		}
	}

	list, err := runGo(ctx, guard.root, "list", "-deps", "-json", target)
	if err != nil {
		return err
	}
	decoder := json.NewDecoder(bytes.NewReader(list))
	for decoder.More() {
		var pkg struct {
			ImportPath string
			Dir        string
			Standard   bool
			GoFiles    []string
			CgoFiles   []string
			Module     *struct{ Path string }
		}
		if err := decoder.Decode(&pkg); err != nil {
			return err
		}
		if toolingPackage(pkg.ImportPath) || (pkg.Module != nil && toolingPackage(pkg.Module.Path)) {
			return fmt.Errorf("host dependency %s contains developer tooling", pkg.ImportPath)
		}
		if pkg.Standard {
			continue
		}
		for _, name := range append(pkg.GoFiles, pkg.CgoFiles...) {
			if err := checkToolCalls(filepath.Join(pkg.Dir, name)); err != nil {
				return fmt.Errorf("%s: %w", pkg.ImportPath, err)
			}
		}
	}
	out.Linef("[OK] Host dependency boundary verified for %s", target)
	return nil
}

func runGo(ctx context.Context, dir string, args ...string) ([]byte, error) {
	command := exec.CommandContext(ctx, "go", args...)
	command.Dir = dir
	var stderr bytes.Buffer
	command.Stderr = &stderr
	out, err := command.Output()
	if err != nil {
		return nil, fmt.Errorf("go %s: %w: %s", strings.Join(args, " "), err, strings.TrimSpace(stderr.String()))
	}
	return out, nil
}

func toolingPackage(path string) bool {
	for _, prefix := range []string{"feluqa.com/cli", "feluqa.com/framework-cli", "feluqa.com/frontend/commands", "feluqa.com/testkit/commands", "feluqa.com/sdk/cmd"} {
		if path == prefix || strings.HasPrefix(path, prefix+"/") {
			return true
		}
	}
	for _, part := range strings.Split(path, "/") {
		switch part {
		case "dx", "devtools", "tooling", "setup":
			return true
		}
	}
	return false
}

func checkToolCalls(path string) error {
	files := token.NewFileSet()
	file, err := parser.ParseFile(files, path, nil, parser.SkipObjectResolution)
	if err != nil {
		return err
	}
	execNames := map[string]bool{}
	for _, imported := range file.Imports {
		if imported.Path.Value == `"os/exec"` {
			name := "exec"
			if imported.Name != nil {
				name = imported.Name.Name
			}
			execNames[name] = true
		}
	}
	if len(execNames) == 0 {
		return nil
	}
	var violation error
	ast.Inspect(file, func(node ast.Node) bool {
		if violation != nil {
			return false
		}
		call, ok := node.(*ast.CallExpr)
		if !ok {
			return true
		}
		name := ""
		switch function := call.Fun.(type) {
		case *ast.SelectorExpr:
			if receiver, ok := function.X.(*ast.Ident); ok && execNames[receiver.Name] {
				name = function.Sel.Name
			}
		case *ast.Ident:
			if execNames["."] {
				name = function.Name
			}
		}
		arg := 0
		switch name {
		case "Command":
		case "CommandContext":
			arg = 1
		default:
			return true
		}
		if len(call.Args) <= arg {
			return true
		}
		literal, ok := call.Args[arg].(*ast.BasicLit)
		if !ok || literal.Kind != token.STRING {
			return true
		}
		program, err := strconv.Unquote(literal.Value)
		if err != nil {
			return true
		}
		program = filepath.Base(strings.ReplaceAll(strings.ToLower(program), "\\", "/"))
		program = strings.TrimSuffix(strings.TrimSuffix(program, ".exe"), ".cmd")
		switch program {
		case "node", "npm", "npx", "pnpm", "yarn", "bun", "pip", "pip3", "cargo":
			violation = fmt.Errorf("%s invokes development tool %q", files.Position(literal.Pos()), program)
		}
		return violation == nil
	})
	return violation
}
