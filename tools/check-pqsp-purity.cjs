"use strict";

// Run with Node alone, or give the tradeoffs directory as an argument.
// The exported functions fit the existing portfolio browser test suite.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const top = path.basename(__dirname) === "tools" ? path.dirname(__dirname) : __dirname;
const root = path.join(
  top,
  fs.existsSync(path.join(top, "atlas/pqsp-purity")) ? "atlas" : "research",
);
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (name) => fs.readFileSync(name, "utf8");
const { view, mount, spectra } = require(file("purity", "examples.js"));
const names = ["purity"];
const defaults = { purity: [0, 3] };
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const settings = { purity: [0, 1].flatMap((i) => seq(5).map((j) => [i, j])) };
const formatInteger = new Intl.NumberFormat("en-US");
const grouped = (n) => formatInteger.format(BigInt(n));
const readJSON = (papers, key, name) => JSON.parse(read(path.join(papers[key], name)));
const boxes = (svg) =>
  Array.from(
    svg.matchAll(
      /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" class="([^"]+)"\/>/g,
    ),
    ([, x, y, w, h, cls]) => ({ x: +x, y: +y, w: +w, h: +h, cls }),
  );
function near(x, y) {
  assert(Math.abs(x - y) < 0.005001, `coordinate ${x} versus ${y}`);
}

const max = (a, b) => (a > b ? a : b);
function floorDiv(a, b) {
  assert(b > 0n);
  return a >= 0n ? a / b : -((-a + b - 1n) / b);
}
const ceilDiv = (a, b) => -floorDiv(-a, b);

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
// Work with integer sites (640a,640h). The site list is determined by
// the example, independently of the browser code or numerical tables.
const points = seq(128).flatMap((i) => {
  const r = 2560 + 5 * i,
    b = i % 2 ? (3 * r) / 5 : 0;
  return [
    [160 - r, b, i],
    [160 + r, b, i],
  ];
});
const grid = 1n << 90n;
const squared = (x, a, h) => (x - BigInt(a) * grid) ** 2n + (BigInt(h) * grid) ** 2n;
function rootCheck(papers) {
  // Each squared pair has the form 1 - gamma*y + sigma*y^2.
  // For y in [0,25/16], check 25*sigma<=16*gamma and
  // (25/16)*gamma<1 in the integer coordinate system.
  for (const [a, b] of points) {
    assert(Math.abs(a) - 640 > Math.abs(b));
    const r = BigInt(a - 160),
      h = BigInt(b);
    const top = 2n * (r * r - h * h),
      den = (r * r + h * h) ** 2n;
    assert(25n * 640n ** 2n <= 16n * top);
    assert(25n * 640n ** 2n * top < 16n * den);
  }
  if (!papers) return;
  const data = readJSON(papers, "factor", "polish/purity.json");
  const answer = readJSON(papers, "factor", "polish/purity.proof.json");
  assert.equal(data.k, 2);
  assert.equal(data.q, 128);
  assert.equal(data.sites.length, points.length);
  assert.equal(answer.backend, "polish");
  assert.equal(answer.certificate.slots.length, 2);
  function scaled(value) {
    const [a, b = "1"] = String(value).split("/").map(String);
    assert.equal(((640 * Number(a)) % Number(b)) + 0, 0);
    return (640 * Number(a)) / Number(b);
  }
  for (const [i, [x, h, m]] of data.sites.entries()) {
    assert.deepEqual([scaled(x), scaled(h), m], [points[i][0], points[i][1], 1]);
  }
  answer.certificate.slots.forEach(([times, row], j) => {
    assert.equal(times, 1);
    assert.deepEqual(
      row,
      points.map(([, , pair]) => Number(pair % 2 !== j)),
    );
  });
}

// Every log squared distance has negative second derivative on [-1,1].
// Locate the peak of a row with directed derivative bounds, then bound
// each distance separately on the final cell of width one grid unit.
function peak(row) {
  const edge = 640n * grid;
  function sign(x) {
    const scale = 1n << 240n;
    let lo = 0n;
    for (const [a, h] of row) {
      lo += floorDiv((x - BigInt(a) * grid) * scale, squared(x, a, h));
    }
    if (lo > 0n) return 1;
    if (lo + BigInt(row.length) < 0n) return -1;
    // A possible stationary point can be resolved exactly.
    let u = 0n,
      v = 1n;
    for (const [a, h] of row) {
      const p = squared(x, a, h);
      u = u * p + v * (x - BigInt(a) * grid);
      v *= p;
    }
    return u === 0n ? 0 : u > 0n ? 1 : -1;
  }
  let l = -edge,
    r = edge;
  if (sign(l) <= 0) r = l;
  else if (sign(r) >= 0) l = r;
  else
    while (r - l > 1n) {
      const m = l + (r - l) / 2n;
      if (sign(m) > 0) l = m;
      else r = m;
    }
  let low = 1n,
    high = 1n;
  for (const [a, b] of row) {
    const x = squared(l, a, b),
      y = squared(r, a, b);
    low *= x;
    high *= max(x, y);
  }
  return { low, high, where: Number(l) / Number(edge) };
}
const sorted = points.slice().sort((p, q) => p[0] - q[0]);
function groups(mode) {
  return seq(2).map((j) =>
    mode ? sorted.filter((v, i) => i % 2 === j) : points.filter(([, , id]) => id % 2 !== j),
  );
}
const reserves = [
  "0.004386",
  "0.000851",
  "0.00083548004431623",
  "0.00049639327394556",
  "0.00024819695722520",
];
const adjustment = "0.00024819631672036";
const T = 10n ** 17n;
const scaled = (text) => BigInt(text.slice(2).padEnd(17, "0"));
const prices = [[], []];
function trialChecks(papers) {
  for (const items of prices) items.length = 0;
  const original = scaled(reserves[3]);
  const negative = 64050484n;
  assert.equal(2n * scaled(adjustment), original - negative);
  assert.equal(2n * scaled(reserves[4]), original + negative);
  // The upper magnitude for the negative minimum rounds outward at
  // 17 places. Use the two signed endpoints to center the interval.
  assert((negative - 1n) * 100000n < 6405048393297n && negative * 100000n >= 6405048393297n);
  const D = 10n ** 16n;
  const full = points.reduce((x, [a, h]) => x * squared(160n * grid, a, h), 1n);
  const [u, v] = groups(1).map(peak);
  const cyclic = [(u.low * v.low * D) / full, ceilDiv(u.high * v.high * D, full)];
  assert.deepEqual(cyclic, [13908568365405395104n, 13908568365405395105n]);
  const expected = papers ? read(path.join(papers.purity, "expected.txt")) : null;
  if (expected) {
    for (const text of [
      "interval cells tested 528",
      "rank 4 peak x [0.8077437637185500, 0.8077437637185502]",
      "[0.00049639327394555, 0.00049639327394556]",
      "[0.00049638204602786, 0.00049638204602788]",
      "[0.0000000006405048393296, 0.0000000006405048393297]",
      "[0.00083548004431622, 0.00083548004431623]",
      "rounded additive offset [" + adjustment + ", " + adjustment + "]",
    ])
      assert(expected.includes(text));
  }
  for (const [j, reserve] of reserves.entries()) {
    const b = scaled(reserve),
      margin = T / 40n - b;
    assert(margin > 0n);
    for (const mode of [0, 1]) {
      const q = mode ? cyclic : [D, D];
      const values = logInt(40n).map((log, i) =>
        ceilDiv(2n * log * (q[i] * T) ** 2n, UNIT * (D * margin) ** 2n),
      );
      assert.equal(values[0], values[1]);
      prices[mode].push(values[0]);
    }
    if (expected) {
      const line = expected
        .split("\n")
        .find((t) =>
          t.includes("cyclic " + prices[1][j] + " unit " + prices[0][j] + " unit copies"),
        );
      assert(line);
      const [a, d] = line.split(" ")[2].split("/").map(BigInt);
      assert.equal(a * T, b * d);
    }
  }
  assert.deepEqual(prices[0], [17363n, 12652n, 12635n, 12288n, 12043n]);
  assert.equal(prices[1][3], 23770005988n);
}

function artworkChecks() {
  for (const mode of [0, 1]) {
    const groupedRows = groups(mode);
    const peaks = groupedRows.map(peak);
    for (const [j, bias] of reserves.entries()) {
      const state = view("purity", mode, j);
      const table = state.table.flat(),
        runs = prices[mode][j];
      const labels = ["Whole pairs", "Cyclic"];
      assert.deepEqual(table, [
        labels[mode],
        ["Original", "Quadratic", "Uniform", "Spectrum", "Adjusted"][j],
        mode ? "≈ 37.294193" : "1",
        mode ? "≈ 1,390.856837" : "1",
        bias,
        j === 4 ? adjustment : "0",
        grouped(runs),
        grouped(2n * runs),
        grouped(512n * runs),
        grouped(prices[1 - mode][j]),
        labels[1 - mode],
      ]);
      assert.equal(state.headline, grouped(runs) + " sufficient trials");
      assert.equal(state.detail.includes(adjustment), j === 4);
      const bars = boxes(state.svg).filter((v) => v.cls === "cold" || v.cls === "warm");
      assert.equal(bars.length, 5);
      bars.forEach((bar, i) => {
        assert.equal(bar.cls, i === j ? "warm" : "cold");
        near(bar.x, 98);
        near(bar.y, 218 + 31 * i);
        near(bar.w, (99 * Number(prices[mode][i])) / Number(prices[mode][0]));
        assert(state.svg.includes(">" + grouped(prices[mode][i]) + "</text>"));
      });
      const mark = boxes(state.svg).filter((v) => v.cls === "selected");
      assert.equal(mark.length, 1);
      near(mark[0].y, 215 + j * 31);
      const traces = [
        ...state.svg.matchAll(/<polyline class="(trace|second)" points="([^"]+)"/g),
      ];
      assert.equal(traces.length, 2);
      for (const [p, [, cls, pts]] of traces.entries()) {
        assert.equal(cls, p ? "second" : "trace");
        const coords = pts.split(" ").map((pair) => pair.split(",").map(Number));
        const row = groupedRows[p],
          peak = peaks[p].where;
        assert(coords.length === 161 || coords.length === 162);
        // Every base-grid point has a known coordinate and a value
        // obtained independently from the log of the product ratio.
        for (const i of seq(161)) {
          const t = i / 80 - 1;
          const x = 188 + 150 * t;
          const sample = coords.find(([u]) => Math.abs(u - x) < 0.005001);
          assert(sample);
          const ratio = row.reduce(
            (v, [a, h]) =>
              v + Math.log(((640 * t - a) ** 2 + h ** 2) / ((640 * peak - a) ** 2 + h ** 2)),
            0,
          );
          near(sample[1], 123 - 83 * Math.exp(ratio));
        }
        assert(
          coords.some(([x, y]) => Math.abs(x - 188 - 150 * peak) < 0.005001 && y === 40),
        );
      }
    }
  }
  const fig = spectra(),
    rects = boxes(fig.svg);
  assert.equal(rects.length, 12);
  const x = 0.80774376371855,
    h = 0.01222169100167316;
  const values = [
    x,
    (1 - x) / 3,
    (1 - x) / 3,
    (1 - x) / 3,
    0.25,
    0.25,
    0.25,
    0.25,
    0.25 - h,
    0.25 - h,
    0.25 + h,
    0.25 + h,
  ];
  let start = 9;
  rects.forEach((r, i) => {
    if (i % 4 === 0) start = 9;
    near(r.x, 1 + start);
    near(r.y, 28 + 86 * Math.floor(i / 4));
    near(r.w, 338 * values[i] - 2);
    start += 338 * values[i];
    if (i % 4 === 3) near(start, 347);
  });
}
function exerciseControls(name, html) {
  const controls = {};
  for (const [, key, options] of html.matchAll(/<select name="(\w+)">(.+?)<\/select>/g)) {
    controls[key] = {
      value: options.match(/value="(\d+)" selected/)[1],
      values: Array.from(options.matchAll(/value="(\d+)"/g), (m) => Number(m[1])),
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
    assert(html.includes('src="../pqsp-purity/examples.js"'));
    assert(html.includes('href="../pqsp-purity/purity.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-purity-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    assert(
      html.includes(
        `<svg viewBox="0 0 356 ${v.height}" role="img" aria-labelledby="${name}-title ${name}-desc">${v.svg}</svg>`,
      ),
    );
    assert(html.includes(`<strong data-readout>${v.headline}</strong>`));
    assert(html.includes(`<p data-note>${v.detail}</p>`));

    if (papers) {
      const assets = papers[name];
      assert(localPDF.equals(fs.readFileSync(path.join(assets, pdf))));
    }
    const links = Array.from(
      html.matchAll(
        /href="https:\/\/github\.com\/nazeeh111\/open-physics\/(tree|blob)\/([0-9a-f]{40})\/problems\/parallel-qsp\/tradeoffs\/([^"]+)"/g,
      ),
    );
    assert.equal(links.length, (html.match(/github\.com/g) || []).length);
    for (const dir of ["factor", "factor/purity"])
      assert(links.some(([, kind, , rel]) => kind === "tree" && rel === dir));
    for (const leaf of [
      "factor.py",
      "purity/check.py",
      "purity/challenge.py",
      "polish/purity.json",
      "polish/purity.proof.json",
    ])
      assert(links.some(([, kind, , rel]) => kind === "blob" && rel === "factor/" + leaf));
    assert(
      links.some(
        ([, kind, , rel]) => kind === "blob" && rel === `factor/${name}/arxiv/${name}.tar.gz`,
      ),
    );
    for (const [, kind, commit, rel] of links) {
      commits.add(commit);
      const [key, ...parts] = rel.split("/");
      assert.equal(key, "factor");
      assert(!parts.includes(".."));
      if (papers) {
        const base = parts[0] === "purity" ? papers[parts.shift()] : papers[key];
        const info = fs.statSync(path.join(base, ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    const spec = spectra();
    assert(html.includes(spec.svg));
    assert(html.includes("12,043"));
    assert(html.includes("0.00024819631672036"));
    assert(
      html.includes(
        "python3 -BSO factor.py verify polish/purity.json polish/purity.proof.json --exact --tail " +
          reserves[3],
      ),
    );
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_PURITY_REV) assert(commits.has(process.env.PQSP_PURITY_REV));
}

function calculation(source) {
  let papers = source;
  if (typeof source === "string") {
    const dir = path.resolve(source);
    const paths = [
      path.join(dir, "problems/parallel-qsp/tradeoffs/factor"),
      path.join(dir, "factor"),
      dir,
      path.dirname(dir),
    ];
    const factor = paths.find((name) => fs.existsSync(path.join(name, "factor.py")));
    assert(factor, "expected a factor directory");
    papers = { factor, purity: path.join(factor, "purity") };
  }
  rootCheck(papers);
  trialChecks(papers);
  artworkChecks();
  staticChecks(papers);
}
// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-purity-example]");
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
    async function setExample(a, b) {
      await first.selectOption({ value: String(a) });
      await second.selectOption({ value: String(b) });
      await compare(a, b);
    }
    for (const pair of settings[name]) await setExample(...pair);
    await first.focus();
    assert(await first.evaluate((e) => e === document.activeElement));
    await first.press("Tab");
    assert(await second.evaluate((e) => e === document.activeElement));
    await setExample(...defaults[name]);
    const strips = page.locator("#spectra svg");
    assert(await strips.isVisible());
    assert.equal(await strips.locator("desc").textContent(), spectra().description);
    assert.deepEqual(
      await strips.evaluate((svg) => {
        const frame = svg.viewBox.baseVal;
        return Array.from(svg.querySelectorAll("text"))
          .filter((e) => {
            const b = e.getBBox();
            return (
              b.x < 0 ||
              b.y < 0 ||
              b.x + b.width > frame.width ||
              b.y + b.height > frame.height
            );
          })
          .map((e) => e.textContent);
      }),
      [],
    );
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
  console.log(width, "px, Gaussian purity assignments and guarantees passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-purity-example]");
    const state = view(name, ...defaults[name]);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
    assert(await page.locator("#spectra svg").isVisible());
    assert.equal(
      await page.locator("#spectra svg desc").textContent(),
      spectra().description,
    );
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
  const source =
    process.argv[2] === "--map"
      ? JSON.parse(process.argv[3])
      : process.argv[2] === "--papers"
        ? process.argv[3]
        : process.argv[2];
  calculation(source);
  console.log(
    "Verified the pair rule, cyclic cost, ten integer ceilings, offset, copies and walk calls.",
  );
  console.log(
    "Checked all ten input and change settings, both figures, static content, links and tables.",
  );
}
