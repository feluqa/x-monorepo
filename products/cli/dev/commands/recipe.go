package commands

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"

	"feluqa.com"
	"feluqa.com/console"
)

type recipeDefinition struct {
	name, description, summary string
	steps                      []string
	publishes                  bool
	publishSteps               int
}

type Recipe struct {
	dryRun, showSteps    bool
	starterRoot, version string
}

func recipes() []recipeDefinition {
	return []recipeDefinition{
		{name: "verify", description: "Run the complete Go build, vet, and test gate.", summary: "Go build, vet, and tests.", steps: []string{"buildguard", "go:build", "go:vet", "go:test"}},
		{name: "release:check", description: "Verify Go, frontend, security, SDK, and the latest release timeline.", summary: "Full Go, frontend, security, and timeline preflight.", steps: []string{"toolchain:check", "version:sync", "frontend:security", "buildguard", "go:build", "go:vet", "go:test", "frontend:typecheck", "frontend:smoke", "frontend:conformance", "frontend:renderers", "bundle:build", "panel:bundle-check", "sdk:check", "manifest:build"}},
		{name: "release:publish", description: "Run release checks, inspect the npm package, and publish @feluqa/frontend.", summary: "Release check, npm package dry-run, login check, and publish.", steps: []string{"release:check", "frontend:pack", "npm:whoami", "npm:publish"}, publishes: true, publishSteps: 2},
		{name: "starter:publish", description: "Verify and publish the monorepo starter kits as a GitHub release.", summary: "Build and verify web, console, and HTML kits, then publish the release.", steps: []string{"starter:check", "starter:release"}, publishes: true, publishSteps: 1},
	}
}

func (*Recipe) Name() string        { return "recipe" }
func (*Recipe) Description() string { return "List or run a contributor recipe." }
func (*Recipe) Arguments() []feluqa.Argument {
	return []feluqa.Argument{{Name: "RECIPE", Description: "Recipe name"}}
}
func (r *Recipe) Flags(flags *flag.FlagSet) {
	flags.BoolVar(&r.dryRun, "dry-run", false, "Check a publication without publishing")
	flags.BoolVar(&r.showSteps, "steps", false, "List the steps in a recipe")
	flags.StringVar(&r.starterRoot, "starter-root", os.Getenv("FELUQA_STARTER_ROOT"), "Path to starter-kits/web-app in the monorepo")
	flags.StringVar(&r.version, "version", "", "Stable starter release version (for example v0.1.0)")
}
func (r *Recipe) Run(ctx context.Context, out *console.Console) error {
	if len(out.Args) == 0 {
		return listRecipes(out)
	}
	if len(out.Args) != 1 {
		return console.Usagef("recipe accepts one recipe name")
	}
	var definition *recipeDefinition
	for _, candidate := range recipes() {
		if candidate.name == out.Args[0] {
			copy := candidate
			definition = &copy
			break
		}
	}
	if definition == nil {
		return console.Usagef("unknown recipe %q", out.Args[0])
	}
	if r.showSteps {
		return printRecipeSteps(out.Stdout(), *definition, r.dryRun)
	}
	if r.dryRun && !definition.publishes {
		return console.Usagef("--dry-run is only available for publishing recipes")
	}
	if definition.name == "starter:publish" {
		if strings.TrimSpace(r.starterRoot) == "" {
			return console.Usagef("set --starter-root or FELUQA_STARTER_ROOT to starter-kits/web-app in the monorepo")
		}
		if strings.TrimSpace(r.version) == "" {
			return console.Usagef("starter:publish requires --version, for example --version v0.1.0")
		}
		root, err := filepath.Abs(r.starterRoot)
		if err != nil {
			return err
		}
		ctx = context.WithValue(ctx, starterRootKey{}, root)
		ctx = context.WithValue(ctx, starterVersionKey{}, r.version)
	}
	return runRecipe(ctx, *definition, r.dryRun, out)
}

func listRecipes(out *console.Console) error {
	out.Line("RECIPES")
	out.NewLine()
	out.Line("Usage: feluqa-framework recipe <name> [options]")
	out.NewLine()
	out.Line("Composed workflows for the moments you need them.")
	for _, recipe := range recipes() {
		out.Linef("  %-22s %s", recipe.name, recipe.summary)
	}
	out.NewLine()
	out.Line("Use 'feluqa-framework recipe <name> --steps' to inspect a workflow.")
	return nil
}

func printRecipeSteps(w io.Writer, recipe recipeDefinition, dryRun bool) error {
	if _, err := fmt.Fprintf(w, "Usage: feluqa-framework recipe %s", recipe.name); err != nil {
		return err
	}
	if recipe.publishes {
		if _, err := fmt.Fprint(w, " [--dry-run]"); err != nil {
			return err
		}
		if recipe.name == "starter:publish" {
			if _, err := fmt.Fprint(w, " --starter-root <path> --version <version>"); err != nil {
				return err
			}
		}
	}
	if _, err := fmt.Fprintf(w, "\n\n%s\n\nSteps:\n", recipe.description); err != nil {
		return err
	}
	steps := recipe.steps
	if dryRun && recipe.publishes {
		steps = steps[:len(steps)-recipe.publishSteps]
	}
	for i, name := range recipe.steps {
		note := ""
		if i >= len(steps) {
			note = " (skipped by --dry-run)"
		}
		if _, err := fmt.Fprintf(w, "  %d. %s%s\n", i+1, name, note); err != nil {
			return err
		}
	}
	return nil
}

func runRecipe(ctx context.Context, recipe recipeDefinition, dryRun bool, out *console.Console) error {
	if _, ok := ctx.Value(nodeToolchainKey{}).(*nodeToolchain); !ok {
		ctx = context.WithValue(ctx, nodeToolchainKey{}, &nodeToolchain{})
	}
	steps := recipe.steps
	if dryRun {
		steps = steps[:len(steps)-recipe.publishSteps]
	}
	for i, name := range steps {
		out.Linef("\n[%d/%d] Run %s", i+1, len(steps), name)
		var err error
		if nested, ok := recipeByName(name); ok {
			err = runRecipe(ctx, nested, false, out)
		} else if command := findCommand(name); command != nil {
			stepOut := console.New(out.Input, out.Stdout(), out.Stderr())
			stepOut.Verbosity = out.Verbosity
			stepContext := ctx
			if recipe.name == "release:publish" && name == "npm:publish" {
				stepContext = context.WithValue(ctx, publishAuthorizationKey{}, true)
			}
			if recipe.name == "starter:publish" && name == "starter:release" {
				stepContext = context.WithValue(ctx, starterPublishAuthorizationKey{}, true)
			}
			if atomic, ok := command.(atomicCommand); ok {
				err = atomic.execute(stepContext, stepOut)
			} else {
				err = command.Run(stepContext, stepOut)
			}
		} else {
			return fmt.Errorf("recipe %s references unregistered command %q", recipe.name, name)
		}
		if err != nil {
			var mismatch *toolchainMismatchError
			if errors.As(err, &mismatch) {
				writeToolchainError(out.Stderr(), mismatch)
				return console.Exit(1)
			}
			return fmt.Errorf("recipe %s failed at %s: %w", recipe.name, name, err)
		}
		fmt.Fprintf(out.Stdout(), "  %s %s\n", paint(os.Stdout, "\x1b[32m", "[OK]"), name)
	}
	if dryRun {
		out.Line("\n[DONE] Dry run complete; publication was skipped.")
	} else {
		out.Linef("\n[DONE] Recipe complete: %s", recipe.name)
	}
	return nil
}

func recipeByName(name string) (recipeDefinition, bool) {
	for _, recipe := range recipes() {
		if recipe.name == name {
			return recipe, true
		}
	}
	return recipeDefinition{}, false
}

func findCommand(name string) feluqa.Command {
	for _, command := range All() {
		if command.Name() == name && name != "recipe" {
			return command
		}
	}
	return nil
}
