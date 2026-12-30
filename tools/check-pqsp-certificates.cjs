"use strict";

// Run with Node alone or add the directory parallel-qsp/tradeoffs.
// The proofs below use integer arithmetic. The curve comparisons
// (marked as such) concern only the rendering of sampled data.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-copies"));
const root = path.resolve(__dirname, staged ? "atlas" : "../research");
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (name) => fs.readFileSync(name, "utf8");
const { view, mount } = require(file("copies", "examples.js"));
const defaults = { copies: [1692470], scales: [100, 0], linear: [2, 1] };
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const settings = {
  copies: seq(1001).map((i) => [1692400 + i]),
  scales: seq(106).flatMap((i) => [
    [75 + i, 0],
    [75 + i, 1],
  ]),
  linear: seq(6).flatMap((i) => seq(5).map((j) => [i, j])),
};
const names = Object.keys(defaults);
const grouped = (n) => BigInt(n).toLocaleString("en-US");
const abs = (x) => (x < 0n ? -x : x);
const ceil = (a, b) => (a + b - 1n) / b;
function gcd(a, b) {
  return b === 0n ? a : gcd(b, a % b);
}
function rational(a, b) {
  const g = gcd(a, b);
  return b === g ? String(a / g) : `${a / g}/${b / g}`;
}
function rounded(a, b, digits) {
  const s = 10n ** BigInt(digits);
  const x = (a * s + b / 2n) / b;
  assert(abs(x * b - a * s) * 2n < b);
  return grouped(x / s) + "." + String(x % s).padStart(digits, "0");
}
function curves(s) {
  return Array.from(s.matchAll(/<polyline class="[^"]+" points="([^"]+)"/g), (m) =>
    m[1].split(" ").map((pair) => pair.split(",").map(Number)),
  );
}
const plotCheck = (a, b) => assert(Math.abs(a - b) < 0.00501, `${a} vs ${b}`);

const min = (a, b) => (a < b ? a : b);
const max = (a, b) => (a > b ? a : b);
const powerCoefficient = 16n ** 64n,
  normalizer = 15n ** 60n;
const betaNumerator = (x, d) => powerCoefficient * x ** 124n * (d * d - x * x) ** 4n;

// Give the larger eigenvalue of each qubit in units of 10^-15.
// The target values are checked by direct substitution. Independently
// enclose a central binomial strip of radius 2500 around the mode.
function copyLower() {
  const N = 1692800n,
    D = 10n ** 15n,
    U = 1n << 104n;
  const weights = [
    1192232, 7393046, 29627739, 90528578, 219669318, 431211891, 692373701, 915443824,
    1000000000, 902673252, 671357543, 408823186, 201758042, 79465395, 24398822, 5586067, 814371,
  ].map(BigInt);
  const targets = [
    985723092477419n,
    985340766828217n,
    984960733870941n,
    984582004097801n,
    984203637268331n,
    983824721830966n,
    983444356234409n,
    983061631050461n,
    982675610928617n,
    982285315395169n,
    981889697395267n,
    981487618235545n,
    981077817172777n,
    980658873228295n,
    980229155742565n,
    979786758458854n,
    979329409062146n,
  ];
  let previous = new Map(),
    last = 0n,
    overlap = 0n;
  for (const [i, x] of targets.entries()) {
    const t = betaNumerator(x, D) + betaNumerator(D - x, D);
    assert((t - last) * 10n ** 13n > 200000000999n * normalizer * D ** 132n);
    last = t;
    const mode = ((N + 1n) * (D - x)) / D;
    const lower = new Map([[mode, U]]);
    let sum = U;
    for (const direction of [-1n, 1n]) {
      let q = mode,
        l = U,
        h = U;
      for (let r = 1; r <= 2500; r++) {
        const a = direction > 0n ? (N - q) * (D - x) : q * x;
        const b = direction > 0n ? (q + 1n) * x : (N - q + 1n) * (D - x);
        assert(0n < a && a <= b);
        q += direction;
        l = (l * a) / b;
        h = ceil(h * a, b);
        lower.set(q, l);
        sum += h;
      }
      // Both tails decrease away from the mode.
      sum += (direction > 0n ? N - q : q) * h;
    }
    const next = new Map();
    for (const [j, x] of lower) {
      const z = (x * weights[i] * U) / sum;
      overlap += min(previous.get(j) || 0n, z);
      next.set(j, z);
    }
    previous = next;
  }
  assert(overlap * 10n ** 8n > 5000388n * U * weights.reduce((x, y) => x + y));
}

// Verify the estimator on the example with L=1,664,000 and the two
// random integers 0 and 2^24-1. The random displacement is then zero.
function rowExample() {
  const n = 1693300n,
    x = 1664000n;
  assert(100n * x >= 97n * n);
  const s = betaNumerator(x, n),
    d = normalizer * n ** 132n;
  const a = 100n * s - 50n * d,
    b = 29n * d;
  assert(abs(a) < b);
  const gain =
    (b ** 8n - a ** 8n) ** 2n *
    (26n * b ** 3n - 3734n * a * b * b - 190n * a * a * b - 92n * a ** 3n);
  const den = 10n ** 6n * b ** 19n;
  const total = s * den + d * gain;
  assert.equal((10n ** 18n * total) / (d * den), 500936514476656310n);
  assert.equal(rounded(total, d * den, 6), "0.500937");
}

function copyChecks(papers) {
  copyLower();
  rowExample();
  assert.equal(1693300 - 1692801 + 1, 500);
  assert.equal(2829 * 1200, 3394800);
  assert.equal(1980937 * 4, 7923748);
  assert.equal(1188015 * 4, 4752060);
  // Rational output brackets from the paper's curvature check.
  // Use the quoted variance, normal quantile and curvature brackets
  // as inputs only. Check their consequences for both predictions.
  const unit = 10n ** 13n;
  const z = [19599639845400n, 19599639845401n];
  const variances = [452363823314210n, 452363823314220n];
  const curvatures = [65167117191160n, 65167117191170n];
  const leading = z.map((v, i) => v * v * variances[i] * 10000n);
  const denominator = unit ** 3n;
  const correctionDen = unit ** 5n;
  const corrections = z.map((v, i) => (200n * variances[i] * v) ** 2n * curvatures[i]);
  assert(leading[0] * 2n > 3475473n * denominator && leading[1] * 2n < 3475475n * denominator);
  // Leading minus positive square-root correction lies in
  // (1,692,470, 1,692,470.5). Squaring is legitimate here.
  assert(leading[0] > 1692471n * denominator);
  assert(
    (leading[0] - 1692470n * denominator) ** 2n * correctionDen >
      corrections[1] * denominator ** 2n,
  );
  assert(
    (2n * leading[1] - 3384941n * denominator) ** 2n * correctionDen <
      4n * corrections[0] * denominator ** 2n,
  );
  for (const [n] of settings.copies) {
    const v = view("copies", n);
    const verdict = n <= 1692800 ? "Ruled out" : n >= 1693300 ? "Sufficient" : "Unresolved";
    assert.equal(v.headline, verdict);
    assert.equal(v.number, grouped(n));
    assert.deepEqual(v.table, [
      [grouped(n)],
      [verdict],
      ["1,692,801"],
      ["1,693,300"],
      ["≈ 1,737,737"],
      ["≈ 1,692,470"],
    ]);
    const [, x] = v.svg.match(/<polygon points="([\d.]+),/);
    plotCheck(Number(x), 44 + (277 * (n - 1692400)) / 1000);
    const [, x0, w] = v.svg.match(/<rect x="([\d.]+)" y="150" width="([\d.]+)"/);
    plotCheck(Number(x0), 44 + 277 * 0.401);
    plotCheck(Number(w), 277 * 0.499);
  }
  if (papers) {
    const source = read(path.join(papers.copies, "example.tex")).replaceAll("\\,", "");
    assert(source.includes("1692800<N_*\\le 1693300"));
    const plot = read(path.join(papers.copies, "copies-figure.tex")).replaceAll("\\,", "");
    assert(plot.includes("1692470") && plot.includes("1737737"));
    const limits = JSON.parse(read(path.join(papers.copies, "cases/thresholds.json")));
    assert.equal(limits.length, 8468);
    const S = 1n << 20n,
      N = 1693300n;
    for (let i = 0; i < limits.length; i++) {
      const [a, b] = limits[i].map(BigInt);
      assert(1000n * a > 974n * S * N && b > a && 1000n * b < 991n * S * N);
      if (!i) continue;
      const step = i === 8467 ? 3n : 6n;
      for (let j = 0; j < 2; j++) {
        const difference = BigInt(limits[i][j]) - BigInt(limits[i - 1][j]);
        assert(10n * difference >= 4n * S * step && 10n * difference <= 6n * S * step);
      }
    }
  }
}

// Candidate counts can decrease only immediately after an eligible
// angle's left bound. Check those starts, and check the initial window.
// Changes in height and differences of angular bounds occur at integer
// multiples of pi/1000, so the minima also cover non-grid widths.
function angleChecks(papers) {
  for (let e = 0; e < 2; e++) {
    const roots = [];
    for (let c = 0; c < 10; c++)
      for (const [d, h] of [
        [20, 30],
        [55, 75],
        [80, 165],
      ]) {
        roots.push([c * 100 + d - e, c * 100 + d + e, h]);
      }
    if (papers) {
      const csv = JSON.parse(
        read(path.join(papers.scales, "cases", e ? "boxes.json" : "example.json")),
      );
      assert.equal(csv.k, 3);
      assert.deepEqual(
        csv.roots,
        roots.map((row) => row.map((n) => rational(BigInt(n), 1000n))),
      );
    }
    const thresholds = [0, 0, 0];
    let bestNum = 1e6,
      bestDen = 1;
    // 318/1000 < 1/pi < 319/1000 by 3.14 < pi < 22/7.
    for (let w = 1; w <= 318; w++) {
      const eligible = roots.filter(([, , h]) => h <= w);
      let m = eligible.filter(([, right]) => right <= w).length;
      for (const [t] of eligible)
        if (t < 1000 - w) {
          m = Math.min(m, eligible.filter(([l, r]) => l > t && r <= t + w).length);
        }
      for (let i = 0; i < 3; i++) if (m > i && !thresholds[i]) thresholds[i] = w;
      if (!m) continue;
      const a = 30 * w,
        b = 1000 * Math.min(3, m);
      if (a * bestDen < bestNum * b) [bestNum, bestDen] = [a, b];
      if (w < 75 || w > 180) continue;
      const v = view("scales", w, e);
      assert.equal(v.table[2][0], String(m));
      assert.equal(v.table[3][0], rational(BigInt(a), BigInt(b)));
      assert.equal(v.number, String(w));
      const [left, right] = v.table[1][0].split(" to ").map((s) => {
        const [a, b = 1] = s.split("/").map(Number);
        assert.equal((2000 * a) % b, 0);
        return (2000 * a) / b;
      });
      assert(0 <= left && right <= 2000 && right - left === 2 * w);
      assert.equal(m, eligible.filter(([l, r]) => 2 * l >= left && 2 * r <= right).length);
      assert.equal((v.svg.match(/r="4.5" class="cold"/g) || []).length, m);
      assert.equal((v.svg.match(/class="cross"/g) || []).length, 2 * (30 - eligible.length));
      assert.equal(v.table[4][0], e ? "51/500" : "1/10");
      assert.equal(v.table[5][0], e ? "153/100" : "3/2");
      const widths = Array.from(v.svg.matchAll(/<rect x="65" [^>]*width="([\d.]+)"/g), (a) =>
        Number(a[1]),
      );
      assert.equal(widths.length, 3);
      [75, e ? 102 : 100, 165].forEach((g, i) =>
        plotCheck(widths[i], (199 * 30 * g) / ((i + 1) * 2250)),
      );
    }
    assert.deepEqual(thresholds, [75, e ? 102 : 100, 165]);
    assert.equal(rational(BigInt(bestNum), BigInt(bestDen)), e ? "153/100" : "3/2");
  }
  chebyshevCheck();
}

const S = 1n << 144n;
function T(k, x) {
  let p = 1n,
    q = x;
  for (let i = 1; i < k; i++) [p, q] = [q, 2n * x * q - S * S * p];
  return q;
}

// Bracket the positive roots using integer signs only. The preliminary
// trigonometric guesses only select coarse starting intervals. Symmetry
// and degree imply there are no other roots.
const cache = new Map();
function positive(k) {
  if (cache.has(k)) return cache.get(k);
  const roots = [];
  for (let i = 0; i < Math.floor(k / 2); i++) {
    let left =
      (BigInt(Math.floor(4096 * Math.cos((Math.PI * (2 * i + 1)) / (2 * k)))) * S) / 4096n;
    let right = left + S / 4096n;
    const sign = T(k, left);
    assert(sign * T(k, right) < 0n && left > 0n && right <= S);
    assert(!roots.length || right < roots.at(-1)[0]);
    while (right - left > 1n) {
      const mid = (left + right) / 2n;
      if (T(k, mid) * sign > 0n) left = mid;
      else right = mid;
    }
    assert(T(k, left) * T(k, right) <= 0n);
    roots.push([left, right]);
  }
  if (k % 2) assert.equal(T(k, 0n), 0n);
  cache.set(k, roots);
  return roots;
}

// For T_12, the exact split (sqrt(2)T_6-1)(sqrt(2)T_6+1)
// costs 3+2sqrt(2)<6. Prove every other split costs more than 6
// by lower witnesses only. No numerical maximum is used as an upper
// bound. For T_12² the split into two T_12 factors reaches one.
function chebyshevCheck() {
  const half = positive(12);
  const roots = [...half, ...half.map(([a, b]) => [-b, -a])];
  const cells = roots.map(([a, b]) => [a >> 112n, (b >> 112n) + 1n]);
  const grid = 1n << 32n;
  const distances = seq(129).map((i) => {
    const x = (BigInt(i - 64) * grid) / 64n;
    return cells.map(([a, b]) => (x < a ? a - x : x > b ? x - b : 0n));
  });
  let exceptions = 0,
    count = 0;
  for (let m = 1; m < 4096; m += 2) {
    if (m.toString(2).split("1").length !== 7) continue;
    count++;
    let f = 0n,
      g = 0n;
    for (const row of distances) {
      let a = 1n,
        b = 1n;
      row.forEach((v, j) => {
        if ((m >> j) & 1) a *= v;
        else b *= v;
      });
      f = max(f, a);
      g = max(g, b);
    }
    if (2048n * f * g <= 6n * grid ** 12n) {
      exceptions++;
      // For T_12(x)=0, T_6(x)=±1/sqrt(2).
      roots.forEach(([a, b], i) => {
        // The signs at the two enclosing endpoints agree. The
        // half-angle indexing also identifies the sign exactly.
        const expected = [0, 3].includes((i % 6) % 4);
        assert.equal(Boolean((m >> i) & 1), expected);
        assert.equal(T(6, a) > 0n, expected);
        assert.equal(T(6, b) > 0n, expected);
      });
    }
  }
  assert.deepEqual([count, exceptions], [462, 1]);
}

// Check each displayed worst cost from the formula in the theorem,
// rather than reproducing the stable-coordinate certificate. For
// c=1-2 delta>0 the increasing branch T_(2k)(v)=1/c gives v=cosh beta.
function costInterval(k, a, b) {
  const c = b - 2n * a;
  if (!c) return [1n, 1n, 2n];
  const d = BigInt(2 * k);
  let left = S,
    right = c === b ? S : 1024n * S;
  const cmp = (v) => c * T(2 * k, v) - b * S ** d;
  assert(cmp(left) <= 0n && cmp(right) >= 0n);
  while (right - left > 1n) {
    const m = (right + left) / 2n;
    if (cmp(m) < 0n) left = m;
    else right = m;
  }
  let l = 1n,
    u = 1n;
  for (const [x, y] of positive(k)) {
    l *= (left + x) ** 2n;
    u *= (right + y) ** 2n;
  }
  if (k % 2) {
    l *= left;
    u *= right;
  }
  const main = 2n ** (d - 2n) * c;
  return [main * l * l, main * u * u, b * S ** d];
}
function units(value, exp = 0) {
  const m = value.match(/^([\d,]+)\.(\d+)(?: × 10([⁰¹²³⁴⁵⁶⁷⁸⁹]+))?$/);
  assert(m);
  const a = BigInt(m[1].replaceAll(",", "") + m[2]),
    b = 10n ** BigInt(m[2].length);
  const e = m[3] ? Number(Array.from(m[3], (ch) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch)).join("")) : exp;
  const p = 10n ** BigInt(e);
  return [(2n * a - 1n) * p, (2n * a + 1n) * p, 2n * b];
}
function decimals(s) {
  const [a, b] = s.split(".");
  return BigInt(a + b);
}
function LaurentProof(papers) {
  const raw = read(path.join(papers.linear, "cases/k05-fifth.json"));
  const prec = JSON.parse(raw.replace(/([:,\[]\s*)(-?\d+)(?=\s*[,}\]])/g, '$1"$2"'));
  assert.equal(prec.width, "5");
  assert.deepEqual(prec.error, ["1", "5"]);
  const D = 1n << BigInt(prec.bits),
    gain = BigInt(prec.filter.gain);
  let pol = [gain],
    divisor = D,
    k2 = gain;
  for (const row of prec.filter.rows) {
    const [a, b, d] = row.map(BigInt),
      peak = (abs(a) + abs(b)) ** 2n + d * d;
    assert(peak <= D * D);
    k2 *= peak;
    const c = [a * a, 4n * a * b, 2n * a * a + 4n * b * b + 4n * d * d, 4n * a * b, a * a];
    const result = Array(pol.length + 4).fill(0n);
    pol.forEach((x, i) =>
      c.forEach((y, j) => {
        result[i + j] += x * y;
      }),
    );
    pol = result;
    divisor *= 4n * D * D;
  }
  assert.equal(pol.length, 21);
  // x=(z+z^-1)/2. The squared target T5(x)^2 has three terms.
  pol[0] -= divisor / 4n;
  pol[10] -= divisor / 2n;
  pol[20] -= divisor / 4n;
  const error = pol.map(abs).reduce((x, y) => x + y);
  assert(error * 10n ** 16n <= 1999999999999887n * divisor);
  assert(k2 * 10n ** 24n > 121315952239822n ** 2n * D ** 11n);
  assert(k2 * 10n ** 24n < 121315952239823n ** 2n * D ** 11n);
}

function linearChecks(papers) {
  const cases =
    papers && read(path.join(papers.linear, "cases/values.csv")).trim().split(/\r?\n/).slice(1);
  for (const [i, j] of settings.linear) {
    const k = [3, 4, 5, 8, 16, 32][i];
    const N = BigInt(k) ** BigInt(2 * k);
    const [a, b] = [
      [0n, 1n],
      [1n, 5n],
      [49n, 100n],
      [(N - 1n) ** 2n, 2n * (N * N + 1n)],
      [1n, 2n],
    ][j];
    const [l, u, den] = costInterval(k, a, b);
    const v = view("linear", i, j);
    const written = v.table[4][0];
    const [L, H, M] = units(written);
    assert(L * L * den < l * M * M && u * M * M < H * H * den);
    assert.equal(v.headline, "Worst cost K ≈ " + written);
    assert.equal(v.table[0][0], String(k));
    assert.equal(v.table[3][0], String(j === 4 ? 0 : 2 * k));
    assert.equal(v.table[1][0], ["0", "1/5", "0.49", "δₖ", "1/2"][j]);
    if (j === 3) {
      const m = v.table[2][0].match(/^(\d)\.(\d{4}) × 10⁻([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/);
      const e = BigInt(Array.from(m[3], (ch) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch)).join(""));
      const z = BigInt(m[1] + m[2]);
      assert(abs((b - 2n * a) * 10n ** (e + 4n) - 2n * b * z) < b);
    } else assert.equal(v.table[2][0], ["0.5", "0.3", "0.01", null, "0"][j]);
    if (cases && j < 4) {
      const row = cases.find((line) =>
        line.startsWith(
          `k${String(k).padStart(2, "0")}-${["exact", "fifth", "near", "scale"][j]}.json,`,
        ),
      );
      const [, width, p, q, , low, high] = row.split(",");
      assert.equal(Number(width), k);
      assert.equal(BigInt(p) * b, BigInt(q) * a);
      assert(decimals(low) ** 2n * den <= l * 10n ** 24n);
      assert(decimals(high) ** 2n * den >= u * 10n ** 24n);
    }
    // Drawing check using T_k's three-term recurrence on x in [-1,1].
    const chart = curves(v.svg);
    assert.equal(chart.length, 2);
    for (const curve of chart) assert.equal(curve.length, 16 * k + 1);
    for (let m = 0; m <= 16 * k; m++) {
      const t = m / (16 * k),
        x = -Math.cos(Math.PI * t);
      let prev = 1,
        current = x;
      for (let p = 1; p < k; p++) [prev, current] = [current, 2 * x * current - prev];
      const delta = Number(a) / Number(b),
        signal = current * current;
      const target = delta + (Number(b - 2n * a) / Number(b)) * signal;
      plotCheck(chart[0][m][0], 43 + 292 * t);
      plotCheck(chart[1][m][0], 43 + 292 * t);
      plotCheck(chart[0][m][1], 132 - 91 * target);
      plotCheck(chart[1][m][1], 132 - 91 * signal);
    }
    const [, marker] = v.svg.match(/<rect x="([\d.]+)" [^>]*width="9" height="9" class="cold"/);
    const logK = Math.log10(Number((l * 10n ** 24n) / den) / 1e24) / 2;
    plotCheck(Number(marker) + 4.5, 23 + (301 * (logK + 0.4)) / ([2, 2, 3, 4, 8, 16][i] + 0.4));
  }
  if (papers) LaurentProof(papers);
  // Unit-budget threshold at k=16. Work with the gap from 1/2.
  const D = 10n ** 68n;
  const [, u, d] = costInterval(16, D / 2n - 230468282780n, D);
  const [v, , e] = costInterval(16, D / 2n - 230468282781n, D);
  assert(u < d && v > e);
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
    ["first", "second"].filter((k) => controls[k]).map((k) => Number(controls[k].value)),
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
    assert(html.includes('<meta name="citation_publication_date" content="2026/12/30">'));
    assert(html.includes(`<link rel="canonical" href="${host + route}">`));
    assert(html.includes(`<a href="${route + pdf}">Read the preprint (PDF)</a>`));
    assert(html.includes('src="../pqsp-copies/examples.js"'));
    assert(html.includes('href="../pqsp-copies/certificates.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-certificate-example`));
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
      assert.equal(key, name);
      assert(!parts.includes(".."));
      if (papers) {
        if (staged && parts[0] === "arxiv" && papers.pending?.includes(key)) continue;
        const base = parts[0] === "arxiv" ? papers.assets?.[key] || papers[key] : papers[key];
        const info = fs.statSync(path.join(base, ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_CERTIFICATES_REV) assert(commits.has(process.env.PQSP_CERTIFICATES_REV));
}

function calculation(source) {
  const papers =
    typeof source === "string"
      ? Object.fromEntries(names.map((key) => [key, path.join(source, key)]))
      : source;
  copyChecks(papers);
  angleChecks(papers);
  linearChecks(papers);
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-certificate-example]");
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
    if (name === "scales") {
      for (const [a, b] of [
        [100, 1],
        [102, 1],
        [165, 1],
        [75, 0],
        [180, 1],
        [100, 0],
      ]) {
        await first.fill(String(a));
        await second.selectOption({ value: String(b) });
        await compare(a, b);
      }
      await first.press("ArrowRight");
      await compare(101, 0);
      await first.press("Home");
      await compare(75, 0);
    } else if (name === "copies") {
      const [minValue, maxValue, next, example] = [1692400, 1693400, 1692401, 1692470];
      for (const x of [1692800, 1692801, 1693299, 1693300]) {
        await first.fill(String(x));
        await compare(x);
      }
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
        await first.selectOption({ value: String(a) });
        if (b !== undefined) await second.selectOption({ value: String(b) });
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
  console.log(width, "px, three parallel QSP proof examples and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-certificate-example]");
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
    "Checked the 17-state lower certificate, 1001 copy budgets, 212 angular settings, all 462 splits of T12, 30 linear-factor cases and all 1243 control settings.",
  );
}
