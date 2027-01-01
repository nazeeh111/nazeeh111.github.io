"""Check the comparison against the cited source revision and its rational certificates."""
import csv
from fractions import Fraction
import json
from math import comb, ceil
from pathlib import Path
import re
import subprocess
import sys


def check(ok, message):
    if not ok:
        raise ValueError(message)


def table(path, key):
    with path.open(encoding="utf-8") as source:
        rows = list(csv.DictReader(source))
    check([int(r[key]) for r in rows] == [7, 15, 31, 63], str(path))
    return {int(r[key]): r for r in rows}


def main(repo):
    site = Path(__file__).resolve().parents[1] / "research" / "parallel-circles"
    text = (site / "index.html").read_text(encoding="utf-8")
    data = (site / "data.js").read_text(encoding="utf-8").strip()
    prefix = "window.ratioCases = "
    check(data.startswith(prefix) and data.endswith(";"), "data wrapper")
    display = json.loads(data[len(prefix):-1])
    check([row["m"] for row in display] == [7, 15, 31, 63], "degree choices")
    src = repo / "ratios"
    code = repo / "software"
    study = src / "study"
    comparison = src / "compare"
    for script, args in [
        (src / "check.py", ["--local"]),
        (code / "ratio_bench.py", [study]),
        (code / "ratio_compare.py", [repo, study, comparison]),
    ]:
        subprocess.run([sys.executable, "-BSO", str(script), *map(str, args)], check=True)
    summary = table(study / "summary.csv", "pairs")
    compare = table(comparison / "comparison.csv", "m")
    for row in display:
        m = row["m"]
        a, b = summary[m], compare[m]
        expected = {
            "m": m, "alt": int(a["cyclic_trials"]), "cuts": int(b["lift_trials"]),
            "polish": int(b["polish_trials"]), "best": int(a["direct_trials"]),
            "mix": 73780, "lo": a["K_lo"], "hi": a["K_hi"], "bias": a["bias_hi"],
            "classes": f"{comb(2*m,m)//2:,}", "groups": int(a["buckets"]),
        }
        check(json.dumps(row, sort_keys=True) == json.dumps(expected, sort_keys=True), m)
        bound = Fraction(m, 7*(m-1)**2)
        check(0 <= Fraction(row["bias"])-bound < Fraction(1, 10**10), "outward bias")
        check({ceil(73780*Fraction(row[k])**4) for k in ("lo","hi")} == {row["best"]},
              "ideal trials")
    last = display[-1]
    for k in ("alt", "cuts", "polish", "best", "mix", "groups", "lo", "hi", "bias", "classes"):
        value = last[k]
        check((f"{value:,}" if isinstance(value, int) else value) in text, "initial "+k)
    paths = re.findall(r'https://github.com/nazeeh111/open-physics/(?:tree|blob)/'
                       r'([0-9a-f]{40})/problems/parallel-qsp/([^"#?]+)', text)
    check(len(paths) >= 7 and len(set(rev for rev, _ in paths)) == 1, "versioned links")
    for _, target in paths:
        check((repo / target).exists(), target)
    check((repo / "paper/circles.pdf").read_bytes() == (site / "circles.pdf").read_bytes(),
          "PDF bytes")
    print("Verified all four records, the initial state, cited files and the preprint PDF.")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
