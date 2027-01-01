"use strict";
// A portable Node check and optional browser hooks for the portfolio.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const top =
  path.basename(__dirname) === "tools" ? path.dirname(__dirname) : __dirname;
const base = path.join(
  top,
  fs.existsSync(path.join(top, "atlas/pqsp-effective")) ? "atlas" : "research",
);
const here = path.join(base, "pqsp-effective");
const read = (f) => fs.readFileSync(f, "utf8");
const html = read(path.join(here, "index.html"));
const { view, mount, records } = require(path.join(here, "examples.js"));
const source = (n) => path.join(here, n);
const title = "Counting distant real roots in balanced factorization";
const route = "/research/pqsp-effective/";
const host = "https://nazeeh111.github.io";
const name = "effective";
const table = [
  ["long", 2, 1024, 256, 263211, 262144, 9, 83004757604, 18],
  ["pair", 2, 112, 28, 33567, 32768, 1, 40159748280, 0],
  ["seven", 7, 180, 45, 33257, 32768, 1, 4269290117109, 16],
  ["eight", 8, 128, 24, 534185, 524288, 1, 4280099479670, 20],
];
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const scale = 10000000000n;
const unit = 1n << 84n;
const fmt = (n) => n.toLocaleString("en-US");
function digits(n, places = 10) {
  const s = BigInt(n);
  assert(s >= 0n && s <= BigInt(Number.MAX_SAFE_INTEGER));
  return (
    fmt(s / scale) +
    "." +
    String(s % scale)
      .padStart(10, "0")
      .slice(0, places)
  );
}
function endpointBox(j, l, p, s, sign) {
  // x=sign*u. The log derivative is decreasing on (0,1).
  // Multiply by the positive product of all three affine terms.
  const a = p + s,
    b = sign * (p - s);
  function deriv(t) {
    const m = unit - sign * t,
      w = a * unit + b * t;
    return -sign * t * w + j * m * w + l * b * t * m;
  }
  let lo = 0n,
    hi = unit;
  if (deriv(unit) >= 0n) lo = unit;
  else {
    while (hi - lo > 1n) {
      const mid = (hi + lo) >> 1n;
      if (deriv(mid) > 0n) lo = mid;
      else hi = mid;
    }
  }
  // Each term is monotone, so using the two endpoints independently
  // encloses its contribution even when the maximum is in the interior.
  const box = (t, u) => (unit - sign * u) * t ** j * (a * unit + b * t) ** l;
  const lower =
    sign > 0n ? box(lo, hi) : (unit + lo) * lo ** j * (a * unit + b * hi) ** l;
  const upper =
    sign > 0n ? box(hi, lo) : (unit + hi) * hi ** j * (a * unit + b * lo) ** l;
  return [lower, upper, lo, hi];
}
function certify(j, q, r, D, p, s) {
  const l = BigInt(q - j - 1),
    m = BigInt(j);
  const a = endpointBox(m, l, p, s, 1n),
    b = endpointBox(m, l, p, s, -1n);
  const denom = 2n * unit * unit ** m * (2n * s * unit) ** l;
  assert(a[0] > b[1] || b[0] > a[1], "Unresolved half interval");
  const positive = a[0] > b[1];
  const [lo, hi, u, v] = positive ? a : b;
  assert(denom <= lo && lo <= hi);
  function floor(L, H, d) {
    assert.equal((L * scale) / d, (H * scale) / d, "Decimal floor uncertain");
    return (L * scale) / d;
  }
  if (!positive)
    assert.equal(u, unit, "negative maximum must be at -1 in the fixtures");
  const peak = positive ? floor(u, v, unit) : -scale;
  const norm = floor(lo, hi, denom);
  const e = BigInt(D + r * j),
    t = BigInt(r);
  const cost = floor(lo ** t * p ** e, hi ** t * p ** e, denom ** t * s ** e);
  return { cost, norm, peak };
}
function calculate(i) {
  const [key, k, q, Q, num, den, best, answer, bits] = table[i],
    r = k >> 1,
    m = k * Q;
  const p = BigInt(num),
    s = BigInt(den),
    N = k * q - r - m,
    D = (k - r) * q - m;
  const valid = (a, b) =>
    a ** BigInt(N) * BigInt(r) ** BigInt(r) <=
    b ** BigInt(N) * BigInt(m) ** BigInt(r);
  assert(q >= 4 * Q && Q >= 4 && p > s && valid(p, s));
  if (bits) {
    const scaleB = 1n << BigInt(bits);
    assert.equal(scaleB % s, 0n);
    assert(!valid((scaleB / s) * p + 1n, scaleB), "not the last grid value");
  }
  let J = 0;
  while (J ** 4 < Q ** 3) J++;
  const rows = seq(J + 1).map((j) => certify(j, q, r, D, p, s));
  assert.equal(rows[best].cost, BigInt(answer));
  const mass = (scale * BigInt(N) * (p - s) ** 2n) / (4n * p * p);
  const M = scale * BigInt(1 + m) + (scale * BigInt(r)) / 4n + mass;
  assert.deepEqual(records[i], {
    name: key,
    k,
    q,
    Q,
    p: num,
    s: den,
    best,
    mass: Number(mass),
    M: Number(M),
    cost: rows.map((row) => Number(row.cost)),
    norm: rows.map((row) => Number(row.norm)),
    peak: rows.map((row) => Number(row.peak)),
  });
  for (let j = 0; j <= J; j++) {
    const v = view(name, i, j);
    assert.equal(v.best, best);
    assert.equal(v.last, J);
    assert.equal(v.j, j);
    if (j !== best) assert(rows[j].cost > rows[best].cost);
    if (j)
      assert(
        j <= best
          ? rows[j - 1].cost > rows[j].cost
          : rows[j - 1].cost < rows[j].cost,
      );
    assert.equal(v.headline, "K ≈ " + digits(rows[j].cost));
    assert(
      v.detail.startsWith(
        j === best
          ? "The minimum occurs at j = " + best + "."
          : "The minimum at j = " + best + " is " + digits(rows[best].cost),
      ),
    );
    assert(
      v.peak.endsWith(
        "x = " +
          (rows[j].peak === -scale
            ? "−1"
            : "about " + digits(rows[j].peak, 5)) +
          ".",
      ),
    );
    assert(v.summary.includes("about " + digits(M, 4) + "."));
    assert(
      v.summary.includes(
        fmt(N) + " distant roots contribute only " + digits(mass, 6),
      ),
    );
    assert(v.parameters.includes(num + "/" + den));
    assert.equal(
      v.interval,
      "[" +
        digits(rows[j].cost).replaceAll(",", "") +
        ", " +
        digits(rows[j].cost + 1n).replaceAll(",", "") +
        ")",
    );
    const totals = [0, 0, 0, 0];
    for (const [t, h, c, w] of v.groups) {
      assert(t >= 1 && h >= 0 && c >= 0 && w >= 0 && h + c + w === q);
      if (h) assert(h === 1 && c === j);
      [1, h, c, w].forEach((x, n) => (totals[n] += x * t));
    }
    assert.deepEqual(totals, [k, r, m, N]);
    const offset = Math.max(0, Math.min(J - 2, j - 1));
    assert.deepEqual(
      v.rows,
      seq(3).map((t) => [
        String(offset + t) + (offset + t === j ? " ✓" : ""),
        digits(rows[offset + t].norm, 5),
        digits(rows[offset + t].cost),
      ]),
    );
    assert.equal(
      v.title,
      "Degree " + fmt(k * q) + " · " + rows.length + " choices",
    );
    assert(v.description.includes(digits(rows[j].cost)));
    assert(
      v.svg.startsWith(
        '<title id="effective-title">' +
          v.title +
          '</title><desc id="effective-desc">' +
          v.description +
          "</desc>",
      ),
    );
    assert(!/NaN|undefined|Infinity/.test(v.svg));
    const plotted = v.svg
      .match(/<polyline class="trace" points="([^"]+)"\/>/)[1]
      .split(" ")
      .map((pair) => pair.split(",").map(Number));
    assert.equal(plotted.length, rows.length);
    const top = k === 2 ? (q === 112 ? 10 : 50) : 3200;
    const near = (x, y) =>
      assert(Math.abs(Number(x) - y) < 0.00501, "misplaced point");
    plotted.forEach(([x, y], t) => {
      near(x, 52 + (287 * t) / J);
      near(y, 174 - (129 * Number(rows[t].cost)) / (Number(scale) * top));
    });
    const selected = v.svg.match(
      /<circle cx="([\d.]+)" cy="([\d.]+)" r="4.6" class="selected"\/>/,
    );
    const optimum = v.svg.match(
      /<rect x="([\d.]+)" y="([\d.]+)" width="12" height="12" class="optimum"\/>/,
    );
    assert.equal(Number(selected[1]), plotted[j][0]);
    assert.equal(Number(selected[2]), plotted[j][1]);
    near(+optimum[1] + 6, plotted[best][0]);
    near(+optimum[2] + 6, plotted[best][1]);
  }
  assert.throws(() => view(name, i, J + 1), RangeError);
  return { key, k, q, Q, best, answer, bits, rows, N, D, J };
}
function disk(root, all) {
  if (!root) return;
  let d = path.resolve(typeof root === "string" ? root : root.effective);
  const deep = path.join(d, "problems/parallel-qsp/tradeoffs");
  if (fs.existsSync(deep)) d = deep;
  if (path.basename(d) !== name) d = path.join(d, name);
  assert.deepEqual(
    fs.readFileSync(source("effective.pdf")),
    fs.readFileSync(path.join(d, "effective.pdf")),
  );
  const data = read(path.join(d, "data.tex"));
  for (const [i, o] of all.entries()) {
    const { key, k, q, Q, best, answer, bits, N, D, rows } = o;
    const [p, s] = table[i].slice(4, 6);
    const get = (leaf) =>
      JSON.parse(read(path.join(d, "cases", leaf + ".json")));
    const input = get(key),
      proof = get(key + "-answer");
    assert.deepEqual(input, bits ? { k, q, Q, bits } : { k, q, Q, B: [p, s] });
    assert.deepEqual(proof.B, [p, s]);
    assert.deepEqual(
      [proof.k, proof.q, proof.Q, proof.j, proof.n, proof.ratio_floor, proof.D],
      [k, q, Q, best, k * q, answer, D],
    );
    assert.deepEqual(proof.counts, [k >> 1, k * Q, N]);
    assert.deepEqual(proof.groups, view(name, i, best).groups);
    assert(data.includes("$" + digits(answer) + "$"));
    let lo = 0,
      hi = rows.length - 1;
    for (const [m, sign] of proof.comparisons) {
      assert.equal(m, (lo + hi) >> 1);
      assert.equal(sign, rows[m].cost < rows[m + 1].cost ? -1 : 1);
      if (sign < 0) hi = m;
      else lo = m + 1;
    }
    assert(lo === hi && lo === best);
  }
  for (const [, key] of html.matchAll(
    /https:\/\/github\.com\/nazeeh111\/open-physics\/blob\/[0-9a-f]{40}\/problems\/parallel-qsp\/tradeoffs\/effective\/([^"]+)/g,
  )) {
    assert(!key.includes("..") && fs.statSync(path.join(d, key)).isFile(), key);
  }
  console.log(
    "Source PDF, input parameters, dyadic grids, binary searches, marked groups and archive links agree.",
  );
}
const fields = ["summary", "parameters", "allocation", "peak", "interval"];
function events(all) {
  const select = html.match(/<select name="first">(.+?)<\/select>/)[1];
  const options = [
    ...select.matchAll(/<option value="(\d+)"( selected)?>([^<]+)<\/option>/g),
  ];
  assert.deepEqual(
    options.map((m) => +m[1]),
    [0, 1, 2, 3],
  );
  assert.deepEqual(
    options.filter((m) => m[2]).map((m) => +m[1]),
    [0],
  );
  options.forEach((m, i) =>
    assert.equal(
      m[3],
      "Degree " + fmt(all[i].k * all[i].q) + " · " + all[i].k + " factors",
    ),
  );
  assert(
    html.includes(
      '<input type="range" name="second" min="0" max="64" value="9" step="1"',
    ),
  );
  assert(
    html.includes('<button type="button" name="best">Best split</button>'),
  );
  const controls = {
    first: { value: "0" },
    second: { value: "9", max: "64" },
    best: new EventTarget(),
  };
  const cells = Array.from(
    html.matchAll(/<(?:td|th scope="row") data-cell="(\d+-\d+)">([^<]+)<\//g),
    ([, cell, textContent]) => ({ dataset: { cell }, textContent }),
  );
  const initial = view(name, 0, 9);
  assert.deepEqual(
    cells.map((e) => e.textContent),
    initial.rows.flat(),
  );
  const form = new EventTarget();
  form.hidden = true;
  form.elements = { namedItem: (key) => controls[key] };
  const nodes = { form, svg: {} };
  for (const key of [...fields, "readout", "note", "number"])
    nodes["[data-" + key + "]"] = {};
  const panel = {
    dataset: { experiment: name },
    querySelector: (q) => nodes[q],
    querySelectorAll: (q) => (q === "[data-cell]" ? cells : []),
  };
  mount(panel);
  assert.equal(form.hidden, false);
  assert.equal(
    form.dispatchEvent(new Event("submit", { cancelable: true })),
    false,
  );
  function match(index, j) {
    const v = view(name, index, j);
    assert.equal(controls.second.max, String(v.last));
    assert.equal(controls.second.value, String(j));
    assert.equal(nodes.svg.innerHTML, v.svg);
    assert.equal(nodes["[data-number]"].textContent, String(j));
    assert.equal(nodes["[data-readout]"].textContent, v.headline);
    assert.equal(nodes["[data-note]"].textContent, v.detail);
    assert.deepEqual(
      cells.map((el) => el.textContent),
      v.rows.flat(),
    );
    fields.forEach((f) =>
      assert.equal(nodes["[data-" + f + "]"].textContent, v[f]),
    );
  }
  match(0, 9);
  for (const type of ["input", "change"]) {
    for (const [i, d] of all.entries()) {
      controls.first.value = String(i);
      form.dispatchEvent(new Event(type));
      match(i, d.best);
      for (let j = 0; j <= d.J; j++) {
        controls.second.value = String(j);
        form.dispatchEvent(new Event(type));
        match(i, j);
      }
      controls.best.dispatchEvent(new Event("click"));
      match(i, d.best);
    }
  }
  controls.second.value = "11";
  controls.first.value = "0";
  form.dispatchEvent(new Event("input"));
  form.dispatchEvent(new Event("change"));
  match(0, 9);
}
function staticCheck() {
  const v = view(name, 0, 9);
  assert(html.includes("<h1>" + title + "</h1>"));
  for (const [key, value] of [
    ["citation_title", title],
    ["citation_author", "Abdul-Hadi, Nazeeh"],
    ["citation_pdf_url", host + route + name + ".pdf"],
    ["citation_abstract_html_url", host + route],
  ]) {
    assert(html.includes('<meta name="' + key + '" content="' + value + '">'));
  }
  assert(html.includes('<form hidden aria-describedby="how-to">'));
  assert(
    html.includes(
      'data-experiment="effective" data-effective-example aria-labelledby="example-name"',
    ),
  );
  assert(html.includes('aria-live="polite" aria-atomic="true"'));
  assert(
    html.includes(
      '<svg viewBox="0 0 356 ' +
        v.height +
        '" role="img" aria-labelledby="effective-title effective-desc">' +
        v.svg +
        "</svg>",
    ),
  );
  assert(html.includes("<strong data-readout>" + v.headline + "</strong>"));
  assert(html.includes("<p data-note>" + v.detail + "</p>"));
  fields.forEach((f) => assert(html.includes("data-" + f + ">" + v[f] + "<")));
  assert(
    html.includes(
      '<script defer src="../pqsp-effective/examples.js"></script>',
    ),
  );
  assert(
    html.includes(
      '<link rel="stylesheet" href="../pqsp-effective/effective.css">',
    ),
  );
  assert(html.includes('href="' + route + 'effective.pdf"'));
  const css = read(source("effective.css"));
  assert(
    css.includes("@media (forced-colors: active)") &&
      css.includes("@media print"),
  );
  const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), (m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, keys] of html.matchAll(
    /aria-(?:labelledby|describedby)="([^"]+)"/g,
  )) {
    keys.split(" ").forEach((key) => assert(ids.includes(key)));
  }
  const links = Array.from(
    html.matchAll(
      /href="https:\/\/github\.com\/nazeeh111\/open-physics\/(tree|blob)\/([0-9a-f]{40})\/problems\/parallel-qsp\/tradeoffs\/effective(\/[^"]+)?"/g,
    ),
  );
  const revisions = new Set(links.map((m) => m[2]));
  assert.equal(revisions.size, 1);
  if (process.env.PQSP_EFFECTIVE_REV)
    assert(revisions.has(process.env.PQSP_EFFECTIVE_REV));
  assert.equal(links.length, html.match(/href="https:\/\/github\.com/g).length);
  assert(links.some(([, kind, , rel]) => kind === "tree" && !rel));
  for (const f of [
    "arxiv/effective.tar.gz",
    "software/family.py",
    "software/table.py",
    "software/check.py",
    "example.tex",
    "README.md",
  ]) {
    assert(links.some(([, kind, , rel]) => kind === "blob" && rel === "/" + f));
  }
  for (const [key, k, q, , , , best, answer] of table) {
    const tr = html
      .split("<tr>")
      .find((row) => row.includes("cases/" + key + ".json"));
    assert(tr && tr.includes("cases/" + key + "-answer.json"));
    assert(
      tr.includes(
        ">" + fmt(k * q) + "</a></th><td>" + k + "</td><td>" + best + "</td>",
      ),
    );
    assert(tr.includes(">" + digits(answer) + "</a>"));
  }
  const pdf = fs.readFileSync(source("effective.pdf"));
  assert(pdf.length > 200000 && pdf.subarray(0, 5).toString() === "%PDF-");
}
function verify(papers) {
  const all = table.map((_, i) => calculate(i));
  assert.equal(
    all.reduce((a, d) => a + d.rows.length, 0),
    110,
  );
  staticCheck();
  events(all);
  disk(papers, all);
  console.log(
    "Verified 110 costs and peak locations by independent dyadic enclosures and all four strict minima.",
  );
  console.log(
    "Checked both event types at every setting, resets, links, tables, static text and chart geometry.",
  );
}

async function browser(page, width, noOverflow) {
  if (width === 320) verify();
  await page.goto(route + "#example");
  const panel = page.locator("[data-effective-example]");
  const first = panel.locator("[name=first]"),
    range = panel.locator("[name=second]");
  const button = panel.locator("[name=best]");
  const summary = panel.locator("summary");
  assert(await panel.locator("form").isVisible());
  async function compare(i, j) {
    const v = view(name, i, j);
    const actual = await panel.evaluate((p) => {
      const one = (q) => p.querySelector(q);
      const svg = one("svg"),
        frame = svg.viewBox.baseVal;
      const clipped = Array.from(svg.querySelectorAll("text"))
        .filter((el) => {
          const b = el.getBBox();
          return (
            b.x < -0.2 ||
            b.y < -0.2 ||
            b.x + b.width > frame.width + 0.2 ||
            b.y + b.height > frame.height + 0.2
          );
        })
        .map((el) => el.textContent);
      return {
        h: one("[data-readout]").textContent,
        note: one("[data-note]").textContent,
        alt: one("svg desc").textContent,
        rows: Array.from(
          p.querySelectorAll("[data-cell]"),
          (e) => e.textContent,
        ),
        current: one("[name=second]").value,
        max: one("[name=second]").max,
        data: ["summary", "parameters", "allocation", "peak", "interval"].map(
          (f) => one("[data-" + f + "]").textContent,
        ),
        clipped,
      };
    });
    assert.deepEqual(actual, {
      h: v.headline,
      note: v.detail,
      alt: v.description,
      rows: v.rows.flat(),
      current: String(j),
      max: String(v.last),
      data: fields.map((f) => v[f]),
      clipped: [],
    });
    await noOverflow();
  }
  await compare(0, 9);
  await first.focus();
  await first.press("Tab");
  assert(await range.evaluate((el) => el === document.activeElement));
  await range.press("ArrowRight");
  await compare(0, 10);
  await range.press("Tab");
  assert(await button.evaluate((el) => el === document.activeElement));
  await button.press("Enter");
  await compare(0, 9);
  await summary.press("Enter");
  assert(await panel.locator("[data-allocation]").isVisible());
  for (const [i, d] of table.entries()) {
    await first.selectOption({ value: String(i) });
    await compare(i, d[6]);
    for (let j = 0; j <= view(name, i, d[6]).last; j++) {
      await range.evaluate((e, n) => {
        e.value = String(n);
        e.dispatchEvent(new Event("input", { bubbles: true }));
      }, j);
      await compare(i, j);
    }
    await button.click();
    await compare(i, d[6]);
  }
  await first.selectOption({ value: "0" });
  await summary.press("Enter");
  assert(await panel.locator("[data-allocation]").isHidden());
  await compare(0, 9);
  if (process.env.PAPER_SCREENS) {
    await panel.screenshot({
      path: path.join(
        process.env.PAPER_SCREENS,
        "pqsp-effective-" + width + ".png",
      ),
    });
  }
  console.log(width, "px, effective counts and marked allocations passed");
}
browser.plain = async function (page) {
  await page.goto(route + "#example");
  const panel = page.locator("[data-effective-example]");
  const v = view(name, 0, 9);
  assert(await panel.locator("form").isHidden());
  assert(await panel.locator("svg").isVisible());
  assert.equal(await panel.locator("[data-readout]").innerText(), v.headline);
  assert.equal(await panel.locator("svg desc").textContent(), v.description);
  assert.deepEqual(
    await panel.locator("[data-cell]").allTextContents(),
    v.rows.flat(),
  );
  assert.equal(await page.locator("#examples tbody tr").count(), 4);
  await panel.locator("summary").click();
  for (const field of fields)
    assert.equal(
      await panel.locator("[data-" + field + "]").textContent(),
      v[field],
    );
};
module.exports = browser;
if (require.main === module) {
  const arg = process.argv[2];
  verify(
    arg === "--map"
      ? JSON.parse(process.argv[3])
      : arg === "--papers"
        ? process.argv[3]
        : arg,
  );
}
