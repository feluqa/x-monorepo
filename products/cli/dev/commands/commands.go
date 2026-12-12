package commands

import "feluqa.com"

// All returns the framework CLI commands in Feluqa's command contract.
func All() []feluqa.Command {
	commands := []feluqa.Command{
		&Recipe{},
		&repoList{},
		&buildGuard{root: "."},
		&architectureScan{root: ".", format: "text"},
		&manifestBuild{root: ".", outDir: envOr("OUT_DIR", ".feluqa"), withGraph: envOr("WITH_GRAPH", "") == "1", publishedTimeline: envOr("PUBLISHED_TIMELINE", "")},
	}
	return append(commands, atomicCommands()...)
}
