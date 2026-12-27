"use strict";
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {execFileSync} = require("node:child_process");
const assert = require("node:assert/strict");
const folder = join(__dirname,"..","research","pallet-loading");
const {staggeredLayout,gridPosition} = require(join(folder,"staggered.js"));
const html = readFileSync(join(folder,"index.html"),"utf8");
assert.deepEqual([...html.matchAll(/data-staggered-board="(\d)" aria-pressed="(true|false)"/g)]
  .map(m=>[Number(m[1]),m[2]]), [[0,"true"],[1,"false"],[2,"false"]]);
assert.match(html,/id="staggered-number" type="range" min="1" max="970" value="169"/);
for (const a of [54,56]) for (let x=0;x<=667;x++) {
  let maximum = 0;
  for (let j=0;23*j<=x;j++) maximum = Math.max(maximum,(2*a+5)*j+a*Math.floor((x-23*j)/11));
  assert.equal(gridPosition(x,a),maximum);
}
const layouts = [0,1,2].map(staggeredLayout);
for (const {W,H,a,b,tiles} of layouts) {
  assert.equal(tiles.length,970);
  let waste = W*H;
  for (let i=0;i<tiles.length;i++) {
    const [x,y,w,h] = tiles[i];
    assert.ok(x>=0 && y>=0 && x+w<=W && y+h<=H);
    assert.ok(w===a && h===b || w===b && h===a);
    assert.equal(w>h,layouts[0].tiles[i][2]>layouts[0].tiles[i][3]);
    for (let j=0;j<i;j++) {
      const [l,r,u,v] = tiles[j];
      assert.ok(x+w<=l || l+u<=x || y+h<=r || r+v<=y);
    }
    waste -= w*h;
  }
  if (a===11) assert.equal(waste,46);
  if (a===54) assert.equal(Math.floor(W*H/(a*b)),973);
  assert.ok(waste>=0);
}
for (const [a,Q,x] of [[56,29,2],[56,16,1],[54,29,2],[54,16,3]]) {
  for (let i=0;i<=Q;i++) assert.equal(Math.floor(i*23/11),Math.floor((i*(2*a+5)+x)/a));
}
console.log("Three 970-tile layouts, 1,336 coordinate maxima and all 94 line capacities checked");
if (process.argv[2]) {
  const code = [
    "import sys,json,multiples,capacity_lift",
    "for obj,api in zip(json.load(sys.stdin),(multiples,capacity_lift,capacity_lift)):",
    "    args=tuple(obj[k] for k in ('W','H','a','b'))",
    "    upper,p=api.bounds(*args)",
    "    assert upper==p.count==970 and api.verify(*args,970,p)",
    "    assert not api.verify(*args,971,p)",
    "    for i,box in enumerate(obj['tiles']):",
    "        g=p.tile_at(i)",
    "        assert box==[g.x,g.y,g.w,g.h] and g.rows==g.columns==1,(i,box,g)",
  ];
  execFileSync("python3",["-c",code.join("\n")],{cwd:process.argv[2],input:JSON.stringify(layouts)});
  console.log("All 2,910 positions and orientations agree with the original-input readers");
}
