## Download and install

**[{{name}} {{tag}}]({{repo}}/releases/tag/{{tag}})** · x86-64 (Intel or AMD) · [All releases]({{repo}}/releases)

| System | Download | SHA-256 |
| --- | --- | --- |
| Windows | [Setup (.exe)]({{base}}/{{exe}}) | [Checksum]({{base}}/{{exe}}.sha256) |
| Ubuntu, Debian, Linux Mint | [Linux installer (.deb)]({{base}}/{{deb}}) | [Checksum]({{base}}/{{deb}}.sha256) |
| Other Linux distributions | [Portable AppImage]({{base}}/{{image}}) | [Checksum]({{base}}/{{image}}.sha256) |

**Windows** — Verify the checksum and run the installer. Windows may show a SmartScreen warning because the installer is unsigned.

**Linux** — Copy one block below into a terminal. It downloads the package with `curl` and checks its SHA-256 before installation. No separate download is needed.

<details>
<summary>Already downloaded the Linux package?</summary>

Save the matching checksum from the table in the same folder. Open a terminal there and run the command for your package.

**Debian package**

```bash
sha256sum --check {{deb}}.sha256 && sudo apt install ./{{deb}}
```

**AppImage**

```bash
sha256sum --check {{image}}.sha256 && chmod u+x {{image}} && ./{{image}}
```

</details>

### Ubuntu, Debian and Linux Mint

Only the final installation step requires administrator access.

```sh
(
  set -e
  file=$(mktemp /tmp/{{prefix}}.XXXXXXXX.deb)
  trap 'unlink "$file"' EXIT
  curl -fL '{{base}}/{{deb}}' -o "$file"
  echo "{{debHash}}  $file" | sha256sum --check -
  sudo apt install "$file"
)
```

### Portable AppImage

This saves or replaces `~/Applications/{{image}}` for your user. No sudo required.

```sh
(
  set -e
  mkdir -p "$HOME/Applications"
  cd "$HOME/Applications"
  file=$(mktemp ./{{image}}.XXXXXXXX)
  trap 'unlink "$file"' EXIT
  curl -fL '{{base}}/{{image}}' -o "$file"
  echo "{{imageHash}}  $file" | sha256sum --check -
  chmod u+x "$file"
  mv -T "$file" {{image}}
  trap - EXIT
)
```

Launch it with `~/Applications/{{image}}`. Desktop menu integration depends on your distribution.
