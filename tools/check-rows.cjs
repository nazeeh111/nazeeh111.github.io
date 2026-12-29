"use strict";
const assert = require("node:assert/strict");
const {encoded,rule,walk,totals,samples} = require("../research/decision-tree-learning/rows/rows.js");
const oracle = process.argv[2] ? JSON.parse(require("node:fs").readFileSync(process.argv[2],"utf8")) : null;
if (oracle) {
  assert.equal(encoded,oracle.tree);
  assert.deepEqual(totals,oracle.profile);
}
const checks = Array.from({length:11},()=>new Map());
const wrong = Array(11).fill(0);
let changes = 0;
for (let board=0;board<512;board++) {
  const pixels = Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>board >> (3*i+j) & 1));
  const low = pixels.some(row=>row.every(Boolean));
  const high = [0,1,2].every(j=>pixels.some(row=>row[j]));
  assert.ok(!low || high);
  changes += Number(low!==high);
  for (let mode=0;mode<=1;mode++) {
    const word = 2*board+mode;
    const target = Number(mode ? high : low);
    assert.equal(rule(word).label,target);
    const exact = walk(word,10);
    assert.equal(exact.label,target);
    assert.ok(exact.finished && exact.path[0]===0);
    if(oracle) assert.deepEqual([exact.path,exact.label],oracle.words[word]);
    assert.equal(new Set(exact.path).size,exact.path.length);
    assert.ok(exact.path.every(i=>i>=0 && i<10));
    for (let d=0;d<=10;d++) {
      const {path,label,finished}=walk(word,d);
      assert.deepEqual(path,exact.path.slice(0,d));
      assert.equal(finished,exact.path.length<=d);
      assert.equal(label,finished ? target : 0);
      wrong[d] += Number(target!==label);
      const code=path.map(i=>word >> i & 1).join("");
      const leaves=checks[d];
      const old=leaves.get(code);
      if (old) {
        assert.equal(old.label,label);
        assert.equal(old.finished,finished);
        assert.deepEqual(old.path,path);
        old.count++;
      } else leaves.set(code,{path,label,finished,count:1});
    }
  }
}
assert.equal(changes,174);
for (const [depth,leaves] of checks.entries()) {
  let unfinished=0;
  for (const cell of leaves.values()) {
    assert.equal(cell.count, 2**(10-cell.path.length));
    unfinished += Number(!cell.finished);
  }
  assert.deepEqual({depth,leaves:leaves.size,unfinished,wrong:wrong[depth]},totals[depth]);
}
assert.deepEqual(totals[6],{depth:6,leaves:44,unfinished:16,wrong:128});
assert.deepEqual(totals[10],{depth:10,leaves:80,unfinished:0,wrong:0});
assert.equal(totals.find(d=>d.wrong<=128).depth,6);
assert.equal(walk(2*samples.diagonal,6).label,0);
assert.equal(walk(2*samples.diagonal+1,6).label,0);
assert.equal(walk(2*samples.diagonal+1,7).label,1);
assert.equal(walk(2*samples.row,6).label,1);
assert.equal(walk(2*samples.empty+1,6).label,0);
for (const x of [-1,1024,0.2,NaN,"1"]) assert.throws(()=>walk(x,1),RangeError);
for (const d of [-1,11,0.25,NaN,"1"]) assert.throws(()=>walk(1,d),RangeError);
console.log("All 1,024 words at eleven limits passed, including paths, volumes and repeated branches.");
if (oracle) console.log("All paths, labels and counts agree with the original Python tree.");
