"use strict";
// Standalone arithmetic and interaction checks, with optional paper files.
// The exported function and its .plain property are the browser hooks.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-quantiles"));
const nestedStage = !staged && fs.existsSync(path.join(__dirname, "../atlas/pqsp-quantiles"));
const root = path.resolve(
  __dirname,
  staged ? "atlas" : nestedStage ? "../atlas" : "../research",
);
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (f) => fs.readFileSync(f, "utf8");
const { view, mount, limits } = require(file("quantiles", "examples.js"));
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const defaults = { quantiles: [0, 3] };
const names = ["quantiles"];
const settings = {
  quantiles: seq(129).flatMap((i) => seq(4).map((choice) => [i - 64, choice])),
};
const close = (x, y) => assert(Math.abs(x - y) < 0.00051, x + " vs " + y);
function attributes(s, tag) {
  return Array.from(s.matchAll(new RegExp("<" + tag + " ([^>]+)>", "g")), ([, body]) =>
    Object.fromEntries(
      Array.from(body.matchAll(/([\w-]+)="([^"]*)"/g), ([, k, v]) => [k, v]),
    ),
  );
}

// Exact continuous norm check, including the two partial assignments
// absent from the manuscript table. Each interval uses a product of
// pointwise bounds on distances. A split never changes the root list.
const grid = seq(64).map((i) => 2 * i - 63);
const mul = (a, b) => a * b;
const fmt = (u, n) => {
  const scale = 10n ** BigInt(n);
  return String(u / scale) + "." + String(u % scale).padStart(n, "0");
};
const rounded = (x, y, digits = 6) => fmt((x * 10n ** BigInt(digits) + y / 2n) / y, digits);
const frac = (x, base = 1) => {
  while (base > 1 && x % 2 === 0) {
    x /= 2;
    base /= 2;
  }
  return String(x).replace("-", "−") + (base === 1 ? "" : "/" + base);
};
const endpoint = (list, x) => list.map((t) => BigInt(Math.abs(t - x))).reduce(mul, 1n);
function maximum(list) {
  const left = endpoint(list, -64),
    right = endpoint(list, 64);
  const peak = left > right ? left : right;
  const stack = [[-64, 64]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const upper = list.reduce((p, t) => p * BigInt(Math.max(t - a, b - t)), 1n);
    if (upper > peak) {
      assert(b - a > 1, "uncertified interior peak");
      const mid = Math.floor((a + b) / 2);
      stack.push([a, mid], [mid, b]);
    }
  }
  return peak;
}
function assignment(mode) {
  const active = new Set([...(mode % 2 ? [18, 29] : []), ...(mode >= 2 ? [50, 61] : [])]);
  const a = [],
    b = [];
  let deficit = 0,
    area = 0;
  const samples = [];
  for (let i = 0; i <= 128; i++) {
    const t = i - 64;
    if (i % 2) {
      const index = (i - 1) / 2;
      const take = (index % 2 === 1) !== active.has(index);
      (take ? a : b).push(t);
      deficit += take ? 1 : -1;
    }
    samples.push({ t, a: a.length, b: b.length, deficit, area });
    area += deficit;
  }
  assert.equal(deficit, 0);
  for (const group of [a, b]) {
    assert.equal(group.length, 32);
    for (let i = -64; i < 64; i += 32)
      assert.equal(group.filter((t) => t >= i && t < i + 32).length, 8);
  }
  const p = maximum(a),
    q = maximum(b);
  assert.equal(p, endpoint(a, -64));
  assert.equal(q, endpoint(b, 64));
  return { a, b, samples, active, product: p * q };
}
const activePlans = seq(4).map(assignment);
const whole = maximum(grid);
const ordered = activePlans[0];
const cost = ({ product }) => rounded(product, whole);
function diagrams(state, mode, tick, record) {
  const sprite = attributes(state.svg, "circle");
  const boxes = attributes(state.svg, "rect");
  const dots = sprite.filter((v) => v.class !== "pin");
  const squares = boxes.filter((v) => +v.y >= 60 && +v.y < 74);
  assert.equal(dots.length, 32);
  assert.equal(squares.length, 32);
  const { a, b, active, samples } = record;
  const X = (x) => 188 + (37 * x) / 16,
    Y = (v) => 163 - (11 * v) / 8;
  for (const [i, t] of a.entries()) {
    const d = dots[i];
    close(+d.cx, X(t));
    close(+d.cy, 42);
    assert.equal(d.class, active.has((t + 63) / 2) ? "moved" : "a");
    if (i > 0)
      assert(+dots[i - 1].cx + +dots[i - 1].r < +d.cx - +d.r, "overlapping roots in A");
  }
  for (const [i, t] of b.entries()) {
    const d = squares[i];
    close(+d.x + +d.width / 2, X(t));
    close(+d.y + +d.height / 2, 65);
    assert.equal(d.class, active.has((t + 63) / 2) ? "moved" : "b");
    if (i > 0)
      assert(+squares[i - 1].x + +squares[i - 1].width < +d.x, "overlapping roots in B");
  }
  const stems = attributes(state.svg, "line").filter(
    (l) => l.class === "shaft" && l.y1 === "42",
  );
  assert.equal(stems.length, active.size);
  for (const [index, id] of Array.from(active).entries()) {
    close(+stems[index].x1, X(grid[id]));
    assert.equal(stems[index].x1, stems[index].x2);
    assert.equal(stems[index].y2, "65");
  }
  const [pointer] = sprite.filter((v) => v.class === "pin");
  const [cursor] = attributes(state.svg, "polygon");
  assert.equal(cursor.class, "pointer");
  const tip = cursor.points.split(" ")[1].split(",").map(Number);
  close(tip[0], X(tick));
  assert.equal(tip[1], 79);
  close(+pointer.cx, X(tick));
  close(+pointer.cy, Y(samples[tick + 64].area));
  const [rule] = attributes(state.svg, "line").filter((l) => l.class === "probe");
  close(+rule.x1, X(tick));
  assert.equal(rule.x1, rule.x2);
  const traces = attributes(state.svg, "polyline");
  assert.deepEqual(
    traces.map((line) => line.class),
    ["baseline", "gain"],
  );
  for (const [j, line] of traces.entries()) {
    const xs = (j ? samples : ordered.samples).filter(({ t }) => Math.abs(t) === 64 || t % 2);
    const pairs = line.points.split(" ");
    assert.equal(pairs.length, xs.length);
    for (const [i, pair] of pairs.entries()) {
      const [x, y] = pair.split(",").map(Number);
      close(x, X(xs[i].t));
      close(y, Y(xs[i].area));
    }
  }
  const bars = boxes.filter((d) => +d.y >= 300 && d.class !== "slot");
  assert.equal(bars.length, 4);
  for (const [k, bar] of bars.entries()) {
    const item = activePlans[k];
    assert.equal(bar.class, k === mode ? "moved" : "a");
    close(+bar.width, (149 * Number(item.product)) / Number(ordered.product));
    close(+bar.y, 316 + k * 26);
    assert.equal(+bar.x, 84);
    assert(state.svg.includes(">" + cost(item) + "</text>"));
  }
}

function exchangeChecks(papers) {
  assert.deepEqual(activePlans.map(cost), ["16.737049", "7.958593", "2.545080", "1.210205"]);
  assert.equal(rounded(ordered.product, activePlans[3].product, 2), "13.83");
  assert.equal(rounded(whole, ordered.product, 2), "0.06");
  assert.equal(rounded(whole, activePlans[3].product, 2), "0.83");
  assert.deepEqual(
    activePlans.map((r) => r.samples.at(-1).area),
    [-64, -20, -20, 24],
  );
  for (const [tick, mode] of settings.quantiles) {
    const record = activePlans[mode],
      { a, b, deficit, area } = record.samples[tick + 64];
    const state = view("quantiles", tick, mode);
    const destination = record.a.filter((t) => !ordered.a.includes(t));
    const leaving = record.b.filter((t) => !ordered.b.includes(t));
    const list = (v) => v.map((t) => frac(t, 64)).join(", ") || "None";
    const pos = frac(tick, 64),
      reading = frac(area, 128);
    const boundaries = [32, 64, 96, 128].map((i) => frac(record.samples[i].area, 128));
    const ratio = rounded(ordered.product, record.product, 2);
    assert.deepEqual(state.table.flat(), [
      ["Neither", "II only", "IV only", "Both"][mode],
      list(destination),
      list(leaving),
      pos,
      String(a),
      String(b),
      frac(deficit, 2),
      reading,
      ...boundaries,
      cost(record),
      cost(ordered),
      ratio,
    ]);
    assert.equal(state.number, pos);
    assert.equal(state.headline, "Cost ≈ " + cost(record));
    assert(state.detail.includes("x = " + pos + ", A has " + a + " "));
    assert(state.detail.includes("B has " + b + "."));
    assert(state.detail.endsWith("area is " + reading + "."));
    assert(state.description.includes(state.detail));
    assert.equal(state.height, 414);
    diagrams(state, mode, tick, record);
  }
  for (const pair of [
    [-65, 0],
    [65, 0],
    [0.5, 0],
    [0, 4],
    [0, -1],
    [0, NaN],
  ])
    assert.throws(() => view("quantiles", ...pair), RangeError);
  if (papers) {
    const doc = JSON.parse(read(path.join(papers.quantiles, "cases", "cuts.json")));
    assert.equal(doc.cases.length, 8);
    const row = doc.cases[0];
    assert.equal(row.n, 64);
    assert.equal(row.k, 2);
    assert.equal(row.law, "uniform");
    assert.equal(row.ordered.ratio, cost(ordered));
    assert.equal(row.balanced.ratio, cost(activePlans[3]));
    const trace = doc.trace;
    assert.deepEqual(trace.changes, [
      [-27, -5],
      [37, 59],
    ]);
    assert.deepEqual(trace.selected, activePlans[3].a);
    assert.deepEqual(trace.complement, activePlans[3].b);
    assert.equal(trace.swaps, 2);
    assert.equal(trace.cells, 4);
    assert.deepEqual(
      trace.trace.map((x) => x.at(-1)),
      [-2048, 1536, -512, 3072],
    );
    for (const [prop, id] of [
      ["uncorrected", 0],
      ["corrected", 3],
    ]) {
      const entries = activePlans[id].samples.filter((r) => r.t % 2 || Math.abs(r.t) === 64);
      assert.deepEqual(
        trace[prop],
        entries.map((r) => [r.t, r.area]),
      );
    }
  }
}
// The four larger examples use exponent 8. First reconstruct the
// integer sites by eighth-power bisection. Use exactly representable
// integer coordinates for the dyadic cut and BigInt for all products.
function nearestRadius(i, N, H) {
  const raw = H ** 8n * BigInt(2 * i - 1);
  function fits(a) {
    return a ** 8n * BigInt(2 * N) >= raw;
  }
  let lo = 0n,
    hi = H;
  while (hi - lo > 1n) {
    const mid = (hi + lo) / 2n;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  assert(!fits(lo) && fits(hi));
  return Number(H - hi);
}
function correctedCut(xs, H) {
  const cells = [],
    total = xs.length;
  const keep = seq(total).map((i) => i % 2 === 1);
  function cell(first, last, lo, hi) {
    const width = hi - lo;
    return {
      first,
      last,
      lo,
      hi,
      width,
      valid:
        last - first >= 8 && xs[first + 3] < lo + width / 4 && xs[last - 4] >= hi - width / 4,
    };
  }
  function visit(part) {
    if (!part.valid) return;
    const { first, last, lo, hi } = part;
    const mid = (lo + hi) / 2;
    assert(Number.isSafeInteger(mid));
    let p = first;
    while (p < last && xs[p] < mid) p++;
    const left = cell(first, p, lo, mid),
      right = cell(p, last, mid, hi);
    if (left.valid && right.valid) {
      visit(left);
      visit(right);
    } else cells.push(part);
  }
  visit(cell(0, total, -H, H));
  const totals = new Map();
  for (const { first, last, lo, hi, width } of cells) {
    let discrepancy = -(first % 2),
      area = 0,
      start = lo;
    for (let i = first; i < last; i++) {
      area += discrepancy * (xs[i] - start);
      discrepancy += keep[i] ? 1 : -1;
      start = xs[i];
    }
    area += discrepancy * (hi - start);
    assert(Number.isSafeInteger(area) && area <= 0);
    const before = totals.get(width) || 0;
    if (before < 0) {
      let swaps = 0;
      while (area < 0) {
        let left = last - 1,
          right = first;
        while (left >= first && (keep[left] || xs[left] >= lo + width / 4)) left--;
        while (right < last && (!keep[right] || xs[right] < hi - width / 4)) right++;
        assert(left >= first && right < last && left < right && ++swaps <= 2);
        area += 2 * (xs[right] - xs[left]);
        keep[left] = true;
        keep[right] = false;
      }
    }
    assert(Math.abs(area + before) <= 2 * width);
    totals.set(width, before + area);
  }
  return keep;
}
function product(items) {
  if (!items.length) return 1n;
  while (items.length > 1) {
    const reduced = [];
    for (let i = 0; i < items.length; i += 2) reduced.push(items[i] * (items[i + 1] ?? 1n));
    items = reduced;
  }
  return items[0];
}
function largeBounds(N) {
  const n = BigInt(N),
    h = 64n * n * n;
  const radii = seq(N).map((i) => nearestRadius(i + 1, N, h));
  const inner = BigInt(radii[0]),
    marker = h - 64n;
  radii[0] = Number(marker);
  const sites = radii.map((x) => -x).concat(radii.slice().reverse());
  assert(sites.every((v, i) => Math.abs(v) < Number(h) && (i === 0 || v > sites[i - 1])));
  const chosen = correctedCut(sites, Number(h));
  assert.equal(chosen.filter(Boolean).length, N);
  assert(!chosen[0] && chosen[1] && chosen.at(-1));
  const upper = (a, b) => (a > b ? a : b);
  const row = (take) => sites.filter((_, i) => chosen[i] === take).map(BigInt);
  const lo = n * product(row(true).map((x) => h + x)) * product(row(false).map((x) => h - x));
  const den = 2n * h * h * product(radii.slice(1).map((x) => h * h - BigInt(x) ** 2n));
  const before = (lo * 1000000n) / den;

  // Verify that the two leftmost entries occupy distinct distance
  // shells and are the first eligible entries there.
  const depth = Math.log2(2 * N);
  const shell = (x) => {
    let j = 1;
    while (j <= depth + 1 && (h + x) * (1n << BigInt(j)) < h) j++;
    return j;
  };
  assert(shell(-marker) > shell(BigInt(sites[1])));
  chosen[0] = true;
  chosen[1] = false;
  const A = row(true),
    B = row(false);
  assert(
    A.includes(-marker) && A.includes(marker) && B.every((u) => -inner < u && u < inner),
  );
  const cap = (xs) => upper(product(xs.map((t) => h - t)), product(xs.map((t) => h + t)));
  // On the near-end segments factor out the corresponding marker.
  // e^t >= 1 + t + t^2/2 at t=1-(N-1)/(2N²) proves the 1/N cap.
  const q = 2n * n * n,
    p = q - (n - 1n);
  assert((n - 1n) * (2n * q * q + 2n * p * q + p * p) >= 4n * n * q * q);
  const a =
    (h / n) *
    [-1n, 1n]
      .map((e) => product(A.filter((t) => t !== e * marker).map((t) => h - e * t)))
      .reduce(upper);
  const b = cap(B);
  // For these four inputs even the unsplit middle interval suffices.
  for (const [xs, bound] of [
    [A, a],
    [B, b],
  ])
    assert(product(xs.map((t) => inner + (t < 0n ? -t : t))) <= bound);
  const full = product(
    radii.map((t) => {
      const v = h * h - (h * h) / n - BigInt(t) ** 2n;
      return v < 0n ? -v : v;
    }),
  );
  assert(full > 0n);
  const after = (a * b * 1000000n + full - 1n) / full;
  assert(after < before);
  return [fmt(after, 6), fmt(before, 6)];
}
function largeChecks(papers) {
  const plot = limits();
  assert.equal(plot.height, 206);
  assert.equal(plot.table.length, 4);
  const dots = attributes(plot.svg, "circle"),
    squares = attributes(plot.svg, "rect");
  assert.equal(dots.length, 4);
  assert.equal(squares.length, 4);
  const arrows = attributes(plot.svg, "line").filter((v) =>
    ["cap", "floor"].includes(v.class),
  );
  assert.equal(arrows.length, 24);
  for (const [i, n] of [128, 512, 2048, 8192].entries()) {
    const [after, before] = largeBounds(n);
    assert.deepEqual(plot.table[i], [(2 * n).toLocaleString("en-US"), after, before]);
    const a = 78 + 62 * Math.log10(+after),
      b = 78 + 62 * Math.log10(+before);
    close(+dots[i].cx, a);
    close(+squares[i].x + 4, b);
    close(+dots[i].cy, 43 + 31 * i);
    close(+squares[i].y + 4, 43 + 31 * i);
    const left = arrows[6 * i],
      right = arrows[6 * i + 3];
    close(+left.x1, a);
    close(+left.x2, a - 22);
    close(+right.x1, b);
    close(+right.x2, b + 19);
  }
  assert(7254086562n > 600n * 12001241n);
  // e < 11/4 by the exponential sum and a geometric tail.
  assert(2n * 12001241n * 32n ** 2n < 56n * 1000000n * 21n ** 2n);
  if (papers) {
    const obstruction = read(path.join(papers.quantiles, "obstruction.tex"));
    const search = read(path.join(papers.quantiles, "search.tex"));
    for (const t of ["7254.086562", "12.001241"]) assert(obstruction.includes(t));
    assert(search.includes("12.001241") && search.includes("<56"));
  }
}
function checkMath(papers) {
  exchangeChecks(papers);
  largeChecks(papers);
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
  const rows = Array.from(
    html.matchAll(/<tr data-row="(\d+)"( hidden)?>/g),
    ([, row, flag]) => ({
      dataset: { row },
      hidden: Boolean(flag),
    }),
  );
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
    assert(html.includes('<meta name="citation_publication_date" content="2027/01/01">'));
    assert(html.includes(`<link rel="canonical" href="${host + route}">`));
    assert(html.includes(`<a href="${route + pdf}">Read the preprint (PDF)</a>`));
    assert(html.includes('src="../pqsp-quantiles/examples.js"'));
    assert(html.includes('href="../pqsp-quantiles/quantiles.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-quantiles-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    assert(html.includes('<section id="example" class="pq quantiles"'));
    assert(html.includes('aria-labelledby="example-name"'));
    assert(html.includes('<h2 id="example-name">'));
    assert(html.includes('<p id="how-to">'));
    assert(html.includes('aria-live="polite" aria-atomic="true"'));
    assert(
      html.includes(
        '<svg viewBox="0 0 356 414" role="img" aria-labelledby="' +
          name +
          "-title " +
          name +
          '-desc" aria-label="',
      ),
    );
    assert(html.includes('<title id="' + name + '-title">' + v.title + "</title>"));
    assert.equal((html.match(/<label>[^<>]+/g) || []).length, 2);
    assert.equal((html.match(/<th scope="row">/g) || []).length, v.table.length + 4);
    assert(html.includes("<summary>") && html.includes("<caption>"));
    if (v.number) assert(html.includes('aria-valuetext="' + v.number + '"'));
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
      assert.equal(key, name);
      assert(!parts.includes(".."));
      if (papers) {
        const info = fs.statSync(path.join(papers[key], ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    assert(html.includes('href="/research/pqsp-realroots/#example"'));
    assert(
      links.some(([, kind, , rel]) => kind === "blob" && rel === "quantiles/cases/cuts.json"),
    );
    const bound = limits();
    assert(html.includes(bound.svg));
    for (const [n, after, before] of bound.table) {
      assert(
        html.includes(
          '<th scope="row">' + n + "</th><td>≤ " + after + "</td><td>≥ " + before + "</td>",
        ),
      );
    }
    assert(html.includes("at least 7,254.086562") && html.includes("at most 12.001241"));
    assert(html.includes("below 56") && html.includes("without running the full search"));
    assert(html.includes("partition(roots, 64, 2)"));
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_QUANTILES_REV) assert(commits.has(process.env.PQSP_QUANTILES_REV));
}

function calculation(source) {
  let papers = source;
  if (typeof source === "string") {
    const nested = path.join(source, "problems/parallel-qsp/tradeoffs");
    const base = fs.existsSync(nested) ? nested : source;
    papers = {
      quantiles: fs.existsSync(path.join(base, "quantiles.tex"))
        ? base
        : path.join(base, "quantiles"),
    };
  }
  checkMath(papers);
  staticChecks(papers);
}
// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-quantiles-example]");
    const first = panel.locator("[name=first]");
    const second = panel.locator("[name=second]");
    assert(await panel.locator("form").isVisible());
    assert.equal(await panel.locator("label").count(), 2);
    assert.equal(await panel.getByRole("img").count(), 1);
    async function compare(...args) {
      const state = view(name, ...args);
      assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
      assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
      assert.equal(await panel.locator("svg").getAttribute("aria-label"), state.title);
      assert.deepEqual(
        await panel.locator("[data-cell]").allTextContents(),
        state.table.flat(),
      );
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
    const cases = [
      [-64, 0],
      [-63, 3],
      [-62, 1],
      [-32, 2],
      [-27, 1],
      [-5, 1],
      [0, 3],
      [1, 0],
      [32, 3],
      [37, 2],
      [59, 2],
      [63, 0],
      [64, 1],
      [64, 2],
      [64, 3],
      defaults.quantiles,
    ];
    for (const [a, b] of cases) {
      await first.fill(String(a));
      if (b !== undefined) await second.selectOption({ value: String(b) });
      await compare(a, b);
    }
    {
      await first.press("ArrowRight");
      await compare(defaults[name][0] + 1, defaults[name][1]);
      await first.press("End");
      await compare(64, defaults[name][1]);
      await first.press("Home");
      await compare(-64, defaults[name][1]);
      await first.fill(String(defaults[name][0]));
      await compare(...defaults[name]);
    }
    await summary.press("Enter");
    assert(await panel.locator("table").isHidden());
    const secondChart = page.locator("#limits svg");
    assert(await secondChart.isVisible());
    assert.equal(await secondChart.locator("desc").textContent(), limits().description);
    assert.equal(await secondChart.locator("title").textContent(), limits().title);
    const clipped = await secondChart.evaluate((svg) => {
      const box = svg.viewBox.baseVal;
      const prior = [],
        bad = [];
      for (const label of svg.querySelectorAll("text")) {
        const b = label.getBBox();
        if (b.x < 0 || b.y < 0 || b.x + b.width > box.width || b.y + b.height > box.height)
          bad.push(label.textContent);
        for (const a of prior) {
          if (
            b.x < a.x + a.width &&
            b.x + b.width > a.x &&
            b.y < a.y + a.height &&
            b.y + b.height > a.y
          )
            bad.push(label.textContent);
        }
        prior.push(b);
      }
      return bad;
    });
    assert.deepEqual(clipped, []);
    assert.deepEqual(
      await page.locator("#limits tbody tr > *").allTextContents(),
      limits().table.flatMap(([n, a, b]) => [n, "≤ " + a, "≥ " + b]),
    );
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      await panel.screenshot({
        path: path.join(process.env.PAPER_SCREENS, `pqsp-${name}-${width}.png`),
      });
    }
  }
  console.log(width, "px, parallel QSP quantile exchanges and larger bounds passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-quantiles-example]");
    const state = view(name, ...defaults[name]);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("svg").getAttribute("aria-label"), state.title);
    assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
    assert(await page.locator("#limits svg").isVisible());
    assert.equal(await page.locator("#limits svg desc").textContent(), limits().description);
    await panel.locator("summary").click();
    assert(await panel.locator("table").isVisible());
    assert.deepEqual(
      await panel.locator("[data-cell]").allTextContents(),
      state.table.flat(),
    );
    assert.equal(
      await panel.locator("tbody tr:visible").count(),
      state.table.filter((r) => r[0] !== "—").length,
    );
  }
};
module.exports = browser;

if (require.main === module) {
  const source =
    process.argv[2] === "--map"
      ? JSON.parse(process.argv[3])
      : process.argv[2] === "--papers"
        ? process.argv[3]
        : process.argv[2];
  calculation(source);
  console.log(
    "All 516 settings passed with both input and change events. Verified four split costs and both area traces.",
  );
  console.log(
    "Reconstructed the four symmetric lists through degree 16,384 and checked eight one-sided bounds.",
  );
  if (source)
    console.log(
      "Checked the original exchange data, paper statements, source links and PDF bytes.",
    );
}
