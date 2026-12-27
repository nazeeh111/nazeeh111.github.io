"""Verify every illustrated root swap against a local parallel-QSP checkout."""
from argparse import ArgumentParser
from csv import DictReader
from fractions import Fraction
from math import ceil, comb, factorial, prod
from pathlib import Path
import json
import sys


def peak(group, B):
    """Find a sample numerically. The global upper test is independent of it."""
    points = [(x / B, y / B) for x, y in group]

    def value(t):
        return prod((x - t)**2 + y*y for x, y in points)

    p = max(range(-512, 513), key=lambda i: value(i / 512))
    if abs(p) == 512:
        return (B if p == 512 else -B)
    a, b = (p - 1) / 512, (p + 1) / 512
    for _ in range(64):
        x, y = (2*a + b) / 3, (a + 2*b) / 3
        if value(x) < value(y):
            a = x
        else:
            b = y
    return round(B * ((a + b) / 2))


def repack(root):
    from reflection_check import check, input_check, factor_bound
    from verify import read, require

    cases = []
    folder = root / "reflection"
    with (folder / "certified.csv").open() as file:
        table = list(DictReader(file))
    require([int(r["D"]) for r in table] == list(range(14, 55, 4)), "wrong cohort")
    for row in table:
        d = int(row["D"])
        p = read(folder / f"gauss-{d}.json")
        doc = read(folder / f"gauss-{d}.proof.json")
        expected = [Fraction(0) if i % 2 else Fraction((-4)**(i//2), factorial(i//2))
                    for i in range(2*d + 1)]
        require(list(map(Fraction, p)) == expected, "wrong Gaussian")
        _, z, B, _ = input_check(doc, p)
        require(doc["stage"] == "winner", "incomplete source proof")
        # Global optimality is checked separately by reflection_batch.py.
        # Here verify the winning assignment's continuous cost at both ends.
        candidate = dict(doc, stage="candidate")
        lo, hi = check(candidate, p, require_complete=False)["bounds"]
        price = lambda a: ceil(73780*a*a)
        require(price(lo) == price(hi) == int(row["direct_runs"]), "wrong cost")
        require(Fraction(row["excess_lo"]) <= lo-1 <= hi-1 <=
                Fraction(row["excess_hi"]), "wrong excess")
        require(int(row["partitions"]) == comb(d, d//2)//2, "wrong count")
        require(int(row["representatives"]) == 1 + len(doc["cuts"]), "wrong cuts")
        left = [w in (-1, 2) for w in doc["best"]]
        right = [w in (1, 2) for w in doc["best"]]
        require(sum(left) + sum(right) == d // 2, "unbalanced")
        swaps = []
        for j, first in enumerate(right):
            # Prefer a mirror swap. Otherwise continue cyclically in file order.
            other = next((j+k) % len(z) for k in range(len(z))
                         if left[(j+k) % len(z)] != first)
            lower = upper = Fraction(1)
            S = 1 << 48
            for bin_one in (False, True):
                group = [(x, y) for i, (x, y) in enumerate(z)
                         if (right[i] ^ (i == j)) == bin_one]
                group += [(-x, y) for i, (x, y) in enumerate(z)
                          if (left[i] ^ (i == other)) == bin_one]
                require(len(group) == d // 2, "swap changed degree")
                t = peak(group, B)
                raw = prod((x-t)**2 + y*y for x, y in group)
                norm = prod(x*x + y*y for x, y in group)
                top = max(S, raw*S//norm) + 512
                lower *= factor_bound(group, B, S, top, t)
                upper *= Fraction(top, S)
            require(hi < lower <= upper and price(lower) == price(upper),
                    "could not certify swap cost")
            swaps.append([other, price(lower)])
        print("degree", 2*d, len(swaps), "swaps", min(t for _,t in swaps),
              "to", max(t for _,t in swaps), flush=True)
        cases.append(dict(degree=2*d, partitions=int(row["partitions"]),
                          survivors=int(row["representatives"]),
                          direct=price(hi), excess=row["excess_hi"],
                          centers=[[round(x/B, 9), round(y/B, 9)] for x,y in z],
                          best=doc["best"], swaps=swaps))
    return cases


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="trusted problems/parallel-qsp directory")
    parser.add_argument("--export", type=Path, help="create a fresh data file")
    args = parser.parse_args()
    sys.path.insert(0, str((args.source / "software").resolve()))
    data = repack(args.source)
    text = "const filters = " + json.dumps(data, separators=(",", ":")) + ";\n"
    if args.export:
        with args.export.open("x") as out:
            out.write(text)
    else:
        site = Path(__file__).resolve().parents[1] / "research/parallel-windows"
        if (site / "filters.js").read_text() != text:
            raise ValueError("chart data differs from the certified results")
        if (site / "windows.pdf").read_bytes() != (args.source / "paper/windows.pdf").read_bytes():
            raise ValueError("PDF differs")
    print("Verified", len(data), "filters and", sum(len(r["swaps"]) for r in data), "swaps.")


if __name__ == "__main__":
    main()
