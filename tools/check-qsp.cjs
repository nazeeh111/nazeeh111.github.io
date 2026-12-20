"use strict";

// Reconstruct the two entries by multiplying the coefficients in
// A(first) D((3+4i)/5) A(last). Entries below are scaled by 10.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const lastSignal = require("../research/multivariable-qsp/signals.js");
const pretty = (re, im) => {
  assert.ok(!re || !im);
  return (re ? String(re) : im + "i").replace("-", "−");
};
const signs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const reference = process.argv[2];
const read = file => JSON.parse(fs.readFileSync(path.join(reference, file), "utf8"));

function fromProof(terms) {
  return signs.map(([a, b]) => {
    const term = terms.find(([[u, v]]) => u === a && v === b)[1];
    if (typeof term === "string") {
      assert.ok(["-3/10", "3/10"].includes(term));
      return pretty(term.startsWith("-") ? -3 : 3, 0);
    }
    if (Object.hasOwn(term, "im")) {
      assert.deepEqual(term, {re: "0", im: "2/5"});
      return pretty(0, 4);
    }
    assert.deepEqual(term.poly, [4, 0, 25]);
    assert.ok([0, 1].includes(term.index));
    return pretty(0, term.index ? 4 : -4);
  });
}

for (const partner of ["1", "2"]) {
  for (const last of ["a", "b"]) {
    const {p, q, other, order, face, match} = lastSignal(partner, last);
    assert.deepEqual(order, partner === "1" ? ["a", "b"] : ["b", "a"]);
    assert.equal(other, last === "a" ? 1 : 2);
    assert.equal(face, last === "a" ? "top row" : "left column");
    for (const [i, [a, b]] of signs.entries()) {
      const [x, y] = order[0] === "a" ? [a, b] : [b, a];
      assert.equal(p[i], pretty(3 * (1+x*y)/2, 4 * (1-x*y)/2));
      assert.equal(q[i], pretty(3 * (y+x)/2, 4 * (y-x)/2));
    }
    assert.equal(match, order[1] === last);
    assert.equal(match, p[0] === q[0] && p[other] === q[other]);
    if (reference) {
      assert.deepEqual(fromProof(read("examples/two.json").P), p);
      const result = read("proofs/two.json");
      assert.equal(result.accepted.length, 2);
      const word = result.accepted.find(w => w.order[0] === (order[0] === "a" ? 1 : 2));
      assert.deepEqual(word.order, order.map(s => s === "a" ? 1 : 2));
      assert.deepEqual(word.phases, ["1", {poly: [5, -6, 5], index: 1}, "1"]);
      assert.deepEqual(fromProof(word.Q), q);
    }
  }
}
assert.throws(() => lastSignal("2", "c"), RangeError);
assert.throws(() => lastSignal("3", "a"), RangeError);
console.log("Four signal tests and two orders verified" + (reference ? " against the exact input and both recovered words." : "."));
