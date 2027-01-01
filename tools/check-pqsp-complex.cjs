"use strict";

// Standalone tests use only Node. The two browser hooks fit tools/browse.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const revision = "b53ab2c03c421d3f387a01065983f393c4e80ebb";
const pdfHash = {
  compression: "9fe2fc0e4495474f9674e5ddc79086db618d708c5df117200bae214ade7ef23d",
  displaced: "f30b0058e044ba5284a108f35f4fd621d1e240a2122d0f7248f94f2c6bfa9d9e",
};
const path = require("node:path");
const top =
  path.basename(__dirname) === "tools" ? path.dirname(__dirname) : __dirname;
const base = path.join(
  top,
  fs.existsSync(path.join(top, "atlas/pqsp-compression"))
    ? "atlas"
    : "research",
);
const file = (key, name) => path.join(base, "pqsp-" + key, name);
const read = (f) => fs.readFileSync(f, "utf8");
const { view, mount, cases, profiles, capView, mountCap } = require(
  file("compression", "examples.js"),
);
const names = ["compression", "displaced"];
const title = {
  compression: "Distant zeros and endpoint clearance in balanced polynomial factorization",
  displaced:
    "A local count condition for balanced factors with displaced complex zeros",
};
const witnesses = [
  [986, 14, 35],
  [986, 13, 40],
  [986, 15, 40],
  [987, 14, 40],
  [1971, 14, 40],
];
const probes = [
  [160, 2],
  [157, 1],
  [128, 1],
  [1024, 1024],
  [0, 16],
];
const config = {
  compression: { a: 5, start: 32, lo: 0, hi: 128, step: 1, height: 342 },
  displaced: { a: 5, start: 10, lo: 0, hi: 38, step: 1, height: 347 },
};
const points = (n) => Array.from({ length: n }, (_, i) => i);
const format = (n) => n.toLocaleString("en-US");
function fraction(n, d) {
  for (let t = d; t >= 1; t--)
    if (n % t === 0 && d % t === 0) {
      return (
        (n < 0 ? "−" : "") +
        String(Math.abs(n) / t) +
        (d === t ? "" : "/" + String(d / t))
      );
    }
}
function near(a, b) {
  assert(Math.abs(+a - b) <= 0.005001, "Misplaced point " + a + " vs " + b);
}
function coordinates(s) {
  return Array.from(
    s.matchAll(/<polyline class="(\w+)" points="([^"]+)"\/>/g),
    ([, cls, pts]) => [
      cls,
      pts.split(" ").map((pair) => pair.split(",").map(Number)),
    ],
  );
}

// Bound the squared magnitude at all 129 positions by interval arithmetic.
// Every operation below rounds outwards on a dyadic grid. Using squares
// lets the test avoid roots of floating point numbers.
const U = 1n << 100n;
const ceil = (n, d) => (n + d - 1n) / d;
function times([a, b], [c, d]) {
  return [(a * c) / U, ceil(b * d, U)];
}
function power(v, t) {
  let a = [U, U];
  while (t) {
    if (t & 1) a = times(a, v);
    v = times(v, v);
    t >>= 1;
  }
  return a;
}
const sq = (x) => x * x;
function ratio([a, b], [c, d]) {
  return [(U * a) / d, ceil(U * b, c)];
}
function certifiedCompression(index) {
  const rec = cases.compression[index];
  const [n, R, bits] = witnesses[index];
  const t = n - 1,
    d = n >> 1,
    left = t - d;
  assert.deepEqual([rec.degree, rec.height, rec.bits], [n, R, bits]);
  assert.deepEqual(rec.marked_factor, { minus_one: 1, shifted: left });
  assert.deepEqual(rec.other_factor, { minus_one: 0, shifted: d });
  assert.deepEqual(rec.cost.power, [d, t]);
  const [p, s] = rec.cost.base;
  assert(p > 0 && s > 0 && p * (1 + R * R) === t * s && t >= 4 * (1 + R * R));
  const [A, B] = rec.a_numerators.map(BigInt);
  const grid = 1n << BigInt(bits),
    H = sq(grid * BigInt(R));
  assert(B === A + 1n && A > 0n && B < grid);
  // Compare the original calibration by cross multiplication. This differs
  // from the positive logarithm series used to construct the certificate.
  const side = (a) =>
    (H + sq(grid + a)) ** BigInt(t) * sq(BigInt(s)) -
    (H + sq(grid - a)) ** BigInt(t) * sq(BigInt(p));
  assert(side(A) < 0n && side(B) > 0n, "calibration");
  const first = view("compression", index, 0);
  const decimal = BigInt(
    first.headline.match(/≈ ([\d.]+)$/)[1].replace(".", ""),
  );
  const target = BigInt(p) ** BigInt(d) * 2000000n ** BigInt(t);
  const value = (u) => BigInt(s) ** BigInt(d) * u ** BigInt(t);
  assert(
    value(2n * decimal - 1n) < target && target < value(2n * decimal + 1n),
    "rounded cost",
  );
  const xpower =
    (s === 1 ? String(p) : "(" + p + "/" + s + ")") + "^(" + d + "/" + t + ")";
  assert.deepEqual(
    first.table.map((row) => row[1]),
    [
      format(n),
      String(R),
      format(n - d),
      format(d),
      xpower,
      String(A),
      String(B),
      "2^" + bits,
    ],
  );
  const xyz = coordinates(first.svg);
  assert.deepEqual(
    xyz.map((r) => [r[0], r[1].length]),
    [
      ["trace", 129],
      ["other", 129],
      ["full", 129],
    ],
  );
  function Hbox(x) {
    const a = H + sq(x - A),
      b = H + sq(x - B);
    return [x >= A && x <= B ? H : a < b ? a : b, a > b ? a : b];
  }
  const endpoints = [Hbox(grid), Hbox(-grid)];
  const ys = profiles[index];
  assert.equal(ys.length, 129);
  for (let j = 0; j <= 128; j++) {
    const v = view("compression", index, j);
    assert.equal(v.number, fraction(j - 64, 64));
    assert.equal(v.headline, first.headline);
    assert(
      v.note.includes(format(left) + " go with") &&
        v.note.includes(format(d) + " form the other"),
    );
    const Hx = Hbox((grid * BigInt(j - 64)) / 64n);
    const m = (U * sq(BigInt(j))) / 16384n;
    const E = ratio(Hx, endpoints[0]),
      F = ratio(Hx, endpoints[1]);
    const raw = [
      times([m, m], power(E, left)),
      power(F, d),
      times([m, m], power(E, t)),
    ];
    for (const [k, [lo, hi]] of raw.entries()) {
      const num = ys[j][k];
      assert(num >= 0 && num < 1 + 1e-10);
      const display = num.toFixed(5);
      const y = BigInt(display.replace(".", ""));
      assert(
        y === 0n || sq(2n * y - 1n) * U <= lo * sq(200000n),
        "lower rounding",
      );
      assert(hi * sq(200000n) < sq(2n * y + 1n) * U, "upper rounding");
      const fine = BigInt(Math.round(num * 1e8));
      assert(fine === 0n || sq(fine - 1n) * U <= lo * sq(100000000n));
      assert(hi * sq(100000000n) <= sq(fine + 1n) * U, "drawing value");
      const [u, w] = xyz[k][1][j];
      near(u, 39 + 2.33 * j);
      near(w, (k === 2 ? 289 : 135) - 85 * num);
      assert(v.detail.includes(display) && v.description.includes(display));
    }
    const dots = [
      ...v.svg.matchAll(
        /<circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" class="(marker|point)"\/>/g,
      ),
    ];
    const square = v.svg.match(
      /<rect x="([\d.]+)" y="([\d.]+)" width="6.8" height="6.8" class="unmarked"\/>/,
    );
    assert.equal(dots.length, 2);
    assert(square);
    for (const [i, el] of [dots[0], square, dots[1]].entries()) {
      near(+el[1] + (i === 1 ? 3.4 : 0), 39 + 2.33 * j);
      near(+el[2] + (i === 1 ? 3.4 : 0), (i === 2 ? 289 : 135) - 85 * ys[j][i]);
    }
    if (j % 32 === 0) assert.deepEqual(coordinates(v.svg), xyz);
  }
  assert.deepEqual(ys[0], [0, 1, 0]);
  assert.equal(ys[128][0], 1);
  assert.equal(ys[128][2], 1);
}
// Independent coefficient-vector proof of the exact global threshold.
// Polynomials in y have ascending coefficients. Compare z powers separately.
function checkThreshold() {
  const add = (a, b) =>
    Array.from(
      { length: Math.max(a.length, b.length) },
      (_, i) => (a[i] || 0n) + (b[i] || 0n),
    );
  const mul = (a, b) => {
    const out = Array(a.length + b.length - 1).fill(0n);
    for (const [i, x] of a.entries())
      for (const [j, y] of b.entries()) out[i + j] += x * y;
    return out;
  };
  const scale = (s, a) => a.map((k) => s * k);
  const r1 = [5n, -2n, 1n],
    r2 = [5120n, -64n, 1n],
    y2 = [0n, 0n, 1n];
  const z0 = add(
    scale(14481n, mul(r1, r2)),
    scale(-6400n, mul(y2, add(r1, r2))),
  );
  const z1 = add(scale(8081n, add(r1, r2)), scale(-12800n, y2));
  const u = [-157n, 1n],
    uu = mul(u, u),
    right = [-80n, 1n];
  const quadratic = add(add(scale(453747n, uu), scale(15274112n, u)), [
    230986740n,
  ]);
  assert.deepEqual(
    z0,
    add(
      add(scale(1681n, mul(uu, uu)), scale(522322n, mul(right, uu))),
      quadratic,
    ),
  );
  assert.deepEqual(
    z1,
    add(add(scale(3362n, uu), scale(522322n, right)), [330947n]),
  );
  assert.equal(14481n - 2n * 6400n, 1681n);
  assert.equal(4n * 453747n * 230986740n - 15274112n ** 2n, 185939663870576n);
  assert.deepEqual(add(r2, scale(-1n, y2)), [5120n, -64n, 0n]);
  assert.equal(5120n, 64n * 80n);
  assert.equal(6400n * 9n, 14400n * 4n);
  assert.deepEqual(cases.displaced[1], {
    x: "157/1024",
    r: "1/1024",
    need: 14481,
    left: 3475689440000,
    right: 240026601,
  });
  const proof = read(file("displaced", "index.html"))
    .split('id="threshold"')[1]
    .split("</section>")[0];
  for (const n of [
    14481, 3475689440000, 240026601, 1681, 522322, 330947, 453747, 15274112,
    230986740, 185939663870576,
  ])
    assert(proof.includes(format(n)), String(n));
  const expected = points(37).map((j) => 12800 + 800 * j);
  expected.splice(3, 0, 14480, 14481);
  assert.deepEqual(cases.supplies, expected);
}
function certifiedDisplaced(index) {
  const [a, b] = probes[index],
    x = BigInt(a),
    r = BigInt(b);
  const rec = cases.displaced[index];
  assert.equal(rec.x, fraction(a, 1024));
  assert.equal(rec.r, fraction(b, 1024));
  // The common factor in the primary count cancels for r>0.
  const denominators = [1n, 32n].map(
    (t) => r * r + (x - t) ** 2n + (2n * t) ** 2n,
  );
  const [u, v] = denominators;
  const num = 6400n * (r * r + x * x) * (u + v),
    den = u * v;
  assert.equal(num * BigInt(rec.right), den * BigInt(rec.left));
  const need = Number(ceil(num, den));
  assert.equal(need, rec.need);
  assert(need <= 14481);
  for (const [i, t] of [1n, 32n].entries()) {
    assert.equal(
      5n * denominators[i] - 4n * (r * r + x * x),
      r * r + (x - 5n * t) ** 2n,
    );
  }
  for (const [slot, m] of cases.supplies.entries()) {
    const state = view("displaced", index, slot);
    assert.equal(state.number, format(m));
    const proved = m >= 14481;
    const disproved = BigInt(m) * den < num;
    assert(!(proved && disproved));
    assert.equal(
      state.headline,
      m >= 38400
        ? "Both checks pass"
        : proved
          ? "Count proved, boxes fail"
          : disproved
            ? "Count disproved at the probe"
            : "This probe passes, another fails",
    );
    assert(state.detail.includes("x = " + rec.x + " and r = " + rec.r));
    assert(state.detail.includes("needs " + format(need)));
    assert.equal(state.table[6][1], m >= 38400 ? "Pass" : "Fail");
    assert.deepEqual(
      state.table.map((row) => row[1]),
      [
        format(m + 2),
        rec.x,
        rec.r,
        format(need),
        disproved ? "Fail" : "Pass",
        proved ? "Pass" : "Fail",
        m >= 38400 ? "Pass" : "Fail",
        format(Math.max(0, 19200 - m)),
      ],
    );
    if (m < 38400)
      assert(state.note.includes(format(38400 - m) + " occurrences"));
    const bars = [
      ...state.svg.matchAll(
        /<rect x="12" y="(\d+)" width="([\d.]+)" height="11" class="cold"\/>/g,
      ),
    ];
    const marks = [
      ...state.svg.matchAll(
        /<line x1="([\d.]+)" y1="(\d+)" x2="([\d.]+)" y2="(\d+)" class="indicator"\/>/g,
      ),
    ];
    assert.equal(bars.length, 4);
    assert.equal(marks.length, 5);
    for (const [i, count] of [need, 14481, 16000, 38400].entries()) {
      near(bars[i][1], 68 + 61 * i);
      near(bars[i][2], (332 * count) / 43200);
      near(marks[i][1], 12 + (332 * m) / 43200);
      near(marks[i][3], 12 + (332 * m) / 43200);
      near(marks[i][2], 62 + 61 * i);
      near(marks[i][4], 85 + 61 * i);
    }
  }
}
const fields = [
  ["number", "number"],
  ["readout", "headline"],
  ["note", "detail"],
  ["explain", "note"],
];
const route = (key) => "/research/pqsp-" + key + "/";
function panelControls(key, html) {
  const { a, start, lo, hi, step } = config[key];
  const selector = html.match(/<select name="first">(.+?)<\/select>/)[1];
  const options = Array.from(
    selector.matchAll(/<option value="(\d+)"( selected)?>([^<]+)<\/option>/g),
  );
  assert.deepEqual(
    options.map((m) => +m[1]),
    points(a),
  );
  assert.deepEqual(
    options.filter((m) => m[2]).map((m) => +m[1]),
    [0],
  );
  const expected =
    key === "compression"
      ? witnesses.map(([n, R]) => "Degree " + format(n) + " · R = " + R)
      : probes.map(
          ([x, r]) =>
            "x = " + fraction(x, 1024) + " · r = " + fraction(r, 1024),
        );
  assert.deepEqual(
    options.map((m) => m[3]),
    expected,
  );
  const range = html.match(
    /<input type="range" name="second" min="(\d+)" max="(\d+)" value="(\d+)" step="(\d+)" aria-label="([^"]+)" aria-valuetext="([^"]+)">/,
  );
  assert.deepEqual(range.slice(1, 5).map(Number), [lo, hi, start, step]);
  const initial = view(key, 0, start);
  assert.equal(range[6], initial.number);
  const cells = Array.from(
    html.matchAll(/<td data-cell="(\d+)">([^<]+)<\/td>/g),
    ([, cell, textContent]) => ({ dataset: { cell }, textContent }),
  );
  assert.deepEqual(
    cells.map((e) => e.textContent),
    initial.table.map((row) => row[1]),
  );
  const form = new EventTarget();
  form.hidden = true;
  const first = { value: "0" },
    second = {
      value: String(start),
      defaultValue: String(start),
      setAttribute(k, v) {
        this[k] = v;
      },
    },
    restore = new EventTarget();
  form.elements = { namedItem: (k) => ({ first, second, restore })[k] };
  const nodes = { form, svg: {} };
  fields.forEach(([f]) => {
    nodes["[data-" + f + "]"] = {};
  });
  mount({
    dataset: { experiment: key },
    querySelector: (q) => nodes[q],
    querySelectorAll: (q) => (q === "[data-cell]" ? cells : []),
  });
  assert(!form.hidden);
  assert(!form.dispatchEvent(new Event("submit", { cancelable: true })));
  function match(i, j) {
    const v = view(key, i, j);
    assert.equal(first.value, String(i));
    assert.equal(second.value, String(j));
    assert.equal(nodes.svg.innerHTML, v.svg);
    assert.equal(second["aria-valuetext"], v.number);
    for (const [attr, prop] of fields)
      assert.equal(nodes["[data-" + attr + "]"].textContent, v[prop]);
    assert.deepEqual(
      cells.map((e) => e.textContent),
      v.table.map((row) => row[1]),
    );
    assert(
      v.svg.startsWith(
        '<title id="' +
          key +
          '-title">' +
          v.title +
          '</title><desc id="' +
          key +
          '-desc">' +
          v.description +
          "</desc>",
      ),
    );
    assert(!/undefined|NaN|Infinity/.test(v.svg));
  }
  match(0, start);
  for (const type of ["input", "change"]) {
    for (let i = 0; i < a; i++) {
      first.value = String(i);
      for (let j = lo; j <= hi; j += step) {
        second.value = String(j);
        form.dispatchEvent(new Event(type));
        match(i, j);
      }
      restore.dispatchEvent(new Event("click"));
      match(0, start);
    }
  }
  for (const [i, j] of [
    [-1, start],
    [a, start],
    [0, lo - 1],
    [0, hi + 1],
    [0, lo + 0.4],
  ])
    assert.throws(() => view(key, i, j), RangeError);
}
function parsePapers(arg) {
  if (!arg) return null;
  if (typeof arg === "object") return arg;
  let base = path.resolve(arg);
  const nested = path.join(base, "problems/parallel-qsp/tradeoffs");
  if (fs.existsSync(nested)) base = nested;
  return Object.fromEntries(names.map((key) => [key, path.join(base, key)]));
}
// Exact comparison for every feasible allocation of the degree-eight
// polynomial. Its unrestricted maximum occurs at x=3/4. The marked
// factor increases throughout [-1,1] when it has at most six copies of 447.
function checkCaps(html) {
  const section = html.split('<section id="cap"')[1].split("</section>")[0];
  const initial = capView(6);
  assert(section.includes('data-cap-example aria-labelledby="cap-name"'));
  assert(section.includes('<form hidden aria-describedby="cap-help">'));
  assert(section.includes('type="range" name="cap" min="4" max="7" value="6" step="1"'));
  assert(section.includes('aria-label="Degree cap" aria-valuetext="At most 6 per factor"'));
  assert(section.includes('<svg viewBox="0 0 356 278" role="img" aria-labelledby="cap-title cap-desc">' + initial.svg + "</svg>"));
  assert(section.includes('<strong data-cap-summary>' + initial.summary + "</strong>"));
  assert(section.includes('<p data-cap-detail>' + initial.detail + "</p>"));
  assert(section.includes('aria-live="polite" aria-atomic="true"'));
  const slider = {
    value: "6",
    defaultValue: "6",
    setAttribute(k, val) { this[k] = val; },
  };
  const reset = new EventTarget(), form = new EventTarget();
  form.hidden = true;
  form.elements = { namedItem: (name) => ({ resetCap: reset, cap: slider })[name] };
  const nodes = { form, svg: {}, "[data-cap-number]": {},
    "[data-cap-summary]": {}, "[data-cap-detail]": {} };
  mountCap({ querySelector: (name) => nodes[name] });
  assert(!form.hidden);
  assert(!form.dispatchEvent(new Event("submit", { cancelable: true })));
  function match(c) {
    const model = capView(c);
    assert.equal(nodes.svg.innerHTML, model.svg);
    assert.equal(nodes["[data-cap-number]"].textContent, String(c));
    assert.equal(nodes["[data-cap-detail]"].textContent, model.detail);
    assert.equal(nodes["[data-cap-summary]"].textContent, model.summary);
    assert.equal(slider["aria-valuetext"], "At most " + c + " per factor");
    assert.equal(slider.value, String(c));
  }
  assert.equal(4 * (447 - 7 * 63), 8 * 3);
  const den = 255n * 1785n ** 7n;
  const rounded = (x, y, digits) => {
    const scale = 10n ** BigInt(digits);
    const m = (2n * x * scale + y) / (2n * y);
    return String(m / scale) + "." + String(m % scale).padStart(digits, "0");
  };
  let previous;
  const expectedBars = [];
  for (let c = 4; c <= 7; c++) {
    let best;
    for (let d = 8 - c; d <= c; d++) {
      assert(446 > 64 * (7 - d));
      const num = 4n ** 8n * 64n * 446n ** BigInt(7 - d) * 448n ** BigInt(d);
      if (!best || num < best.num) best = { d, num };
    }
    assert.equal(best.d, 8 - c);
    const v = capView(c);
    const p = best.num;
    if (previous) assert.equal(448n * p, 446n * previous);
    previous = p;
    const cost = rounded(p, den, 6);
    const mult = rounded(p ** 4n, den ** 4n, 4);
    const pct = rounded(100n * (p ** 4n - den ** 4n), den ** 4n, 2);
    expectedBars.push([pct, 191 * 100 * (Number(p ** 4n) / Number(den ** 4n) - 1) / 8]);
    assert.equal(v.summary, "Degrees " + c + " and " + (8 - c) + " · cost " + cost);
    assert(v.detail.includes("takes " + (c - 1) + " of the seven"));
    assert(v.detail.includes("is " + mult + ", about " + pct + "% above one."));
    assert(v.description.includes(v.detail));
    assert(section.includes('<th scope="row">' + c + "</th><td>" + c + " + " +
      (8 - c) + "</td><td>" + cost + "</td><td>" + mult + "</td>"));
    const tiles = [...v.svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" text-anchor="middle" class="cap-tile">([^<]+)<\/text>/g)];
    assert.equal(tiles.length, 8);
    assert.equal(tiles[0][3], "−63");
    for (const [j, tile] of tiles.entries()) {
      assert.equal(tile[3], j === 0 ? "−63" : "447");
      near(tile[1], 31 + 48 * (j < c ? j : j - c));
      near(tile[2], j < c ? 42.5 : 102.5);
    }
    assert(!/NaN|undefined|Infinity/.test(v.svg));
    assert(v.svg.includes('<rect x="4" y="' + (152 + 31 * (c - 4)) +
      '" width="348" height="26" class="cap-active"/>'));
    for (const type of ["input", "change"]) {
      slider.value = String(c);
      form.dispatchEvent(new Event(type));
      match(c);
      reset.dispatchEvent(new Event("click"));
      match(6);
    }
  }
  for (let c = 4; c <= 7; c++) {
    const { svg } = capView(c);
    const bars = [...svg.matchAll(/<rect x="73" y="(\d+)" width="([\d.]+)" height="12" class="(warm|cold)"\/>/g)];
    assert.equal(bars.length, 4);
    for (const [i, [pct, w]] of expectedBars.entries()) {
      assert(svg.includes(">" + pct + "%</text>"));
      near(bars[i][1], 159 + 31 * i);
      near(bars[i][2], w);
      assert.equal(bars[i][3], c === i + 4 ? "warm" : "cold");
    }
  }
  for (const invalid of [0, 3, 8, 5.1, NaN, "6", null])
    assert.throws(() => capView(invalid), RangeError);
}
function staticPages(papers) {
  const revs = new Set();
  const host = "https://nazeeh111.github.io";
  for (const [i, key] of names.entries()) {
    const cfg = config[key],
      def = view(key, 0, cfg.start);
    const html = read(file(key, "index.html"));
    const pdf = key + ".pdf";
    const metadata = path.join(base, "links.json");
    if (fs.existsSync(metadata) && path.basename(base) === "atlas") {
      const meta = JSON.parse(read(metadata))[key];
      assert.equal(meta.title, title[key]);
      assert(html.includes('<meta name="description" content="' + meta.blurb + '">'));
      for (const [to, caption] of meta.links)
        assert(html.includes('<a href="' + to + '">' + caption + "</a>"));
    }
    assert(!/optimal exponent (?:for|of) (?:all|unrestricted) complex (?:zeros|roots) open|Neither paper settles/.test(html));
    assert(html.includes("<title>" + title[key] + "</title>"));
    assert(html.includes('rel="canonical" href="' + host + route(key) + '"'));
    const pages = Array.from(html.matchAll(/href="(compression|displaced)\.pdf#page=(\d+)"/g),
      ([, study, index]) => {
        assert.equal(key, study);
        return +index;
      });
    assert.deepEqual(pages, key === "compression" ? [3, 33, 1, 29, 21, 27, 34] : [2, 15]);
    assert(html.includes("<h1>" + title[key] + "</h1>"));
    for (const [name, data] of [
      ["citation_title", title[key]],
      ["citation_author", "Abdul-Hadi, Nazeeh"],
      ["citation_abstract_html_url", host + route(key)],
      ["citation_pdf_url", host + route(key) + pdf],
      ["citation_publication_date", "2027/01/01"],
    ])
      assert(
        html.includes('<meta name="' + name + '" content="' + data + '">'),
      );
    assert(html.includes('href="' + route(key) + pdf + '"'));
    assert(html.includes('href="' + route(names[1 - i]) + '#example"'));
    assert(
      html.includes(
        'data-experiment="' +
          key +
          '" data-complex-example aria-labelledby="example-name"',
      ),
    );
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(
      html.includes('<button name="restore" type="button">Reset</button>'),
    );
    assert(
      html.includes(
        '<div class="reading" aria-live="polite" aria-atomic="true">',
      ),
    );
    assert(
      html.includes(
        '<svg viewBox="0 0 356 ' +
          cfg.height +
          '" role="img" aria-labelledby="' +
          key +
          "-title " +
          key +
          '-desc">' +
          def.svg +
          "</svg>",
      ),
    );
    assert(html.includes("<strong data-readout>" + def.headline + "</strong>"));
    assert(html.includes("<p data-note>" + def.detail + "</p>"));
    assert(html.includes("<p data-explain>" + def.note + "</p>"));
    assert(
      html.includes(
        '<script defer src="../pqsp-compression/examples.js"></script>',
      ),
    );
    assert(html.includes('href="../pqsp-compression/comparison.css"'));
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids.length, new Set(ids).size);
    for (const [, set] of html.matchAll(
      /aria-(?:describedby|labelledby)="([^"]+)"/g,
    )) {
      set.split(" ").forEach((x) => assert(ids.includes(x)));
    }
    for (const [, ref] of html.matchAll(/href="#([^"]+)"/g))
      assert(ids.includes(ref), "Missing local fragment " + ref);
    const local = fs.readFileSync(file(key, pdf));
    assert.equal(createHash("sha256").update(local).digest("hex"), pdfHash[key]);
    assert(
      local.length > 325000 && local.subarray(0, 5).toString() === "%PDF-",
    );
    if (papers)
      assert.deepEqual(local, fs.readFileSync(path.join(papers[key], pdf)));
    const links = [
      ...html.matchAll(
        /href="https:\/\/github\.com\/nazeeh111\/open-physics\/(tree|blob)\/([a-f0-9]{40})\/problems\/parallel-qsp\/tradeoffs\/(compression|displaced)(\/[^"]+)?"/g,
      ),
    ];
    assert.equal(
      links.length,
      html.match(/href="https:\/\/github\.com/g).length - 1,
    );
    assert(html.includes('href="https://github.com/nazeeh111/open-physics/blob/' +
      revision + '/problems/parallel-qsp/paper/circles.pdf"'));
    const files = new Set();
    let tree = false;
    for (const [, kind, rev, paper, leaf] of links) {
      revs.add(rev);
      assert.equal(paper, key);
      if (kind === "tree") {
        assert(!leaf);
        tree = true;
        continue;
      }
      assert(leaf && !leaf.includes("..") && !leaf.includes("//"));
      files.add(leaf.slice(1));
      if (papers)
        assert(fs.statSync(path.join(papers[key], leaf.slice(1))).isFile());
    }
    assert(tree && files.has("arxiv/" + key + ".tar.gz"));
    const needed =
      key === "compression"
        ? [
            "lower.tex",
            "cases/height14.json",
            "software/witness.py",
            "software/drawings.py",
            "cases/slack.json",
            "cases/slack-proof.json",
            "software/slack.py",
            "software/balance.py",
          ]
        : [
            "finite.tex",
            "cases/nested.json",
            "cases/nested-answer.json",
            "cases/bands.json",
            "software/boxes.py",
          ];
    needed.forEach((f) => assert(files.has(f), f));
    panelControls(key, html);
    if (key === "compression") checkCaps(html);
  }
  assert.deepEqual([...revs], [revision]);
  if (process.env.PQSP_COMPLEX_REV)
    assert(revs.has(process.env.PQSP_COMPLEX_REV));
  const css = read(file("compression", "comparison.css"));
  assert(css.includes("forced-colors: active") && css.includes("@media print"));
  if (papers) {
    const fixture = (key, id) =>
      JSON.parse(read(path.join(papers[key], "cases", id + ".json")));
    assert.deepEqual(fixture("compression", "height14"), cases.compression[0]);
    assert.deepEqual(fixture("compression", "slack"), { k: 2, roots: [[-63, 0, 1], [447, 0, 7]] });
    const cap = fixture("compression", "slack-proof");
    assert.equal(cap.cap, 6);
    assert.deepEqual(cap.allocation, [[1, 5], [0, 2]]);
    assert.deepEqual(cap.norms.map((p) => p.at), ["3/4", "1", "-1"]);
    assert.equal(cap.log_bits, 54);
    const [lo, hi] = cap.log_cost;
    const expectedLog = Math.log((64 * 446 ** 5 * 448 ** 2) / (63.75 * 446.25 ** 7));
    assert(lo / 2 ** 54 <= expectedLog && expectedLog <= hi / 2 ** 54);
    const four = fixture("displaced", "bands-answer");
    assert.equal(four.n, 76804);
    assert.equal(four.demand_per_occurrence, 19200);
    assert.equal(four.passes_sufficient_test, true);
    assert.equal(four.box_failure, null);
    assert.deepEqual(fixture("displaced", "nested"), {
      kappa: 0,
      D: 1,
      bands: 2,
      primary: [[0, 0, 19200]],
      displaced: [
        ["1/1024", "1/512", 1],
        ["1/32", "1/16", 1],
      ],
    });
    const result = fixture("displaced", "nested-answer");
    assert.equal(result.delta, "1/6400");
    assert.equal(result.passes_sufficient_test, false);
    assert.deepEqual(result.box_failure, {
      available: 19200,
      left: "0",
      required: 38400,
      width: "1/16",
    });
    console.log(
      "Matched both PDFs, pinned source paths, height-14 and cap-six certificates, and both box outcomes.",
    );
  }
}

function verify(arg) {
  checkThreshold();
  witnesses.forEach((_, i) => certifiedCompression(i));
  probes.forEach((_, i) => certifiedDisplaced(i));
  staticPages(parsePapers(arg));
  console.log(
    "Independently checked five calibrations, exact powers and 1,935 normalized curve values.",
  );
  console.log(
    "Checked 195 probes, the global 14,481 threshold, box demands and the 16,000 sufficient estimate.",
  );
  console.log(
    "All 840 original settings and four degree caps pass controls, charts and plain content. Verified each cap optimum and trial multiplier by exact integer comparison.",
  );
}

// The host supplies a browser and overflow test. Exercise all settings in the
// page, then use native controls at representative points of each curve.
async function browser(page, width, noOverflow) {
  if (width === 320) verify();
  for (const key of names) {
    const cfg = config[key];
    await page.goto(route(key) + "#example");
    const panel = page.locator("[data-complex-example]");
    const first = panel.locator("[name=first]");
    const second = panel.locator("[name=second]");
    const reset = panel.locator("[name=restore]");
    const summary = panel.locator("summary");
    assert(await panel.locator("form").isVisible());
    async function compare(i, j) {
      const v = view(key, i, j);
      const actual = await panel.evaluate((p) => {
        const q = (s) => p.querySelector(s);
        const svg = q("svg"),
          frame = svg.viewBox.baseVal;
        const boxes = Array.from(svg.querySelectorAll("text"), (t) =>
          t.getBBox(),
        );
        const clipped = boxes.filter(
          (b) =>
            b.x < -0.25 ||
            b.y < -0.25 ||
            b.x + b.width > frame.width + 0.25 ||
            b.y + b.height > frame.height + 0.25,
        );
        return {
          title: q("svg title").textContent,
          desc: q("svg desc").textContent,
          values: ["number", "readout", "note", "explain"].map(
            (f) => q("[data-" + f + "]").textContent,
          ),
          rows: Array.from(
            p.querySelectorAll("[data-cell]"),
            (el) => el.textContent,
          ),
          name: q("[name=second]").getAttribute("aria-valuetext"),
          clipped: clipped.length,
        };
      });
      assert.deepEqual(actual, {
        title: v.title,
        desc: v.description,
        values: [v.number, v.headline, v.detail, v.note],
        rows: v.table.map((row) => row[1]),
        name: v.number,
        clipped: 0,
      });
      await noOverflow();
    }
    await compare(0, cfg.start);
    await first.focus();
    await first.press("Tab");
    assert(await second.evaluate((el) => el === document.activeElement));
    await second.press("ArrowRight");
    await compare(0, cfg.start + cfg.step);
    await second.press("Tab");
    assert(await reset.evaluate((el) => el === document.activeElement));
    await reset.press("Enter");
    await compare(0, cfg.start);
    await summary.press("Enter");
    assert(await panel.locator("table").isVisible());
    if (key === "displaced") {
      await second.press("Home");
      for (let z = 0; z < 3; z++) await second.press("ArrowRight");
      await compare(0, 3);
      await first.selectOption({ value: "1" });
      await compare(1, 3);
      await second.press("ArrowRight");
      await compare(1, 4);
      const proof = page.locator("#threshold summary");
      await proof.press("Enter");
      assert(await page.locator("#threshold .formula").first().isVisible());
      await noOverflow();
      await proof.press("Enter");
      await reset.click();
    }
    for (let i = 0; i < cfg.a; i++) {
      await first.selectOption({ value: String(i) });
      const all = await panel.evaluate((p, { lo, hi, step }) => {
        const slider = p.querySelector("[name=second]");
        const out = [];
        for (let t = lo; t <= hi; t += step) {
          slider.value = String(t);
          slider.dispatchEvent(new Event("input", { bubbles: true }));
          out.push([
            p.querySelector("[data-readout]").textContent,
            p.querySelector("[data-note]").textContent,
            slider.getAttribute("aria-valuetext"),
          ]);
        }
        return out;
      }, cfg);
      const expected = [];
      for (let j = cfg.lo; j <= cfg.hi; j += cfg.step) {
        const v = view(key, i, j);
        expected.push([v.headline, v.detail, v.number]);
      }
      assert.deepEqual(all, expected);
      await compare(i, cfg.hi);
      await second.press("Home");
      await compare(i, cfg.lo);
      await second.press("End");
      await compare(i, cfg.hi);
    }
    await reset.click();
    await compare(0, cfg.start);
    await summary.press("Enter");
    assert(await panel.locator("table").isHidden());
    if (key === "compression") {
      const cap = page.locator("[data-cap-example]");
      const slider = cap.locator("[name=cap]");
      const clear = cap.locator("[name=resetCap]");
      const checkCap = async (c) => {
        const expected = capView(c);
        assert.equal(await slider.inputValue(), String(c));
        assert.equal(await slider.getAttribute("aria-valuetext"), "At most " + c + " per factor");
        assert.equal(await cap.locator("svg desc").textContent(), expected.description);
        assert.equal(await cap.locator("[data-cap-summary]").innerText(), expected.summary);
        assert.equal(await cap.locator("[data-cap-detail]").innerText(), expected.detail);
        await noOverflow();
      };
      await checkCap(6);
      await slider.focus();
      await slider.press("Home");
      await checkCap(4);
      for (let c = 5; c <= 7; c++) {
        await slider.press("ArrowRight");
        await checkCap(c);
      }
      await slider.press("Tab");
      assert(await clear.evaluate((el) => el === document.activeElement));
      await clear.press("Enter");
      await checkCap(6);
      await cap.locator("summary").click();
      assert(await cap.locator("table").isVisible());
      await noOverflow();
      await cap.locator("summary").click();
      await compare(0, cfg.start);
    }
    if (process.env.PAPER_SCREENS)
      await panel.screenshot({
        path: path.join(
          process.env.PAPER_SCREENS,
          "pqsp-" + key + "-" + width + ".png",
        ),
      });
    const other = names.find((n) => n !== key);
    await page.locator('a[href="' + route(other) + '#example"]').click();
    assert(await page.locator('[data-experiment="' + other + '"]').isVisible());
  }
  console.log(width, "px, compression and displaced examples passed");
}
browser.plain = async function (page) {
  for (const key of names) {
    await page.goto(route(key) + "#example");
    const panel = page.locator("[data-complex-example]");
    const v = view(key, 0, config[key].start);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("svg desc").textContent(), v.description);
    assert.equal(await panel.locator("[data-readout]").innerText(), v.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), v.detail);
    await panel.locator("summary").click();
    assert(await panel.locator("table").isVisible());
    if (key === "compression") {
      const cap = page.locator("[data-cap-example]");
      assert(await cap.locator("form").isHidden());
      assert(await cap.locator("svg").isVisible());
      assert.equal(await cap.locator("svg desc").textContent(), capView(6).description);
      await cap.locator("summary").click();
      assert.equal(await cap.locator("tbody tr").count(), 4);
    }
    if (key === "displaced") {
      await page.locator("#threshold summary").click();
      assert(await page.locator("#threshold .formula").first().isVisible());
    }
    assert.deepEqual(
      await panel.locator("[data-cell]").allTextContents(),
      v.table.map((row) => row[1]),
    );
  }
};
module.exports = browser;
if (require.main === module) {
  const option = process.argv[2];
  verify(
    option === "--map"
      ? JSON.parse(process.argv[3])
      : option === "--papers"
        ? process.argv[3]
        : option,
  );
}
