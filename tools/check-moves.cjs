"use strict";
// Run node tools/check-moves.cjs in the Pages checkout.
const assert = require("node:assert/strict");
const {run, tree, begin, device, names, compare} =
  require("../research/decision-tree-learning/moves/moves.js");
const seen = new Set();
let nodes = 0, leaves = 0, depth = 0, positive = 0;
function visit(node, tested) {
  if (typeof node === "number") {
    assert(node === 0 || node === 1);
    leaves++;
    return;
  }
  const [i, low, high] = node;
  assert(node.length === 3 && Number.isInteger(i) && i >= 0 && i < names.length);
  assert(!(tested & (1 << i)) && !seen.has(node));
  seen.add(node);
  nodes++;
  visit(low, tested | (1 << i));
  visit(high, tested | (1 << i));
}
visit(tree, 0);
assert.equal(names.length, 9);
assert.equal(nodes, 48);
assert.equal(leaves, 49);
assert.equal(begin, 69);
// Use all six minimal positive masks as an independent oracle.
const primes = [3, 258, 29, 37, 73, 145];
for (let x = 0; x < 512; x++) {
  const label = Number(primes.some(p => (x & p) === p));
  positive += label;
  const outcome = run(x);
  assert.equal(outcome.answer, label);
  assert.equal(device(x)[0], label);
  assert.equal(new Set(outcome.path).size, outcome.path.length);
  assert.deepEqual(outcome.path.slice(0, 5), [0,1,2,3,4]);
  depth = Math.max(depth, outcome.path.length);
}
assert.equal(depth, 7);
assert.equal(run(begin).answer, 0);
assert.equal(run(begin ^ 8).answer, 1);
assert.equal(run(begin ^ 8).path.length, 7);
assert.equal(run(2).answer, 0);
assert.equal(run(258).answer, 1);

const intervals = [0,0,0];
for (let p = 5; p <= 125; p++) {
  const {index, best, x, y, amounts} = compare(p);
  intervals[index]++;
  assert.equal(index, p <= 8 ? 0 : p <= 74 ? 1 : 2);
  assert.deepEqual(amounts, [p+p+p+p, p+25, 25*4]);
  assert.equal(best, amounts[index]);
  assert(Math.abs(x - (38+(p-5)*288/120)) < 1e-9);
  assert(Math.abs(y - (123-best*92/100)) < 1e-9);
}
assert.deepEqual(intervals, [4,66,51]);
console.log({inputs:512, positive, depth, leaves, prices:121, intervals});
