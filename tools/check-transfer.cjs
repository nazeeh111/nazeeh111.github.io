"use strict";
const assert = require("node:assert/strict");
const {join} = require("node:path");
const {readFileSync} = require("node:fs");
const {execFileSync} = require("node:child_process");
const root = join(__dirname,"..","research","pallet-loading");
const {firstTransfer} = require(join(root,"transfer.js"));
const html = readFileSync(join(root,"index.html"),"utf8");
const buttons = [...html.matchAll(/data-transfer="(\d+)" aria-pressed="(true|false)">([^<]*)</g)];
assert.deepEqual(buttons.map(([,a,p,t])=>[+a,p,t]),[[34,"true","34 × 171"],[39,"false","39 × 196"]]);
for (const v of ["34",0,NaN,1.2,null,35]) assert.throws(()=>firstTransfer(v),RangeError);
const samples = [firstTransfer(34),firstTransfer(39)];
for (const [i,{a,b,width,height,count,rows,vacancies,middle,early}] of samples.entries()) {
  assert.deepEqual([a,b,width,height,count,middle,early],
    [[34,171,10431,34029,61052,23,20],[39,196,13720,44884,80561,28,15]][i]);
  assert.deepEqual(vacancies,[[2074,2075,6689,6690],[429,430,6504]][i]);
  assert.equal(rows[0].start-rows[2].start,10*a);
  assert.equal(rows[1].start,rows[2].start);
  for (const [j,{pieces,y,start}] of rows.entries()) {
    assert.equal(y,b-2+j);
    let end = 0;
    for (const {x,w,kind} of pieces) {
      assert.equal(end,x);
      assert.ok(kind==="gap" ? j===1 : w===a || w===b);
      if (kind==="new") assert.ok(x>=start+middle*b);
      end += w;
    }
    assert.equal(end,width);
    assert.equal(pieces.filter(p=>p.kind==="middle").length,middle);
    assert.equal(pieces.filter(p=>p.kind==="new").length,j ? early : 0);
  }
}
console.log("Both first changes, six rows and seven vacant columns checked");
if (process.argv[2]) {
  const code = [
    "import json,sys",
    "from multiples import bounds,verify",
    "from audit_turns import check",
    "for obj in json.load(sys.stdin):",
    "    args=tuple(obj[k] for k in ('width','height','a','b'))",
    "    n,plan=bounds(*args)",
    "    assert n==plan.count==obj['count'] and plan.mode=='five'",
    "    assert verify(*args,n,plan) and not verify(*args,n+1,plan)",
    "    tiles=[plan.tile_at(i) for i in range(n)]",
    "    check(*args,n,tiles)",
    "    for row in obj['rows']:",
    "        y=row['y']",
    "        section=sorted((t.x,t.w,t.w==obj['a'] and t.y==obj['b']-1) for t in tiles if t.y<=y<t.y+t.h)",
    "        assert section==[(p['x'],p['w'],p['kind']=='new') for p in row['pieces'] if p['kind']!='gap']",
  ];
  execFileSync("python3",["-c",code.join("\n")],{cwd:process.argv[2],input:JSON.stringify(samples)});
  console.log("Replayed all 141,613 original tiles and checked every displayed interval and new vertical start");
}
