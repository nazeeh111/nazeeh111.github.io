"use strict";

// Optional first argument is the preprint's matching directory.
// Rebuild every permutation and use the exact monic quadratic formula.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {assignment, exchanges, splitAngles, filters, gaussianBudgets} = require("../research/pqsp-tradeoffs/pairs.js");
const base = process.argv[2];

function close(x, y) {
  assert(Math.abs(x - y) < 1e-12 * Math.max(1, Math.abs(x), Math.abs(y)), x + " vs " + y);
}
function independent(k, row) {
  let result = 2 ** (2 * k - 1);
  const a = n => Math.cos((n - .5) * Math.PI / (2 * k));
  for (const p of row.all) {
    const x = a(p.i), y = a(p.j);
    const norm = Math.max((x + y) ** 2 / 4, (1 + Math.max(x, y)) * (1 - Math.min(x, y)));
    close(norm, p.norm);
    assert(p.peak >= -1 && p.peak <= 1 && norm <= 1);
    result *= norm;
  }
  return result;
}
for (const k of [6, 8, 12, 24]) {
  for (const j of exchanges[k].keys()) {
    const before = assignment(k, false, j);
    const after = assignment(k, true, j);
    close(before.ratio, 1);
    const direct = independent(k, before);
    const paired = independent(k, after);
    close(paired / direct, after.ratio);
    assert(after.ratio < 1);
    assert(after.product < before.product);
    for (let n = -100; n <= 100; ++n) {
      const x = n / 100;
      const val = r => r.curves[0].value(x) * r.curves[1].value(x);
      close(val(before), val(after));
      for (const r of [before, after]) {
        const full = r.all.reduce((t, q) => t * q.value(x), 2 ** (2 * k - 1));
        close(full, Math.cos(2 * k * Math.acos(x)));
      }
    }
    if (base) {
      const proof = JSON.parse(fs.readFileSync(path.join(base, "wave-" + k, "proof.json"), "utf8"));
      assert.equal(proof.choice, "matching");
      for (const [r, key] of [[before, "diagonal"], [after, "matching"]])
        assert.deepEqual(r.all.map(p => [p.i - 1, 2 * k - p.j]), proof.bins[key]);
      const line = fs.readFileSync(path.join(base, "costs.csv"), "utf8").split("\n")
        .find(t => t.startsWith("wave-" + k + ","));
      const [, , lo, hi, , dcLo, dcHi] = line.split(",").map(Number);
      // The certified interval is asymmetric. Allow floating error in the display.
      assert(lo > 0 && lo <= hi && hi <= (1 + 1e-8) * lo);
      assert(lo * (1 - 1e-13) <= paired ** 2 && paired ** 2 <= hi * (1 + 1e-13));
      assert(Number(dcLo) - 1e-13 <= after.ratio ** 2 && after.ratio ** 2 <= Number(dcHi) + 1e-13);
    }
    console.log(k, j + 1, after.ratio.toFixed(8), base ? "matches files" : "checked");
  }
}

for (let q = 1; q <= 24; q++) {
  const {cyclic, balanced, cyclicCost, optimalCost} = splitAngles(q);
  const gains = marks => {
    const peaks = [0, 0];
    for (const b of [0, 1]) {
      const indices = marks.filter(([, thread]) => thread === b).map(([i]) => i);
      assert.equal(indices.length, q);
      if (marks === balanced) assert(indices.every(i => i % 2 === b));
      for (let j = -100; j <= 100; ++j) {
        const x = j / 100;
        const got = indices.reduce((h, i) => h * (x - Math.cos(Math.PI * i / q)), 2 ** (q - 1));
        let t = [1, x], u = [0, 1];
        for (let i = 1; i < q; ++i) {
          t = [t[1], 2 * x * t[1] - t[0]];
          u = [u[1], 2 * x * u[1] - u[0]];
        }
        const sign = b ? 1 : -1;
        close(got, marks === cyclic ? u[1] * (x + sign) : t[1] + sign);
      }
      peaks[b] = marks === cyclic ? 2 * q : 2;
    }
    return peaks[0] * peaks[1];
  };
  assert.equal(gains(cyclic), cyclicCost);
  assert.equal(gains(balanced), optimalCost);
  assert.equal((cyclicCost / optimalCost) ** 4, q ** 8);
}
for (const x of [0, 25, -1, 1.5, "3", NaN]) assert.throws(() => splitAngles(x));
console.log("24 degrees, 96 root products and 6 invalid choices checked");

// Decimal bounds from the published certificate grid are rounded upwards.
// Use exact arithmetic for every setting, plus an independent check on
// both sides of each integer shot threshold.
const seen = new Map();
for (let n = 1; n <= 50; ++n) {
  const rows = gaussianBudgets(n);
  assert.equal(rows.length, 7);
  const live = rows.filter(r => r.shots !== null);
  assert(live.length > 0);
  for (const [i, r] of rows.entries()) {
    assert.equal(r.shots !== null, BigInt(n) * 10n**13n > r.bias);
    const x = filters[i][3];
    const amp = BigInt(x.replace(".", "")), den = 10n**BigInt(x.split(".")[1]?.length || 0);
    if (r.shots === null) { assert.equal(r.queries, null); continue; }
    const gap = BigInt(n) * 10n**13n - r.bias;
    const left = 3689n * amp * amp * 10n**32n;
    const right = 500n * gap * gap * den * den;
    assert((r.shots - 1n) * right < left && left <= r.shots * right);
    assert.equal(r.queries, r.shots * BigInt(r.calls));
    if (seen.has(i)) assert(seen.get(i) >= r.shots);
    seen.set(i, r.shots);
  }
}
for (const bad of [0, 51, 1.2, "25", NaN]) assert.throws(() => gaussianBudgets(bad));
const nominal = gaussianBudgets(25);
assert.deepEqual(nominal.map(r => r.shots), [15455n, 12445n, null, 279220n, 29556n, 17635n, 14274n]);
assert.equal(nominal[0].queries, 61820n);
assert.equal(nominal[1].queries, 298680n);
if (base) {
  for (const filename of ["gaussian.csv", "large.csv"]) {
    const source = fs.readFileSync(path.join(base, "..", "counts", filename), "utf8");
    const [head, ...lines] = source.trim().split("\n");
    const keys = head.split(",");
    for (const line of lines) {
      const cells = line.split(",");
      const rec = Object.fromEntries(keys.map((name, i) => [name, cells[i]]));
      const label = rec.q === "Taylor" ? rec.q : "q = " + rec.q;
      const j = filters.findIndex(r => r[0] === label);
      assert.deepEqual(filters[j], [label, +rec.depth, +rec.calls, rec.used, rec.model_bias, rec.walk_bias]);
      for (const key of ["shots", "queries"])
        assert.equal(nominal[j][key], rec[key] ? BigInt(rec[key]) : null);
    }
  }
}
console.log("350 Gaussian budget entries checked" + (base ? " against source bounds" : ""));
