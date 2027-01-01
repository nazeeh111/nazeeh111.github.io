"""Compare all 2,820 codes and both sets of 47 displayed readings to the exact checker."""
from pathlib import Path
import json
import subprocess as sp
import sys


def main():
    p = Path(sys.argv[1])
    here = Path(__file__).resolve().parent.parent/"research/balan-wang"
    q = json.loads(sp.check_output([sys.executable,"-B","-O",p/"figures/rounding.py","--json"]))
    text = (here/"rounding.js").read_text()
    w = json.loads((p/"pairs/witness/mod-24-1-omega.json").read_text())
    for k in ("x","y"):
        line = "["+",".join(str(t)+"n" for t in w[k])+"]"
        if text.count(line)!=1:
            raise ValueError("wrong starting signals")
    src = """
const {amplitudes, codes} = require('./rounding.js');
const all = Object.fromEntries(Array.from({length:30}, (_, i)=>[i+1,codes(i+1)]));
process.stdout.write(JSON.stringify({amplitudes, codes: all}));
"""
    other = json.loads(sp.check_output(["node","-e",src],cwd=here))
    for k in ["amplitudes","codes"]:
        if q[k]!=other[k]:
            raise ValueError("reader mismatch in "+k)
    print("Compared 94 displayed magnitudes and 2,820 integer codes to the Python calculation.")


if __name__=="__main__":
    main()
