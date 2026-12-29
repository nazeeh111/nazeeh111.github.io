"""Build the offline AJT reader from the published page and its pinned paper sources."""

import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "research/nowhere-zero"
BASE = "nazeeh111/open-mathematics"
PROBLEM = "problems/27-alon-jaeger-tarsi"
MANUAL = """# Two bases and one more factor in characteristic five

Nazeeh Abdul-Hadi · Preprint · Revised 29 December 2026

Open [index.html](index.html) after extracting this archive. The five interactive examples run locally. The [paper](paper.pdf) has six vector figures, a reference list and a description of contributions. [citation.bib](citation.bib) contains the citation. External references and the research index require a connection.

## Read the proof

* Section 1 defines a witness and gives both minima and both next counts. Figure 1 gives the two-variable example.
* Sections 2–3 explain the temporary copy, why a coefficient gives a point and how the original problem fits the stronger version.
* Sections 4–5 bound the number of affine dimensions lost and describe small polynomial supports. Sections 6–8 prove the lower bounds through eight. Appendices A–C give arguments for other fields. Appendix D gives a direct proof of the ordinary counts in dimensions three and four. Appendices E and F classify equality for even and odd dimensions, find the next ordinary counts and count how many vectors a minimizing hyperplane removes. Appendix G proves the gaps after deletion.

Guoqing Wang and Wenkai Yang proved the original unrestricted result. The paper and reader's guide discuss related results of Amir Jafari and Jonas J. Gebendorfer and credit yhay81 for the public formalization. The paper's final section describes the contributions of Nazeeh Abdul-Hadi and OpenAI Codex.

## Reproduce the checks

From this extracted directory, run the following commands with Python 3.11 or later and Node 20 or later.

~~~sh
python3 -IB anc/replay.py
python3 -IB dimension15/pair_cuts.py
node tools/check-nowhere-zero.cjs
~~~

The [earlier dimension-fifteen table](dimension15/pair-cuts.md) has a separate short proof and an exact calculation. It illustrates a limitation of the original search. The [computation guide](anc/README.md) documents the checks in the paper. [The Lean project](anc/complete/README.md) includes the public proof with its own license and local extensions. Building the formal proof requires Lean 4.33.1 and the pinned mathlib dependencies. Lean checks examples for all 32 entries of Table 1, the exact counts through dimension four and specific numerical inequalities. The classifications at equality, the gaps and the remaining sharp lower bounds have written proofs.

To typeset the paper, run the following command three times with a TeX distribution including amsart, Latin Modern and TikZ.

~~~sh
pdflatex -interaction=nonstopmode -halt-on-error -no-shell-escape graded.tex
~~~

This produces graded.pdf. The enclosed copy is called paper.pdf. File hashes are in SHA256SUMS. To check them on macOS use shasum -a 256 -c SHA256SUMS. On Linux use sha256sum -c SHA256SUMS.

[Versioned research record](https://github.com/nazeeh111/open-mathematics/blob/REVISION/problems/27-alon-jaeger-tarsi/verification.md)
"""


def material(source):
    payload = {name: (SITE / name).read_bytes() for name in
               ("plane.js", "guide.js", "guide.css", "paper.pdf", "citation.bib")}
    if payload["paper.pdf"] != (source / "graded.pdf").read_bytes():
        raise ValueError("Paper differs from the source repository")
    html = (SITE / "index.html").read_text(encoding="utf-8")
    match = re.search(r"open-mathematics/blob/([a-f0-9]{40})/" + PROBLEM + r"/complete/README.md", html)
    if not match:
        raise ValueError("Missing permanent Lean link")
    rev = match[1]
    html = html.replace('href="/research/', 'href="https://nazeeh111.github.io/research/')
    html = html.replace(
        '<a href="graded-package.zip" download>Offline package</a>',
        '<a href="README.md">Reading guide</a>')
    html = html.replace(
        f'https://raw.githubusercontent.com/{BASE}/{rev}/{PROBLEM}/graded-arxiv.zip',
        'graded.tex').replace("LaTeX &amp; checks", "LaTeX source")
    html = html.replace(f'https://github.com/{BASE}/blob/{rev}/{PROBLEM}/complete/README.md',
                        'anc/complete/README.md')
    html = html.replace(f'https://github.com/{BASE}/blob/{rev}/{PROBLEM}/complete/Sharp.lean',
                        'anc/complete/Sharp.lean')
    # The historical table has its own proof and checks, separate from the paper.
    for name in ("pair-cuts.md", "PairCuts.lean", "pair_cuts.py", "feasible_line15.json"):
        local = "dimension15/" + name
        payload[local] = (source / local).read_bytes()
        html = html.replace(f'https://github.com/{BASE}/blob/{rev}/{PROBLEM}/{local}', local)
    payload["index.html"] = html.encode()
    payload["README.md"] = MANUAL.replace("REVISION", rev).encode()
    payload["tools/check-nowhere-zero.cjs"] = (ROOT / "tools/check-nowhere-zero.cjs").read_bytes()
    # Re-read from the checkout, comparing each file with the source archive.
    with ZipFile(source / "graded-arxiv.zip") as archive:
        for info in archive.infolist():
            name = info.filename
            if name in payload or "\\" in name or ".." in name.split("/"):
                raise ValueError(f"Invalid or duplicate path {name}")
            if name == "graded.tex":
                src = source / name
            elif name.startswith("anc/complete/"):
                src = source / name.removeprefix("anc/")
            elif name.startswith("anc/"):
                src = source / ("verification/" + name.removeprefix("anc/"))
            else:
                raise ValueError(f"Unexpected path {name}")
            if not src.resolve().is_relative_to(source.resolve()):
                raise ValueError(f"Path escapes source folder {name}")
            data = src.read_bytes()
            if data != archive.read(info):
                raise ValueError(f"Different content for {name}")
            payload[name] = data
    for name in ("graded.tex", "anc/replay.py", "anc/complete/Answers.lean",
                 "anc/complete/upstream/LICENSE", "anc/complete/upstream/NOTICE"):
        if name not in payload:
            raise ValueError(f"Missing {name}")
    payload["SHA256SUMS"] = "".join(
        f"{sha256(data).hexdigest()}  {name}\n" for name, data in sorted(payload.items())
    ).encode()
    return payload


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="The 27-alon-jaeger-tarsi directory")
    parser.add_argument("--check", action="store_true", help="Compare the existing archive")
    args = parser.parse_args()
    files = material(args.source)
    out = BytesIO()
    with ZipFile(out, "w") as archive:
        for name, data in sorted(files.items()):
            entry = ZipInfo(name, (2026, 12, 29, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
    dest = SITE / "graded-package.zip"
    if args.check:
        # Compare contents, allowing different DEFLATE implementations.
        with ZipFile(dest) as actual:
            if actual.namelist() != sorted(files) or any(
                    actual.read(f) != data for f, data in files.items()):
                raise ValueError("Archive differs from its inputs")
    else:
        dest.write_bytes(out.getvalue())
    print(f"{len(files)} members, SHA-256 {sha256(dest.read_bytes()).hexdigest()}")


if __name__ == "__main__":
    main()
