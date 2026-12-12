package commands

import (
	"fmt"
	"io"
	"os"
	"strings"
)

func paint(file *os.File, color, value string) string {
	if !isTerminal(file) || os.Getenv("NO_COLOR") != "" || os.Getenv("CLICOLOR") == "0" {
		return value
	}
	return color + value + "\x1b[0m"
}

func isTerminal(file *os.File) bool {
	info, err := file.Stat()
	return err == nil && info.Mode()&os.ModeCharDevice != 0
}

func writeToolchainError(w io.Writer, mismatch *toolchainMismatchError) {
	fmt.Fprintf(w, "  %s %s\n", paint(os.Stderr, "\x1b[31;1m", "[ERROR]"), "Toolchain does not match project pins")
	if mismatch.nodeMismatch {
		fmt.Fprintf(w, "    Node.js: required %s, active %s\n", mismatch.nodeRequired, mismatch.nodeActive)
	}
	if mismatch.npmMismatch {
		fmt.Fprintf(w, "    npm: required %s, active %s\n", mismatch.npmRequired, mismatch.npmActive)
	}
	fmt.Fprintln(w)
	fmt.Fprintln(w, "    Fix:")
	for _, step := range mismatch.installSteps {
		trimmed := strings.TrimSpace(step)
		if strings.HasPrefix(trimmed, "fnm ") || strings.HasPrefix(trimmed, "nvm ") || strings.HasPrefix(trimmed, "npm ") || strings.HasPrefix(trimmed, "export PATH=") {
			step = strings.Replace(step, trimmed, paint(os.Stderr, "\x1b[36m", trimmed), 1)
		}
		fmt.Fprintf(w, "    %s\n", step)
	}
	fmt.Fprintln(w, "    Then rerun:")
	fmt.Fprintf(w, "    %s\n", paint(os.Stderr, "\x1b[36m", "feluqa-framework recipe release:check"))
}
