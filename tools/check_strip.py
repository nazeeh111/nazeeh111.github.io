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


if __name__ == "__main__":
    print(check_square(*sys.argv[1:]))
    print(check(*sys.argv[1:]))
    print(check_middle(*sys.argv[1:]))
    print(check_lift(*sys.argv[1:]))
