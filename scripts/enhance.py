import json
import re
import hashlib
import subprocess
import shutil
from pathlib import Path
from zipfile import ZipFile
import xml.etree.ElementTree as ET

ROOT = Path("research/odt")
CACHE = Path("research/cache")

NS = {
    "text": "urn:oasis:names:tc:opendocument:xmlns:text:1.0",
    "style": "urn:oasis:names:tc:opendocument:xmlns:style:1.0",
    "fo": "urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0",
    "office": "urn:oasis:names:tc:opendocument:xmlns:office:1.0"
}

def tag(prefix, name):
    return "{" + NS[prefix] + "}" + name

def extract_odt(path):
    with ZipFile(path) as z:
        root = ET.fromstring(z.read("content.xml"))
        styles = {}

        trees = [root]

        if "styles.xml" in z.namelist():
            trees.append(ET.fromstring(z.read("styles.xml")))

        for tree in trees:
            for s in tree.iter(tag("style", "style")):
                name = s.get(tag("style", "name"))
                parent = s.get(tag("style", "parent-style-name"))
                props = s.find(tag("style", "text-properties"))

                weight = (
                    props.get(tag("fo", "font-weight"))
                    if props is not None else None
                )

                styles[name] = {
                    "parent": parent,
                    "weight": weight
                }

        def bold_style(name, seen=None):
            seen = set() if seen is None else seen
            if not name or name in seen:
                return None
            seen.add(name)
            s = styles.get(name, {})
            weight = s.get("weight")
            if weight is not None:
                return weight == "bold" or (
                    weight.isdigit() and int(weight) >= 700
                )
            return bold_style(s.get("parent"), seen)

        def collect(node, inherited=False):
            result = []
            own = bold_style(node.get(tag("text", "style-name")))
            bold = inherited if own is None else own

            if node.text:
                result.append((node.text, bold))

            for child in node:
                if child.tag == tag("text", "s"):
                    count = int(child.get(tag("text", "c"), "1"))
                    result.append((" " * count, bold))
                elif child.tag == tag("text", "tab"):
                    result.append(("\t", bold))
                elif child.tag == tag("text", "line-break"):
                    result.append(("\n", bold))
                else:
                    result.extend(collect(child, bold))

                if child.tail:
                    result.append((child.tail, bold))

            return result

        records = []
        headings = {}

        def walk(node, depth=0):
            if node.tag == tag("text", "list"):
                depth += 1

            if node.tag in (
                tag("text", "p"),
                tag("text", "h")
            ):
                pieces = collect(node)
                text = "".join(t for t, b in pieces).strip()

                if not text:
                    return

                bold_parts = []
                previous_bold = False

                for t, b in pieces:
                    if b:
                        if previous_bold and bold_parts:
                            bold_parts[-1] += t
                        else:
                            bold_parts.append(t)
                    previous_bold = b

                if node.tag == tag("text", "h"):
                    level = int(
                        node.get(tag("text", "outline-level"), "1")
                    )
                    for k in list(headings):
                        if k >= level:
                            del headings[k]
                    headings[level] = text

                records.append({
                    "document": path.name,
                    "paragraph": len(records) + 1,
                    "text": text,
                    "bold": [
                        t.strip() for t in bold_parts if t.strip()
                    ],
                    "heading": list(headings.values()),
                    "list_depth": depth,
                    "style": node.get(
                        tag("text", "style-name"), ""
                    ),
                    "is_heading": node.tag == tag("text", "h")
                })

                return

            for child in node:
                walk(child, depth)

        body = root.find("office:body/office:text", NS)

        if body is not None:
            walk(body)

        return records

def extract_pdf(path):
    if not shutil.which("pdftotext"):
        return None

    result = subprocess.run(
        ["pdftotext", "-layout", str(path), "-"],
        capture_output=True,
        text=True,
        check=True
    )

    records = []

    for page, content in enumerate(
        result.stdout.split("\f"), 1
    ):
        for line in content.splitlines():
            if line.strip():
                records.append({
                    "document": path.name,
                    "page": page,
                    "text": line.strip(),
                    "bold": [],
                    "heading": [],
                    "list_depth": 0
                })

    return records

total = 0
processed = 0
cached = 0
samples = []

for path in sorted(ROOT.iterdir()):
    if path.suffix.lower() not in (".odt", ".pdf"):
        continue

    stat = path.stat()

    fingerprint = hashlib.sha256(
        f"v1:{path.name}:{stat.st_size}:{stat.st_mtime_ns}".encode()
    ).hexdigest()

    dest = CACHE / (fingerprint + ".jsonl")

    if dest.exists():
        with dest.open() as f:
            count = sum(1 for _ in f)
        total += count
        cached += 1
        print(f"CACHED: {path.name} — {count:,} records")
        continue

    try:
        if path.suffix.lower() == ".odt":
            records = extract_odt(path)
        else:
            records = extract_pdf(path)

        if records is None:
            print(f"DEFERRED PDF: {path.name}")
            continue

        temp = dest.with_suffix(".tmp")

        with temp.open("w", encoding="utf-8") as f:
            for record in records:
                f.write(
                    json.dumps(record, ensure_ascii=False) + "\n"
                )

        temp.replace(dest)

        total += len(records)
        processed += 1

        print(f"EXTRACTED: {path.name} — {len(records):,} records")

        candidates = [
            r for r in records
            if r["bold"] and not r.get("is_heading")
        ]

        if candidates:
            samples.append(candidates[0])

        del records

    except Exception as e:
        print(f"ERROR: {path.name}: {e}")

print("\n=== ENHANCE: EXTRACTION SUMMARY ===")
print(f"Documents processed: {processed}")
print(f"Documents cached: {cached}")
print(f"Paragraphs/lines: {total:,}")

print("\n=== SAMPLE STRUCTURED RESEARCH ===")

for r in samples[:8]:
    print(json.dumps({
        "document": r["document"],
        "bold": r["bold"][:4],
        "heading": r["heading"],
        "text": r["text"][:400]
    }, ensure_ascii=False, indent=2))

print("\nOriginal research files untouched.")
print("No AI requests made.")
print("No geographical database changes.")
