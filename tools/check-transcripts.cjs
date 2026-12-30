"use strict";
// node tools/check-transcripts.cjs [output of pair_demo.py]
const assert = require("node:assert/strict");
const {measure,lamp,records} = require("../research/decision-tree-learning/transcripts/transcripts.js");
const ref = process.argv[2] ? JSON.parse(require("node:fs").readFileSync(process.argv[2],"utf8")) : null;
const direct = x => /111/.test(x.toString(2).padStart(15,"0").match(/.../g).join(" "));
let cases = 0, lit = 0;
for (let i=0; i<32768; i++) {
  assert.equal(lamp(i),direct(i));
  lit += Number(lamp(i));
}
for (const lo of [0,1,2,3]) {
  let good = 0, relevant = false;
  for (let i=lo; i<32768; i+=4) {
    good += Number(direct(i));
    if (direct(i) !== direct(i ^ 4)) relevant = true;
  }
  for (const clean of [false,true]) {
    for (const r of records(lo,clean)) {
      assert.equal(r.pivot & (r.pivot-1),0);
      assert.ok(r.pivot & 32764);
    }
    for (let order=1; order<=12; order++) {
      const got = measure(lo,clean,order);
      const key = String(lo&1)+String(lo>>1)+"-"+Number(clean)+"-"+order;
      if (ref) assert.deepEqual(got,ref[key],key);
      assert.equal(got.relevant,relevant);
      assert.equal(got.lit,good);
      if (clean && !relevant) assert.equal(got.bit,8);
      for (const q of got.scores.flat()) assert.ok(BigInt(q)<=BigInt(got.total));
      cases++;
    }
  }
}
assert.deepEqual(measure(1,false,1).scores,[["648","324"],["486","432"]]);
assert.deepEqual(measure(1,true,1).scores,[["324","324"],["243","216"]]);
assert.equal(measure(1,false,9).bit,4);
assert.equal(measure(1,false,10).bit,8);
assert.throws(()=>measure(4,true,1),RangeError);
assert.throws(()=>measure(0,true,13),RangeError);
assert.equal(cases,96);
if(ref) assert.equal(Object.keys(ref).length,cases);
console.log(JSON.stringify({cases, words:32768, lit, compared:!!ref}));
