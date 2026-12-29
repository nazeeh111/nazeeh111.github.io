"use strict";

// Run with Node, optionally passing the directory parallel-qsp/tradeoffs.
// Works in tools/ on the site and alongside atlas/ during staging.
// The arithmetic is independent of the producer and its paper verifiers.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-triangles"));
const root = path.resolve(__dirname, staged ? "atlas" : "../research");
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (name) => fs.readFileSync(name, "utf8");
const { view, mount } = require(file("triangles", "examples.js"));
const defaults = { triangles: [0], hidden: [0, 0], caps: [15], sites: [0], markers: [1] };
const names = Object.keys(defaults);
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const settings = {
  triangles: [[0], [1], [2]],
  hidden: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ],
  caps: seq(41).map((i) => [i + 2]),
  sites: [[0], [1], [2]],
  markers: seq(41).map((i) => [(i - 20) / 20]),
};

// All interval endpoints are integers. Outward divisions below have
// nonnegative arguments. The default common denominator is S.
const S = 10n ** 28n;
const min = (a, b) => (a < b ? a : b);
const max = (a, b) => (a > b ? a : b);
const abs = (a) => (a < 0n ? -a : a);
const ceil = (a, b) => (a + b - 1n) / b;
const multiply = (a, b) => [a[0] * b[0], a[1] * b[1]];
const product = (bounds) => bounds.reduce(multiply, [1n, 1n]);
const scaled = (a, b) => [(a[0] * b[0]) / S, ceil(a[1] * b[1], S)];
const power = (a, k) => seq(k).reduce((u) => scaled(u, a), [S, S]);
const minus = (a) => [-a[1], -a[0]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const point = (x) => [x, x];

function rootFloor(x, degree) {
  let lo = 0n,
    hi = 1n;
  const d = BigInt(degree);
  while (hi ** d <= x) hi *= 2n;
  while (hi - lo > 1n) {
    const mid = (lo + hi) / 2n;
    if (mid ** d <= x) lo = mid;
    else hi = mid;
  }
  return lo;
}

function rootBound([a, b], degree = 2) {
  const factor = S ** BigInt(degree - 1);
  return [rootFloor(a * factor, degree), rootFloor(b * factor, degree) + 1n];
}

function ratio(a, b) {
  assert(a[0] >= 0n && b[0] > 0n);
  return [(a[0] * S) / b[1], ceil(a[1] * S, b[0])];
}

function distance(a, b) {
  const [l, u] = add(a, minus(b));
  assert(l > 0n || u < 0n);
  return [min(abs(l), abs(u)), max(abs(l), abs(u))];
}

// Prove that every value in an interval rounds to the same decimal.
function rounded([l, u], digits) {
  const unit = 10n ** BigInt(digits);
  const x = (abs(l) * unit + S / 2n) / S;
  const signed = l < 0n ? -x : x;
  assert(l <= u && 2n * abs(l * unit - signed * S) < S);
  assert(2n * abs(u * unit - signed * S) < S);
  return (signed < 0n ? "−" : "") + x / unit + "." + String(x % unit).padStart(digits, "0");
}

// At arguments up to four, after term 50 each next term of the
// exponential series is at most a tenth of its predecessor.
function expBound(n, d) {
  assert(d > 0n && n >= 0n && n <= 4n * d);
  let a = S,
    b = S,
    l = S,
    u = S;
  for (let i = 1n; i <= 50n; i++) {
    a = (a * n) / (d * i);
    b = ceil(b * n, d * i);
    l += a;
    u += b;
  }
  return [l, u + b];
}

// Bounds for log(sqrt(A/B)), with A and B at the same scale.
function logCheck(A, B, [lo, hi]) {
  assert(A[0] * S > B[1] * expBound(2n * BigInt(lo), 1000000n)[1]);
  assert(A[1] * S < B[0] * expBound(2n * BigInt(hi), 1000000n)[0]);
}

// Continuous maxima in the triangle example. Write x = 2t - 1 and
// expand 80 |x-z|² in (1-t)², t(1-t), t². After multiplication,
// divide by the binomial coefficients to enter the Bernstein basis.
// Degree factorial clears every binomial denominator. All value bounds
// use the convex hull of the Bernstein coefficients on an entire cell.
const factorial = [1n];
for (let i = 1n; i <= 40n; i++) factorial.push(factorial.at(-1) * i);

function squaredNorm(counts) {
  const forms = [
    [45n, -150n, 125n],
    [516n, 232n, 36n],
    [20n, 200n, 500n],
  ];
  let coeffs = [1n];
  counts.forEach((count, j) => {
    for (let copy = 0; copy < count; copy++) {
      const next = Array(coeffs.length + 2).fill(0n);
      coeffs.forEach((a, i) =>
        forms[j].forEach((b, k) => {
          next[i + k] += a * b;
        }),
      );
      coeffs = next;
    }
  });
  const d = coeffs.length - 1;
  const denom = factorial[d] * 80n ** BigInt(d / 2);
  const controls = coeffs.map((x, i) => x * factorial[i] * factorial[d - i]);
  const queue = [[controls, denom]];
  let lower = 0n,
    upper = 0n,
    steps = 0;
  while (queue.length) {
    assert(++steps < 3000);
    const [c, scale] = queue.pop();
    lower = max(lower, (max(c[0], c[d]) * S) / scale);
    const bound = ceil(c.reduce(max) * S, scale);
    if (bound <= lower + 1n + lower / 10n ** 16n) {
      upper = max(upper, bound);
      continue;
    }
    // de Casteljau subdivision at t = 1/2 with denominator 2^d.
    let work = c;
    const left = [],
      right = [];
    for (let j = d; j >= 0; j--) {
      left.push(work[0] << BigInt(j));
      right.unshift(work[j] << BigInt(j));
      work = seq(j).map((i) => work[i] + work[i + 1]);
    }
    const children = left.reduce(max) < right.reduce(max) ? [left, right] : [right, left];
    children.forEach((values) => queue.push([values, scale << BigInt(d)]));
  }
  assert(0n < lower && lower <= upper);
  return [lower, upper];
}

function triangleChecks(papers) {
  const rows = [],
    total = [8, 8, 4];
  for (let i = 0; i <= 4; i++) {
    for (let j = 0; j <= 4 - i; j++) rows.push([i, j, 4 - i - j]);
  }
  const norms = rows.map(squaredNorm);
  const six = [
    [1, 2, 1],
    [2, 1, 1],
    [3, 1, 0],
    [0, 2, 2],
    [2, 2, 0],
    [4, 0, 0],
  ];
  const lookup = six.map((row) => rows.findIndex((r) => String(row) === String(r)));
  const logs = [883250, 963323, 270176, 1710812, 1288715, 892574];
  const data = papers && JSON.parse(read(path.join(papers.triangles, "cases/example.json")));
  const key = ([x, y]) => `(${x}, ${y})`;
  if (data) {
    assert.deepEqual(data.input, {
      k: 5,
      q: 4,
      quadratics: [
        ["-1/4", 0, 8],
        ["3/2", "1/5", 8],
        ["-3/2", 0, 4],
      ],
    });
    assert.equal(data.scale, 1000000);
    assert.equal(data.reader_rows, 6);
  }
  const N = (i) => norms[lookup[i]];
  logs.forEach((v, i) => {
    logCheck(N(i), point(S), [v, v + 1]);
    if (data) assert.deepEqual(data.row_logs[key(six[i])], [v, v + 1]);
  });
  const start = [3, 1, 1, 0, 0, 0];
  const tests = [
    [0, 1, 2, 3, 134414],
    [0, 2, 1, 4, 1098612],
    [1, 2, 0, 5, 542324],
  ];
  tests.forEach(([i, j, k, m, v], edge) => {
    const result = view("triangles", edge);
    for (let col = 0; col < 3; col++) {
      assert.equal(six[i][col] + six[j][col], six[k][col] + six[m][col]);
    }
    const pos = (idx) => [36 + 73 * six[idx][0], 169 - 35 * six[idx][1]];
    assert.deepEqual(segments(result.svg, "original")[0], [...pos(i), ...pos(j)]);
    assert.deepEqual(segments(result.svg, "alternative")[0], [...pos(k), ...pos(m)]);
    const next = start.slice();
    next[i]--;
    next[j]--;
    next[k]++;
    next[m]++;
    assert.deepEqual(
      result.table,
      six.map((row, a) => [row.join(", "), String(start[a]), String(next[a])]),
    );
    logCheck(multiply(N(k), N(m)), multiply(N(i), N(j)), [v, v + 1]);
    if (data) assert.deepEqual(data.gains_by_reflection[key(six[m])], [v, v + 1]);
    const format = (x) => (x / 1e6).toFixed(6);
    assert(result.detail.includes(`${format(v)} to ${format(v + 1)}`));
    const letter = (idx) => "ABCDEF"[idx];
    assert.equal(
      result.headline,
      `${letter(i)} + ${letter(j)} costs less than ${letter(k)} + ${letter(m)}`,
    );
  });
  const target = [lookup[0], lookup[0], ...lookup.slice(0, 3)].sort((a, b) => a - b);
  const optimum = product(target.map((i) => norms[i]));
  const full = squaredNorm(total).map((v) => v * S ** 4n);
  logCheck(optimum, full, [1500978, 1500979]);
  if (data) assert.deepEqual(data.log_cost, [1500978, 1500979]);
  let tables = 0,
    labeled = 0,
    winners = 0;
  function search(ids, residual) {
    if (ids.length === 5) {
      assert.deepEqual(residual, [0, 0, 0]);
      tables++;
      const counts = rows.map((_, i) => ids.filter((x) => x === i).length);
      labeled += Number(factorial[5] / counts.reduce((p, m) => p * factorial[m], 1n));
      if (String(ids) === String(target)) winners++;
      else assert(product(ids.map((i) => norms[i]))[0] > optimum[1]);
      return;
    }
    for (let i = ids.at(-1) ?? 0; i < rows.length; i++) {
      const left = residual.map((r, j) => r - rows[i][j]);
      if (left.every((c) => c >= 0)) search([...ids, i], left);
    }
  }
  search([], total);
  assert.deepEqual([tables, labeled, winners], [149, 10905, 1]);
  if (data) assert.deepEqual([data.tables, data.labeled], [tables, labeled]);
}

function segments(svg, style) {
  const lines = svg.matchAll(
    /<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" class="([^"]+)"/g,
  );
  return Array.from(lines)
    .filter((m) => m[5] === style)
    .map((m) => m.slice(1, 5).map(Number));
}

function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}
function fraction(a, b) {
  const g = gcd(a, b);
  return b === g ? String(a / g) : `${a / g}/${b / g}`;
}

// Every root is in [-1/2,1/2], so all distances attain their maxima
// on each half of the interval at that half's outer endpoint.
function hiddenChecks() {
  for (const p of [0, 1]) {
    const roots = [
      [0n, -33n, 33n],
      [6n, -33n, -22n],
    ][p]; // denominator 66
    assert(roots.every((z) => abs(z) <= 33n));
    const norm = (row) =>
      [-66n, 66n]
        .map((x) => row.reduce((a, m, i) => a * abs(x - roots[i]) ** BigInt(m), 1n))
        .reduce(max);
    const total = [10, 1, 1];
    const full = norm(total);
    const plans = [0, 1].map((separate) => {
      const first = [6 - separate, separate, 0];
      return [first, total.map((c, i) => c - first[i])];
    });
    const costs = plans.map(([a, b]) => norm(a) * norm(b));
    assert(costs[p] < costs[1 - p]);
    const margin = fraction(costs[1 - p], costs[p]);
    assert.equal(margin, p ? "12/5" : "3");
    costs.forEach((cost, i) => {
      const result = view("hidden", p, i);
      const exact = fraction(cost, full);
      assert.equal(
        exact,
        [
          ["1", "3"],
          ["625/216", "3125/2592"],
        ][p][i],
      );
      assert.deepEqual(
        result.table,
        plans[i].map((row) => row.map(String)),
      );
      assert.equal(
        result.headline,
        `K = ${exact} · ${i === p ? "best split" : margin + " times the minimum"}`,
      );
      assert(result.detail.includes(`factor of ${margin}.`));
      assert(result.svg.includes(`>${exact}</text>`));
      const [bar] = result.svg.matchAll(
        /<rect x="91" [^>]*width="([\d.]+)" height="18" class="cold"/g,
      );
      const width = BigInt(Math.round(Number(bar[1]) * 100));
      assert(2n * abs(width * full - 5400n * cost) <= full);
      assert.equal((result.svg.match(/<circle /g) || []).length, 11);
      assert.equal((result.svg.match(/<rect .*?width="12" height="12"/g) || []).length, 2);
      assert.equal((result.svg.match(/<polygon /g) || []).length, 2);
    });
  }
}

// At p > 42, p/(r+p²) < 1/p < 1/r for every setting shown.
// Compare all integer candidates up to 42, including ties.
function capChecks() {
  for (let r = 2n; r <= 42n; r++) {
    const candidates = [[1n, r]];
    for (let p = 2n; p <= 42n; p++) candidates.push([p, r + p * p]);
    const winners = candidates.map(([a, b]) => candidates.every(([u, v]) => a * v >= b * u));
    assert(!winners.slice(7).some(Boolean));
    const result = view("caps", Number(r));
    assert.deepEqual(
      result.table,
      candidates.slice(0, 7).map(([a, b], i) => [fraction(a, b), winners[i] ? "Yes" : "No"]),
    );
    const power = fraction(...candidates[winners.indexOf(true)]);
    assert.equal(power === "1/" + r, r <= 4n);
    assert.equal(result.headline, `Three sites give 1/${r}, four give ${power}`);
    assert.equal(result.number, String(r));
    assert.equal((result.svg.match(/<polygon /g) || []).length, winners.filter(Boolean).length);
    const bars = Array.from(result.svg.matchAll(/<rect [^>]*height="([\d.]+)" class="(\w+)"/g));
    const [top, denom] = candidates[winners.indexOf(true)];
    const units = ceil(25n * top, denom);
    assert.equal(bars.length, 7);
    bars.forEach(([, h, cls], i) => {
      const [u, v] = candidates[i];
      const height = BigInt(Math.round(Number(h) * 100));
      assert(2n * abs(height * units * v - 12500n * 25n * u) <= units * v);
      assert.equal(cls, winners[i] ? "cold" : "spare");
    });
  }
}

function curvePoints(result) {
  return Array.from(result.svg.matchAll(/<polyline class="[^"]+" points="([^"]+)"/g), (m) =>
    m[1].split(" ").map((pair) => pair.split(",").map(Number)),
  );
}

// Exact intervals from nested square roots instead of trigonometric
// values. Compare each adjacent change and all displayed quotients.
function siteChecks() {
  const two = rootBound(point(2n * S));
  const half = (v) => ratio(v, point(2n * S));
  const a = half(rootBound(add(point(2n * S), two)));
  const b = half(rootBound(add(point(2n * S), minus(two))));
  const roots = [minus(a), minus(b), b, a];
  const x = [point(-S), minus(half(two)), point(0n), half(two), point(S)];
  const signs = [];
  for (let pair = 0; pair < 3; pair++) {
    const result = view("sites", pair);
    const m = x.map((t) => ratio(distance(t, roots[pair]), distance(t, roots[pair + 1])));
    assert.deepEqual(
      result.table,
      m.map((v, i) => [rounded(x[i], 3), rounded(v, 3)]),
    );
    const changes = seq(4).map((i) => {
      if (m[i][1] < m[i + 1][0]) return "+";
      assert(m[i][0] > m[i + 1][1]);
      return "-";
    });
    signs.push(changes.join(""));
    assert.deepEqual(
      Array.from(result.svg.matchAll(/>(Rises|Falls)<\/text>/g), (v) => v[1]),
      changes.map((c) => (c === "+" ? "Rises" : "Falls")),
    );
    const [curve] = curvePoints(result);
    assert.equal(curve.length, 170);
    // A drawing check only. The sign proof uses the bounds above.
    for (const [u, v] of curve) {
      const t = (u - 178) / 151;
      const y = Math.abs(Math.cos(4 * Math.acos(t)));
      assert(Math.abs(v - (109 - 67 * y)) < 0.042);
    }
  }
  assert.deepEqual(signs, ["++--", "-++-", "--++"]);
}

function markerChecks() {
  const B = rootBound(point(8n * S), 7);
  const one = point(S);
  const a = ratio(add(B, minus(one)), add(B, one));
  const costs = power(B, 4);
  assert(costs[0] > (3281341n * S) / 1000000n && costs[1] < (3281342n * S) / 1000000n);
  // For Q_j=(1+x)(x-a)^(j-1), bound its left critical value
  // (1+a)^j (j-1)^(j-1)/j^j strictly below Q_j(1).
  for (const j of [4, 8]) {
    const t = BigInt(j);
    const left = power(add(one, a), j)[1] * (t - 1n) ** (t - 1n);
    const right = 2n * power(add(one, minus(a)), j - 1)[0] * t ** t;
    assert(left < right);
  }
  const norm = scaled(point(2n * S), power(add(one, minus(a)), 7));
  const target = power(scaled(expBound(1n, 1n), norm), 2);
  const intervals = [];
  for (let i = -20; i <= 20; i++) {
    const input = i / 20,
      result = view("markers", input);
    const t = point((BigInt(i) * S) / 20n);
    const d1 = power(add(t, one), 2),
      d2 = power(distance(t, a), 2);
    const test = (h) => {
      const v = power(point(h), 2);
      return scaled(add(d1, v), power(add(d2, v), 7));
    };
    let l = 0n,
      u = S;
    assert(test(l)[1] < target[0]);
    if (test(S)[1] < target[0]) l = S;
    else {
      assert(test(S)[0] > target[1]);
      for (let k = 0; k < 52; k++) {
        const mid = (l + u) / 2n;
        const value = test(mid);
        if (value[1] < target[0]) l = mid;
        else {
          assert(value[0] > target[1]);
          u = mid;
        }
      }
    }
    const h = [l, u];
    const near = [min(d1[0], d2[0]), min(d1[1], d2[1])];
    const radius = rootBound(add(near, power(h, 2)));
    const L = add(t, minus(radius)).map((v) => max(v, -S));
    const R = add(t, radius).map((v) => min(v, S));
    intervals.push([L, R]);
    assert.deepEqual(
      result.table,
      [h, radius, L, R].map((v) => [rounded(v, 5)]),
    );
    assert(result.detail.includes(`[${rounded(L, 3)}, ${rounded(R, 3)}]`));
    assert.equal(result.number, rounded(t, 2));
    const includes = (z) => {
      if (L[1] <= z[0] && R[0] >= z[1]) return true;
      assert(R[1] < z[0] || L[0] > z[1]);
      return false;
    };
    const atLeft = includes(point(-S)),
      atA = includes(a);
    assert(atLeft || atA);
    const hit = atLeft && atA ? "both markers" : atLeft ? "only −1" : "only a";
    assert.equal(result.headline, "The interval contains " + hit);
    // Numerical drawing check. The interval and costs use integer bounds.
    const testX = 186 + i * 7.5;
    const projection = (z) =>
      Number(
        rounded(
          add(
            point(186n * S),
            z.map((t) => 150n * t),
          ),
          2,
        ),
      );
    assert.deepEqual(segments(result.svg, "original")[0], [
      projection(L),
      168,
      projection(R),
      168,
    ]);
    assert.deepEqual(segments(result.svg, "probe"), [[testX, 34, testX, 168]]);
    const curves = curvePoints(result);
    assert.equal(curves.length, 2);
    const z = Number(a[0]) / Number(S);
    for (let j = 0; j < 2; j++) {
      assert.equal(curves[j].length, 163);
      for (const [px, py] of curves[j]) {
        const x = (px - 186) / 150;
        const actual =
          j === 0
            ? ((1 + x) * Math.abs(x - z) ** 3) / (2 * (1 - z) ** 3)
            : Math.abs(x - z) ** 4 / (1 + z) ** 4;
        assert(Math.abs(py - (125 - 91 * actual)) < 0.03);
      }
    }
  }
  assert(intervals[0][1][1] < intervals[40][0][0]);
  assert.deepEqual(intervals[20], [point(-S), point(S)]);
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
    const pdf = name + ".pdf",
      localPDF = fs.readFileSync(file(name, pdf));
    const route = `/research/pqsp-${name}/`;
    const host = "https://nazeeh111.github.io";
    const title = html.match(/<h1>(.+)<\/h1>/)[1];
    assert(html.includes(`<meta name="citation_title" content="${title}">`));
    assert(html.includes(`<title>${title}</title>`));
    assert(html.includes(`<meta name="citation_pdf_url" content="${host + route + pdf}">`));
    assert(html.includes('<meta name="citation_publication_date" content="2026/12/29">'));
    assert(html.includes(`<link rel="canonical" href="${host + route}">`));
    assert(html.includes(`<a href="${route + pdf}">Read the preprint (PDF)</a>`));
    assert(html.includes('src="../pqsp-triangles/examples.js"'));
    assert(html.includes('href="../pqsp-triangles/choices.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-choice-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    const graphic = html.match(/<svg .*?aria-label="([^"]+)">\s*(.*?)\s*<\/svg>/s);
    assert.equal(graphic[1], v.title);
    assert.equal(graphic[2], v.svg);
    assert(html.includes(`<strong data-readout>${v.headline}</strong>`));
    assert(html.includes(`<p data-note>${v.detail}</p>`));
    if (v.number) assert(html.includes(`data-number="first">${v.number}</span>`));
    if (papers) {
      assert(localPDF.equals(fs.readFileSync(path.join(papers[name], pdf))));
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
      assert.equal(name, key);
      assert(!parts.includes(".."));
      if (papers) {
        const info = fs.statSync(path.join(papers[key], ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_CHOICES_REV) assert(commits.has(process.env.PQSP_CHOICES_REV));
}

function calculation(source) {
  const papers =
    typeof source === "string"
      ? Object.fromEntries(names.map((key) => [key, path.join(source, key)]))
      : source;
  triangleChecks(papers);
  hiddenChecks();
  capChecks();
  siteChecks();
  markerChecks();
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-choice-example]");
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
    if (name === "caps" || name === "markers") {
      const [minValue, maxValue, next, example] =
        name === "caps" ? [2, 42, 3, 4] : [-1, 1, -0.95, 0];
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
  console.log(width, "px, five parallel QSP allocation examples and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-choice-example]");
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
    "Checked 149 unordered allocations, four hidden-location costs, 41 caps, twelve peak changes, 41 test intervals and all 92 control settings.",
  );
}
