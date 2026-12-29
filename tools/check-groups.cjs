"use strict";
const assert=require("node:assert/strict");
const {runs,home,oracle,trace,nextMiss}=require("../research/decision-tree-learning/groups.js");
assert.equal(runs.length,4);
const wanted=[[4,142,76,9],[8,64,85,11],[64,8,88,11],[4096,0,100,11]];
function expected(x) {
  const lit = (i,j) => (x & (1 << (3*i+j))) !== 0;
  const r = [0,1,2], a=Boolean(x&512), b=Boolean(x&1024);
  if (a && b) return r.some(i=>r.some(j=>lit(i,j)));
  if (a) return r.every(i=>r.some(j=>lit(i,j)));
  if (b) return r.every(j=>r.some(i=>lit(i,j)));
  return r.every(i=>r.every(j=>lit(i,j)));
}
assert.equal(oracle(home),true);
assert.equal(oracle(home ^ 1536),false);
for(const [k,run] of runs.entries()){
  const visited=new Set();
  function check(at, prior){
    if (at<0) {assert.ok(at===-2||at===-1);return [1,0];}
    assert.ok(Number.isInteger(at) && at<run.nodes.length && !visited.has(at));
    visited.add(at);
    const [j,lo,hi]=run.nodes[at];
    assert.ok(Number.isInteger(j) && j>=0 && j<11 && !(prior & (1<<j)));
    const [a,d]=check(lo,prior|(1<<j)), [b,e]=check(hi,prior|(1<<j));
    return [a+b,1+Math.max(d,e)];
  }
  const [leaves,depth]=check(0,0);
  assert.equal(visited.size,run.nodes.length);
  let count=0;
  for(let x=0;x<2048;x++){
    const {path,answer}=trace(run,x);
    assert.equal(oracle(x),expected(x));
    assert.ok(!answer || expected(x));
    if (answer!==expected(x)) ++count;
    let at=0;
    for (const [j,on] of path) {
      assert.equal(on,Boolean(x & (1<<j)));
      assert.equal(j, run.nodes[at][0]);
      at=run.nodes[at][1+Number(on)];
    }
    assert.equal(at,answer ? -1 : -2);
  }
  assert.deepEqual([run.q,count,leaves,depth],wanted[k]);
  assert.deepEqual([count,leaves,depth],[run.misses,run.leaves,run.depth]);
  if (!count) assert.equal(nextMiss(run,home),null);
  const group=new Set();
  let x=home;
  for (let i=0;i<count;i++) {
    x=nextMiss(run,x);
    assert.ok(!group.has(x) && expected(x) && !trace(run,x).answer);
    group.add(x);
  }
}
console.log("Verified four learned trees and all 8,192 predictions. Misses 142, 64, 8 and 0.");
