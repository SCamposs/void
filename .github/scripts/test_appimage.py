"""Regression tests for the AppImage staging policy. Run on Linux."""
from pathlib import Path
import runpy
import tempfile
import unittest

policy = runpy.run_path(str(Path(__file__).with_name("finalize-appimage.py")))
inspect_tree = policy["inspect_tree"]
finalize = policy["finalize"]


class AppImagePolicy(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.lib = self.root / "usr/lib/x86_64-linux-gnu"
        self.lib.mkdir(parents=True)
        for name in ("AppRun", "usr/bin/example"):
            entry = self.root / name
            entry.parent.mkdir(exist_ok=True)
            entry.touch(mode=0o755)

    def test_strip_wayland_and_symlinks_only(self):
        target = self.lib / "libwayland-client.so.0.22.0"
        target.touch()
        (self.lib / "libwayland-client.so.0").symlink_to(target.name)
        for name in ("libwayland-cursor.so.0", "libwayland-server.so.0", "libwayland-egl.so.1"):
            (self.lib / name).touch()
        keep = self.lib / "libwebkit2gtk-4.1.so.0"
        keep.touch()
        with self.assertRaises(ValueError):
            inspect_tree(self.root, "example")
        self.assertEqual(len(inspect_tree(self.root, "example", clean=True)), 5)
        self.assertEqual(list(self.lib.iterdir()), [keep])
        self.assertEqual(inspect_tree(self.root, "example"), [])

    def test_driver_conflicts_need_review(self):
        for name in ("libEGL_mesa.so.0", "libEGL.so.1", "libGLX.so.0",
                     "libgbm.so.1", "libwayland-new.so.0"):
            with self.subTest(name=name):
                file = self.lib / name
                file.touch()
                with self.assertRaisesRegex(ValueError, "host graphics"):
                    inspect_tree(self.root, "example", clean=True)
                file.unlink()

    def test_missing_entry(self):
        with self.assertRaisesRegex(ValueError, "Invalid AppImage entry"):
            inspect_tree(self.root, "wrong-product")

    def test_invalid_or_signed_input_is_untouched(self):
        image = self.root / "fixture.AppImage"
        image.write_bytes(b"invalid")
        with self.assertRaisesRegex(ValueError, "Type 2"):
            finalize(image, "example")
        for suffix in (".sig", ".sha256"):
            sidecar = Path(str(image) + suffix)
            sidecar.touch()
            with self.assertRaisesRegex(ValueError, "before creating"):
                finalize(image, "example")
            sidecar.unlink()
        self.assertEqual(image.read_bytes(), b"invalid")


if __name__ == "__main__":
    unittest.main()
