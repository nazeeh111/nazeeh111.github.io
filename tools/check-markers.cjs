"use strict";
// node tools/check-markers.cjs [output of code/marker_demo.py]
const assert = require("node:assert/strict");
const {learn,lamp,names,orders,measure,trace,preorder} =
  require("../research/decision-tree-learning/markers/markers.js");
const expected=process.argv[2]?JSON.parse(require("node:fs").readFileSync(process.argv[2],"utf8")):null;
const bit=c=>1<<names.indexOf(c);
function direct(w) {
  const selectors=[8,16,32].filter(i=>w&i);
  if(selectors.length===1) return Number(Boolean(w & (selectors[0]>>3)));
  return Number(selectors.length>=2);
}
function count(t,seen=new Set(),mask=0) {
  if(typeof t==="number") {assert.ok(t===1||t===0);return 1;}
  assert.ok(!seen.has(t));
  seen.add(t);
  assert.ok(names.includes(t.bit));
  assert.equal(mask&bit(t.bit),0);
  return count(t.lo,seen,mask|bit(t.bit))+count(t.hi,seen,mask|bit(t.bit));
}
assert.throws(()=>learn("xyABC"),RangeError);
assert.throws(()=>lamp(64),RangeError);
assert.equal(orders.length,36);
assert.equal(new Set(orders).size,36);
let traces=0;
for (const s of orders) {
  const {tree,rootAttempts,counts,table,rows}=learn(s);
  const measureTree=measure(tree);
  assert.equal(count(tree),13);
  assert.deepEqual(measureTree,{depth:4,leaves:13});
  assert.deepEqual(rootAttempts.map(p=>p.works),[false,false,false,true]);
  assert.equal(rootAttempts.map(p=>p.group).join(""),s.slice(0,4));
  assert.equal(tree.bit,s[3]);
  assert.deepEqual(counts.slice(0,3),[7,7,7]);
  assert.deepEqual(counts.slice(3).sort(),[0,2,4]);
  assert.equal(rows.length,9);
  for(const k of table) {
    assert.equal(k.fixed,56);
    assert.equal(k.on,bit("ABC"["xyz".indexOf(k.name)]));
  }
  for(const row of rows) {
    assert.equal(row.pins,bit("ABC"["xyz".indexOf(row.p)]) ^ bit("ABC"["xyz".indexOf(row.q)]));
    assert.equal(row.kept,[...s.slice(3)].find(c=>bit(c)&row.pins) || null);
  }
  if (expected) {
    assert.equal(preorder(tree),expected[s].tree);
    assert.deepEqual(counts,expected[s].votes);
    assert.equal(expected[s].price,4);
    assert.equal(expected[s].leaves,measureTree.leaves);
    assert.equal(expected[s].depth,measureTree.depth);
  }
  let volume=0;
  for(let w=0;w<64;w++) {
    const {steps,answer}=trace(tree,w);
    assert.equal(lamp(w),direct(w));
    assert.equal(answer,direct(w));
    assert.ok(steps.length<=4);
    for (const t of steps) assert.equal(t.answer,Number(Boolean(bit(t.bit)&w)));
    if(expected) assert.equal(steps.map(t=>t.bit).join("")+answer,expected[s].paths[w]);
    volume+=1/64;
    traces++;
  }
  assert.equal(volume,1);
  const short=bit(tree.bit)|bit("xyz"["ABC".indexOf(tree.bit)]);
  assert.equal(trace(tree,short).steps.length,2);
}
console.log(JSON.stringify({orders:orders.length,traces,reference:Boolean(expected)}));
