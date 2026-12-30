"use strict";

// Run directly with Node, optionally giving the tradeoffs directory.
// These arithmetic checks use only Node built-ins and the public renderer.
// No solver, peak oracle or paper verifier is imported.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-near"));
const root = path.resolve(__dirname, staged ? "atlas" : "../research");
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (name) => fs.readFileSync(name, "utf8");
const { view, mount } = require(file("near", "examples.js"));
const defaults = {
  near: [16],
  radius: [1],
  prices: [8],
  readout: [0, 0],
  bits: [0],
  single: [1, 1],
};
const seq = (length) => Array.from({ length }, (_, i) => i);
const settings = {
  near: seq(12).map((i) => [12 + i]),
  radius: seq(22).map((i) => [(i + 3) / 4]),
  prices: seq(9).map((i) => [i]),
  readout: seq(5).flatMap((i) => [
    [i, 0],
    [i, 1],
  ]),
  bits: [[0], [1]],
  single: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ],
};
const names = Object.keys(defaults);
const abs = (a) => (a < 0n ? -a : a);
const max = (a, b) => (a > b ? a : b);
const ceil = (a, b) => (a + b - 1n) / b;
const grouped = (x) => BigInt(x).toLocaleString("en-US");
const load = (papers, key, rel) => JSON.parse(read(path.join(papers[key], rel)));
const S = 10n ** 82n;
const interval = (a, b) => [(a * S) / b, ceil(a * S, b)];
const scale = ([a, b], u, v = 1n) => [(a * u) / v, ceil(b * u, v)];
const times = ([a, b], [c, d]) => [(a * c) / S, ceil(b * d, S)];
const plus = ([a, b], [c, d]) => [a + c, b + d];
const pow = (a, n) => seq(n).reduce((x) => times(x, a), [S, S]);

function decimal([a, b], digits) {
  const unit = 10n ** BigInt(digits);
  const k = (a * unit + S / 2n) / S;
  assert(0n <= a && a <= b && abs(k * S - a * unit) * 2n < S && abs(k * S - b * unit) * 2n < S);
  return grouped(k / unit) + "." + String(k % unit).padStart(digits, "0");
}

// Positive atanh series for log((d+1)/(d-1)). After summing the
// odd powers up to 199, bound the tail by the geometric series.
function logarithm(d) {
  let lo = 0n,
    hi = 0n;
  for (let m = 1n; m <= 199n; m += 2n) {
    const den = m * d ** m;
    lo += (2n * S) / den;
    hi += ceil(2n * S, den);
  }
  return [lo, hi + ceil(2n * S * d * d, (d * d - 1n) * d ** 201n)];
}
const log40 = plus(scale(logarithm(3n), 5n), logarithm(9n));
function budget(value) {
  const [a, b] = times(scale(log40, 20000n), value);
  assert.equal(ceil(a, S), ceil(b, S));
  return ceil(a, S);
}
function integerRoot(value, degree) {
  let lo = 0n,
    hi = 1n;
  while (hi ** degree <= value) hi *= 2n;
  while (hi - lo > 1n) {
    const mid = (lo + hi) / 2n;
    if (mid ** degree <= value) lo = mid;
    else hi = mid;
  }
  return [lo, hi];
}

function nearChecks(papers) {
  const data = papers && load(papers, "near", "cases/examples.json").degree_23;
  // The mixed row of degree j peaks at x = 1 - 2/j. The other
  // row has only -1 roots. Compare all feasible integer degrees.
  const norm = (j) => [j === 1n ? 1n : (j - 1n) ** (j - 1n), j ** j];
  const [p, d] = norm(23n);
  for (let q = 12n; q <= 23n; q++) {
    const [a, b] = norm(q);
    for (let j = max(1n, 23n - q); j < q; j++) {
      const [u, v] = norm(j);
      assert(u * b > a * v);
    }
    const m = a * d,
      n = b * p;
    const count = budget(interval(m ** 4n, n ** 4n));
    const result = view("near", Number(q));
    assert.equal(result.headline, `${grouped(count)} trials suffice`);
    assert(result.detail.includes(grouped(2n * count) + " input copies"));
    assert(result.detail.includes(q === 23n ? "exactly 1" : decimal(interval(m, n), 5)));
    assert.deepEqual(result.table, [
      ["1", String(q - 1n), String(q)],
      ["0", String(23n - q), String(23n - q)],
    ]);
    const glyphs = Array.from(result.svg.matchAll(/<circle [^>]*cy="(39|60)"/g), (m) => m[1]);
    assert.equal(glyphs.filter((y) => y === "39").length, Number(q - 1n));
    assert.equal(glyphs.filter((y) => y === "60").length, Number(23n - q));
    const bars = Array.from(
      result.svg.matchAll(/<rect x="([^"]+)" [^>]*width="14" height="([^"]+)" class="cold"/g),
    );
    assert.equal(bars.length, 1);
    assert.equal(Number(bars[0][1]), 56 + 24.5 * Number(q - 12n));
    assert(Math.abs(Number(bars[0][2]) - (Number(count) * 66) / 1200000) <= 0.005001);
    if (data) {
      const ref = data[String(q)];
      const [u, v = 1n] = ref.K.split("/").map(BigInt);
      assert.equal(u * n, m * v);
      assert.equal(BigInt(ref.trials), count);
      assert.equal(BigInt(ref.copies), 2n * count);
      assert.equal(BigInt(ref.K_times_100000), (m * 100000n + n / 2n) / n);
    }
  }
}

const keyRows = (rows) =>
  rows
    .map((row) => row.join(","))
    .sort()
    .join("/");
const total = (rows) =>
  rows.reduce(
    (s, r) => r.map((x, i) => x + s[i]),
    rows[0].map(() => 0),
  );

// One copy of -1 forces the peak at +1 for every row containing it.
// The left maximum for the extremal row (x+1)(x-a)^7, divided by
// its right maximum, is (1+a)(7/8)^7 < 2(7/8)^7 < 1. Dropping a
// factor x-a cannot increase this bound where |x-a|/(1-a) > 1.
// On the complementary set the bound 1 is immediate. Extra copies
// of x or x+1 peak at +1 as well. Uncovered rows peak at -1.
function radiusChecks(papers) {
  assert(2n * 7n ** 7n < 8n ** 7n);
  const candidates = [];
  for (let z = 0; z <= 8; z++)
    for (let e = 0; e <= 3 && z + e <= 8; e++) candidates.push([z, 8 - z - e, e]);
  const minimum = Array(25).fill(Infinity);
  function enumerate(rows, remain, start) {
    if (rows.length === 4) {
      assert.deepEqual(remain, [0, 0, 0]);
      const required = Math.max(
        ...rows.flatMap((row) => row.map((x, i) => Math.abs(4 * x - [8, 21, 3][i]))),
      );
      const power = rows.reduce((s, [, a, e]) => s + (e ? 0 : a), 0);
      for (let d = required; d <= 24; d++) minimum[d] = Math.min(minimum[d], power);
      return;
    }
    for (let i = start; i < candidates.length; i++) {
      const row = candidates[i];
      const left = remain.map((x, j) => x - row[j]);
      if (left.every((v) => v >= 0)) enumerate([...rows, row], left, i);
    }
  }
  enumerate([], [8, 21, 3], 0);
  assert.deepEqual(minimum.slice(0, 3), [Infinity, Infinity, Infinity]);
  const proofs = { 3: "even", 4: "exchange", 24: "free" };
  for (let d = 3; d <= 24; d++) {
    const result = view("radius", d / 4);
    const rows = result.table.map((row) => row.map(Number));
    assert.deepEqual(total(rows), [8, 21, 3]);
    rows.forEach((row) => {
      assert.equal(
        row.reduce((a, b) => a + b),
        8,
      );
      row.forEach((m, i) => assert(m >= 0 && Math.abs(4 * m - [8, 21, 3][i]) <= d));
    });
    const u = rows.reduce((s, [, a, e]) => s + (e ? 0 : a), 0);
    assert.equal(u, minimum[d]);
    const K = integerRoot(16n ** BigInt(u) * S ** 7n, 7n);
    assert.equal(result.headline, u ? "Minimum K ≈ " + decimal(K, 4) : "Minimum K = 1");
    assert.equal(result.number, String(d / 4));
    if (u) assert(result.detail.includes(`16 to the power ${u}/7`));
    const [, width] = result.svg.match(/<rect x="48" y="164" width="([\d.]+)"/);
    assert(Math.abs(Number(width) - (282 * Number(K[0])) / Number(S) / 12) < 0.005001);
    if (papers && proofs[d]) {
      const data = load(papers, "radius", `cases/${proofs[d]}.json`);
      const [a, b] = data.input.D;
      assert.equal(4 * a, d * b);
      assert.equal(
        keyRows(rows),
        keyRows(data.rows.flatMap((v) => Array(v.times).fill(v.counts))),
      );
    }
  }
  if (papers) assert.deepEqual(load(papers, "radius", "cases/infeasible.json").rows, []);
}

// Enumerate four nonnegative endpoint counts summing to two, twice.
// This produces all 100 labeled choices without assuming the menu.
function priceChecks(papers) {
  const flags = [];
  for (let i = 0; i < 4; i++)
    for (let j = i; j < 4; j++)
      flags.push(seq(4).map((t) => Number(t === i) + Number(t === j)));
  const all = new Set();
  for (const a of flags)
    for (const b of flags) all.add(keyRows(seq(4).map((i) => [16 - a[i] - b[i], a[i], b[i]])));
  assert.equal(all.size, 9);
  // Reflection reduces the mixed rows to three cases. With a=b,
  // y=x² gives a maximum of y^i(1-y)^j. For 2 vs 1 the nonnegative half
  // dominates by reflection. Its derivative has the sign of 13+x-16x².
  function norm([z, a, b]) {
    if (!a || !b) return interval(2n ** BigInt(a + b), 1n);
    if (a === b) {
      const i = BigInt(z / 2),
        j = BigInt(a);
      return interval(i ** i * j ** j, (i + j) ** (i + j));
    }
    assert.equal(z, 13);
    const [L, H] = integerRoot(833n * S * S, 2n);
    const x = [(S + L) / 32n, ceil(S + H, 32n)];
    return times(pow(x, 13), times([S - x[1], S - x[0]], pow([S + x[0], S + x[1]], 2)));
  }
  const p = 15n ** 15n,
    d = 16n ** 16n;
  const costs = [];
  for (let i = 0; i < 9; i++) {
    const result = view("prices", i);
    const rows = result.table.map((row) => row.map(Number));
    assert(all.delete(keyRows(rows)));
    const K = scale(rows.map(norm).reduce(times), d * d, p * p);
    costs.push(K);
    assert.equal(result.headline, "K ≈ " + decimal(K, 5) + (i === 8 ? " · minimum" : ""));
    const [, pos] = result.svg.match(
      /<rect x="([\d.]+)" [^>]*width="12" height="12" class="outline"/,
    );
    assert(
      Math.abs(Number(pos) + 6 - (18 + 62 * Math.log10(Number(K[0]) / Number(S)))) < 0.005001,
    );
    assert.equal((result.svg.match(/<circle [^>]*r="4.2"/g) || []).length, 61);
    if (i === 8 && papers) {
      const input = load(papers, "prices", "cases/window-input.json");
      const saved = load(papers, "prices", "cases/window.json");
      assert.deepEqual(input, {
        k: 4,
        q: 16,
        sites: [
          [0, 60],
          [-1, 2],
          [1, 2],
        ],
      });
      assert.deepEqual(saved.input, input);
      const known = seq(3).map((i) => saved.chosen.slice(3 * i, 3 * i + 3));
      const used = total(known);
      known.push([60, 2, 2].map((m, j) => m - used[j]));
      assert.equal(keyRows(known), keyRows(rows));
    }
  }
  assert.equal(all.size, 0);
  for (let i = 0; i < 8; i++) assert(costs[i][0] > costs[8][1]);
  assert.equal(new Set(costs.map((x) => decimal(x, 5))).size, 5);
}

// Reconstruct the two-test law by direct marginal probabilities at
// eigenvalues x and 1-x, independently of the plotted polynomial in u.
function bitChecks(papers) {
  const point = (n) => [n, n];
  const one = point(S);
  const sum = (list) => list.reduce(plus);
  const square = (t) => pow(t, 2);
  function probabilities(x) {
    const complement = (v) => [S - v[1], S - v[0]];
    const y = complement(x);
    const marginal = (f) => sum([x, y].map((t) => times(t, square(f(t)))));
    // Separate norms are 2 and 2 on [-1,1]. Paired norms are 1 and 1.
    const sep = scale(
      times(
        marginal((t) => times(t, complement(t))),
        marginal((t) => times(t, plus(one, t))),
      ),
      1n,
      16n,
    );
    const paired = times(
      marginal(square),
      marginal((t) => complement(square(t))),
    );
    const target = scale(
      sum([x, y].map((t) => times(pow(t, 6), square(complement(square(t)))))),
      16n,
    );
    return { sep, paired, target };
  }
  const first = probabilities(point(S / 2n));
  assert.deepEqual(first.sep, interval(9n, 4096n));
  assert.deepEqual(first.paired, interval(9n, 256n));
  assert.deepEqual(first.target, interval(9n, 32n));
  let lo = (84576249n * S) / 100000000n,
    hi = (84576250n * S) / 100000000n;
  const target = first.sep[0];
  assert(probabilities(point(lo)).sep[0] > target);
  assert(probabilities(point(hi)).sep[1] < target);
  for (let k = 0; k < 55; k++) {
    const mid = (lo + hi) / 2n;
    const v = probabilities(point(mid)).sep;
    if (v[0] > target) lo = mid;
    else {
      assert(v[1] < target);
      hi = mid;
    }
  }
  const other = probabilities([lo, hi]);
  assert(other.sep[0] < target && other.sep[1] > target);
  assert(other.target[0] - first.target[1] > (19n * S) / 100n);
  assert(other.paired[0] > first.paired[1]);
  assert.equal(decimal(other.target, 5), "0.47482");
  assert.equal(decimal(scale(other.paired, 100n), 5), "9.32914");
  assert.equal(decimal([lo, hi], 5), "0.84576");
  for (let p = 0; p < 2; p++) {
    const result = view("bits", p);
    assert.deepEqual(result.table, [
      ["0.5", p ? "3.515625%" : "9/4096", "0.28125"],
      ["≈ 0.84576", p ? "≈ 9.32914%" : "9/4096", "≈ 0.47482"],
    ]);
    const [, values] = result.svg.match(/<polyline class="trace" points="([^"]+)"/);
    const curve = values.split(" ").map((coord) => coord.split(",").map(Number));
    assert.equal(curve.length, 162);
    const exact = [
      ...seq(161).map((i) => S / 2n + (BigInt(i) * S) / 320n),
      (lo + hi) / 2n,
    ].sort((a, b) => Number(a - b));
    // The second marked solution is plotted using a point in its certified bracket.
    curve.forEach(([x, y], i) => {
      const v = probabilities(point(exact[i]))[p ? "paired" : "sep"];
      assert(Math.abs(x - (60 + 552 * (Number(exact[i]) / Number(S) - 0.5))) < 0.00501);
      assert(
        Math.abs(y - (163 - (124 * Number(v[0])) / Number(S) / (p ? 0.1 : 0.003))) < 0.0051,
      );
    });
  }
  if (papers) {
    const text = read(path.join(papers.bits, "opening.tex"));
    for (const token of ["9/4096", "0.84576249", "0.84576250", "0.47482", "0.09329"])
      assert(text.includes(token));
  }
}

// Build the binary-spectrum raw moment without expanding in powers of
// the larger eigenvalue. Write t=2x-1, so t is in [0,1]. A homogeneous
// coefficient c[j] multiplies t^j(1-t)^(d-j), with no binomial factor.
// Each eigenvalue or distance below has denominator two.
function multiply(a, b) {
  const c = Array(a.length + b.length - 1).fill(0n);
  a.forEach((ai, i) =>
    b.forEach((bj, j) => {
      c[i + j] += ai * bj;
    }),
  );
  return c;
}
function marginal([zeros, left, right]) {
  const xy = [
    [1n, 2n],
    [1n, 0n],
  ];
  const pieces = xy.map((v, i) => {
    let c = [1n];
    // Eigenvalue times squared magnitude of its row polynomial.
    for (let j = 0; j < 2 * zeros + 1; j++) c = multiply(c, v);
    for (let j = 0; j < 2 * left; j++)
      c = multiply(
        c,
        v.map((u) => u + 2n),
      );
    for (let j = 0; j < 2 * right; j++) c = multiply(c, xy[1 - i]);
    return c;
  });
  return pieces[0].map((v, i) => v + pieces[1][i]);
}

function momentPeak(c) {
  const degree = c.length - 1;
  const deriv = seq(degree).map((j) => BigInt(j + 1) * c[j + 1] - BigInt(degree - j) * c[j]);
  // In z=t/(1-t), a positive factor times the derivative has these
  // coefficients. Exactly one sign change, from + to -, isolates a
  // unique positive zero. Bisection then encloses the global maximum.
  const signs = deriv
    .filter((a) => a !== 0n)
    .map((a) => (a > 0n ? "+" : "-"))
    .join("");
  assert.match(signs, /^\++-+$/);
  const grid = 1n << 212n;
  const sum = (coeff, u, v) => {
    let result = 0n,
      scale = 1n;
    for (let j = coeff.length - 1; j >= 0; j--) {
      result = result * u + scale * coeff[j];
      scale *= v;
    }
    return result;
  };
  let l = 0n,
    r = grid;
  while (r - l > 1n) {
    const mid = (l + r) / 2n;
    if (sum(deriv, mid, grid - mid) > 0n) l = mid;
    else r = mid;
  }
  const denom = (2n * grid) ** BigInt(degree);
  assert(c.every((x) => x >= 0n));
  // Evaluate at the left endpoint for the lower bound. For the upper
  // bound maximize both nonnegative factors in every monomial.
  return [(sum(c, l, grid - l) * S) / denom, ceil(sum(c, r, grid - l) * S, denom)];
}

// At cap 16, every squared row magnitude here is nondecreasing on
// [0, 1/2]. If one eigenvalue exceeds 1/2, merging all others only
// increases each marginal. Otherwise the equal pair upper-bounds both.
// Thus optimizing over binary spectra is sufficient for these four rows.
function singleChecks(papers) {
  // Turn decimal integer tokens into strings before JSON parsing,
  // including the very large exact counts and dyadic endpoints.
  const record =
    papers &&
    JSON.parse(
      read(path.join(papers.single, "cases/k04-q016.json")).replace(
        /([:,\[]\s*)(-?\d+)(?=\s*[,}\]])/g,
        '$1"$2"',
      ),
    );
  const p = 15n ** 15n,
    d = 16n ** 16n;
  const ceilings = [
    [47952481125737384419328n, 52383689825805n],
    [24663927n, 1188015n],
  ];
  for (let paired = 0; paired < 2; paired++) {
    const factors = paired
      ? [
          [16, 0, 0],
          [14, 1, 1],
        ]
      : [
          [15, 1, 0],
          [15, 0, 1],
        ];
    const f = paired ? 7n ** 14n : 16n,
      g = paired ? 64n * 8n ** 14n : 1n;
    const anum = f * f * d ** 4n,
      aden = g * g * p ** 4n;
    const A = interval(anum, aden);
    const peak = momentPeak(multiply(...factors.map(marginal)));
    const V = scale(pow(peak, 2), anum * d ** 4n, aden * p ** 4n);
    const counts = [budget(interval(anum ** 2n, aden ** 2n)), budget(V)];
    assert.deepEqual(counts, ceilings[paired]);
    if (record) {
      const plan = record.plans[paired ? "paired" : "separate"];
      assert.equal(plan.peak.model, "binary");
      assert.equal(BigInt(plan.A[0]) * aden, BigInt(plan.A[1]) * anum);
      const unit = 1n << BigInt(record.moment_bits);
      assert(unit * V[0] >= S * BigInt(plan.V[0]));
      assert(unit * V[1] <= S * BigInt(plan.V[1]));
      assert.deepEqual([BigInt(plan.range_rounds), BigInt(plan.raw_rounds)], counts);
      assert.equal(keyRows(plan.rows.map((row) => row.powers)), keyRows(factors));
      assert(plan.rows.every((row) => row.copies === "2"));
    }
    for (let mode = 0; mode < 2; mode++) {
      const result = view("single", paired, mode);
      const N = counts[mode];
      assert.equal(result.headline, grouped(N) + " trials suffice");
      assert.deepEqual(result.table, [
        [paired ? "Paired" : "Separate"],
        [mode ? "Moment" : "Range"],
        [decimal(A, 3)],
        [decimal(V, 3)],
        [grouped(N)],
        [grouped(4n * N)],
      ]);
      const [, x, y] = result.svg.match(
        /<rect x="([\d.]+)" y="([\d.]+)" width="10" height="10" class="cold"/,
      );
      assert(Math.abs(Number(x) + 5 - (136 + 8.12 * Math.log10(Number(N)))) < 0.005001);
      assert.equal(Number(y) + 5, 42 + 34 * (2 * paired + mode));
    }
  }
  return [ceilings[0][1], ceilings[1][1]];
}

// The readout comparison has the same target as the signed score.
// Use one integer denominator per *pair* of full outcome distributions.
// All endpoint counts refer to ordered labels +1, -1. The +1 root
// provides (1-x), and the -1 root provides (1+x).
const scaleP = 15n ** 15n,
  scaleD = 16n ** 16n;
const min = (a, b) => (a < b ? a : b);
const million = 1000000n;
const C = 10n * million;
const numerator = (x) => x ** 124n * (C * C - x * x) ** 4n;
const binaryTarget = (x) => numerator(x) + numerator(C - x);

// Generate partitions by unordered arrangements of the four labeled
// endpoint copies. The first two go to nondecreasing slot indices,
// and the second two use another nondecreasing pair.
function endpointPlans() {
  const unique = new Map();
  for (let a = 0; a < 4; a++)
    for (let b = a; b < 4; b++) {
      for (let c = 0; c < 4; c++)
        for (let d = c; d < 4; d++) {
          const rows = seq(4).map((i) => [
            Number(a === i) + Number(b === i),
            Number(c === i) + Number(d === i),
          ]);
          unique.set(keyRows(rows), rows);
        }
    }
  assert.equal(unique.size, 9);
  return [...unique.values()];
}

// Replace squared row norms by the lower bounds in the paper.
// The true law is obtained by thinning the successes at a rate that
// depends on the table, not the state. This can only decrease KL.
function law(table, x, observation) {
  const y = C - x;
  const signed = x ** 4n + y ** 4n;
  if (observation === "sign") return [[C ** 4n + signed, C ** 4n - signed], 2n * C ** 4n];
  let u = 1n,
    v = 1n,
    success = 1n;
  for (const [a, b] of table) {
    const m = BigInt(Math.min(a, b)),
      r = BigInt(Math.abs(a - b));
    u *= (7n ** 14n) ** m * m ** (2n * m) * 4n ** r;
    v *= (64n * 8n ** 14n) ** m;
    const weight = (t) =>
      t ** BigInt(33 - 2 * (a + b)) * (C - t) ** BigInt(2 * a) * (C + t) ** BigInt(2 * b);
    success *= weight(x) + weight(y);
  }
  const dif = binaryTarget(x);
  const pos = (success + dif) * v,
    neg = (success - dif) * v;
  const den = 2n * C ** 132n * u;
  const totalSign = (C ** 4n + signed) * C ** 128n * u;
  const weights =
    observation === "erased"
      ? [pos, neg, den - pos - neg]
      : [pos, neg, totalSign - pos, den - totalSign - neg];
  assert(weights.every((t) => t > 0n) && weights.reduce((a, b) => a + b) === den);
  return [weights, den];
}

// log(19) = 4 log(2) + 2 atanh(3/35). In the latter series the
// ratio of successive terms is less than 1/100.
function log19() {
  let bounds = scale(logarithm(3n), 4n);
  for (let t = 1n; t <= 81n; t += 2n) {
    bounds = plus(bounds, interval(2n * 3n ** t, t * 35n ** t));
  }
  return [bounds[0], bounds[1] + ceil(4n * S * 3n ** 83n, 83n * 35n ** 83n)];
}

function lowerCount(mode, separate, x, y) {
  assert(
    50n * abs(binaryTarget(x) - binaryTarget(y)) * scaleD ** 4n > C ** 132n * scaleP ** 4n,
  );
  const tables = endpointPlans().filter((t) => !separate || t.every(([a, b]) => a + b === 1));
  assert.equal(tables.length, separate ? 1 : 9);
  let low = 0n,
    high = 0n;
  for (const table of tables) {
    const [a, den] = law(table, x, mode),
      [b, other] = law(table, y, mode);
    assert.equal(den, other);
    // The quadratic majorant sums (p_i-q_i)^2 / (2 min(p_i,q_i)).
    const info = a
      .map((v, i) => interval((v - b[i]) ** 2n, 2n * den * min(v, b[i])))
      .reduce(plus);
    low = max(low, info[0]);
    high = max(high, info[1]);
  }
  const [l, h] = log19();
  assert.equal((9n * l) / (10n * high), (9n * h) / (10n * low));
  return (9n * l) / (10n * high);
}

// Check the sign estimator on the whole spectrum domain, not only
// at the three test pairs. All powers are evaluated by integers.
function signCount() {
  const p4 = scaleP ** 4n,
    d4 = scaleD ** 4n;
  // Small leading atom. T <= 2f(1/2), g <= f(3/4).
  const numerator = (x, D) => x ** 124n * (D * D - x * x) ** 4n * d4;
  assert(20000n * numerator(1n, 2n) < 2n ** 132n * p4);
  assert(10000n * numerator(3n, 4n) < 4n ** 132n * p4);

  // A 512-cell cover of [1/2,1]. Bound the tail plus the
  // Lipschitz error over the entire enlarged cell. Round upward
  // in dyadic units both at the shift and at its right endpoint.
  const D = 1n << 40n;
  const step = D / 1024n;
  for (let l = D / 2n; l < D; l += step) {
    const y = D - l,
      shift = ceil(y ** 4n, 4n * l ** 3n);
    const u = min(D, l + step + shift);
    const end = (t) => abs(31n * D * D - 33n * t * t);
    const slope = 4n * u ** 123n * (D * D - l * l) ** 3n * max(end(l), end(u)) * d4;
    assert(10000n * (numerator(y, D) + shift * slope) < D ** 132n * p4);
  }

  // Independently bound the squared derivative in sqrt(1-P)
  // by splitting intervals, without solving a stationary equation.
  const G = 1n << 24n,
    stack = [[0n, G]];
  const rhs = 50n * scaleP ** 8n * G ** 130n;
  while (stack.length) {
    const [a, b] = stack.pop();
    const end = (t) => (31n * G - 33n * t) ** 2n;
    const upper = 4n * (G + b) * b ** 120n * (G - a) ** 7n * max(end(a), end(b)) * scaleD ** 8n;
    if (upper <= rhs) continue;
    assert(b - a > 1n);
    const m = (a + b) / 2n;
    stack.push([a, m], [m, b]);
  }

  // The binomial-entropy argument in the text uses 10^-4 bias and
  // leaves 10^-11 for displaying a histogram. Record its constants.
  assert(31n ** 2n < 1000n && 32n ** 2n > 1000n);
  assert(500n * (2000n + 3n * 31n) ** 2n < (2000n * 31n) ** 2n);
  assert(249n ** 2n * 33n > 31n * 250n ** 2n);
  assert(10000n * numerator(249n, 250n) < 99n * 250n ** 132n * p4);
  assert((2000n - 3n * 32n) * 100n > 95n * 2000n);
  assert(195n ** 2n > 2n * 190n * 100n);
  const R = 10n ** 11n;
  const a = 19n * (R / 100n - R / 10000n - 1n) ** 2n,
    b = 1000n * R ** 2n;
  assert(9n * b > a * 2000n ** 2n);
  const [lo, hi] = log40.map((x) => ceil(x * b, a * S));
  assert.equal(lo, hi);
  assert.equal(lo, 1980937n);
  // Hypothetical histogram. Enclose sqrt(P) by consecutive integers.
  const m = lo - 2n * 118000n;
  const [r, s] = integerRoot((m * S * S) / lo, 2n);
  const value = (t) => m ** 31n * (S - t) ** 4n * d4;
  const denom = lo ** 31n * p4 * S ** 4n;
  assert.equal((value(s) * 10n ** 12n) / denom, 880334971372n);
  assert.equal(ceil(value(r) * 10n ** 12n, denom), 880334971373n);
  return lo;
}

function readoutChecks(papers, signed) {
  const sign = signCount();
  const estimates = [
    [lowerCount("erased", true, 9707000n, 9726742n), signed[0]],
    [lowerCount("erased", false, 9707000n, 9726742n), signed[1]],
    [lowerCount("full", true, 9824000n, 9827890n), sign],
    [lowerCount("full", false, 9560000n, 9567553n), signed[1]],
    [lowerCount("sign", false, 9824000n, 9827890n), sign],
  ];
  assert(estimates[0][0] > 4600000n * sign);
  assert(estimates[0][0] > 7600000n * signed[1]);
  assert(estimates.every(([a, b]) => 0n < a && a <= b));
  for (const [i, copies] of settings.readout) {
    const factor = copies ? 4n : 1n;
    const [low, high] = estimates[i].map((x) => x * factor);
    const v = view("readout", i, copies);
    assert.deepEqual(
      v.table,
      estimates.map(([a, b]) => [`${grouped(a * factor)} to ${grouped(b * factor)}`]),
    );
    assert.equal(v.headline, `${grouped(high)} ${copies ? "input copies" : "trials"} suffice`);
    assert(v.detail.includes(grouped(low)));
    const dots = Array.from(
      v.svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="(?:3.8|4.8)" class="cold"/g),
    );
    const squares = Array.from(v.svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="8.6"/g));
    assert.equal(dots.length, 5);
    assert.equal(squares.length, 5);
    estimates.forEach(([a, b], j) => {
      const x = (n) => 148 + 18.5 * (Math.log10(Number(n * factor)) - 4);
      assert(Math.abs(Number(dots[j][1]) - x(a)) < 0.005001);
      assert(Math.abs(Number(squares[j][1]) + 4.3 - x(b)) < 0.005001);
      assert.equal(Number(dots[j][2]), 60 + 28 * j);
      assert.equal(Number(squares[j][2]) + 4.3, 60 + 28 * j);
    });
  }
  if (papers) {
    const text = read(path.join(papers.readout, "intro.tex")).replaceAll("\\,", "");
    const guide = read(path.join(papers.readout, "README.md"));
    estimates.forEach(([l, h]) => {
      assert(text.includes(`$${l}$ & $${h}$`));
      assert(guide.includes(`| ${grouped(l)} | ${grouped(h)} |`));
    });
    assert(guide.includes("0.880334971372"));
  }
}

function exerciseControls(name, html) {
  const controls = {};
  for (const [, key, options] of html.matchAll(/<select name="(\w+)">(.+?)<\/select>/g)) {
    controls[key] = {
      value: options.match(/value="(\d+)" selected/)[1],
      values: Array.from(options.matchAll(/value="(\d+)"/g), (m) => Number(m[1])),
    };
  }
  for (const [, key, low, high, step, initial] of html.matchAll(
    /<input type="range" name="(\w+)" min="([^"]+)" max="([^"]+)" step="([^"]+)" value="([^"]+)"/g,
  )) {
    const values = seq(Math.round((Number(high) - Number(low)) / Number(step)) + 1).map((i) =>
      Number((Number(low) + i * Number(step)).toFixed(8)),
    );
    controls[key] = { value: initial, values };
  }
  assert.deepEqual(
    Object.values(controls).map((v) => Number(v.value)),
    defaults[name],
  );
  const combinations = controls.first.values.flatMap((x) =>
    controls.second ? controls.second.values.map((y) => [x, y]) : [[x]],
  );
  assert.deepEqual(combinations, settings[name]);
  const cells = Array.from(
    html.matchAll(/<td data-cell="(\d+-\d+)">([^<]+)<\/td>/g),
    ([, cell, textContent]) => ({ dataset: { cell }, textContent }),
  );
  const state = view(name, ...defaults[name]);
  assert.deepEqual(
    cells.map((e) => e.textContent),
    state.table.flat(),
  );
  const form = new EventTarget();
  form.hidden = true;
  form.elements = { namedItem: (key) => controls[key] };
  const nodes = {
    form,
    svg: {
      setAttribute(k, v) {
        this[k] = v;
      },
    },
    "[data-note]": {},
    "[data-readout]": {},
    "[data-number]": html.includes("data-number") ? {} : null,
  };
  mount({
    dataset: { experiment: name },
    querySelector: (k) => nodes[k],
    querySelectorAll: (k) => (k === "[data-cell]" ? cells : []),
  });
  assert.equal(form.hidden, false);
  assert.equal(form.dispatchEvent(new Event("submit", { cancelable: true })), false);
  for (const event of ["input", "change"]) {
    for (const args of combinations) {
      controls.first.value = String(args[0]);
      if (controls.second) controls.second.value = String(args[1]);
      form.dispatchEvent(new Event(event));
      const v = view(name, ...args);
      assert.equal(nodes.svg.innerHTML, v.svg);
      assert.equal(nodes.svg["aria-label"], v.title);
      assert(!/NaN|undefined|Infinity/.test(v.svg));
      assert.equal(nodes["[data-readout]"].textContent, v.headline);
      assert.equal(nodes["[data-note]"].textContent, v.detail);
      if (nodes["[data-number]"]) assert.equal(nodes["[data-number]"].textContent, v.number);
      assert.deepEqual(
        cells.map((e) => e.textContent),
        v.table.flat(),
      );
    }
  }
}

function staticChecks(papers) {
  const commits = new Set();
  for (const name of names) {
    const html = read(file(name, "index.html"));
    const v = view(name, ...defaults[name]);
    const pdf = name + ".pdf";
    const localPDF = fs.readFileSync(file(name, pdf));
    const route = `/research/pqsp-${name}/`;
    const host = "https://nazeeh111.github.io";
    const title = html.match(/<h1>(.+)<\/h1>/)[1];
    assert(html.includes(`<meta name="citation_title" content="${title}">`));
    assert(html.includes(`<title>${title}</title>`));
    assert(html.includes(`<meta name="citation_pdf_url" content="${host + route + pdf}">`));
    assert(html.includes('<meta name="citation_publication_date" content="2026/12/29">'));
    assert(html.includes(`<link rel="canonical" href="${host + route}">`));
    assert(html.includes(`<a href="${route + pdf}">Read the preprint (PDF)</a>`));
    assert(html.includes('src="../pqsp-near/examples.js"'));
    assert(html.includes('href="../pqsp-near/measure.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-measure-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    const graphic = html.match(/<svg .*?aria-label="([^"]+)">\s*(.*?)\s*<\/svg>/s);
    assert.equal(graphic[1], v.title);
    assert.equal(graphic[2], v.svg);
    assert(html.includes(`<strong data-readout>${v.headline}</strong>`));
    assert(html.includes(`<p data-note>${v.detail}</p>`));
    if (v.number) assert(html.includes(`data-number="first">${v.number}</span>`));
    if (papers) {
      const assets = papers.assets?.[name] || papers[name];
      assert(localPDF.equals(fs.readFileSync(path.join(assets, pdf))));
      assert(read(path.join(papers[name], `${name}.tex`)).includes(`pdftitle={${title}}`));
    }
    const links = Array.from(
      html.matchAll(
        /href="https:\/\/github\.com\/nazeeh111\/open-physics\/(tree|blob)\/([0-9a-f]{40})\/problems\/parallel-qsp\/tradeoffs\/([^"]+)"/g,
      ),
    );
    assert.equal(links.length, (html.match(/github\.com/g) || []).length);
    assert(links.some(([, kind, , rel]) => kind === "tree" && rel === name));
    assert(
      links.some(
        ([, kind, , rel]) => kind === "blob" && rel === `${name}/arxiv/${name}.tar.gz`,
      ),
    );
    for (const [, kind, commit, rel] of links) {
      commits.add(commit);
      const [key, ...parts] = rel.split("/");
      assert(key === name || (name === "prices" && key === "factor"));
      assert(!parts.includes(".."));
      if (papers) {
        const base = parts[0] === "arxiv" ? papers.assets?.[key] || papers[key] : papers[key];
        const info = fs.statSync(path.join(base, ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_MEASURES_REV) assert(commits.has(process.env.PQSP_MEASURES_REV));
}

function calculation(source) {
  const papers =
    typeof source === "string"
      ? Object.fromEntries([...names, "factor"].map((key) => [key, path.join(source, key)]))
      : source;
  nearChecks(papers);
  radiusChecks(papers);
  priceChecks(papers);
  bitChecks(papers);
  readoutChecks(papers, singleChecks(papers));
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-measure-example]");
    const first = panel.locator("[name=first]");
    const second = panel.locator("[name=second]");
    assert(await panel.locator("form").isVisible());
    async function compare(...args) {
      const state = view(name, ...args);
      assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
      assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
      assert.equal(await panel.locator("svg").getAttribute("aria-label"), state.title);
      assert.deepEqual(
        await panel.locator("[data-cell]").allTextContents(),
        state.table.flat(),
      );
      if (state.number)
        assert.equal(await panel.locator("[data-number]").innerText(), state.number);
      const clipped = await panel.locator("svg").evaluate((svg) => {
        const frame = svg.viewBox.baseVal;
        return Array.from(svg.querySelectorAll("text"))
          .filter((text) => {
            const b = text.getBBox();
            return (
              b.x < -0.2 ||
              b.y < -0.2 ||
              b.x + b.width > frame.width + 0.2 ||
              b.y + b.height > frame.height + 0.2
            );
          })
          .map((text) => text.textContent);
      });
      assert.deepEqual(clipped, []);
      await noOverflow();
    }
    await compare(...defaults[name]);
    if (["near", "radius"].includes(name)) {
      const [minValue, maxValue, next, example] = {
        near: [12, 23, 13, 20],
        radius: [0.75, 6, 1, 4],
      }[name];
      await first.press("Home");
      await compare(minValue);
      await first.press("ArrowRight");
      await compare(next);
      await first.press("End");
      await compare(maxValue);
      await first.fill(String(example));
      await compare(example);
    } else {
      for (const [a, b] of settings[name]) {
        await first.selectOption(String(a));
        if (b !== undefined) await second.selectOption(String(b));
        await compare(a, b);
      }
    }
    const summary = panel.locator("summary");
    await summary.press("Enter");
    assert(await panel.locator("table").isVisible());
    await noOverflow();
    await summary.press("Enter");
    assert(await panel.locator("table").isHidden());
    if (process.env.PAPER_SCREENS) {
      await panel.screenshot({
        path: path.join(process.env.PAPER_SCREENS, `pqsp-${name}-${width}.png`),
      });
    }
  }
  console.log(width, "px, six parallel QSP measurement examples and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-measure-example]");
    const state = view(name, ...defaults[name]);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
    await panel.locator("summary").click();
    assert(await panel.locator("table").isVisible());
    assert.deepEqual(await panel.locator("[data-cell]").allTextContents(), state.table.flat());
  }
};
module.exports = browser;

if (require.main === module) {
  const source = process.argv[2] === "--map" ? JSON.parse(process.argv[3]) : process.argv[2];
  calculation(source);
  console.log(
    "Checked 12 degree caps, 22 radii, all 100 labeled endpoint allocations, five readout brackets, the two-state collision, four trial ceilings and all 59 control settings.",
  );
}
