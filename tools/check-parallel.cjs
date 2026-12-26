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

const article = path.join(__dirname, "..", "research", "parallel-bounds");
const page = fs.readFileSync(path.join(article, "index.html"), "utf8");
const tables = [...page.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].map(([, table]) =>
  [...table.matchAll(/<tr>(.*?)<\/tr>/g)].map(([, row]) =>
    [...row.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, value]) => value)));
const [probes, edge] = tables;
assert.equal(probes.length, 10);
assert.equal(edge.length, 7);
const remaining = probes.map(r => Number(r[3].replaceAll(",", "")));
const cuts = remaining.slice(1).map((n, i) => remaining[i] - n);
assert.deepEqual(cuts, [177223,11293,139805,13984,9576,806,25,2,1]);
assert.equal(remaining[9], 1);
const dots = [...page.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)];
assert.equal(dots.length, probes.length);
dots.forEach(([, x, y], i) => {
  assert.equal(+x, 42 + 29 * i);
  near(+y, 118 - 17.4 * Math.log10(remaining[i]), .00501);
});
console.log("All nine elimination counts and the logarithmic chart agree.");

if (process.argv[2]) {
  const read = name => fs.readFileSync(path.join(process.argv[2], name), "utf8");
  const table = name => {
    const [fields, ...rows] = read(name).trim().split(/\r?\n/).map(r => r.split(","));
    return rows.map(r => Object.fromEntries(fields.map((field, i) => [field, r[i]])));
  };
  assert.deepEqual(fs.readFileSync(path.join(article, "endpoints.pdf")),
                   fs.readFileSync(path.join(process.argv[2], "paper", "endpoints.pdf")));
  const proof = JSON.parse(read("checks/lorentz/answer.json")).certificate;
  assert.equal(remaining[0], proof.partitions);
  assert.deepEqual(proof.counts, cuts);
  const { points } = JSON.parse(read("joins/lorentz-22-2-3.json"));
  assert.equal(points.length, cuts.length);
  points.forEach((pair, i) => {
    assert.equal(probes[i + 1][0], String(i + 1));
    pair.forEach((v, j) => near(v / 2 ** 128, Number(probes[i + 1][j + 1]), .00000050001));
  });
  const examples = table("reserves/edges.csv");
  assert.equal(examples.length, edge.length);
  examples.forEach((r, i) => {
    assert.equal(r.exact, "True");
    assert.equal(Number(edge[i][0].replaceAll(",", "")), +r.degree);
    for (const side of ["lo", "hi"]) {
      assert.equal(edge[i][1], Math.sqrt(+r["K2_" + side]).toFixed(4));
      assert.equal(edge[i][2], Math.sqrt(+r["K2_over_D_" + side]).toFixed(4));
    }
  });
  const joint = table("joins/coupled.csv");
  const gates = table("joins/gates.csv");
  const find = (rows, name) => rows.find(r => r.case === name);
  assert.equal(joint.length, 18);
  assert.equal(gates.length, 18);
  assert.equal(gates.filter(r => +r.runs < +find(joint, r.case).runs).length, 3);
  assert(gates.every(r => +r.weighted_cost > +find(joint, r.case).W_hi));
  const sine = find(gates, "sin-15-2-4");
  const mix = find(joint, sine.case);
  assert(+sine.total_bias < .0001);
  for (const n of [sine.runs, sine.total_queries, mix.runs, Math.ceil(+mix.queries_mean_hi)]) {
    assert(page.includes(Number(n).toLocaleString("en-US")));
  }
  console.log("The PDF, probes, costs, weighted comparisons and sine example agree with the source.");
}
