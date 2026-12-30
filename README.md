# VOID

VOID is a local-first desktop app built with Tauri, React, and TypeScript. It
combines focused tools with the shared VOID Mind visual foundation: black
surfaces, glacial-white light, Urbanist headings and Barlow controls/body text.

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

## Download and install

- [Download VOID for Windows](https://github.com/SCamposs/void/releases) (`.exe`)
- [Download VOID for Linux](https://github.com/SCamposs/void/releases) (`.rpm`, `.deb` or `.AppImage`, depending on the release)

> **Alpha software:** Windows builds are currently unsigned. Windows may show
> a SmartScreen warning. Verify the adjacent SHA256 checksum before installing,
> and only download VOID from the `SCamposs/void` release page.

### Linux

Download the package and its adjacent `.sha256` file from the
[GitHub Releases page](https://github.com/SCamposs/void/releases).

**Fedora and Nobara (x86_64)**

Choose a [release](https://github.com/SCamposs/void/releases) that lists
`VOID-Linux-x64.rpm`. Download it and `VOID-Linux-x64.rpm.sha256`
into the same folder. Open a terminal in that folder and run the following.

```sh
sha256sum --check VOID-Linux-x64.rpm.sha256 && sudo dnf install ./VOID-Linux-x64.rpm
```

Launch **VOID** from the applications menu. For releases without an RPM, use
the AppImage. The `.deb` download is for Debian and Ubuntu.

On Debian, Ubuntu, and derivatives, verify and install the `.deb` package:

```sh
sha256sum --check VOID-Linux-x64.deb.sha256
sudo apt install ./VOID-Linux-x64.deb
```

On other x86_64 distributions, use the portable AppImage:

```sh
sha256sum --check VOID-Linux-x64.AppImage.sha256
chmod +x VOID-Linux-x64.AppImage
./VOID-Linux-x64.AppImage
```

The AppImage runs directly and does not need a system-wide installation. Its
desktop integration depends on the distribution or the AppImage integration
tool already used by the system.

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
the Windows NSIS installer and Linux DEB, RPM and AppImage packages, creates a GitHub
Release, uploads every package plus its SHA256 checksum and updater signature,
then proposes a reviewed update to the static updater feed. See [RELEASES.md](RELEASES.md) for the release procedure and
troubleshooting.

## Legacy Python/Textual reference

The prior Python/Textual prototype is preserved for reference under:

- `legacy/python-textual-reference/`

Active legacy checks for preserved code:

- `uv run ruff check src tests`
- `uv run pytest`
