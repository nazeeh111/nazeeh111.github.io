"use strict";
const assert = require("node:assert/strict");
const { evaluateRankExample } = require("../research/decision-tree-learning/rank-example.js");

// Independent literal tests for all 64 inputs. The two diagram columns
// summarize the a=1 branch. Also check the unpictured a=0 branch.
const errors = { pruned: [], grouped: [] };
for (let word = 0; word < 64; ++word) {
  const out = evaluateRankExample(word);
  const bits = word.toString(2).padStart(6, "0").split("").reverse().join("");
  const yes = [0b001011, 0b001100, 0b010001, 0b100111].some(mask => (word & mask) === mask);
  assert.equal(out.input, bits);
  assert.equal(out.target, Number(yes));
  assert.equal(out.d, Number(bits[3]));
  assert.equal(out.e, Number(bits[4]));
  for (const k of Object.keys(errors)) {
    assert.ok(out[k] === 0 || out[k] === 1);
    if (out[k] !== out.target) errors[k].push(out.input);
  }
}
assert.deepEqual(errors, { pruned: ["111001"], grouped: [] });
for (const bad of [-1, 64, "1", NaN, 3.5]) assert.throws(() => evaluateRankExample(bad), RangeError);
console.log("64 inputs checked. Pruning misses 111001. Grouping has no errors.");
