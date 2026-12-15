"use strict";
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {positiveLength,gridBound} = require("../research/pallet-loading/bound.js");

for (const bad of ["", "0", "3e2", "1.00", "-7", "x", "1".repeat(161)]) {
  assert.equal(positiveLength(bad),null);
}
assert.equal(positiveLength(" 0043 "),43n);
assert.throws(() => gridBound(2n,3n,0n,5n));
assert.throws(() => gridBound(2n,3n,5,7n));
const queries=[];
function check(W,H,a,b) {
  const r=gridBound(W,H,a,b);
  assert.deepEqual(r,gridBound(W,H,b,a));
  assert.equal(r.attained,gridBound(H,W,a,b).attained);
  queries.push([W,H,a,b,r.cap,Number(r.attained)].map(String));
  return r;
}
assert(check(38n,37n,8n,7n).attained);
assert(!check(37n,37n,8n,7n).attained);
assert.equal(check(1n,6n,2n,7n).cap,0n);
assert.deepEqual(check(23n,24n,7n,7n),{w:3n,h:3n,cap:9n,attained:true});
const huge=1n<<510n;
assert(check(2n*huge*(huge+1n)+huge,2n*huge*(huge+1n)+huge,huge+1n,huge+2n).attained);
for(let w=1n;w<=17n;w++) for(let h=1n;h<=13n;h++)
  for(let a=1n;a<=5n;a++) for(let b=a;b<=7n;b++) check(w,h,a,b);

if (process.argv[2]) {
  const verify = [
    "import sys,json",
    "from slots import near_grid,verify_patches",
    "for line in json.load(sys.stdin):",
    "    W,H,a,b,n,ok=map(int,line)",
    "    if not n:",
    "        assert near_grid(W,H,a,b,1) is False",
    "        continue",
    "    z=near_grid(W,H,a,b,n)",
    "    assert z is not None and bool(z)==bool(ok), line",
    "    if ok: assert verify_patches(W,H,a,b,n,z)",
    "    assert near_grid(W,H,a,b,n+1) is False",
    "print('All decisions agree with slots.py.')",
  ].join("\n");
  process.stdout.write(execFileSync("python3",["-c",verify],{
    cwd:process.argv[2],input:JSON.stringify(queries),encoding:"utf8"
  }));
}
console.log("Checked "+queries.length+" short-side grid bounds.");
