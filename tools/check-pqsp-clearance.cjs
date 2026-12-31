"use strict";

// Standalone Node checks. Optional argument is the open-physics tradeoffs
// directory. As a module, exports the browser hook and the no-script hook.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-cones"));
const root = path.resolve(__dirname, staged ? "atlas" : "../research");
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (filename) => fs.readFileSync(filename, "utf8");
const { view, mount } = require(file("cones", "examples.js"));
const seq = (length) => Array.from({ length }, (_, i) => i);
const degrees = [16, 17, 32, 33, 64, 65, 128, 129, 256, 257, 512, 513, 1024, 1025];
const defaults = { cones: [10, 2], exterior: [0, 2], graded: [3, 3] };
const names = Object.keys(defaults);
const selections = (m, n) => seq(m).flatMap((i) => seq(n).map((j) => [i, j]));
const settings = {
  cones: selections(81, 14),
  exterior: selections(96, 4),
  graded: selections(6, 5),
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

function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}
function frac(a, b) {
  const g = gcd(Math.abs(a), b);
  return (a < 0 ? "−" : "") + String(Math.abs(a) / g) + (b === g ? "" : "/" + b / g);
}
const pairs = (s) =>
  attributes(s, "polyline").map((v) => v.points.split(" ").map((p) => p.split(",").map(Number)));
const grouped = (x) => x.toLocaleString("en-US");
function checkRoot(label, a, b, order, digits) {
  // Rounding is verified by integer comparison, including the rational
  // power K = A^(D/N). Here a/b is the power of the displayed quantity.
  const w = decimalInteger(label),
    base = 2n * 10n ** BigInt(digits);
  const j = BigInt(order);
  assert.equal(label.split(".")[1].length, digits);
  assert((2n * w - 1n) ** j * b < base ** j * a && base ** j * a < (2n * w + 1n) ** j * b, label);
}
function product(values) {
  // Pairwise multiplication keeps the operands of similar sizes.
  while (values.length > 1) {
    const next = [];
    for (let i = 0; i < values.length; i += 2) next.push(values[i] * (values[i + 1] || 1n));
    values = next;
  }
  return values[0];
}
function checkCones(papers) {
  const rows = ["degree,grid_index,normalized_lower,normalized_upper_open"];
  for (const [j, n] of degrees.entries()) {
    const state = view("cones", 0, j);
    const [degree, grid, indices, , , , lo, hi] = state.table.flat();
    const N = BigInt(n),
      k = BigInt(grid),
      q = Math.floor(n / 2);
    const d = 1n << 40n,
      H = N ** 3n * BigInt(n.toString(2).length);
    const squares = seq(n - 1).map((i) => (BigInt(i + 1) ** 3n * d) ** 2n);
    const P = (t) => product(squares.map((y) => ((d + t) * H) ** 2n + y));
    assert(k > 0n && 4n * k < d);
    assert(P(k) <= N * N * P(-k) && P(k + 1n) > N * N * P(-k - 1n));
    assert.equal(Number(degree), n);
    assert.equal(indices, n - q + "–" + (n - 1));
    // Attenuation on the negative half and exact calibration bracket.
    assert(3n * N * N + 2n * (N - 1n) < 4n * N * (N - 1n));
    assert(2n * (d + 2n * k) * d * H * H >= ((d + k) * H) ** 2n + squares.at(-1));
    const u = squares.map((y) => ((d + k) * H) ** 2n + y);
    const v = squares.map((y) => ((d - k) * H) ** 2n + y);
    for (let i = 1; i < u.length; i++) assert(u[i - 1] * v[i] > u[i] * v[i - 1]);
    const a = product(u.slice(-q)),
      b = product(v.slice(-q));
    const m = decimalInteger(lo);
    assert.equal(decimalInteger(hi), m + 1n);
    assert(m * m * N * b <= a * 10n ** 16n && a * 10n ** 16n < (m + 1n) ** 2n * N * b);
    checkRoot(state.headline.split("≈ ")[1], a, b, 2, 6);
    rows.push([n, grid, lo, hi].join(","));
    // Direct distances and logarithms for every point in the two drawings.
    const [full, bare] = pairs(state.svg);
    assert.equal(full.length, 161);
    assert.equal(bare.length, 161);
    const x0 = Number(k) / Number(d);
    for (let i = 0; i <= 160; i++) {
      const x = -1 + i / (20 * n);
      let L = Math.log(Math.hypot(x + 1, 1 / n ** 2) / Math.hypot(2, 1 / n ** 2)),
        G = 0;
      for (let p = 1; p < n; p++) {
        const h = p ** 3 / Number(H);
        const dist = Math.hypot(x - x0, h);
        L += Math.log(dist / Math.hypot(1 - x0, h));
        if (p >= n - q) G += Math.log(dist / Math.hypot(1 + x0, h));
      }
      const f = Math.exp(L),
        g = Math.exp(G),
        X = 46 + 1.8 * i;
      close(full[i][0], X);
      close(bare[i][0], X);
      close(full[i][1], 205 - 160 * f);
      close(bare[i][1], 205 - 160 * g);
      if (i % 2 === 0) {
        const r = view("cones", i / 2, j);
        assert.equal(r.headline, state.headline);
        assert.equal(r.number, (i / 20).toFixed(1));
        assert.deepEqual(r.table.flat(), [
          degree,
          grid,
          indices,
          frac(i - 20 * n, 20 * n),
          f.toFixed(6),
          g.toFixed(6),
          lo,
          hi,
        ]);
        const [dot] = attributes(r.svg, "circle"),
          [square] = attributes(r.svg, "rect");
        close(+dot.cx, X);
        close(+dot.cy, 205 - 160 * f);
        close(+square.x + 4.5, X);
        close(+square.y + 4.5, 205 - 160 * g);
      }
    }
  }
  const csv = rows.join("\n") + "\n";
  assert.equal(
    createHash("sha256").update(csv).digest("hex"),
    "5c8f8f9cf9748838842509c6768a11f12bb319cd0d0975909d742b2bdd8381a0",
  );
  if (papers) assert.equal(csv, read(path.join(papers.cones, "cases/calibration.csv")));
}
function allocations(sizes, r) {
  // Enumerate all placements of the r indistinguishable special roots.
  const possibilities = [];
  function place(i, remaining, ordinary) {
    if (i === sizes.length) {
      if (!remaining) possibilities.push(ordinary);
      return;
    }
    for (let m = 0; m <= Math.min(sizes[i], remaining); m++)
      place(i + 1, remaining - m, ordinary + (m ? 0 : sizes[i]));
  }
  place(0, r, 0);
  return Math.min(...possibilities);
}
function checkExterior(papers) {
  for (let j = 0; j < 4; j++) {
    const k = j + 2,
      r = Math.floor(k / 2);
    const sizes = Array(k).fill(0);
    for (let z = 0; z < 21; z++) sizes[z % k]++;
    const D = allocations(sizes, r);
    const degree = 21 - r,
      plateau = (r * 380) / degree;
    assert(Number.isInteger(plateau));
    assert.equal(
      D,
      sizes.slice(r).reduce((a, b) => a + b),
    );
    const [costs] = pairs(view("exterior", 0, j).svg);
    assert.equal(costs.length, 96);
    for (let i = 0; i <= 95; i++) {
      const state = view("exterior", i, j),
        row = state.table.flat();
      const [a, b] = i <= plateau ? [BigInt(degree), 4n * BigInt(r)] : [95n, BigInt(i)];
      assert.equal(state.number, frac(i, 380));
      assert.deepEqual(row.slice(0, 5), [
        sizes.join(", "),
        String(r),
        String(D),
        frac(degree, r),
        frac(plateau, 380),
      ]);
      assert(a >= b && 4n * a * BigInt(i) <= 380n * b && 4n * a * BigInt(r) <= BigInt(degree) * b);
      // There is a unique ordinary site with the desired ratio.
      assert(
        13n ** BigInt(degree) * b ** BigInt(2 * r) > 5n ** BigInt(degree) * a ** BigInt(2 * r),
      );
      checkRoot(row[5], a, b, 1, 6);
      checkRoot(row[6], a ** BigInt(r), b ** BigInt(r), degree, 6);
      checkRoot(row[7], a ** BigInt(r * D), b ** BigInt(r * D), degree, 6);
      assert.equal(state.headline, i === 95 ? "Minimum cost K = 1" : "Minimum cost K ≈ " + row[7]);
      const markers = attributes(state.svg, "rect"),
        circles = attributes(state.svg, "circle");
      const probe = circles.pop();
      assert.equal(markers.length, r);
      assert.equal(circles.length, degree);
      const norms = texts(state.svg).slice(-k);
      let t = 0;
      for (const [g, size] of sizes.entries()) {
        const y = 29 + ((g + 0.5) * 92) / k;
        if (g < r) {
          close(+markers[g].x, 68);
          close(+markers[g].y + 5, y);
          assert.equal(norms[g], "1");
        } else checkRoot(norms[g], a ** BigInt(r * size), b ** BigInt(r * size), degree, 4);
        for (let m = Number(g < r); m < size; m++) {
          close(+circles[t].cx, 73 + 16 * m);
          close(+circles[t++].cy, y);
        }
      }
      const X = 34 + (300 * i) / 95,
        Y = 211 - 24 * (Number(row[7]) - 1);
      close(costs[i][0], X);
      close(costs[i][1], Y, 0.00052);
      close(+probe.cx, X);
      close(+probe.cy, Y, 0.00052);
    }
  }
  if (papers) {
    const data = JSON.parse(read(path.join(papers.exterior, "cases/norms.json")));
    assert.equal(data.denominator, 480);
    assert.deepEqual(
      data.tests.map((s) => [s.n, s.k, s.cost]),
      [
        [15, 3, "2.385844"],
        [24, 4, "1.227747"],
        [42, 6, "2.125968"],
      ],
    );
  }
}
// Independent integer leaf test. Enumerate dyadic cells without recursion,
// checking the stopping test at the cell and failure at the parent.
function geometry(den) {
  const U = 240000,
    scale = 4096 * U;
  const sites = [
    [(-3 * scale) / 5, 192004],
    [scale / 3, 226279],
  ];
  for (const [x, v] of sites) {
    const limit = U ** 2 - (x / 4096) ** 2;
    assert((v - 5) ** 2 < limit && limit <= (v - 4) ** 2);
  }
  const w = (x) => Math.min(scale, ...sites.map(([a, v]) => Math.abs(a - x) + (4096 * v) / den));
  const cells = [];
  for (let divisions = 8; divisions <= 2048; divisions *= 2) {
    const length = (2 * scale) / divisions;
    for (let i = 0; i < divisions; i++) {
      const c = -scale + length * (i + 0.5);
      const parent = c + ((i % 2 ? -1 : 1) * length) / 2;
      if (4 * length <= w(c) && 8 * length > w(parent)) cells.push([c, length]);
    }
  }
  cells.sort(([x], [y]) => x - y);
  let boundary = -scale,
    last;
  let a = 1n,
    b = 1n;
  for (const [c, s] of cells) {
    assert.equal(c - s / 2, boundary);
    boundary += s;
    if (last) assert(s <= 2 * last && last <= 2 * s);
    last = s;
    const plus = BigInt(scale - c) * 50000n,
      minus = BigInt(scale + c) * 50000n;
    a *= plus ** 2n + BigInt(s) ** 2n;
    b *= minus ** 2n + BigInt(s) ** 2n;
  }
  assert.equal(boundary, scale);
  a **= 8n;
  b **= 8n;
  const e = String(a / b).length - 1;
  assert(b * 10n ** BigInt(e) < a && a < b * 10n ** BigInt(e + 1));
  if (den === 16) {
    assert.equal(cells.length, 54);
    assert.equal(e, 117);
    assert(b << 390n < a && a < b << 391n);
  }
  return { cells, e, scale };
}
function checkGraded(papers) {
  // The two critical points of (x−1/3)²(x+3/5) and both endpoints.
  const cubic = (x) => (x - 15n) ** 2n * (x + 27n);
  const peak = 32n * 45n ** 2n;
  assert.equal(cubic(45n), peak);
  assert.equal(cubic(-45n), -peak);
  assert.equal(cubic(15n), 0n);
  assert(abs(cubic(-13n)) < peak);
  for (let i = 0; i < 6; i++) {
    const den = 2 ** (i + 1);
    const { cells, e, scale } = geometry(den);
    const output = view("graded", i, 0);
    const [trace] = pairs(output.svg);
    assert.equal(trace.length, cells.length * 2);
    for (const [j, [x, s]] of cells.entries()) {
      for (const side of [0, 1]) {
        const px = x + (side - 0.5) * s;
        close(trace[2 * j + side][0], 195 + (140 * px) / scale);
        close(trace[2 * j + side][1], 41 + 22 * (Math.log2(scale / s) - 2));
      }
    }
    const xlist = [-scale, (-3 * scale) / 5, 0, scale / 3, scale];
    for (const [j, p] of xlist.entries()) {
      const state = view("graded", i, j);
      const [x, s] = cells.find(
        ([x, s]) => p >= x - s / 2 && (p < x + s / 2 || (p === scale && x + s / 2 === scale)),
      );
      const expected = [
        "1/" + den,
        String(cells.length),
        grouped(60000 + 8 * cells.length),
        frac(p, scale),
        frac(s, scale),
        frac(x, scale),
        "1/" + grouped((50000 * scale) / s),
        String(e),
      ];
      assert.deepEqual(state.table.flat(), expected);
      assert.equal(state.headline, 8 * cells.length + " roots added · cost still 1");
      const exp = Array.from(String(e), (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("");
      assert(
        state.detail.includes("10" + exp + " times") && state.detail.includes("x = " + expected[3]),
      );
      const [mark] = attributes(state.svg, "rect");
      close(+mark.x + 5, 195 + (140 * x) / scale);
      close(+mark.y + 5, 41 + 22 * (Math.log2(scale / s) - 2));
    }
    if (den === 16 && papers) {
      const load = (f) => JSON.parse(read(path.join(papers.graded, "software", f)));
      const input = load("twopeaks.json"),
        mesh = load("twopeaks.mesh.json");
      assert.deepEqual(input, {
        projections: [
          ["1/3", 40000],
          ["-3/5", 20000],
        ],
        h: "1/16",
      });
      assert.equal(mesh.degree_before, 60000);
      assert.equal(mesh.degree_after, 60432);
      assert.equal(mesh.copies_per_center, 8);
      assert.equal(mesh.width, input.h);
      assert.deepEqual(
        mesh.added_locations,
        cells.map(([x, s]) => [frac(x, scale).replace("−", "-"), frac(s, 50000 * scale)]),
      );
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
    assert(html.includes('<meta name="citation_publication_date" content="2026/12/31">'));
    assert(html.includes(`<link rel="canonical" href="${host + route}">`));
    assert(html.includes(`<a href="${route + pdf}">Read the preprint (PDF)</a>`));
    assert(html.includes('src="../pqsp-cones/examples.js"'));
    assert(html.includes('href="../pqsp-cones/clearance.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-clearance-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    assert(html.includes('<section id="example" class="pq clearance"'));
    assert(html.includes('aria-labelledby="example-name"'));
    assert(html.includes('<h2 id="example-name">'));
    assert(html.includes('<p id="how-to">'));
    assert(html.includes('aria-live="polite" aria-atomic="true"'));
    assert(html.includes('<svg viewBox="0 0 356 262" role="img" aria-label="'));
    assert.equal((html.match(/<label>[^<>]+/g) || []).length, 2);
    assert.equal((html.match(/<th scope="row">/g) || []).length, v.table.length);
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
      if (name !== other && (other === "cones" || name === "cones"))
        assert(html.includes('href="/research/pqsp-' + other + '/#example"'));
    }
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_CLEARANCE_REV) assert(commits.has(process.env.PQSP_CLEARANCE_REV));
}

function calculation(source) {
  const papers =
    typeof source === "string"
      ? Object.fromEntries(names.map((key) => [key, path.join(source, key)]))
      : source;
  checkCones(papers);
  checkExterior(papers);
  checkGraded(papers);
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-clearance-example]");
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
      cones: [
        [0, 13],
        [80, 13],
        [80, 0],
        [0, 1],
        [20, 5],
        [10, 2],
      ],
      exterior: [
        [0, 0],
        [18, 0],
        [19, 0],
        [20, 0],
        [39, 3],
        [40, 3],
        [41, 3],
        [95, 2],
        [0, 2],
      ],
      graded: settings.graded.concat([defaults.graded]),
    };
    for (const [a, b] of cases[name]) {
      if (name === "graded") await first.selectOption({ value: String(a) });
      else await first.fill(String(a));
      if (b !== undefined) await second.selectOption({ value: String(b) });
      await compare(a, b);
    }
    if (name !== "graded") {
      await first.press("ArrowRight");
      await compare(defaults[name][0] + 1, defaults[name][1]);
      await first.press("End");
      await compare(name === "cones" ? 80 : 95, defaults[name][1]);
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
  console.log(width, "px, three parallel QSP clearance examples and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-clearance-example]");
    const state = view(name, ...defaults[name]);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("svg").getAttribute("aria-label"), state.title);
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
    "Checked 14 calibrated clusters, 1,134 profile settings, 384 exterior allocations and 30 mesh settings. All 1,548 control combinations passed.",
  );
  if (source)
    console.log(
      "Cross-checked calibration.csv, the three six-site minima and every inserted root in twopeaks.mesh.json.",
    );
}
