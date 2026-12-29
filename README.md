# VOID

VOID is a local-first desktop app built with Tauri, React, and TypeScript. It
combines focused tools with the shared VOID Mind visual foundation: black
surfaces, glacial-white light, Urbanist headings and Barlow controls/body text.

<!-- downloads:start -->
## Download and install

**[VOID v0.8.0-alpha](https://github.com/SCamposs/void/releases/tag/v0.8.0-alpha)** · x86-64 (Intel or AMD) · [All releases](https://github.com/SCamposs/void/releases)

| System | Download | SHA-256 |
| --- | --- | --- |
| Windows | [Setup (.exe)](https://github.com/SCamposs/void/releases/download/v0.8.0-alpha/VOID-Windows-x64-setup.exe) | [Checksum](https://github.com/SCamposs/void/releases/download/v0.8.0-alpha/VOID-Windows-x64-setup.exe.sha256) |
| Ubuntu, Debian, Linux Mint | [Linux installer (.deb)](https://github.com/SCamposs/void/releases/download/v0.8.0-alpha/VOID-Linux-x64.deb) | [Checksum](https://github.com/SCamposs/void/releases/download/v0.8.0-alpha/VOID-Linux-x64.deb.sha256) |
| Other Linux distributions | [Portable AppImage](https://github.com/SCamposs/void/releases/download/v0.8.0-alpha/VOID-Linux-x64.AppImage) | [Checksum](https://github.com/SCamposs/void/releases/download/v0.8.0-alpha/VOID-Linux-x64.AppImage.sha256) |

**Windows** — Verify the checksum and run the installer. Windows may show a SmartScreen warning because the installer is unsigned.

**Linux** — Copy one block below into a terminal. It downloads the package with `curl` and checks its SHA-256 before installation. No separate download is needed.

<details>
<summary>Already downloaded the Linux package?</summary>

Save the matching checksum from the table in the same folder. Open a terminal there and run the command for your package.

**Debian package**

```bash
sha256sum --check VOID-Linux-x64.deb.sha256 && sudo apt install ./VOID-Linux-x64.deb
```

**AppImage**

```bash
sha256sum --check VOID-Linux-x64.AppImage.sha256 && chmod u+x VOID-Linux-x64.AppImage && ./VOID-Linux-x64.AppImage
```

</details>

### Ubuntu, Debian and Linux Mint

Only the final installation step requires administrator access.

```sh
(
  set -e
  file=$(mktemp /tmp/VOID.XXXXXXXX.deb)
  trap 'unlink "$file"' EXIT
  curl -fL 'https://github.com/SCamposs/void/releases/download/v0.8.0-alpha/VOID-Linux-x64.deb' -o "$file"
  echo "69f5e071e6b266e9ed897c527d6b2eace1ef405345723c2331803c9ec9340f3c  $file" | sha256sum --check -
  sudo apt install "$file"
)
```

### Portable AppImage

This saves or replaces `~/Applications/VOID-Linux-x64.AppImage` for your user. No sudo required.

```sh
(
  set -e
  mkdir -p "$HOME/Applications"
  cd "$HOME/Applications"
  file=$(mktemp ./VOID-Linux-x64.AppImage.XXXXXXXX)
  trap 'unlink "$file"' EXIT
  curl -fL 'https://github.com/SCamposs/void/releases/download/v0.8.0-alpha/VOID-Linux-x64.AppImage' -o "$file"
  echo "2bc84ef2cb14be1a1a8d700dd4125e73af800b2a5ea1a84168b42d4efe9188bb  $file" | sha256sum --check -
  chmod u+x "$file"
  mv -T "$file" VOID-Linux-x64.AppImage
  trap - EXIT
)
```

Launch it with `~/Applications/VOID-Linux-x64.AppImage`. Desktop menu integration depends on your distribution.
<!-- downloads:end -->

The shared shell, Base UI components, custom titlebar and installer branding are
documented in [DESIGN.md](DESIGN.md). The former App appearance customization is
removed; legacy appearance preferences no longer restyle the application.
Stacker now includes refined gameplay, neon piece colors, placement effects and
the VOID glacial sound pack. Other module-specific refinements remain a subsequent
phase. Native visual/installer
acceptance is tracked in [issue #2](https://github.com/SCamposs/void/issues/2).

Installed builds check the official GitHub updater feed when VOID opens and
every hour. Settings can disable automatic checks in favor of manual checks.
The VOID update dialog shows the available version, requests approval to update
and restart, and displays download progress. Downloads and installation only
begin after confirmation. Windows updates use a quiet per-user installation.

## Product direction

VOID is evolving toward a **local-first desktop workspace**: a cohesive home for useful everyday tools, experiments, and fun things, with a consistent interface rather than a collection of disconnected apps.

### Planned capabilities (not yet delivered)

- **Mind inside VOID:** a deliberately simplified, integrated experience inspired by the standalone [VOID Mind](https://github.com/SCamposs/void-mind), focused on useful conversational assistance within the workspace. The standalone product remains a separate, more extensive environment.
- **Bring your own intelligence:** support for user-selected AI providers through supported OAuth/account sign-in flows where available, or user-supplied API keys. Availability and authentication mechanics will depend on each provider; local models remain an important option.
- **Extensibility:** an eventual plugin system and native, reusable skills that allow workspace modules and AI-assisted workflows to grow without turning the core app into a monolith.
- **Workspace + play:** practical tools and small, enjoyable experiments living together within the same desktop environment.

These are **roadmap intentions, not current feature claims or release commitments**. Provider security boundaries, credential storage, user consent, permissions, sandboxing, and plugin/skill trust will need dedicated design before any extensibility or cloud-provider integration ships. See [the current local Mind setup](desktop/docs/VOID_MIND.md) for what is implemented today.

## Desktop app

Workspace: `desktop/`

- Install deps: `cd desktop && npm ci`
- Lint: `cd desktop && npm run lint`
- Typecheck: `cd desktop && npm run typecheck`
- Test: `cd desktop && npm run test`
- Build: `cd desktop && npm run build`
- Tauri info/dev:
  - `cd desktop && npm run tauri -- info`
  - `cd desktop && npm run tauri -- dev`

On Windows, `npm.cmd` can be used in place of `npm`. Tauri native launch also
requires the stable Rust toolchain and the platform dependencies documented by
Tauri (Windows MSVC/SDK build tools or Linux WebKitGTK development libraries).

## Releases

Pushing a version tag such as `v0.1.4-alpha` validates the desktop app, builds
the Windows NSIS installer and Linux DEB/AppImage packages, creates a GitHub
Release, uploads every package plus its SHA256 checksum and updater signature,
then proposes a PR to refresh the updater feed and download links. See [RELEASES.md](RELEASES.md) for the release procedure and
troubleshooting.

## Legacy Python/Textual reference

The prior Python/Textual prototype is preserved for reference under:

- `legacy/python-textual-reference/`

Active legacy checks for preserved code:

- `uv run ruff check src tests`
- `uv run pytest`
