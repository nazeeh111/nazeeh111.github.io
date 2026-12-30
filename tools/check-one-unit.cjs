"use strict";

// Usage: node tools/check-one-unit.cjs [problems/14-pallet-loading] [page]
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {readFileSync} = require("node:fs");
const {resolve, dirname} = require("node:path");
const page = resolve(process.argv[3] || resolve(__dirname, "../research/pallet-loading/index.html"));
const html = readFileSync(page, "utf8").match(/<section aria-labelledby="one-unit">[\s\S]*?<\/section>/)[0];
const {marked, underTile, runs, prefix, shading} = require(resolve(dirname(page), "one-unit.js"));

function diagram(id) {
  const start = html.indexOf('id="one-' + id + '"');
  assert.ok(start > 0);
  const svg = html.slice(html.lastIndexOf("<svg", start), html.indexOf("</svg>", start));
  assert.ok(svg.includes('viewBox="-1 -1 140 32"'));
  assert.ok(svg.includes('transform="translate(0 30) scale(1 -1)"'));
  return svg;
}

// Read the actual SVG path commands. Each closed subpath is one tile.
const plans = new Map();
for (const W of [137, 138]) {
  const plan = [];
  const svg = diagram(W);
  assert.ok(svg.includes('<rect width="' + W + '" height="30"'));
  const occupied = new Uint8Array(W * 30);
  let horizontal = 0, upright = 0;
  for (const [,color,d] of svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"/g)) {
    const tiles = [...d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-(\d+)z/g)];
    assert.equal(tiles.map(m => m[0]).join(" "), d);
    for (const tile of tiles) {
      const [x,y,w,h,back] = tile.slice(1).map(Number);
      assert.ok((w === 9 && h === 7) || (w === 7 && h === 9));
      plan.push([x,y,w,h]);
      assert.equal(back, w);
      assert.ok(x+w <= W && y+h <= 30);
      assert.equal(color, w === 9 ? "#b6dded" : "#f8d390");
      if (w === 9) horizontal++;
      else upright++;
      for (let i=x; i<x+w; i++) for (let j=y; j<y+h; j++)
        assert.equal(++occupied[W*j+i], 1);
    }
  }
  plans.set(W,plan);
  assert.deepEqual([horizontal,upright], [45,W===137 ? 19 : 20]);
  assert.equal(occupied.filter(x => !x).length, W === 137 ? 78 : 45);
}
// Reconstruct the same rows and alternating groups with the second tile size.
for (const a of [7,31]) {
  const b = (4*a-1)/3, W = 15*b+2, H = 3*a+b;
  assert.equal(4*a,3*b+1);
  for (const extra of [0,1]) {
    const list = [];
    function grid(x,y,w,h,m,n) {
      for (let i=0; i<m; i++) for (let j=0; j<n; j++)
        list.push([x+i*w,y+j*h,w,h]);
    }
    if (!extra) {
      grid(0,0,b,a,15,3);
      grid(0,3*a,a,b,19,1);
    } else {
      for (let i=0; i<3; i++) {
        const x=i*(4*a+3*b);
        grid(x,0,a,b,4,1);
        grid(x,b,b,a,3,3);
        if (i===2) break;
        grid(x+4*a,0,b,a,3,2);
        grid(x+3*b,2*a,a,b,4,1);
        grid(x+4*a,2*a+b,b,a,3,1);
      }
    }
    assert.equal(list.length,64+extra);
    if (a===7) assert.deepEqual(list.sort(),plans.get(W+extra).sort());
    for (const [i,[x,y,w,h]] of list.entries()) {
      assert.ok(x>=0 && y>=0 && x+w<=W+extra && y+h<=H);
      for (const [X,Y,L,K] of list.slice(0,i))
        assert.ok(x+w<=X || X+L<=x || y+h<=Y || Y+K<=y);
    }
    assert.ok((W+extra)*H<66*a*b);
  }
}
console.log("Verified 64 and 65 tiles at widths 137 and 138, then 617 and 618.");

// Recover all price cells from the exact pattern shown to readers.
const map = diagram("map");
const pattern = map.match(/<pattern id="one-repeat" width="9" height="30" patternUnits="userSpaceOnUse">\s*<path fill="[^"]+" d="([^"]+)"/)[1];
assert.ok(map.includes('<rect width="137" height="30" fill="url(#one-repeat)"'));
const stripes = [...pattern.matchAll(/M(\d+) (\d+)h(\d+)v1H(\d+)z/g)];
assert.equal(stripes.map(m => m[0]).join(" "), pattern);
const marks = [];
const cells = new Set();
for (const m of stripes) {
  const [x,y,w,back] = m.slice(1).map(Number);
  assert.ok(x === back && x+w <= 9 && y < 30);
  for (let i=x; i<137; i+=9)
    for (let j=i; j<Math.min(137,i+w); j++) {
      cells.add(j+137*y);
      marks.push([j,y]);
    }
}
assert.equal(marks.length,454);
assert.equal(cells.size,454);
for (let i=0; i<137; i++) for (let j=0; j<30; j++) {
  assert.equal(marked(i,j),cells.has(i+137*j));
  assert.equal(marked(i,j),marked(136-i,29-j));
}
let starts = 0;
const classes = new Set();
for (const w of [7,9]) {
  const h=16-w;
  let minimum = Infinity;
  for (let x=0; x<=137-w; x++) for (let y=0; y<=30-h; y++) {
    const inside = [];
    for (let j=0; j<h; j++) for (let i=0; i<w; i++)
      if (cells.has(x+i+137*(y+j))) inside.push([i,j]);
    assert.deepEqual(underTile(x,y,w), inside);
    minimum = Math.min(minimum, inside.length);
    starts++;
    classes.add([x%9,y,w].join(","));
  }
  assert.equal(minimum,7);
}
assert.equal(starts,5978);
assert.equal(classes.size,414);
assert.equal(underTile(0,11,7).length,9);
assert.equal(underTile(64,7,7).length,7);
assert.equal(underTile(64,8,7).length,12);
for (const bad of [[0,0,8], [0,22,7], [129,0,9], [-1,1,9], [1,0.5,7]])
  assert.throws(() => underTile(...bad), RangeError);
console.log("454 marks, 5,978 tile starts, 414 cases up to a nine-column translation.");

// Expand the fractional packing one tile at a time. Compare every viewer
// step, including the exact data of the seven painted paths.
const load = new Uint8Array(137*30);
let wide = 0, tall = 0;
assert.equal(runs.length,35);
for (const [n,{x,y,w,h,k,c}] of runs.entries()) {
  assert.ok([x,y,w,h,k,c].every(Number.isInteger));
  assert.ok(x>=0 && x+k*w<=137 && y>=0 && y+h<=30);
  assert.ok(k>0 && c>0 && w+h===16 && w*h===63);
  for (let t=0; t<k; t++) {
    const start=x+t*w;
    assert.equal(underTile(start,y,w).length,7);
    for (let i=start; i<start+w; i++) for (let j=y; j<y+h; j++) {
      load[i+137*j]+=c;
      assert.ok(load[i+137*j]<=7);
    }
    if (w===9) wide+=c;
    else tall+=c;
  }
  const z=prefix(n+1);
  assert.deepEqual(z.load,load);
  assert.equal(z.total,wide+tall);
  assert.equal(z.peak,Math.max(...load));
  const paint = new Uint8Array(load.length);
  for (const [shade,path] of shading(z.load).entries()) {
    const intervals = [...path.matchAll(/M(\d+) (\d+)H(\d+)v1H(\d+)z/g)];
    assert.equal(intervals.map(m => m[0]).join(""), path);
    for (const m of intervals) {
      const [a,b,end,back] = m.slice(1).map(Number);
      assert.ok(a===back && a<end && end<=137 && b<30);
      for (let i=a; i<end; i++) {
        assert.equal(paint[i+137*b],0);
        paint[i+137*b]=shade;
      }
    }
  }
  assert.deepEqual(paint,load);
}
assert.deepEqual([wide,tall],[316,138]);
for (const t of cells) assert.equal(load[t],7);
for (const bad of [0,36,0.5]) assert.throws(() => prefix(bad),RangeError);
console.log("All 35 groups verified. Weight (316 + 138)/7, every load at most 7/7.");

if (process.argv[2]) {
  const py = [
    "import json",
    "from fractions import Fraction",
    "if not __debug__: raise RuntimeError('Enable Python assertions')",
    "import exact137 as ex, rank137",
    "for u in (2,10):",
    "    runs,marks=ex.certificate(u)",
    "    expected=5978 if u==2 else 115186",
    "    assert ex.check(ex.dimensions(u),runs,marks,True)==expected",
    "    assert rank137.verify(u,rank137.single(u),65,True)==expected",
    "    assert rank137.verify(u,rank137.double(u),Fraction(454,7),True)==expected",
    "print(json.dumps(ex.seed()))"
  ].join("\n");
  const cwd = process.argv[2];
  const [positions,atoms] = JSON.parse(execFileSync("python3",["-B","-c",py],{cwd,encoding:"utf8"}));
  assert.deepEqual(positions.sort(),runs.map(({x,y,w,h,k,c}) => [x,y,w,h,k,c]).sort());
  assert.deepEqual(atoms.sort(),marks.sort());
  execFileSync("python3",["-B","-c","import audit137; audit137.row_relaxation()"],{cwd,stdio:"inherit"});
  console.log("The seed matches the Python reader. Both product bounds and fractional packings verified on 137 × 30 and 617 × 134.");
}
