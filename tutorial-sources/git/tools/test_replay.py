"""Local regression tests for the lesson replay and recovery examples."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from replay import Sandbox, comparable, git256


class ReplayTests(unittest.TestCase):
    def setUp(self):
        parent = tempfile.TemporaryDirectory()
        self.addCleanup(parent.cleanup)
        home = patch.dict(os.environ, REPLAY_TMP=parent.name)
        home.start()
        self.addCleanup(home.stop)
        self.box = Sandbox()
        self.addCleanup(self.box.close)

    def git(self, *args):
        return subprocess.run(["git", *args], cwd=self.box.cwd, env=self.box.env(),
                              check=True, capture_output=True, text=True, timeout=15).stdout.strip()

    def test_existing_files_survive(self):
        marker = Path(self.box.home, "work")
        marker.write_text("unsaved", encoding="utf-8")
        with self.assertRaises(FileExistsError):
            Sandbox()
        self.assertEqual(marker.read_text(encoding="utf-8"), "unsaved")

    def test_private_config_and_remote(self):
        self.assertEqual(self.box.env()["GIT_ALLOW_PROTOCOL"], "file")
        self.git("config", "--global", "user.name", "Test Author")
        self.assertIn("Test Author", Path(self.box.home, ".gitconfig").read_text())
        url = self.git("ls-remote", "--get-url", "https://github.com/your-username/my-page.git")
        self.assertEqual(url, Path(self.box.remote, "your-username/my-page.git").as_uri())

    def test_author_correction_preserves_staging(self):
        self.git("init", "-q", "-b", "main")
        self.git("config", "user.name", "Example")
        self.git("config", "user.email", "wrong@example.org")
        page = Path(self.box.home, "index.html")
        page.write_text("first\n", encoding="utf-8")
        self.git("add", "index.html")
        self.git("commit", "-m", "First page")
        old = self.git("rev-parse", "HEAD")
        page.write_text("second\n", encoding="utf-8")
        self.git("add", "index.html")
        self.git("config", "user.email", "right@example.org")
        self.git("commit", "--amend", "--only", "--reset-author", "--no-edit")
        self.assertNotEqual(old, self.git("rev-parse", "HEAD"))
        self.assertEqual("right@example.org First page", self.git("log", "-1", "--format=%ae %s"))
        self.assertEqual(self.git("rev-parse", old + "^{tree}"), self.git("rev-parse", "HEAD^{tree}"))
        self.assertEqual("second", self.git("show", ":index.html"))
        self.assertEqual("M  index.html", self.git("status", "--short"))

    def test_message_translation(self):
        self.assertEqual(comparable("git version 2.50.1 (Apple Git-155)"),
                         comparable("git version 2.56.0"))
        old = 'hint: See "git help submodule" for more information.'
        new = old + '\nhint: Disable this message with "git config set advice.addEmbeddedRepo false"'
        self.assertEqual(new, git256.rewrite(old))
        self.assertEqual(new, git256.rewrite(new))


if __name__ == "__main__":
    unittest.main()
