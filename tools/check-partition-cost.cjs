"use strict";
const {strict: assert} = require("node:assert");
const {compareCell,averageBits,wireEdges,checkLights} = require("../research/decision-tree-learning/partition-cost.js");
const zeroTops = [7,11,21,41,49,38,26,50,28,44];
const cells=new Set(), leaves=new Set();
let card=0, tree=0;
for (let w=0;w<64;++w) {
  const c=compareCell(w);
  assert.equal(c.yes,!zeroTops.some(x=>(x&w)===w));
  assert.equal(c.yes,c.outcome);
  assert.equal(c.word, w.toString(2).padStart(6,"0").split("").reverse().join(""));
  assert.equal(c.path.length,new Set(c.path).size);
  for (let v=0;v<64;++v) {
    const d=compareCell(v);
    for (const key of ["card","tree"]) {
      if ([...c[key]].every((x,j)=>x==="–" || x===d.word[j])) {
        assert.equal(c.yes,d.yes);
        assert.equal(c[key],d[key]);
      }
    }
  }
  cells.add(c.card);
  leaves.add(c.tree);
  card+=c.marked;
  tree+=c.asked;
}
assert.equal(cells.size,20);
assert.equal(leaves.size,22);
assert.equal(card,264);
assert.equal(tree,268);
assert.deepEqual(compareCell(48).path,[1,2,5,6,3,4]);
assert.equal(compareCell(48).card,"–00011");
for (let k=1;k<100;++k) {
  const p=k/100, v=averageBits(p);
  let c=0, t=0;
  for(let x=0;x<64;++x) {
    const d=compareCell(x);
    const mass=[...d.word].reduce((q,y)=>q*(y==="1"?p:1-p),1);
    c+=d.marked*mass;
    t+=d.asked*mass;
  }
  assert.ok(Math.abs(v.tree-t)+Math.abs(v.card-c)+Math.abs(v.difference-t+c)<1e-12);
}
assert.equal(wireEdges.length,12);
const stars=[7,25,98,168,772,1296,2624,3200];
let good=0;
const changed=Array(12).fill(0);
for(let w=0;w<4096;++w) {
  const o=checkLights(w), yes=o.lights>=2;
  assert.deepEqual(o.lit,stars.map(m=>(w&m)===m));
  if (yes) ++good;
  for (let i=0;i<12;++i) if (yes!==(checkLights(w^(1<<i)).lights>=2)) changed[i]++;
}
assert.equal(good,1101);
assert.deepEqual(changed,Array(12).fill(686));
for (const bad of [-1,64,null,1.25,"1"]) assert.throws(()=>compareCell(bad),RangeError);
for (const bad of [0,1,NaN,"0.5"]) assert.throws(()=>averageBits(bad),RangeError);
for (const bad of [-1,4096,Infinity,null]) assert.throws(()=>checkLights(bad),RangeError);
console.log("20 cards and 22 leaves verified on all 64 words and 99 biases. All 4096 cube words and every flip verified.");
