"use strict";
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {execFileSync} = require("node:child_process");
const assert = require("node:assert/strict");
const folder = join(__dirname,"..","research","pallet-loading");
const {heightDecision,pairedRows} = require(join(folder,"paired.js"));
const html = readFileSync(join(folder,"index.html"),"utf8");
assert.deepEqual([...html.matchAll(/data-pair-offset="(-?\d)" aria-pressed="(true|false)"/g)]
  .map(([,k,p])=>[+k,p]),[[-1,"false"],[0,"true"],[1,"false"]]);
assert.deepEqual([...html.matchAll(/data-pair-example value="(\d)"/g)].map(m=>+m[1]),[0,1,2,3]);
for (const n of [null,4,false,2.5,-3,NaN,"0"]) {
  assert.throws(()=>heightDecision(n,0),RangeError);
  assert.throws(()=>heightDecision(0,n),RangeError);
}
const examples = [];
for (let k=0;k<4;k++) {
  const cases=[-1,0,1].map(i=>heightDecision(k,i));
  const [below,at,above]=cases;
  assert.equal(below.count+1n,below.area);
  assert.equal(at.count,at.area);
  assert.equal(above.count,above.area);
  assert.equal(at.count-below.count,at.W+1n);
  assert.equal(above.count-at.count,at.W);
  if (k<3) assert.equal(at.count,[205075n,390123n,644727n][k]);
  else assert.equal(at.first,2n**80n+1n);
  for (const p of cases) {
    assert.equal(p.s*p.t,p.m*p.a+1n);
    assert.equal(p.W*p.H-p.area*p.a*p.b,p.b);
    examples.push([p.W,p.H,p.a,p.b,p.count].map(String));
  }
}
const rows=pairedRows();
assert.equal(rows.length,6);
for (const row of rows) {
  assert.ok(row.a>=0 && row.a+20*441<=row.b && row.b+11*441<=34839);
}
console.log("Four height thresholds, twelve exact counts and six paired group positions checked");
if (process.argv[2]) {
  const code = [
    "import json,sys",
    "from multiples import bounds,verify",
    "from paired_crossings import Pair",
    "examples,rows=json.load(sys.stdin)",
    "for rec in examples:",
    "    W,H,a,b,n=map(int,rec)",
    "    hi,plan=bounds(W,H,a,b)",
    "    assert n==hi==plan.count and verify(W,H,a,b,n,plan)",
    "    assert not verify(W,H,a,b,n+1,plan)",
    "w=Pair(44,10,35,39)",
    "for i,rec in enumerate(rows):",
    "    for name,k in [('A',20),('B',11)]:",
    "        assert w.widths[name]==k",
    "        start=rec[name.lower()]",
    "        for rank in range(k):",
    "            assert w.locate(43*i if i else -1,name,rank)==(start+rank*441,-i)",
    "        assert rec['row']==(w.mark(43*i)+1 if i else 0)",
    "        bottom=rec['row'] if not i else rec['row']-1",
    "        offset=(w.before+w.last+w.a-1)*w.b",
    "        for tag,size in w.widths.items():",
    "            if tag==name:break",
    "            offset+=size*((w.height-(-5 if tag in ('A','B') else 39))//44)",
    "        for rank in range(k):",
    "            tile=w.read(offset+((bottom+i)//44)*k+rank)",
    "            assert (tile.x,tile.y,tile.w,tile.h)==(start+rank*441,bottom,441,44)",
  ];
  execFileSync("python3",["-c",code.join("\n")],{cwd:process.argv[2],input:JSON.stringify([examples,rows])});
  console.log("All counts and the 186 displayed column locations agree with the original-input certificates");
}
