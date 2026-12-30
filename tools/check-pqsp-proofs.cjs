"use strict";

// Run with Node alone or add the directory parallel-qsp/tradeoffs.
// The proofs below use integer arithmetic. The curve comparisons
// (marked as such) concern only the rendering of sampled data.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const staged = fs.existsSync(path.join(__dirname, "atlas/pqsp-saving"));
const root = path.resolve(__dirname, staged ? "atlas" : "../research");
const file = (key, name) => path.join(root, "pqsp-" + key, name);
const read = (name) => fs.readFileSync(name, "utf8");
const { view, mount, cubic } = require(file("saving", "examples.js"));
const defaults = { saving: [11, 1], blocks: [260], weight: [0, 0] };
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const settings = {
  saving: seq(15).flatMap((i) => seq(3).map((j) => [i + 2, j])),
  blocks: seq(530).map((i) => [i + 132]),
  weight: seq(6).flatMap((i) => [
    [i, 0],
    [i, 1],
  ]),
};
const names = Object.keys(defaults);
const grouped = (n) => BigInt(n).toLocaleString("en-US");
const abs = (x) => (x < 0n ? -x : x);
const ceil = (a, b) => (a + b - 1n) / b;
function gcd(a, b) {
  return b === 0n ? a : gcd(b, a % b);
}
function rational(a, b) {
  const g = gcd(a, b);
  return b === g ? String(a / g) : `${a / g}/${b / g}`;
}
function rounded(a, b, digits) {
  const s = 10n ** BigInt(digits);
  const x = (a * s + b / 2n) / b;
  assert(abs(x * b - a * s) * 2n < b);
  return grouped(x / s) + "." + String(x % s).padStart(digits, "0");
}
function curves(s) {
  return Array.from(s.matchAll(/<polyline class="[^"]+" points="([^"]+)"/g), (m) =>
    m[1].split(" ").map((pair) => pair.split(",").map(Number)),
  );
}
const plotCheck = (a, b) => assert(Math.abs(a - b) < 0.00501, `${a} vs ${b}`);

function savingChecks(papers) {
  // Reconstruct each generation from its depth instead of iterating
  // through a chosen tree. At depth d the 2^d groups have sizes
  // floor(k/2^d) or ceil(k/2^d), with empty groups dropped.
  for (const [k, index] of settings.saving) {
    const q = [1, 3, 8][index];
    const v = view("saving", k, index);
    const levels = Math.ceil(Math.log2(k));
    let product = 1n,
      splits = 0,
      third = false;
    const display = Array.from(v.svg.matchAll(/<text [^>]*>(\d+)<\/text>/g), (m) =>
      Number(m[1]),
    );
    for (let d = 0; d <= levels; d++) {
      const m = 2 ** d,
        a = Math.floor(k / m),
        b = k % m;
      const sizes = [...Array(b).fill(a + 1), ...Array(m - b).fill(a)].filter(Boolean);
      const shown = display.splice(0, sizes.length);
      assert.equal(
        shown.reduce((u, t) => u + t),
        q * k,
      );
      assert.deepEqual(
        shown.map((n) => n / q).sort((x, y) => y - x),
        sizes,
      );
      for (const x of sizes)
        if (x > 1) {
          const l = Math.floor(x / 2),
            r = x - l;
          assert(3 * l >= x && 3 * r <= 2 * x);
          product *= BigInt(x);
          splits++;
          if (x % 2 === 1) third = true;
        }
    }
    assert.equal(splits, k - 1);
    assert.equal(display.length, 0);
    assert(product <= 16n ** BigInt(k));
    const expected = [
      [String(k * q)],
      [String(q)],
      [String(levels)],
      [String(k - 1)],
      [third ? "1/3" : "1/2"],
      [grouped(product)],
      [rational(BigInt(Math.floor((k * k) / 4)), BigInt(k))],
    ];
    assert.deepEqual(v.table, expected);
    assert.equal(v.number, String(k));
  }

  // Check the recursive product identity and the lower exponents
  // beyond the UI. P(k) <= (9/2)^(k-1)/k follows inductively
  // from 2k² <= 9 floor(k/2) ceil(k/2). This finite comparison
  // places no numerical value on the theorem's absolute constants.
  const P = [1n, 1n];
  for (let k = 2n; k <= 256n; k++) {
    const r = k / 2n,
      d = k - r;
    assert(2n * k * k <= 9n * r * d);
    P.push(k * P[r] * P[d]);
    assert(k * P[k] * 2n ** (k - 1n) <= 9n ** (k - 1n));
    assert.equal(r * d, (k * k) / 4n);
    for (let q = 1n; q <= 64n; q++) {
      // s=kq/r and actual lower exponent qr(k-r)/(kq-r).
      assert(k * q >= 2n * q * r);
      assert(q * r * d * k >= ((k * k) / 4n) * (k * q - r));
    }
  }

  // The cubic and full product have t |z|^d with d=2 and 5.
  // On z<0 the only interior maximum has value
  // b^(d+1) d^d / ((1+b)(d+1)^(d+1)), and 1 < b < 3/2.
  assert(3n ** 5n > 6n * 2n ** 5n);
  for (const d of [2n, 5n]) {
    assert(3n ** (d + 1n) * d ** d < 2n ** (d + 2n) * (d + 1n) ** (d + 1n));
  }
  // K^5=6^3. Check the two-decimal rounding thresholds.
  assert(585n ** 5n < 6n ** 3n * 200n ** 5n && 6n ** 3n * 200n ** 5n < 587n ** 5n);
  const chart = cubic();
  assert(read(file("saving", "index.html")).includes(chart.svg));
  const data = curves(chart.svg);
  assert.equal(data.length, 3);
  const b = 6 ** 0.2;
  const t = [...seq(161).map((j) => j / 160), b / (1 + b)].sort((a, b) => a - b);
  data.forEach((curve, i) => {
    assert.equal(curve.length, t.length);
    curve.forEach(([x, y], j) => {
      const u = t[j],
        z = u - b * (1 - u);
      plotCheck(x, 41 + 293 * u);
      plotCheck(y, 164 - 40 * Math.abs([u * z * z, z ** 3, u * z ** 5][i]));
    });
  });
  if (papers) {
    const plot = read(path.join(papers.saving, "example-paths.tex"));
    const pts = Array.from(plot.matchAll(/\(([\d.]+),([\d.]+)\)/g));
    assert.equal(pts.length, 3 * 401);
    pts.forEach(([, x, y], i) => {
      const j = i % 401,
        t = j / 400,
        z = t - b * (1 - t);
      assert(Math.abs(Number(x) - (32 + 357 * t)) < 0.000051);
      assert(
        Math.abs(
          Number(y) -
            (21 + 31 * Math.abs([t * z * z, z ** 3, t * z ** 5][Math.floor(i / 401)])),
        ) < 0.000051,
      );
    });
  }
}

// A 75-decimal enclosure for log(40) by log(40)=5log(2)+log(5/4).
const S = 10n ** 75n;
function logarithm(d) {
  let lo = 0n,
    hi = 0n;
  for (let j = 1n; j <= 175n; j += 2n) {
    const den = j * d ** j;
    lo += (2n * S) / den;
    hi += ceil(2n * S, den);
  }
  return [lo, hi + ceil(2n * S * d * d, (d * d - 1n) * d ** 177n)];
}
const log40 = logarithm(3n).map((a, i) => 5n * a + logarithm(9n)[i]);
function budget(a, b) {
  const [lo, hi] = log40.map((t) => ceil(20000n * t * a * a, S * b * b));
  assert.equal(lo, hi);
  return lo;
}
function coefficients(n, k) {
  const row = [1n];
  for (let i = 1; i <= k; i++)
    row.push(i > n ? 0n : (row[i - 1] * BigInt(n - i + 1)) / BigInt(i));
  return row;
}

// Expand (1+z)^(n-132)((1+z)^2-1)^4 by alternating
// sums of binomial coefficients. This is independent of the
// browser's Pascal update of the nonnegative coefficient array.
function blockChecks(papers) {
  const p = 15n ** 60n,
    d = 16n ** 64n;
  const rows =
    papers && read(path.join(papers.blocks, "cases/range.csv")).trim().split(/\r?\n/).slice(1);
  if (rows) assert.equal(rows.length, 530);
  const stats = [];
  const logLower = 3688879454113936302n;
  assert(log40[0] * 10n ** 18n > logLower * S && log40[1] * 10n ** 18n < (logLower + 1n) * S);
  for (let n = 132; n <= 661; n++) {
    const last = Math.floor((3 * n - 1) / 16);
    assert(last < 124 && 2 * last < n);
    const z = seq(5).map((j) => coefficients(n - 132 + 2 * j, last));
    const c = seq(last + 1).map(
      (i) => z[0][i] - 4n * z[1][i] + 6n * z[2][i] - 4n * z[3][i] + z[4][i],
    );
    const binom = coefficients(n, last);
    let a = 0n,
      b = 1n,
      r = 0;
    for (let j = 1; j <= last; j++) {
      const A = abs(c[j] - c[j - 1]) * d,
        B = (binom[j] - binom[j - 1]) * p;
      if (A * b > a * B) {
        a = A;
        b = B;
        r = j;
      }
    }
    assert(r > 0);
    const U = BigInt(n) * a * a,
      V = b * b;
    const M = budget(a, b);
    const copies = BigInt(n) * M;
    if (rows) {
      const [size, w, num, den, cost] = rows[n - 132].split(",");
      assert.equal(Number(size), n);
      assert.equal(Number(w), r);
      assert.equal(BigInt(num) * b, BigInt(den) * a);
      assert.equal(cost, rounded(U, V, 10).replaceAll(",", ""));
    }
    // Independent small prefix certificate at the candidate optimum.
    // For r>=24 the paper uses the middle and edge bounds below.
    if (n <= 260) {
      for (let j = n === 260 ? 1 : 23; j <= 23; j++) {
        let u = c[j],
          v = binom[j];
        for (let i = 1; i <= j; i++) {
          const sign = i % 2 === 1 ? -1n : 1n;
          u += sign * c[j - i];
          v += sign * binom[j - i];
          assert(v > 0n);
          if (j === 23) assert(abs(u) * d * 1000n < 3n * v * p);
          if (n === 260) assert(abs(u) * d * b <= a * v * p);
        }
      }
    }
    const state = view("blocks", n);
    assert.deepEqual(state.table, [
      [String(n)],
      [`(${n - r}, ${r})`],
      [rounded(a, b, 6)],
      [rounded(U, V, 3)],
      [grouped(M)],
      [grouped(copies)],
    ]);
    assert.equal(state.headline, `${grouped(copies)} copies suffice`);
    assert.equal(state.number, String(n));
    stats.push({ n, U, V, M, r, copies, cost: Number((U * 10n ** 10n) / V) / 1e10 });
  }
  const best = stats[260 - 132];
  assert.equal(best.r, 8);
  assert.equal(best.M, 112098n);
  assert.equal(best.copies, 29145480n);
  assert(best.U * 100n > 39504n * best.V && best.U * 100n < 39505n * best.V);
  assert(1000n * 16n * d < coefficients(123, 8)[8] * p);
  for (const candidate of stats)
    if (candidate.n !== 260) {
      assert(candidate.U > 396n * candidate.V);
      assert(candidate.copies > best.copies);
    }
  // For n>=510 the lower bound n tau² excludes any improvement,
  // including after the block ceiling is applied.
  const A = 510n * 124n ** 124n * 8n ** 8n * d * d,
    B = 132n ** 132n * p * p;
  assert(A * best.V > B * best.U);
  assert(20000n * A * log40[0] > best.copies * B * S);

  // Verify every displayed chart point. Sliding the selection makes
  // the local chart a different 41-point view of the same exact data.
  for (const { n } of stats) {
    const start = Math.max(132, Math.min(621, n - 20));
    const near = stats.slice(start - 132, start - 132 + 41);
    const low = Math.floor(Math.min(...near.map((c) => c.cost)));
    const high = Math.ceil(Math.max(...near.map((c) => c.cost)));
    const svg = view("blocks", n).svg;
    const [full, zoom] = curves(svg);
    assert.equal(full.length, 530);
    assert.equal(zoom.length, 41);
    const marks = Array.from(
      svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="10.4" height="10.4"/g),
    );
    assert.equal(marks.length, 2);
    for (const [j, series, list, min, max, top, bottom] of [
      [0, full, stats, 0, 2500, 34, 81],
      [1, zoom, near, low, high, 145, 211],
    ]) {
      series.forEach(([x, y], i) => {
        const X = 56 + (276 * i) / (series.length - 1);
        const Y = top + ((bottom - top) * (max - list[i].cost)) / (max - min);
        plotCheck(x, X);
        plotCheck(y, Y);
        if (n === list[i].n) {
          plotCheck(Number(marks[j][1]) + 5.2, X);
          plotCheck(Number(marks[j][2]) + 5.2, Y);
        }
      });
    }
  }

  // Variance guarantee conditional on the manuscript's uniform bound
  // 45.917401591999/1200. This check certifies the final block ceiling.
  const X = 2n ** 21n - 100n,
    Y = 100n * 2n ** 21n;
  const u = 45917401591999n,
    v = 1200n * 10n ** 12n;
  const denom = 2n * (u * Y * Y + v * X * X),
    num = denom - v * X * X;
  assert(40n * num ** 2829n <= denom ** 2829n);
  assert(40n * num ** 2828n > denom ** 2828n);
  assert.equal(1200 * 2829, 3394800);
}

function weightChecks(papers) {
  const terms = [4, 5, 6, 7, 11, 19];
  for (const [i, frozen] of settings.weight) {
    const result = view("weight", i, frozen);
    const j = BigInt(terms[i]),
      d = frozen ? 4n : j;
    const G = (j * j + 2n) * (j * j + 2n - 4n * j),
      D = 4n * j * j;
    const H = (d * d + 2n) * (d * d + 2n - 4n * d),
      L = 4n * d * d;
    const equal = G * L === D * H;
    assert(G * L >= D * H);
    // Write u=(1-|x|)/2 on either half and r=2/d².
    // r(1+2u gamma_d)-F(u)G(u) = (1+r)²(u-u0)²
    // with u0=2d/(d²+2). Equality of the three coefficients
    // proves the bound at every u, not just at the sampled points.
    const s = d * d,
      t = 2n;
    const left = [2n * t * s * L, 2n * t * s * H - (s + t) ** 2n * L, (s + t) ** 2n * L];
    const right = [(2n * d) ** 2n * L, -4n * d * (s + t) * L, (s + t) ** 2n * L];
    assert.deepEqual(left, right);
    assert(4n * d < s + t);
    // The opposite sign is controlled by FG=(1+r)²u(1-u)-r >= -r.
    // Increasing gamma is strict away from both endpoints, so only
    // the endpoint maxima survive when the roots are held fixed.
    const root = rational(s - t, s + t);
    const v = String(Number(s) / 2);
    assert.deepEqual(result.table, [
      [rational(G, D)],
      ["±" + root],
      ["1"],
      [rational(t, s)],
      [v],
      [String(Number(j * j) / 2)],
    ]);
    assert.equal(result.headline, `Cost ${v} · product norm ${rational(t, s)}`);
    const hits = (result.svg.match(/r="4.4" class="cold"/g) || []).length - 1;
    assert.equal(hits, equal ? 4 : 2);
    const [first, second, product] = curves(result.svg);
    const h = Number(s);
    const a = (h - 2) / (h + 2),
      touch = 1 - (4 * Number(d)) / (h + 2);
    const points = [
      ...seq(181).map((k) => Math.sin(((k - 90) * Math.PI) / 180)),
      0,
      -a,
      a,
      -1,
      1,
    ];
    if (equal) points.push(-touch, touch);
    points.sort((x, y) => x - y);
    for (const series of [first, second, product]) assert.equal(series.length, points.length);
    points.forEach((x, k) => {
      const weight = 1 / (1 + (Number(G) / Number(D)) * (1 - Math.abs(x)));
      const F = (h - 2 - (h + 2) * x) / (2 * h),
        Q = (h - 2 + (h + 2) * x) / (2 * h);
      const ys = [
        90 - 48 * Math.sqrt(weight) * Math.abs(F),
        90 - 48 * Math.sqrt(weight) * Math.abs(Q),
        210 - (55 * h * weight * Math.abs(F * Q)) / 2,
      ];
      [first, second, product].forEach((series, z) => {
        plotCheck(series[k][0], 192 + 141 * x);
        plotCheck(series[k][1], ys[z]);
      });
    });
  }
  if (papers) {
    const code = read(path.join(papers.weight, "software/weighted.py"));
    assert(code.includes("(4, 5, 6, 7, 11, 19,"));
    const example = read(path.join(papers.weight, "weight-plot.tex"));
    assert(example.includes("7-9x") && example.includes("1/9"));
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
      assert.equal(nodes.svg["aria-label"], v.title);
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
    assert(html.includes('src="../pqsp-saving/examples.js"'));
    assert(html.includes('href="../pqsp-saving/proofs.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-proof-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    const graphic = html.match(/<svg .*?aria-label="([^"]+)">\s*(.*?)\s*<\/svg>/s);
    assert.equal(graphic[1], v.title);
    assert.equal(graphic[2], v.svg);
    assert(html.includes(`<strong data-readout>${v.headline}</strong>`));
    assert(html.includes(`<p data-note>${v.detail}</p>`));
    if (v.number) assert(html.includes(`data-number="first">${v.number}</span>`));
    if (papers) {
      const assets = papers.assets?.[name] || papers[name];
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
        const base = parts[0] === "arxiv" ? papers.assets?.[key] || papers[key] : papers[key];
        const info = fs.statSync(path.join(base, ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  const extra = read(file("saving", "index.html")).match(
    /<figure class="pq proof cubic-example">\s*<svg .*?aria-label="([^"]+)">\s*(.*?)\s*<\/svg>/s,
  );
  assert.equal(extra[1], cubic().title);
  assert.equal(extra[2], cubic().svg);
  if (process.env.PQSP_PROOFS_REV) assert(commits.has(process.env.PQSP_PROOFS_REV));
}

function calculation(source) {
  const papers =
    typeof source === "string"
      ? Object.fromEntries(names.map((key) => [key, path.join(source, key)]))
      : source;
  savingChecks(papers);
  blockChecks(papers);
  weightChecks(papers);
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-proof-example]");
    const first = panel.locator("[name=first]");
    const second = panel.locator("[name=second]");
    assert(await panel.locator("form").isVisible());
    async function compare(...args) {
      const state = view(name, ...args);
      assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
      assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
      assert.equal(await panel.locator("svg").getAttribute("aria-label"), state.title);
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
    if (name === "saving") {
      for (const [a, b] of [
        [2, 0],
        [4, 2],
        [16, 2],
        [11, 1],
      ]) {
        await first.fill(String(a));
        await second.selectOption({ value: String(b) });
        await compare(a, b);
      }
      await first.press("ArrowLeft");
      await compare(10, 1);
      await first.press("End");
      await compare(16, 1);
      await first.fill("11");
      await compare(11, 1);
      const plot = page.locator(".cubic-example svg");
      assert(await plot.isVisible());
      assert.equal(await plot.getAttribute("aria-label"), cubic().title);
      assert.equal(await plot.locator("polyline").count(), 3);
    } else if (name === "blocks") {
      const [minValue, maxValue, next, example] = [132, 661, 133, 260];
      await first.press("Home");
      await compare(minValue);
      await first.press("ArrowRight");
      await compare(next);
      await first.press("End");
      await compare(maxValue);
      await first.fill(String(example));
      await compare(example);
    } else {
      for (const [a, b] of settings[name]) {
        await first.selectOption({ value: String(a) });
        if (b !== undefined) await second.selectOption({ value: String(b) });
        await compare(a, b);
      }
    }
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
  console.log(width, "px, three parallel QSP proof examples and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-proof-example]");
    const state = view(name, ...defaults[name]);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
    if (name === "saving") assert(await page.locator(".cubic-example svg").isVisible());
    await panel.locator("summary").click();
    assert(await panel.locator("table").isVisible());
    assert.deepEqual(await panel.locator("[data-cell]").allTextContents(), state.table.flat());
  }
};
module.exports = browser;

if (require.main === module) {
  const source = process.argv[2] === "--map" ? JSON.parse(process.argv[3]) : process.argv[2];
  calculation(source);
  console.log(
    "Checked 45 degree trees, the cubic lower example, 530 block lengths, 12 weighted quadratic examples and all 587 control settings.",
  );
}
