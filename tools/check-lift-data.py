"""Bind the interactive heat comparison to a published parallel-qsp checkout."""
import csv
import json
from pathlib import Path
import subprocess
import sys


def check(ok, why):
    if not ok:
        raise ValueError(why)


def main(repo):
    site = Path(__file__).resolve().parents[1] / "research" / "parallel-lift"
    source = site / "index.html"
    text = source.read_text(encoding="utf-8")
    data = (site / "data.js").read_text(encoding="utf-8").strip()
    check(data.startswith("window.heatCases = ") and data.endswith(";"), "data wrapper")
    heat = repo / "lift" / "heat"
    subprocess.run([sys.executable, "-BSO", str(repo / "software" / "lift_bench.py"), str(heat)],
                   check=True)
    table = []
    with (heat / "heat.csv").open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            table.append({"m": int(row["m"]), "drift": int(row["drift"]),
                          "time": row["tau_lo"], "error": row["uniform_error"],
                          "lo": row["K_lo"], "hi": row["K_hi"],
                          "na": int(row["cyclic_rule"]), "nb": int(row["trial_rule"]),
                          "nc": int(row["mixture_rule"])})
    actual = json.loads(data[len("window.heatCases = "):-1])
    check(len(table) == 16 and json.dumps(actual, sort_keys=True) == json.dumps(
          table, sort_keys=True), "display record")
    check("204,945" in text and "80,593" in text and "73,780" in text, "initial counts")
    check(table[-1]["error"] in text and table[-1]["lo"] in text, "initial cost or error")
    check((repo/"paper/lift.pdf").read_bytes() == (site/"lift.pdf").read_bytes(), "PDF bytes")
    print("Verified all 16 displayed records, the initial state and the preprint PDF.")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
