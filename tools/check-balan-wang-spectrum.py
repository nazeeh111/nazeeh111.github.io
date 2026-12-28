"""Compare the three spectrum views to the reproducible seven-row example."""
import argparse
import csv
from decimal import Decimal as D
from itertools import combinations
import json
from pathlib import Path
import re

PAGE = Path(__file__).resolve().parents[1] / "research/balan-wang"


def require(ok, name):
    if not ok:
        raise ValueError(name)


def check(root):
    html = (PAGE / "index.html").read_text(encoding="utf-8")
    css = (PAGE / "spectrum.css").read_text(encoding="utf-8")
    require('href="spectrum.css"' in html and 'href="#spectrum"' in html, "missing entry point")
    region = html.split('<section id="spectrum"', 1)[1].split("</section>", 1)[0]
    with (root / "gain/spectra.csv").open(encoding="utf-8", newline="") as f:
        data = list(csv.DictReader(f))
    spectra = {row["rows"]: row for row in data}
    require(len(data) == 35 and list(spectra) == [
        " ".join(map(str, ids)) for ids in combinations(range(7), 4)
    ], "block list")
    frame = json.loads((root / "certificates/frames/m4.json").read_bytes())
    tail = json.loads((root / "gain/tail.jsonl").read_bytes().splitlines()[0])
    selected = {"weak": frame["witness"], "tail": tail["witness"], "first": list(range(4))}
    require(region.count('name="which-block"') == len(selected), "selector count")
    inputs = re.findall(r"<input\b[^>]*>", region)
    require(sum(bool(re.search(r"\schecked\b", t)) for t in inputs) == 1
            and region.count("<figure ") == 3, "default view")
    require("width: var(--length)" in css and "@media print" in css, "bar style")
    require("max-width: 32rem" in css and "minmax(0, 1fr)" in css, "mobile grid")
    for key, ids in selected.items():
        slug = "mode-" + key
        require(f'id="{slug}" name="which-block"' in region, "selector " + key)
        require(f'<label for="{slug}">' in region and f'#{slug}:checked ~ .{slug}' in css,
                "link between selector and figure")
        require((f'id="{slug}" name="which-block" checked' in region) == (key == "weak"),
                "wrong default")
        rows = " ".join(map(str, ids))
        fig = region.split(f'<figure class="modes {slug}" data-rows="{rows}">', 1)[1].split(
            "</figure>", 1)[0]
        source = spectra[rows]
        require("<strong>Rows " + ", ".join(str(x+1) for x in ids) + "</strong>" in fig,
                "one-based display labels")
        require(f'Tail sum <span>{source["tail"]}</span>' in fig, "tail value")
        widths = re.findall(r'--length: ([\d.]+)%', fig)
        labels = re.findall(r'class="mode-number">([\d.]+)<', fig)
        require(len(widths) == len(labels) == 4, "bar count")
        for j, (width, value) in enumerate(zip(widths, labels), 1):
            require(source[f"s{j}"] == value, "singular value")
            require(D(0) < D(width) < D(100) and
                    abs(D(width) - D(value)*100/D("1.5")) < D(".000005"), "bar scale")
    print("Three choices, 12 singular values, three tail sums and all row labels match.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("problem_directory", type=Path)
    check(parser.parse_args().problem_directory)
