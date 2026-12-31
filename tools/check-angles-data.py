"""Build or check the online reader from the same rational input as the preprint."""

import json
from argparse import ArgumentParser
from fractions import Fraction as Q
from importlib.util import module_from_spec, spec_from_file_location
from itertools import combinations, pairwise
from math import ceil, comb
from pathlib import Path


def need(test, text):
    if not test:
        raise ValueError(text)


def fine_bounds(row):
    """Work on each half, then sharpen Bernstein upper bounds by rational subdivision."""
    upper = lower = Q(1)
    for sign in (-1, 1):
        b = [Q(1)]
        for a in row:
            p = [Q(0)] * (len(b) + 1)
            for i, v in enumerate(b):
                p[i] += v
                p[i + 1] += v * (1 + sign * a)
            b = p
        pending = [[v / comb(4, i) for i, v in enumerate(b)]]
        count = 0
        while pending:
            count += 1
            need(count < 400, "subdivision did not terminate")
            b = pending.pop()
            lower = max(lower, abs(b[0]), abs(b[-1]))
            up = max(map(abs, b))
            if up - lower <= Q(1, 10**28):
                upper = max(upper, up)
                continue
            left = [b[0]]
            right = [b[-1]]
            while len(b) > 1:
                b = [(b[j] + b[j + 1]) / 2 for j in range(len(b) - 1)]
                left.append(b[0])
                right.append(b[-1])
            pending.extend([left, right[::-1]])
    return lower, upper


def table(folder):
    """Check the Bernstein boxes and verify all decimal endpoints before export."""
    base = folder / "edges"
    code = spec_from_file_location("bernstein", base / "independent/check.py")
    reader = module_from_spec(code)
    code.loader.exec_module(reader)
    answer = json.loads((base / "independent/answer.json").read_bytes())
    need(
        reader.verify({"response": answer})["status"] == "verified", "independent check"
    )
    inp = base / "perturbed.input.json"
    need(
        inp.read_bytes() == (base / "independent/perturbed.input.json").read_bytes(),
        "input",
    )
    ref = json.loads(inp.read_bytes())
    d = ref["den"]
    roots = [a for a, m in ref["slopes"] if m == 1]
    need(len(roots) == 8 and sum(roots) == 0 and len(set(roots)) == 8, "inventory")
    z = [Q(a, d) for a in roots]
    rows = []
    for tail in combinations(range(1, 8), 3):
        take = (0, *tail)
        f = fine_bounds([z[t] for t in take])
        g = fine_bounds([a for t, a in enumerate(z) if t not in take])
        low, high = f[0] * g[0], f[1] * g[1]
        need(1 <= low <= high and high - low < Q(1, 10**12), "price")
        trials = [ceil(295120 * x**4) for x in (low, high)]
        need(trials[0] == trials[1], "inexact trials")
        need(high < 800, "serialize scaled integer exactly")
        rows.append(
            {
                "key": "".join(str(t + 1) for t in take),
                "rise": abs(sum(roots[i] for i in take)),
                "lo": (low - 1) * 10**13 // 1,
                "hi": ceil((high - 1) * 10**13),
                "trials": str(trials[0]),
            }
        )
    need(len(rows) == comb(7, 3), "number")
    rows.sort(key=lambda r: r["lo"])
    need(
        all(a["hi"] < b["lo"] for a, b in pairwise(rows)),
        "rank ambiguous",
    )
    need(rows[0]["key"] == "1367" and rows[1]["key"] == "1278", "optima")
    need(min(rows, key=lambda r: r["rise"]) == rows[1], "slope winner")
    return {"den": d, "numerators": roots, "rows": rows}


def main():
    a = ArgumentParser(description=__doc__)
    a.add_argument("input", type=Path)
    a.add_argument("--write", action="store_true")
    opt = a.parse_args()
    page = Path(__file__).resolve().parents[1] / "research" / "parallel-angles"
    payload = (
        "window.angleRows = "
        + json.dumps(table(opt.input), separators=(",", ":"))
        + ";\n"
    )
    data = page / "data.js"
    pdf = page / "angles.pdf"
    if opt.write:
        page.mkdir(exist_ok=True, parents=True)
        data.write_text(payload)
        pdf.write_bytes((opt.input / "paper/angles.pdf").read_bytes())
    need(data.read_text() == payload, "data differ from continuous certificates")
    need(
        pdf.read_bytes() == (opt.input / "paper/angles.pdf").read_bytes(), "PDF differs"
    )
    print("All 35 ranks, slope numerators, costs, trial ceilings and the paper match.")


if __name__ == "__main__":
    main()
