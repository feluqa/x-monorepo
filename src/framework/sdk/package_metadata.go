package sdk

import (
	"encoding/json"
	"fmt"
	"regexp"
	"strings"
)

// PackageKind describes the structural role of a Feluqa repository or unit.
// Its JSON representation is the value of feluqa.type.kind in package.json.
type PackageKind string

const (
	PackageKindFramework PackageKind = "framework"
	PackageKindPackage   PackageKind = "package"
	PackageKindApp       PackageKind = "app"
	PackageKindCLI       PackageKind = "cli"
	PackageKindStarter   PackageKind = "starter"
)

var packageKinds = [...]PackageKind{
	PackageKindFramework,
	PackageKindPackage,
	PackageKindApp,
	PackageKindCLI,
	PackageKindStarter,
}

// ParsePackageKind parses a package.json feluqa.type.kind value.
func ParsePackageKind(value string) (PackageKind, error) {
	kind := PackageKind(value)
	if !kind.Valid() {
		return "", fmt.Errorf("unknown Feluqa package kind %q", value)
	}
	return kind, nil
}

// Valid reports whether kind is a supported Feluqa package kind.
func (kind PackageKind) Valid() bool {
	for _, candidate := range packageKinds {
		if kind == candidate {
			return true
		}
	}
	return false
}

// AllPackageKinds returns the supported package kinds in stable order.
func AllPackageKinds() []PackageKind {
	result := make([]PackageKind, len(packageKinds))
	copy(result, packageKinds[:])
	return result
}

// Target describes the primary runtime platform of a Feluqa unit.
type Target string

const (
	TargetWeb           Target = "web"
	TargetDesktop       Target = "desktop"
	TargetMobile        Target = "mobile"
	TargetServer        Target = "server"
	TargetCrossPlatform Target = "cross-platform"
)

var targets = [...]Target{TargetWeb, TargetDesktop, TargetMobile, TargetServer, TargetCrossPlatform}

// ParseTarget parses a package.json feluqa.type.target value.
func ParseTarget(value string) (Target, error) {
	target := Target(value)
	if !target.Valid() {
		return "", fmt.Errorf("unknown Feluqa target %q", value)
	}
	return target, nil
}

// Valid reports whether target is supported by Feluqa metadata.
func (target Target) Valid() bool {
	for _, candidate := range targets {
		if target == candidate {
			return true
		}
	}
	return false
}

// AllTargets returns the supported targets in stable order.
func AllTargets() []Target {
	result := make([]Target, len(targets))
	copy(result, targets[:])
	return result
}

// Category describes the ecosystem role or business domain of a Feluqa unit.
type Category string

const (
	CategoryCore          Category = "core"
	CategoryProduct       Category = "product"
	CategoryERP           Category = "erp"
	CategoryDocumentation Category = "documentation"
)

var categories = [...]Category{CategoryCore, CategoryProduct, CategoryERP, CategoryDocumentation}

// ParseCategory parses a package.json feluqa.type.category value.
func ParseCategory(value string) (Category, error) {
	category := Category(value)
	if !category.Valid() {
		return "", fmt.Errorf("unknown Feluqa category %q", value)
	}
	return category, nil
}

// Valid reports whether category is supported by Feluqa metadata.
func (category Category) Valid() bool {
	for _, candidate := range categories {
		if category == candidate {
			return true
		}
	}
	return false
}

// AllCategories returns the supported categories in stable order.
func AllCategories() []Category {
	result := make([]Category, len(categories))
	copy(result, categories[:])
	return result
}

// PackageLayer is the declared architecture level of a Feluqa unit.
type PackageLayer int

// Valid reports whether layer is between 0 and 6, inclusive.
func (layer PackageLayer) Valid() bool {
	return layer >= 0 && layer <= 6
}

// PackageType groups the structural kind, runtime target, ecosystem category,
// and optional architecture layer and discovery tags in feluqa.type.
type PackageType struct {
	Kind     PackageKind   `json:"kind"`
	Target   Target        `json:"target,omitempty"`
	Category Category      `json:"category"`
	Layer    *PackageLayer `json:"layer,omitempty"`
	Tags     []string      `json:"tags,omitempty"`
}

// Valid reports whether every declared value in the package type is supported.
func (packageType PackageType) Valid() bool {
	if !packageType.Kind.Valid() || !packageType.Category.Valid() {
		return false
	}
	if packageType.Target != "" && !packageType.Target.Valid() {
		return false
	}
	return packageType.Layer == nil || packageType.Layer.Valid()
}

// PackageRepo is the GitHub split destination of a Feluqa release unit.
// Its JSON representation is an owner/name string in feluqa.repo.
type PackageRepo string

var packageRepoPattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9-]*/[A-Za-z0-9_.-]+$`)

// Valid reports whether repo names a GitHub repository in owner/name form.
func (repo PackageRepo) Valid() bool {
	value := string(repo)
	if !packageRepoPattern.MatchString(value) {
		return false
	}
	_, name, _ := strings.Cut(value, "/")
	return name != "." && name != ".." && !strings.HasSuffix(name, ".git")
}

// UnmarshalJSON validates declared destinations when reading package manifests.
func (repo *PackageRepo) UnmarshalJSON(data []byte) error {
	var value string
	if err := json.Unmarshal(data, &value); err != nil {
		return err
	}
	if !PackageRepo(value).Valid() {
		return fmt.Errorf("invalid feluqa.repo %q, expected owner/name", value)
	}
	*repo = PackageRepo(value)
	return nil
}
