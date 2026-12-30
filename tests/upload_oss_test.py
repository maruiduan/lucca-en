"""Exercise both the offline check and the real pre-upload gate without credentials."""
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from site_html import SitePage


class UploadTest(unittest.TestCase):
    def test_page_text_and_catalogue(self):
        page = SitePage(r"""
            <h1 id="title">甲<span>&amp;</span>&#x4e59;</h1>
            <div lang="en" class="speaker en">A&nbsp;<em>B</em> &amp; C&#39;s talk</div>
            <script id="talks" type="application/json">
            [{"href":"a b/","zh":"甲乙","en":"It's \"quoted\" & complete"}]
            </script>
        """)
        self.assertEqual(page.title, "甲&乙")
        self.assertEqual(page.byline, "A\u00a0B & C's talk")
        self.assertEqual(page.talks, [{"href": "a b/", "zh": "甲乙", "en": 'It\'s "quoted" & complete'}])

    def test_artifacts(self):
        with tempfile.TemporaryDirectory() as tmp:
            dist = Path(tmp) / "dist"
            dist.mkdir()
            cli = [sys.executable, "scripts/upload_oss.py"]

            def rejected(reason):
                result = subprocess.run([*cli, dist, "unused"], cwd=ROOT, env={},
                                        capture_output=True, text=True)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(reason, result.stderr)

            rejected("stamp-manifest.json")
            subprocess.run([sys.executable, "scripts/stamp_static.py", "site", dist],
                           cwd=ROOT, check=True)
            subprocess.run([*cli, "--check-dist", dist], cwd=ROOT, check=True)
            for path in (dist / "index.html", dist / "jobs/index.html", dist / "vocab/index.html",
                         dist / "media/urban-ted.mp3", next(dist.glob("assets/core.*.js")),
                         next(dist.glob("assets/en.*.css"))):
                with self.subTest(path=path):
                    backup = path.rename(Path(tmp) / "saved")
                    rejected(path.name)
                    backup.rename(path)
            script = next(dist.glob("jobs/data.*.js"))
            original = script.read_bytes()
            script.write_bytes(original + b" ")
            rejected("incorrect stamp")
            script.write_bytes(original)
            home = dist / "index.html"
            source = home.read_text(encoding="utf-8")
            home.write_text(source.replace('"jobs/"', '"urban/"'), encoding="utf-8")
            rejected("missing references")
            home.write_text(source, encoding="utf-8")
            with home.open("a") as html:
                html.write('<a href="missing/?q=1#section">broken</a>')
            rejected("missing/index.html")


if __name__ == "__main__":
    unittest.main()
