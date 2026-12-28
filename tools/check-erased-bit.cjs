"use strict";
const assert = require("node:assert/strict");
const {compareReplies} = require("../research/decision-tree-learning/erased-bit.js");

let checked = 0;
const counts = [0, 0, 0, 0, 0, 0];
for (let f = 0; f < 256; ++f) {
  const label = x => (f >> x) & 1;
  const irrelevant = [1, 2, 4].filter(bit => {
    for (let x = 0; x < 8; ++x) if (label(x) !== label(x ^ bit)) return false;
    return true;
  });
  if (!irrelevant.length) continue;
  ++checked;
  const allowed = [4, 2, 1];
  for (let limit = 3; limit <= 5; ++limit) {
    const seen = [];
    const state = compareReplies(y => {
      assert(y > 0 && y < 8 && !seen.includes(y));
      seen.push(y);
      return label(y);
    }, limit);
    assert.deepEqual(seen, allowed);
    for (const step of state.steps) {
      assert(!irrelevant.includes(step.drop.mask));
      assert.equal(step.other.mask ^ step.pair, step.drop.mask);
      assert.notEqual(label(step.other.mask), label(step.pair));
    }
    if (state.next !== undefined) {
      assert(limit < 5);
      allowed.push(state.next);
    } else {
      assert.equal(state.result, label(0));
      ++counts[limit];
      break;
    }
  }
}
assert.equal(checked, 38);
assert.equal(counts[3] + counts[4] + counts[5], checked);
assert(counts[5] > 0);
assert.throws(() => compareReplies(() => 2, 3), TypeError);
console.log("Verified all 38 three-bit juntas with at most two relevant bits.", counts.slice(3));
