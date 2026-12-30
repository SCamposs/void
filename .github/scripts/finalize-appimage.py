"""Finalize a freshly built, unsigned Type 2 AppImage before updater signing."""
import filecmp
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile


# Only remove the known Wayland family. Stop for review on other driver libraries.
WAYLAND = re.compile(r"libwayland-(client|cursor|egl|server)\.so(?:\.\d+)*")
HOST_GRAPHICS = re.compile(r"lib(?:wayland-[\w-]+|EGL(?:_\w+)?|GLX(?:_\w+)?|gbm|GLdispatch)\.so(?:\..*)?")


def check(condition, message):
    if not condition:
        raise ValueError(message)


def inspect_tree(root, executable, *, clean=False):
    for entry in ("AppRun", f"usr/bin/{executable}"):
        target = root / entry
        check(target.resolve().is_relative_to(root) and target.is_file()
              and os.access(target, os.X_OK), f"Invalid AppImage entry: {entry}")
    removed = []
    for item in root.rglob("*"):
        if clean and WAYLAND.fullmatch(item.name):
            item.unlink()
            removed.append(str(item.relative_to(root)))
        elif HOST_GRAPHICS.fullmatch(item.name):
            raise ValueError(f"Unexpected host graphics library: {item.relative_to(root)}")
    return removed


def extract(image, target):
    # The runtime is executed only on the unprivileged build worker.
    subprocess.run([image, "--appimage-extract"], cwd=target, check=True,
                   stdout=subprocess.DEVNULL)
    return target / "squashfs-root"


def finalize(image, executable):
    check(image.is_file() and not image.is_symlink(), "Expected a regular AppImage")
    check(not any(Path(str(image) + ext).exists() for ext in (".sig", ".sha256")),
          "Finalize before creating signatures and checksums")
    image = image.resolve()
    with image.open("rb") as source:
        header = source.read(11)
        check(header[:4] == b"\x7fELF" and header[8:] == b"AI\x02", "Expected Type 2 AppImage")
        offset = int(subprocess.check_output([image, "--appimage-offset"]))
        check(0 < offset < image.stat().st_size, "Invalid runtime offset")
        source.seek(0)
        runtime = source.read(offset)
        check(source.read(4) == b"hsqs", "Expected SquashFS after runtime")

    with tempfile.TemporaryDirectory(dir=image.parent) as temp:
        work = Path(temp)
        root = extract(image, work)
        removed = inspect_tree(root, executable, clean=True)
        if not removed:
            print("AppImage already uses host Wayland libraries")
            return

        payload = work / "payload.squashfs"
        subprocess.run(["mksquashfs", root, payload, "-noappend", "-no-progress",
                        "-processors", "2", "-all-root", "-comp", "zstd"],
                       check=True, stdout=subprocess.DEVNULL)
        candidate = work / "candidate.AppImage"
        with candidate.open("wb") as out:
            out.write(runtime)
            with payload.open("rb") as data:
                shutil.copyfileobj(data, out)
        candidate.chmod(0o755)
        verify = work / "verify"
        verify.mkdir()
        final = extract(candidate, verify)
        inspect_tree(final, executable)
        for entry in ("AppRun", f"usr/bin/{executable}"):
            check(filecmp.cmp(root / entry, final / entry, shallow=False),
                  f"Repacking changed {entry}")
        candidate.replace(image)
        print("Using host libraries instead of:", ", ".join(sorted(removed)))


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[2] not in ("void-desktop", "void-mind-desktop"):
        sys.exit("Usage: finalize-appimage.py UNSIGNED.AppImage EXECUTABLE")
    finalize(Path(sys.argv[1]), sys.argv[2])
