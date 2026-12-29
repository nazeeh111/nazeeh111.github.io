"use strict";
// Run with node tools/check-address.cjs from the Pages checkout.
const assert = require("node:assert/strict");
const {home, full, masks, labels, bits, vote, study, primes} =
  require("../research/decision-tree-learning/repair/repair.js");

const words = Array.from({length: 4096}, (_, x) => x);
assert.equal(labels.length, 12);
assert.equal(home, 3076);
assert.equal(full, 4095);
const independent = x => {
  // A separate monotone DNF, using no selection or threshold code.
  const a = x & 1, b = x & 2, c = x & 4;
  const r = x & 8, s = x & 16;
  function pair(first) {
    const [i,j,k] = [first,first+1,first+2].map(t => x & (1 << t));
    return (i && j) || (i && k) || (j && k);
  }
  return Boolean((a && b) || (a && c) || (b && c) ||
    (a && (pair(5) || s)) || (b && (pair(7) || s)) || (c && (pair(9) || r)));
};
const subset = (x,y) => (x & ~y) === 0;
const yes = words.filter(independent);
assert.deepEqual(primes.slice().sort((a,b)=>a-b),
  yes.filter(x => !yes.some(y => y !== x && subset(y,x))));
assert.equal(primes.length, 15);
for (const x of words) {
  const v = vote(x);
  assert.equal(v.result, independent(x));
  const high = masks.slice(0,3).filter(b => x & b);
  assert.equal(v.group, high.length === 1 ? masks.indexOf(high[0]) : -1);
  assert.equal(v.override, high.length === 1 && Boolean((high[0] === 4 ? 8 : 16) & x));
  if (v.result) for (const b of masks) assert.ok(vote(x | b).result);
}
let cells = 0, tables = 0;
for (const p of primes) {
  const choices = words.filter(x => x && !(x & p));
  const losses = masks.filter(i => i & p);
  const minimalRows = new Set();
  for (const i of losses) {
    const wins = choices.filter(x => independent((p ^ i) | x));
    for (const x of wins) if (!wins.some(y => x !== y && subset(y,x))) minimalRows.add(x);
  }
  assert.deepEqual(new Set(study(p, "all").rows.map(r => r.add)), minimalRows);
  for (const mode of p === home ? ["paper","recorded","all"] : ["recorded","all"]) {
    const r = study(p,mode);
    ++tables;
    assert.deepEqual(r.losses,losses);
    for (const row of r.rows) {
      assert.ok(minimalRows.has(row.add));
      assert.ok(row.score && row.score <= r.best);
      let score = 0;
      row.cells.forEach((cell,j) => {
        ++cells;
        const original = p ^ losses[j];
        const smaller = choices.some(x => x !== row.add && subset(x,row.add) && independent(x | original));
        assert.equal(cell.word,original | row.add);
        assert.equal(cell.kind, !independent(cell.word) ? "No" : smaller ? "Extra" : "Fix");
        if (cell.spare) assert.ok(independent(cell.word ^ cell.spare));
        if (cell.kind === "Fix") ++score;
      });
      assert.equal(row.score, score);
    }
    assert.ok(r.options.some(x => x & 31));
    assert.equal(r.winner.score,r.best);
    assert.ok(r.options.every(x => bits(x).length === 1));
  }
}
const packing = study(home,"recorded");
assert.equal(packing.rows.length,6);
assert.deepEqual(packing.options,[1024,4]);
assert.equal(study(home,"paper").winner.add,512);
assert.equal(study(home,"paper").rows.at(-1).cells[1].kind,"Extra");
assert.equal(study(home,"all").rows.length,13);
assert.equal(tables,31);
assert.equal(study(3,"recorded").winner.fixed,3);
console.log({words:words.length, primes:primes.length, tables, cells});
