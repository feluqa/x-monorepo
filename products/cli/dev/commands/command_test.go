package commands

import (
	"bytes"
	"context"
	"strings"
	"testing"

	"feluqa.com/console"
)

func TestRecipeListShowsRegisteredRecipes(t *testing.T) {
	var output bytes.Buffer
	out := console.New(nil, &output, &output)
	if err := (&Recipe{}).Run(context.Background(), out); err != nil {
		t.Fatal(err)
	}
	for _, recipe := range recipes() {
		if !strings.Contains(output.String(), recipe.name) || !strings.Contains(output.String(), recipe.summary) {
			t.Errorf("recipe list omits %q or its summary", recipe.name)
		}
	}
}
