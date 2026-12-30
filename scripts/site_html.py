"""Read the site's static markup and the inline speech catalogue without running JS."""
import json
import re
from html.parser import HTMLParser


def rendered_text(parts):
    # Collapse HTML whitespace but keep non-breaking spaces and other visible glyphs.
    return re.sub(r"[ \t\n\f\r]+", " ", "".join(parts)).strip(" ")


class SitePage(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.urls = []
        self._titles = []
        self._bylines = []
        self._catalogue = []
        self._depth = 0
        self.feed(html)
        self.close()
        self.title = rendered_text(self._titles)
        self.byline = rendered_text(self._bylines)
        self.talks = json.loads("".join(self._catalogue)) if self._catalogue else []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.urls.extend(attrs[key] for key in ("src", "href", "poster") if attrs.get(key))
        # Keep collecting text across inline markup, including nested divs.
        if self._depth:
            if tag == self._tag:
                self._depth += 1
            return
        if tag == "h1":
            self._target = self._titles
        elif "en" in (attrs.get("class") or "").split():
            self._target = self._bylines
        elif tag == "script" and attrs.get("id") == "talks":
            self._target = self._catalogue
        else:
            return
        self._tag = tag
        self._depth = 1

    def handle_data(self, data):
        if self._depth:
            self._target.append(data)

    def handle_endtag(self, tag):
        if self._depth and tag == self._tag:
            self._depth -= 1
