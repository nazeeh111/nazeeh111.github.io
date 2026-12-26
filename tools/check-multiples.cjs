"use strict";
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {execFileSync} = require("node:child_process");
const {join} = require("node:path");
const root = join(__dirname, "..", "research", "pallet-loading");
const {periodLayout} = require(join(root,"multiples.js"));
const html = readFileSync(join(root,"index.html"),"utf8");
const buttons = [...html.matchAll(/data-period="(\d)" aria-pressed="(true|false)">[^<]*<b>([\d,]+)<\/b>/g)];
assert.deepEqual(buttons.map(([,i,p,c]) => [+i,p,Number(c.replace(",",""))]),
  [[0,"false",800],[1,"false",1021],[2,"true",1022]]);
for (const v of [-1,3,0.5,"1",true,NaN]) assert.throws(() => periodLayout(v),RangeError);
const layouts = [0,1,2].map(periodLayout);
assert.deepEqual(layouts[1].grids, [...layouts[0].grids,[0,493,17,8,13,17]]);
for (const [index,{height,count,free,grids,gaps}] of layouts.entries()) {
  assert.equal(height, index === 0 ? 493 : 629);
  assert.equal(count,[800,1021,1022][index]);
  assert.equal(free,[153,153,17][index]);
  const cells = new Uint8Array(221*height);
  function occupy(x,y) {
    assert.ok(x>=0 && x<221 && y>=0 && y<height);
    assert.equal(cells[221*y+x]++,0);
  }
  for (const grid of grids) {
    const [x,y,w,h,c,r] = grid;
    assert.ok(grid.every(Number.isInteger));
    assert.ok(w*h === 136 && w+h === 25 && c > 0 && r > 0);
    for (let i=x;i<x+w*c;i++) for (let j=y;j<y+h*r;j++) occupy(i,j);
  }
  assert.equal(cells.filter(v => !v).length,free);
  for (const [x,y,length] of gaps) {
    assert.ok(length > 0);
    for (let i=x;i<x+length;i++) occupy(i,y);
  }
  assert.ok(cells.every(n => n === 1));
  assert.equal(new Set(gaps.map(g => g[1])).size, index === 2 ? 8 : 7);
}
const residues = new Set();
for (const [x,y,length] of layouts[2].gaps) {
  assert.equal(y%17,0);
  for (let i=x;i<x+length;i++) residues.add(i%17);
}
assert.equal(residues.size,17);
console.log("800, 1,021 and 1,022 tiles, all three boards and all vacancy markers checked");
if (process.argv[2]) {
  const code = [
    "import json,sys",
    "from multiples import bounds,verify",
    "from cyclic import Grid,verify_grids",
    "for index,layout in enumerate(json.load(sys.stdin)):",
    "    args=(221,layout['height'],8,17)",
    "    n=layout['count']",
    "    gs=[Grid(*g) for g in layout['grids']]",
    "    assert verify_grids(*args,n,gs)",
    "    hi,p=bounds(*args)",
    "    assert verify(*args,n,p) and not verify(*args,hi+1,p)",
    "    if index==1:continue",
    "    assert n==p.count==hi",
    "    tiles={Grid(g.x+i*g.w,g.y+j*g.h,g.w,g.h,1,1) for g in gs for i in range(g.columns) for j in range(g.rows)}",
    "    assert len(tiles)==n and tiles=={p.tile_at(i) for i in range(n)}",
  ];
  execFileSync("python3",["-c",code.join("\n")],{cwd:process.argv[2],input:JSON.stringify(layouts)});
  console.log("Both optima match the indexed certificates and all layouts pass the original-input verifier");
}
