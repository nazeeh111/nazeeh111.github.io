"""Rebuild the interactive values from two independent integer checks."""
import json
import sys
from argparse import ArgumentParser
from fractions import Fraction as Q
from math import ceil
from pathlib import Path


def units(a,b,n):
    lo=((2*10**n*a)+1)//2
    if lo!=((2*10**n*b)+1)//2:
        raise ValueError("rounding undecided")
    return lo


def payload(source):
    sys.path[:0]=[str(source/"checks/nine"),str(source/"software")]
    from check import A, B, cost, points, verify
    from degree_check import check
    from verify import read, require

    directory=source/"checks/nine"
    answer=read(directory/"answer.json")
    outcome=verify({"objective":(directory/"objective.md").read_text(),"response":answer})
    require(outcome["status"]=="verified","nine-root proof")
    c,_=points(answer["certificate"])
    direct=source/"mismatch/direct"

    def read_optimum(p,d):
        name=f"9-{p}-{d}"
        q=read(direct/(name+".json"))
        doc=read(direct/(name+".proof.json"))
        require(q==[9,p,d],"input mismatch")
        report=check(doc,[9,p,d])
        require(report["winner"],"global optimum required")
        return report["bounds"],doc["best"]

    def runs(low,high):
        n=ceil(73780*low**4)
        require(n==ceil(73780*high**4),"trial count")
        return n

    chart=[]
    for p in range(2977,2994,2):
        bounds=[(cost(c,p,w,False),cost(c,p,w,True)) for w in (A,B)]
        choice=int(p>=2985)
        if 2981<=p<=2987:
            (lo,hi),s=read_optimum(p,1)
            require(s==list((A,B)[choice]),"wrong optimizer")
            a,b=bounds[choice]
            require(lo<=b and a<=hi,"disjoint enclosures")
        (a,b),(d,e)=bounds
        chart.append([p,units(a,b,12),units(d,e,12),runs(a,b),runs(d,e)])
    changes=[]
    for d in (1,3):
        (lo,hi),s=read_optimum(101,d)
        require(s==s[::-1],"definite parity required")
        changes.append([d,units(lo,hi,9),runs(lo,hi),s])

    def target(s,a):
        return ceil(Q("7.378")*a**2/(Q("0.01")-Q(3,8*s))**2)

    p=2985
    price=1+Q(2,(p-1)*2**p)+Q(4*(7*(p-1)-p),(p-1)*4**p)
    require(target(2984,1)==target(2985,price)==75670 and ceil(73780*price**2)==73781,
            "spectral trial counts")
    return {"rows":chart,"copies":[A,B],"changes":changes}


if __name__=="__main__":
    ap=ArgumentParser(description=__doc__)
    ap.add_argument("source",type=Path,help="problems/parallel-qsp directory")
    ap.add_argument("--emit",action="store_true")
    args=ap.parse_args()
    destination=Path(__file__).resolve().parent.parent/"research/parallel-mismatch/data.js"
    data="const signedCounts = "+json.dumps(payload(args.source.resolve()),separators=(",",":"))+";\n"
    if args.emit:
        destination.write_text(data)
    elif data!=destination.read_text():
        raise ValueError("nine-root data differs")
    print("All nine powers, the change in degrees and both bias budgets checked.")
