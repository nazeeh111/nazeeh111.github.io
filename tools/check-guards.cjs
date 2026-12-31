"use strict";
// node tools/check-guards.cjs [output of guard_demo.py]
const assert = require("node:assert/strict");
const {calculate,light,follow} = require("../research/decision-tree-learning/guards/guards.js");
const reference = process.argv[2] ? JSON.parse(require("node:fs").readFileSync(process.argv[2], "utf8")) : null;
const direct = x => Number(Boolean(
  ((x & 1) && (x & 2)) || ((x & 2) && (x & 4)) || ((x & 4) && (x & 8)) ||
  ((x & 16) && ((x & 1) || (x & 4) || (x & 32)))));
let settings = 0, trees = 0, words = 0;
for (let m=2; m<=200; m++) {
  const rows = calculate(m);
  if (reference) assert.deepEqual(rows,reference[m]);
  const values = rows.map(r => r.total);
  assert.equal(Math.min(...values),2*m+8);
  assert.equal(values[0],2*m+9);
  assert.equal(values[1],2*m+9);
  settings++;
  for (let i=0; i<6; i++) {
    trees++;
    assert.equal(values[i] === 2*m+8, i===2 || i===4);
    let worst = 0;
    for (let x=0; x<64; x++) {
      const answers = [];
      let state = follow(rows,i,answers);
      const seen = new Set();
      while (state.next !== null) {
        assert.ok(!seen.has(state.next));
        assert.ok(state.next>=0 && state.next<6);
        seen.add(state.next);
        answers.push((x>>state.next) & 1);
        state = follow(rows,i,answers);
      }
      assert.equal(state.value,light(x));
      assert.equal(state.value,direct(x));
      worst = Math.max(worst,state.spent);
      assert.equal(state.spent,state.path.reduce((s,r)=>s+r.price,0));
      words++;
    }
    assert.equal(worst,values[i]);
  }
}
if (reference) assert.equal(Object.keys(reference).length,settings);
assert.throws(()=>calculate(1), RangeError);
assert.throws(()=>calculate(201), RangeError);
assert.throws(()=>follow(calculate(2),0,[2]), RangeError);
console.log(JSON.stringify({settings,trees,words,compared:Boolean(reference)}));
