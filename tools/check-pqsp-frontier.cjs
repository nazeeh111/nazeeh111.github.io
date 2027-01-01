"use strict";
// Offline checks use independent arithmetic. The exported browser hooks
// follow the shared research/tools contract without launching a browser.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = ["atlas", "../atlas", "../research"]
  .map((d) => path.resolve(__dirname, d))
  .find((d) => fs.existsSync(path.join(d, "pqsp-frontier", "examples.js")));
assert(root, "Expected the frontier reader in atlas or research.");
const file = (name) => path.join(root, "pqsp-frontier", name);
const read = (name) => fs.readFileSync(name, "utf8");
const { view, mount } = require(file("examples.js"));
const rev = "652453e41c8185db5d124d30a5ad2fca00b7b221";
const pdfDigest =
  "90a35d3dcd7f8f90ada5ae5c62b848344b3c827d8eba500a7e9b8d4236018b5a";
const title = "Many balanced factors of polynomials with complex roots";
const route = "/research/pqsp-frontier/";
const site = "https://nazeeh111.github.io";
const defaults = { six: [50, 3, 0], powers: [12], distance: [15] };
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const settings = {
  six: seq(101).flatMap((t) =>
    [2, 3].flatMap((k) => [
      [t, k, 0],
      [t, k, 1],
    ]),
  ),
  powers: seq(127).map((i) => [i + 2]),
  distance: seq(32).map((r) => [r]),
};
const keys = Object.keys(defaults);
const close = (a, b) =>
  assert(Math.abs(Number(a) - b) < 0.000501, String(a) + " vs " + b);
const gcd = (x, y) => (y ? gcd(y, x % y) : x);
function ratio(a, b) {
  a = BigInt(a);
  b = BigInt(b);
  const d = gcd(a, b);
  return String(a / d) + (b === d ? "" : "/" + String(b / d));
}
function tags(svg, name) {
  return Array.from(
    svg.matchAll(new RegExp("<" + name + " ([^>]+)>", "g")),
    (m) =>
      Object.fromEntries(
        [...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((t) => [t[1], t[2]]),
      ),
  );
}
function lines(svg) {
  return Object.fromEntries(
    tags(svg, "polyline").map((t) => [
      t.class,
      t.points.split(" ").map((pair) => pair.split(",").map(Number)),
    ]),
  );
}
function partitions(remaining, q) {
  if (!remaining.length) return [[]];
  const [head, ...tail] = remaining,
    out = [];
  for (let mask = 0; mask < 1 << tail.length; mask++) {
    const group = [head, ...tail.filter((_, i) => mask & (1 << i))];
    if (group.length !== q) continue;
    const leftover = tail.filter((_, i) => !(mask & (1 << i)));
    for (const rest of partitions(leftover, q)) out.push([group, ...rest]);
  }
  return out;
}
const label = (i) => (i < 2 ? String(i) : "G");
// Maximize the squared magnitude over the entire interval.
// A factor with both endpoint roots has squared modulus u²(1/2-u)^m,
// and its maximum occurs at min(1/4,1/(m+2)). The rest peak at endpoints.
function peak(row) {
  const paired = row.includes(0) && row.includes(1);
  const m = BigInt(row.filter((i) => i >= 2).length);
  if (!paired) return [1n, 2n ** m];
  const d = m + 2n > 4n ? m + 2n : 4n;
  return [(d - 2n) ** m, d * d * (2n * d) ** m];
}
function evaluate(row, tick) {
  const t = BigInt(tick);
  const num = row.reduce(
    (val, i) =>
      val *
      (i === 0 ? t * t : i === 1 ? (100n - t) ** 2n : t * t - 100n * t + 5000n),
    1n,
  );
  const [p, d] = peak(row);
  const upper = 10000n ** BigInt(row.length) * p;
  const val = num * d;
  assert(val >= 0n && val <= upper);
  const places = (val * 2000n + upper) / (2n * upper);
  return {
    value: Number(val) / Number(upper),
    shown: (Number(places) / 1000).toFixed(3),
  };
}
function sixRoots() {
  const input = seq(6);
  const [h, d] = peak(input);
  assert.equal(ratio(h, d), "1/2916");
  for (const k of [1, 2, 3, 6]) {
    const all = partitions(input, 6 / k);
    assert.equal(all.length, { 1: 1, 2: 10, 3: 15, 6: 1 }[k]);
    const scored = all.map((groups) => {
      const [a, b] = groups
        .map(peak)
        .reduce(([n, d], [x, y]) => [n * x, d * y]);
      return { groups, same: groups[0].includes(1), num: a * d, den: b * h };
    });
    const best = scored.reduce((a, b) =>
      a.num * b.den < b.num * a.den ? a : b,
    );
    const opt = ratio(best.num, best.den);
    assert.equal(opt, { 1: "1", 2: "729/128", 3: "729/64", 6: "729/4" }[k]);
    if (k === 1 || k === 6) continue;
    for (const apart of [0, 1]) {
      const peers = scored.filter((r) => Number(!r.same) === apart);
      const { groups, num, den } = peers[0];
      const cost = ratio(num, den),
        fourth = ratio(num * num, den * den);
      assert(peers.every((r) => ratio(r.num, r.den) === cost));
      const gain = ratio(num * best.den, den * best.num),
        penalty = ratio((num * best.den) ** 2n, (den * best.num) ** 2n);
      assert.equal(penalty, apart ? (k === 3 ? "256" : "1024") : "1");
      const labels = groups.map((row) => row.map(label).join(" "));
      const samples = groups.map((row) =>
        seq(101).map((i) => evaluate(row, i)),
      );
      const traces = lines(view("six", 50, k, apart).svg);
      const count = new Set(labels).size;
      assert.equal(Object.keys(traces).length, count);
      for (let i = 0; i < count; i++) {
        const points = traces["f" + i];
        assert.equal(points.length, 101);
        points.forEach(([x, y], j) => {
          close(x, 40 + j * 3);
          close(y, 256 - 148 * samples[i][j].value);
        });
      }
      for (const i of seq(101)) {
        const v = view("six", i, k, apart);
        const at = (i / 100).toFixed(2);
        assert.equal(v.number, at);
        assert.deepEqual(v.table.flat(), [
          String(k),
          String(6 / k),
          apart ? "Separate" : "Together",
          labels.join(" · "),
          peers.length + " of " + all.length,
          at,
          samples.map((row) => row[i].shown).join(" · "),
          "1/2916",
          cost,
          opt,
          fourth,
          penalty + "×",
        ]);
        assert.equal(v.headline, "Signal multiplier K² = " + cost);
        if (apart)
          assert(
            v.detail.includes(
              "by " + gain + " and the trial term K⁴ by " + penalty,
            ),
          );
        else
          assert(
            v.detail.includes(
              peers.length + " of " + all.length + " partitions",
            ),
          );
        const glyphs = Array.from(
          v.svg.matchAll(/<text [^>]+>(G|0|1)<\/text>/g),
          (m) => m[1],
        ).slice(0, 6);
        assert.deepEqual(glyphs, groups.flat().map(label));
        assert.equal(
          tags(v.svg, "rect").filter((t) => t.class === "copy").length,
          4,
        );
        assert.equal(
          tags(v.svg, "circle").filter((t) => t.class === "endroot").length,
          2,
        );
        const pins = tags(v.svg, "circle").filter((t) => /^p\d$/.test(t.class));
        assert.equal(pins.length, count);
        pins.forEach((p, j) => {
          close(p.cx, 40 + 3 * i);
          close(p.cy, 256 - 148 * samples[j][i].value);
        });
        assert.equal(v.svg.includes(">B = C</text>"), k === 3 && !apart);
      }
    }
  }
}
function powers() {
  // Independently maximize the two support functions across all permitted
  // vertices. Scale by 2k. Prefix sums give O(k^2) work at each width.
  const chart = lines(view("powers", 12).svg);
  assert.deepEqual(Object.keys(chart), ["prior", "lower", "upper"]);
  for (const [k] of settings.powers) {
    const v = view("powers", k);
    const single = [],
      duo = [];
    let lower = 0;
    const sums = seq(k).map((c) => {
      const prefix = [0];
      for (let j = 0; j < k; j++)
        prefix.push(prefix[j] + Math.max(j, j < c ? 0 : 2 * c));
      single.push(prefix[k]);
      lower = Math.max(lower, 2 * c * (k - c));
      return prefix;
    });
    for (let a = 0; a < k; a++)
      for (let b = a; b < k; b++)
        duo.push(sums[a][b] + sums[b][k] - sums[b][b]);
    const upper = Math.max(...single),
      prior = Math.max(...duo);
    const idx = single.indexOf(upper);
    const coeff = [lower, prior, upper];
    assert.deepEqual(v.table.flat(), [
      String(k),
      String(Math.floor(k / 2)),
      String(idx),
      ...coeff.map((c) => ratio(c, 2 * k)),
      ...coeff.map((c) => ratio(c, 2 * k * k)),
    ]);
    assert(lower <= upper && upper <= prior && 3 * upper <= 2 * k * k);
    assert.equal(v.number, String(k));
    assert(
      v.detail.includes(
        "exponent " + ratio(lower, 2 * k) + " for the whole product",
      ),
    );
    assert(v.detail.includes("upper exponent of " + ratio(upper, 2 * k) + "."));
    for (const [i, style] of ["lower", "prior", "upper"].entries()) {
      const expectedX = 43 + (267 * Math.log(k / 2)) / Math.log(64);
      const expectedY = 211 - 830 * (coeff[i] / (2 * k * k) - 0.2);
      const pin = tags(v.svg, "circle").find(
        (t) => t.class === "mark-" + style,
      );
      close(pin.cx, expectedX);
      close(pin.cy, expectedY);
      assert.equal(chart[style].length, 127);
      close(chart[style][k - 2][0], expectedX);
      close(chart[style][k - 2][1], expectedY);
    }
  }
}
function weights() {
  for (const [r] of settings.distance) {
    // Each of 4 clusters contributes exactly 256 copies to a factor.
    const k = 16,
      each = 4096 / k;
    const sq = (r + 1) * (r + 1);
    const count = [
      [r, 0],
      [0, -r],
      [-r, 0],
      [0, r],
    ].reduce((total, [a, b]) => {
      assert.equal((1 + Math.sqrt(a * a + b * b)) ** 2, sq);
      return total + each;
    }, 0);
    const v = view("distance", r),
      z = ratio(count, sq),
      base = ratio(sq + count, sq);
    assert.deepEqual(v.table.flat(), [
      String(r),
      "16,384",
      "16",
      "1,024",
      ratio(1, sq),
      ratio(k * count, sq),
      z,
      base,
      "1",
    ]);
    assert.equal(v.headline, "Effective count per factor = " + z);
    assert(v.detail.endsWith("equals " + base + "."));
    const [total, share] = tags(v.svg, "rect");
    assert.equal(total.width, "192");
    close(share.width, 192 / Math.sqrt(sq));
    assert.equal(share.height, share.width);
    assert.equal(share.x, total.x);
    assert.equal(share.y, total.y);
    assert.equal((tags(v.svg, "path")[0].d.match(/M/g) || []).length, 62);
  }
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
  const selects = Array.from(
    panel.matchAll(/<select name="(\w+)">([\s\S]*?)<\/select>/g),
    ([, name, body]) => {
      const options = Array.from(
        body.matchAll(/<option value="(\d+)"( selected)?>/g),
      );
      assert.equal(options.filter((o) => o[2]).length, 1);
      return [
        name,
        {
          value: options.find((o) => o[2])[1],
          options: options.map((o) => Number(o[1])),
        },
      ];
    },
  );
  assert.deepEqual(
    selects.map((x) => x[0]),
    key === "six" ? ["second", "third"] : [],
  );
  const fields = { first, ...Object.fromEntries(selects) };
  let cases = seq(Number(f[2]) - Number(f[1]) + 1).map((i) => [
    Number(f[1]) + i,
  ]);
  for (const [, select] of selects)
    cases = cases.flatMap((args) => select.options.map((v) => [...args, v]));
  assert.deepEqual(cases, settings[key]);
  assert.deepEqual(
    Object.values(fields).map((el) => Number(el.value)),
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
  assert.equal((panel.match(/<label\b/g) || []).length, 1 + selects.length);
  for (const s of [
    "<form hidden aria-describedby=",
    'aria-live="polite" aria-atomic="true"',
    "<summary>",
    "<caption>",
    '<th scope="row">',
    'aria-valuetext="' + init.number + '"',
    "<strong data-readout>" + init.headline + "</strong>",
    "<p data-note>" + init.detail + "</p>",
    'data-number="first" aria-hidden="true">' + init.number + "</span>",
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
  form.elements = { namedItem: (k) => fields[k] ?? null };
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
      Object.values(fields).forEach((el, i) => {
        el.value = String(args[i]);
      });
      form.dispatchEvent(new Event(type));
      compare(view(key, ...args));
    }
}

function paperPath(input) {
  if (!input) return;
  if (typeof input === "object") {
    assert.equal(typeof input.frontier, "string");
    input = input.frontier;
  }
  return [
    input,
    path.join(input, "frontier"),
    path.join(input, "problems/parallel-qsp/tradeoffs/frontier"),
  ].find((p) => fs.existsSync(path.join(p, "frontier.tex")));
}
function pages(source) {
  const paper = paperPath(source);
  if (source)
    assert(
      paper,
      "Expected a project root, tradeoffs directory or frontier directory",
    );
  const html = read(file("index.html")),
    pdf = fs.readFileSync(file("frontier.pdf"));
  assert.equal(createHash("sha256").update(pdf).digest("hex"), pdfDigest);
  if (process.env.PQSP_FRONTIER_REV)
    assert.equal(process.env.PQSP_FRONTIER_REV, rev);
  for (const s of [
    "<title>" + title + "</title>",
    "<h1>" + title + "</h1>",
    'href="../style.css"',
    'href="../pqsp-guide/examples.css"',
    'href="../pqsp-frontier/frontier.css"',
    'defer src="../pqsp-frontier/examples.js"',
    '<link rel="canonical" href="' + site + route + '">',
    'href="' + route + 'frontier.pdf"',
    'href="/research/pqsp-manyreal/#example"',
    'href="/research/pqsp-compression/#example"',
    'href="/research/pqsp-guide/"',
    '<section id="example" class="pq frontier"',
    "1 January 2027",
    "divides the measured expectation by <i>K</i>²",
    "the trial term K⁴ by 256",
    "scales with <i>K</i>⁴/δ²",
    "The gap remains open.",
    "coefficient of at least 1/4",
    "brings it down to 1/3",
    "Theorem 18.1",
    "sharp leading coefficient is 1/4",
    "effective count changes the scale",
    "both <i>k</i> and <i>u</i>/<i>k</i> grow",
    "arbitrary complex roots",
    "The proof gives no practical value",
    "python3 -BSO six.py",
    "python3 -BSO budgets.py",
    "python3 -BSO figures.py",
  ])
    assert(html.includes(s), s);
  for (const [k, v] of Object.entries({
    title,
    author: "Abdul-Hadi, Nazeeh",
    author_orcid: "0009-0002-8713-2577",
    publication_date: "2027/01/01",
    language: "en",
    pdf_url: site + route + "frontier.pdf",
    abstract_html_url: site + route,
  }))
    assert(html.includes(`<meta name="citation_${k}" content="${v}">`), k);
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, refs] of html.matchAll(
    /aria-(?:describedby|labelledby)="([^"]+)"/g,
  ))
    for (const id of refs.split(" ")) assert(ids.includes(id), id);
  assert.equal((html.match(/<svg /g) || []).length, keys.length);
  const sections = Array.from(
    html.matchAll(
      /<section [^>]*data-experiment="(\w+)" data-frontier-example[^>]*>([\s\S]*?)<\/section>/g,
    ),
  );
  assert.deepEqual(
    sections.map((m) => m[1]),
    keys,
  );
  for (const [, k, s] of sections) controls(k, s);
  const css = read(file("frontier.css"));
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
      /^https:\/\/github\.com\/nazeeh111\/open-physics\/(blob|tree)\/([0-9a-f]{40})\/problems\/parallel-qsp\/tradeoffs\/frontier(?:\/([a-zA-Z0-9._\/-]+))?$/,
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
    "arxiv/frontier.tar.gz",
    "software",
    "software/six.py",
    "effective.tex",
    "lean",
  ])
    assert(targets.has(ref), ref);
  if (path.basename(root) === "atlas") {
    const catalog = JSON.parse(read(path.join(root, "links.json"))).frontier;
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
    assert(pdf.equals(fs.readFileSync(path.join(paper, "frontier.pdf"))));
    assert(src("frontier.tex").includes("pdftitle={" + title + "}"));
    const summary = src("overview.tex").replace(/\s+/g, " ");
    for (const term of [
      "729/128",
      "729/64",
      "729/4",
      "1/54",
      "u=1/6",
      "\\frac14-o(1)",
      "\\frac13+o(1)",
      "K^4/\\varepsilon^2",
    ])
      assert(summary.includes(term), term);
    const effective = src("effective.tex").replace(/\s+/g, " ");
    for (const term of [
      "(1+|z|)^{-2}",
      "A(P,k)=1+Z(P)/k",
      "A(P,k)^{B_k+\\epsilon k}",
      "(1+u/k)^{h_k}",
    ])
      assert(effective.includes(term), term);
    const expected = [
      [1, 1, "1"],
      [2, 10, "729/128"],
      [3, 15, "729/64"],
      [6, 1, "729/4"],
    ].map(
      ([k, count, best]) =>
        "width " +
        k +
        " local degree " +
        6 / k +
        " partitions " +
        count +
        " best K^2 " +
        best,
    );
    assert.deepEqual(src("software/six.txt").trim().split(/\r?\n/), expected);
    const budget = src("software/budgets.txt").split(/\r?\n/);
    for (let k = 2; k <= 10; k++) {
      const row = view("powers", k).table.flat();
      const scaled = (index) => {
        const [a, b = "1"] = row[index].split("/");
        return ratio(2 * k * Number(a), b);
      };
      assert.equal(
        budget[k - 2],
        [
          "width",
          k,
          "twice-k-scaled envelopes",
          (k * (k - 1)) / 2,
          scaled(5),
          scaled(4),
        ].join(" "),
      );
    }
    assert(
      src("software/figures.txt").includes("width twelve total heights 105 92"),
    );
    for (const executable of ["six", "budgets", "figures"])
      assert(
        fs.statSync(path.join(paper, "software", executable + ".py")).isFile(),
      );
  }
}
function calculation(source) {
  sixRoots();
  powers();
  weights();
  pages(source);
  for (const args of [
    ["other", 0],
    ["six", -1, 3, 0],
    ["six", 101, 2, 0],
    ["six", 45.5, 3, 1],
    ["six", 0, 1, 1],
    ["six", 0, 4, 1],
    ["six", 0, 3, 2],
    ["six", 0, 3],
    ["powers", 1],
    ["powers", 129],
    ["powers", NaN],
    ["distance", -1],
    ["distance", 32],
    ["distance", 0.5],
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
      `[data-frontier-example][data-experiment="${key}"]`,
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
    const cases = {
      six: [
        [0, 3, 1],
        [16, 2, 1],
        [50, 2, 0],
        [84, 3, 0],
        [100, 3, 1],
      ],
      powers: [[2], [3], [4], [7], [12], [32], [47], [63], [104], [128]],
      distance: [[0], [1], [4], [7], [12], [15], [23], [31]],
    }[key];
    const set = async (args) => {
      await first.fill(String(args[0]));
      if (key === "six") {
        await second.selectOption({ value: String(args[1]) });
        await panel
          .locator("[name=third]")
          .selectOption({ value: String(args[2]) });
      }
    };
    for (const args of cases) {
      await set(args);
      await check(args);
    }
    const last = cases.at(-1).slice(1);
    const min = Number(await first.getAttribute("min"));
    await first.press("Home");
    await check([min, ...last]);
    await first.press("ArrowRight");
    await check([min + 1, ...last]);
    await first.press("End");
    await check([Number(await first.getAttribute("max")), ...last]);
    await set(defaults[key]);
    await check(defaults[key]);
    await summary.press("Enter");
    assert(await panel.locator("table").isHidden());
    if (process.env.PAPER_SCREENS)
      await panel.screenshot({
        path: path.join(
          process.env.PAPER_SCREENS,
          "pqsp-frontier-" + key + "-" + width + ".png",
        ),
      });
  }
  console.log(
    width,
    "px, parallel QSP six-root, exponent and effective count studies passed",
  );
}
browser.plain = async function (page) {
  await page.goto(route + "#example");
  for (const key of keys) {
    const panel = page.locator(
      `[data-frontier-example][data-experiment="${key}"]`,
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
    "Verified 27 partitions at four widths, 127 independent exponent optimizations and 32 effective counts.",
  );
  console.log(
    "All three static examples and 563 control states passed both input and change events.",
  );
  if (source)
    console.log(
      "Verified PDF, release links, theorem statements and recorded checks.",
    );
}
