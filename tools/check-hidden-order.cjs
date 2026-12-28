"use strict";
const assert = require("node:assert/strict");
const {tests,rule,examine,orders,stateCounts,samples} = require("../research/decision-tree-learning/order/order.js");
const nodes = new Set();
const enumerate = (i,pins) => {
  if (i<0) { assert.ok(i===-1||i===-2); return [1,0]; }
  assert.ok(i<tests.length && !nodes.has(i));
  nodes.add(i);
  const [pos,lo,hi]=tests[i];
  assert.ok(pos>=0 && pos<12 && !pins.has(pos));
  const sub=new Set([...pins, pos]);
  const [a,d]=enumerate(lo,sub), [b,e]=enumerate(hi,sub);
  return [a+b,1+Math.max(d,e)];
};
assert.deepEqual(enumerate(0,new Set()),[300,10]);
assert.equal(tests.length,299);
assert.equal(nodes.size,299);
const words = Array.from({length:4096},(_,x)=>Array.from({length:12},(_,i)=>(x>>i)&1));
function reference(v) {
  const main=v.slice(8).reduce((a,b)=>a+b);
  return main===4 || (main===3 && v.slice(8).every((value,i)=>value || v[i]*v[i+4]));
}
const widths=[];
for(const perm of orders){
  const rows=Array.from({length:13},()=>new Map());
  for(const w of words) {
    const ordered=perm.map(i=>w[i]).join("");
    // Compare every entire suffix truth table in lexicographic order.
    for(let k=0;k<=12;++k) {
      const key=ordered.slice(0,k);
      if (!rows[k].has(key)) rows[k].set(key,[]);
      rows[k].get(key)[parseInt(ordered.slice(k)||'0',2)]=Number(reference(w));
    }
  }
  const w=rows.map(r=>new Set([...r.values()].map(v=>v.join(""))).size);
  assert.deepEqual(w,stateCounts(perm));
  widths.push(Math.max(...w));
}
assert.deepEqual(widths,[16,9,4]);
const paths=new Map();
let misses=0, yes=0;
for(const w of words) {
  const e=examine(w);
  assert.equal(e.answer, reference(w));
  assert.equal(rule(w), e.answer);
  if(e.answer) ++yes;
  if(e.answer!==e.prediction) {assert.ok(!e.prediction); ++misses;}
  const key=JSON.stringify(e.path.map(i=>[i,w[i]]));
  if (!paths.has(key)) paths.set(key, {v:e.prediction,depth:e.path.length,count:0});
  const leaf=paths.get(key);
  assert.equal(leaf.v,e.prediction);
  leaf.count++;
}
assert.equal(paths.size,300);
for(const l of paths.values()) assert.equal(l.count, 2**(12-l.depth));
assert.equal(yes,512);
assert.equal(misses,128);
const test=examine(samples.miss);
assert.ok(test.answer && !test.prediction);
const x=[...samples.miss]; x[7]^=1;
assert.deepEqual(examine(x),{answer:false,prediction:false,path:test.path});
assert.ok(examine(samples.single).prediction && examine(samples.working).prediction);
assert.ok(!examine(samples.double).answer && !examine(samples.double).prediction);
assert.throws(()=>examine([0]),RangeError);
assert.throws(()=>stateCounts([0,0]),RangeError);
console.log("Three peak widths 16, 9 and 4. Checked every prefix, 4,096 inputs, 300 distinct leaves and 128 errors.");
