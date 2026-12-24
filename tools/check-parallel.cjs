"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { split, moment, roots } = require("../research/parallel-qsp/costs.js");

function near(a, b, tolerance = 1e-11) {
  assert.ok(Math.abs(a - b) <= tolerance, a + " != " + b);
}

const fourth = x => 8 * x ** 4 - 8 * x ** 2 + 1;
roots.forEach(x => near(fourth(x), 0));
const costs = [];
for (let p = 0; p < 3; ++p) {
  const { f, g, cost, assigned, depth } = split(p);
  assert.deepEqual(assigned, [0, p + 1]);
  assert.equal(depth, p === 2 ? 2 : 4);
  const maxima = [0, 0];
  for (let i = -2000; i <= 2000; i++) {
    const x = i / 2000;
    near((8 * f.at(x) * g.at(x)) ** 2, fourth(x) ** 2);
    maxima[0] = Math.max(maxima[0], f.at(x));
    maxima[1] = Math.max(maxima[1], g.at(x));
  }
  near(maxima[0], f.max);
  near(maxima[1], g.max);
  costs.push(cost);
}
assert.ok(costs[0] > costs[1] && costs[1] > costs[2]);
near(costs[2], 3 + 2 * Math.SQRT2);
near(costs[0], 8 * (1 + Math.sqrt(2 + Math.SQRT2) / 2) ** 2 *
  (1 + Math.sqrt(2 - Math.SQRT2) / 2) ** 2);
assert.equal(Math.round((costs[0] / costs[2]) ** 4 / 100), 89);
assert.throws(() => split(3), RangeError);
assert.throws(() => moment(3), RangeError);
assert.equal(moment(8).copies, 86836293120);
console.log("All allocations, maxima, and 12,003 polynomial evaluations passed.");

if (process.argv[2]) {
  const file = path.join(process.argv[2], "results", "costs.csv");
  const [header, ...records] = fs.readFileSync(file, "utf8").trim().split(/\r?\n/);
  const columns = header.split(",");
  const cases = records.filter(x => x.startsWith("moment-"));
  assert.equal(cases.length, 4);
  const widths = new Set();
  for (const row of cases) {
    const values = row.split(",");
    const get = key => Number(values[columns.indexOf(key)]);
    const k = get("k");
    widths.add(k);
    const m = moment(k);
    assert.equal(get("degree") + k, 24);
    assert.equal(get("exact_winner"), 1);
    assert.equal(get("direct_shots"), m.directRuns);
    assert.equal(get("direct_depth_bound"), m.directDepth);
    assert.equal(get("direct_copies"), m.copies);
    assert.equal(get("wide_shots"), m.basisRuns);
    assert.equal(get("wide_A_depth"), m.basisDepth);
    assert.equal(get("serial_depth"), 23);
    assert.equal(get("serial_shots"), 9986);
    assert.equal(Math.ceil(73780 * get("implemented_amplitude") ** 2), m.directRuns);
  }
  assert.equal(widths.size, 4);
  console.log("The four widths agree with the benchmark certificates.");
}
