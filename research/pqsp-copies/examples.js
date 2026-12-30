/* Three parallel QSP examples. The HTML includes each default view. */
"use strict";
(() => {
  const n = (x) => String(+x.toFixed(2));
  const label = (x, y, t, cls = "", align = "middle") =>
    `<text class="${cls}" x="${n(x)}" y="${n(y)}" text-anchor="${align}">${t}</text>`;
  const line = (x, y, u, v, cls = "grid") =>
    `<line x1="${n(x)}" y1="${n(y)}" x2="${n(u)}" y2="${n(v)}" class="${cls}"/>`;
  const dot = (x, y, r, cls) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" class="${cls}"/>`;
  const box = (x, y, w, h, cls) =>
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" class="${cls}"/>`;
  const points = (list) => list.map(([x, y]) => n(x) + "," + n(y)).join(" ");
  const path = (list, cls = "trace") => `<polyline class="${cls}" points="${points(list)}"/>`;
  const tip = (x, y, size, cls) =>
    `<polygon points="${points([
      [x, y - size],
      [x - size, y + size * 0.75],
      [x + size, y + size * 0.75],
    ])}" class="${cls}"/>`;
  const seq = (length) => Array.from({ length }, (_, i) => i);
  const fixed = (x, digits = 3) => x.toFixed(digits).replace(/^-/, "−");
  const commas = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const format = (x, digits) => {
    const [integer, decimal] = fixed(x, digits).split(".");
    return commas(integer) + "." + decimal;
  };
  const short = (x) => String(+x.toFixed(2));

  // The predictions are plotted at their reported approximations.
  // Classify a budget only by the two *finite* bounds.
  function copies(n) {
    const first = 1692801,
      last = 1693300;
    const x = (v) => 27 + (302 * (v - 1690000)) / 50000;
    const zoom = (v) => 44 + (277 * (v - 1692400)) / 1000;
    let svg = label(8, 16, "Predictions · millions of copies", "ink", "start");
    svg += line(x(1690000), 68, x(1740000), 68, "axis");
    for (let i = 0; i <= 5; i++) {
      const X = x(1690000 + 10000 * i);
      svg += line(X, 63, X, 73, "axis") + label(X, 91, (1.69 + i * 0.01).toFixed(2));
    }
    svg +=
      line(x(1692470), 68, x(1692470), 47, "probe") +
      box(x(1692470) - 3.8, 64.2, 7.6, 7.6, "warm");
    svg += line(x(1737737), 68, x(1737737), 47, "probe") + dot(x(1737737), 68, 4.2, "warm");
    svg += label(x(1692470), 41, "Two terms", "chosen", "start");
    svg += label(x(1737737), 41, "First term", "chosen", "end");
    svg += label(8, 121, "Detail · individual copies", "ink", "start");
    svg += line(zoom(1692400), 175, zoom(1693400), 175, "axis");
    svg += box(zoom(first), 150, zoom(last) - zoom(first), 25, "cold");
    svg += label((zoom(first) + zoom(last)) / 2, 167, "500 candidates", "inverse");
    for (const v of [1692400, first, last]) {
      const X = zoom(v);
      svg += line(X, 175, X, 198, "axis") + label(X, 216, commas(v), "ink");
    }
    svg += box(zoom(1692470) - 4, 171, 8, 8, "warm");
    svg += tip(zoom(n), 186, 6, "ink");
    svg += label(178, 248, "Selected budget · " + commas(n), "ink");
    const verdict = n < first ? "Ruled out" : n < last ? "Unresolved" : "Sufficient";
    const note =
      n < first
        ? `${commas(n)} copies cannot meet the guarantee on every state. The minimum is at least ${commas(first)}.`
        : n < last
          ? `The proof leaves open whether ${commas(n)} copies suffice. The first certified upper bound is ${commas(last)}.`
          : `The certified estimator uses ${commas(last)} copies. Any extras can be set aside.`;
    return {
      number: commas(n),
      svg,
      headline: verdict,
      detail: note,
      title: `The two-term prediction lies below the 500 possible minimum counts, ${commas(first)} through ${commas(last)} inclusive. At ${commas(n)} copies the verdict is ${verdict.toLowerCase()}.`,
      table: [
        [commas(n)],
        [verdict],
        ["1,692,801"],
        ["1,693,300"],
        ["≈ 1,737,737"],
        ["≈ 1,692,470"],
      ],
    };
  }

  function rational(a, b) {
    let u = a,
      v = b;
    while (v) [u, v] = [v, u % v];
    return b === u ? String(a / u) : `${a / u}/${b / u}`;
  }

  // In units of pi/1000, each uncertain angle has radius one.
  // Take the worst count over the whole continuum of starting points.
  function scales(w, uncertain) {
    const roots = seq(30).map((i) => ({
      center: 100 * Math.floor(i / 3) + [20, 55, 80][i % 3],
      height: [30, 75, 165][i % 3],
    }));
    const fits = (r, x) =>
      r.height <= w && x <= r.center - uncertain && r.center + uncertain <= x + w;
    const events = [0, 1000 - w];
    for (const t of roots)
      if (t.height <= w) {
        for (const v of [t.center + uncertain - w, t.center - uncertain])
          if (0 < v && v < 1000 - w) events.push(v);
      }
    const points = [...new Set(events)].sort((a, b) => a - b);
    let count = 31,
      start = 0;
    for (let i = 1; i < points.length; i++) {
      const v = (points[i] + points[i - 1]) / 2;
      const m = roots.reduce((a, t) => a + Number(fits(t, v)), 0);
      if (m < count || (m === count && Math.abs(v - 352) < Math.abs(start - 352))) {
        count = m;
        start = v;
      }
    }
    const D = rational(30 * w, 1000 * Math.min(3, count));
    const widths = [75, uncertain ? 102 : 100, 165];
    const best = rational(15 * widths[1], 1000);
    const X = (x) => 46 + (293 * x) / 1000,
      Y = (y) => 119 - (87 * y) / 200;
    let svg =
      label(8, 16, "Height / π", "ink", "start") + label(347, 16, "Angle / π", "ink", "end");
    for (const h of [0, 100, 200]) {
      svg += line(X(0), Y(h), X(1000), Y(h), h ? "grid" : "axis");
      svg += label(38, Y(h) + 4.5, h ? (h / 1000).toFixed(1) : "0", "", "end");
    }
    svg += box(X(start), Y(w), X(start + w) - X(start), Y(0) - Y(w), "window");
    svg += line(X(0), Y(w), X(1000), Y(w), "alternative");
    for (const r of roots) {
      const x = X(r.center),
        y = Y(r.height);
      if (r.height > w)
        svg +=
          line(x - 2.6, y - 2.6, x + 2.6, y + 2.6, "cross") +
          line(x - 2.6, y + 2.6, x + 2.6, y - 2.6, "cross");
      else svg += dot(x, y, fits(r, start) ? 4.5 : 3.3, fits(r, start) ? "cold" : "spare");
    }
    for (const t of [0, 250, 500, 750, 1000]) svg += label(X(t), 139, String(t / 1000));
    svg += label(8, 164, "Smallest scale D/π for each count", "ink", "start");
    widths.forEach((v, i) => {
      const y = 184 + i * 30,
        m = i + 1;
      svg += label(8, y + 5, `m = ${m}`, i === 1 ? "ink" : "", "start");
      svg += box(
        65,
        y - 6.5,
        (199 * ((30 * v) / (m * 1000))) / 2.25,
        13,
        i === 1 ? "cold" : "spare",
      );
      svg += label(345, y + 4.5, rational(30 * v, m * 1000), i === 1 ? "ink" : "", "end");
    });
    const status =
      w === widths[1]
        ? "This width minimizes D."
        : `The best width is ${rational(widths[1], 1000)} times π.`;
    const noun = count === 1 ? "root" : "roots";
    const word = uncertain ? "with independent angle uncertainty" : "for the given angles";
    return {
      svg,
      number: String(w),
      title: `A window with ${count} guaranteed ${noun} ${word}. The selected scale D divided by pi is ${D}. The best scale divided by pi is ${best}.`,
      headline: `${count} guaranteed ${noun} · D/π = ${D}`,
      detail: `The shaded interval attains the minimum ${word}. ${status}`,
      table: [
        [rational(w, 1000)],
        [`${rational(2 * start, 2000)} to ${rational(2 * (start + w), 2000)}`],
        [String(count)],
        [D],
        [rational(widths[1], 1000)],
        [best],
      ],
    };
  }

  const exponent = (j) =>
    String(j)
      .split("")
      .map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c])
      .join("");
  function describe(x) {
    if (x < 100000) return format(x, 5);
    const [mantissa, e] = x.toExponential(6).split("e");
    return `${mantissa} × 10${exponent(Number(e))}`;
  }
  function linear(index, choice) {
    const k = [3, 4, 5, 8, 16, 32][index];
    // Store the distance from 1/2 separately. For the moving tolerance
    // the difference would be lost if first subtracted in binary64.
    const tiny = k ** (-2 * k) / (1 + k ** (-4 * k));
    const gap = [0.5, 0.3, 0.01, tiny, 0][choice];
    const levels = ["0", "1/5", "0.49", "δₖ", "1/2"];
    function K(j) {
      if (j === 4) return Math.SQRT1_2;
      const u = j === 3 ? 1 / k : Math.exp(-Math.acosh(1 / [1, 0.6, 0.02][j]) / (2 * k));
      let total = 1;
      for (let i = 1; i <= k; i++) {
        const cosine = Math.abs(Math.cos(((2 * i - 1) * Math.PI) / (2 * k)));
        total *= 1 + u * u + 2 * u * cosine;
      }
      return total / Math.sqrt(2 * (1 + u ** (4 * k)));
    }
    const costs = seq(5).map(K);
    const X = (t) => 43 + 292 * t;
    const Y = (v) => 132 - 91 * v;
    let svg = line(10, 14, 33, 14, "alternative") + label(42, 18, "Target", "ink", "start");
    svg += line(155, 14, 178, 14, "trace") + label(186, 18, "Best response", "ink", "start");
    for (const v of [0, 0.5, 1])
      svg += line(X(0), Y(v), X(1), Y(v), "grid") + label(34, Y(v) + 4.5, String(v), "", "end");
    const samples = seq(16 * k + 1).map((i) => i / (16 * k));
    svg += path(samples.map((t) => [X(t), Y(0.5 + gap * Math.cos(2 * Math.PI * k * t))]));
    svg += path(
      samples.map((t) => [X(t), Y(Math.cos(Math.PI * k * t) ** 2)]),
      "alternative",
    );
    for (const j of [0, 0.5, 1]) svg += label(X(j), 151, j === 0 ? "−1" : j === 1 ? "1" : "0");
    svg += label(9, 177, "Cost K · log scale", "ink", "start");
    const upper = [2, 2, 3, 4, 8, 16][index];
    const loc = (v) => 23 + (301 * (Math.log10(v) + 0.4)) / (upper + 0.4);
    svg += line(18, 206, 336, 206, "axis");
    const ticks = upper <= 4 ? seq(upper + 1) : seq(5).map((i) => (i * upper) / 4);
    for (const p of ticks) {
      const x = loc(10 ** p);
      svg +=
        line(x, 199, x, 213, "axis") +
        label(x, 234, p === 0 ? "1" : p === 1 ? "10" : `10${exponent(p)}`);
    }
    // Offset the exact and one-fifth cases because their log values
    // can be closer than the size of a printed marker.
    const vertical = [-10, 10, 0, -10, 10];
    costs.forEach((v, i) => {
      const x = loc(v),
        y = 206 + vertical[i];
      svg += line(x, 206, x, y, "axis");
      if (i !== choice) svg += dot(x, y, 3.8, "spare");
    });
    svg += box(loc(costs[choice]) - 4.5, 201.5 + vertical[choice], 9, 9, "cold");
    const labelGap =
      choice === 3
        ? tiny.toExponential(4).replace(/e-(\d+)/, (_, m) => ` × 10⁻${exponent(m)}`)
        : String(gap);
    const cap = choice === 3 ? "the moving tolerance" : `tolerance ${levels[choice]}`;
    const note =
      choice === 4
        ? "The constant response 1/2 attains the minimum."
        : choice === 3
          ? "The response looks flat at this scale. Its degree is still the full " + 2 * k + "."
          : choice === 0
            ? "The two curves coincide because the error must be zero."
            : "The best response raises every trough and lowers every peak by the allowed error.";
    return {
      svg,
      table: [
        [String(k)],
        [levels[choice]],
        [labelGap],
        [choice === 4 ? "0" : String(2 * k)],
        [describe(costs[choice])],
      ],
      title: `Width ${k}, ${cap}. The worst amplitude cost is about ${describe(costs[choice])}. ${note}`,
      headline: `Worst cost K ≈ ${describe(costs[choice])}`,
      detail: `With ${k} slots at ${cap}, ${note[0].toLowerCase() + note.slice(1)}`,
    };
  }
  const views = { copies, scales, linear };
  const view = (key, first, second = 0) => views[key](first, second);

  function mount(panel) {
    const form = panel.querySelector("form");
    const svg = panel.querySelector("svg");
    const headline = panel.querySelector("[data-readout]");
    const detail = panel.querySelector("[data-note]");
    const number = panel.querySelector("[data-number]");
    const cells = panel.querySelectorAll("[data-cell]");
    const value = (key) => Number(form.elements.namedItem(key)?.value || 0);
    function refresh() {
      const state = view(panel.dataset.experiment, value("first"), value("second"));
      svg.innerHTML = state.svg;
      svg.setAttribute("aria-label", state.title);
      if (number) number.textContent = state.number;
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
    document.querySelectorAll("[data-certificate-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount };
})();
