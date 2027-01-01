/* The 64 uniform midpoint roots are expressed in units of 1/64.
 * Distances and the integrated count error are calculated at integer coordinates.
 * The article also embeds the default graphic and the comparison without script. */
"use strict";
(() => {
  const seq = (n) => Array.from({ length: n }, (_, i) => i);
  const coord = (x) => String(+x.toFixed(3));
  const label = (x, y, text, cls = "", align = "middle") =>
    `<text x="${coord(x)}" y="${coord(y)}" class="${cls}" text-anchor="${align}">${text}</text>`;
  const line = (x, y, u, v, cls = "guide") =>
    `<line x1="${coord(x)}" y1="${coord(y)}" x2="${coord(u)}" y2="${coord(v)}" class="${cls}"/>`;
  const dot = (x, y, r, cls) =>
    `<circle cx="${coord(x)}" cy="${coord(y)}" r="${r}" class="${cls}"/>`;
  const curve = (points, cls) =>
    `<polyline class="${cls}" points="${points.map((p) => p.map(coord).join(",")).join(" ")}"/>`;
  const columns = (xs) => xs.map((x) => [String(x)]);
  const graph = (key, title, desc, body) =>
    `<title id="${key}-title">${title}</title><desc id="${key}-desc">${desc}</desc>${body}`;

  const rect = (x, y, w, h, cls) =>
    `<rect x="${coord(x)}" y="${coord(y)}" width="${coord(w)}" height="${coord(h)}" class="${cls}"/>`;
  const signed = (n) => String(n).replace("-", "−");
  const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function fraction(a, b) {
    const d = gcd(Math.abs(a), b);
    return signed(a / d) + (d === b ? "" : "/" + b / d);
  }
  const roots = seq(64).map((i) => 2 * i - 63);
  // Each pair gives the root entering A and the one leaving A.
  const changes = [
    [-27, -5],
    [37, 59],
  ];
  const names = ["Neither", "II only", "IV only", "Both"];
  const X = (t) => 188 + 2.3125 * t,
    Y = (v) => 163 - 1.375 * v;
  // Exact integer products. The products of distances on every
  // subinterval are bounded separately by the portable verifier.
  const peak = (row) => {
    const endpoint = (sign) => row.reduce((p, x) => p * BigInt(64 + sign * x), 1n);
    const a = endpoint(1),
      b = endpoint(-1);
    return a > b ? a : b;
  };
  const format = (p, q, places) => {
    const unit = 10n ** BigInt(places);
    const rounded = (2n * unit * p + q) / (2n * q);
    return String(rounded / unit) + "." + String(rounded % unit).padStart(places, "0");
  };
  function plan(mode) {
    const swaps = changes.filter((_, j) => mode & (1 << j));
    const moved = swaps.flat();
    const taken = new Set(roots.filter((_, i) => i % 2 === 1));
    for (const [enter, leave] of swaps) {
      taken.delete(leave);
      taken.add(enter);
    }
    const area = (t) =>
      roots.reduce((s, r) => s + (taken.has(r) ? 1 : -1) * Math.max(0, t - r), 0);
    const full = peak(roots);
    const product = peak([...taken]) * peak(roots.filter((r) => !taken.has(r)));
    const cost = format(product, full, 6);
    const trace = [-64, ...roots, 64].map((t) => [X(t), Y(area(t))]);
    return { taken, moved, area, product, cost, trace };
  }
  const plans = seq(4).map(plan);

  function illustration(mode) {
    const { taken, moved, trace } = plans[mode];
    let svg = label(19, 47, "A", "ink") + label(19, 70, "B", "ink");
    for (const [i, cell] of ["I", "II", "III", "IV"].entries()) {
      const start = 40 + 74 * i;
      svg += rect(start + 1, 27, 72, 51, "slot");
      svg += label(
        start + 37,
        17,
        cell,
        (i === 1 && mode & 1) || (i === 3 && mode & 2) ? "hot" : "ink",
      );
      svg += line(start, 28, start, 78);
    }
    svg += line(336, 28, 336, 78);
    for (const root of roots) {
      const selected = taken.has(root),
        changed = moved.includes(root);
      const x = X(root),
        y = selected ? 42 : 65;
      if (changed) svg += line(x, 42, x, 65, "shaft");
      const cls = changed ? "moved" : selected ? "a" : "b";
      svg += selected
        ? dot(x, y, changed ? 2.45 : 1.8, cls)
        : rect(
            x - (changed ? 2.2 : 1.6),
            y - (changed ? 2.2 : 1.6),
            changed ? 4.4 : 3.2,
            changed ? 4.4 : 3.2,
            cls,
          );
    }
    svg += label(8, 103, "Running area", "ink", "start");
    svg += line(147, 98, 164, 98, "baseline") + label(170, 103, "Initial", "", "start");
    svg += line(240, 98, 257, 98, "gain") + label(263, 103, "Selected", "", "start");
    for (const [v, labelText] of [
      [32, "¼"],
      [0, "0"],
      [-32, "−¼"],
      [-64, "−½"],
    ])
      svg +=
        line(40, Y(v), 336, Y(v), v === 0 ? "level" : "guide") +
        label(32, Y(v) + 4, labelText, "", "end");
    for (const [v, t] of [
      [-64, "−1"],
      [-32, "−½"],
      [0, "0"],
      [32, "½"],
      [64, "1"],
    ]) {
      svg += line(X(v), 119, X(v), 251);
      svg += label(X(v), 271, t);
    }
    svg += curve(plans[0].trace, "baseline") + curve(trace, "gain");
    svg += label(8, 300, "Swaps", "ink", "start") + label(346, 300, "Cost", "ink", "end");
    for (const [i, entry] of plans.entries()) {
      const y = 321 + 26 * i;
      const selected = i === mode;
      const w = (149 * Number(entry.product)) / Number(plans[0].product);
      svg += label(8, y + 5, names[i], selected ? "hot" : "", "start");
      svg += rect(84, y - 5, 149, 10, "slot");
      svg += rect(84, y - 5, w, 10, selected ? "moved" : "a");
      if (selected) svg += line(84 + w, y - 8, 84 + w, y + 8, "shaft");
      svg += label(346, y + 5, entry.cost, selected ? "hot" : "", "end");
    }
    return svg;
  }
  const charts = seq(4).map(illustration);
  function view(key, tick, mode) {
    if (
      key !== "quantiles" ||
      !Number.isInteger(tick) ||
      tick < -64 ||
      tick > 64 ||
      !Number.isInteger(mode) ||
      mode < 0 ||
      mode > 3
    )
      throw new RangeError("Unknown quantile example");
    const { taken, moved, area, cost, product } = plans[mode];
    const number = fraction(tick, 64);
    const seen = roots.filter((v) => v <= tick);
    const a = seen.filter((v) => taken.has(v)).length;
    const b = seen.length - a;
    const value = fraction(area(tick), 128);
    const factor = format(plans[0].product, product, 2);
    const headline = `Cost ≈ ${cost}`;
    const detail = `Through x = ${number}, A has ${a} ${a === 1 ? "root" : "roots"} and B has ${b}. The running area is ${value}.`;
    const title = `64 midpoint roots · ${moved.length / 2} ${moved.length === 2 ? "exchange" : "exchanges"}`;
    const desc = `Each factor has 32 roots. ${detail} The cost is ${cost}, compared with ${plans[0].cost} before any swaps.`;
    const plot =
      charts[mode] +
      `<polygon class="pointer" points="${coord(X(tick) - 4)},86 ${coord(X(tick))},79 ${coord(X(tick) + 4)},86"/>` +
      line(X(tick), 117, X(tick), 254, "probe") +
      dot(X(tick), Y(area(tick)), 4.5, "pin");
    const exchanged = (offset) =>
      moved.length
        ? moved
            .filter((_, i) => i % 2 === offset)
            .map((v) => fraction(v, 64))
            .join(", ")
        : "None";
    return {
      height: 414,
      number,
      headline,
      detail,
      title,
      description: desc,
      svg: graph(key, title, desc, plot),
      table: columns([
        names[mode],
        exchanged(0),
        exchanged(1),
        number,
        a,
        b,
        fraction(a - b, 2),
        value,
        ...[-32, 0, 32, 64].map((t) => fraction(area(t), 128)),
        cost,
        plans[0].cost,
        factor,
      ]),
    };
  }

  // One-sided certificates, not measured values or equalities.
  const large = [
    [256, "157.888263", "8.624210"],
    [1024, "562.434887", "9.648485"],
    [4096, "2015.318844", "10.781769"],
    [16384, "7254.086562", "12.001241"],
  ];
  function limits() {
    const title = "What one extra exchange guarantees";
    const description =
      "For each degree the cost before the exchange is at least the right-hand bound. After the exchange it is at most the left-hand bound. The table gives the exact thresholds.";
    let svg =
      label(8, 18, "Degree", "ink", "start") +
      label(125, 18, "After · at most", "ink") +
      label(280, 18, "Before · at least", "hot");
    const x = (k) => 78 + 62 * Math.log10(k);
    for (let i = 0; i <= 4; i++) {
      const p = x(10 ** i);
      svg += line(p, 29, p, 151);
      svg += label(p, 171, thousands(10 ** i));
    }
    for (const [i, [n, before, after]] of large.entries()) {
      const y = 43 + 31 * i;
      const l = x(Number(after)),
        r = x(Number(before));
      svg += label(8, y + 5, thousands(n), "ink", "start");
      svg += line(x(1), y, x(10000), y);
      svg +=
        line(l, y, l - 22, y, "cap") +
        line(l - 22, y, l - 17, y - 4, "cap") +
        line(l - 22, y, l - 17, y + 4, "cap");
      svg += dot(l, y, 4, "a");
      svg +=
        line(r, y, r + 19, y, "floor") +
        line(r + 19, y, r + 14, y - 4, "floor") +
        line(r + 19, y, r + 14, y + 4, "floor");
      svg += rect(r - 4, y - 4, 8, 8, "moved");
    }
    svg += label(201, 196, "Cost · logarithmic scale", "ink");
    return {
      height: 206,
      title,
      description,
      svg: graph("limits", title, description, svg),
      table: large.map(([n, before, after]) => [thousands(n), after, before]),
    };
  }
  function mount(panel) {
    const form = panel.querySelector("form");
    const svg = panel.querySelector("svg");
    const headline = panel.querySelector("[data-readout]");
    const detail = panel.querySelector("[data-note]");
    const number = panel.querySelector("[data-number]");
    const cells = panel.querySelectorAll("[data-cell]");
    const first = form.elements.namedItem("first");
    const second = form.elements.namedItem("second");
    function refresh() {
      const state = view(panel.dataset.experiment, Number(first.value), Number(second.value));
      svg.innerHTML = state.svg;
      svg.setAttribute("aria-label", state.title);
      number.textContent = state.number;
      first.setAttribute("aria-valuetext", state.number);
      for (const cell of cells) {
        const [i, j] = cell.dataset.cell.split("-");
        cell.textContent = state.table[i][j];
      }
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
    document.querySelectorAll("[data-quantiles-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount, limits };
})();
