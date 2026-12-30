"""Regenerate 210 displayed pairs from the paper's original integer designs.

Use the independent row operations in spread/audit.py. Angular adjacency
is checked by determinant signs. No browser data is used for search.
"""
import argparse
from fractions import Fraction
from html.parser import HTMLParser
from itertools import combinations
import json
from math import acos, degrees, isqrt, sqrt
from pathlib import Path
import sys

BASE = Path(__file__).resolve().parents[1]/'research/balan-wang'


def require(test, why):
    if not test:
        raise ValueError(why)


def upper(square):
    unit = 10**7
    k = isqrt(square.numerator*unit**2//square.denominator)
    k += int(k*k*square.denominator < square.numerator*unit**2)
    return f'{k//unit}.{k%unit:07d}'


def test(design, h, case, audit):
    a, labels = design, range(7)
    other = [i for i in labels if i not in h]
    require(case['rows'] == [i+1 for i in h], 'wrong retained rows')
    d, cols = audit.eliminate([a[i] for i in [*h,*other[:2]]],inverse=True)
    u, v = cols[2:]
    dot = audit.scalar
    v = [z*dot(u,u) - y*dot(u,v) for z,y in zip(v,u)]
    require(dot(u,v)==0, 'basis not orthogonal')
    trials = []
    pairs = case['pairs']
    require(len(pairs)==5 and sorted(p[0]-1 for p in pairs)==other, 'order')
    for k,(i,j,bound,quotient,angle) in enumerate(pairs):
        require(j == pairs[(k+1)%5][0], 'wraparound')
        b = (*h,i-1,j-1)
        rows = [a[z] for z in b]
        det, dual = audit.eliminate(rows,inverse=True)
        signs = {dot(dual[2],a[z])*dot(dual[3],a[z])>0 for z in other if z not in b}
        require(len(signs)==1, 'not adjacent')
        norms = [dot(x,x) for x in rows]
        best = None
        for t in [u,v]:
            coeff = [dot(t,z) for z in dual]
            denom = sum(a*c*c for a,c in zip(norms,coeff))
            value = Fraction(det*det*dot(t,t),denom)
            if best is not None and value >= best:
                continue
            best = value
            x = [sum(g*c*z for g,c,z in zip(norms,coeff,col)) for col in zip(*dual)]
            ray = sum(Fraction(dot(row,x)**2,g) for row,g in zip(rows,norms))/dot(x,x)
        require((bound,quotient)==(upper(best),upper(ray)), 'rounded bounds')
        trials.append(best)
        def projection(r,s):
            return Fraction(dot(r,u)*dot(s,u),dot(u,u))+Fraction(dot(r,v)*dot(s,v),dot(v,v))
        r, s = rows[2:]
        c = float(projection(r,s)**2/(projection(r,r)*projection(s,s)))
        require(angle == f'{degrees(acos(sqrt(c))):.2f}', 'angle')
    require(case['best']==trials.index(min(trials)), 'selected pair')


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('source', type=Path, help='Path to the balan-wang study')
    args = ap.parse_args()
    sys.path.insert(0,str(args.source.resolve()/'spread'))
    import audit
    js = (BASE/'neighbors.js').read_text()
    html = (BASE/'index.html').read_text()
    css = (BASE/'neighbors.css').read_text()
    require('src="neighbors.js"' in html and 'href="neighbors.css"' in html and
            'href="#neighbors"' in html, 'assets')
    require('@media print' in css and 'prefers-color-scheme' in css
            and 'max-width: 42rem' in css,'reader styles')
    class Read(HTMLParser):
        def __init__(self):
            super().__init__()
            self.ids = []
        def handle_starttag(self,tag,attrs):
            self.ids.append(dict(attrs).get('id'))
    parser = Read()
    parser.feed(html)
    for key in ('live','design','start','list','next','diagram','block',
                'score','summary','reset','static'):
        require(parser.ids.count('neighbor-'+key)==1,key)
    data = json.loads(js.split('const data = ',1)[1].split(';\n',1)[0])
    require(set(data)=={'free-4','random-4'}, 'designs')
    for name, cases in data.items():
        a = json.loads((args.source/'orbits/unit'/(name+'.json')).read_text())['rows']
        for h, entry in zip(combinations(range(7),2),cases,strict=True):
            test(a,h,entry,audit)
    print('Verified 42 starting pairs, 210 neighbor pairs and 420 upper bounds.')


if __name__=='__main__':
    main()
