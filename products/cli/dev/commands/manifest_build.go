package commands

import (
	"context"
	"flag"
	"io"
	"os"
	"path/filepath"

	"feluqa.com/console"
	"feluqa.com/framework-cli/commands/manifest"
)

type manifestBuild struct {
	root, outDir, publishedTimeline string
	withGraph                       bool
}

func (manifestBuild) Name() string { return "manifest:build" }
func (manifestBuild) Description() string {
	return "Build package, release, and architecture manifests."
}
func (cmd *manifestBuild) Flags(flags *flag.FlagSet) {
	flags.StringVar(&cmd.root, "root", ".", "module root")
	flags.StringVar(&cmd.outDir, "out-dir", envOr("OUT_DIR", ".feluqa"), "output directory")
	flags.StringVar(&cmd.publishedTimeline, "published-timeline", os.Getenv("PUBLISHED_TIMELINE"), "published timeline used to reject release edits")
	flags.BoolVar(&cmd.withGraph, "with-graph", os.Getenv("WITH_GRAPH") == "1", "include the Go module graph")
}
func (cmd *manifestBuild) Run(ctx context.Context, out *console.Console) error {
	absolute, err := filepath.Abs(cmd.root)
	if err != nil {
		return err
	}
	if err := manifest.Build(ctx, manifest.Options{Root: absolute, OutputDir: cmd.outDir, WithGraph: cmd.withGraph, PublishedTimeline: cmd.publishedTimeline, Output: io.Discard}); err != nil {
		return err
	}
	outputDir := filepath.Clean(cmd.outDir)
	if !filepath.IsAbs(outputDir) {
		outputDir = filepath.Join(absolute, outputDir)
	}
	out.Linef("[OK] Manifest ready: %s", outputDir)
	return nil
}
func envOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
