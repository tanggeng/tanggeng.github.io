#!/usr/bin/env python3
"""Tiny sanity checker for the static site.

Usage: python3 tools/validate.py [base_url]

* parses every HTML page
* reports unbalanced tags / duplicate ids
* verifies internal links, assets and SVG images resolve (HTTP 200)
"""
import os
import sys
import urllib.request
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173"

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta",
        "param", "source", "track", "wbr", "path", "circle", "rect", "stop",
        "ellipse", "use", "line", "polygon", "polyline"}


class Parser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.errors = []
        self.ids = set()
        self.dups = []
        self.urls = []

    def _attrs(self, attrs):
        d = dict(attrs)
        if "id" in d:
            if d["id"] in self.ids:
                self.dups.append(d["id"])
            self.ids.add(d["id"])
        for key in ("href", "src"):
            if key in d:
                self.urls.append(d[key])

    def handle_starttag(self, tag, attrs):
        self._attrs(attrs)
        if tag not in VOID:
            self.stack.append((tag, self.getpos()))

    def handle_startendtag(self, tag, attrs):
        self._attrs(attrs)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack:
            self.errors.append("stray </%s> at %s" % (tag, self.getpos()))
            return
        if self.stack[-1][0] == tag:
            self.stack.pop()
            return
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                for j in range(len(self.stack) - 1, i - 1, -1):
                    self.errors.append(
                        "unclosed <%s> at %s (</%s> at %s)"
                        % (self.stack[j][0], self.stack[j][1], tag, self.getpos()))
                del self.stack[i:]
                return
        self.errors.append("unmatched </%s> at %s" % (tag, self.getpos()))


def pages():
    """Yield the URL path of every HTML page in the site."""
    found = []
    for dirpath, _dirs, files in os.walk(ROOT):
        if ".git" in dirpath:
            continue
        for name in files:
            if name.endswith(".html"):
                found.append(os.path.join(dirpath, name))
    for path in sorted(found):
        rel = os.path.relpath(path, ROOT)
        yield "/" + rel.replace(os.sep, "/")


def check_alive(url):
    try:
        with urllib.request.urlopen(url, timeout=10) as resp:
            return resp.status
    except Exception as exc:  # noqa: BLE001
        return str(exc)


def main():
    problems = 0
    for page in sorted(pages()):
        url = BASE + page
        with urllib.request.urlopen(url, timeout=10) as resp:
            html = resp.read().decode("utf-8")
        parser = Parser()
        parser.feed(html)
        found = list(parser.errors)
        found += ["unclosed <%s> at %s" % (t, pos) for t, pos in parser.stack]
        found += ["duplicate id %s" % i for i in parser.dups]
        for target in sorted(set(parser.urls)):
            if not target.startswith("/") or target.startswith("//"):
                continue
            path = target.split("#")[0]
            if not path:
                continue
            code = check_alive(BASE + path)
            if code != 200:
                found.append("broken link %s -> %s" % (target, code))
        print("%s %s" % ("OK  " if not found else "FAIL", page))
        for item in found:
            print("     - " + item)
            problems += 1
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
