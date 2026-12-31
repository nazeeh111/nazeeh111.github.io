/* Three balanced factorization examples. Each initial view is also printed in the corresponding HTML. */
"use strict";
(() => {
  const seq = (length) => Array.from({ length }, (_, i) => i);
  const coord = (x) => String(+x.toFixed(3));
  const label = (x, y, text, cls = "", align = "middle") =>
    `<text x="${coord(x)}" y="${coord(y)}" class="${cls}" text-anchor="${align}">${text}</text>`;
  const line = (x, y, u, v, cls = "guide") =>
    `<line x1="${coord(x)}" y1="${coord(y)}" x2="${coord(u)}" y2="${coord(v)}" class="${cls}"/>`;
  const rect = (x, y, w, h, cls) =>
    `<rect x="${coord(x)}" y="${coord(y)}" width="${coord(w)}" height="${coord(h)}" class="${cls}"/>`;
  const dot = (x, y, r, cls) =>
    `<circle cx="${coord(x)}" cy="${coord(y)}" r="${r}" class="${cls}"/>`;
  const curve = (points, cls) =>
    `<polyline class="${cls}" points="${points.map((p) => p.map(coord).join(",")).join(" ")}"/>`;
  const group = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (a, b) => {
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const s = a < 0 ? "−" : "";
    const d = gcd(Math.abs(a), b);
    return s + Math.abs(a) / d + (b === d ? "" : "/" + b / d);
  };
  const power = (n) => String(n).replace(/[0-9]/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]);
  const decimal = (v, digits = 6) => v.toFixed(digits).replace("-", "−");
  // Insets for the sharp two-cluster example. For each degree the lower
  // endpoint is in units of 10^-8. The upper endpoint is one unit higher.
  const calibration = [
    [16, 101817010970, 109005053],
    [17, 97567758373, 99322115],
    [32, 61620968475, 105113962],
    [33, 60228651121, 99374459],
    [64, 36379415655, 102777057],
    [65, 35944858074, 99429484],
    [128, 21046552065, 101404138],
    [129, 20915656850, 99480863],
    [256, 11975186031, 100616548],
    [257, 11936798233, 99526456],
    [512, 6720878986, 100176599],
    [513, 6709850679, 99566074],
    [1024, 3729301857, 99938698],
    [1025, 3726184641, 99600287],
  ];
  const profiles = new Map();
  function cluster(n, k) {
    const a = k / 2 ** 40;
    const size = Math.floor(n / 2);
    const start = n - size;
    const length = Math.floor(Math.log2(n)) + 1;
    const heights = seq(n - 1).map((j) => (((j + 1) / n) ** 3 / length) ** 2);
    const points = [];
    let K = 1;
    for (let j = start; j < n; j++)
      K *= Math.sqrt(((1 + a) ** 2 + heights[j - 1]) / ((1 - a) ** 2 + heights[j - 1]));
    for (let i = 0; i <= 160; i++) {
      const u = i / 20,
        x = -1 + u / n;
      let full = ((u / n) ** 2 + n ** -4) / (4 + n ** -4),
        bare = 1;
      for (let j = 1; j < n; j++) {
        const h = heights[j - 1];
        const square = (x - a) ** 2 + h;
        full *= square / ((1 - a) ** 2 + h);
        if (j >= start) bare *= square / ((1 + a) ** 2 + h);
      }
      points.push([Math.sqrt(full), Math.sqrt(bare)]);
    }
    let svg =
      line(22, 16, 47, 16, "gain") +
      label(55, 20, "Full product", "ink", "start") +
      line(201, 16, 226, 16, "drop") +
      label(234, 20, "Factor G", "ink", "start");
    for (let j = 0; j <= 4; j++) {
      const y = 205 - 40 * j;
      svg += line(46, y, 334, y, j ? "guide" : "level") + label(38, y + 4, j / 4, "", "end");
      svg += line(46 + 72 * j, 205, 46 + 72 * j, 210, "level") + label(46 + 72 * j, 227, 2 * j);
    }
    svg += label(190, 252, "Distance from −1, scaled by n", "ink");
    for (const [j, key] of ["gain", "drop"].entries()) {
      svg += curve(
        points.map((pair, i) => [46 + 1.8 * i, 205 - 160 * pair[j]]),
        key,
      );
    }
    return { svg, K, points, start };
  }
  function cones(tick, degree) {
    const [n, k, m] = calibration[degree];
    if (!profiles.has(n)) profiles.set(n, cluster(n, k));
    const { svg: frame, K, points, start } = profiles.get(n);
    const [p, g] = points[tick * 2];
    const u = (tick / 10).toFixed(1);
    const x = 46 + 3.6 * tick;
    const position = frac(tick - 10 * n, 10 * n);
    const svg =
      frame +
      line(x, 38, x, 205, "probe") +
      dot(x, 205 - 160 * p, 4.5, "pin") +
      rect(x - 4.5, 205 - 160 * g - 4.5, 9, 9, "ring");
    const lo = decimal(m / 1e8, 8),
      hi = decimal((m + 1) / 1e8, 8);
    const reading = `At x = ${position}, the full product reaches ${decimal(p)} of its maximum. Factor G reaches ${decimal(g)} of its own maximum.`;
    return {
      number: u,
      svg,
      headline: `Degree ${n} · K₂ ≈ ${decimal(K)}`,
      title: `At degree ${n} the product peaks at 1, outside this view. G peaks at −1. ${reading}`,
      detail: reading,
      table: [
        [String(n)],
        [String(k)],
        [start + "–" + (n - 1)],
        [position],
        [decimal(p)],
        [decimal(g)],
        [lo],
        [hi],
      ],
    };
  }

  const family = new Map();
  function groups(k) {
    const r = Math.floor(k / 2);
    const N = (21 - r) / r;
    const sizes = seq(k).map((j) => Math.floor(21 / k) + Number(j < 21 % k));
    const D = sizes.slice(r).reduce((a, b) => a + b, 0);
    const points = seq(96).map((i) => {
      const A = Math.min(N, i ? 380 / i : N) / 4;
      const B = A ** (1 / N);
      return { A, B, cost: B ** D };
    });
    let svg =
      label(8, 16, "Group", "ink", "start") +
      label(95, 16, "Roots", "ink", "start") +
      label(344, 16, "Norm", "ink", "end");
    for (const j of seq(k)) {
      const y = 29 + ((j + 0.5) * 92) / k;
      svg += label(29, y + 4, j + 1, "ink");
      for (let m = 0; m < sizes[j]; m++) {
        const x = 73 + 16 * m;
        svg += m === 0 && j < r ? rect(x - 5, y - 5, 10, 10, "marker") : dot(x, y, 4.8, "ordinary");
      }
    }
    svg += label(8, 145, "Minimum cost K", "ink", "start");
    for (let i = 1; i <= 3; i++) {
      const y = 211 - 24 * (i - 1);
      svg += line(34, y, 334, y, i === 1 ? "level" : "guide") + label(24, y + 4, i, "", "end");
    }
    for (let i = 0; i <= 5; i++) {
      const x = 34 + 60 * i;
      svg += line(x, 211, x, 216, "level") + label(x, 233, i === 0 ? "0" : (i / 20).toFixed(2));
    }
    svg += curve(
      points.map(({ cost }, i) => [34 + (300 * i) / 95, 211 - 24 * (cost - 1)]),
      "gain",
    );
    svg += label(184, 254, "Endpoint clearance d", "ink");
    return { r, N, D, sizes, points, svg };
  }
  function exterior(tick, choice) {
    const k = choice + 2;
    if (!family.has(k)) family.set(k, groups(k));
    const { r, N, D, sizes, points, svg: frame } = family.get(k);
    const { A, B, cost } = points[tick];
    const d = frac(tick, 380);
    const x = 34 + (300 * tick) / 95;
    let svg = frame + line(x, 155, x, 211, "probe") + dot(x, 211 - 24 * (cost - 1), 4.5, "pin");
    svg += label(344, 145, "Clearance " + d, "ink", "end");
    for (const [j, size] of sizes.entries()) {
      const y = 29 + ((j + 0.5) * 92) / k;
      svg += label(344, y + 4, j < r ? "1" : decimal(B ** size, 4), "ink", "end");
    }
    const cut = frac(r, 21 - r);
    const note =
      tick === 95
        ? "All groups now have norm one."
        : tick * N <= 380
          ? `The cost stays flat through clearance ${cut}.`
          : `The cost falls once clearance exceeds ${cut}.`;
    const head = tick === 95 ? "Minimum cost K = 1" : "Minimum cost K ≈ " + decimal(cost);
    const detail = `At clearance ${d}, ${D} roots lie in groups without a square. ${note}`;
    return {
      number: d,
      svg,
      headline: head,
      detail,
      title: `The ${k} groups have sizes ${sizes.join(", ")}. ${head}. ${detail}`,
      table: [
        [sizes.join(", ")],
        [String(r)],
        [String(D)],
        [frac(21 - r, r)],
        [cut],
        [decimal(A)],
        [decimal(B)],
        [decimal(cost)],
      ],
    };
  }

  // The two projections carry multiplicities 20,000 and 40,000.
  // The offset constants use square roots rounded UP on the grid 1/240,000.
  const meshes = new Map();
  function mesh(den) {
    const w = (x) =>
      Math.min(
        1,
        Math.abs(x + 3 / 5) + 48001 / (60000 * den),
        Math.abs(x - 1 / 3) + 226279 / (240000 * den),
      );
    const cells = [];
    function bisect(a, b) {
      const c = (a + b) / 2;
      if (4 * (b - a) <= w(c)) cells.push([a, b]);
      else {
        bisect(a, c);
        bisect(c, b);
      }
    }
    bisect(-1, 1);
    // Each inserted location occurs eight times. Accumulate the endpoint
    // log ratio of squared moduli, without evaluating a high power of P.
    let logRatio = 0;
    const trace = [];
    let sites = "";
    for (const [a, b] of cells) {
      const c = (a + b) / 2,
        v = (b - a) / 50000;
      logRatio += 8 * Math.log10(((1 - c) ** 2 + v * v) / ((1 + c) ** 2 + v * v));
      const y = 41 + 22 * (Math.log2(1 / (b - a)) - 2);
      trace.push([195 + 140 * a, y], [195 + 140 * b, y]);
      sites += line(195 + 140 * c, y - 3, 195 + 140 * c, y + 3, "level");
    }
    let svg =
      label(7, 16, "Cell width", "ink", "start") +
      label(344, 16, cells.length + " locations", "ink", "end");
    for (let j = 0; j <= 7; j++) {
      const y = 41 + 22 * j;
      svg += line(55, y, 335, y) + label(47, y + 4, "1/" + 2 ** (j + 2), "", "end");
    }
    for (let j = -2; j <= 2; j++) {
      const x = 195 + 70 * j;
      svg += line(x, 210, x, 215, "level") + label(x, 232, String(j / 2).replace("-", "−"));
    }
    svg += line(55, 210, 335, 210, "level") + label(195, 254, "Position on the interval", "ink");
    for (const p of [-3 / 5, 1 / 3]) svg += line(195 + 140 * p, 27, 195 + 140 * p, 210, "site");
    svg += curve(trace, "step") + sites;
    return { cells, svg, exponent: Math.floor(logRatio) };
  }
  function graded(width, choice) {
    const den = 2 ** (width + 1);
    if (!meshes.has(den)) meshes.set(den, mesh(den));
    const { cells, svg: frame, exponent } = meshes.get(den);
    const probe = [-1, -3 / 5, 0, 1 / 3, 1][choice];
    const position = ["−1", "−3/5", "0", "1/3", "1"][choice];
    const [a, b] = cells.find(([l, r]) => l <= probe && (probe < r || r === 1));
    const inv = 1 / (b - a),
      x = 195 + (140 * (a + b)) / 2,
      y = 41 + 22 * (Math.log2(inv) - 2);
    const center = frac((a + b) * inv, 2 * inv);
    const svg = frame + rect(x - 5, y - 5, 10, 10, "ring");
    const extra = 8 * cells.length;
    const headline = group(extra) + " roots added · cost still 1";
    const detail = `At x = ${position}, the cell has width 1/${inv}. The new squared modulus at 1 is more than 10${power(exponent)} times its value at −1.`;
    return {
      svg,
      headline,
      detail,
      title: `Mesh parameter 1/${den}. The ${cells.length} cells narrow near the two original roots. ${detail}`,
      table: [
        ["1/" + den],
        [String(cells.length)],
        [group(60000 + extra)],
        [position],
        ["1/" + inv],
        [center],
        ["1/" + group(50000 * inv)],
        [String(exponent)],
      ],
    };
  }
  const views = { cones, exterior, graded };
  const view = (key, first, second = 0) => views[key](first, second);
  function mount(panel) {
    const form = panel.querySelector("form");
    const svg = panel.querySelector("svg");
    const headline = panel.querySelector("[data-readout]");
    const detail = panel.querySelector("[data-note]");
    const number = panel.querySelector("[data-number]");
    const cells = panel.querySelectorAll("[data-cell]");
    const rows = panel.querySelectorAll("[data-row]");
    const value = (key) => Number(form.elements.namedItem(key)?.value || 0);
    function refresh() {
      const state = view(panel.dataset.experiment, value("first"), value("second"));
      svg.innerHTML = state.svg;
      svg.setAttribute("aria-label", state.title);
      if (number) {
        number.textContent = state.number;
        form.elements.namedItem("first").setAttribute("aria-valuetext", state.number);
      }
      for (const cell of cells) {
        const [i, j] = cell.dataset.cell.split("-");
        cell.textContent = state.table[i][j];
      }
      for (const row of rows) row.hidden = state.table[row.dataset.row][0] === "—";
      if (headline.textContent !== state.headline) headline.textContent = state.headline;
      if (detail.textContent !== state.detail) detail.textContent = state.detail;
    }
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    refresh();
    form.hidden = false;
  }
  if (typeof document !== "undefined")
    document.querySelectorAll("[data-clearance-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount };
})();
