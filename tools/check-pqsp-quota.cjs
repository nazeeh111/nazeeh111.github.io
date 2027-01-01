"use strict";
// Standalone check of the paper reader. No network, browser or packages
// required. Also exports the two page hooks used by tools/browse.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = ["atlas", "../atlas", "../research"]
  .map((p) => path.resolve(__dirname, p))
  .find((p) => fs.existsSync(path.join(p, "pqsp-quota", "examples.js")));
assert(root, "Expected the quota reader in atlas or research");
const file = (part) => path.join(root, "pqsp-quota", part);
const read = (f) => fs.readFileSync(f, "utf8");
const { view, mount } = require(file("examples.js"));
const rev = "b53ab2c03c421d3f387a01065983f393c4e80ebb";
const pdfDigest =
  "4c3633f030b5e93c93d7be774aa07ec968e9dcc6086735fa72281a219234d1a2";
const title =
  "Certifying polynomial factorization costs with one count inequality";
const route = "/research/pqsp-quota/";
const site = "https://nazeeh111.github.io";
const defaults = { quota: [1, 1], switch: [0] };
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const settings = {
  quota: seq(4).flatMap((i) => seq(3).map((j) => [i, j])),
  switch: seq(161).map((i) => [i - 80]),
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
function combinations(n, m) {
  return seq(1 << n)
    .map((mask) =>
      seq(n)
        .filter((i) => mask & (1 << i))
        .map((i) => i + 1),
    )
    .filter((row) => row.length === m);
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const fraction = (p, q) => {
  const d = gcd(p, q);
  return String(p / d) + (d === q ? "" : "/" + String(q / d));
};
const lesser = (a, b) => (a < b ? a : b),
  greater = (a, b) => (a > b ? a : b);

function sevenRoots() {
  // Direct distances to the two endpoints. For a given root the
  // denominator is the same at both ends, so it cancels in the ratio.
  const z = [
    [-65, 97],
    [-65, 97],
    [-65, 97],
    [19, 35],
    [19, 35],
    [19, 35],
    [19, 35],
  ];
  assert(z.every(([a, d]) => 2 * a * a < d * d));
  const all = seq(7).map((k) => k + 1);
  const value = (row, t) =>
    row.reduce(
      (v, i) => v * BigInt(Math.abs(z[i - 1][0] - t * z[i - 1][1])),
      1n,
    );
  const H = value(all, -1);
  assert.equal(H, value(all, 1));
  const splits = combinations(7, 3).map((f) => {
    const g = all.filter((i) => !f.includes(i)),
      j = f.filter((i) => i <= 3).length;
    const left = value(f, -1) * value(g, 1),
      right = value(f, 1) * value(g, -1);
    const cost =
      greater(value(f, -1), value(f, 1)) * greater(value(g, -1), value(g, 1));
    return { f, g, j, left, right, cost };
  });
  assert.equal(splits.length, 35);
  assert.equal(fraction(splits.map((t) => t.cost).reduce(lesser), H), "9/4");
  assert.equal(splits.filter((t) => 4n * t.cost === 9n * H).length, 18);
  for (const [j, d] of settings.quota) {
    const v = view("quota", j, d),
      a = v.table.flat(),
      selected = splits.find((r) => r.f.join(", ") === a[0]);
    assert(selected && selected.j === j);
    const yes = splits.filter((r) => r.j <= d).length;
    const score = (r) => (r.j <= d ? r.left : r.right);
    const least = splits.map(score).reduce(lesser);
    const prices = seq(4).map((i) => {
      const classScores = new Set(splits.filter((r) => r.j === i).map(score));
      assert.equal(classScores.size, 1);
      return [...classScores][0];
    });
    assert.deepEqual(a, [
      selected.f.join(", "),
      selected.g.join(", "),
      String(splits.filter((r) => r.j === j).length),
      String(d),
      j <= d ? "Yes" : "No",
      j <= d ? "(−1, 1)" : "(1, −1)",
      ...prices.map((p) => fraction(p, H)),
      fraction(selected.cost, H),
      fraction(least, H),
      fraction(greater(H, least), H),
    ]);
    assert.equal(v.number, String(j));
    assert(v.detail.includes(fraction(score(selected), H)));
    assert.equal(
      v.headline,
      d === 1
        ? "All 35 splits cost at least 9/4"
        : "The cutoff leaves a bound of 1",
    );
    assert(
      v.svg.includes(`Yes · ${yes} splits`) &&
        v.svg.includes(`No · ${35 - yes} split`),
    );
    const bars = tags(v.svg, "rect").filter((r) =>
      ["bar", "focusbar"].includes(r.class),
    );
    assert.equal(bars.length, 4);
    const ticks = tags(v.svg, "line").filter((r) => r.class === "marker");
    assert.equal(ticks.length, 1);
    for (const [i, p] of prices.entries()) {
      const ratio = Number(p) / Number(H);
      assert(v.svg.includes(">" + ratio.toFixed(3) + "</text>"));
      const width = (4.15 * Math.log(ratio)) / Math.log(1.5);
      close(bars[i].width, Math.abs(width));
      close(bars[i].x, 223 + Math.min(0, width));
      assert.equal(bars[i].class, i === j ? "focusbar" : "bar");
      if (p === least) {
        close(ticks[0].y1, 144 + i * 37);
        close(ticks[0].x1, 223 + width);
      }
    }
    const dots = tags(v.svg, "circle").filter(
      (e) => e.class === "cubic" && e.r === "15",
    );
    assert.deepEqual(
      dots.map((e) => Number(e.cx)),
      selected.f.map((i) => [28, 76, 124, 182, 230, 278, 326][i - 1]),
    );
  }
}

// Independently evaluate five complex squared distances using fractions.
// This uses the original site denominators, without scaling them to 256.
const sites = [
  [-1, 1, 0, 1],
  [1, 1, 0, 1],
  [-7, 8, 1, 256],
  [-1, 16, 1, 256],
  [7, 8, 5, 128],
];
const witness =
  "41299451770408302884455325300748313443/78405967292040872591605322068937511520";
const full = [
  "313759360298005724463/4722366482869645213696",
  "39219920037250715573/590295810358705651712",
];
const parse = (v) => v.split("/").map(BigInt);
const multiply = ([a, b], [c, d]) => [a * c, b * d];
const compare = ([a, b], [c, d]) => a * d - b * c;
// Reduce the exact quotient before converting display coordinates to floating point.
const round = ([n, d]) => Number((n * 10n ** 22n) / d) / 1e22;
function distance([a, b, h, k], [x, y]) {
  const num = BigInt(b) * x - BigInt(a) * y,
    den = BigInt(b) * y;
  return [num * num * BigInt(k) + den * den * BigInt(h), den * den * BigInt(k)];
}
function checkRatio(s, [n, d]) {
  assert.match(s, /^\d+\.\d{6}$/);
  const u = 2n * BigInt(s.replace(".", ""));
  for (const v of full) {
    const [h, k] = parse(v),
      squared = n * k * 4000000000000n;
    assert(
      (u - 1n) ** 2n * d * h <= squared && squared < (u + 1n) ** 2n * d * h,
      "rounding " + s,
    );
  }
}
function fiveRoots() {
  const pairs = combinations(5, 2);
  const y = parse(witness);
  const [a, b] = parse(
    "-4317349557258329255654268947244209005/14437410208287160584836128558716813312",
  );
  assert.equal(
    13n * b * y[1] + 120n * (a * y[1] + b * y[0]) + 256n * a * y[0],
    0n,
  );
  const traces = tags(view("switch", 0).svg, "polyline");
  assert.deepEqual(
    traces.map((c) => c.class),
    ["left", "right"],
  );
  const lines = traces.map((c) =>
    c.points.split(" ").map((q) => q.split(",").map(Number)),
  );
  assert(lines.every((l) => l.length === 161));
  let prev,
    changes = 0;
  for (const [tick] of settings.switch) {
    const t = BigInt(tick);
    // Interpolate from the crossing using distinct left and right increments.
    const x = [
      8000n * a + t * (t < 0n ? 100n * a + 34n * b : -26n * b - 100n * a),
      8000n * b,
    ];
    const amounts = pairs
      .map((row) => {
        const first = row.some((k) => k === 2 || k === 5);
        const price = sites
          .map((z, i) => distance(z, row.includes(i + 1) === first ? x : y))
          .reduce(multiply);
        return { first, price, label: "{" + row.join(", ") + "}" };
      })
      .sort(
        (s, t) =>
          Number(compare(s.price, t.price) > 0n) -
          Number(compare(s.price, t.price) < 0n),
      );
    const first = amounts.filter((r) => r.first),
      other = amounts.filter((r) => !r.first);
    assert.equal(first.length, 7);
    assert.equal(other.length, 3);
    assert(compare(other[0].price, first[0].price) > 0n);
    const low = first[0].price;
    const winners = first
      .filter((r) => compare(r.price, low) === 0n)
      .map((r) => r.label);
    const v = view("switch", tick),
      cells = v.table.flat();
    const expected =
      tick < 0 ? "{2, 3}" : tick > 0 ? "{2, 4}" : "{2, 3} and {2, 4}";
    assert.equal(winners.join(" and "), expected);
    assert.equal(cells[4], expected);
    assert.equal(v.number, round(x).toFixed(8).replace("-", "−"));
    assert.equal(cells[0], v.number);
    assert.equal(cells[1], round(y).toFixed(8));
    const active = ["{2, 3}", "{2, 4}"].map(
      (q) => first.find((r) => r.label === q).price,
    );
    checkRatio(cells[2], active[0]);
    checkRatio(cells[3], active[1]);
    checkRatio(cells[5], low);
    checkRatio(cells[6], other[0].price);
    const strict = compare(low, parse(full[1])) > 0n;
    if (!strict) assert(compare(low, parse(full[0])) < 0n);
    assert.equal(cells[7], strict ? cells[5] : "1");
    assert.equal(
      v.headline,
      strict ? "Lower bound ≈ " + cells[5] : "Lower bound = 1",
    );
    if (prev) {
      assert(
        compare(active[0], prev.active[0]) > 0n &&
          compare(active[1], prev.active[1]) < 0n,
      );
      if (prev.strict !== strict) changes++;
    }
    prev = { active, strict };
    const px = 44 + (286 * (round(x) + 0.34)) / 0.08;
    const py = (q) =>
      198 - 320 * (Math.sqrt(round(q) / round(parse(full[0]))) - 0.8);
    active.forEach((q, k) => {
      const [u, v] = lines[k][tick + 80];
      close(u, px);
      close(v, py(q), 0.00067);
    });
    const pin = tags(v.svg, "circle").find((r) => r.class === "pin");
    close(pin.cx, px);
    close(pin.cy, py(low), 0.00067);
    assert.deepEqual(tags(v.svg, "polyline"), traces);
  }
  assert.equal(changes, 1);
  assert.equal(view("switch", 0).table[7][0], "1.057685");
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
  const crossing = panel.includes('name="crossing"') ? new EventTarget() : null;
  assert.equal(Boolean(crossing), key === "switch");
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
  form.elements = { namedItem: (k) => ({ first, second, crossing })[k] };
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
  if (crossing) {
    crossing.dispatchEvent(new Event("click"));
    compare(init);
    assert.equal(first.value, "0");
  }
}

function paperPath(input) {
  if (!input) return;
  if (typeof input === "object") {
    assert.equal(typeof input.quota, "string");
    input = input.quota;
  }
  return [
    input,
    path.join(input, "quota"),
    path.join(input, "problems/parallel-qsp/tradeoffs/quota"),
  ].find((p) => fs.existsSync(path.join(p, "quota.tex")));
}
function pages(source) {
  const paper = paperPath(source);
  if (source)
    assert(
      paper,
      "Expected a project root, tradeoffs directory or quota directory",
    );
  const html = read(file("index.html")),
    pdf = fs.readFileSync(file("quota.pdf"));
  assert.equal(createHash("sha256").update(pdf).digest("hex"), pdfDigest);
  if (process.env.PQSP_QUOTA_REV) assert.equal(process.env.PQSP_QUOTA_REV, rev);
  for (const s of [
    "<title>" + title + "</title>",
    "<h1>" + title + "</h1>",
    'href="../style.css"',
    'href="../pqsp-guide/examples.css"',
    'href="../pqsp-quota/quota.css"',
    'defer src="../pqsp-quota/examples.js"',
    '<link rel="canonical" href="' + site + route + '">',
    'href="' + route + 'quota.pdf"',
    'href="/research/pqsp-strip/#example"',
    'href="/research/pqsp-guide/"',
    '<section id="example" class="pq quota"',
    "1 January 2027",
    "18 splits with one negative root attain 9/4",
    "1.311813",
    "{3, 5}",
    "The complexity result concerns the classical search",
    "quota_exact.py switch-case.json --check records/switch-case.json",
    "rect_check.py switch-case.json switch-case.proof.json --complete",
  ])
    assert(html.includes(s), s);
  for (const [k, v] of Object.entries({
    title,
    author: "Abdul-Hadi, Nazeeh",
    author_orcid: "0009-0002-8713-2577",
    publication_date: "2027/01/01",
    language: "en",
    pdf_url: site + route + "quota.pdf",
    abstract_html_url: site + route,
  }))
    assert(html.includes(`<meta name="citation_${k}" content="${v}">`), k);
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, refs] of html.matchAll(
    /aria-(?:describedby|labelledby)="([^"]+)"/g,
  ))
    for (const id of refs.split(" ")) assert(ids.includes(id), id);
  assert.equal((html.match(/<svg /g) || []).length, 2);
  const sections = Array.from(
    html.matchAll(
      /<section [^>]*data-experiment="(\w+)" data-quota-example[^>]*>([\s\S]*?)<\/section>/g,
    ),
  );
  assert.deepEqual(
    sections.map((m) => m[1]),
    keys,
  );
  for (const [, k, s] of sections) controls(k, s);
  const css = read(file("quota.css"));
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
      /^https:\/\/github\.com\/nazeeh111\/open-physics\/(blob|tree)\/([0-9a-f]{40})\/problems\/parallel-qsp\/tradeoffs\/quota(?:\/([a-zA-Z0-9._\/-]+))?$/,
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
    "arxiv/quota.tar.gz",
    "software/algebra/switch-case.json",
    "software/algebra/records/switch-case.json",
    "software/section.py",
  ])
    assert(targets.has(ref), ref);
  if (path.basename(root) === "atlas") {
    const catalog = JSON.parse(read(path.join(root, "links.json"))).quota;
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
    assert(pdf.equals(fs.readFileSync(path.join(paper, "quota.pdf"))));
    assert(src("quota.tex").includes("pdftitle={" + title + "}"));
    assert(src("opening.tex").includes("p(t)=(t+65/97)^3(t-19/35)^4."));
    for (const s of [
      "1.0576854432787563",
      "1.3118125867581102",
      "13+120x",
      "120+256x",
    ])
      assert(src("examples.tex").includes(s));
    const data = JSON.parse(src("software/algebra/switch-case.json"));
    assert.equal(data.k, 2);
    assert.deepEqual(data.types, [
      ["-1", "0", 1],
      ["1", "0", 1],
      ["-7/8", "1/256", 1],
      ["-1/16", "1/256", 1],
      ["7/8", "5/128", 1],
    ]);
    const record = JSON.parse(src("software/algebra/records/switch-case.json"));
    assert.equal(record.status, "strict");
    assert.deepEqual(record.witness.group, [0, 2, 3]);
    assert.equal(record.witness.quota, 1);
    assert.equal(record.witness.y, witness);
    assert.deepEqual(record.full_squared_norm, full);
    assert.equal(record.contenders.length, 1);
    assert.equal(record.contenders[0].kind, "switch");
    for (const bound of record.lambda)
      close(round(parse(bound)), 1.0576854432787564, 1e-15);
  }
}
function calculation(source) {
  sevenRoots();
  fiveRoots();
  pages(source);
  for (const args of [
    ["other", 0],
    ["quota", 4, 1],
    ["quota", 0, 3],
    ["quota", 0.5, 0],
    ["switch", -81],
    ["switch", NaN],
    ["switch", 80.5],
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
      `[data-quota-example][data-experiment="${key}"]`,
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
    const cases =
      key === "quota"
        ? settings.quota
        : [[-80], [-40], [-1], [0], [1], [31], [64], [80]];
    for (const args of cases) {
      await first.fill(String(args[0]));
      if (key === "quota")
        await second.selectOption({ value: String(args[1]) });
      await check(args);
    }
    await first.press("Home");
    await check(key === "quota" ? [0, 2] : [-80]);
    await first.press("ArrowRight");
    await check(key === "quota" ? [1, 2] : [-79]);
    await first.press("End");
    await check(key === "quota" ? [3, 2] : [80]);
    if (key === "quota") {
      await second.selectOption({ value: "1" });
      await first.fill("1");
    } else {
      await panel
        .getByRole("button", { name: "Return to the crossing" })
        .press("Enter");
      assert.equal(await first.inputValue(), "0");
    }
    await check(defaults[key]);
    await summary.press("Enter");
    assert(await panel.locator("table").isHidden());
    if (process.env.PAPER_SCREENS)
      await panel.screenshot({
        path: path.join(
          process.env.PAPER_SCREENS,
          `pqsp-quota${key === "quota" ? "" : "-switch"}-${width}.png`,
        ),
      });
  }
  console.log(width, "px, parallel QSP quota and switching probes passed");
}
browser.plain = async function (page) {
  await page.goto(route + "#example");
  for (const key of keys) {
    const panel = page.locator(
      `[data-quota-example][data-experiment="${key}"]`,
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
    "Checked 35 labelled cubic splits at all three cutoffs and all ten pairs at 161 probes.",
  );
  console.log(
    "Both static figures and all 173 control states passed input and change events, plus the crossing reset.",
  );
  if (source)
    console.log(
      "Verified the released PDF bytes, source links, paper values, five sites and rational witness.",
    );
}
