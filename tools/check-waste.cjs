"use strict";
// Optional argument points to problems/14-pallet-loading.
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {read, word, layout} = require("../research/pallet-loading/waste.js");

const pieces = read(word);
assert.equal(word.length,127);
assert.equal(pieces.length,127);
assert.deepEqual(pieces.filter(p => p.symbol===".").map(p=>[p.x,p.y]),
                 [[25,30],[30,36]]);
assert.equal(word.indexOf(".")+1,59);
assert.equal(word.lastIndexOf(".")+1,72);
assert.equal(pieces.at(-1).count,125);
for (let i=0; i<127; i++)
  assert.equal(read(word.slice(0,i)+"?"+word.slice(i+1)),null);
for (const bad of [false,word+"a",word.slice(2),word.replace(".","b"),"a".repeat(127)])
  assert.equal(read(bad),null);
const samples = [5n,7n,100n,1000000n,2n**300n,2n**2200n].map(layout);
for (const v of samples) {
  assert.equal(v.grids.length,11);
  assert.equal(v.W*v.H-v.n*v.t*v.b,2n);
}
assert.equal(samples[2].n,40405n);
assert.equal(samples[2].W,20101n);
assert.equal(samples[2].H,20302n);
assert.throws(()=>layout(4n));

const normalize = grid=>grid.map(String).join(",");
const {grids} = samples[0];
const occupied = new Set();
for (const [x,y,w,h,c,r] of grids.map(g=>g.map(Number))) {
  for (let i=0;i<c;i++) for (let j=0;j<r;j++)
    occupied.add(normalize([x+i*w,y+j*h,w,h]));
}
for (const {x,y,w,h,symbol} of pieces) {
  if (symbol!==".") assert.ok(occupied.delete(normalize([x,y,w,h])));
}
assert.equal(occupied.size,0);
if (process.argv[2]) {
  const py = [
    "import json,sys",
    "from test_waste_kernel import family",
    "from waste_kernel import verify_word,reduce_pallet",
    "word=sys.argv[1].encode()",
    "core,layout=family(5)",
    "out=[]",
    "for value in sys.argv[2:]:",
    "    z,g=family(int(value))",
    "    plan=reduce_pallet(*z)",
    "    assert plan.core == core and verify_word(*z,word)",
    "    assert plan.lift(layout)==list(g)",
    "    out.append(sorted(','.join(map(str,box)) for box in g))",
    "print(json.dumps(out))"
  ].join("\n");
  const rows = JSON.parse(execFileSync("python3",["-B","-c",py,word,
    ...samples.map(s=>String(s.t))],{cwd:process.argv[2],encoding:"utf8"}));
  assert.deepEqual(rows,samples.map(s=>s.grids.map(normalize).sort()));
  console.log("Six transfers match the Python reader, through a 4,403-bit tile count.");
}
console.log("127 symbols, 125 tiles, two gaps and 11 disjoint grids verified.");
