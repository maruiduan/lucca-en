#!/usr/bin/env python3
"""Upload stamped dist/ to Aliyun OSS. Credentials: OSS_ACCESS_KEY_ID/SECRET env.
HTML/robots/sitemap → no-cache; name.<8hex>.ext and mp3 → immutable year.
Never deletes old objects.

PutObject replaces object metadata. Security headers already stored on HTML,
robots.txt, and sitemap.xml are sent again via x-oss-persistent-headers.
JS, CSS, and media stay cache-only, matching the live objects.
"""
from __future__ import annotations
import base64, hashlib, json, mimetypes, os, re, sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

from stamp_static import REF

HASHED = re.compile(r"\.[0-9a-f]{8}\.[A-Za-z0-9]+$")
NOCACHE = {"index.html", "robots.txt", "sitemap.xml", "stamp-manifest.json", "favicon.ico", "favicon.svg", "og.png"}

def ctype(path: Path) -> str:
    types = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
             ".js": "application/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
             ".svg": "image/svg+xml", ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
             ".mp3": "audio/mpeg", ".ico": "image/x-icon", ".woff2": "font/woff2"}
    return types.get(path.suffix.lower()) or (mimetypes.guess_type(path.name)[0] or "application/octet-stream")

def cache_for(rel: str) -> str:
    name = Path(rel).name
    if HASHED.search(name) or Path(name).suffix.lower() in {".mp3", ".woff2", ".woff"}:
        return "public, max-age=31536000, immutable"
    if name in NOCACHE or rel.endswith(".html"):
        return "no-cache, must-revalidate"
    return "no-cache, must-revalidate"

# Live headers from 2026-10-24, with two recording exceptions:
# microphone=(self) so lesson.js can call getUserMedia({audio});
# media-src includes blob: so new Audio(blob:) can play the take back.
# Camera and geolocation stay off.
# hm.baidu.com is the en.lucca.top Baidu Tongji host (script, connect, img).
CSP = (
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; "
    "img-src 'self' data: https://hm.baidu.com https:; font-src 'self' data:; "
    "media-src 'self' blob:; "
    "style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://hm.baidu.com; "
    "connect-src 'self' https://hm.baidu.com; form-action 'self'"
)
PERMISSIONS = "geolocation=(), microphone=(self), camera=()"
COMMON_SECURITY = (
    ("Permissions-Policy", PERMISSIONS),
    ("Referrer-Policy", "strict-origin-when-cross-origin"),
    ("Strict-Transport-Security", "max-age=31536000; includeSubDomains"),
    ("X-Content-Type-Options", "nosniff"),
    ("X-Frame-Options", "SAMEORIGIN"),
)

def security_pairs(rel: str) -> list[tuple[str, str]] | None:
    name = Path(rel).name
    if not (rel.endswith(".html") or name in {"robots.txt", "sitemap.xml"}):
        return None
    pairs = list(COMMON_SECURITY)
    if rel.endswith(".html"):
        pairs.insert(0, ("Content-Security-Policy", CSP))
    return pairs

def persistent_header(pairs: list[tuple[str, str]]) -> str:
    parts = []
    for key, value in pairs:
        if (not key or key.lower().startswith("x-oss-") or ":" in key or "," in key
                or "\n" in value or "\r" in value):
            raise ValueError(f"bad persistent header: {key}")
        enc = base64.b64encode(value.encode("utf-8")).decode("ascii")
        parts.append(f"{key}:{enc}")
    return ",".join(parts)

def object_headers(rel: str, path: Path | None = None) -> dict[str, str]:
    headers = {"Content-Type": ctype(path or Path(rel)), "Cache-Control": cache_for(rel)}
    pairs = security_pairs(rel)
    if pairs:
        headers["x-oss-persistent-headers"] = persistent_header(pairs)
    return headers

def _decode_persistent(raw: str) -> dict[str, str]:
    out = {}
    for part in raw.split(","):
        key, enc = part.split(":", 1)
        out[key] = base64.b64decode(enc).decode("utf-8")
    return out

def _self_check() -> None:
    html = _decode_persistent(object_headers("jobs/index.html")["x-oss-persistent-headers"])
    plain = _decode_persistent(object_headers("robots.txt")["x-oss-persistent-headers"])
    site = _decode_persistent(object_headers("sitemap.xml")["x-oss-persistent-headers"])
    assert html["Content-Security-Policy"] == CSP
    assert "media-src 'self' blob:" in html["Content-Security-Policy"]
    csp = html["Content-Security-Policy"]
    for name in ("script-src", "connect-src", "img-src"):
        directive = next(part.strip() for part in csp.split(";") if part.strip().startswith(name + " "))
        assert "https://hm.baidu.com" in directive, name
    assert "'unsafe-inline'" in html["Content-Security-Policy"]
    assert html["Permissions-Policy"] == PERMISSIONS
    assert "microphone=(self)" in html["Permissions-Policy"]
    assert "microphone=()" not in html["Permissions-Policy"]
    assert "camera=()" in html["Permissions-Policy"]
    assert "geolocation=()" in html["Permissions-Policy"]
    for key, value in COMMON_SECURITY:
        assert html[key] == value and plain[key] == value and site[key] == value
    assert "Content-Security-Policy" not in plain and "Content-Security-Policy" not in site
    js = object_headers("assets/core.deadbeef.js")
    mp3 = object_headers("media/jobs-2005.mp3")
    assert "x-oss-persistent-headers" not in js and "x-oss-persistent-headers" not in mp3
    assert js["Cache-Control"].endswith("immutable") and mp3["Cache-Control"].endswith("immutable")
    assert object_headers("index.html")["Cache-Control"] == "no-cache, must-revalidate"
    font = object_headers("assets/fonts/english.deadbeef.woff2")
    assert font["Content-Type"] == "font/woff2" and font["Cache-Control"].endswith("immutable")
    og = object_headers("og.png")
    ico = object_headers("favicon.ico")
    assert og["Content-Type"] == "image/png" and ico["Content-Type"] == "image/x-icon"
    assert og["Cache-Control"] == ico["Cache-Control"] == "no-cache, must-revalidate"
    assert "x-oss-persistent-headers" not in og and "x-oss-persistent-headers" not in ico
    print("upload header self-check ok")

LESSONS = ("jobs", "urban", "cuddy", "robinson", "feifei")


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in ("src", "href", "poster") and value:
                self.urls.append(value)


def check_dist(dist: Path) -> None:
    dist = dist.resolve()

    def require(rel):
        if not isinstance(rel, str) or not rel or Path(rel).is_absolute():
            raise ValueError(f"invalid artifact path: {rel!r}")
        path = dist / rel
        if not path.resolve().is_relative_to(dist) or not path.is_file() or not path.stat().st_size:
            raise ValueError(f"missing or empty artifact: {rel}")
        return path

    manifest = json.loads(require("stamp-manifest.json").read_text(encoding="utf-8"))
    if not isinstance(manifest, dict) or not isinstance(manifest.get("assets"), dict):
        raise ValueError("invalid stamp manifest")
    assets = manifest["assets"]
    pages = {"index.html", "vocab/index.html", *(f"{slug}/index.html" for slug in LESSONS)}
    scripts = {"assets/core.js", "assets/player.js", "assets/lesson.js", "assets/en.css",
               *(f"{slug}/data.js" for slug in LESSONS)}
    audio = {slug: f"media/{slug}-ted.mp3" for slug in LESSONS}
    audio["jobs"] = "media/jobs-2005.mp3"
    for section, required in (("html", pages), ("other", set(audio.values()))):
        entries = manifest.get(section)
        if not isinstance(entries, list) or not required.issubset(entries):
            raise ValueError(f"incomplete manifest: {section}")
        for rel in entries:
            require(rel)
    if not scripts.issubset(assets):
        raise ValueError(f"missing stamped assets: {scripts - assets.keys()}")
    for src, rel in assets.items():
        path = require(rel)
        digest = hashlib.sha256(path.read_bytes()).hexdigest()[:8]
        stem, ext = os.path.splitext(src)
        if rel != f"{stem}.{digest}{ext}":
            raise ValueError(f"incorrect stamp for {src}: {rel}")

    shared = {assets["assets/core.js"], assets["assets/en.css"]}
    expected = {"index.html": shared | {f"{slug}/index.html" for slug in LESSONS},
                "vocab/index.html": shared}
    for slug in LESSONS:
        expected[f"{slug}/index.html"] = shared | {
            assets["assets/player.js"], assets["assets/lesson.js"], assets[f"{slug}/data.js"]
        }

    for path in dist.rglob("*"):
        if path.suffix not in (".html", ".css", ".js"):
            continue
        owner = path.relative_to(dist).as_posix()
        text = path.read_text(encoding="utf-8")
        urls = []
        if path.suffix == ".html":
            parser = Links()
            parser.feed(text)
            urls.extend(parser.urls)
            # Links constructed by the inline course list and vocabulary empty state.
            urls.extend(re.findall(r"""\bhref\s*[:=]\s*['"]([^'"]+)['"]""", text))
        if path.suffix == ".css":
            urls.extend(re.findall(r"""url\(\s*['"]?([^'")\s]+)""", text))
        # Include JS literals and inline assets recognized by the stamper.
        urls.extend(m["p"] for m in REF.finditer(text))
        resolved = set()
        for url in set(urls):
            parts = urlsplit(url)
            if parts.scheme or parts.netloc or not parts.path:
                continue
            target = unquote(urlsplit(urljoin("/" + owner, url)).path).lstrip("/")
            if not target or target.endswith("/"):
                target += "index.html"
            require(target)
            resolved.add(target)
        missing = expected.get(owner, set()) - resolved
        if missing:
            raise ValueError(f"{owner} missing references: {sorted(missing)}")

    for slug, mp3 in audio.items():
        data = require(assets[f"{slug}/data.js"]).read_text(encoding="utf-8")
        lesson = json.loads(data.removeprefix("window.LESSON=").strip().removesuffix(";"))
        if lesson.get("slug") != slug or urljoin(f"/{slug}/", lesson.get("audio", "")) != "/" + mp3:
            raise ValueError(f"incorrect lesson or audio reference: {slug}")
    print(f"Artifact check passed: {dist}")


def main():
    if len(sys.argv) != 3:
        raise SystemExit("usage: upload_oss.py DIST bucket-name | --check-dist DIST | --check")
    if sys.argv[1] == "--check-dist":
        return check_dist(Path(sys.argv[2]))
    dist, bucket_name = Path(sys.argv[1]), sys.argv[2]
    check_dist(dist)
    ak = os.environ.get("OSS_ACCESS_KEY_ID") or ""
    sk = os.environ.get("OSS_ACCESS_KEY_SECRET") or ""
    if not ak or not sk:
        raise SystemExit("OSS_ACCESS_KEY_ID / OSS_ACCESS_KEY_SECRET required")
    endpoint = os.environ.get("OSS_ENDPOINT", "https://oss-cn-hongkong.aliyuncs.com")
    import oss2
    b = oss2.Bucket(oss2.Auth(ak, sk), endpoint, bucket_name)
    files = sorted(p for p in dist.rglob("*") if p.is_file() and p.name != "stamp-manifest.json")
    assets, entries = [], []
    for p in files:
        rel = p.relative_to(dist).as_posix()
        (entries if rel.endswith(".html") or Path(rel).name in {"robots.txt", "sitemap.xml"} else assets).append((rel, p))
    for rel, p in assets + entries:
        headers = object_headers(rel, p)
        b.put_object_from_file(rel, str(p), headers=headers)
        print("put", rel, headers["Cache-Control"], "security" if "x-oss-persistent-headers" in headers else "cache-only")
    print(f"Published {len(files)} objects to {bucket_name}")

if __name__ == "__main__":
    if len(sys.argv) == 2 and sys.argv[1] == "--check":
        _self_check()
    else:
        try:
            main()
        except (OSError, ValueError) as exc:
            raise SystemExit(str(exc)) from exc
