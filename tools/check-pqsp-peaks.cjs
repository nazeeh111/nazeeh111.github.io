"use strict";

// Usage: node tools/check-pqsp-peaks.cjs [path/to/parallel-qsp/tradeoffs].
// The tests also work from the staging directory alongside atlas/.
// Exact BigInt bounds reconstruct the real-root examples from their sites
// and multiplicities. They do not import either paper's verifier.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = fs.existsSync(path.join(__dirname, "atlas", "pqsp-clusters"))
  ? path.join(__dirname, "atlas")
  : path.join(__dirname, "../research");
const script = path.join(root, "pqsp-clusters/examples.js");
const { view, magnitudes, mount } = require(script);
const names = ["clusters", "moments", "pressure"];
const defaults = { clusters: [3], moments: [3, 0], pressure: [3, 0] };
const revision = "85c68fbc2eeebde7daf4cd489acc358084612381";
const read = (file) => fs.readFileSync(file, "utf8");
const pageText = (name) => read(path.join(root, "pqsp-" + name, "index.html"));
const max = (a, b) => (a > b ? a : b);
const abs = (n) => (n < 0n ? -n : n);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const close = (a, b, tol = 1e-11) =>
  assert(Math.abs(a - b) < tol, a + " vs " + b);
const precision = 180n;
const SCALE = 1n << precision;
const GRID = 10n ** 16n * SCALE;

// Bounds on SCALE * log(n/d), using -log(1-z) on 0 <= z <= 1/2.
// Flooring z and each new power loses <4 scaled units per power
// (the next loss is at most half the previous loss plus two).
// Allow one more unit per term for division and one for the tail.
function series(n, d) {
  assert(n >= d && n <= 2n * d);
  const z = ((n - d) * SCALE) / n;
  let v = z,
    lower = 0n;
  for (let i = 1n; i <= precision; i++) {
    lower += v / i;
    v = (v * z) >> precision;
  }
  return [lower, lower + 5n * precision + 1n];
}
const ln2 = series(2n, 1n);
function log(n, d) {
  assert(n > 0n && d > 0n);
  let exponent = 0n;
  while (n < d) {
    n *= 2n;
    exponent--;
  }
  while (n >= 2n * d) {
    d *= 2n;
    exponent++;
  }
  return series(n, d).map(
    (v, i) => v + exponent * ln2[exponent < 0n ? 1 - i : i],
  );
}

// On a real gap with occupied endpoints the log slope decreases from
// positive to negative. Bisect its unique zero with exact integer signs.
// At a bracket use a genuine lower sample and bound each distance above.
function norm(sites, row) {
  const live = sites
    .map((z, i) => [z, BigInt(row[i])])
    .filter(([, m]) => m > 0n)
    .sort(([x], [y]) => (x < y ? -1 : 1));
  const candidates = [];
  for (const x of [-GRID, GRID]) {
    if (live.every(([z]) => z !== x)) candidates.push([x, x]);
  }
  for (let i = 1; i < live.length; i++) {
    let a = live[i - 1][0],
      b = live[i][0];
    while (b - a > 1n) {
      const x = a + (b - a) / 2n;
      const den = live.reduce((v, [z]) => v * (x - z), 1n);
      const num = live.reduce((v, [z, m]) => v + m * (den / (x - z)), 0n);
      if (num === 0n) {
        a = b = x;
        break;
      }
      if (num * den > 0n) a = x;
      else b = x;
    }
    candidates.push([a, b]);
  }
  const ranges = candidates.map(([a, b]) => {
    let low = 0n,
      high = 0n;
    for (const [z, m] of live) {
      const x = abs(a - z),
        y = abs(b - z);
      low += m * log(x, GRID)[0];
      high += m * log(max(x, y), GRID)[1];
    }
    return [low, high];
  });
  return [0, 1].map((i) => ranges.map((r) => r[i]).reduce(max));
}

function verifyCost(sites, totals, degree, digits) {
  const full = norm(sites, totals);
  return (state) => {
    for (const row of state.rows) {
      assert.equal(sum(row), degree);
      assert(row.every((v) => Number.isSafeInteger(v) && v >= 0));
    }
    assert.deepEqual(
      totals.map((_, j) => sum(state.rows.map((row) => row[j]))),
      totals,
    );
    // Recover the actual counts from the human-readable table independently.
    const expand = (entry) => {
      const match = entry.match(/^([ML])(?: ([+−]) (\d+))?$/);
      if (!match) return Number(entry);
      const [, letter, sign, delta] = match;
      const base = letter === "M" ? 50000000 : 1e12;
      return base + (sign === "−" ? -1 : 1) * Number(delta || 0);
    };
    assert.deepEqual(
      state.table.map((row) => row.map(expand)),
      state.rows,
    );
    const slots = state.rows.map((row) => norm(sites, row));
    const [lo, hi] = [0, 1].map((i) =>
      slots.reduce((v, s) => v + s[i], -full[1 - i]),
    );
    assert(lo <= hi);
    const base = 10n ** BigInt(digits);
    const n = BigInt(state.log.replace(".", ""));
    assert.equal(state.log.split(".")[1].length, digits);
    assert(n * SCALE < lo * base && hi * base < (n + 1n) * SCALE, state.log);
    // Bound the entire reported interval between the rounding cutoffs
    // of the human-readable price, even for trillion-scale examples.
    const [, amount, suffix] = state.headline.match(
      /^K ≈ ([0-9,.]+)(?: (million|billion|trillion|quadrillion))?$/,
    );
    const scale =
      {
        million: 10n ** 6n,
        billion: 10n ** 9n,
        trillion: 10n ** 12n,
        quadrillion: 10n ** 15n,
      }[suffix] || 1n;
    const den = 10n ** BigInt((amount.split(".")[1] || "").length);
    const center = BigInt(amount.replace(/[,.]/g, ""));
    const low = log((2n * center - 1n) * scale, 2n * den)[1];
    const high = log((2n * center + 1n) * scale, 2n * den)[0];
    assert(
      low * base < n * SCALE && (n + 1n) * SCALE < high * base,
      state.headline,
    );
    assert.equal(state.k, Math.exp(Number(state.log)));
    return [lo, hi];
  };
}

function clusterChecks(base) {
  const sites = [
    -7071067271617313n * SCALE,
    7071067642984683n * SCALE,
    -GRID,
    GRID,
  ];
  const verify = verifyCost(sites, [149999999, 149999998, 2, 1], 100000000, 15);
  const plans = ["cyclic", "baseline", "transfer", "rebalanced"];
  const cert = base
    ? JSON.parse(read(path.join(base, "clusters/cases/endpoint.proof.json")))
    : null;
  if (cert) {
    assert(cert.report.minimum.exact_choice);
    assert.equal(cert.report.peaks, 23);
    assert.equal(cert.report.minimum.rare_tables, 4);
    assert.deepEqual(cert.report.chosen.rows, view("clusters", 3).rows);
  }
  let previous;
  plans.forEach((name, i) => {
    const s = view("clusters", i);
    const [lo, hi] = verify(s);
    if (previous !== undefined) assert(hi < previous);
    previous = lo;
    assert.equal(s.rows[0][3], 1);
    if (cert) {
      const rows = cert.witness.plans[name].slice().sort((a, b) => b[3] - a[3]);
      assert.deepEqual(s.rows, rows);
      assert.equal(s.log, cert.report.plans[name].log_K[0]);
    }
  });
  const cyclic = view("clusters", 0).rows;
  const optimum = view("clusters", 3).rows;
  assert.deepEqual(
    optimum.map((r, i) => r.map((x, j) => x - cyclic[i][j])),
    [
      [8, -8, 0, 0],
      [-4, 4, 0, 0],
      [-4, 4, 0, 0],
    ],
  );
}

function exchangeChecks(base) {
  const sites = [7071067811835993n * SCALE, -7071067811870533n * SCALE, GRID];
  const verify = verifyCost(
    sites,
    [2000000000001, 2000000000000, 1],
    2000000000001,
    12,
  );
  // T_j(z) on this grid has numerator C_j and denominator GRID**j.
  function chebyshev(z, j) {
    let a = 1n,
      b = z;
    for (let i = 1; i < j; i++) [a, b] = [b, 2n * z * b - GRID * GRID * a];
    return b;
  }
  for (let j = 1; j <= 4; j++) {
    const den = GRID ** BigInt(j);
    const num =
      2000000000001n * chebyshev(sites[0], j) +
      2000000000000n * chebyshev(sites[1], j) +
      den;
    if (j === 4) assert(num < -2000000000000n * den);
    else assert(abs(num) < 24n * den);
  }
  const bounds = new Map();
  for (const direction of [0, 1])
    for (let pairs = 0; pairs <= 7; pairs++) {
      const s = view("moments", pairs, direction);
      const t = s.rows[0][0] - 1000000000001;
      assert(t === s.t && t === (direction ? -pairs : pairs));
      assert.deepEqual(
        s.rows.map((row) => row[2]),
        [0, 1],
      );
      bounds.set(t, verify(s));
    }
  assert.equal(bounds.size, 15);
  for (const [t, [lo]] of bounds) if (t !== 3) assert(bounds.get(3)[1] < lo);
  if (base) {
    const rows = read(path.join(base, "moments/cases/moves.csv"))
      .trim()
      .split(/\r?\n/)
      .slice(1);
    assert.equal(rows.length, 15);
    for (const line of rows) {
      const [, signed, lower] = line.split(",");
      const t = Number(signed);
      assert.equal(view("moments", Math.abs(t), Number(t < 0)).log, lower);
    }
  }
}

// Evaluate the actual complex roots via 2z=a+1/a, then normalize
// independently at x=-1. Also sum the first six powers of their disk nodes.
function pressureChecks() {
  const radius = 2 ** (-1 / 6);
  const angles = [1, 3, 5].map((i) => (i * Math.PI) / 6);
  const roots = angles.map((t) => [
    ((radius + 1 / radius) * Math.cos(t)) / 2,
    ((radius - 1 / radius) * Math.sin(t)) / 2,
  ]);
  const norm = (x) =>
    roots.reduce((v, [re, im]) => v * Math.hypot(x - re, im), 1);
  for (let L = 1; L <= 12; L++) {
    const moments = Array.from(
      { length: 6 },
      (_, i) =>
        0.5 +
        L * sum(angles.map((t) => radius ** (i + 1) * Math.cos((i + 1) * t))),
    );
    moments.slice(0, 5).forEach((x) => close(x, 0.5));
    for (let j = 0; j < 4; j++) {
      const s = view("pressure", L, j);
      assert.equal(s.k, 1);
      assert.equal(s.x, [-1, -0.5, 0.5, 1][j]);
      assert.deepEqual(s.sample, [1, [1, 0.75, 0.25, 0][j]]);
      close(s.sixth, moments[5]);
      assert.deepEqual(s.degrees, [3 * L, 3 * L + 1]);
    }
    for (let i = 0; i <= 1200; i++) {
      const x = i / 600 - 1;
      const [u, v] = magnitudes(L, x);
      const first = (norm(x) / norm(-1)) ** L;
      close(u, first);
      close(v, (first * Math.abs(x - 1)) / 2);
      assert(0 <= v && v <= u && u <= 1 + 1e-12);
    }
  }
}

function staticChecks(base) {
  for (const name of names) {
    const html = pageText(name),
      s = view(name, ...defaults[name]);
    const pdf = path.join(root, "pqsp-" + name, name + ".pdf");
    const title = html.match(/<h1>([^<]+)<\/h1>/)[1];
    const url = "https://nazeeh111.github.io/research/pqsp-" + name + "/";
    assert(html.includes(`<meta name="citation_title" content="${title}">`));
    assert(
      html.includes(
        `<meta name="citation_pdf_url" content="${url + name}.pdf">`,
      ),
    );
    assert(html.includes(`<link rel="canonical" href="${url}">`));
    assert(html.includes(`data-experiment="${name}" data-peak-example`));
    assert(html.includes("<form hidden"));
    assert(html.includes(`aria-label="${s.title}"`));
    assert(html.includes(s.svg));
    assert(html.includes(`<strong data-readout>${s.headline}</strong>`));
    assert(html.includes(`<p data-note>${s.detail}</p>`));
    assert(html.includes('aria-live="polite" aria-atomic="true"'));
    assert(html.includes('src="../pqsp-clusters/examples.js"'));
    assert(html.includes('href="../pqsp-clusters/peaks.css"'));
    assert(fs.readFileSync(pdf).subarray(0, 5).toString() === "%PDF-");
    if (base) {
      assert(
        fs
          .readFileSync(pdf)
          .equals(fs.readFileSync(path.join(base, name, name + ".pdf"))),
      );
      for (const [, commit, file] of html.matchAll(
        /github\.com\/nazeeh111\/open-physics\/(?:tree|blob)\/([0-9a-f]+)\/problems\/parallel-qsp\/tradeoffs\/([^"]+)/g,
      )) {
        assert.equal(commit, revision);
        assert(fs.existsSync(path.join(base, file)), file);
      }
    }
    const cells = Array.from(
      html.matchAll(/data-cell="(\d+)-(\d+)">([^<]+)<\/td>/g),
      ([, i, j, content]) => ({
        dataset: { cell: i + "-" + j },
        textContent: content,
      }),
    );
    assert.deepEqual(
      cells.map((el) => el.textContent),
      (s.table || []).flat(),
    );
    testWiring(name, html, cells);
  }
}

// Exercise the same event handlers as the live page in Node, including
// every offered setting. The browser hook below also tests native controls.
function testWiring(name, html, cells) {
  const controls = {};
  for (const [, field, value] of html.matchAll(
    /<input [^>]*name="(\w+)"[^>]*value="(\d+)"/g,
  ))
    controls[field] = { value };
  for (const [, field, options] of html.matchAll(
    /<select name="(\w+)">(.+?)<\/select>/g,
  ))
    controls[field] = { value: options.match(/value="(\d+)" selected/)[1] };
  assert.deepEqual(
    Object.values(controls).map((v) => Number(v.value)),
    defaults[name],
  );
  const form = new EventTarget();
  form.elements = { namedItem: (key) => controls[key] };
  form.hidden = true;
  const nodes = {
    form,
    svg: {
      setAttribute(k, v) {
        this[k] = v;
      },
    },
    "[data-note]": {},
    "[data-readout]": {},
  };
  const numbers = Array.from(
    html.matchAll(/data-number="(\w+)"/g),
    ([, number]) => ({ dataset: { number } }),
  );
  mount({
    dataset: { experiment: name },
    querySelector: (k) => nodes[k],
    querySelectorAll: (k) => (k === "[data-number]" ? numbers : cells),
  });
  assert.equal(form.hidden, false);
  assert.equal(
    form.dispatchEvent(new Event("submit", { cancelable: true })),
    false,
  );
  const length = { clusters: 4, moments: 8, pressure: 12 }[name];
  const options = { clusters: 1, moments: 2, pressure: 4 }[name];
  for (let i = 0; i < length; i++)
    for (let j = 0; j < options; j++) {
      const a = name === "pressure" ? i + 1 : i;
      controls.first.value = String(a);
      if (controls.second) controls.second.value = String(j);
      form.dispatchEvent(new Event((i + j) % 2 ? "input" : "change"));
      const s = view(name, a, j);
      assert.equal(nodes.svg.innerHTML, s.svg);
      assert.equal(nodes.svg["aria-label"], s.title);
      assert(!/NaN|undefined|Infinity/.test(s.svg));
      assert.equal(nodes["[data-note]"].textContent, s.detail);
      assert.equal(nodes["[data-readout]"].textContent, s.headline);
      assert.deepEqual(
        cells.map((el) => el.textContent),
        (s.table || []).flat(),
      );
      numbers.forEach((el) => assert.equal(el.textContent, String(a)));
    }
}

function calculation(base) {
  clusterChecks(base);
  exchangeChecks(base);
  pressureChecks();
  staticChecks(base);
}

async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const demo = page.locator("[data-peak-example]");
    const first = demo.locator("[name=first]");
    const second = demo.locator("[name=second]");
    assert(await demo.locator("form").isVisible());
    const compare = async (a, b = 0) => {
      const s = view(name, a, b);
      assert.equal(
        await demo.locator("[data-readout]").innerText(),
        s.headline,
      );
      assert.equal(await demo.locator("[data-note]").innerText(), s.detail);
      assert.equal(
        await demo.locator("svg").getAttribute("aria-label"),
        s.title,
      );
      assert.deepEqual(
        await demo.locator("[data-cell]").allTextContents(),
        (s.table || []).flat(),
      );
      const clipped = await demo.locator("svg").evaluate((svg) => {
        const frame = svg.viewBox.baseVal;
        return Array.from(svg.querySelectorAll("text"))
          .filter((node) => {
            const b = node.getBBox();
            return (
              b.x < -0.2 ||
              b.y < -0.2 ||
              b.x + b.width > frame.width + 0.2 ||
              b.y + b.height > frame.height + 0.2
            );
          })
          .map((node) => node.textContent);
      });
      assert.deepEqual(clipped, []);
      await noOverflow();
    };
    await compare(...defaults[name]);
    if (name === "clusters") {
      for (const k of [0, 1, 2, 3]) {
        await first.selectOption(String(k));
        await compare(k);
      }
    } else if (name === "moments") {
      await first.press("ArrowRight");
      await compare(4);
      await second.selectOption("1");
      await compare(4, 1);
      await first.press("End");
      await compare(7, 1);
      await first.press("Home");
      await compare(0, 1);
      await second.selectOption("0");
      await first.fill("3");
      await compare(3);
    } else {
      await first.press("End");
      await compare(12);
      for (const k of [1, 2, 3]) {
        await second.selectOption(String(k));
        await compare(12, k);
      }
      await first.press("Home");
      await second.selectOption("0");
      await compare(1);
      await first.fill("3");
      await compare(3);
    }
    await demo.locator("summary").click();
    assert(await demo.locator("details").evaluate((node) => node.open));
    await noOverflow();
    await demo.locator("summary").click();
    if (process.env.PAPER_SCREENS)
      await demo.screenshot({
        path: path.join(process.env.PAPER_SCREENS, `pqsp-${name}-${width}.png`),
      });
  }
  console.log(
    width,
    "px, three parallel QSP peak examples and controls passed",
  );
}
browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const demo = page.locator("[data-peak-example]");
    assert(await demo.locator("form").isHidden());
    assert(await demo.locator("svg").isVisible());
    assert.equal(
      await demo.locator("[data-readout]").innerText(),
      view(name, ...defaults[name]).headline,
    );
  }
};
module.exports = browser;
if (require.main === module) {
  calculation(process.argv[2]);
  console.log(
    "Checked four 300-million-root splits, 15 signed exchange costs, 14,412 curve samples and 68 control settings.",
  );
}
