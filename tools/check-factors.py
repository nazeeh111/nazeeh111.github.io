"""Independently verify every plotted power and interval against the archive.

Run from a trusted source checkout. Without --emit the input files are
compared, and neither the studies nor the two pages are modified.
"""

import csv
import json
import sys
from argparse import ArgumentParser
from fractions import Fraction as Q
from math import ceil
from pathlib import Path


def rounded(l, u, n):
    a, b = (2 * l * 10**n + 1) // 2, (2 * u * 10**n + 1) // 2
    if a != b:
        raise ValueError("ambiguous rounded display")
    return float(Q(a, 10**n))


def powers(source):
    from cheb_power_check import check as inspect
    from check import exclude, peaks, roots
    from power_words import capped_runs
    from verify import read, require

    a, b, c, k = roots()
    exclude(a, b, c, k)
    out = []
    data = source / "powers"
    with (data / "certified.csv").open() as f:
        cases = {rec["id"]: rec for rec in csv.DictReader(f)}
    for p in range(3, 32, 2):
        case = f"t4-{p}"
        report = inspect(read(data / f"{case}.proof.json"), [4, p])
        row = cases[case]
        x, y, l, u = max(peaks(p), key=lambda w: w[2])
        n = ceil(73780 * u**4)
        require(n == ceil(73780 * l**4), "triangular budget")
        low, high = report["bounds"]
        require(Q(row["K_lo"]) <= low <= high <= Q(row["K_hi"]), "rounded price")
        require(
            min(n, 85142057)
            == int(row["direct_runs"])
            == ceil(73780 * low**4)
            == ceil(73780 * high**4),
            "direct optimum",
        )
        require((l > k[1] if p < 17 else u < k[0]), "transition")
        wl, wu = capped_runs(p, 4)
        require(wl == wu == int(row["word_same_cap_runs_hi"]), "signed bound")
        out.append([p, rounded(x, y, 8), rounded(l, u, 8), n, wl])
    return out


def markers(source):
    from cases import transform
    from markers_check import check
    from verify import read, require

    out = []
    for kind, t in [("power", 0), ("cos", 4), ("cheb", 0)]:
        case = (kind, 16, 2, t)
        key = f"{kind}-16-2-{t}"
        doc = read(source / "markers" / (key + ".json"))
        core = read(source / "joins" / (key + ".json"))["core"]
        report = check(core, doc, expected=transform(*case), optimal=True)
        b = doc["B"]
        positions = []
        for m, (x, r) in zip(sorted(doc["points"]), doc["witness"], strict=True):
            l, u = max(-b, x - r), min(b, x + r)
            require(l <= m <= u, "matching marker")
            positions.append([round(z / b, 12) for z in [m, l, u, x]])
        out.append([key, report["boxes"], positions])
    return out


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--emit", type=Path)
    args = parser.parse_args()
    source = args.source.resolve()
    sys.path[:0] = [str(source / "checks" / "powers"), str(source / "software")]
    from marker_orbit_check import check as verify_chain, read as read_chain
    for name, expected, levels in [
        ("one", Q(1), (Q(1648, 1000), Q(1649, 1000))),
        ("chebyshev", Q(372, 439), (Q(27182818284, 10**10), Q(27182818285, 10**10))),
        ("three-quarters", Q(3, 4), (Q(33, 10), Q(345, 100))),
    ]:
        rec = verify_chain(read_chain(source / "orbits" / (name + ".json")), name == "chebyshev")
        if not (rec["density"] == expected and rec["lower"] <= min(levels)
                and rec["upper"] >= max(levels)):
            raise ValueError("the response parameter lies outside the proved interval")
    print("All five Chebyshev parameter choices covered")
    for name, rows in [("powers", powers(source)), ("spread", markers(source))]:
        data = f"const cases = {json.dumps(rows, separators=(',', ':'))};\n"
        if args.emit:
            (args.emit / (name + ".data")).write_text(data)
        else:
            site = Path(__file__).resolve().parents[1] / "research" / f"parallel-{name}"
            if (site / "data.js").read_text() != data:
                raise ValueError("the plotted data differ from the archive")
            if (site / (name + ".pdf")).read_bytes() != (
                source / "paper" / (name + ".pdf")
            ).read_bytes():
                raise ValueError("the linked PDF differs from the archive")
        print(name, len(rows), "cases verified")
