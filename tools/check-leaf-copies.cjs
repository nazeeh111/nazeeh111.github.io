"use strict";
const assert = require("node:assert/strict");
const {countCopies} = require("../research/decision-tree-learning/leaf-copies.js");

// Build every node and compare all inputs with the Boolean rule.
function build(group, offset, groups) {
  if (group === groups) return 0;
  if (offset === 3) return 1;
  return {bit: 1 << (3 * group + offset), group, offset,
    zero: build(group + 1, 0, groups), one: build(group, offset + 1, groups)};
}
for (let k = 1; k <= 6; ++k) {
  const tree = build(0, 0, k);
  const stack = [tree];
  const exits = [0, 0];
  const roots = Array(k).fill(0);
  const seen = new Set();
  while (stack.length) {
    const t = stack.pop();
    if (typeof t === "number") {
      ++exits[t];
      continue;
    }
    assert(!seen.has(t));
    seen.add(t);
    if (t.offset === 0) ++roots[t.group];
    stack.push(t.zero, t.one);
  }
  const result = countCopies(k);
  assert.deepEqual([result.zeros, result.ones], exits);
  assert.equal(result.leaves, seen.size + 1);
  assert.deepEqual(result.rows.map(x => x.copies), roots);
  assert.deepEqual(result.rows.map(x => x.open), roots.slice(1).concat(exits[0]));
  const words = 1 << (3*k);
  for (let x = 0; x < words; ++x) {
    let t = tree;
    while (typeof t !== "number") t = x & t.bit ? t.one : t.zero;
    let answer = 0;
    for (let j = 0; j < k; ++j) if (((x >> (3*j)) & 7) === 7) answer = 1;
    assert.equal(t, answer);
  }
  console.log(k, "groups,", result.leaves, "leaves,", words, "words checked");
}
for (const k of [0, 7, 2.5, NaN]) assert.throws(() => countCopies(k), RangeError);
