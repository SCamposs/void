#!/usr/bin/env bash
# Run from the repository root after the normal Linux build.
set -euo pipefail
tools="$(realpath "$(dirname "$0")/../rpm")"
output="$(realpath -m "$1")"
npm ci --prefix "$tools" --ignore-scripts --no-audit --no-fund
cd desktop
# Only the RPM bundler needs the SemVer -> RPM prerelease conversion.
node "$tools/node_modules/@tauri-apps/cli/tauri.js" bundle --bundles rpm \
  --config '{"bundle":{"createUpdaterArtifacts":false}}'

shopt -s nullglob
packages=(src-tauri/target/release/bundle/rpm/*.rpm)
[[ ${#packages[@]} == 1 ]] || { echo "Expected exactly one RPM" >&2; exit 1; }
package="${packages[0]}"
version=$(node -p 'require("./src-tauri/tauri.conf.json").version.replace("-", "~").replaceAll("-", ".")')
identity=$(rpm -qp --qf '%{NAME} %{VERSION} %{ARCH}' "$package")
echo "$identity"
[[ "$identity" == "void $version x86_64" ]]
files=$(rpm -qlp "$package")
grep -Fxq '/usr/bin/void-desktop' <<< "$files"
grep -Eq '^/usr/share/applications/[^/]+\.desktop$' <<< "$files"
grep -Eq '^/usr/share/icons/.+\.png$' <<< "$files"
requires=$(rpm -qpR "$package")
echo "$requires"
grep -Fq 'libwebkit2gtk-4.1.so.0()(64bit)' <<< "$requires"
grep -Fq 'libgtk-3.so.0()(64bit)' <<< "$requires"
mkdir -p "$output"
cp "$package" "$output/VOID-Linux-x64.rpm"
