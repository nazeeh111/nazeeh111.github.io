/* Scalar mixtures. Each initial view is also printed in the corresponding HTML. */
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
  const pct = (v) => (v / 100000).toFixed(5) + "%";
  const ratio = (v) => (v / 10000000).toFixed(7);

  // Each row gives the degree, then four upper endpoints in units of 10^-7.
  // Each verified lower endpoint is one such unit below its upper endpoint.
  // Source: positive/software/finite/ratios.csv, in increasing tolerance.
  const bounds = [
    [4, 9946868, 9719491, 8029657, 5147744],
    [5, 9997040, 9984221, 9881023, 9676542],
    [6, 9924278, 9601838, 7303791, 4865498],
    [7, 9982075, 9904159, 9259101, 7877084],
    [8, 9911879, 9538668, 6999619, 6005967],
    [9, 9970597, 9843087, 8806398, 6710585],
    [10, 9904435, 9501690, 6879081, 6691940],
    [11, 9961520, 9795047, 8467187, 5945334],
    [12, 9899700, 9478862, 6847533, 7081032],
    [13, 9954187, 9756449, 8208187, 5443731],
    [14, 9896573, 9464338, 6862044, 7280557],
    [15, 9948160, 9724897, 8007549, 5098596],
    [16, 9894462, 9454988, 6900881, 7359843],
    [17, 9943134, 9698730, 7850356, 5130172],
    [18, 9893022, 9449010, 6951120, 7363425],
    [19, 9938889, 9676757, 7726139, 5585668],
    [20, 9892041, 9445305, 6997990, 7320096],
    [21, 9935267, 9658111, 7627378, 5968951],
    [22, 9891383, 9443173, 7116676, 7248628],
    [23, 9932146, 9642140, 7548559, 6289413],
    [24, 9890957, 9442153, 7346724, 7161344],
    [25, 9929436, 9628352, 7485567, 6555708],
    [26, 9890702, 9441930, 7543524, 7066346],
    [27, 9927066, 9616364, 7435277, 6775534],
    [28, 9890573, 9442285, 7712500, 6968939],
    [29, 9924979, 9605876, 7395286, 6955613],
    [30, 9890539, 9443063, 7858028, 6872531],
    [31, 9923132, 9596651, 7363718, 7101746],
    [32, 9890577, 9444151, 7983668, 6779204],
    [48, 9892068, 9457360, 8538782, 6538341],
    [63, 9909339, 9530933, 7337810, 7353100],
    [64, 9894065, 9471370, 8701753, 7409956],
  ];
  const errors = ["0.01", "0.05", "0.25", "0.40"];
  function positive(degree, choice) {
    const [k, ...row] = bounds[degree];
    const upper = row[choice];
    const savings = row.map((u) => 10000000 - u);
    const name = pct(10000000 - upper);
    let svg =
      label(8, 19, "Error δ", "ink", "start") +
      label(68, 19, "Guaranteed saving", "ink", "start") +
      label(347, 19, "k = " + k, "ink", "end");
    for (const p of [0, 20, 40, 60]) {
      const x = 68 + 3 * p;
      svg += line(x, 36, x, 220, p ? "guide" : "level") + label(x, 242, p + "%");
    }
    for (const [j, saved] of savings.entries()) {
      const y = 56 + 48 * j;
      const selected = j === choice;
      if (selected) svg += rect(5, y - 3.5, 7, 7, "focus");
      svg +=
        label(51, y + 5, errors[j], selected ? "hot" : "", "end") +
        rect(68, y - 9, (3 * saved) / 100000, 18, selected ? "focus" : "bar") +
        label(347, y + 5, pct(saved), selected ? "hot" : "ink", "end");
    }
    return {
      svg,
      table: row.map((u) => [ratio(u - 1), ratio(u)]),
      title:
        "Degree " +
        k +
        ". Lower bounds on the percentage saved. " +
        errors.map((d, i) => "At error " + d + ", " + pct(savings[i]) + ".").join(" "),
      headline: "More than " + name + " saved",
      detail: `At degree ${k} and error ${errors[choice]}, the pair costs between ${ratio(upper - 1)} and ${ratio(upper)} times the elementary cost. An even cheaper mixture may exist.`,
    };
  }

  // Coefficients of T_k(x)^2 in y = x², using T_k(2y−1) = 2T_k(x)^2−1.
  // Keep the response coefficients in exact hundredths for all inputs.
  function signedcost(d, width) {
    const k = width + 2;
    let a = [1],
      b = [-1, 2];
    for (let i = 1; i < k; i++) {
      const next = seq(i + 2).map((j) => 4 * (b[j - 1] || 0) - 2 * (b[j] || 0) - (a[j] || 0));
      [a, b] = [b, next];
    }
    const terms = b.map((v, j) => (50 - d) * v + (j === 0 ? 50 : 0));
    const add = terms.reduce((s, v) => s + Math.max(0, v), 0);
    const take = terms.reduce((s, v) => s + Math.max(0, -v), 0);
    const amount = (v) => {
      const c = Math.abs(v);
      return (
        (v < 0 ? "−" : "") +
        group(Math.floor(c / 100)) +
        (c % 100 ? "." + String(c % 100).padStart(2, "0") : "")
      );
    };
    const scale = Math.max(...terms.map(Math.abs)) / 100;
    const step = 10 ** Math.floor(Math.log10(scale));
    const limit = Math.ceil(scale / step) * step;
    const unit = limit >= 1000 ? 1000 : 1;
    const tick = (v) => (v < 0 ? "−" : "") + coord(Math.abs(v) / unit);
    const names = ["1", "x²", "x⁴", "x⁶", "x⁸", "x¹⁰", "x¹²", "x¹⁴", "x¹⁶"];
    const dx = 292 / (k + 1);
    const w = Math.min(46, dx * 0.58);
    const err = (d / 100).toFixed(2);
    let svg =
      label(8, 17, unit === 1 ? "Signed weights" : "Weights in thousands", "ink", "start") +
      label(348, 17, `k = ${k}   ·   δ = ${err}`, "ink", "end");
    for (let i = -2; i <= 2; i++) {
      const y = 120 - 40 * i;
      svg +=
        line(54, y, 346, y, i ? "guide" : "level") +
        label(47, y + 4, tick((i * limit) / 2), "", "end");
    }
    for (const [j, v] of terms.entries()) {
      const x = 54 + dx * (j + 0.5);
      const h = (80 * v) / (100 * limit);
      if (v) svg += rect(x - w / 2, 120 - Math.max(0, h), w, Math.abs(h), v < 0 ? "loss" : "bar");
      svg += label(x, 221, names[j], "ink");
    }
    svg += label(
      178,
      249,
      `At x = 1,   ${amount(add)} − ${amount(take)} = ${amount(add - take)}`,
      "ink",
    );
    const title = `For k = ${k} and error ${err}, ${terms.map((v, j) => names[j] + " has weight " + amount(v)).join(". ")}.`;
    return {
      title,
      svg,
      number: err,
      headline: "Minimum signed cost " + amount(add + take),
      detail: `At x = 1, the response is ${amount(add - take)}. The cost adds both magnitudes, ${amount(add)} + ${amount(take)} = ${amount(add + take)}.`,
      table: names.map((_, j) =>
        j > k ? ["—", "—"] : [amount(terms[j]), amount(Math.abs(terms[j]))],
      ),
    };
  }

  // The exact three-slot optimum for the single target T₂².
  // The last branch has one parameter r in [1/3, 1/2].
  function three(d) {
    if (d <= 1 / 12) return 9 - 35 * d;
    if (d <= 4 / 27) {
      const t = Math.sqrt((27 * d) / 4);
      return 5 - d - 2 * t + 2 / t;
    }
    if (d === 0.5) return 0.5;
    let lo = 1 / 3,
      hi = 0.5;
    for (let i = 0; i < 52; i++) {
      const r = (lo + hi) / 2;
      if (2 * (r * (1 - r)) ** 2 < d * (1 - 3 * r * r)) lo = r;
      else hi = r;
    }
    const r = (lo + hi) / 2;
    return 1 - d + (8 * (1 - 2 * r)) / (1 - 3 * r * r);
  }
  function fraction(a, b) {
    let u = a,
      v = b;
    while (v) [u, v] = [v, u % v];
    return u === b ? String(a / b) : a / u + "/" + b / u;
  }
  const xPos = (d) => 34 + 604 * d;
  const yPos = (cost) => 205 - 18 * cost;
  const two = (d) => 9 - 17 * d;
  const series = (f, n) => seq(n + 1).map((i) => [xPos(i / (2 * n)), yPos(f(i / (2 * n)))]);
  function frame() {
    let svg =
      label(8, 18, "Cost", "ink", "start") +
      line(86, 13, 110, 13, "drop") +
      label(117, 18, "2 slots", "ink", "start") +
      line(219, 13, 243, 13, "gain") +
      label(250, 18, "3 slots", "ink", "start");
    for (const cost of [0, 3, 6, 9]) {
      const y = yPos(cost);
      svg += line(34, y, 336, y, cost ? "guide" : "level") + label(22, y + 4, cost, "", "end");
    }
    for (const i of seq(6)) {
      const x = xPos(i / 10);
      svg += line(x, 205, x, 210, "level") + label(x, 227, i / 10);
    }
    return (
      svg +
      label(185, 252, "Uniform error δ", "ink") +
      curve(series(two, 1), "drop") +
      curve(series(three, 270), "gain")
    );
  }
  let background;
  function spares(tick) {
    const d = tick / 540;
    const name = fraction(tick, 540);
    const baseline = two(d),
      cost = three(d),
      saved = baseline - cost;
    const x = xPos(d);
    background ??= frame();
    const svg =
      background +
      line(x, 36, x, 205, "probe") +
      rect(x - 4.5, yPos(baseline) - 4.5, 9, 9, "ring") +
      dot(x, yPos(cost), 4.3, "pin");
    const shown = (v) => v.toFixed(6);
    const statement = `At error ${name}, two slots cost ${shown(baseline)} and three cost ${shown(cost)}, rounded to six places.`;
    const note =
      tick === 0
        ? "Both use the exact target."
        : tick === 270
          ? "The constant 1/2 works for both."
          : "The spare slot reduces the weight for this target.";
    return {
      svg,
      number: name,
      title: "Minimum signed cost for the square of the second Chebyshev polynomial. " + statement,
      headline:
        tick === 0 || tick === 270
          ? "The costs coincide"
          : tick <= 45
            ? "Weight saved = " + fraction(tick, 30)
            : tick === 80
              ? "Weight saved = 44/27"
              : "Weight saved ≈ " + shown(saved),
      detail: statement + " " + note,
      table: [[name], [shown(d)], [shown(baseline)], [shown(cost)], [shown(saved)]],
    };
  }
  const views = { positive, signedcost, spares };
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
    document.querySelectorAll("[data-mixture-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount };
})();
