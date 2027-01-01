"use strict";
// Standalone check of the paper reader. No network, browser or packages
// required. Also exports the two page hooks used by tools/browse.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = ["atlas", "../atlas", "../research"]
  .map((p) => path.resolve(__dirname, p))
  .find((p) => fs.existsSync(path.join(p, "pqsp-radial", "examples.js")));
assert(root, "Expected the radial reader in atlas or research");
const file = (part) => path.join(root, "pqsp-radial", part);
const read = (f) => fs.readFileSync(f, "utf8");
const { view, mount } = require(file("examples.js"));
const rev = "652453e41c8185db5d124d30a5ad2fca00b7b221";
const pdfDigest =
  "4dc75a49c46953a3d5c7b4cb2ff125923145589ebcc2ba5afc8b8ca4a965bcc9";
const title =
  "Balanced factors of real-rooted polynomials below the one-third exponent";
const route = "/research/pqsp-radial/";
const site = "https://nazeeh111.github.io";
const defaults = { radial: [8, 0] };
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const settings = {
  radial: seq(15).flatMap((i) => seq(3).map((j) => [i + 1, j])),
};
const keys = Object.keys(settings);
const close = (x, y, tolerance = 0.00051) =>
  assert(Math.abs(Number(x) - y) < tolerance, x + " vs " + y);
function tags(svg, tag) {
  return Array.from(
    svg.matchAll(new RegExp("<" + tag + " ([^>]+)>", "g")),
    ([, s]) =>
      Object.fromEntries(
        Array.from(s.matchAll(/([\w-]+)="([^"]*)"/g), ([, k, v]) => [k, v]),
      ),
  );
}

// Independent certificate for all three q=128 examples in Section 14.
// The only root that is not rational is the central one. Bound it here
// on a decimal lattice distinct from the paper's dyadic refinement.
// All displayed ratios are for the product of norms, with no squaring.
const gap = 10n ** 22n,
  unit = 1920n * gap,
  X = (7n * unit) / 8n,
  inner = unit - 15n * gap;
const abs = (x) => (x < 0n ? -x : x);
const max = (...xs) => xs.reduce((a, b) => (a > b ? a : b));
function isolate(lo, hi, positive) {
  assert(!positive(lo) && positive(hi));
  while (hi - lo > 1n) {
    const m = (hi + lo) / 2n;
    if (positive(m)) hi = m;
    else lo = m;
  }
  return [lo, hi];
}
const [a0, a1] = isolate(
  0n,
  unit / 4n,
  (t) => (X + t) ** 256n > 15n * (X - t) ** 256n,
);
function group(points) {
  const total = new Map();
  for (const z of points) total.set(z, (total.get(z) || 0n) + 1n);
  return [...total];
}
const at = (sites, t) => sites.reduce((v, [z, m]) => v * abs(t - z) ** m, 1n);
// For u in [1/2,127/128], log |F| has decreasing derivative.
// Bracket its stationary point for an upper envelope, replacing
// the central root by the smaller of its two possible endpoints.
// Coalesce duplicates and propagate the signed rational derivative
// exactly, without fixed precision reciprocal calculations.
function half(points, degree, sign) {
  const copies = BigInt(degree - points.length);
  const row = group(points.map((t) => sign * t));
  const [z0, z1] = sign === 1n ? [a0, a1] : [-a1, -a0];
  const upper = [...row, [z0, copies]];
  const decreasing = (u) => {
    let p = 0n,
      q = 1n;
    for (const [z, m] of upper) {
      assert.notEqual(u, z);
      p = p * (u - z) + q * m;
      q = q * (u - z);
    }
    return p !== 0n && p < 0n !== q < 0n;
  };
  // Interior endpoints avoid a root on the right boundary.
  let left = unit / 2n + 1n,
    right = inner - 1n;
  if (!decreasing(right)) {
    left = right;
    right = inner;
  } else if (decreasing(left)) {
    right = left;
    left = unit / 2n;
  } else [left, right] = isolate(left, right, decreasing);
  const cap = (lo, hi) => {
    const roots = row.reduce(
      (v, [t, m]) => v * max(abs(lo - t), abs(hi - t)) ** m,
      1n,
    );
    const center =
      max(abs(lo - z0), abs(hi - z0), abs(lo - z1), abs(hi - z1)) ** copies;
    return roots * center;
  };
  // The two outer intervals have no assumed concavity.
  const high = max(cap(0n, unit / 2n), cap(left, right), cap(inner, unit));
  const probe = right === inner ? left : right;
  assert(probe > unit / 2n && probe < inner);
  const low = at(row, probe) * (probe - z1) ** copies;
  assert(0n < low && low <= high);
  return { low, high };
}
function optimum(mode) {
  const left = seq(31).map((k) =>
    mode === 0 ? Math.min(15, Math.floor(k / 2) + 1) : mode === 1 ? 1 : 15,
  );
  const right = seq(30).map((k) =>
    mode === 0 ? 15 - Math.floor(k / 2) : mode === 1 ? 15 : 1,
  );
  const L = left.map((i) => -unit + BigInt(i) * gap),
    R = right.map((i) => unit - BigInt(i) * gap);
  const pick = (i, j) => [
    L.slice(0, i).concat(R.slice(0, j)),
    L.slice(i).concat(R.slice(j)),
  ];
  const norm = (points, n) => {
    const a = half(points, n, 1n),
      b = half(points, n, -1n);
    return { low: max(a.low, b.low), high: max(a.high, b.high) };
  };
  const H = norm(L.concat(R), 256);
  // Supply the proposed split as a feasible upper bound only.
  const [F, G] = pick(16, 15);
  const ceiling = norm(F, 128).high * norm(G, 128).high;
  // F has more left than right roots after exchanging labels, since
  // the total excess is exactly one. At ordered probes the ratio of
  // distances is increasing in the root on either band. Thus the
  // smallest coordinates on each band minimize every such test.
  // First exclude counts at ±7/8, then improve probes as necessary.
  function bounds(band) {
    return seq(band.length + 1).map((i) =>
      band.reduce((p, t, k) => p * abs((k < i ? X : -X) - t), 1n),
    );
  }
  const leftBound = bounds(L),
    rightBound = bounds(R);
  const central = seq(62).map(
    (sum) => (X - a1) ** BigInt(128 - sum) * (X + a0) ** BigInt(67 + sum),
  );
  let tested = 0,
    low = ceiling,
    refined = 0;
  const winners = [];
  for (let i = 1; i <= 31; i++)
    for (let j = 0; j < i; j++) {
      tested++;
      let bound = leftBound[i] * rightBound[j] * central[i + j];
      if (bound > ceiling) continue;
      refined++;
      const [u, v] = pick(i, j);
      bound = max(bound, half(u, 128, 1n).low * half(v, 128, -1n).low);
      if (bound <= ceiling) {
        winners.push([i, j]);
        low = bound;
      }
    }
  assert.equal(tested, 496);
  assert.deepEqual(winners, [[16, 15]]);
  // Any inverted pair of distinct positions costs at least
  // 1+1/(4*1920) at the same probes, ruling out every nonprefix.
  assert(low * 7681n > ceiling * 7680n);
  const floor = (low * 10n ** 12n) / H.high;
  assert.equal(floor, (ceiling * 10n ** 12n) / H.low);
  const digits = String(floor);
  const value = digits.slice(0, -12) + "." + digits.slice(-12);
  return { left, right, value, refined };
}

function controls(key, panel) {
  const init = view(key, ...defaults[key]);
  const f = panel.match(
    /<input type="range" name="first" min="(-?\d+)" max="(\d+)" step="1" value="(\d+)"/,
  );
  assert(f);
  const first = {
    value: f[3],
    setAttribute(k, v) {
      this[k] = v;
    },
  };
  const opt = Array.from(panel.matchAll(/<option value="(\d+)"( selected)?>/g));
  const second = opt.length ? { value: opt.find((m) => m[2])[1] } : null;
  const options = seq(Number(f[2]) - Number(f[1]) + 1).map(
    (i) => Number(f[1]) + i,
  );
  assert.deepEqual(
    second
      ? options.flatMap((i) => opt.map((m) => [i, Number(m[1])]))
      : options.map((i) => [i]),
    settings[key],
  );
  assert.deepEqual(
    second ? [+first.value, +second.value] : [+first.value],
    defaults[key],
  );
  const cells = Array.from(
    panel.matchAll(/<td data-cell="(\d+-\d+)">([^<]+)<\/td>/g),
    ([, cell, textContent]) => ({ dataset: { cell }, textContent }),
  );
  assert.deepEqual(
    cells.map((v) => v.textContent),
    init.table.flat(),
  );
  assert.deepEqual(
    cells.map((v) => v.dataset.cell),
    init.table.map((_, i) => i + "-0"),
  );
  assert.equal((panel.match(/<label>/g) || []).length, second ? 2 : 1);
  for (const s of [
    "<form hidden aria-describedby=",
    'aria-live="polite" aria-atomic="true"',
    "<summary>",
    "<caption>",
    '<th scope="row">',
    'aria-valuetext="' + init.number + '"',
    "<strong data-readout>" + init.headline + "</strong>",
    "<p data-note>" + init.detail + "</p>",
    'data-number="first">' + init.number + "</span>",
  ])
    assert(panel.includes(s), s);
  const graphic = panel.match(
    /<svg viewBox="0 0 356 (\d+)" role="img" aria-labelledby="([^"]+)" aria-label="([^"]+)">\s*(.*?)\s*<\/svg>/s,
  );
  assert(graphic);
  assert.deepEqual(graphic.slice(1), [
    String(init.height),
    key + "-title " + key + "-desc",
    init.title,
    init.svg,
  ]);
  const form = new EventTarget();
  form.hidden = true;
  form.elements = { namedItem: (k) => ({ first, second })[k] };
  const nodes = {
    form,
    svg: {
      setAttribute(k, v) {
        this[k] = v;
      },
    },
    "[data-number]": {},
    "[data-note]": {},
    "[data-readout]": {},
  };
  mount({
    dataset: { experiment: key },
    querySelector: (k) => nodes[k],
    querySelectorAll: (k) => (k === "[data-cell]" ? cells : []),
  });
  assert.equal(form.hidden, false);
  assert.equal(
    form.dispatchEvent(new Event("submit", { cancelable: true })),
    false,
  );
  function compare(v) {
    assert.equal(nodes.svg.innerHTML, v.svg);
    assert.equal(nodes.svg["aria-label"], v.title);
    assert.equal(nodes["[data-note]"].textContent, v.detail);
    assert.equal(nodes["[data-readout]"].textContent, v.headline);
    assert.equal(nodes["[data-number]"].textContent, v.number);
    assert.equal(first["aria-valuetext"], v.number);
    assert.deepEqual(
      cells.map((v) => v.textContent),
      v.table.flat(),
    );
    assert(!/undefined|NaN|Infinity/.test(v.svg));
    assert(
      v.svg.startsWith(
        `<title id="${key}-title">${v.title}</title><desc id="${key}-desc">${v.description}</desc>`,
      ),
    );
  }
  compare(init);
  for (const type of ["input", "change"])
    for (const args of settings[key]) {
      first.value = String(args[0]);
      if (second) second.value = String(args[1]);
      form.dispatchEvent(new Event(type));
      compare(view(key, ...args));
    }
}

function paperPath(input) {
  if (!input) return;
  if (typeof input === "object") {
    assert.equal(typeof input.radial, "string");
    input = input.radial;
  }
  return [
    input,
    path.join(input, "radial"),
    path.join(input, "problems/parallel-qsp/tradeoffs/radial"),
  ].find((p) => fs.existsSync(path.join(p, "radial.tex")));
}
function pages(source) {
  const paper = paperPath(source);
  if (source)
    assert(
      paper,
      "Expected a project root, tradeoffs directory or radial directory",
    );
  const html = read(file("index.html")),
    pdf = fs.readFileSync(file("radial.pdf"));
  assert.equal(createHash("sha256").update(pdf).digest("hex"), pdfDigest);
  if (process.env.PQSP_RADIAL_REV)
    assert.equal(process.env.PQSP_RADIAL_REV, rev);
  for (const s of [
    "<title>" + title + "</title>",
    "<h1>" + title + "</h1>",
    'href="../style.css"',
    'href="../pqsp-guide/examples.css"',
    'href="../pqsp-radial/radial.css"',
    'defer src="../pqsp-radial/examples.js"',
    '<link rel="canonical" href="' + site + route + '">',
    'href="' + route + 'radial.pdf"',
    'href="/research/pqsp-effective/#example"',
    'href="/research/pqsp-guide/"',
    '<section id="example" class="pq radial"',
    "1 January 2027",
    "1.247 to 2.311",
    "496 possible pairs",
    "195 roots",
    "2.799064038695",
    "The optimal exponent is open.",
    "α &lt; 1/3",
    "python3 -BSO software/bands.py",
  ])
    assert(html.includes(s), s);
  for (const [k, v] of Object.entries({
    title,
    author: "Abdul-Hadi, Nazeeh",
    author_orcid: "0009-0002-8713-2577",
    publication_date: "2027/01/01",
    language: "en",
    pdf_url: site + route + "radial.pdf",
    abstract_html_url: site + route,
  }))
    assert(html.includes(`<meta name="citation_${k}" content="${v}">`), k);
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, refs] of html.matchAll(
    /aria-(?:describedby|labelledby)="([^"]+)"/g,
  ))
    for (const id of refs.split(" ")) assert(ids.includes(id), id);
  assert.equal((html.match(/<svg /g) || []).length, 1);
  const sections = Array.from(
    html.matchAll(
      /<section [^>]*data-experiment="(\w+)" data-radial-example[^>]*>([\s\S]*?)<\/section>/g,
    ),
  );
  assert.deepEqual(
    sections.map((m) => m[1]),
    keys,
  );
  for (const [, k, s] of sections) controls(k, s);
  const css = read(file("radial.css"));
  assert(
    css.includes("forced-colors: active") &&
      css.includes("@media print") &&
      css.includes("[hidden]"),
  );
  assert(!/https?:|@import|url\(/.test(css));
  const urls = Array.from(
    html.matchAll(/href="(https:\/\/github\.com\/[^"]+)"/g),
    (m) => m[1],
  );
  assert.equal(urls.length, (html.match(/github\.com/g) || []).length);
  const targets = new Set();
  for (const url of urls) {
    const m = url.match(
      /^https:\/\/github\.com\/nazeeh111\/open-physics\/(blob|tree)\/([0-9a-f]{40})\/problems\/parallel-qsp\/tradeoffs\/radial(?:\/([a-zA-Z0-9._\/-]+))?$/,
    );
    assert(m, url);
    const [, kind, sha, name = ""] = m;
    assert.equal(sha, rev);
    assert(!name.startsWith("/") && !name.includes(".."));
    targets.add(name);
    if (paper) {
      const f = fs.statSync(path.join(paper, name));
      assert(kind === "tree" ? f.isDirectory() : f.isFile());
    }
  }
  for (const ref of [
    "",
    "arxiv/radial.tar.gz",
    "software/bands.py",
    "checks.tex",
    "result.tex",
    "cases/bands.json",
    "bands-table.tex",
  ])
    assert(targets.has(ref), ref);
  if (path.basename(root) === "atlas") {
    const catalog = JSON.parse(read(path.join(root, "links.json"))).radial;
    assert.equal(catalog.title, title);
    assert(
      html.includes(`<meta name="description" content="${catalog.blurb}">`),
    );
    assert(/parallel qsp factorization/i.test(catalog.blurb));
    assert(catalog.action.length > 0 && catalog.action.length <= 35);
    assert.equal(catalog.links.length, 3);
    for (const [url, label] of catalog.links)
      assert(html.includes(`<a href="${url}">${label}</a>`));
  }
  if (paper) {
    const src = (part) => read(path.join(paper, part));
    assert(pdf.equals(fs.readFileSync(path.join(paper, "radial.pdf"))));
    assert(src("radial.tex").includes("pdftitle={" + title + "}"));

    assert(src("result.tex").includes("\\alpha<1/3"));
    assert(src("result.tex").includes("K_k(P)^{1/k}\\le C(1+M/k)^\\alpha"));
    for (const fragment of ["(x+a)^{2q}=b(x-a)^{2q}", "$(i,j)=(b+1,b)$"])
      assert(src("checks.tex").includes(fragment));
    const table = src("bands-table.tex");
    // JSON contains integers larger than the JavaScript safe range.
    // Read their literal decimal strings before parsing.
    const data = JSON.parse(
      src("cases/bands.json").replace(
        /("(?:denominator|center_lower_numerator|center_upper_numerator)"\s*:\s*)(\d+)/g,
        '$1"$2"',
      ),
    );
    assert.equal(data.length, 6);
    const list = data.filter((r) => r.q === 128);
    assert.equal(list.length, 3);
    for (const [mode, r] of list.entries()) {
      const solution = results[mode];
      assert.equal(r.pattern, ["grid", "1,b", "b,1"][mode]);
      assert.deepEqual(
        [
          r.m,
          r.b,
          r.winning_left,
          r.winning_right,
          r.count_pairs,
          r.refined_pairs,
        ],
        [8, 15, 16, 15, 496, solution.refined],
      );
      assert.equal(r.ratio_truncated, solution.value);
      assert.deepEqual(r.first_factor_left_indices, solution.left.slice(0, 16));
      assert.deepEqual(
        r.first_factor_right_indices,
        solution.right.slice(0, 15),
      );
      const s = BigInt(r.denominator),
        x = (s * 7n) / 8n;
      const lo = BigInt(r.center_lower_numerator),
        hi = BigInt(r.center_upper_numerator);
      assert.equal(s, 1920n * (1n << 76n));
      assert.equal(hi, lo + 1n);
      assert((x + lo) ** 256n <= 15n * (x - lo) ** 256n);
      assert((x + hi) ** 256n > 15n * (x - hi) ** 256n);
      assert(a0 * s <= hi * unit && lo * unit <= a1 * s);
      const name = ["Grid", "$(1,b)$", "$(b,1)$"][mode];
      assert(
        table.includes(
          `${name} & 128 & 15 & 496 & ${solution.refined} & ${solution.value}`,
        ),
      );
    }
    assert(table.includes("Grid & 512 & 31 & 2016 & 19 & 2.799064038695"));
  }
}
const results = [];
function checkGraphic(tick, mode) {
  const v = view("radial", tick, mode);
  const names = ["Grid", "Left closer", "Right closer"];
  const { left, right, value } = results[mode];
  const chosen = (indices) => indices.filter((z) => z <= tick).length;
  const fl = chosen(left.slice(0, 16)),
    gl = chosen(left.slice(16)),
    fr = chosen(right.slice(0, 15)),
    gr = chosen(right.slice(15));
  let denominator = 1920;
  for (let i = 1; i <= 1920; i++)
    if ((tick * i) % 1920 === 0) {
      denominator = i;
      break;
    }
  const fraction = (tick * denominator) / 1920 + "/" + denominator;
  assert.equal(v.number, String(tick));
  assert.deepEqual(
    v.table.flat(),
    [
      names[mode],
      tick,
      fraction,
      fl,
      gl,
      fl + gl,
      fr,
      gr,
      fr + gr,
      fl + fr,
      gl + gr,
      value,
    ].map(String),
  );
  assert.equal(v.headline, "Best cost ≈ " + Number(value).toFixed(6));
  assert(
    v.detail.includes(
      "left count is " + (fl + gl) + " and the right count is " + (fr + gr),
    ),
  );
  assert(
    v.detail.includes(
      "F receives " + (fl + fr) + " of these roots and G receives " + (gl + gr),
    ),
  );
  assert(v.svg.includes(">" + (fl + gl) + " of 31 inside</text>"));
  assert(v.svg.includes(">" + (fr + gr) + " of 30 inside</text>"));
  const probes = tags(v.svg, "line").filter((t) => t.class === "probe");
  assert.equal(probes.length, 2);
  const rects = tags(v.svg, "rect"),
    mask = rects.filter((t) => t.class === "inside");
  for (let s = 0; s < 2; s++) {
    close(probes[s].x1, 12 + tick * 22);
    close(probes[s].x2, 12 + tick * 22);
    close(mask[s].width, 22 * tick);
  }
  const bars = rects.filter((t) => ["bar", "focusbar"].includes(t.class));
  assert.equal(bars.length, 3);
  for (const [i, b] of bars.entries()) {
    assert.equal(b.class, i === mode ? "focusbar" : "bar");
    close(b.width, 54 * Number(results[i].value));
    assert(
      v.svg.includes(">" + Number(results[i].value).toFixed(6) + "</text>"),
    );
  }
  const dots = tags(v.svg, "circle")
    .filter((t) => t.class === "first" && +t.cy < 180)
    .map((t) => [+t.cx, +t.cy]);
  const boxes = rects
    .filter((t) => t.class === "second" && +t.y < 180)
    .map((t) => [+t.x + 4.5, +t.y + 4.5]);
  const index = (a, side) =>
    a
      .filter(([, y]) => y > 90 === side)
      .map(([x]) => (x - 2) / 22)
      .sort((a, b) => a - b);
  for (const [side, band, take] of [
    [false, left, 16],
    [true, right, 15],
  ]) {
    const expected = (where) =>
      mode ? [where[0]] : where.slice().sort((a, b) => a - b);
    assert.deepEqual(index(dots, side), expected(band.slice(0, take)));
    assert.deepEqual(index(boxes, side), expected(band.slice(take)));
  }
  const counts = [...v.svg.matchAll(/>× (\d+)<\/text>/g)].map((m) =>
    Number(m[1]),
  );
  assert.deepEqual(counts, mode ? [16, 15, 15, 15] : []);
}
function calculation(source) {
  if (!results.length) results.push(...seq(3).map(optimum));
  assert.deepEqual(
    results.map((r) => r.value),
    ["1.787524074548", "2.310977552113", "1.247330112826"],
  );
  assert.deepEqual(
    results.map((r) => r.refined),
    [14, 16, 16],
  );
  for (const args of settings.radial) checkGraphic(...args);
  pages(source);
  for (const args of [
    ["other", 1, 0],
    ["radial", 0, 1],
    ["radial", 16, 0],
    ["radial", 3.5, 2],
    ["radial", NaN, 1],
    ["radial", 15, 3],
    ["radial", 8, -1],
  ])
    assert.throws(() => view(...args), RangeError);
}

// Integration uses the same exports as the other parallel QSP readers.
async function comparePanel(panel, key, args) {
  const v = view(key, ...args);
  assert.equal(await panel.locator("[data-readout]").innerText(), v.headline);
  assert.equal(await panel.locator("[data-note]").innerText(), v.detail);
  assert.equal(await panel.locator("[data-number]").innerText(), v.number);
  assert.equal(
    await panel.locator("[name=first]").getAttribute("aria-valuetext"),
    v.number,
  );
  assert.deepEqual(
    await panel.locator("[data-cell]").allTextContents(),
    v.table.flat(),
  );
  const svg = panel.locator("svg");
  assert.equal(await svg.getAttribute("aria-label"), v.title);
  assert.equal(await svg.locator("title").textContent(), v.title);
  assert.equal(await svg.locator("desc").textContent(), v.description);
  const errors = await svg.evaluate((plot) => {
    const box = plot.viewBox.baseVal,
      seen = [],
      hits = [];
    for (const t of plot.querySelectorAll("text")) {
      const b = t.getBBox();
      if (
        b.x < -0.2 ||
        b.y < -0.2 ||
        b.x + b.width > box.width + 0.2 ||
        b.y + b.height > box.height + 0.2
      )
        hits.push(t.textContent);
      for (const [a, label] of seen)
        if (
          a.x < b.x + b.width &&
          a.x + a.width > b.x &&
          a.y < b.y + b.height &&
          a.y + a.height > b.y
        )
          hits.push([label, t.textContent]);
      seen.push([b, t.textContent]);
    }
    return hits;
  });
  assert.deepEqual(errors, []);
}
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  await page.goto(route + "#example");
  for (const key of keys) {
    const panel = page.locator(
      `[data-radial-example][data-experiment="${key}"]`,
    );
    assert(await panel.locator("form").isVisible());
    assert.equal(await panel.getByRole("img").count(), 1);
    const first = panel.locator("[name=first]");
    const second = panel.locator("[name=second]");
    const summary = panel.locator("summary");
    const check = async (args) => {
      await comparePanel(panel, key, args);
      await noOverflow();
    };
    await check(defaults[key]);
    await summary.press("Enter");
    assert(await panel.locator("table").isVisible());
    const cases = [
      [1, 0],
      [7, 0],
      [8, 0],
      [14, 0],
      [15, 0],
      [1, 1],
      [8, 1],
      [15, 1],
      [1, 2],
      [8, 2],
      [15, 2],
    ];
    for (const args of cases) {
      await first.fill(String(args[0]));
      await second.selectOption({ value: String(args[1]) });
      await check(args);
    }
    await first.press("Home");
    await check([1, 2]);
    await first.press("ArrowRight");
    await check([2, 2]);
    await first.press("End");
    await check([15, 2]);
    await second.selectOption({ value: "0" });
    await first.fill("8");
    await check(defaults[key]);
    await summary.press("Enter");
    assert(await panel.locator("table").isHidden());
    if (process.env.PAPER_SCREENS)
      await panel.screenshot({
        path: path.join(process.env.PAPER_SCREENS, `pqsp-radial-${width}.png`),
      });
  }
  console.log(
    width,
    "px, parallel QSP radial counts and band comparisons passed",
  );
}
browser.plain = async function (page) {
  await page.goto(route + "#example");
  for (const key of keys) {
    const panel = page.locator(
      `[data-radial-example][data-experiment="${key}"]`,
    );
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    await panel.locator("summary").click();
    assert(await panel.locator("table").isVisible());
    await comparePanel(panel, key, defaults[key]);
    assert.equal(
      await panel.locator("tbody tr:visible").count(),
      view(key, ...defaults[key]).table.length,
    );
  }
};
module.exports = browser;
if (require.main === module) {
  const arg = process.argv[2];
  if (arg === "--papers" || arg === "--map")
    assert(process.argv[3], "A paper path or map is required.");
  const source =
    arg === "--map"
      ? JSON.parse(process.argv[3])
      : arg === "--papers"
        ? process.argv[3]
        : arg;
  calculation(source);
  console.log(
    "Certified three degree-256 optima, each against 496 possible pairs of counts.",
  );
  console.log(
    "Verified the static chart and all 45 distance and pattern combinations with both input and change events.",
  );
  if (source)
    console.log(
      "Verified the paper PDF, pinned targets, band assignments, table values and central bracket.",
    );
}
