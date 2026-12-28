/* Run with Node 20 or later. Pass the problem directory to compare every published sign and lag. */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {example, check, read, cycle, align} = require("../research/legendre-333/verify.js");
const dir = process.argv[2];
const get = name => JSON.parse(fs.readFileSync(path.join(dir, "evidence", name + ".json"), "utf8"));
const ledger = dir ? get("lags") : null;
for (const [id, count, left] of [
  ["trivial",172,54], ["id1-axes",160,52], ["id3-axes",186,56], ["id4",144,48], ["id5",150,48]
]) {
  const data = example(id);
  assert.deepEqual(read(JSON.stringify(data)), data);
  const result = check(data);
  assert.equal(result.accepted, false);
  assert.deepEqual(result.sums, [1,1]);
  assert.equal(result.ready, true);
  assert.equal(result.remainingFailed.length, left);
  assert.equal(result.failed_lags.length, count);
  assert.equal(result.correlations.length, 333);
  for (let s=1;s<333;s++) assert.equal(result.correlations[s],result.correlations[333-s]);
  if (dir) {
    assert.deepEqual(data, get("witnesses/" + id));
    assert.deepEqual(result.correlations, ledger[id]);
  }
}

const initial = cycle();
const reference = check(initial.rows);
assert.deepEqual(initial.rows,example("triples"));
assert.deepEqual(initial.positions,[1,2,0]);
assert.deepEqual(initial.sums,[-1,-1,-1]);
assert.equal(reference.accepted,false);
assert.deepEqual(reference.sums,[1,1]);
assert.equal(reference.failed_lags.length,292);
assert.equal(reference.ready,false);
assert(reference.projections.every(r => r.pass));
assert.deepEqual(Array.from({length:18},(_,i) => reference.correlations[9*(i+1)] + 2),
  [-12,0,0,0,4,-36,0,0,4,-12,24,4,28,0,0,4,0,-8]);
if (dir) {
  const article = fs.readFileSync(path.join(dir,"rotate","paper.tex"), "utf8");
  const rows = [...article.matchAll(/^(\d+)&([+-]{37})&([+-]{37})/gm)];
  assert.deepEqual(rows.map(r=>+r[1]),Array.from({length:9},(_,i)=>37*i));
  assert.deepEqual([2,3].map(i=>rows.map(r=>r[i]).join("").split("").map(v=>v==="+"?1:-1)),initial.rows);
}
let regular=0,stationary=0;
const covered = new Set();
for (let j=0;j<27;j++) {
  const pos = [j%3,Math.floor(j/3)%3,Math.floor(j/9)];
  const choice = cycle(pos);
  const report = check(choice.rows);
  assert(!report.accepted);
  covered.add(choice.rows[0].join(""));
  assert.deepEqual(report.sums,[1,1]);
  assert.deepEqual(choice.sums,[-1,-1,-1]);
  assert.equal(choice.regular,(pos[0]+pos[1]+pos[2])%3===0);
  if (choice.regular) { regular++; stationary+=Number(!choice.step); }
  for (let k=0;k<111;k++) {
    const at = x=>x[k]+x[k+111]+x[k+222];
    assert.equal(at(choice.rows[0]),at(initial.rows[0]));
  }
  assert.deepEqual(choice.rows[1],initial.rows[1]);
  for (const [s,col] of choice.indices.entries()) for (const [r,index] of col.entries()) {
    assert.equal(index%37,[1,10,26][s]);
    assert.equal(index%9,3*r);
    assert.equal(choice.rows[0][index],pos[s]===r?1:-1);
  }
  const n = report.correlations.filter((v,s)=>v!==reference.correlations[s]).length;
  assert.equal(n===0,j===7);
  if (j===6) {
    assert.equal(n,214);
    assert.equal(report.correlations[9],-10);
  }
}
assert.equal(covered.size,27);
assert.deepEqual([regular,stationary],[9,3]);
for (const bad of [[0,0,3],[1,1.5,0],[1],null]) assert.throws(()=>cycle(bad));

const [a,b] = example("trivial");
assert.deepEqual(check([a,b]).correlations.slice(0,3),[666,-2,14]);
const x=[1,-1,-1,1,1],y=[1,-1,1,-1,1];
assert(check([x,y],5).accepted);
assert(!check([x,y.map(s=>-s)],5).accepted);
assert(!check([x,x],5).accepted);
const negative = check([a.map(s=>-s), b]);
assert.equal(negative.ready,false);
assert.equal(negative.accepted,false);
assert.deepEqual(negative.correlations,check([a,b]).correlations);
assert.throws(()=>read("[[1],[-1]]"), /Row A has 1 entry\. It needs 333\./);
assert.throws(()=>read("[[1,1],[-1]]"), /Row A has 2 entries\. It needs 333\./);
for (const bad of ["", "[[1],[-1]]", "[]", "null", "[", JSON.stringify([a,a.slice(1)]),
  JSON.stringify([a,b]).replace("1","1.0"), JSON.stringify([a,b]).replace("-1","true"),
  JSON.stringify([a,b]).replace("-1","0"), JSON.stringify([a,b]).replace("-1","11")]) {
  assert.throws(()=>read(bad));
}
// Independent cross-products in both directions for every alignment.
const expected = {"trivial":[[[],[]],140,194,220,222,[8,324]],"id1-axes":[[[73],[73]],142,208,519,148,[12,322]],"id3-axes":[[[10,100],[10,100]],148,214,5,518,[12,322]],"id4":[[[121,322],[121,322]],146,200,159,222,[12,322]],"id5":[[[211,232],[211,232]],148,218,93,444,[12,322]],"triples":[[[],[]],138,206,5,148,[8,324]]};
for (const [name,want] of Object.entries(expected)) {
  const pair = example(name);
  const d = align(pair);
  const values = [];
  for (const sgn of [1,-1]) for (let i=0;i<333;i++) {
    const product = pair[0].reduce((s,v,k) => s+v*pair[1][(333+sgn*k+i)%333],0);
    values.push((333-product)/2);
  }
  assert.deepEqual(d.series.flat(),values);
  assert.deepEqual([d.multipliers,d.low,d.high,values.indexOf(d.low),values.indexOf(d.high),d.bounds],want);
  assert.equal(d.outside,false);
}
const row = Array.from({length:333},(_,i) => i<167 ? 1 : -1);
const near = row.slice();
for (const i of [2,11,39,60,94]) [near[i],near[i+189]]=[near[i+189],near[i]];
const diagnostic = align([row,near]);
assert.equal(diagnostic.series[0][0],10);
assert.equal(diagnostic.outside,true);
assert.deepEqual(diagnostic.multipliers,[[332],[]]);
assert.deepEqual(diagnostic.bounds,[12,322]);
assert.equal(check([row,near]).accepted,false);
const shift = k => row.map((_,i) => row[(i+k)%333]);
assert.deepEqual(align([shift(29),near]).multipliers,[[332],[]]);
assert.equal(align([row,shift(17)]).low,0);
assert.equal(align([row,row.map(x=>-x)]).bounds,null);
console.log("Verified every distance, both orientations and all six examples, plus a one-word symmetry rejection.");
console.log("Six examples, all 27 motions, a positive length-five control and rejection controls passed." +
  (dir ? " All 3,996 signs, the first five lag tables and the worked figure match the research files." : ""));
