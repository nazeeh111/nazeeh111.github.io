"use strict";

// Run with Node alone, or give the tradeoffs directory as an argument.
// The exported functions fit the existing portfolio browser test suite.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-realroots"));
const root = path.resolve(__dirname, staged ? "atlas" : "../research");
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (name) => fs.readFileSync(name, "utf8");
const { view, mount, contacts } = require(file("realroots", "examples.js"));
const defaults = { realroots: [5, 0], paired: [0, 770], leading: [7, 0] };
const names = Object.keys(defaults);
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const degrees = [4, 8, 16, 32, 64, 128, 512, 770, 772, 1024, 4096];
const settings = {
  realroots: seq(63).flatMap((i) => [
    [i + 2, 0],
    [i + 2, 1],
  ]),
  paired: seq(21).flatMap((i) => degrees.map((q) => [5 * i, q])),
  leading: seq(10).flatMap((i) => seq(5).map((j) => [2 * i - 9, j])),
};
const formatInteger = new Intl.NumberFormat("en-US");
const grouped = (n) => formatInteger.format(BigInt(n));
const readJSON = (papers, key, name) => JSON.parse(read(path.join(papers[key], name)));
const curvePoints = (svg) =>
  Array.from(
    svg.matchAll(/<polyline class="([^"]+)" points="([^"]+)"/g),
    ([, cls, points]) => [cls, points.split(" ").map((s) => s.split(",").map(Number))],
  );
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
function checkMarker(svg, x, y) {
  const found = boxes(svg).filter((b) => b.cls === "marker");
  assert.equal(found.length, 1);
  near(found[0].x + found[0].w / 2, x);
  near(found[0].y + found[0].h / 2, y);
}

const abs = (x) => (x < 0n ? -x : x);
const min = (a, b) => (a < b ? a : b);
const max = (a, b) => (a > b ? a : b);
function floorDiv(a, b) {
  assert(b > 0n);
  return a >= 0n ? a / b : -((-a + b - 1n) / b);
}
const ceilDiv = (a, b) => -floorDiv(-a, b);
const signed = (x) => String(x).replace("-", "−");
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

// Every factor containing the exterior zero has norm one in the paper's
// normalization. Check the left-hand stationary maximum and all decimal
// radicals by integer powers. The curve check is for the illustration.
function realChecks(papers) {
  const S = 2000000n;
  function power(value, radicand, index) {
    const z = 2n * micros(value),
      target = radicand * S ** index;
    assert((z - 1n) ** index < target && (z + 1n) ** index > target, value);
  }
  for (const [degree, holder] of settings.realroots) {
    const state = view("realroots", degree, holder);
    const row = state.table.flat();
    const n = BigInt(degree),
      lengths = [Number((n + 1n) / 2n), Number(n / 2n)];
    const m = BigInt(lengths[1 - holder]);
    assert.deepEqual(row.slice(0, 2), [String(n), holder ? "G" : "F"]);
    assert.equal(row[4], String(m));
    assert(n <= 2n ** (n - 1n));
    // Substitute B <= 2 in B/(1+B), and (1+B)/B <= 2 elsewhere.
    assert(
      2n * (n ** 3n + 2n) ** n * (n - 1n) ** (n - 1n) < 3n * (n ** 3n) ** n * n ** (n - 1n),
    );
    const exterior = 2n * micros(row[2]);
    assert(abs(exterior * n ** 3n + S * (n ** 3n + 2n)) < n ** 3n);
    const p = 2n * micros(row[3]);
    const below = (x) => (S + x) ** (n - 1n) < n * (S - x) ** (n - 1n);
    assert(below(p - 1n) && !below(p + 1n));
    power(row[5], n ** m, n - 1n);
    power(row[6], n ** (n / 2n), n - 1n);
    power(row[7], n, 2n);
    assert.equal(state.headline, "Cost K ≈ " + row[5]);
    assert.equal(state.number, String(n));
    const special = boxes(state.svg).filter((e) => e.cls === "warm" && e.y > 20);
    const dotsShown = dots(state.svg).filter((e) => e.cls === "root" && e.y > 20);
    assert.equal(special.length, 1);
    assert.equal(special[0].y + special[0].h / 2, 43 + 31 * holder);
    for (let j = 0; j < 2; j++)
      assert.equal(
        dotsShown.filter((e) => e.y === 43 + 31 * j).length + Number(j === holder),
        lengths[j],
      );
    // Reconstruct magnitudes directly as products of distances on [-1,1].
    const b = Math.exp(Math.log(degree) / (degree - 1));
    const z = (b - 1) / (b + 1),
      u = -1 - 2 / degree ** 3;
    const samples = seq(161)
      .map((i) => i / 80 - 1)
      .concat(z)
      .sort((x, y) => x - y);
    const curves = curvePoints(state.svg);
    assert.deepEqual(
      curves.map(([cls]) => cls),
      ["trace", "second"],
    );
    for (const [j, [, points]] of curves.entries()) {
      const peak = j === holder ? 1 : -1;
      assert.equal(points.length, samples.length);
      for (const [i, x] of samples.entries()) {
        const v =
          Math.abs((x - z) / (peak - z)) ** (lengths[j] - Number(j === holder)) *
          (j === holder ? (x - u) / (peak - u) : 1);
        near(points[i][0], 187 + 151 * x);
        near(points[i][1], 250 - 110 * v);
      }
    }
  }
  if (papers) {
    const source = read(path.join(papers.realroots, "checks.tex"));
    assert(
      source.includes("9\\,556") &&
        source.includes("2.93\\cdot 10^3") &&
        source.includes("294"),
    );
  }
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
const minus = ([x, y], [a, b]) => [x - b, y - a];
const plus = ([x, y], [a, b]) => [x + a, y + b];
const scale = ([x, y], a, b = 1n) => [floorDiv(x * a, b), ceilDiv(y * a, b)];
function asDecimal([lo, hi], places = 6) {
  const round = (x) => floorDiv(2n * 10n ** BigInt(places) * x + UNIT, 2n * UNIT);
  assert.equal(round(lo), round(hi), "ambiguous rounding");
  return decimal(round(lo), places);
}

// The interval endpoints below are exact integers in units of 10^-11.
// Check the parameter bracket, the better plan and the entire mixture.
const parameters = [
  [78028437262, 78028437266],
  [76661809448, 76661809452],
  [75533163528, 75533163532],
  [74744271483, 74744271487],
  [74234372738, 74234372742],
  [73920256383, 73920256387],
  [73624275489, 73624275493],
  [73583544076, 73583544080],
  [73583326294, 73583326298],
  [73562199675, 73562199679],
  [73507935742, 73507935746],
];
function pairedChecks(papers) {
  const article = papers ? readJSON(papers, "paired", "cases/laws.json") : null;
  const S = 10n ** 11n,
    h2 = (S / 5n) ** 2n;
  if (article) {
    assert.equal(article.a_scale, Number(S));
    assert.equal(article.rows.length, degrees.length);
  }
  for (const [i, degree] of degrees.entries()) {
    const q = BigInt(degree),
      [a, b] = parameters[i].map(BigInt);
    const hi = (v) => (S + v) ** 2n + h2,
      lo = (v) => (S - v) ** 2n + h2;
    // (Q(0)/Q(1))^(2q-1) straddles q². The two ordinary positions
    // have heights 1/5. Their log imbalance increases on the bracket.
    const lower = (v) =>
      (v * v + h2) ** (4n * q - 2n) < q * q * (hi(v) * lo(v)) ** (2n * q - 1n);
    assert(0n < 50n * a * a - 27n * S * S && 50n * b * b < 37n * S * S);
    assert(a < b && b < S && lower(a) && !lower(b));
    const H = scale(logInt(q), q, 2n * (2n * q - 1n));
    const J = scale(
      [minus(logInt(hi(a)), logInt(lo(a)))[0], minus(logInt(hi(b)), logInt(lo(b)))[1]],
      1n,
      4n,
    );
    const c02 = scale(H, 3n, 4n),
      c01 = scale(plus(H, J), 1n, 2n);
    const early = degree <= 770;
    assert(early ? c02[1] < c01[0] : c01[1] < c02[0]);
    const best = early ? c02 : c01;
    if (article) {
      const row = article.rows[i];
      assert.equal(row.degree, degree);
      assert.deepEqual(row.a_units, parameters[i]);
      assert.equal(row.counts, early ? "0,2" : "0,1");
      assert.equal(row.interior, asDecimal(best));
      assert.equal(row.endpoint, asDecimal(scale(logInt(2n * q), q, 2n * (2n * q - 1n))));
    }
    for (let share = 0; share <= 100; share += 5) {
      const state = view("paired", share, degree);
      const p = BigInt(share);
      const mixed = scale(plus(scale(c02, 100n - p), scale(c01, p)), 1n, 100n);
      const counts = [3 * (100 - share) + 2 * share, 2 * share, 100 - share];
      assert.equal(counts[0] + counts[1] + counts[2], 400);
      assert.equal(counts[1] + 2 * counts[2], 200);
      const percentages = counts.map((x) => String(x / 4) + "%");
      assert.equal(state.headline, "Log cost ≈ " + asDecimal(mixed));
      assert.equal(state.number, share + "%");
      assert.deepEqual(state.table.flat(), [
        grouped(q),
        share + "%",
        ...percentages,
        "1/2",
        asDecimal(c02),
        asDecimal(c01),
        asDecimal(best),
      ]);
      assert(state.detail.includes(early ? "0 or 2" : "0 or 1"));
      if (share === (early ? 0 : 100)) assert(state.detail.includes("is optimal"));
      else {
        const gap = minus(mixed, best);
        assert(gap[0] > 0n);
        const digits = gap[1] * 100000n < UNIT ? 8 : 6;
        const display = asDecimal(gap, digits);
        assert(micros(display) > 0n && state.detail.includes(display));
      }
      const widths = boxes(state.svg).filter((e) => e.cls === "cold");
      assert.equal(widths.length, counts.filter((n) => n).length);
      for (const [idx, n] of counts.entries()) {
        if (!n) continue;
        const bar = widths.find((e) => e.y === 36 + 30 * idx);
        near(bar.w, (198 * n) / 400);
      }
      checkMarker(
        state.svg,
        63 + 2.3 * share,
        early ? 236 - 0.65 * share : 171 + 0.65 * share,
      );
      for (const cost of [c02, c01])
        assert(state.svg.includes(">" + asDecimal(cost) + "</text>"));
    }
  }
}
// Independent interval verification for the million-degree example.
// Scale x and every root by GRID. The omitted common factor cancels in K.
const N = 1048576n,
  M = 16384n,
  HALF = N / 2n,
  SITE = 10n ** 10n,
  REFINE = 2n ** 26n;
const GRID = N * SITE * REFINE;
const roots = [
  -(N + 1n) * SITE,
  -N * SITE + 46268845690500n,
  -25981280393n,
  N * SITE - 46271889908315n,
  (N + 1n) * SITE,
].map((x) => x * REFINE);
const full = [1n, M, N - 2n * M - 3n, M + 1n, 1n];
const opposite = (row) => row.map((x, i) => full[i] - x);
const sum = (row) => row.reduce((a, b) => a + b, 0n);
function logPeak(counts, sites = roots, grid = GRID) {
  const present = seq(sites.length).filter((i) => counts[i] > 0n);
  // The log derivative is decreasing between consecutive roots. Keep an
  // interval of one integer grid unit at every possible interior maximum.
  const cuts = [
    -grid,
    ...sites
      .filter((r, i) => counts[i] && r > -grid && r < grid)
      .sort((a, b) => (a < b ? -1 : 1)),
    grid,
  ];
  const cells = [
    [-grid, -grid],
    [grid, grid],
  ];
  for (let j = 1; j < cuts.length; j++) {
    let a = cuts[j - 1],
      b = cuts[j];
    while (b - a > 1n) {
      const t = a + (b - a) / 2n;
      let top = 0n,
        bottom = 1n;
      for (const i of present) {
        const distance = t - sites[i];
        top = top * distance + counts[i] * bottom;
        bottom *= distance;
      }
      assert(bottom !== 0n);
      if (top > 0n === bottom > 0n && top !== 0n) a = t;
      else b = t;
    }
    cells.push([a, b]);
  }
  let low = null,
    high = null;
  for (const [a, b] of cells) {
    const t = present.some((i) => a === sites[i]) ? b : a;
    let lo = 0n,
      hi = 0n;
    for (const i of present) {
      const d = abs(t - sites[i]);
      lo += counts[i] * logInt(d)[0];
      hi += counts[i] * logInt(max(abs(a - sites[i]), abs(b - sites[i])))[1];
    }
    low = low === null ? lo : max(low, lo);
    high = high === null ? hi : max(high, hi);
  }
  return { bounds: [low, high], cells };
}

// Fix the left exterior zero in G. The other free counts are u near
// the left end, v near the right end, and r at the right exterior point.
// For each pair of probes, log |F(x) G(y)| lower-bounds the log product
// of the maxima. Intersect the sixteen necessary inequalities in v.
function isolateOptimum(incumbent, ceiling, product) {
  const probes = [-GRID, GRID, product.cells[3][0], product.cells[4][0]];
  assert.equal(new Set(probes).size, 4);
  const local = probes.map((p) => roots.map((t) => logInt(abs(p - t))[0]));
  const survivors = [];
  for (const r of [0n, 1n]) {
    const cuts = [];
    for (const x of local)
      for (const y of local) {
        const difference = x.map((a, i) => a - y[i]);
        const offset =
          sum(y.map((v, i) => full[i] * v)) +
          HALF * difference[2] +
          r * (difference[4] - difference[2]);
        cuts.push([
          difference[1] - difference[2],
          difference[3] - difference[2],
          ceiling - offset,
        ]);
      }
    for (let u = 0n; u <= M; u++) {
      let lo = 0n,
        hi = M + 1n;
      for (const [m, n, b] of cuts) {
        const rhs = b - m * u;
        if (n > 0n) hi = min(hi, floorDiv(rhs, n));
        else if (n < 0n) lo = max(lo, ceilDiv(-rhs, -n));
        else if (rhs < 0n) hi = -1n;
        if (lo > hi) break;
      }
      if (lo <= hi) {
        assert.equal(lo, hi, "did not isolate the right count");
        survivors.push([0n, u, HALF - r - u - lo, lo, r]);
      }
    }
  }
  assert.equal(2n * (M + 1n) * (M + 2n), 536969220n);
  assert.deepEqual(survivors, [incumbent]);
}

function leadingChecks(papers) {
  const product = logPeak(full);
  const amounts = [];
  const placements = ["G G", "G F", "F G", "F F"];
  let winner = null;
  for (let difference = -9; difference <= 9; difference += 2) {
    const costs = [];
    for (let k = 0; k < 4; k++) {
      const state = view("leading", difference, k + 1);
      const rows = state.table.map((pair) => pair.map((n) => BigInt(n.replaceAll(",", ""))));
      const first = rows.slice(0, 5).map(([x]) => x);
      const second = rows.slice(0, 5).map(([, y]) => y);
      assert.deepEqual(
        first.map((v, i) => v + second[i]),
        full,
      );
      assert.deepEqual(rows.at(-1), [HALF, HALF]);
      assert.equal(sum(first), HALF);
      assert.equal(sum(second), HALF);
      assert.equal(sum(first.slice(0, 2)) - sum(second.slice(0, 2)), BigInt(difference));
      assert.equal(sum(first.slice(-2)) - sum(second.slice(-2)), BigInt(difference - 1));
      assert.equal(2n * first[0] + first[4], BigInt(k));
      assert(first.every((v) => v >= 0n) && second.every((v) => v >= 0n));
      const score = plus(logPeak(first).bounds, logPeak(second).bounds);
      const scaled = minus(minus(score, product.bounds), logInt(1024n));
      const [left, right] = state.detail.match(/\d+\.\d{7}/g);
      const a = micros(left),
        b = micros(right);
      assert.equal(b, a + 1n);
      assert(minus(logInt(a), logInt(10000000n))[1] <= scaled[0]);
      assert(minus(logInt(b), logInt(10000000n))[0] > scaled[1]);
      assert.equal(state.headline, "K / √n ≈ " + decimal((a + 50n) / 100n, 5));
      assert.equal(state.number, signed(difference));
      assert(
        state.description.includes(
          "exterior roots go to " + placements[k].replace(" ", " and "),
        ),
      );
      if (!winner || a < winner.a) winner = { a, first, ceiling: score[1] };
      costs.push(a);
    }
    amounts.push(costs);
    const best = costs.reduce(min);
    const placement = costs.indexOf(best);
    assert.equal(costs.filter((v) => v === best).length, 1);
    assert.deepEqual(
      view("leading", difference, 0),
      view("leading", difference, placement + 1),
    );
  }
  for (const [d, selected] of settings.leading) {
    const state = view("leading", d, selected);
    const index = (d + 9) / 2;
    const costs = amounts[index];
    const j = selected ? selected - 1 : costs.indexOf(costs.reduce(min));
    const bars = boxes(state.svg).filter((e) => e.cls === "cold" || e.cls === "other");
    assert.equal(bars.length, 10);
    for (const [i, bar] of bars.entries()) {
      const h = (360 * Number(amounts[i].reduce(min))) / 1e7;
      near(bar.h, h);
      near(bar.y, 126 - h);
      near(bar.x, 47 + 31 * i);
      assert.equal(bar.cls, i === index ? "cold" : "other");
    }
    const unselected = dots(state.svg).filter((e) => e.cls === "cold");
    assert.equal(unselected.length, 3);
    for (const [p, v] of costs.entries()) {
      const x = 88 + 30 * (Math.log10(Number(v)) - 5),
        y = 223 + 27 * p;
      if (p === j) checkMarker(state.svg, x, y);
      else near(unselected.find((e) => e.y === y).x, x);
      assert(state.svg.includes(">" + decimal((v + 50n) / 100n, 5) + "</text>"));
    }
  }
  assert.equal(amounts[5].reduce(min), 2129474n);
  assert.equal(winner.a, 207719n);
  assert(10n * (winner.a + 1n) < amounts[5].reduce(min));
  assert.deepEqual(winner.first, [0n, 8196n, 507896n, 8196n, 0n]);
  isolateOptimum(winner.first, winner.ceiling, product);
  if (papers) {
    const text = read(path.join(papers.leading, "verification.tex"))
      .replaceAll("{,}", "")
      .replaceAll(",", "")
      .replaceAll("\\", "");
    for (const field of [
      "536969220",
      "0.0207719",
      "0.0207720",
      "0.2129474",
      "0.2129475",
      "4626.8845690500",
      "4627.1889908315",
      "2.5981280393",
    ])
      assert(text.includes(field), field);
  }
}

// Each root is an integer multiple of 2^-88. These are the six rounded
// inputs and the separate four-site example from software/contacts.py.
// Check all four allocations up to exchanging F and G for each input.
const contactInputs = [
  [
    32,
    [
      -307886928498901572063504559n,
      -293842102329491129876487982n,
      307691676686421414944868182n,
      22551708233560463938721174n,
    ],
  ],
  [
    106,
    [
      -309037510166894643805873203n,
      -305038360061150188455553446n,
      308683245535687740964298709n,
      8279614106396054815229601n,
    ],
  ],
  [
    128,
    [
      -309116568024447132949491377n,
      -305819930142412012979204067n,
      309012646162551317347028036n,
      7172268193344186962848388n,
    ],
  ],
  [
    512,
    [
      -309395099396576250173095899n,
      -308587112586111352720816331n,
      309364976541797256087225311n,
      2199814178944716582073712n,
    ],
  ],
  [
    1024,
    [
      -309440260640786462169431727n,
      -309037828627058670912136462n,
      309424798565814015063018947n,
      1203381502350320502783218n,
    ],
  ],
  [
    2048,
    [
      -309462690356118574649583665n,
      -309261897803404891624649339n,
      309454850514465021886018820n,
      653707369665439799488667n,
    ],
  ],
  [
    1048576,
    [
      -309484966350433190329385674n,
      -309484575132735369178906331n,
      309484950792182990299163734n,
      2196543608968181440835n,
    ],
  ],
];
function contactChecks(papers) {
  const chart = contacts();
  const page = read(file("leading", "index.html"));
  const paper = papers ? read(path.join(papers.leading, "verification.tex")) : null;
  assert.equal(chart.rows.length, 7);
  assert(
    page.includes(
      '<svg viewBox="0 0 356 281" role="img" aria-labelledby="contacts-title contacts-desc">' +
        chart.svg +
        "</svg>",
    ),
  );
  const marks = dots(chart.svg).filter((p) => p.cls === "cold");
  assert.equal(marks.length, 6);
  for (const [idx, [n, sites]] of contactInputs.entries()) {
    const grid = 1n << 88n;
    assert.equal(new Set(sites).size, 4);
    assert(sites.every((x) => abs(x) < grid));
    const all = [1n, 1n, 1n, BigInt(n - 3)];
    const total = logPeak(all, sites, grid).bounds;
    const scores = [];
    for (const a of [0n, 1n])
      for (const b of [0n, 1n]) {
        const F = [0n, a, b, BigInt(n / 2) - a - b],
          G = all.map((u, i) => u - F[i]);
        const numerator = plus(
          logPeak(F, sites, grid).bounds,
          logPeak(G, sites, grid).bounds,
        );
        scores.push(minus(minus(numerator, total), scale(logInt(BigInt(n)), 1n, 2n)));
      }
    scores.sort((a, b) => (a[0] < b[0] ? -1 : 1));
    assert(scores.slice(1).every(([lo]) => lo > scores[0][1]));
    const [d, lower, upper] = chart.rows[idx],
      a = micros(lower),
      b = micros(upper);
    assert.equal(d, grouped(n));
    assert.equal(b, a + 1n);
    assert(minus(logInt(a), logInt(10000000n))[1] <= scores[0][0]);
    assert(minus(logInt(b), logInt(10000000n))[0] > scores[0][1]);
    assert(
      page.includes(
        '<tr><th scope="row">' + d + "</th><td>" + lower + "</td><td>" + upper + "</td></tr>",
      ),
    );
    const x = 66 + 17.6 * (Math.log2(n) - 5),
      y = 193 - 400 * (Number(lower) - 3.5);
    if (n === 106) checkMarker(chart.svg, x, y);
    else {
      const mark = marks.find((m) => Math.abs(x - m.x) < 0.01);
      assert(mark);
      near(mark.y, y);
    }
    if (paper) assert(paper.includes(lower));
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
    assert(html.includes('src="../pqsp-realroots/examples.js"'));
    assert(html.includes('href="../pqsp-realroots/splits.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-splits-example`));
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
  if (process.env.PQSP_SPLITS_REV) assert(commits.has(process.env.PQSP_SPLITS_REV));
}

function calculation(source) {
  const papers =
    typeof source === "string"
      ? Object.fromEntries(names.map((key) => [key, path.join(source, key)]))
      : source;
  realChecks(papers);
  pairedChecks(papers);
  leadingChecks(papers);
  contactChecks(papers);
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-splits-example]");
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
    const probes = {
      realroots: [
        [2, 0],
        [5, 1],
        [6, 1],
        [31, 0],
        [32, 1],
        [63, 1],
        [64, 0],
      ],
      paired: [
        [0, 4],
        [45, 128],
        [100, 512],
        [0, 770],
        [50, 770],
        [100, 770],
        [0, 772],
        [5, 772],
        [100, 772],
        [50, 1024],
        [80, 4096],
      ],
      leading: [
        [-9, 1],
        [-7, 2],
        [-3, 3],
        [-1, 4],
        [1, 0],
        [3, 1],
        [5, 2],
        [7, 3],
        [7, 4],
        [9, 0],
      ],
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
    if (name === "leading") {
      const contact = page.locator("#contacts");
      assert(await contact.locator("svg").isVisible());
      await contact.locator("summary").press("Enter");
      assert.equal(await contact.locator("tbody tr:visible").count(), 7);
      assert.deepEqual(
        await contact.locator("tbody tr > *").allTextContents(),
        contacts().rows.flat(),
      );
      const clipped = await contact.locator("svg").evaluate((svg) =>
        Array.from(svg.querySelectorAll("text")).some((t) => {
          const b = t.getBBox(),
            frame = svg.viewBox.baseVal;
          return (
            b.x < 0 || b.y < 0 || b.x + b.width > frame.width || b.y + b.height > frame.height
          );
        }),
      );
      assert(!clipped);
      await noOverflow();
      await contact.locator("summary").press("Enter");
    }
    if (process.env.PAPER_SCREENS) {
      await panel.screenshot({
        path: path.join(process.env.PAPER_SCREENS, `pqsp-${name}-${width}.png`),
      });
    }
  }
  console.log(
    width,
    "px, parallel QSP real roots, endpoint plans and count transfers passed",
  );
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-splits-example]");
    const state = view(name, ...defaults[name]);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
    if (name === "leading") {
      const contact = page.locator("#contacts");
      assert(await contact.locator("svg").isVisible());
      await contact.locator("summary").click();
      assert.equal(await contact.locator("tbody tr:visible").count(), 7);
    }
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
    "Checked 126 real-root assignments, 231 mixtures, 50 transfer settings and all 407 controls with both input and change.",
  );
  console.log(
    "Verified 7 four-site minima, 40 five-site cost intervals and a unique surviving split among 536,969,220 allocations up to exchange.",
  );
}
