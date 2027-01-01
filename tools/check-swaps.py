"""Check the reader's exact maximizers for all three arrays and all 13 labels.

Run python3 -B tools/check-swaps.py PATH/TO/problems/balan-wang.
"""
from fractions import Fraction
from math import isqrt
from pathlib import Path
import subprocess
import sys
import json

site = Path(__file__).resolve().parent.parent / "research/balan-wang"
base = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(base / "opposite"))
from middle import search
from check_middle import verify
from audit import table


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


code = r"""
const {arrays,best,lowerRoot} = require(process.argv[1]);
const pack = {};
for (const key of Object.keys(arrays)) {
  const maxima = [];
  for (let k = 0; k < 13; k++) {
    const {i,j,u,v,p,q} = best(key,k);
    maxima.push({i,j,u,v,p,q,root:lowerRoot(p,q)});
  }
  pack[key] = {rows:arrays[key], maxima};
}
console.log(JSON.stringify(pack, (k,v) => typeof v === "bigint" ? v.toString() : v));
"""
results = json.loads(subprocess.check_output(["node", "-e", code, str(site / "swap.js")]))
require(set(results) == {"random-7", "fourier-7", "paley-7"}, "designs")
for name, data in results.items():
    src = json.loads((base / "orbits/unit" / (name + ".json")).read_text())
    require([[int(x) for x in row] for row in data["rows"]] == src["rows"], name)
    require(len(data["maxima"]) == 13, "labels")
    d = table(src["rows"])
    for i, result in enumerate(data["maxima"]):
        goal = search(src, i)
        require(i == result["i"], "anchor")
        j = result["j"]
        u, v = result["u"], result["v"]
        sets = [[k for k in range(13) if row["mask"] & (1 << k)] for row in (u,v)]
        goal["edge"] = [i, j, *sets]
        # This verifier checks the browser's actual choice, including ties.
        W, _ = verify(src, goal)
        require(W == Fraction(int(result["p"]), int(result["q"])), "ratio")
        require(int(result["root"]) == isqrt(W.numerator // W.denominator), "square root")
        for mask, row in zip(sets, (u, v)):
            require(d[frozenset(mask + [i])] == int(row["y"]), "starting minor")
            require(d[frozenset(mask + [j])] == int(row["x"]), "ending minor")
    print("Verified all 13 choices on", name, flush=True)
