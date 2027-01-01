"use strict";

// Run with Node alone, or give the tradeoffs directory as an argument.
// The exported functions fit the existing portfolio browser test suite.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-curves"));
const root = path.resolve(__dirname, staged ? "atlas" : "../research");
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (name) => fs.readFileSync(name, "utf8");
const { view, mount } = require(file("curves", "examples.js"));
const defaults = { curves: [1, 2], distance: [0, 0], manyreal: [1, 1] };
const names = Object.keys(defaults);
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const settings = {
  curves: seq(35).flatMap((i) => [
    [i + 1, 1],
    [i + 1, 2],
  ]),
  distance: seq(4).flatMap((i) => [
    [i, 0],
    [i, 1],
  ]),
  manyreal: seq(3).flatMap((i) => seq(3).map((j) => [i + 1, j])),
};
const formatInteger = new Intl.NumberFormat("en-US");
const grouped = (n) => formatInteger.format(BigInt(n));
const readJSON = (papers, key, name) => JSON.parse(read(path.join(papers[key], name)));
const boxes = (svg) =>
  Array.from(
    svg.matchAll(
      /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" class="([^"]+)"\/>/g,
    ),
    ([, x, y, w, h, cls]) => ({ x: +x, y: +y, w: +w, h: +h, cls }),
  );
const dots = (svg) =>
  Array.from(
    svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" class="([^"]+)"\/>/g),
    ([, x, y, r, cls]) => ({ x: +x, y: +y, r: +r, cls }),
  );
function near(x, y) {
  assert(Math.abs(x - y) < 0.005001, `coordinate ${x} versus ${y}`);
}
const abs = (x) => (x < 0n ? -x : x);

const max = (a, b) => (a > b ? a : b);
function floorDiv(a, b) {
  assert(b > 0n);
  return a >= 0n ? a / b : -((-a + b - 1n) / b);
}
const ceilDiv = (a, b) => -floorDiv(-a, b);

const micros = (s) => BigInt(s.replace("−", "-").replace(".", ""));
function decimal(x, digits) {
  const base = 10n ** BigInt(digits);
  return (
    (x < 0n ? "−" : "") +
    String(abs(x) / base) +
    "." +
    String(abs(x) % base).padStart(digits, "0")
  );
}

// Directed logarithms in units of 2^-96. For r in [0,1/3], iterate the
// powers r^(2j+1) rounding down. Each power loses at most 1/(1-1/9) units,
// so each of 33 directed summands loses at most 1+2*9/8. The tail loses
// less than one further unit. 112 units encloses the entire series.
const UNIT = 1n << 96n;
function series(a, b) {
  assert(0n <= a && 3n * a <= b && b > 0n);
  assert(2n * UNIT * 9n < 8n * 67n * 3n ** 67n);
  const aa = a * a,
    bb = b * b;
  let p = (UNIT * a) / b,
    total = 0n;
  for (let k = 1n; k < 67n; k += 2n) {
    total += (2n * p) / k;
    p = (p * aa) / bb;
  }
  return total;
}
const ln2 = series(1n, 3n);
const cache = new Map();
function logInt(n) {
  if (!cache.has(n)) {
    assert(n > 0n);
    const k = BigInt(n.toString(2).length - 1);
    const b = 1n << k;
    const lo = k * ln2 + series(n - b, n + b);
    cache.set(n, [lo, lo + 112n * (k + 1n)]);
  }
  return cache.get(n);
}
// Quadratics |x-a|² + h², omitting a positive scalar per root. Write a=A/B,
// h²=C/D. Store the binomial factors in each degree-two Bernstein block.
function block([A, B, C, D]) {
  const l = -B - A,
    r = B - A,
    v = C * B * B;
  return [l * l * D + v, 2n * (l * r * D + v), r * r * D + v];
}

const fac = [1n];
for (let i = 1; i <= 26; i++) fac.push(BigInt(i) * fac.at(-1));

// Directed endpoints and convex hull bounds for the maximum squared
// modulus, using the same scale UNIT as the directed log calculation.
// Each split gives both child arrays a common extra denominator 2^d.
function peak(roots) {
  let poly = [1n];
  for (const site of roots) {
    const q = block(site);
    const next = Array(poly.length + 2).fill(0n);
    poly.forEach((v, i) =>
      q.forEach((w, j) => {
        next[i + j] += v * w;
      }),
    );
    poly = next;
  }
  const n = poly.length - 1,
    d = BigInt(n);
  const top = poly.map((x, i) => x * fac[i] * fac[n - i]);
  let lower = 0n,
    upper = 0n,
    nodes = 0;
  const stack = [[top, fac[n]]];
  while (stack.length) {
    assert(++nodes < 4096);
    let [row, den] = stack.pop();
    lower = max(lower, (max(row[0], row.at(-1)) * UNIT) / den);
    const cap = ceilDiv(row.reduce(max) * UNIT, den);
    if (cap <= lower + (lower >> 84n)) {
      upper = max(upper, cap);
      continue;
    }
    const l = [],
      r = [];
    while (row.length) {
      const shift = BigInt(row.length - 1);
      l.push(row[0] << shift);
      r.unshift(row.at(-1) << shift);
      row = row.slice(1).map((x, i) => x + row[i]);
    }
    const right = [r, den << d],
      left = [l, den << d];
    if (l[0] > r.at(-1)) stack.push(right, left);
    else stack.push(left, right);
  }
  assert(lower > 0n && upper >= lower && upper <= lower + (lower >> 84n));
  return [lower, upper];
}

function fraction(text) {
  const [a, b = "1"] = String(text).split("/");
  assert(BigInt(b) > 0n);
  return [BigInt(a), BigInt(b)];
}
function expectedFraction(text, p, q) {
  const [a, b] = fraction(text);
  assert.equal(a * BigInt(q), b * BigInt(p));
}
function rounded(value, base) {
  return decimal((2000000n * value + base) / (2n * base), 6);
}
function checkCurvePoints(state, first, cost, rank, sites) {
  const circles = dots(state.svg),
    squares = boxes(state.svg).filter((b) => b.cls === "marker");
  const x = (i) => 44 + (288 * i) / 34,
    y = (k) => 320 - 27 * Math.log10(k);
  const rootCircles = circles.filter((c) => c.y > 25 && c.y < 190);
  const rootSquares = squares.filter((b) => b.y > 25 && b.y < 190);
  assert.equal(rootCircles.length, 4);
  assert.equal(rootSquares.length, 4);
  sites.forEach(([a, b], i) => {
    const X = 188 + 3 * a,
      Y = 149 - (202 * b) / 48;
    if (first.includes(i + 1)) {
      const c = rootCircles.find((v) => v.x === X && Math.abs(v.y - Y) < 0.005001);
      assert(c);
      near(c.y, Y);
    } else {
      const s = rootSquares.find(
        (v) => v.x + v.w / 2 === X && Math.abs(v.y + v.h / 2 - Y) < 0.005001,
      );
      assert(s);
    }
  });
  const graph = circles.filter((c) => c.y > 225);
  assert.equal(graph.length, 34);
  const marker = squares.filter((b) => b.y > 225);
  assert.equal(marker.length, 1);
  near(marker[0].x + 5, x(rank - 1));
  near(marker[0].y + 5, y(cost[rank - 1]));
  let j = 0;
  cost.forEach((v, i) => {
    if (i === rank - 1) return;
    near(graph[j].x, x(i));
    near(graph[j].y, y(v));
    j++;
  });
}

function curvesChecks(papers) {
  const sites = [
    [-48, 0],
    [-36, 6],
    [-24, 9],
    [0, 12],
    [0, 24],
    [24, 12],
    [36, 4],
    [48, 0],
  ];
  const roots = sites.map(([x, h]) => [BigInt(x), 48n, BigInt(h * h), 2304n]);
  if (papers) {
    const data = readJSON(papers, "curves", "software/band.json");
    assert.equal(data.sites.length, 8);
    for (const [i, row] of data.sites.entries()) {
      assert.equal(row.at(-1), 1);
      expectedFraction(row[0], sites[i][0], 48);
      expectedFraction(row.length === 2 ? 0 : row[1], sites[i][1], 48);
    }
    assert.equal(data.k, 2);
    assert.equal(data.q, 4);
  }
  // With D=2, a single ordered pair forces slope 1/2 and it suffices.
  // With D=1, their common real part forces identical heights, impossible.
  for (const [u, h] of sites)
    for (const [v, b] of sites) assert(2 * h <= Math.abs(u - v) + 4 * b);
  assert.equal(2 * sites[4][1], sites[7][0] - sites[4][0]);
  assert.equal(sites[3][0], sites[4][0]);
  assert(sites[3][1] < sites[4][1]);
  const denominator = peak(roots),
    seen = new Set();
  const log40 = logInt(40n);
  let previous = null,
    ties = 0;
  const costs = seq(35).map((i) => Number(view("curves", i + 1, 2).table[3][0]));
  for (let rank = 1; rank <= 35; rank++) {
    const state = view("curves", rank, 2);
    const [index, F, G, low, high, trials, D, slope] = state.table.flat();
    const first = F.split(", ").map(Number),
      second = G.split(", ").map(Number);
    assert.equal(index, String(rank));
    assert.equal(first[0], 1);
    assert.equal(first.length, 4);
    assert.deepEqual([...first, ...second].sort(), [1, 2, 3, 4, 5, 6, 7, 8]);
    const code = [...first].sort().join("");
    assert(!seen.has(code));
    seen.add(code);
    const [a, b] = peak(first.map((i) => roots[i - 1])),
      [u, v] = peak(second.map((i) => roots[i - 1]));
    const p = a * u,
      q = b * v,
      r = denominator[1] * UNIT,
      s = denominator[0] * UNIT;
    if (rank === 16 || rank === 17) {
      const at = (group, index) =>
        group.reduce((value, i) => value * block(roots[i - 1])[index], UNIT);
      assert.equal(a, at(first, 2));
      assert.equal(b, at(first, 2));
      assert.equal(u, at(second, 0));
      assert.equal(v, at(second, 0));
      for (const i of [3, 4]) assert.equal(block(roots[i])[0], block(roots[i])[2]);
    }
    const lo = micros(low),
      hi = micros(high);
    assert.equal(hi, lo + 1n);
    assert(lo * lo * r <= p * 10n ** 20n && hi * hi * s > q * 10n ** 20n);
    if (previous) {
      if (previous.hi === hi) {
        // In each tie the product of the two exact endpoint maxima agrees.
        assert.equal(p, q);
        assert.equal(p, previous.p);
        assert.equal(p, previous.q);
        ties++;
      } else assert(previous.hi <= lo);
    }
    previous = { hi, p, q };
    const value = decimal((lo + 5000n) / 10000n, 6);
    assert(!((lo + 5000n) % 10000n === 9999n));
    const safe = ceilDiv(3200n * p * p * log40[0], r * r * UNIT);
    assert.equal(safe, ceilDiv(3200n * q * q * log40[1], s * s * UNIT));
    assert.equal(trials, grouped(safe));
    assert.equal(D, "2");
    assert.equal(slope, "1/2");
    for (const d of [1, 2]) {
      const alt = view("curves", rank, d);
      assert.deepEqual(alt.table.slice(0, 6), state.table.slice(0, 6));
      assert.deepEqual(alt.table.slice(6), [
        [String(d)],
        [d === 2 ? "1/2" : "No feasible slope"],
      ]);
      assert(alt.detail.includes(trials));
      assert(alt.headline.endsWith("K ≈ " + value));
      assert(alt.detail.includes(d === 2 ? "least slope" : "rule out"));
      assert.equal(alt.number, index);
      checkCurvePoints(alt, first, costs, rank, sites);
    }
  }
  assert.equal(ties, 5);
  for (const [rank, code] of [
    [1, "1458"],
    [2, "1368"],
    [17, "1357"],
    [34, "1234"],
  ])
    assert.equal(view("curves", rank, 2).table[1][0].replaceAll(", ", ""), code);
}
// For each geometry check the cost exactly on the full continuous
// interval. Every ordinary gain exceeds one. Any placement with two
// markers has at most two marked rows, forcing the remaining occurrences
// to contribute at least the product of the smallest corresponding gains.
// The two marked rows below realize that lower bound. No assumptions
// about the argmax in other candidate rows enter this verification.
const ordinaryInputs = [
  [
    [-1, "1/10000", 2],
    ["1/8", 0, 11],
  ],
  [
    ["-201/200", "1/25600", 1],
    ["-199/200", "1/32400", 1],
    ["180/649", "330039/421201", 1],
    ["1/22", "571/3146", 1],
    ["10/99", "10612/29403", 1],
    ["42/209", "27111/43681", 1],
    ["4/187", "9533/104907", 1],
    ["51/308", "25413/47432", 1],
    ["42/583", "92319/339889", 1],
    ["7/22", "625/726", 1],
    ["76/319", "71576/101761", 1],
    ["16/121", "6575/14641", 1],
  ],
];
function distanceChecks(papers) {
  if (papers)
    for (const [name, cap, idx] of [
      ["distinct", 3, 1],
      ["threshold-low", 6, 0],
      ["threshold-high", 7, 0],
    ]) {
      const data = readJSON(papers, "distance", "cases/ordinary/" + name + ".json");
      assert.deepEqual(data.roots, ordinaryInputs[idx]);
      assert.deepEqual(data.caps, Array(idx ? 4 : 3).fill(cap));
    }
  for (const [example, data] of ordinaryInputs.entries()) {
    const roots = data.flatMap(([x, t, m]) =>
      Array(m).fill([...fraction(x), ...fraction(t)]),
    );
    const n = roots.length,
      k = example ? 4 : 3;
    const endpoint = (indices, j) => indices.reduce((v, root) => v * block(root)[j], UNIT);
    function at(indices, j) {
      const v = endpoint(indices, j);
      assert.deepEqual(peak(indices), [v, v]);
    }
    at(roots, 2);
    const sorted = roots.slice(2).sort((a, b) => {
      const [l, , r] = block(a),
        [u, , v] = block(b);
      return Number(l * v - r * u);
    });
    const den = example ? 25n : 7n;
    const nums = sorted.map((z, i) => {
      const [l, , r] = block(z),
        num = example ? 26n + BigInt(i) : 9n;
      assert(num > den && l * den ** 2n === r * num ** 2n);
      return num;
    });
    for (let extra = 0; extra < 4; extra++) {
      const state = view("distance", extra, example);
      const [total, factors, cap, degrees, rest, text, exact, first] = state.table.flat();
      assert.equal(total, String(n));
      assert.equal(factors, String(k));
      const Q = Number(cap),
        out = Math.max(0, n - 2 * Q);
      assert.equal(Q, Math.ceil(n / k) + extra);
      assert.equal(rest, String(out));
      assert.equal(first, String(Math.ceil(n / 2)));
      const lower = nums.slice(0, out).reduce((x, v) => x * v, 1n),
        base = den ** BigInt(out);
      expectedFraction(exact, lower, base);
      if (out) {
        const terms = text.split(" × ");
        assert.equal(terms.length, out);
        terms.forEach((term, i) => expectedFraction(term, nums[i], den));
      } else assert.equal(text, "None");
      assert.equal(
        state.headline,
        "Cap " + Q + " · minimum K " + (out ? "≈ " + rounded(lower, base) : "= 1"),
      );
      assert.equal(state.number, "+" + extra);
      const groups = [[roots[0]], [roots[1]], ...seq(k - 2).map(() => [])];
      sorted.forEach((z, i) => groups[i < out ? 2 + (i % (k - 2)) : (i - out) % 2].push(z));
      assert.equal(groups.map((row) => row.length).join(", "), degrees);
      let gain = 1n,
        cost = 1n;
      for (const [i, group] of groups.entries()) {
        assert(group.length <= Q);
        at(group, i < 2 ? 2 : 0);
        cost *= endpoint(group, i < 2 ? 2 : 0);
        gain *= endpoint(group, 2);
        const y = 46 + i * 33;
        const points = dots(state.svg).filter((d) => d.y === y);
        assert.equal(points.length, group.length - Number(i < 2));
        assert(points.every((d) => d.cls === (i < 2 ? "cold" : "other")));
        assert.equal(
          boxes(state.svg).filter((b) => b.cls === "marker" && b.y + 5 === y).length,
          Number(i < 2),
        );
        assert.equal(
          boxes(state.svg).filter((b) => b.cls === "slot" && b.y + 12 === y).length,
          Q,
        );
      }
      assert.equal(cost * base ** 2n, gain * lower ** 2n);
      const bars = boxes(state.svg).filter((s) => s.y > 190);
      assert.equal(bars.length, n - 2);
      bars.forEach((item, i) => {
        near(item.w, 16);
        near(item.h, (250 * Number(nums[i] - den)) / Number(den));
        near(item.y + item.h, 312);
        near(item.x + 8, 42 + ((i + 0.5) * 296) / (n - 2));
        assert.equal(item.cls, i < out ? "other" : "cold");
      });
    }
  }
}

// Independent algorithm for real sites. Between active roots the
// logarithmic derivative decreases. Isolate any zero by exact signs and
// bound products of distances in integer coordinates. All factors of
// the scale cancel because every plan uses all occurrences exactly once.
const realSites = [-630, -480, -192, 180, 480, 588];
function realPeak(counts) {
  const by = 1n << 76n,
    grid = 480n * by;
  const present = seq(6)
    .filter((i) => counts[i])
    .map((i) => [BigInt(realSites[i]) * by, BigInt(counts[i])]);
  const cuts = [-grid, ...present.map(([x]) => x).filter((x) => -grid < x && x < grid), grid];
  const choices = [
    [-grid, -grid],
    [grid, grid],
  ];
  for (let j = 1; j < cuts.length; j++) {
    let a = cuts[j - 1],
      b = cuts[j];
    while (b - a > 1n) {
      const t = a + (b - a) / 2n;
      let u = 0n,
        v = 1n;
      for (const [x, m] of present) {
        u = u * (t - x) + m * v;
        v *= t - x;
      }
      assert(v !== 0n);
      if (u > 0n === v > 0n && u !== 0n) a = t;
      else b = t;
    }
    choices.push([a, b]);
  }
  let lo = 0n,
    hi = 0n;
  for (const [a, b] of choices) {
    let low = 1n,
      high = 1n;
    for (const [x, m] of present) {
      low *= abs(a - x) ** m;
      high *= max(abs(a - x), abs(b - x)) ** m;
    }
    lo = max(lo, low);
    hi = max(hi, high);
  }
  assert(lo > 0n && lo <= hi);
  return [lo, hi];
}
function realChecks(papers) {
  const article = papers ? readJSON(papers, "manyreal", "cases/norms.json") : null;
  if (article) {
    assert.equal(article.denominator, 480);
    assert.deepEqual(
      article.roots,
      realSites.map((x) => [x, 0]),
    );
  }
  const nums = [
    [2, 2, 4, 5, 3, 3],
    [2, 3, 6, 6, 4, 2],
    [1, 3, 8, 8, 3, 1],
  ];
  const add = (a, b) => a + b,
    product = (a, b) => a * b;
  for (const [sample, counts] of nums.entries()) {
    const k = [3, 5, 6][sample],
      n = counts.reduce(add);
    const sizes = seq(k).map((i) => Math.floor(n / k) + Number(i < n % k));
    const [low, high] = realPeak(counts);
    const patterns = new Map(),
      bySize = new Map();
    function fill(prefix, needed) {
      if (prefix.length === 5) {
        if (needed > counts[5]) return;
        const row = prefix.concat(needed),
          [a, b] = realPeak(row),
          m = row.reduce(add);
        const item = { row, a, b };
        patterns.set(row.join(), item);
        if (!bySize.has(m)) bySize.set(m, []);
        bySize.get(m).push(item);
        return;
      }
      for (let i = 0; i <= Math.min(needed, counts[prefix.length]); i++)
        fill(prefix.concat(i), needed - i);
    }
    for (const size of new Set(sizes)) fill([], size);
    const cache = new Map();
    function solve(left, depth) {
      if (depth === k) return [1n, 1n, 1];
      const key = left.join();
      if (cache.has(key)) return cache.get(key);
      let lower = null,
        upper = null,
        total = 0;
      next: for (const { row, a, b } of bySize.get(sizes[depth])) {
        for (let i = 0; i < 6; i++) if (row[i] > left[i]) continue next;
        const rest = left.map((m, i) => m - row[i]);
        const [l, h, num] = solve(rest, depth + 1);
        total += num;
        if (lower === null || l * a < lower) lower = l * a;
        if (upper === null || h * b < upper) upper = h * b;
      }
      assert(lower !== null && upper !== null && total > 0);
      cache.set(key, [lower, upper, total]);
      return cache.get(key);
    }
    const [lo, hi, total] = solve(counts, 0);
    const optimum = rounded(lo, high);
    assert.equal(optimum, rounded(hi, low));
    assert.equal(total, [27185, 20028399, 27194730][sample]);
    const original = article?.tests[sample];
    if (original) {
      assert.deepEqual(original.counts, counts);
      assert.equal(original.allocations, total);
      assert.equal(original.patterns, patterns.size);
      assert.equal(original.cost, optimum);
      assert.equal(original.n, n);
      assert.equal(original.k, k);
    }
    const locations = counts.flatMap((m, i) => Array(m).fill(i));
    let listed;
    for (let plan = 1; plan <= 3; plan++) {
      const state = view("manyreal", plan, sample);
      const values = state.table.flat();
      assert.deepEqual(values.slice(0, 6), [
        String(n),
        String(k),
        sizes.join(", "),
        grouped(total),
        grouped(patterns.size),
        counts.join(" "),
      ]);
      const rows = values.slice(6, 6 + k).map((s) => s.split(" ").map(Number));
      assert(values.slice(6 + k, 12).every((s) => s === "Unused"));
      assert(rows.every((r, j) => r.length === 6 && r.reduce(add) === sizes[j]));
      assert.deepEqual(
        seq(6).map((i) => rows.map((r) => r[i]).reduce(add)),
        counts,
      );
      if (plan === 1) {
        if (original) assert.deepEqual(rows, original.witness);
        listed = values.slice(-3);
        assert.equal(listed[0], optimum);
      } else {
        const assigned = rows.flatMap((row, i) => row.flatMap((m, j) => Array(m).fill(j)));
        if (plan === 3) assert.deepEqual(assigned, locations);
        else {
          const dealt = sizes.flatMap((size, i) =>
            seq(size).map((j) => locations[i + k * j]),
          );
          assert.deepEqual(assigned, dealt);
        }
        assert.deepEqual(values.slice(-3), listed);
      }
      const bounds = rows.map((r) => patterns.get(r.join()));
      const certified = rounded(bounds.map((x) => x.a).reduce(product), high);
      assert.equal(certified, rounded(bounds.map((x) => x.b).reduce(product), low));
      assert.equal(listed[plan - 1], certified);
      assert.equal(state.number, ["Certified", "Cycling", "Blocks"][plan - 1]);
      assert.equal(state.headline, "K ≈ " + certified);
      const cells = boxes(state.svg).filter((c) => c.cls === "slot" || c.cls === "empty");
      assert.equal(cells.length, 6 * k);
      cells.forEach((cell, i) => {
        const j = Math.floor(i / 6),
          m = rows[j][i % 6],
          x = 62 + 42 * (i % 6),
          y = 46 + j * 25;
        assert.equal(cell.cls, m ? "slot" : "empty");
        near(cell.x + 18, x);
        near(cell.y + 11, y);
        if (m)
          assert(
            state.svg.includes(
              `<text x="${x}" y="${y + 5}" text-anchor="middle" class="ink">${m}</text>`,
            ),
          );
      });
      const chosen = boxes(state.svg).filter((c) => c.cls === "marker");
      assert.equal(chosen.length, 1);
      const power = Math.ceil(Math.log10(Number(listed[2])));
      for (const [i, amount] of listed.entries()) {
        const x = 94 + (100 * Math.log10(Number(amount))) / power,
          y = 267 + 30 * i;
        assert(state.svg.includes(">" + amount + "</text>"));
        if (i === plan - 1) {
          near(chosen[0].x + 5, x);
          near(chosen[0].y + 5, y);
        } else near(dots(state.svg).find((d) => d.y === y).x, x);
      }
    }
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
  controls.first.setAttribute = (attr, v) => {
    assert.equal(attr, "aria-valuetext");
    controls.first.text = v;
  };
  const form = new EventTarget();
  form.hidden = true;
  form.elements = { namedItem: (key) => controls[key] };
  const nodes = {
    form,
    svg: {},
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
      assert.equal(controls.first.text, v.number);
      assert(
        v.svg.startsWith(
          '<title id="' +
            name +
            '-title">' +
            v.title +
            '</title><desc id="' +
            name +
            '-desc">' +
            v.description +
            "</desc>",
        ),
      );
      assert(v.title.length <= 60 && v.description.length > 25);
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
    assert(html.includes('<meta name="citation_publication_date" content="2026/12/31">'));
    assert(html.includes(`<link rel="canonical" href="${host + route}">`));
    assert(html.includes(`<a href="${route + pdf}">Read the preprint (PDF)</a>`));
    assert(html.includes('src="../pqsp-curves/examples.js"'));
    assert(html.includes('href="../pqsp-curves/allocations.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-allocations-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    assert(
      html.includes(
        `<svg viewBox="0 0 356 ${v.height}" role="img" aria-labelledby="${name}-title ${name}-desc">${v.svg}</svg>`,
      ),
    );
    assert(html.includes(`<strong data-readout>${v.headline}</strong>`));
    assert(html.includes(`<p data-note>${v.detail}</p>`));
    if (v.number) assert(html.includes(`data-number="first">${v.number}</span>`));
    if (papers) {
      const assets = papers[name];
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
        const base = papers[key];
        const info = fs.statSync(path.join(base, ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_ALLOCATIONS_REV) assert(commits.has(process.env.PQSP_ALLOCATIONS_REV));
}

function calculation(source) {
  let papers = source;
  if (typeof source === "string") {
    const nested = path.join(source, "problems/parallel-qsp/tradeoffs");
    const dir = fs.existsSync(nested) ? nested : source;
    papers = Object.fromEntries(names.map((key) => [key, path.join(dir, key)]));
  }
  curvesChecks(papers);
  distanceChecks(papers);
  realChecks(papers);
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-allocations-example]");
    const first = panel.locator("[name=first]");
    const second = panel.locator("[name=second]");
    assert(await panel.locator("form").isVisible());
    async function compare(...args) {
      const state = view(name, ...args);
      assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
      assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
      assert.equal(await panel.locator("svg title").textContent(), state.title);
      assert.equal(await panel.locator("svg desc").textContent(), state.description);
      assert.deepEqual(
        await panel.locator("[data-cell]").allTextContents(),
        state.table.flat(),
      );
      if (state.number) {
        assert.equal(await panel.locator("[data-number]").innerText(), state.number);
        assert.equal(await first.getAttribute("aria-valuetext"), state.number);
      }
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
    const probes = {
      curves: [
        [1, 1],
        [2, 2],
        [16, 1],
        [17, 2],
        [23, 1],
        [34, 2],
        [35, 1],
      ],
      distance: settings.distance,
      manyreal: settings.manyreal,
    };
    async function setExample(a, b) {
      await first.fill(String(a));
      await second.selectOption({ value: String(b) });
      await compare(a, b);
    }
    for (const pair of probes[name]) await setExample(...pair);
    const [, b] = probes[name].at(-1);
    const low = Number(await first.getAttribute("min"));
    const high = Number(await first.getAttribute("max"));
    const step = Number(await first.getAttribute("step"));
    await first.press("Home");
    await compare(low, b);
    await first.press("ArrowRight");
    await compare(low + step, b);
    await first.press("End");
    await compare(high, b);
    await setExample(...defaults[name]);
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
  console.log(
    width,
    "px, parallel QSP complex heights, root sorting and real assignments passed",
  );
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-allocations-example]");
    const state = view(name, ...defaults[name]);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
    await panel.locator("summary").click();
    assert(await panel.locator("table").isVisible());
    assert.deepEqual(
      await panel.locator("[data-cell]").allTextContents(),
      state.table.flat(),
    );
  }
};
module.exports = browser;

if (require.main === module) {
  const source = process.argv[2] === "--map" ? JSON.parse(process.argv[3]) : process.argv[2];
  calculation(source);
  console.log(
    "Verified 35 balanced splits, five exact ties, both height tests and all 35 integer trial ceilings.",
  );
  console.log(
    "Verified both cap thresholds, all eight gain products and the three real minima across 47,250,314 labeled assignments.",
  );
  console.log(
    "All 87 settings passed both input and change. Checked static figures, links, tables and live readouts.",
  );
}
