"use strict";

// Standalone Node checks. Optional argument is the open-physics tradeoffs
// directory. As a module, exports the browser hook and the no-script hook.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-positive"));
const root = path.resolve(__dirname, staged ? "atlas" : "../research");
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (filename) => fs.readFileSync(filename, "utf8");
const { view, mount } = require(file("positive", "examples.js"));
const seq = (length) => Array.from({ length }, (_, i) => i);
const degrees = seq(29)
  .map((j) => j + 4)
  .concat(48, 63, 64);
const errors = [1, 5, 25, 40];
const defaults = { positive: [2, 3], signedcost: [0, 0], spares: [45] };
const names = Object.keys(defaults);
const settings = {
  positive: degrees.flatMap((_, i) => errors.map((__, j) => [i, j])),
  signedcost: seq(51).flatMap((d) => seq(7).map((j) => [d, j])),
  spares: seq(271).map((n) => [n]),
};
const abs = (x) => (x < 0n ? -x : x);
const decimalInteger = (s) => BigInt(s.replace(".", ""));
const close = (a, b, tolerance = 0.00051) =>
  assert(Math.abs(a - b) < tolerance, `coordinate ${a} should be ${b}`);
function attributes(s, tag) {
  return Array.from(s.matchAll(new RegExp("<" + tag + " ([^>]+)>", "g")), ([, content]) =>
    Object.fromEntries(Array.from(content.matchAll(/([\w-]+)="([^"]*)"/g), ([, k, v]) => [k, v])),
  );
}
function texts(s) {
  return Array.from(s.matchAll(/<text [^>]+>([^<]+)<\/text>/g), ([, t]) => t);
}

function choose(n, k) {
  let b = 1n;
  for (let i = 1; i <= k; i++) b = (b * BigInt(n + 1 - i)) / BigInt(i);
  return b;
}
function multiply(x, y) {
  const z = Array(x.length + y.length - 1).fill(0n);
  for (let i = 0; i < x.length; i++) for (let j = 0; j < y.length; j++) z[i + j] += x[i] * y[j];
  return z;
}
// Independent of both Chebyshev recurrences used by the pages and paper.
// Expand the real part of (x + i sqrt(1−x²))^k, then multiply it by itself.
function square(k) {
  const a = Array(k + 1).fill(0n);
  for (let j = 0; 2 * j <= k; j++) {
    for (let l = 0; l <= j; l++)
      a[k - 2 * j + 2 * l] += ((j + l) % 2 ? -1n : 1n) * choose(k, 2 * j) * choose(j, l);
  }
  const sq = multiply(a, a);
  assert(sq.every((v, i) => i % 2 === 0 || v === 0n));
  return sq.filter((_, i) => i % 2 === 0);
}

function zBounds(k) {
  // Floating-point cosines only nominate intervals. Endpoint signs and
  // disjointness account for every positive root with exact integers.
  const D = 1n << 50n;
  const at = (p) => {
    let u = 1n,
      v = p;
    for (let i = 2; i <= k; i++) [u, v] = [v, 2n * p * v - D * D * u];
    return v;
  };
  let lo = 4n ** BigInt(k - 1),
    hi = lo,
    den = 1n,
    end = D;
  for (let j = 1; j <= Math.floor(k / 2); j++) {
    const x = BigInt(Math.round(Number(D) * Math.cos(((2 * j - 1) * Math.PI) / (2 * k))));
    const a = x - 5n,
      b = x + 5n;
    assert(a > 0n && b < end && at(a) * at(b) < 0n);
    end = a;
    lo *= (D + a) ** 4n;
    hi *= (D + b) ** 4n;
    den *= D ** 4n;
  }
  return [lo, hi, den];
}

function checkPair(record, k, error, interval, reference, z) {
  const [degree, percent, rho, first, second] = record;
  const d = BigInt(error);
  assert.equal(degree, BigInt(k));
  assert.equal(percent, d);
  assert(k % 2 ? rho > 0n : rho === 0n);
  const g = 1n << BigInt(3 * k + 80);
  const den = g ** BigInt(2 * k + 2);
  const response = Array(k + 1).fill(0n);
  let cost = 0n;
  for (const [a, ...roots] of [first, second]) {
    assert(a > 0n && roots.length === Math.floor(k / 2));
    let coeff = [a * a],
      weight = a * a;
    if (k % 2) {
      coeff = multiply(coeff, [rho * rho, g * g]);
      weight *= rho * rho + g * g;
    }
    for (const r of roots) {
      // A real pair gives (g²y−r²)². An imaginary pair gives (g²y+r²)².
      const c = -r * abs(r);
      coeff = multiply(coeff, [c * c, 2n * c * g * g, g ** 4n]);
      weight *= r < 0n ? (g * g + r * r) ** 2n : (g + r) ** 4n;
    }
    assert.equal(coeff.length, k + 1);
    coeff.forEach((v, j) => {
      response[j] += v;
    });
    cost += weight;
  }
  // The reference is (1−2δ')T_k² + δ' with δ' = δ − 2^-40.
  // A bound on the absolute coefficient sum is uniform on the whole interval.
  const H = 100n << 40n;
  const E = (d << 40n) - 100n;
  const residual = response.reduce((sum, v, j) => {
    const nominal = (H - 2n * E) * reference[j] + (j ? 0n : E);
    return sum + abs(H * v - nominal * den);
  }, 0n);
  assert(residual << 48n < H * den);
  const [l, u] = interval.map(decimalInteger);
  const [zl, zu, zd] = z;
  const left = 100n * cost * zd * 10000000n;
  assert(l * den * ((100n - 2n * d) * zu + d * zd) < left);
  assert(left < u * den * ((100n - 2n * d) * zl + d * zd));
}

function checkPositive(papers) {
  const output = ["degree,error_percent,cost_ratio_lower,cost_ratio_upper"];
  let pairs;
  if (papers) {
    const input = read(path.join(papers.positive, "software/finite/mixtures.json"));
    assert(/^[0-9\s,\[\]-]+$/.test(input));
    pairs = JSON.parse(input.replace(/-?\d+/g, '"$&"'), (_, v) =>
      typeof v === "string" ? BigInt(v) : v,
    );
    assert.equal(pairs.length, 128);
  }
  for (const [i, k] of degrees.entries()) {
    const table = view("positive", i, 0).table;
    const z = zBounds(k),
      ref = square(k);
    for (const [j, d] of errors.entries()) {
      const state = view("positive", i, j);
      assert.deepEqual(state.table, table);
      const [lo, hi] = table[j];
      assert(/^0\.\d{7}$/.test(lo) && /^0\.\d{7}$/.test(hi));
      assert.equal(decimalInteger(hi) - decimalInteger(lo), 1n);
      output.push([k, d, lo, hi].join(","));
      if (pairs) checkPair(pairs[i * 4 + j], k, d, table[j], ref, z);
      const bars = attributes(state.svg, "rect").filter((b) => +b.height === 18);
      assert.equal(bars.length, 4);
      for (const [r, bar] of bars.entries()) {
        const ticks = 10000000 - Number(decimalInteger(table[r][1]));
        const label =
          Math.floor(ticks / 100000) + "." + String(ticks % 100000).padStart(5, "0") + "%";
        assert(texts(state.svg).includes(label));
        assert(state.title.includes("At error " + (errors[r] / 100).toFixed(2) + ", " + label));
        if (j === r) assert.equal(state.headline, "More than " + label + " saved");
        assert.equal(bar.class, j === r ? "focus" : "bar");
        close(+bar.x, 68);
        close(+bar.y, 47 + 48 * r);
        close(+bar.width, (3 * ticks) / 100000);
        assert(ticks > 0 && ticks < 6000000);
      }
      assert(state.detail.includes(`degree ${k} and error ${(d / 100).toFixed(2)}`));
      assert(state.detail.includes(`between ${lo} and ${hi}`));
    }
  }
  const csv = output.join("\n") + "\n";
  assert.equal(
    createHash("sha256").update(csv).digest("hex"),
    "0d35eed4a8b677fc423f6c0830fe8f38ee296c8c1196f7b1f35be7f43eed6789",
  );
  if (papers) assert.equal(csv, read(path.join(papers.positive, "software/finite/ratios.csv")));
}

// Independently reconstruct and price every signed monomial, compare the
// theorem value and then recover the bar heights from the printed axes.
function checkSigned(papers) {
  const money = (v) =>
    (v < 0n ? "−" : "") +
    (abs(v) / 100n).toLocaleString("en-US") +
    (v % 100n ? "." + String(abs(v) % 100n).padStart(2, "0") : "");
  for (const [error, width] of settings.signedcost) {
    const s = view("signedcost", error, width);
    const k = width + 2,
      d = BigInt(error);
    const target = square(k);
    const terms = target.map((v, j) => (100n - 2n * d) * v + (j ? 0n : d));
    const signed = terms.reduce((a, b) => a + b);
    const total = terms.reduce((a, b) => a + abs(b), 0n);
    assert.equal(signed, 100n - d);
    let p = 1n,
      q = 3n;
    for (let j = 2; j <= k; j++) [p, q] = [q, 6n * q - p];
    assert.equal(total, d + (50n - d) * (q + (k % 2 ? -1n : 1n)));
    assert.equal(s.headline, "Minimum signed cost " + money(total));
    const positive = (total + signed) / 2n,
      negative = (total - signed) / 2n;
    assert(s.detail.includes(`${money(positive)} + ${money(negative)} = ${money(total)}`));
    assert.equal(s.number, (error / 100).toFixed(2));
    assert.equal(s.table.length, 9);
    s.table.forEach((row, j) =>
      assert.deepEqual(row, j > k ? ["—", "—"] : [money(terms[j]), money(abs(terms[j]))]),
    );
    const labels = texts(s.svg);
    const divisor = labels[0] === "Weights in thousands" ? 1000 : 1;
    const limit = divisor * Number(labels[6]);
    assert(limit > 0);
    for (let i = 0; i <= 4; i++) {
      const value = Number(labels[i + 2].replace("−", "-")) * divisor;
      close(value, (limit * (i - 2)) / 2);
      assert(labels[i + 2].length <= 5);
    }
    const bars = attributes(s.svg, "rect");
    assert.equal(bars.length, terms.filter((t) => t !== 0n).length);
    let row = 0;
    for (const [j, v] of terms.entries()) {
      if (v === 0n) continue;
      const bar = bars[row++];
      const h = (80 * Number(v)) / (100 * limit);
      assert(Math.abs(h) <= 80.000001);
      assert.equal(bar.class, v < 0n ? "loss" : "bar");
      close(Number(bar.x) + Number(bar.width) / 2, 54 + (292 * (j + 0.5)) / (k + 1), 0.00076);
      close(Number(bar.height), Math.abs(h));
      close(Number(bar.y), 120 - Math.max(h, 0));
    }
    if (papers && !error && [2, 3, 4, 5, 8].includes(k)) {
      const record = JSON.parse(read(path.join(papers.signedcost, "cases", `cheb-0${k}.json`)));
      const coeff = seq(2 * k + 1).map((j) => (j % 2 ? "0" : String(target[j / 2])));
      assert.deepEqual(record.request.coefficients, coeff);
      assert.equal(record.request.error, "0");
      assert.equal(
        record.terms.reduce((sum, [, v]) => sum + abs(BigInt(v)), 0n),
        total / 100n,
      );
    }
  }
  if (papers) {
    const rows = read(path.join(papers.signedcost, "cases/summary.csv")).trim().split(/\r?\n/);
    const shift = rows.find((s) => s.startsWith("shift-08.json,")).split(",");
    assert.equal(shift[2], "0");
    assert.deepEqual(shift.slice(4, 6), ["56324.660715163125", "56324.660715163126"]);
    assert.equal(shift[7], "55806.317397508154");
    const window = rows.find((s) => s.startsWith("window-08.json,")).split(",");
    assert(decimalInteger(window[4]) * 729n <= 262144n * 10n ** 12n);
    assert(decimalInteger(window[5]) * 729n >= 262144n * 10n ** 12n);
    assert.equal(1048576n ** 2n, 16n * 262144n ** 2n);
  }
}

function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}
function ratio(a, b) {
  const g = gcd(a, b);
  return b === g ? String(a / g) : String(a / g) + "/" + String(b / g);
}
function six([a, b]) {
  assert(a >= 0n && b > 0n);
  const n = (2000000n * a + b) / (2n * b);
  assert(abs(n * b - 1000000n * a) * 2n < b);
  return String(n / 1000000n) + "." + String(n % 1000000n).padStart(6, "0");
}
function difference([a, b], [c, d]) {
  return [a * d - b * c, b * d];
}
function isolate(lo, hi, test) {
  assert(test(lo) <= 0n && test(hi) >= 0n);
  while (hi - lo > 1n) {
    const mid = (lo + hi) / 2n;
    if (test(mid) < 0n) lo = mid;
    else hi = mid;
  }
  // Keep exact rational endpoints, notably t = 1 at the second breakpoint.
  if (test(hi) === 0n) return [hi, hi];
  if (test(lo) === 0n) return [lo, lo];
  return [hi, lo];
}
function threeBounds(n, d) {
  if (12n * n <= d)
    return [
      [9n * d - 35n * n, d],
      [9n * d - 35n * n, d],
    ];
  if (2n * n === d)
    return [
      [1n, 2n],
      [1n, 2n],
    ];
  const g = 12n << 64n;
  if (27n * n <= 4n * d) {
    // 4 t² = 27 δ, S(y) = 1−δ + (2t−4)y + 2y³/t.
    const ts = isolate((3n * g) / 4n, g, (t) => 4n * d * t * t - 27n * n * g * g);
    return ts.map((t) => [(5n * d - n) * g * t - 2n * d * t * t + 2n * d * g * g, d * g * t]);
  }
  // The residual touches +δ at r. Reconstruct the coefficient by the
  // contact equation c = (4r(1−r)−2δ)/(r(1−r²)) instead of the derivative.
  const rs = isolate(
    g / 3n,
    g / 2n,
    (r) => 2n * d * r * r * (g - r) ** 2n - n * g * g * (g * g - 3n * r * r),
  );
  // Enclose the numerator and denominator independently on [r_lo,r_hi].
  const [hi, lo] = rs;
  const numerator = (r) => 4n * d * r * (g - r) - 2n * n * g * g;
  const denominator = (r) => r * (g * g - r * r);
  return [
    [lo, hi],
    [hi, lo],
  ].map(([p, q]) => [(d - n) * denominator(q) + 2n * g * numerator(p), d * denominator(q)]);
}

// The article's initial segment can also be proved directly. At the four
// extrema the weighted evaluation sends 1, y, y², y³ to 1,−1,1,1.
// The error is δT₆(x), with y=x², so the dual bound 9−35δ is attained.
function checkWitness() {
  const weights = [38n, -48n, 16n, -3n],
    points = [0n, 1n, 3n, 4n];
  const exponents = [1n, -1n, 1n, 1n];
  for (let j = 0n; j <= 3n; j++)
    assert.equal(
      points.reduce((sum, y, i) => sum + weights[i] * y ** j, 0n),
      3n * 4n ** j * exponents[j],
    );
  assert.equal(
    weights.reduce((s, v) => s + abs(v), 0n),
    105n,
  );
  const error = square(3).map((c, j) => 2n * c - (j ? 0n : 1n));
  assert.deepEqual(error, [-1n, 18n, -48n, 32n]);
  const answer = error.map((v, j) => v + 12n * [1n, -4n, 4n, 0n][j]);
  assert.deepEqual(answer, [11n, -30n, 0n, 32n]);
  assert.equal(
    answer.reduce((s, v) => s + abs(v), 0n),
    73n,
  );
  assert.equal(9n * 12n - 17n, 91n);
  // 1/12 < (3−2√2)/2 < 0.0857865, with seven-place lower bound.
  const D = 10000000n;
  assert(12n * 857864n > D && (3n * D - 2n * 857864n) ** 2n > 8n * D * D);
  assert((3n * D - 2n * 857865n) ** 2n < 8n * D * D);
}
function checkSpares(papers) {
  checkWitness();
  const base = view("spares", 45);
  const [line, curve] = attributes(base.svg, "polyline").map((a) =>
    a.points.split(" ").map((pair) => pair.split(",").map(Number)),
  );
  assert.equal(line.length, 2);
  assert.equal(curve.length, 271);
  for (const [i] of settings.spares) {
    const state = view("spares", i);
    const n = BigInt(i),
      d = 540n;
    const baseline = [9n * d - 17n * n, d];
    const [lower, upper] = threeBounds(n, d);
    assert(difference(upper, lower)[0] >= 0n);
    const gap = difference(baseline, upper);
    assert(i && i < 270 ? gap[0] > 0n : gap[0] === 0n);
    assert.equal(six(lower), six(upper));
    assert.equal(six(gap), six(difference(baseline, lower)));
    assert.equal(state.number, ratio(n, d));
    assert.deepEqual(state.table.flat(), [
      ratio(n, d),
      six([n, d]),
      six(baseline),
      six(lower),
      six(gap),
    ]);
    assert.equal(
      state.headline,
      gap[0] === 0n
        ? "The costs coincide"
        : i <= 45 || i === 80
          ? "Weight saved = " + ratio(...gap)
          : "Weight saved ≈ " + six(gap),
    );
    assert(state.detail.includes(six(baseline)) && state.detail.includes(six(upper)));
    const x = 34 + (604 * i) / 540;
    const y = 205 - (18 * Number(lower[0])) / Number(lower[1]);
    const y2 = 205 - (18 * Number(baseline[0])) / 540;
    close(curve[i][0], x);
    close(curve[i][1], y);
    close(line[0][1] + ((line[1][1] - line[0][1]) * i) / 270, y2);
    const [dot] = attributes(state.svg, "circle"),
      [marker] = attributes(state.svg, "rect");
    close(+dot.cx, x);
    close(+dot.cy, y);
    close(+marker.x + 4.5, x);
    close(+marker.y + 4.5, y2);
  }
  if (papers) {
    const record = JSON.parse(read(path.join(papers.spares, "cases/k2-s1-1-12.json")));
    assert.deepEqual(record.coefficients, ["11/12", "-5/2", "0", "8/3"]);
    assert.equal(record.k, 2);
    assert.equal(record.s, 1);
    assert.equal(record.error, "1/12");
    const rows = read(path.join(papers.spares, "cases/results.csv")).trim().split(/\r?\n/);
    const tests = rows.filter((row) => row.startsWith("Chebyshev,2,1,"));
    assert.equal(tests.length, 8);
    for (const row of tests) {
      const [, , , err, , lo, hi] = row.split(",");
      const [n, d = 1n] = err.split("/").map(BigInt);
      const [lower, upper] = threeBounds(n, d);
      assert(lower[0] * 10n ** 10n >= decimalInteger(lo) * lower[1]);
      assert(upper[0] * 10n ** 10n <= decimalInteger(hi) * upper[1]);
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
    controls[key] = {
      value: initial,
      values,
      setAttribute(k, v) {
        this[k] = v;
      },
    };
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
  const rows = Array.from(html.matchAll(/<tr data-row="(\d+)"( hidden)?>/g), ([, row, flag]) => ({
    dataset: { row },
    hidden: Boolean(flag),
  }));
  const flags = (v) => v.table.map((row) => row[0] === "—");
  const state = view(name, ...defaults[name]);
  assert.deepEqual(
    rows.map((r) => r.hidden),
    flags(state),
  );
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
    querySelectorAll: (k) => (k === "[data-cell]" ? cells : k === "[data-row]" ? rows : []),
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
      if (nodes["[data-number]"]) {
        assert.equal(nodes["[data-number]"].textContent, v.number);
        assert.equal(controls.first["aria-valuetext"], v.number);
      }
      assert.deepEqual(
        rows.map((r) => r.hidden),
        flags(v),
      );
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
    assert(html.includes('src="../pqsp-positive/examples.js"'));
    assert(html.includes('href="../pqsp-positive/mixtures.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-mixture-example`));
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
      links.some(([, kind, , rel]) => kind === "blob" && rel === `${name}/arxiv/${name}.tar.gz`),
    );
    for (const [, kind, commit, rel] of links) {
      commits.add(commit);
      const [key, ...parts] = rel.split("/");
      assert.equal(key, name);
      assert(!parts.includes(".."));
      if (papers) {
        const info = fs.statSync(path.join(papers[key], ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    for (const other of names) {
      if (name !== other && (other === "signedcost" || name === "signedcost"))
        assert(html.includes('href="/research/pqsp-' + other + '/#example"'));
    }
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_MIXTURES_REV) assert(commits.has(process.env.PQSP_MIXTURES_REV));
}

function calculation(source) {
  const papers =
    typeof source === "string"
      ? Object.fromEntries(names.map((key) => [key, path.join(source, key)]))
      : source;
  checkPositive(papers);
  checkSigned(papers);
  checkSpares(papers);
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-mixture-example]");
    const first = panel.locator("[name=first]");
    const second = panel.locator("[name=second]");
    assert(await panel.locator("form").isVisible());
    async function compare(...args) {
      const state = view(name, ...args);
      assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
      assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
      assert.equal(await panel.locator("svg").getAttribute("aria-label"), state.title);
      assert.deepEqual(await panel.locator("[data-cell]").allTextContents(), state.table.flat());
      if (state.number) {
        assert.equal(await panel.locator("[data-number]").innerText(), state.number);
        assert.equal(await first.getAttribute("aria-valuetext"), state.number);
      }
      const hidden = await panel
        .locator("[data-row]")
        .evaluateAll((rows) => rows.map((r) => r.hidden));
      assert.deepEqual(
        hidden,
        state.table.map((r) => r[0] === "—"),
      );
      const clipped = await panel.locator("svg").evaluate((svg) => {
        const frame = svg.viewBox.baseVal;
        const boxes = [];
        const violations = [];
        for (const text of svg.querySelectorAll("text")) {
          const b = text.getBBox();
          if (
            b.x < -0.2 ||
            b.y < -0.2 ||
            b.x + b.width > frame.width + 0.2 ||
            b.y + b.height > frame.height + 0.2
          ) {
            violations.push(text.textContent);
          }
          for (const [prior, label] of boxes) {
            if (
              b.x < prior.x + prior.width &&
              b.x + b.width > prior.x &&
              b.y < prior.y + prior.height &&
              b.y + b.height > prior.y
            )
              violations.push([label, text.textContent]);
          }
          boxes.push([b, text.textContent]);
        }
        return violations;
      });
      assert.deepEqual(clipped, []);
      await noOverflow();
    }
    await compare(...defaults[name]);
    const summary = panel.locator("summary");
    await summary.press("Enter");
    assert(await panel.locator("table").isVisible());
    const cases = {
      positive: [
        [0, 0],
        [1, 0],
        [31, 3],
        [30, 2],
        [4, 1],
        [2, 3],
      ],
      signedcost: [
        [0, 6],
        [1, 6],
        [49, 3],
        [20, 1],
        [50, 5],
        [0, 0],
      ],
      spares: [[0], [44], [45], [46], [79], [80], [81], [135], [269], [270], [45]],
    };
    for (const [a, b] of cases[name]) {
      if (name === "positive") await first.selectOption({ value: String(a) });
      else await first.fill(String(a));
      if (b !== undefined) await second.selectOption({ value: String(b) });
      await compare(a, b);
    }
    if (name !== "positive") {
      await first.press("ArrowRight");
      await compare(defaults[name][0] + 1, defaults[name][1]);
      await first.press("End");
      await compare(name === "spares" ? 270 : 50, defaults[name][1]);
      await first.press("Home");
      await compare(0, defaults[name][1]);
      await first.fill(String(defaults[name][0]));
      await compare(...defaults[name]);
    }
    await summary.press("Enter");
    assert(await panel.locator("table").isHidden());
    if (process.env.PAPER_SCREENS) {
      await panel.screenshot({
        path: path.join(process.env.PAPER_SCREENS, `pqsp-${name}-${width}.png`),
      });
    }
  }
  console.log(width, "px, three parallel QSP mixture examples and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-mixture-example]");
    const state = view(name, ...defaults[name]);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
    await panel.locator("summary").click();
    assert(await panel.locator("table").isVisible());
    assert.deepEqual(await panel.locator("[data-cell]").allTextContents(), state.table.flat());
    assert.equal(
      await panel.locator("tbody tr:visible").count(),
      state.table.filter((r) => r[0] !== "—").length,
    );
  }
};
module.exports = browser;

if (require.main === module) {
  const source = process.argv[2] === "--map" ? JSON.parse(process.argv[3]) : process.argv[2];
  calculation(source);
  console.log(
    "Checked 128 positive pairs, 357 signed sums, 271 spare-slot settings and all 756 control settings.",
  );
  if (source)
    console.log(
      "Reconstructed all 128 dyadic pairs and compared 5 signed identities and 8 spare-slot certificates.",
    );
}
