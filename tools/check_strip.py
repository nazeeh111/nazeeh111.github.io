#!/usr/bin/env python3
"""Replay the strip diagrams and the change in the long tile side."""
from itertools import product
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET


def check(source=None):
    root = Path(__file__).resolve().parents[1]
    html = (root / "research/pallet-loading/index.html").read_text(encoding="utf8")
    example = re.search(r'<svg id="strip-example".*?</svg>', html, flags=re.S)
    svg = ET.fromstring(example[0])
    assert svg.get("viewBox") == "0 0 32 26"
    group = svg.find("g")
    assert group.get("transform") == "translate(0 26) scale(1 -1)"
    observed = set()
    tiles = set()
    for r in group.findall("rect"):
        x, y, w, h = (int(r.get(a)) for a in ("x", "y", "width", "height"))
        assert sorted((w, h)) == [3, 11]
        assert r.get("class") == ("wide" if w == 11 else "tall")
        cells = set(product(range(x, x + w), range(y, y + h)))
        assert observed.isdisjoint(cells)
        observed |= cells
        tiles.add((x, y, w, h))
    empty = set(product(range(22, 32), range(3))) | {(x, 14) for x in range(11, 21)}
    assert len(tiles) == 24 and sum(w == 11 for x, y, w, h in tiles) == 10
    assert observed == set(product(range(32), range(26))) - empty
    for u, v in product(range(9), range(3)):
        if 3*u + 11*v <= 26:
            assert u + 3*v <= 8 and u + 4*v <= 9
    candidates = [(x, 25-x) for x in range(26)
                  if 11*x + 9*(25-x) <= 256 and 11*x + 12*(25-x) <= 288]
    assert candidates == [(12, 13), (13, 12), (14, 11), (15, 10)]
    survivors = []
    for x, y in candidates:
        bounds = [min((8*d-x)//3, (9*d-x)//4) for d in [3]*10 + [2]]
        if sum(bounds) >= 3*y:
            survivors.append((x, y))
            assert bounds[10] == 0 and sum(bounds[i] for i in (2, 5, 8)) < y
            for left in range(30):
                group_ids = {j % 11 for j in range(left, left + 3)}
                assert 10 in group_ids or group_ids.intersection((2, 5, 8))
    assert survivors == [(15, 10)]
    if source:
        sys.path.insert(0, str(Path(source).resolve(strict=True)))
        from three import optimal_strip
        plan = optimal_strip(32, 26, 3, 11)
        assert plan.count == len(tiles)
        expected = set()
        for j in range(plan.slots):
            g = plan.grid_at(j)
            expected.update((g.x+i*g.w, g.y+k*g.h, g.w, g.h)
                            for i, k in product(range(g.columns), range(g.rows)))
        assert tiles == expected
    return "24 tiles, two gaps, 25 excluded" + (", solver matched" if source else "")


def check_middle(source=None):
    """Read the diagram itself, independently of the program that drew it."""
    root = Path(__file__).resolve().parents[1]
    html = (root / "research/pallet-loading/index.html").read_text(encoding="utf8")
    example = re.search(r'<svg id="middle-example".*?</svg>', html, flags=re.S)
    svg = ET.fromstring(example[0])
    assert svg.get("viewBox") == "0 0 81 27"
    group = svg.find("g")
    assert group.get("transform") == "translate(0 27) scale(1 -1)"
    tiles, free = set(), set(product(range(81), range(27)))
    for r in group.findall("rect"):
        x, y, w, h = (int(r.get(a)) for a in ("x", "y", "width", "height"))
        assert sorted((w, h)) == [5, 7]
        assert r.get("class") == ("wide" if w == 7 else "tall")
        cells = set(product(range(x, x + w), range(y, y + h)))
        assert cells <= free
        free -= cells
        tiles.add((x, y, w, h))
    assert len(tiles) == 62 and sum(w == 7 for x, y, w, h in tiles) == 42
    assert len(free) == 17 and 81*27 < 63*5*7
    if source:
        sys.path.insert(0, str(Path(source).resolve(strict=True)))
        from four import packing_bounds, verify_plan
        request = (81, 27, 5, 7)
        upper, plan = packing_bounds(*request)
        assert upper == 62 and verify_plan(*request, 62, plan)
        assert not verify_plan(*request, 63, plan)
        expected = {(g.x+i*g.w, g.y+k*g.h, g.w, g.h) for g in plan
                    for i, k in product(range(g.columns), range(g.rows))}
        assert tiles == expected
    return "62 tiles, 17 empty squares, 63 excluded" + (", solver matched" if source else "")


def check_lift(source=None):
    """Recover both drawings and the common hole from the SVG coordinates."""
    root = Path(__file__).resolve().parents[1]
    html = (root / "research/pallet-loading/index.html").read_text(encoding="utf8")
    seen = {}
    for b, w, h, n in ((8, 37, 30, 45), (11, 49, 39, 57)):
        example = re.search(fr'<svg id="lift-{b}".*?</svg>', html, flags=re.S)
        svg = ET.fromstring(example[0])
        assert svg.get("viewBox") == f"0 0 {w} {h}"
        group = svg.find("g")
        assert group.get("transform") == f"translate(0 {h}) scale(1 -1)"
        tiles, free = set(), set(product(range(w), range(h)))
        for box in group.findall("rect"):
            x, y, u, v = (int(box.get(a)) for a in ("x", "y", "width", "height"))
            assert sorted((u, v)) == [3, b]
            assert box.get("class") == ("wide" if u == b else "tall")
            cells = set(product(range(x, x+u), range(y, y+v)))
            assert cells <= free
            free -= cells
            tiles.add((x, y, u, v))
        assert len(tiles) == n
        assert free == set(product(range(2*b, 2*b+5), range(3*b, 3*b+6)))
        seen[b] = tiles
    assert 58*3*11 > 49*39
    if source:
        sys.path.insert(0, str(Path(source).resolve(strict=True)))
        from cyclic import Grid, verify_grids
        from stretch import Seed, extend
        first = Seed(37, 30, 3, 8, tuple(Grid(*t, 1, 1) for t in sorted(seen[8])))
        plan = extend(49, 39, 3, 11, first)
        assert verify_grids(49, 39, 3, 11, 57, plan)
        assert not verify_grids(49, 39, 3, 11, 58, plan)
        expected = {(g.x+i*g.w, g.y+j*g.h, g.w, g.h) for g in plan
                    for i, j in product(range(g.columns), range(g.rows))}
        assert expected == seen[11]
    return "45 and 57 tiles, both 5 by 6 gaps verified" + (", lift matched" if source else "")


def check_square(source=None):
    """Read the drawn tiles, ten sample lines and 25 marked intersections."""
    root = Path(__file__).resolve().parents[1]
    html = (root / "research/pallet-loading/index.html").read_text(encoding="utf8")
    example = re.search(r'<svg id="sample-square".*?</svg>', html, flags=re.S)
    svg = ET.fromstring(example[0])
    assert svg.get("viewBox") == "0 0 62 62"
    group, marks = svg.findall("g")
    assert group.get("transform") == marks.get("transform") == "translate(0 62) scale(1 -1)"
    tiles, free = set(), set(product(range(62), repeat=2))
    for r in group.findall("rect"):
        x, y, w, h = (int(r.get(a)) for a in ("x", "y", "width", "height"))
        assert sorted((w, h)) == [3, 13]
        assert r.get("class") == ("wide" if w == 13 else "tall")
        cells = set(product(range(x, x+w), range(y, y+h)))
        assert cells <= free
        free -= cells
        tiles.add((x, y, w, h))
    assert len(tiles) == 97 and len(free) == 61
    xs, ys = range(4, 62, 13), range(5, 62, 13)
    assert [p.get("d") for p in marks.findall("path")] == (
        [f"M{i}.5 0v62" for i in xs] + [f"M0 {j}.5h62" for j in ys])
    assert [(c.get("cx"), c.get("cy")) for c in marks.findall("circle")] == [
        (f"{i}.5", f"{j}.5") for i, j in product(xs, ys)]
    assert free.isdisjoint(product(xs, ys))
    cols = [sum(x <= i < x+w and h == 13 for x, y, w, h in tiles) for i in xs]
    rows = [sum(y <= j < y+h and w == 13 for x, y, w, h in tiles) for j in ys]
    assert cols == [2, 2, 4, 4, 4] and rows == [2, 2, 2, 1, 2]
    assert sum(cols+rows) == 25
    samples = [set(product(range(i, 62, 13), range(j, 62, 13)))
               for i, j in product(range(10), repeat=2)]
    assert all(len(t) == 25 for t in samples) and len(set.union(*samples)) == 2500
    assert 62*62 - 98*3*13 == 22 < len(samples)
    capacities = [(62-13*i)//3 for i in range(5)]
    assert capacities == [20, 16, 12, 7, 3]
    assert [sum(capacities[i] for i in a) for a in (cols, rows)] == [33, 64]
    assert all(2*c+9*i <= 42 for i, c in enumerate(capacities))
    assert 42*10-9*25 < 2*98
    if source:
        sys.path.insert(0, str(Path(source).resolve(strict=True)))
        from four import packing_bounds, verify_plan
        from samples import excluded
        raw = 62, 62, 3, 13
        upper, grids = packing_bounds(*raw)
        assert upper == 97 and len(grids) == 10 and verify_plan(*raw, 97, grids)
        assert excluded(*raw, 98) and not excluded(*raw, 97)
        assert tiles == {(g.x+i*g.w, g.y+j*g.h, g.w, g.h) for g in grids
                         for i, j in product(range(g.columns), range(g.rows))}
    return "97 tiles, 25 full intersections, 98 excluded" + (", solver matched" if source else "")


def check_nine(source=None):
    """Check the grouped tiles, the column overlay and the one-tile exclusion."""
    root = Path(__file__).resolve().parents[1]
    html = (root / "research/pallet-loading/index.html").read_text(encoding="utf8")
    svg = ET.fromstring(re.search(r'<svg id="nine-board".*?</svg>', html, flags=re.S)[0])
    assert svg.get("viewBox") == "0 0 54 49"
    group = svg.find("g")
    assert group.get("transform") == "translate(0 49) scale(1 -1)"
    boxes = [g for g in group.findall("g") if g.findall("rect")]
    assert len(boxes) == 9
    tiles, free = set(), set(product(range(54), range(49)))
    paths = []
    for box in boxes:
        rects = []
        for r in box.findall("rect"):
            x, y, w, h = (int(r.get(a)) for a in ("x", "y", "width", "height"))
            assert sorted((w, h)) == [4, 11]
            assert r.get("class") == ("wide" if w == 11 else "tall")
            cells = set(product(range(x, x+w), range(y, y+h)))
            assert cells <= free
            free -= cells
            rects.append((x, y, w, h))
            tiles.add((x, y, w, h))
        assert len({r[2:] for r in rects}) == 1
        x, y = [min(r[i] for r in rects) for i in (0, 1)]
        u, v = [max(r[i]+r[i+2] for r in rects) for i in (0, 1)]
        assert (u-x)*(v-y) == 44*len(rects)
        paths.append(f"M{x} {y}h{u-x}v{v-y}h-{u-x}Z")
    assert [p.get("d") for p in group.find("g[@class='frames']")] == paths
    assert len(tiles) == 59 and len(free) == 50
    assert free == ({(32, y+i) for i in (0, 19) for y in range(8, 11)}
                    | {(53, y+i) for i in (0, 19) for y in range(11)}
                    | set(product(range(52, 54), range(38, 49))))
    picks = group.find("g[@class='picks']")
    cols = [i for i in range(54) if i%4 == 2]
    assert picks.find("path").get("d") == " ".join(f"M{i+.5} 0V49" for i in cols)
    dots = [(float(p.get("cx")), float(p.get("cy"))) for p in picks.findall("circle")]
    assert len(dots) == len(set(dots)) == 39
    tall = [t for t in tiles if t[2] == 4]
    assert len(tall) == len(dots)
    for x, y, w, h in tall:
        assert sum(x <= i < x+w for i in cols) == 1
        i = next(i for i in cols if x <= i < x+w)
        assert (i+.5, y+h/2) in dots
    assert all(sum(x <= i < x+w for x, y, w, h in tall) == 3 for i in cols)
    # A hypothetical 60-tile packing has only six vacancies.
    waste = 54*49-60*44
    sizes = [[len(range(i, z, 11)) for i in range(11)] for z in (54, 49)]
    assert sizes[0].count(5)*sizes[1].count(5) == 50 > waste
    low = [(i, j) for i, u in enumerate(sizes[0]) for j, v in enumerate(sizes[1])
           if u == v == 4]
    assert low == [(10, j) for j in range(5, 11)] and len(low) == waste
    assert [(u, v) for u, v in product(range(13), range(5)) if 4*u+11*v == 49] == [(4, 3)]
    assert 60-5*4 > len(cols)*3
    if source:
        sys.path.insert(0, str(Path(source).resolve(strict=True)))
        from signed_bands import Strip, nine, long_decision
        from cyclic import verify_grids
        raw = 54, 49, 4, 11
        g = nine(Strip(*raw, -1))
        assert len(g) == 9 and verify_grids(*raw, 59, g)
        assert long_decision(*raw, 60) is False
        assert tiles == {(z.x+i*z.w, z.y+j*z.h, z.w, z.h) for z in g
                         for i, j in product(range(z.columns), range(z.rows))}
    return "59 tiles, nine grids, 39 vertical marks, 60 excluded" + (", solver matched" if source else "")


def check_pairs(source=None):
    root = Path(__file__).resolve().parents[1]
    html = (root / "research/pallet-loading/index.html").read_text(encoding="utf8")
    svg = ET.fromstring(re.search(r'<svg id="pairs-board".*?</svg>',html,flags=re.S)[0])
    assert svg.get("viewBox") == "0 0 105 45"
    group = svg.find("g")
    assert group.get("transform") == "translate(0 45) scale(1 -1)"
    free = set(product(range(105),range(45)))
    tiles = []
    for tile in group.findall("rect"):
        x,y,w,h = (int(tile.get(k)) for k in ("x","y","width","height"))
        assert (w,h) in ((7,12),(12,7))
        assert tile.get("class") == ("wide" if w==12 else "tall")
        cells = set(product(range(x,x+w),range(y,y+h)))
        assert cells <= free
        free -= cells
        tiles.append((x,y,w,h))
    gaps = (set(product([56],range(21))) | set(product(range(56,63),range(21,24)))
            | set(product(range(60,63),range(24,45))))
    assert free == gaps and len(tiles)==55
    for step,first,num in ((12,4,27),(7,3,28)):
        selection = group.find(f"g[@class='step{step}']")
        cols = list(range(first,105,step))
        assert [x.get("d") for x in selection.findall("path")] == [f"M{i}.5 0V45" for i in cols]
        dots = [(float(p.get("cx")),float(p.get("cy"))) for p in selection.findall("circle")]
        expected = [(i+.5,y+h/2) for x,y,w,h in tiles if w==step
                    for i in cols if x<=i<x+w]
        assert len(set(expected)) == num and sorted(dots)==sorted(expected)
    assert all(2*u+3*v<=12 and u+2*v<=7 for u,v in product(range(7),range(4))
               if 7*u+12*v<=45)
    def peak(X,k):
        return min((12*k-2*X)//3,(7*k-X)//2)
    rows = []
    for Y in range(57):
        X = 56-Y
        if 8*X+7*Y>420 or 13*X+14*Y>759:
            continue
        cap = 9*peak(X,9) + 3*peak(X,8)
        rows.append((Y,7*Y,cap))
        assert 7*Y>cap or 12*X>7*((15*12-3*Y)//2)
    table = re.search(r'<details id="peak-proof">.*?<tbody>(.*?)</tbody>',html,flags=re.S)[1]
    assert rows == [tuple(map(int,t)) for t in re.findall(
        r'<tr><th scope="row">(\d+)</th><td>(\d+)</td><td>(\d+)</td></tr>',table)]
    assert [y for y,_,_ in rows]==[28,29,30,31]
    if source:
        sys.path.insert(0,str(Path(source).resolve(strict=True)))
        from cyclic import verify_grids,Grid
        from sample_peaks import projection
        assert verify_grids(105,45,7,12,55,[Grid(*t,1,1) for t in tiles])
        assert projection(105,45,7,12,56).excluded()
        assert projection(105,45,7,12,55).fits(27)
        assert projection(105+84*2**128,45,7,12,56+45*2**128).excluded()
    return "55 tiles, 27 and 28 marks, all four splits of 56 excluded"


def check_threshold(source=None):
    root = Path(__file__).resolve().parents[1]
    html = (root / "research/pallet-loading/index.html").read_text(encoding="utf8")
    svg = ET.fromstring(re.search(r'<svg id="cut-board".*?</svg>', html, flags=re.S)[0])
    assert svg.get("viewBox") == "0 0 122 124"
    group = svg.find("g")
    assert group.get("transform") == "translate(0 124) scale(1 -1)"
    patterns = {}
    for p in svg.findall("defs/pattern"):
        dims = tuple(int(p.get(k)) for k in ("width", "height"))
        assert sorted(dims) == [5, 11] and p.get("patternUnits") == "userSpaceOnUse"
        assert tuple(int(p.find("rect").get(k)) for k in ("width", "height")) == dims
        patterns["url(#"+p.get("id")+")"] = dims
    free = set(product(range(122), range(124)))
    layout,frames = [],[]
    for q in group.findall("rect"):
        x,y = map(int,re.fullmatch(r"translate\((\d+) (\d+)\)",q.get("transform")).groups())
        w,h = patterns[q.get("fill")]
        u,v = (int(q.get(k)) for k in ("width", "height"))
        assert u%w == v%h == 0 and min(u,v) > 0
        box = set(product(range(x,x+u), range(y,y+v)))
        assert box <= free
        free -= box
        layout.append((x,y,w,h,u//w,v//h))
        frames.append(f"M{x} {y}h{u}v{v}h-{u}Z")
    assert [p.get("d") for p in group.find("g[@class='frames']")] == frames
    assert len(layout) == 12 and len(free) == 58
    assert sum(z[4]*z[5] for z in layout) == 274
    assert 122*124-275*55 == 3
    if source:
        sys.path.insert(0,str(Path(source).resolve(strict=True)))
        from three_cells import sharp_grids, sharp_maximum
        from cyclic import verify_grids
        args = (122,124,5,11)
        g = sharp_grids(*args)
        assert layout == [(z.x,z.y,z.w,z.h,z.columns,z.rows) for z in g]
        assert sharp_maximum(*args) == 274 and verify_grids(*args,274,g)
        assert not verify_grids(*args,275,g)
    return "274 tiles, 12 grids and 58 vacancies" + (", solver matched" if source else "")


if __name__ == "__main__":
    print(check_pairs(*sys.argv[1:]))
    print(check_threshold(*sys.argv[1:]))
    print(check_nine(*sys.argv[1:]))
    print(check_square(*sys.argv[1:]))
    print(check(*sys.argv[1:]))
    print(check_middle(*sys.argv[1:]))
    print(check_lift(*sys.argv[1:]))
