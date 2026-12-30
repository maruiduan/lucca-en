#!/usr/bin/env python3
"""Rebuild the two OFL subsets. Normal stamping and deployment use the checked-in files."""
import argparse
import hashlib
import io
import json
import string
import unicodedata
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

if __package__:
    from .site_html import SitePage
else:
    from site_html import SitePage

HERE = Path(__file__).resolve().parent
SITE = HERE.parent / "site"
OUT = SITE / "assets/fonts"
LOCK = json.loads((HERE / "fonts.lock.json").read_text())


def source(cache, name):
    spec = LOCK[name]
    path = cache / name
    if path.is_file():
        data = path.read_bytes()
    else:
        with urlopen(spec["url"], timeout=90) as response:
            data = response.read()
    if hashlib.sha256(data).hexdigest() != spec["sha256"]:
        raise ValueError(f"Unexpected SHA-256 for {path}")
    if not path.exists():
        cache.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return data


def characters():
    # Cover printable ASCII and smart quotes even if absent from the speeches.
    english = [string.ascii_letters, string.digits, string.punctuation, " ’‘“”·"]
    titles = []
    for path in sorted(SITE.rglob("*.html")):
        page = SitePage(path.read_text(encoding="utf-8"))
        if path.name == "index.html":
            if not page.title or (path.with_name("data.js").exists() and not page.byline):
                raise ValueError(f"Missing heading or lesson byline in {path}")
        titles.append(page.title)
        english.append(page.byline)
        if path == SITE / "index.html":
            if not page.talks:
                raise ValueError(f"Missing speech catalogue in {path}")
            titles.extend(t["zh"] for t in page.talks)
            english.extend(t["en"] for t in page.talks)
    for path in sorted(SITE.glob("*/data.js")):
        lesson = json.loads(path.read_text(encoding="utf-8").removeprefix("window.LESSON=").strip().removesuffix(";"))
        english.extend(s["en"] for s in lesson["sentences"])
        for segment in lesson["segments"]:
            for word in segment["vocab"]:
                english.extend(word[k] for k in ("w", "ex", "ipa"))
    text = "".join(english)
    return set("".join(titles)), set(text + unicodedata.normalize("NFD", text) + unicodedata.normalize("NFC", text))


def build(ttf, family, weight, chars):
    font = TTFont(io.BytesIO(ttf), recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.drop_tables.append("Silt")  # Private source metadata, not an OpenType layout table.
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=sorted(map(ord, chars)))
    subsetter.subset(font)
    if "fvar" in font:
        instantiateVariableFont(font, {"wght": weight}, inplace=True)
        del font["STAT"]

    # Replace all localizations of the original family and style, including RFNs.
    # Keep copyright, designer, attribution, license and URLs.
    names = font["name"]
    names.names = [n for n in names.names if n.nameID in (0, 5, 8, 9, 10, 11, 12, 13, 14) or n.nameID >= 256]
    ps = family.replace(" ", "") + "-Regular"
    for key, value in {1: family, 2: "Regular", 3: f"{font['head'].fontRevision:.3f};Lucca;{ps}",
                       4: family + " Regular", 6: ps, 16: family, 17: "Regular"}.items():
        names.setName(value, key, 3, 1, 0x409)
    font.flavor = "woff2"
    output = io.BytesIO()
    font.save(output)
    result = TTFont(output)
    cmap = result.getBestCmap()
    missing = sorted(c for c in chars if not result.getGlyphID(cmap.get(ord(c), ".notdef")))
    if missing or result["OS/2"].usWeightClass != weight or "fvar" in result:
        raise ValueError(f"{family}: check weight and coverage, missing {missing}")
    print(f"{family} {weight}: {len(cmap)} characters, {len(output.getvalue())} bytes")
    return output.getvalue()


def license_text(data):
    return ("\n".join(line.rstrip() for line in data.decode("utf-8").splitlines()).strip() + "\n").encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="Directory for the pinned originals, outside site/")
    parser.add_argument("--check", action="store_true", help="Compare without changing site/")
    args = parser.parse_args()
    titles, english = characters()
    noto, andika = LOCK["NotoSerifSC.ttf"], LOCK["Andika.zip"]
    with ZipFile(io.BytesIO(source(args.cache, "Andika.zip"))) as archive:
        files = {
            "title.woff2": build(source(args.cache, "NotoSerifSC.ttf"), "Lucca Title", noto["weight"], titles),
            "english.woff2": build(archive.read(andika["font"]), "Lucca English", andika["weight"], english),
            "licenses/noto-serif-sc/OFL.txt": license_text(source(args.cache, noto["license"])),
            "licenses/andika/OFL.txt": license_text(archive.read(andika["license"])),
        }
    if sum(len(b) for name, b in files.items() if name.endswith(".woff2")) >= 60 * 1024:
        raise ValueError("Exceeded the 60 KiB cold-load font budget")
    for name, data in files.items():
        path = OUT / name
        if args.check:
            if path.read_bytes() != data:
                raise ValueError(f"Rebuild {path}")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)


if __name__ == "__main__":
    main()
