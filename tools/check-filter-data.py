"""Compare the two trial explorers with the committed price tables and mesh proof."""

from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def require(test, note):
    if not test:
        raise ValueError(note)


def table(src, name):
    with (src / name).open(newline="", encoding="utf8") as f:
        return list(csv.DictReader(f))


def records(src, name):
    if name == "waves":
        out = []
        for x in table(src, "tones/certified.csv"):
            i = int(x["frequency"])
            b = int(x["depth"])
            require(int(x["degree"]) == 4 * b, "degree")
            require(int(x["direct_trials"]) == 73780, "direct count")
            lower = [int(x[k + "_trials_lo"]) for k in ("standard", "relaxed")]
            price = [x[k + "_W_lo"].split(".")[0] for k in ("standard", "relaxed")]
            require(int(x["direct_W"]) == b + 1, "direct price")
            out.append(
                {
                    "key": str(i),
                    "b": b,
                    "results": [[73780, *lower], [b + 1, *map(int, price)]],
                    "upper": [int(x[k + "_trials_hi"]) for k in ("fold", "appendix")],
                }
            )
        require(
            len(out) == 11 and out[-1]["results"][0] == [73780, 28881610, 2972116],
            "cosine comparison",
        )
        return {"rows": out}
    a = table(src, "combs/certified.csv")
    z = table(src, "combs/resources.csv")
    out = []
    for row, money in zip(a, z, strict=True):
        m, p, b = map(int, (row["m"], row["p"], row["depth"]))
        require(b == p + m // 2 and int(row["degree"]) == 4 * b, "depth")
        require(all(row[k] == money[k] for k in ("m", "p", "depth")), "row key")
        pair = []
        for prefix, r in [("", row), ("scaled_", money)]:
            for key in ("split", "mixed"):
                require(
                    r[prefix + key + "_lo"] == r[prefix + key + "_hi"], "trials open"
                )
            pair.append(
                [
                    int(r[prefix + k])
                    for k in ("direct", "split_hi", "signed", "appendix", "mixed_hi")
                ]
            )
        require(pair[0][0] == 73780 and pair[1][0] == 11805 * p, "sampling rule")
        out.append(
            {"key": f"{m}-{p}", "b": b, "results": pair, "bias": row["approx_trace_hi"]}
        )
    require(len(out) == 21, "Gaussian cases")
    require(
        next(x for x in out if x["key"] == "64-256")["results"][0]
        == [73780, 8182269, 295120, 78610681, 52],
        "Gaussian comparison",
    )
    sys.path.insert(0, str(src / "software"))
    from mesh import angles
    from mesh_check import check
    from verify import certify_layers, coefficients, read

    doc = read(src / "meshes/entropy-28-2-0.json")
    _, limits = check(doc)
    B, points = certify_layers(coefficients(doc["polynomial"]), doc["roots"])
    geometry = [[round(t, 8) for t in angles(B, x)] for x in points]
    brackets = [
        r for r in table(src, "meshes/certified.csv") if r["case"] == "entropy-28-2-0"
    ]
    require(len(brackets) == len(limits) == 29, "budget range")
    paths = []
    for i in (3, 4):
        indices = next(b["path"] for b in doc["blocks"] if len(b["path"]) == i)
        paths.append(
            {
                "indices": indices,
                "lo": brackets[i]["g_lower"],
                "hi": brackets[i]["g_upper"],
            }
        )
    require(brackets[4]["g_upper"] == brackets[-1]["g_upper"], "spacing")
    return {"rows": out, "points": geometry, "paths": paths}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="open-physics/problems/parallel-qsp")
    parser.add_argument(
        "--write", action="store_true", help="generate the two data scripts"
    )
    opt = parser.parse_args()
    for name in ("mesh", "waves"):
        folder = ROOT / "research" / ("parallel-" + name)
        data = records(opt.source.resolve(), name)
        text = "const filterData = " + json.dumps(data, separators=(",", ":")) + ";\n"
        path = folder / "data.js"
        if opt.write:
            path.write_text(text)
        require(path.read_text() == text, name + " data changed")
        pdf = name + ".pdf"
        require(
            (folder / pdf).read_bytes() == (opt.source / "paper" / pdf).read_bytes(),
            pdf,
        )
        print(name, len(data["rows"]), "rows plus exact PDF checked")


if __name__ == "__main__":
    main()
