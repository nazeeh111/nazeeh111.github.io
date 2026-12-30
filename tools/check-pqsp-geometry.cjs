"use strict";

// Run with Node alone, or give the tradeoffs directory as an argument.
// The exported functions fit the existing portfolio browser test suite.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-duality"));
const root = path.resolve(__dirname, staged ? "atlas" : "../research");
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (name) => fs.readFileSync(name, "utf8");
const { view, mount } = require(file("duality", "examples.js"));
const defaults = { duality: [32, 0], moves: [1000], twosites: [4] };
const names = Object.keys(defaults);
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const settings = {
  duality: [16, 32, 64, 128].flatMap((n) => [
    [n, 0],
    [n, 1],
  ]),
  moves: seq(3061).map((i) => [i]),
  twosites: seq(20).map((i) => [i + 1]),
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

// Integer Bernstein bounds on a closed interval. Coefficients are for
// t^i (1-t)^(d-i) without the binomial multiplier. Multiply the repeated
// quadratic first and inspect all its requested powers in the same pass.
function proveMaxima(quadratic, extra, counts, maximum) {
  let product = extra;
  for (let power = 1; power <= Math.max(...counts); power++) {
    const next = Array(product.length + 2).fill(0n);
    for (const [i, x] of product.entries())
      for (let j = 0; j < 3; j++) next[i + j] += x * quadratic[j];
    product = next;
    if (!counts.includes(power)) continue;
    const d = product.length - 1;
    const peak = maximum(BigInt(power));
    assert(product[0] === peak || product[d] === peak);
    let choose = 1n;
    for (const [i, v] of product.entries()) {
      assert(v <= choose * peak, "interval bound");
      choose = (choose * BigInt(d - i)) / BigInt(i + 1);
    }
  }
}

const D = 2n ** 48n;
function data(center, a) {
  if (!center) {
    const p = (D - a) ** 2n + D * D,
      r = (D + a) ** 2n + D * D;
    return { quadratic: [p, 2n * a * a, r], num: r, den: p };
  }
  // Parameter a/D and imaginary part 1/5. Use s=x² to avoid cancellation.
  const w = 5n * D,
    b = 5n * a;
  const p = (b * b + D * D) ** 2n,
    linear = 2n * w * w * (D * D - b * b);
  const left = (w + b) ** 2n + D * D,
    right = (w - b) ** 2n + D * D;
  const r = left * right;
  assert.equal(p + linear + w ** 4n, r);
  return { quadratic: [p, 2n * p + linear, r], num: p, den: r, left, right };
}

function dualityChecks(papers) {
  const cases = papers ? readJSON(papers, "duality", "cases/examples.json") : null;
  if (cases) {
    assert.equal(cases.denominator, Number(D));
    assert.equal(cases.records.length, 8);
  }
  let count = 0;
  for (const [n, center] of settings.duality) {
    const m = n / 2;
    const power = BigInt(center ? m - 1 : n - 1);
    const target = BigInt(center ? n : n * n);
    const below = (a) => {
      const { num, den } = data(center, a);
      return num ** power <= target * den ** power;
    };
    let a = center ? (7n * D) / 10n : 0n,
      upper = center ? (83n * D) / 100n : D / 4n;
    assert(below(a) && !below(upper));
    while (upper - a > 1n) {
      const mid = (a + upper) / 2n;
      if (below(mid)) a = mid;
      else upper = mid;
    }
    const { quadratic, num, den, left, right } = data(center, a);
    assert(num > den && den > 0n);
    if (center) {
      proveMaxima(quadratic, [0n, 1n, 2n], [m / 2 - 1, m - 1], (p) => 2n * den ** p);
    } else {
      proveMaxima(quadratic, [4n, 0n, 0n], [m - 1, n - 1], (p) => 4n * den ** p);
    }
    // The omitted factor has maximum at an endpoint of the t or s interval
    // by convexity. For the interior case, test every alternative split
    // after dividing the lower bound for K^4 by this attained value.
    let allocations = 1;
    if (center) {
      allocations = 0;
      for (let u = 0; u < m; u++)
        for (let v = 0; v < m; v++) {
          const j = m - u - v;
          if (j !== 0 && j !== 1) continue;
          const d = BigInt(Math.abs(u - v));
          assert(left ** d * den ** BigInt(j) >= right ** d * (4n * num) ** BigInt(j));
          allocations++;
        }
      assert.equal(allocations, n - 1);
    }
    count += allocations;
    const state = view("duality", n, center);
    const k = state.table[5][0];
    const scaled = BigInt(k.replace(".", ""));
    const exponent = BigInt(center ? m : n);
    const value = 2000000n ** 4n * num ** exponent;
    assert((2n * scaled - 1n) ** 4n * den ** exponent < value);
    assert((2n * scaled + 1n) ** 4n * den ** exponent > value);
    assert.equal(state.headline, `Minimum cost K ≈ ${k}`);
    assert.deepEqual(state.table.flat(), [
      String(n),
      String(m),
      String(1 - center),
      center ? "−1 and 1" : "−1",
      String(allocations),
      k,
    ]);
    if (cases) {
      const row = cases.records.find(
        (e) => e.n === n && e.family === (center ? "interior" : "endpoint"),
      );
      assert.equal(row.numerator, Number(a));
      assert.equal(row.allocations, allocations);
      assert.equal(row.K, k);
    }
    // Reconstruct the plotted profiles using products of actual distances,
    // independently of the expanded polynomial used by the renderer.
    const z = Number(a) / Number(D);
    const dist = (x) => Math.hypot(x + z, 1);
    const pair = (x) => Math.hypot(x - z, 0.2) * Math.hypot(x + z, 0.2);
    const G = (x) => (center ? pair(x) ** (m / 2) : dist(x) ** m);
    const P = (x) =>
      center
        ? Math.abs(x) * Math.hypot(x, 1) * pair(x) ** (m - 1)
        : (1 - x) * dist(x) ** (n - 1);
    const profiles = curvePoints(state.svg);
    assert.deepEqual(
      profiles.map(([cls]) => cls),
      ["trace", "omitted"],
    );
    for (const [j, [, points]] of profiles.entries()) {
      assert.equal(points.length, 257);
      for (const [i, [X, Y]] of points.entries()) {
        const t = Math.abs(i - 128) / 128,
          x = Math.sign(i - 128) * t * (2 - t);
        near(X, 188 + 150 * x);
        near(Y, 150 - 114 * (j ? G(x) / G(1 - center) : P(x) / P(-1)));
      }
    }
    checkMarker(state.svg, center ? 188 : 338, 36);
    const bars = boxes(state.svg).filter((b) => b.cls !== "marker");
    assert.equal(bars.length, 2);
    assert.equal(bars[center].cls, "cold");
    assert.equal(bars[1 - center].cls, "other");
    near(bars[center].w, (154 * Number(k)) / 12);
    assert(state.svg.includes(">" + k + "</text>"));
  }
  assert.equal(count, 240);
}
function moveChecks(papers) {
  // Recount equal-degree exchanges at EACH level. The last two
  // quadratics add four moves. This is one constructive policy.
  const steps = [0];
  for (let d = 0; d < 8; d++) steps.push(steps[d] + 2 ** d * 4 * (9 - d));
  steps[8] += 4;
  assert.deepEqual(steps, [0, 36, 100, 212, 404, 724, 1236, 2004, 3032]);
  const m = 255n + BigInt(steps[8]);
  const rowDegree = 3n * m + 2n * 763n + 64n * m * 22n * 65536n ** 8n;
  assert(157n * 10n ** 43n < rowDegree && rowDegree < 1575n * 10n ** 42n);
  if (papers) {
    const record = read(path.join(papers.moves, "cases/prefix.json"));
    assert.equal(BigInt(record.match(/"row_degree":\s*(\d+)/)[1]), rowDegree);
    const example = JSON.parse(record);
    assert.deepEqual(example.prefix_costs, steps);
    assert.equal(example.pairs, 255);
    assert.equal(example.eta, "1/1000000");
    assert.equal(example.move_budget, 1000);
    assert.equal(example.moves_used, 724);
    assert.equal(example.levels_corrected, 5);
    assert.equal(example.moves_sufficient_for_cost_one, 3032);
    assert.equal(example.log_cost_lower, "0");
    assert.equal(example.log_cost_upper, "76500000011/50000000000000000");
  }
  let j = 0;
  for (const [budget] of settings.moves) {
    if (steps[j + 1] === budget) j++;
    const used = steps[j],
      h = 8 - j;
    const state = view("moves", budget);
    assert.equal(state.headline, `${j} of 8 levels corrected`);
    assert.equal(state.number, grouped(budget));
    const upper = h ? 51000000000n * BigInt(h) + 22n : 0n;
    const scaledUpper = h
      ? String(upper / 10n ** 11n) + "." + String(upper % 10n ** 11n).padStart(11, "0")
      : "0";
    assert.deepEqual(state.table.flat(), [
      grouped(budget),
      grouped(used),
      grouped(budget - used),
      h ? grouped(steps[j + 1]) : "Complete",
      String(h),
      budget ? "0" : "2.4",
      scaledUpper,
    ]);
    if (h) {
      assert(state.detail.includes(grouped(steps[j + 1] - budget) + " more"));
      assert(!state.detail.includes("exactly one"));
    } else assert(state.detail.includes("exactly one"));
    const xy = (e, level) => [32 + (296 * e) / 3060, 164 - 16 * level];
    checkMarker(state.svg, ...xy(budget, j));
    const marks = dots(state.svg);
    assert.equal(marks.length, 9);
    for (const [level, { x, y }] of marks.entries()) {
      const [u, v] = xy(steps[level], level);
      near(x, u);
      near(y, v);
    }
    const bars = boxes(state.svg).filter((b) => b.cls !== "marker");
    assert.equal(bars.length, Number(budget > 0) + Number(used > 0));
    if (used) near(bars[1].w, (336 * used) / budget);
  }
  const stairs = curvePoints(view("moves", 1000).svg);
  assert.equal(stairs.length, 1);
  const [, points] = stairs[0];
  assert.equal(points.length, 18);
  for (let i = 0; i < 18; i++) {
    const level = Math.floor(i / 2);
    const e = i === 17 ? 3060 : steps[Math.ceil(i / 2)];
    near(points[i][0], 32 + (296 * e) / 3060);
    near(points[i][1], 164 - 16 * level);
  }
}

// Minimize twice the loss by counting all choices of roots slot by slot.
// This dynamic program does not assume that equalizing the counts is best.
function lossDP(m) {
  let current = [0];
  for (let i = 1; i <= 10; i++) {
    const next = Array(4 * i + 1).fill(Infinity);
    for (const [used, value] of current.entries())
      for (let a = 0; a <= 4; a++)
        next[used + a] = Math.min(next[used + a], value + Math.abs(40 * a - 4 * m));
    current = next;
  }
  return current[m] / 2;
}

// An independent floating bisection proposes a dyadic starting point.
// Only the integer signs and the fully checked bracket enter the proof.
// The fallback can always bisect all 56 bits using the original equation.
function isolate(m, loss) {
  const r = BigInt(m),
    s = 40n - r,
    d = 1n << 56n;
  const T = 40n ** 40n,
    U = r ** r * s ** s;
  const dr = d ** r,
    ds = d ** s;
  function sign(a) {
    const ar = a ** r,
      as = a ** s;
    return (
      T * (a * d) ** (r * s) * (dr + ar) ** r * (ds + as) ** s -
      U * (dr * ds - ar * as) ** 40n
    );
  }
  const u = 40 - m;
  function residual(z) {
    return (
      m * u * Math.log(z) +
      m * Math.log1p(z ** m) +
      u * Math.log1p(z ** u) -
      m * Math.log(m / 40) -
      u * Math.log(u / 40) -
      40 * Math.log1p(-(z ** 40))
    );
  }
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 54; i++) {
    const z = (lo + hi) / 2;
    if (residual(z) < 0) lo = z;
    else hi = z;
  }
  const seed = BigInt(Math.floor(lo * Number(d)));
  let l = seed - 32n,
    h = seed + 32n;
  if (l <= 0n || h >= d || sign(l) >= 0n || sign(h) <= 0n) {
    l = 0n;
    h = d;
  }
  while (h - l > 1n) {
    const mid = (h + l) / 2n;
    if (sign(mid) < 0n) l = mid;
    else h = mid;
  }
  assert(sign(l) < 0n && sign(h) > 0n);
  const k = BigInt(loss),
    num = d ** k,
    loDen = h ** k,
    hiDen = l ** k;
  return { l, h, d, num, loDen, hiDen };
}
function fixed(x, digits) {
  const base = 10n ** BigInt(digits);
  return grouped(x / base) + "." + String(x % base).padStart(digits, "0");
}
function rounded(num, den, digits) {
  return fixed((2n * num * 10n ** BigInt(digits) + den) / (2n * den), digits);
}
function siteChecks(papers) {
  const envelope = papers
    ? readJSON(papers, "twosites", "lean/examples.json").saturated_envelopes.find(
        (e) => e.slots === 10 && e.cap === 4,
      )
    : null;
  if (papers) {
    assert.equal(envelope.maximizing_minority_count, 4);
    assert.equal(envelope.candidates.length, 5);
  }
  const exact = settings.twosites.map(([m]) => {
    const loss = lossDP(m);
    const { l, h, d, num, loDen, hiDen } = isolate(m, loss);
    const z = rounded(l, d, 6);
    assert.equal(z, rounded(h, d, 6));
    const lower = (num * 1000000n) / loDen;
    const upper = (num * 1000000n + hiDen - 1n) / hiDen;
    const display = rounded(num, loDen, 3);
    assert.equal(display, rounded(num, hiDen, 3));
    assert.equal(upper - lower, loss ? 1n : 0n);
    const state = view("twosites", m);
    assert.equal(state.number, String(m));
    assert.equal(state.headline, loss ? "Worst cost K ≈ " + display : "Worst cost K = 1");
    assert.deepEqual(state.table.flat(), [
      String(m),
      String(40 - m),
      String(loss),
      z,
      fixed(lower, 6),
      fixed(upper, 6),
    ]);
    if (envelope && m <= 5) {
      const example = envelope.candidates[m - 1];
      assert.equal(example.r, m);
      assert.equal(example.s, 40 - m);
      assert.equal(example.loss, loss);
      const [low, high] = example.cost_interval.map((v) => BigInt(v.replace(".", "")));
      assert(low <= (num * 10n ** 10n) / loDen);
      assert(high * hiDen >= num * 10n ** 10n);
    }
    const slots = boxes(state.svg).filter((b) => b.cls === "slot");
    const aRoots = boxes(state.svg).filter((b) => b.cls === "warm" && b.y < 93);
    const bRoots = dots(state.svg).filter((p) => p.cls === "root" && p.y < 93);
    assert.equal(slots.length, 10);
    assert.equal(aRoots.length, m);
    assert.equal(bRoots.length, 40 - m);
    let total = 0;
    for (const [i, slot] of slots.entries()) {
      assert.equal(slot.x, 13 + 34 * i);
      const within = (x) => x > slot.x && x < slot.x + slot.w;
      const a = aRoots.filter((b) => within(b.x + b.w / 2));
      const b = bRoots.filter((p) => within(p.x));
      const centers = [...a.map((p) => p.y + p.h / 2), ...b.map((p) => p.y)].sort(
        (x, y) => x - y,
      );
      assert.deepEqual(centers, [40, 54, 68, 82]);
      total += Math.max((40 - m) * a.length - m * b.length, 0);
    }
    assert.equal(total, loss);
    const approx = Number((num * 10n ** 7n) / loDen) / 1e7;
    return { lower, upper, approx };
  });
  for (const [i, t] of exact.entries()) {
    if (i !== 3) assert(t.upper < exact[3].lower);
    const state = view("twosites", i + 1);
    const dotsShown = dots(state.svg).filter((p) => p.cls === "cold");
    assert.equal(dotsShown.length, 19);
    let j = 0;
    for (const [idx, { approx }] of exact.entries()) {
      const x = 65 + 14.2 * idx,
        y = 278 - 24 * Math.log10(approx);
      if (idx === i) checkMarker(state.svg, x, y);
      else {
        near(dotsShown[j].x, x);
        near(dotsShown[j].y, y);
        j++;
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
    html.matchAll(/<td data-cell="(\d+)">([^<]+)<\/td>/g),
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
    assert(html.includes('<meta name="citation_publication_date" content="2026/12/30">'));
    assert(html.includes(`<link rel="canonical" href="${host + route}">`));
    assert(html.includes(`<a href="${route + pdf}">Read the preprint (PDF)</a>`));
    assert(html.includes('src="../pqsp-duality/examples.js"'));
    assert(html.includes('href="../pqsp-duality/geometry.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-geometry-example`));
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
  if (process.env.PQSP_GEOMETRY_REV) assert(commits.has(process.env.PQSP_GEOMETRY_REV));
}

function calculation(source) {
  const papers =
    typeof source === "string"
      ? Object.fromEntries(names.map((key) => [key, path.join(source, key)]))
      : source;
  dualityChecks(papers);
  moveChecks(papers);
  siteChecks(papers);
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-geometry-example]");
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
    if (name === "duality") {
      for (const [a, b] of settings.duality) {
        await first.selectOption({ value: String(a) });
        await second.selectOption({ value: String(b) });
        await compare(a, b);
      }
      await first.selectOption({ value: "32" });
      await second.selectOption({ value: "0" });
    } else {
      const probes =
        name === "moves"
          ? [
              0, 1, 35, 36, 99, 100, 211, 212, 403, 404, 723, 724, 1000, 1235, 1236, 2003,
              2004, 3031, 3032, 3060,
            ]
          : seq(20).map((i) => i + 1);
      for (const x of probes) {
        await first.fill(String(x));
        await compare(x);
      }
      await first.press("Home");
      await compare(probes[0]);
      await first.press("ArrowRight");
      await compare(probes[1]);
      await first.press("End");
      await compare(probes.at(-1));
      await first.fill(String(defaults[name][0]));
    }
    await compare(...defaults[name]);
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
    "px, parallel QSP root locations, move budgets and multiplicities passed",
  );
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-geometry-example]");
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
    "Checked 8 sparse-root certificates and 240 allocations, 3061 move budgets, 20 two-site optima and all 3089 control settings with both input and change.",
  );
}
