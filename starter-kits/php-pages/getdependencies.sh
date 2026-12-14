#!/usr/bin/env bash
#@name: getdependencies
#@description: Fetch PHP packages from Packagist as ZIP archives and build a PSR-4 autoloader without Composer.

set -euo pipefail

# --- Terminal Colors (ASCII & NO_COLOR compliant) ---
if [[ -t 1 && -z "${NO_COLOR:-}" && "${CLICOLOR:-1}" != 0 ]]; then
    GD_RESET=$'\033[0m'; GD_BOLD=$'\033[1m'; GD_DIM=$'\033[2m'
    GD_RED=$'\033[31m'; GD_GREEN=$'\033[32m'; GD_YELLOW=$'\033[33m'
    GD_BLUE=$'\033[34m'; GD_CYAN=$'\033[36m'; GD_MAGENTA=$'\033[35m'
else
    GD_RESET=''; GD_BOLD=''; GD_DIM=''; GD_RED=''; GD_GREEN=''; GD_YELLOW=''
    GD_BLUE=''; GD_CYAN=''; GD_MAGENTA=''
fi

# --- Configuration ---
GD_SCRIPT_NAME="${0##*/}"
GD_VENDOR_DIR="${GD_VENDOR_DIR:-./vendor}"
GD_USER_AGENT="${GD_USER_AGENT:-Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0}"

# --- Logging Helpers ---
gd_info()  { printf '%s[INFO]%s %s\n' "$GD_BLUE" "$GD_RESET" "$*"; }
gd_ok()    { printf '%s[OK]%s   %s\n' "$GD_GREEN" "$GD_RESET" "$*"; }
gd_warn()  { printf '%s[WARN]%s %s\n' "$GD_YELLOW" "$GD_RESET" "$*" >&2; }
gd_error() { printf '%s%sError:%s %s\n' "$GD_RED" "$GD_BOLD" "$GD_RESET" "$*" >&2; }

# --- Dynamic Subcommand Registry ---
declare -a GD_CMD_ORDER=()
declare -A GD_CMD_ARGS=()
declare -A GD_CMD_DESC=()
declare -A GD_CMD_FUNC=()
declare -A GD_CMD_EXAMPLE=()

add_subcmd() {
    local name="$1"
    local args="$2"
    local desc="$3"
    local func="$4"
    local example="${5:-}"

    GD_CMD_ORDER+=("$name")
    GD_CMD_ARGS["$name"]="$args"
    GD_CMD_DESC["$name"]="$desc"
    GD_CMD_FUNC["$name"]="$func"
    GD_CMD_EXAMPLE["$name"]="$example"
}

gd_render_help() {
    local cmd args desc example
    printf '%s%sGETDEPENDENCIES%s  %sLightweight PHP package fetcher without Composer%s\n' \
        "$GD_BOLD" "$GD_BLUE" "$GD_RESET" "$GD_DIM" "$GD_RESET"

    printf '\n%sUSAGE%s\n' "$GD_BOLD" "$GD_RESET"
    printf '  %s%s <command> [arguments...]%s\n' "$GD_GREEN" "$GD_SCRIPT_NAME" "$GD_RESET"

    printf '\n%sCOMMANDS%s\n' "$GD_BOLD" "$GD_RESET"
    for cmd in "${GD_CMD_ORDER[@]}"; do
        args="${GD_CMD_ARGS[$cmd]}"
        desc="${GD_CMD_DESC[$cmd]}"
        printf '  %s%-12s%s %s%-26s%s %s\n' \
            "$GD_CYAN" "$cmd" "$GD_RESET" \
            "$GD_DIM" "$args" "$GD_RESET" \
            "$desc"
    done

    printf '\n%sEXAMPLES%s\n' "$GD_BOLD" "$GD_RESET"
    for cmd in "${GD_CMD_ORDER[@]}"; do
        example="${GD_CMD_EXAMPLE[$cmd]}"
        if [[ -n "$example" ]]; then
            printf '  %s%s %s%s\n' "$GD_GREEN" "$GD_SCRIPT_NAME" "$example" "$GD_RESET"
        fi
    done

    printf '\n%sENVIRONMENT%s\n' "$GD_BOLD" "$GD_RESET"
    printf '  %s%-16s%s Target directory (default: ./vendor)\n' "$GD_CYAN" "GD_VENDOR_DIR" "$GD_RESET"
    printf '  %s%-16s%s Custom HTTP User-Agent string\n' "$GD_CYAN" "GD_USER_AGENT" "$GD_RESET"
    printf '  %s%-16s%s Set to 1 to disable ANSI colors\n' "$GD_CYAN" "NO_COLOR" "$GD_RESET"
}

# --- Core HTTP Fetcher (curl -> wget fallback) ---
gd_fetch() {
    local url="$1"
    local output="${2:-}"

    if command -v curl >/dev/null 2>&1; then
        if [[ -n "$output" ]]; then
            curl -fsSL -A "$GD_USER_AGENT" "$url" -o "$output"
        else
            curl -fsSL -A "$GD_USER_AGENT" "$url"
        fi
    elif command -v wget >/dev/null 2>&1; then
        if [[ -n "$output" ]]; then
            wget -q -U "$GD_USER_AGENT" "$url" -O "$output"
        else
            wget -q -U "$GD_USER_AGENT" "$url" -O -
        fi
    else
        gd_error "Neither curl nor wget is available on this system."
        return 1
    fi
}

# --- Dependency Check ---
gd_require_bins() {
    local bin
    for bin in php unzip; do
        if ! command -v "$bin" >/dev/null 2>&1; then
            gd_error "Required binary '$bin' was not found in PATH."
            exit 1
        fi
    done
}

# --- Subcommand Implementations ---
cmd_install() {
    local package="${1:-}"
    local version="${2:-latest}"

    if [[ -z "$package" || "$package" != */* ]]; then
        gd_error "Invalid or missing package name. Expected format: vendor/package"
        exit 2
    fi

    gd_require_bins
    gd_info "Querying Packagist metadata for $package ($version)..."

    local metadata_url="https://packagist.org/packages/${package}.json"
    local json_data
    if ! json_data=$(gd_fetch "$metadata_url"); then
        gd_error "Failed to fetch metadata from Packagist for '$package'."
        exit 1
    fi

    local zip_url
    zip_url=$(php -r '
        $data = json_decode($argv[1], true);
        $pkg = $argv[2];
        $ver = $argv[3];
        $versions = $data["package"]["versions"] ?? $data["packages"][$pkg] ?? [];
        foreach ($versions as $v) {
            if ($ver === "latest" && str_contains($v["version"], "dev")) continue;
            if ($ver === "latest" || $v["version"] === $ver || ltrim($v["version"], "v") === ltrim($ver, "v")) {
                echo $v["dist"]["url"] ?? "";
                exit(0);
            }
        }
    ' "$json_data" "$package" "$version")

    if [[ -z "$zip_url" ]]; then
        gd_error "Could not resolve a ZIP distribution URL for $package ($version)."
        exit 1
    fi

    gd_info "Downloading archive: $zip_url"
    local tmp_zip tmp_extract inner_dir
    tmp_zip=$(mktemp /tmp/gd-pkg.XXXXXX.zip)
    tmp_extract=$(mktemp -d /tmp/gd-extract.XXXXXX)
    trap "rm -f '$tmp_zip'; rm -rf '$tmp_extract'" EXIT

    if ! gd_fetch "$zip_url" "$tmp_zip"; then
        gd_error "Failed to download ZIP archive."
        exit 1
    fi

    gd_info "Extracting into $GD_VENDOR_DIR/$package..."
    unzip -q "$tmp_zip" -d "$tmp_extract"
    inner_dir=$(find "$tmp_extract" -mindepth 1 -maxdepth 1 -type d | head -n 1)

    if [[ -z "$inner_dir" ]]; then
        gd_error "Archive structure is empty or invalid."
        exit 1
    fi

    mkdir -p "$GD_VENDOR_DIR/$package"
    rm -rf "${GD_VENDOR_DIR:?}/$package"/*
    cp -r "$inner_dir"/. "$GD_VENDOR_DIR/$package/"

    gd_ok "Installed $package into $GD_VENDOR_DIR/$package"
    cmd_autoload
}

cmd_autoload() {
    gd_require_bins
    mkdir -p "$GD_VENDOR_DIR"
    gd_info "Generating PSR-4 autoloader at $GD_VENDOR_DIR/autoload.php..."

    php -r '
        $vendorDir = realpath($argv[1]);
        $psr4 = [];
        $files = [];

        foreach (glob("$vendorDir/*/*/composer.json") as $composerFile) {
            $pkgDir = dirname($composerFile);
            $json = json_decode(file_get_contents($composerFile), true);
            if (!is_array($json)) continue;

            if (!empty($json["autoload"]["psr-4"])) {
                foreach ($json["autoload"]["psr-4"] as $ns => $paths) {
                    foreach ((array)$paths as $path) {
                        $psr4[$ns][] = $pkgDir . "/" . trim($path, "/");
                    }
                }
            }
            if (!empty($json["autoload"]["files"])) {
                foreach ($json["autoload"]["files"] as $file) {
                    $files[] = $pkgDir . "/" . ltrim($file, "/");
                }
            }
        }

        $code = "<?php\n// Auto-generated by getdependencies.sh\n\n";
        foreach (array_unique($files) as $f) {
            $code .= "require_once " . var_export($f, true) . ";\n";
        }
        $code .= "\n\$map = " . var_export($psr4, true) . ";\n\n";
        $code .= <<<'\''PHP'\''
spl_autoload_register(function (string $class) use ($map): void {
    foreach ($map as $prefix => $dirs) {
        $len = strlen($prefix);
        if (strncmp($prefix, $class, $len) !== 0) {
            continue;
        }
        $rel = substr($class, $len);
        foreach ($dirs as $dir) {
            $file = $dir . "/" . str_replace("\\", "/", $rel) . ".php";
            if (file_exists($file)) {
                require $file;
                return;
            }
        }
    }
});
PHP;
        file_put_contents("$vendorDir/autoload.php", $code . "\n");
    ' "$GD_VENDOR_DIR"

    gd_ok "Autoloader ready: $GD_VENDOR_DIR/autoload.php"
}

cmd_list() {
    printf '%s%sINSTALLED PACKAGES%s (%s)\n' "$GD_BOLD" "$GD_MAGENTA" "$GD_RESET" "$GD_VENDOR_DIR"
    if [[ ! -d "$GD_VENDOR_DIR" ]]; then
        printf '  %sNo vendor directory found.%s\n' "$GD_DIM" "$GD_RESET"
        return 0
    fi

    local pkg_json pkg_dir pkg_name
    local found=0
    for pkg_json in "$GD_VENDOR_DIR"/*/*/composer.json; do
        [[ -f "$pkg_json" ]] || continue
        found=1
        pkg_dir=$(dirname "$pkg_json")
        pkg_name="${pkg_dir#"$GD_VENDOR_DIR"/}"
        printf '  %s%-32s%s %s%s%s\n' "$GD_CYAN" "$pkg_name" "$GD_RESET" "$GD_DIM" "$pkg_dir" "$GD_RESET"
    done

    if [[ $found -eq 0 ]]; then
        printf '  %sNo packages installed yet.%s\n' "$GD_DIM" "$GD_RESET"
    fi
}

cmd_remove() {
    local package="${1:-}"
    if [[ -z "$package" || "$package" != */* ]]; then
        gd_error "Invalid or missing package name. Expected format: vendor/package"
        exit 2
    fi

    local target="$GD_VENDOR_DIR/$package"
    if [[ ! -d "$target" ]]; then
        gd_warn "Package '$package' is not installed in $GD_VENDOR_DIR."
        return 0
    fi

    rm -rf "${target:?}"
    rmdir "$(dirname "$target")" 2>/dev/null || true
    gd_ok "Removed $package"
    cmd_autoload
}

cmd_help() {
    gd_render_help
}

# --- Register Subcommands (Source of Truth for Dispatcher & Help) ---
add_subcmd "install"  "<vendor/pkg> [version]" "Download ZIP from Packagist and rebuild autoloader" "cmd_install"  "install league/uri-components"
add_subcmd "autoload" ""                       "Regenerate vendor/autoload.php from installed packages" "cmd_autoload" "autoload"
add_subcmd "list"     ""                       "List all currently installed packages"               "cmd_list"     "list"
add_subcmd "remove"   "<vendor/pkg>"           "Remove an installed package and update autoloader"   "cmd_remove"   "remove league/uri-components"
add_subcmd "help"     ""                       "Show this help message"                              "cmd_help"     "help"


gd_dispatch() {
local subcmd="${1:-}"
if [[ -z "$subcmd" || "$subcmd" == "-h" || "$subcmd" == "--help" ]]; then
gd_render_help
return 0
fi
shift
if [[ -n "${GD_CMD_FUNC[$subcmd]:-}" ]]; then
if (($#)) && [[ "$1" == "-h" || "$1" == "--help" ]]; then
printf '%sUsage:%s %s %s %s\n' "$GD_BOLD" "$GD_RESET" "$GD_SCRIPT_NAME" "$subcmd" "${GD_CMD_ARGS[$subcmd]}"
printf '%s\n' "${GD_CMD_DESC[$subcmd]}"
return 0
fi
"${GD_CMD_FUNC[$subcmd]}" "$@"
else
gd_error "Unknown command '$subcmd'."
gd_render_help >&2
return 2
fi
}
gd_dispatch "$@"
