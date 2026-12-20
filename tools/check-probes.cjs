"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const {probeHits} = require("../research/pallet-loading/probes.js");

const page = fs.readFileSync(path.join(__dirname, "../research/pallet-loading/index.html"), "utf8");
assert.match(page, /id="probe-start"[^>]*min="-17" max="14" step="1" value="-2"/);
assert.match(page, /id="probe-tile" transform="translate\(155 0\)">\s*<rect[^>]*width="180"/);
assert.match(page, /x="175" y="61" width="150" height="24" class="marked"/);
for (const p of [-18,15,0.5,null,false,NaN,"1"]) assert.equal(probeHits(p,false,false),null);
let count = 0;
for (const left of [-2,-1]) for (const right of [15,16]) {
  for (let x=-17;x<=14;x++) {
    const covered = Array.from({length:18}, (_,i) => x+i);
    const result = probeHits(x,left===-1,right===15);
    assert.deepEqual(result,{start:x,end:x+17,left,right,
      hitLeft:covered.includes(left),hitRight:covered.includes(right)});
    assert.ok(result.hitLeft || result.hitRight);
    assert.ok(covered.some(i=>i>=0 && i<15));
    count++;
  }
}
for (let h=0;h<=8;h++) for (let v=0;v<=5;v++) if (18*h+29*v<=148) {
  assert.ok(3*h+5*v<=25 && 2*h+3*v<=16);
  if (v<=4) assert.ok(h+2*v<=9);
  if (3*h+5*v===25) assert.ok(v>=2);
}
const splits = [];
for (let X=0; X<=37; X++) {
  const cap=q=>Math.floor(Math.min((25*q-3*X)/5,(16*q-2*X)/3));
  const hits=18*(37-X);
  if (hits<=14*cap(4)+15*cap(5)) splits.push([X,cap(4),cap(5),hits]);
}
assert.deepEqual(splits,[[20,8,13,306]]);
assert.equal(14*8+15*Math.floor((45-20)/2),292);
console.log(count+" tile and probe combinations, 38 orientation counts checked.");

if (process.argv[2]) {
  const verify = [
    "from turns import arc_grids,circle_upper",
    "from cyclic import verify_grids",
    "from sample_peaks import projection",
    "for j in (0,1,2,2**256):",
    "    board = 131+522*j,148,18,29",
    "    n = 36+148*j",
    "    assert circle_upper(*board)==n",
    "    gs = arc_grids(*board)",
    "    assert verify_grids(*board,n,gs)",
    "    assert not verify_grids(*board,n+1,gs)",
    "    if j==0: assert [(g.columns,g.rows) for g in gs]==[(2,8),(4,5)]",
    "    if j==2: assert n==332 and projection(*board,333).fits(200)",
    "print('Upper bounds and actual packings agree on four widths.')",
  ].join("\n");
  process.stdout.write(execFileSync("python3",["-c",verify],{
    cwd:process.argv[2],encoding:"utf8"
  }));
}
