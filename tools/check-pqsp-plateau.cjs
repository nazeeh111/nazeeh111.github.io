"use strict";
// Standalone Node verification plus optional hooks for the portfolio.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const top =
  path.basename(__dirname) === "tools" ? path.dirname(__dirname) : __dirname;
const base = path.join(
  top,
  fs.existsSync(path.join(top, "atlas/pqsp-plateau")) ? "atlas" : "research",
  "pqsp-plateau",
);
const read = (f) => fs.readFileSync(f, "utf8");
const { view, mount, cases } = require(path.join(base, "examples.js"));
const html = read(path.join(base, "index.html"));
const standard = [
  [10, 2, 52, "4.036222"],
  [13, 3, 2025, "2.538457"],
  [15, 3, 17514, "7.946662"],
  [20, 4, 215808, "30.710234"],
];
const route = "/research/pqsp-plateau/";
const key = "plateau";
const title = "Flat maxima and balanced polynomial factors";
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const sum = (row) => row.reduce((a, b) => a + b, 0);
const abs = (x) => (x < 0n ? -x : x);
const max = (x, y) => (x < y ? y : x);
const cmp = (x, y, eps = 0.005001) =>
  assert(Math.abs(Number(x) - Number(y)) <= eps, x + " vs " + y);
const number = (x) => x.toLocaleString("en-US");
const unit = 1000000n;
const grid = 1n << 44n;
const rounded = (a, b) => (2n * a * unit + b) / (2n * b);

// Independent integer implementation. The log derivative decreases
// between consecutive real roots. Isolate its zero to one grid step,
// then bound every distance on the bracket before taking the product.
function finite(row, a) {
  const { n, k, q, ways, ratio, sites, counts, witness, profiles } = row;
  assert.deepEqual([n, k, ways, ratio], standard[a]);
  assert.equal(q, Math.floor(n / k));
  assert.equal(sum(counts), n);
  assert.equal(sites.length, counts.length);
  assert(
    sites.every(
      (u, i) =>
        Number.isInteger(u) && Math.abs(u) <= 1e6 && (!i || u > sites[i - 1]),
    ),
  );
  assert(counts.every((t) => Number.isInteger(t) && t > 0));
  assert.equal(row.marked, a === 2);
  const sizes = seq(k).map((i) => q + Number(i < n % k));
  assert.deepEqual(witness.map(sum), sizes);
  assert.deepEqual(
    sites.map((_, i) => sum(witness.map((r) => r[i]))),
    counts,
  );
  for (const w of witness)
    assert(
      w.length === sites.length &&
        w.every((z) => Number.isInteger(z) && z >= 0),
    );
  const memo = new Map();
  function norm(weights) {
    const id = weights.join(",");
    if (memo.has(id)) return memo.get(id);
    const roots = sites.flatMap((t, i) =>
      weights[i] ? [[BigInt(t) * grid, BigInt(weights[i])]] : [],
    );
    const evaluate = (x) =>
      roots.reduce((u, [s, c]) => u * abs(x - s) ** c, 1n);
    function positive(x) {
      let top = 0n,
        bottom = 1n;
      for (const [s, c] of roots) {
        top = top * (x - s) + c * bottom;
        bottom *= x - s;
      }
      return top !== 0n && top > 0n === bottom > 0n;
    }
    let L = max(evaluate(-unit * grid), evaluate(unit * grid)),
      H = L;
    for (let i = 1; i < roots.length; i++) {
      let l = roots[i - 1][0],
        h = roots[i][0];
      while (h - l > 1n) {
        const mid = (l + h) >> 1n;
        if (positive(mid)) l = mid;
        else h = mid;
      }
      L = max(L, evaluate(l));
      H = max(
        H,
        roots.reduce((v, [t, c]) => v * max(abs(t - l), abs(t - h)) ** c, 1n),
      );
    }
    assert(0n < L && L <= H);
    const pair = [L, H];
    memo.set(id, pair);
    return pair;
  }
  const computed = new Map();
  function solve(left, j) {
    const id = j + "|" + left.join(",");
    if (computed.has(id)) return computed.get(id);
    if (j === k - 1) {
      assert.equal(sum(left), sizes[j]);
      return [1, ...norm(left)];
    }
    let count = 0,
      bestLow,
      bestHigh;
    const rem = left.slice(),
      row = left.map(() => 0);
    function allocate(i, n) {
      if (i === left.length) {
        if (n !== 0) return;
        const [l, h] = norm(row),
          [ways, L, H] = solve(rem, j + 1);
        count += ways;
        if (bestLow === undefined || l * L < bestLow) bestLow = l * L;
        if (bestHigh === undefined || h * H < bestHigh) bestHigh = h * H;
        return;
      }
      for (let d = 0; d <= Math.min(n, left[i]); d++) {
        row[i] = d;
        rem[i] = left[i] - d;
        allocate(i + 1, n - d);
      }
    }
    allocate(0, sizes[j]);
    assert(count > 0);
    const out = [count, bestLow, bestHigh];
    computed.set(id, out);
    return out;
  }
  const [total, l, h] = solve(counts, 0);
  const [p, P] = norm(counts);
  assert.equal(total, ways);
  const expected = BigInt(ratio.replace(".", ""));
  assert.equal(rounded(l, P), expected);
  assert.equal(rounded(h, p), expected);
  assert.equal(
    rounded(
      witness.reduce((v, w) => v * norm(w)[1], 1n),
      p,
    ),
    expected,
  );
  const samples = Array.from(
    new Set([...seq(201).map((t) => (t - 100) * 10000), ...sites]),
  ).sort((x, y) => x - y);
  assert.equal(profiles.length, k + 1);
  for (const [r, row] of [counts, ...witness].entries()) {
    const [lo, hi] = norm(row);
    assert.equal(profiles[r].length, samples.length);
    for (const [j, x] of samples.entries()) {
      const v = sites.reduce(
        (v, t, u) => v * (abs(BigInt(x - t)) * grid) ** BigInt(row[u]),
        1n,
      );
      assert.equal(rounded(v, hi), BigInt(profiles[r][j]));
      assert.equal(rounded(v, lo), BigInt(profiles[r][j]));
    }
  }
  assert(
    html.includes(
      '<th scope="row">' +
        n +
        "</th><td>" +
        k +
        "</td><td>" +
        number(ways) +
        "</td><td>" +
        ratio +
        "</td>",
    ),
  );
  return { samples, total, readings: samples.length * (k + 1) };
}
function lawTest() {
  const r = 0.6,
    v = 0.8;
  let lo = 0,
    hi = v;
  for (let i = 0; i < 55; i++) {
    const t = (lo + hi) / 2;
    if (t * Math.atanh(t / v) < Math.log(3)) lo = t;
    else hi = t;
  }
  const alpha = (lo + hi) / 2,
    b = r / Math.sqrt(1 - alpha * alpha);
  const s = Math.sqrt((1 - alpha) / (1 + alpha)),
    p = r / (1 + v);
  const D = Math.log((1 - s * p) / (s - p)),
    C = Math.log((1 + s * p) / (s + p)),
    det = D * D - C * C;
  assert(D > C && C > 0);
  assert.deepEqual(cases.law, {
    r: "3/5",
    v: "4/5",
    alpha: alpha.toFixed(9),
    b: b.toFixed(9),
    D: D.toFixed(9),
    C: C.toFixed(9),
    determinant: det.toFixed(9),
  });
  assert(
    html.includes((alpha / 2).toFixed(6)) &&
      html.includes(b.toFixed(9)) &&
      html.includes(det.toFixed(9)),
  );
  let n = 0;
  for (const [i, side] of cases.sides.entries()) {
    for (const [u, d] of side) {
      const x = +u,
        z = Math.sqrt(1 - (r / x) ** 2);
      assert.equal(Number(x > b), i);
      const gap =
        Math.atanh(z) +
        alpha * 0.5 * Math.log(Math.abs((z - alpha) / (z + alpha)));
      cmp(gap, d, 5.001e-7);
      if (x !== 1 && x !== r) assert(+d < 0);
      n++;
    }
  }
  assert.equal(n, 131);
  for (const i of [4, 8, 16]) {
    const q = 2 ** i;
    assert(
      html.includes(
        '<th scope="row">' +
          number(q) +
          "</th><td>1</td><td>" +
          i +
          "</td><td>" +
          2 ** (i / 2) +
          "</td>",
      ),
    );
    assert(Math.floor((3 * q * alpha) / 2) >= Math.max(2 ** (i / 2), i));
  }
  const [, u, w] = cases.samples;
  assert.deepEqual(w.sites, [-1e6, ...u.sites, 1e6]);
  assert.deepEqual(w.counts, [1, ...u.counts, 1]);
  const [p13, p15] = [u.ratio, w.ratio].map(Number);
  assert(
    (p15 - 5e-7) / (p13 + 5e-7) > 3.125 && (p15 + 5e-7) / (p13 - 5e-7) < 3.135,
  );
  assert(html.includes("about 3.13"));
}
function curves(i, info) {
  const row = cases.samples[i],
    sample = new Map(info.samples.map((x, j) => [x, j]));
  const gap = new Map(
    cases.sides
      .flat()
      .map(([a, b]) => [Math.round(Number(a) * 1000), Number(b)]),
  );
  const size = row.k;
  const first = view(key, i, 0);
  const poly = Array.from(
    first.svg.matchAll(/<polyline class="(trace|full)" points="([^"]+)"\/>/g),
    (m) => [m[1], m[2].split(" ").map((s) => s.split(",").map(Number))],
  );
  assert.equal(poly.length, 5 + size);
  for (const [a, side] of poly.slice(0, 4).entries()) {
    const sign = a >= 2 ? 1 : -1;
    const values = cases.sides[a % 2].map(([x, y]) => [Number(x), Number(y)]);
    if (a % 2 === 1) values.reverse();
    const keep = values.filter(([x, y]) => y >= -1.5);
    assert.equal(side[1].length, keep.length + 1);
    keep.forEach(([x, y], z) => {
      cmp(side[1][z][0], 190 + 148 * sign * x);
      cmp(side[1][z][1], 46 - 44 * y);
    });
    const [u, v] = keep.at(-1),
      [a0, b0] = values[keep.length];
    const end = u + ((a0 - u) * (-1.5 - v)) / (b0 - v);
    cmp(side[1].at(-1)[0], 190 + 148 * sign * end);
    assert.equal(side[1].at(-1)[1], 112);
  }
  for (const [k, [style, values]] of poly.slice(4).entries()) {
    assert.equal(style, k ? "trace" : "full");
    assert.equal(values.length, info.samples.length);
    values.forEach(([x, y], t) => {
      cmp(x, 190 + (148 * info.samples[t]) / 1e6);
      cmp(y, 209 + 57 * k - (43 * row.profiles[k][t]) / 1e6);
    });
  }
  const fix = (v) => v.toFixed(6).replace("-", "−");
  for (let j = 0; j <= 200; j++) {
    const x = (j - 100) / 100,
      v = view(key, i, j),
      ix = sample.get((j - 100) * 10000);
    const p = Math.abs(j - 100) <= 60 ? 0 : gap.get(Math.abs(j - 100) * 10);
    assert(Number.isFinite(p));
    const coords = row.profiles.map((series) => series[ix] / 1e6);
    assert.equal(v.number, x.toFixed(2).replace("-", "−"));
    assert.equal(v.height, 259 + 57 * size);
    assert.equal(v.headline, "Minimum cost ≈ " + row.ratio);
    assert(v.detail.includes(fix(coords[0])));
    assert.equal(v.detail.includes("potential is maximal"), p === 0);
    if (p) assert(v.detail.includes(fix(-p) + " below"));
    assert.equal(
      v.note,
      coords
        .slice(1)
        .map((val, k) => String.fromCharCode(65 + k) + " = " + fix(val))
        .join(" · "),
    );
    assert.deepEqual(
      v.table.map((r) => r[1]),
      [
        String(row.n),
        row.witness.map(sum).join(", "),
        number(row.ways),
        row.marked ? "One at each" : "None",
        fix(p),
        ...coords.map(fix),
        ...Array(4 - size).fill("—"),
      ],
    );
    const markers = [
      ...v.svg.matchAll(
        /<circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" class="marker"\/>/g,
      ),
    ];
    assert.equal(markers.length, size + 2);
    for (const [t, dot] of markers.entries()) {
      cmp(dot[1], 190 + 148 * x);
      cmp(
        dot[2],
        t === 0
          ? 46 - 44 * Math.max(p, -1.5)
          : 209 + 57 * (t - 1) - 43 * coords[t - 1],
      );
    }
    assert(v.svg.includes("Flat maximum"));
    assert(!v.svg.includes("NaN"));
  }
}
const config = { plateau: { a: 4, start: 160, lo: 0, hi: 200, step: 1 } };
const fields = [
  ["number", "number"],
  ["readout", "headline"],
  ["note", "detail"],
  ["explain", "note"],
];

function panelControls(key, html) {
  const { a, start, lo, hi, step } = config[key];
  const selector = html.match(/<select name="first">(.+?)<\/select>/)[1];
  const options = Array.from(
    selector.matchAll(/<option value="(\d+)"( selected)?>([^<]+)<\/option>/g),
  );
  assert.deepEqual(
    options.map((m) => +m[1]),
    seq(a),
  );
  assert.deepEqual(
    options.filter((m) => m[2]).map((m) => +m[1]),
    [2],
  );
  const expected = standard.map(
    ([n, k]) => "Degree " + n + " · " + k + " factors",
  );
  assert.deepEqual(
    options.map((m) => m[3]),
    expected,
  );
  const range = html.match(
    /<input type="range" name="second" min="(\d+)" max="(\d+)" value="(\d+)" step="(\d+)" aria-label="([^"]+)" aria-valuetext="([^"]+)">/,
  );
  assert.deepEqual(range.slice(1, 5).map(Number), [lo, hi, start, step]);
  const initial = view(key, 2, start);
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
  const first = { value: "2" },
    second = {
      value: String(start),
      defaultValue: String(start),
      setAttribute(k, v) {
        this[k] = v;
      },
    },
    restore = new EventTarget();
  form.elements = { namedItem: (k) => ({ first, second, restore })[k] };
  const nodes = {
    form,
    svg: {
      setAttribute(k, v) {
        this[k] = v;
      },
    },
  };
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
    assert.equal(nodes.svg.viewBox, "0 0 356 " + v.height);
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
  match(2, start);
  for (const type of ["input", "change"]) {
    for (let i = 0; i < a; i++) {
      first.value = String(i);
      for (let j = lo; j <= hi; j += step) {
        second.value = String(j);
        form.dispatchEvent(new Event(type));
        match(i, j);
      }
      restore.dispatchEvent(new Event("click"));
      match(2, start);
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
function staticPage(arg) {
  let papers = arg?.plateau || arg;
  if (papers) {
    const nested = path.join(papers, "problems/parallel-qsp/tradeoffs");
    if (fs.existsSync(nested)) papers = nested;
    if (!fs.existsSync(path.join(papers, "plateau.tex")))
      papers = path.join(papers, "plateau");
  }
  const local = fs.readFileSync(path.join(base, "plateau.pdf"));
  assert(local.length > 350000 && local.subarray(0, 5).toString() === "%PDF-");
  if (papers) {
    assert.deepEqual(local, fs.readFileSync(path.join(papers, "plateau.pdf")));
    const input = (name) =>
      JSON.parse(read(path.join(papers, "cases", name + ".json")));
    const laws = input("laws"),
      samples = input("samples");
    assert.deepEqual(cases.law, laws.laws[1]);
    assert.deepEqual(cases.sides, laws.right_half);
    assert.deepEqual(
      cases.samples.map(({ profiles, ...v }) => v),
      samples.samples,
    );
    assert.equal(samples.denominator, 1e6);
    const d = cases.samples[2];
    const grid = Array.from(
      new Set([...d.sites, ...seq(201).map((i) => (i - 100) * 10000)]),
    ).sort((a, b) => a - b);
    const curves = Object.values(samples.curve);
    assert.equal(curves.length, 4);
    curves.forEach((series, s) => {
      assert.equal(series.length, 207);
      series.forEach(([x, y], i) => {
        assert.equal(x, (grid[i] / 1e6).toFixed(6));
        assert.equal(y, (d.profiles[s][i] / 1e6).toFixed(6));
      });
    });
    console.log(
      "Matched the source PDF, both data files, 131 limiting samples and all 828 Figure 2 values.",
    );
  }
  const initial = view(key, 2, 160);
  const host = "https://nazeeh111.github.io";
  assert(html.includes("<h1>" + title + "</h1>"));
  for (const [field, text] of [
    ["citation_title", title],
    ["citation_author", "Abdul-Hadi, Nazeeh"],
    ["citation_pdf_url", host + route + "plateau.pdf"],
    ["citation_abstract_html_url", host + route],
    ["citation_publication_date", "2027/01/01"],
  ])
    assert(html.includes('<meta name="' + field + '" content="' + text + '">'));
  for (const tag of [
    'data-experiment="plateau" data-plateau-example aria-labelledby="example-name"',
    'href="/research/pqsp-plateau/plateau.pdf"',
    'href="../pqsp-plateau/plateau.css"',
    'src="../pqsp-plateau/examples.js"',
    '<form hidden aria-describedby="how-to">',
    '<button name="restore" type="button">Reset</button>',
    '<div class="reading" aria-live="polite" aria-atomic="true">',
    "<strong data-readout>" + initial.headline + "</strong>",
    "<p data-note>" + initial.detail + "</p>",
    "<p data-explain>" + initial.note + "</p>",
    '<svg viewBox="0 0 356 ' +
      initial.height +
      '" role="img" aria-labelledby="plateau-title plateau-desc">' +
      initial.svg +
      "</svg>",
    "0.317149 to 0.996314",
    "The theorem gives no matching lower estimate",
  ])
    assert(html.includes(tag), tag.slice(0, 55));
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, list] of html.matchAll(
    /aria-(?:labelledby|describedby)="([^"]+)"/g,
  ))
    list.split(" ").forEach((id) => assert(ids.includes(id)));
  const css = read(path.join(base, "plateau.css"));
  assert(css.includes("forced-colors: active") && css.includes("@media print"));
  const links = [
    ...html.matchAll(
      /href="https:\/\/github\.com\/nazeeh111\/open-physics\/(blob|tree)\/([a-f0-9]{40})\/problems\/parallel-qsp\/tradeoffs\/plateau(\/[^"]+)?"/g,
    ),
  ];
  assert.equal(links.length, html.match(/href="https:\/\/github\.com/g).length);
  const revs = new Set(links.map((m) => m[2]));
  assert.equal(revs.size, 1);
  if (process.env.PQSP_PLATEAU_REV)
    assert(revs.has(process.env.PQSP_PLATEAU_REV));
  assert(links.some((m) => m[1] === "tree" && !m[3]));
  const files = new Set();
  for (const [, kind, , leaf] of links)
    if (kind === "blob") {
      assert(leaf && !leaf.includes("..") && !leaf.includes("//"));
      files.add(leaf.slice(1));
      if (papers)
        assert(fs.statSync(path.join(papers, leaf.slice(1))).isFile());
    }
  for (const n of [
    "intro.tex",
    "checks.tex",
    "example.tex",
    "software/flatlaw.py",
    "software/samples.py",
    "cases/laws.json",
    "cases/samples.json",
    "arxiv/plateau.tar.gz",
  ])
    assert(files.has(n), n);
  panelControls(key, html);
}
function verify(arg) {
  lawTest();
  const all = cases.samples.map(finite);
  all.forEach((info, i) => curves(i, info));
  assert.equal(sum(all.map((r) => r.total)), 235399);
  assert.equal(sum(all.map((r) => r.readings)), 3322);
  staticPage(arg);
  console.log(
    "Verified all four six-place minima over 235,399 assignments and 3,322 normalized readings.",
  );
  console.log(
    "Checked all 804 slider settings, both event types, reset, static content, root counts, plot geometry and source links.",
  );
}
// The host supplies a browser and overflow test. Exercise all settings in the
// page, then use native controls at representative points of each curve.
async function browser(page, width, noOverflow) {
  if (width === 320) verify();
  {
    const cfg = config[key];
    await page.goto(route + "#example");
    const panel = page.locator("[data-plateau-example]");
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
          height: frame.height,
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
        height: v.height,
        title: v.title,
        desc: v.description,
        values: [v.number, v.headline, v.detail, v.note],
        rows: v.table.map((row) => row[1]),
        name: v.number,
        clipped: 0,
      });
      await noOverflow();
    }
    await compare(2, cfg.start);
    await first.focus();
    await first.press("Tab");
    assert(await second.evaluate((el) => el === document.activeElement));
    await second.press("ArrowRight");
    await compare(2, cfg.start + cfg.step);
    await second.press("Tab");
    assert(await reset.evaluate((el) => el === document.activeElement));
    await reset.press("Enter");
    await compare(2, cfg.start);
    await summary.press("Enter");
    assert(await panel.locator("table").isVisible());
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
    await compare(2, cfg.start);
    await summary.press("Enter");
    assert(await panel.locator("table").isHidden());
    if (process.env.PAPER_SCREENS)
      await panel.screenshot({
        path: path.join(
          process.env.PAPER_SCREENS,
          "pqsp-" + key + "-" + width + ".png",
        ),
      });
    for (const title of ["#counts", "#conditions"]) {
      const details = page.locator(title + " summary");
      await details.press("Enter");
      assert(await page.locator(title + " details[open]").isVisible());
      await noOverflow();
      await details.press("Enter");
    }
  }
  console.log(width, "px, plateau examples passed");
}
browser.plain = async function (page) {
  {
    await page.goto(route + "#example");
    const panel = page.locator("[data-plateau-example]");
    const v = view(key, 2, config[key].start);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("svg desc").textContent(), v.description);
    assert.equal(await panel.locator("[data-readout]").innerText(), v.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), v.detail);
    await panel.locator("summary").click();
    assert(await panel.locator("table").isVisible());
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
