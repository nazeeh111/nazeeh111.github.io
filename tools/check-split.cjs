"use strict";
// Optional argument is the gate-rank/code/evidence directory from open-mathematics.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {cases, analyze, walk} = require("../research/decision-tree-learning/split-lab.js");

const delta = [[9, 3, 3, 0, 0, 0], [5, 3, 3, 2, 1, 2], [3, 5, 3, 3, 3, 1, 1]];
const prices = [[21, 15, 15, 13, 12, 12], [25, 21, 21, 21, 21, 20], [31, 33, 31, 31, 33, 30, 28]];
assert.equal(cases.length, prices.length);
if (process.argv[2]) {
  const read = name => fs.readFileSync(path.join(process.argv[2], name + ".jsonl"), "utf8")
    .trim().split("\n").map(line => JSON.parse(line));
  const records = [...read("splits"), ...read("dominance")];
  assert.deepEqual(cases.map(e => e.terms), records.map(r => r.positive));
  assert.deepEqual(prices, records.map(r => r.prices || r.excess_and_size.map(pair => pair[1])));
  assert.deepEqual(delta.slice(0, 2), records.slice(0, 2).map(r => r.excess_and_size.map(pair => pair[0])));
  assert.deepEqual(records[2].strictly_dominated_by[6], [5]);
}

let paths = 0;
for (const [j, example] of cases.entries()) {
  const r = analyze(example);
  const words = Array.from({length: 1 << example.n}, (_, x) => x);
  const oracle = x => +example.terms.some(t => (x | t) === x);
  // Count boundary points by *all* comparable assignments in each subcube.
  const extremal = xs => xs.filter(x => !xs.some(y => x !== y && oracle(x) === oracle(y)
    && ((x & y) === (oracle(x) ? y : x)))).length;
  assert.equal(r.count, extremal(words));
  assert.equal(r.cost, Math.min(...prices[j]));
  assert.deepEqual(r.choices.map(c => c.cost), prices[j]);
  assert.deepEqual(r.choices.map(c => c.delta), delta[j]);
  for (const c of r.choices) {
    const count = [0, 1].map(b => extremal(words.filter(x => (x >> c.i & 1) === b)));
    assert.deepEqual(count, [c.low.count, c.high.count]);
    const occurrences = [new Set(), new Set()];
    for (const word of words) {
      const {steps, label} = walk(c, word);
      const seen = new Set();
      assert.equal(steps[0][0], c.i);
      for (const [i, b] of steps) {
        assert(i >= 0 && i < example.n && !seen.has(i));
        seen.add(i);
        assert.equal(b, word >> i & 1);
      }
      assert.equal(label, oracle(word));
      occurrences[steps[0][1]].add(steps.map(step => step[1]).join(""));
      ++paths;
    }
    assert.deepEqual(occurrences.map(s => s.size), [c.low.cost, c.high.cost]);
    assert.equal(c.cost, c.low.cost + c.high.cost);
  }
  if (j === 2) {
    const differences = words.filter(x => x < 32).map(x => oracle(x | 32) - oracle(x | 64));
    assert(differences.every(d => d >= 0) && differences.includes(1));
  }
}
assert.equal(paths, 1664);
console.log("Passed all", paths, "root and input pairs, both branch counts and all boundary counts.");
