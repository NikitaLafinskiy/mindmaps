#!/usr/bin/env python3
"""Build the static mindmaps site.

Reads every mindmaps/<domain>/mindmap.md (the merged per-domain file), parses
its Mermaid `mindmap` block into a JSON tree, and emits site/dist/ ready to
sync to S3.

Deliberately dependency-free: CI just needs the Python that's already on the
runner, so there's no package.json, lockfile or install step to keep green.

Adding a new mindmap is therefore: drop a folder under mindmaps/ containing a
mindmap.md, push, done. Nothing here enumerates the domains by hand.
"""

import html
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "mindmaps")
SITE = os.path.join(ROOT, "site")
DIST = os.path.join(SITE, "dist")

# Categorical slots from the dataviz reference palette (dark steps), which
# validated clean against this site's surfaces: lightness band, chroma floor,
# adjacent CVD separation, normal-vision floor and >=3:1 contrast all pass.
#
# Assigned in fixed order and never cycled. A 9th mindmap would fall off the
# end of this list, so ACCENTS is padded past the current 8 - but note the
# full set can't clear the stricter all-pairs CVD gate (no 8-hue set can), so
# the UI never uses colour as the sole identifier: every accent appears beside
# its mindmap's name in large type, and inside a mindmap only that one hue is
# used, which makes it a single-series case where pair gates don't apply.
ACCENTS = [
    "#3987e5",  # blue
    "#d95926",  # orange
    "#199e70",  # aqua
    "#c98500",  # yellow
    "#d55181",  # magenta
    "#008300",  # green
    "#9085e9",  # violet
    "#e66767",  # red
    # 9th slot, added 2026-07-25 for frontend/. The dataviz reference palette
    # only defines eight categorical hues, so this one was validated rather
    # than guessed: appended to the eight above it passes every gate on this
    # surface (#121214) - lightness band, chroma floor, adjacent CVD, the
    # normal-vision floor and >=3:1 contrast - and introduces no new worst
    # pair, the worst adjacent ones staying yellow/aqua and magenta/yellow.
    "#00a5b5",  # teal
]

# Nicer display names than the directory slug. Anything not listed falls back
# to a title-cased slug, so a new folder still renders sensibly.
TITLES = {
    "core-swe": "Core Software Engineering",
    "data-science": "Data Science",
    "devops": "DevOps",
    "backend": "Backend",
    "design": "Design",
    "general": "General Knowledge",
    "management": "Business & Management",
    "music": "Music",
}

# Order the cards deliberately rather than alphabetically, so the heavier
# engineering domains lead. Unlisted slugs sort to the end alphabetically.
ORDER = ["core-swe", "backend", "devops", "data-science",
         "design", "management", "music", "general"]


def parse_mindmap(path):
    """Parse a Mermaid mindmap block into {name, children} via indent depth."""
    text = open(path, encoding="utf-8").read()
    m = re.search(r"```mermaid\s*\n\s*mindmap\s*\n(.*?)```", text, re.S)
    if not m:
        return None
    body = m.group(1)

    root = None
    # stack of (indent, node) for the chain of open ancestors
    stack = []
    for raw in body.split("\n"):
        if not raw.strip():
            continue
        indent = len(raw) - len(raw.lstrip(" "))
        line = raw.strip()

        # root(("Title")) or ("Node text")
        rm = re.match(r'^root\(\("(.*)"\)\)$', line)
        nm = re.match(r'^\("(.*)"\)$', line)
        if rm:
            label = rm.group(1)
        elif nm:
            label = nm.group(1)
        else:
            continue

        # <br/> is a Mermaid layout hint, not content - flatten it to a
        # space. Done BEFORE unescaping so an entity-encoded "&lt;br/&gt;"
        # (i.e. a note literally discussing the tag) survives as text.
        label = re.sub(r"<br\s*/?>", " ", label, flags=re.I)

        # Mermaid node text is HTML-entity escaped (&amp; &lt; &gt; &quot;);
        # decode so the JSON carries real characters and the browser escapes
        # once at render time rather than double-escaping. Any raw angle
        # brackets that slipped into a source file (e.g. Java generics like
        # <String> in backend/) pass through untouched and are escaped by
        # the client at render time.
        node = {"name": re.sub(r"\s{2,}", " ", html.unescape(label)).strip(),
                "children": []}

        if rm:
            root = node
            stack = [(indent, node)]
            continue
        if root is None:
            continue

        while stack and stack[-1][0] >= indent:
            stack.pop()
        parent = stack[-1][1] if stack else root
        parent["children"].append(node)
        stack.append((indent, node))

    return root


def count_leaves(node):
    if not node["children"]:
        return 1
    return sum(count_leaves(c) for c in node["children"])


def count_nodes(node):
    return 1 + sum(count_nodes(c) for c in node["children"])


def main():
    if not os.path.isdir(SRC):
        sys.exit(f"no mindmaps/ directory at {SRC}")

    slugs = sorted(
        d for d in os.listdir(SRC)
        if os.path.isfile(os.path.join(SRC, d, "mindmap.md"))
    )
    if not slugs:
        sys.exit("no mindmaps/*/mindmap.md files found")

    slugs.sort(key=lambda s: (ORDER.index(s) if s in ORDER else len(ORDER), s))

    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(os.path.join(DIST, "data"), exist_ok=True)

    index = []
    for i, slug in enumerate(slugs):
        tree = parse_mindmap(os.path.join(SRC, slug, "mindmap.md"))
        if tree is None:
            print(f"  !! {slug}: no mermaid mindmap block, skipped")
            continue

        accent = ACCENTS[i] if i < len(ACCENTS) else ACCENTS[-1]
        if i >= len(ACCENTS):
            print(f"  !! {slug}: past the {len(ACCENTS)}-slot palette, reusing "
                  f"{accent} - add a validated hue to ACCENTS")

        leaves, nodes = count_leaves(tree), count_nodes(tree)
        topics = len(tree["children"])

        with open(os.path.join(DIST, "data", f"{slug}.json"), "w",
                  encoding="utf-8") as f:
            json.dump(tree, f, ensure_ascii=False, separators=(",", ":"))

        index.append({
            "slug": slug,
            "title": TITLES.get(slug, slug.replace("-", " ").title()),
            "root": tree["name"],
            "accent": accent,
            "topics": topics,
            "notes": leaves,
            "nodes": nodes,
        })
        print(f"  {slug:14s} {topics:3d} topics  {leaves:5d} notes  {accent}")

    with open(os.path.join(DIST, "data", "index.json"), "w",
              encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False)

    for asset in ("app.js", "styles.css"):
        shutil.copy(os.path.join(SITE, "src", asset), os.path.join(DIST, asset))

    # Inline the index so the home page paints without a fetch. json.dumps
    # can't emit a raw "</script>" here (no such substring in the data), but
    # escape the sequence defensively anyway - it would close the tag early.
    payload = json.dumps(index, ensure_ascii=False).replace("</", "<\\/")
    shell = open(os.path.join(SITE, "src", "index.html"), encoding="utf-8").read()
    if "__INDEX_JSON__" not in shell:
        sys.exit("index.html lost its __INDEX_JSON__ placeholder")
    shell = shell.replace("__INDEX_JSON__", payload)
    with open(os.path.join(DIST, "index.html"), "w", encoding="utf-8") as f:
        f.write(shell)

    total = sum(e["notes"] for e in index)
    print(f"\nbuilt {len(index)} mindmaps, {total} notes -> site/dist")


if __name__ == "__main__":
    main()
