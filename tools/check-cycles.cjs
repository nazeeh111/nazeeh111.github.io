"use strict";
const assert = require("node:assert/strict");
const { selected, cycle, trace, examples, totals } = require("../research/decision-tree-learning/cycles/cycles.js");
const pairs = [[0,1], [0,2], [0,3], [1,2], [1,3], [2,3]];

// Check the graph's oracle by merging components. Do not use the
// diagram's list of triangles or squares as the source of truth.
function independent(mask) {
  const labels = [0,1,2,3];
  for (let i=0; i<6; i++) {
    if (!(mask & 1<<i)) continue;
    const [u,v] = pairs[i];
    const a=labels[u], b=labels[v];
    if (a===b) return false;
    for (let j=0; j<4; j++) if (labels[j]===a) labels[j]=b;
  }
  return true;
}
for (let i=0; i<64; i++) assert.equal(cycle(i),Number(!independent(i)));

const counts = totals.map(() => ({leaves:0,wrong:0,unfinished:0}));
const labels = new Map();
for(let word=0; word<2**18; word++) {
  let mask=0;
  for(let i=0; i<6; i++) {
    const votes = [0,1,2].map(k=>(word>>(3*i+k))&1);
    if(votes.reduce((a,b)=>a+b,0)>=2) mask |= 1<<i;
  }
  assert.equal(mask, selected(word));
  const truth = Number(!independent(mask)), exact = trace(word,18);
  assert.equal(exact.label,truth);
  assert.ok(exact.finished);
  let tested = 0, code = 1;
  for(let j=0;j<=18;j++) {
    const result=trace(word,j);
    assert.equal(result.finished, j>=exact.path.length);
    assert.equal(result.label, result.finished ? truth : 0);
    assert.equal(result.path.length, Math.min(j,exact.path.length));
    if (j>0 && j<=exact.path.length) {
      const i = exact.path[j-1];
      assert.ok(i>=0 && i<18 && !(tested & 1<<i));
      assert.equal(result.path[j-1],i);
      tested |= 1<<i;
      code=2*code+((word>>i)&1);
    }
    const prior=labels.get(code);
    const label = result.finished ? 18+truth : exact.path[j];
    if(prior!==undefined) assert.equal(prior,label);
    else labels.set(code,label);
    counts[j].wrong+= Number(result.label!==truth);
    counts[j].leaves+= 2**(result.path.length-18);
    if(!result.finished) counts[j].unfinished+=2**(j-18);
  }
}
for (const [depth,row] of counts.entries()) assert.deepEqual({depth,...row},totals[depth]);
assert.deepEqual(totals[13],{depth:13, leaves:3692, wrong:28032, unfinished:1848});
assert.deepEqual(totals[18],{depth:18, leaves:11556, wrong:0, unfinished:0});
assert.equal(totals.find(r=>r.wrong<=2**15).depth,13);
assert.equal(trace(examples.square,13).label,0);
assert.equal(trace(examples.square,14).label,1);
assert.equal(trace(examples.path,13).label,0);
assert.equal(trace(examples.triangle,13).label,1);
for(const x of [-1,0.5,2**18,NaN,""]) assert.throws(()=>trace(x,0),RangeError);
for(const j of [-1,0.5,19,NaN,""]) assert.throws(()=>trace(0,j),RangeError);
console.log("All 262,144 inputs and 19 limits agree. Every branch tests a fresh sensor.");
