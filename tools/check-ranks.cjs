"use strict";
const assert = require("node:assert/strict");
const {join} = require("node:path");
const {readFileSync} = require("node:fs");
const {execFileSync} = require("node:child_process");
const root = join(__dirname, "..", "research", "pallet-loading");
const {crossing} = require(join(root,"ranks.js"));
const html = readFileSync(join(root,"index.html"),"utf8");
const buttons = [...html.matchAll(/data-crossing="(\d)" aria-pressed="(true|false)"/g)];
assert.deepEqual(buttons.map(([,i,p])=>[+i,p]),[[1,"false"],[2,"true"],[3,"false"],[4,"false"]]);
assert.match(html,/id="rank-input" type="range" min="1" max="8" step="1" value="4"/);
for (const v of [0,-1,1.5,"2",false,NaN]) {
  assert.throws(() => crossing(v,4),RangeError);
  assert.throws(() => crossing(2,v),RangeError);
}
assert.throws(() => crossing(5,4),RangeError);
assert.throws(() => crossing(2,9),RangeError);
const samples = [];
for (let m=1;m<=4;m++) {
  const {rows,gap} = crossing(m,4);
  assert.equal(gap,[238,381,403,359][m-1]);
  for (const [i,{y,row,ranks}] of rows.entries()) {
    assert.equal(y,340*m+i-1);
    assert.deepEqual(row.filter(([,w])=> w===34).map(([p])=>p),ranks);
    assert.equal(ranks.length,i===1?14:8);
    assert.deepEqual(row.filter(([,w])=> w===5),i===1?[[gap,5]]:[]);
    let inside = 0;
    for (const [p,w] of row) {
      assert.equal(p,inside);
      assert.ok([5,11,34].includes(w));
      inside += w;
    }
    assert.equal(inside,646);
    samples.push({y,row});
  }
  for (let r=1;r<=8;r++) {
    const {x,z,shift} = crossing(m,r);
    assert.equal(x,rows[0].ranks[r-1]);
    assert.equal(z,rows[2].ranks[r-1]);
    if (2<=r && r<=7) assert.equal(z-x,[-209,374,-253,209][m-1]);
    assert.equal(shift,x===z?"stays in place":"shifts "+Math.abs(z-x)+" units "+(x>z?"left":"right"));
  }
}
assert.equal(crossing(2,4).x,102);
assert.equal(crossing(2,4).z,476);
console.log("Four crossings, 12 rows and all 32 rank comparisons checked");
if (process.argv[2]) {
  const code = [
    "import json,sys",
    "from multiples import bounds,verify",
    "from audit_turns import check",
    "args=646,1734,11,34",
    "n,plan=bounds(*args)",
    "assert n==plan.count==2995 and verify(*args,n,plan) and not verify(*args,n+1,plan)",
    "tiles=[plan.tile_at(i) for i in range(n)]",
    "check(*args,n,tiles)",
    "for rec in json.load(sys.stdin):",
    "    y=rec['y']",
    "    expected=sorted([p.x,p.w] for p in tiles if p.y<=y<p.y+p.h)",
    "    assert expected==[v for v in rec['row'] if v[1]!=5]",
  ];
  execFileSync("python3",["-c",code.join("\n")],{cwd:process.argv[2],input:JSON.stringify(samples)});
  console.log("All 2,995 tiles replayed and every displayed interval matches the certificate");
}
