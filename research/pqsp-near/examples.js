/* Six parallel QSP examples. The HTML includes each default view. */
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
  const slots = (row, y, start, pitch, glyph) => {
    let svg = "",
      i = 0;
    row.forEach((count, j) => {
      for (let m = 0; m < count; m++) svg += glyph[j](start + pitch * i++, y);
    });
    return svg;
  };

  // The singleton belongs in the longer factor. The count labels below
  // are certified by the integer checker, without rounding the cost first.
  function near(q) {
    const counts = [
      1082101, 775060, 569605, 427942, 327708, 255178, 201649, 161450, 130787, 107071, 88495,
      73778,
    ];
    const p = (j) => (1 - 1 / j) ** (j - 1) / j;
    const K = fixed(p(q) / p(23), 5);
    const trials = counts[q - 12];
    const table = [
      [1, q - 1, q],
      [0, 23 - q, 23 - q],
    ];
    const glyph = [
      (x, y) => box(x - 5, y - 5, 10, 10, "warm"),
      (x, y) => dot(x, y, 4.4, "cold"),
    ];
    let svg = glyph[0](14, 13) + label(25, 18, "+1", "ink", "start");
    svg += glyph[1](83, 13) + label(94, 18, "−1", "ink", "start");
    svg += label(346, 18, `Degrees ${q} and ${23 - q}`, "ink", "end");
    table.forEach(([a, b, d], i) => {
      const y = 39 + 21 * i;
      svg += label(8, y + 4.5, String(i + 1), "ink", "start");
      svg += slots([a, b], y, 36, 13.6, glyph);
      if (!d) svg += label(36, y + 4.5, "Constant factor", "", "start");
    });
    svg += line(8, 77, 348, 77, "axis") + label(8, 97, "Sufficient trials", "ink", "start");
    const X = (j) => 63 + 24.5 * j;
    const Y = (m) => 177 - (66 * m) / 1200000;
    [0, 600000, 1200000].forEach((v, i) => {
      svg += line(48, Y(v), 345, Y(v), i ? "grid" : "axis");
      svg += label(42, Y(v) + 4.5, ["0", "600k", "1.2M"][i], "", "end");
    });
    counts.forEach((m, i) => {
      svg += box(X(i) - 7, Y(m), 14, 177 - Y(m), i === q - 12 ? "cold" : "spare");
      if (i === q - 12) svg += tip(X(i), Y(m) - 8, 4, "cold");
      if (!(i % 2) || i === 11) svg += label(X(i), 195, 12 + i);
    });
    svg += label(195, 212, "Degree cap", "ink");
    return {
      title: `The factors have degrees ${q} and ${23 - q}. At cap ${q}, the range bound gives ${commas(trials)} trials.`,
      headline: `${commas(trials)} trials suffice`,
      detail: `At cap ${q}, the optimal amplitude cost K is ${q === 23 ? "exactly 1" : "about " + K}. Two copies per trial give ${commas(2 * trials)} input copies.`,
      number: String(q),
      svg,
      table: table.map((row) => row.map(String)),
    };
  }

  function radius(D) {
    const b = Math.min(8, 2 + Math.floor(D));
    const forced = 8 - b;
    const covered = seq(3).map((i) => Math.floor((forced + i) / 3));
    const rows = [[b, forced, 0], ...covered.map((z) => [z, 7 - z, 1])];
    const glyph = [
      (x, y) => dot(x, y, 5.7, "spare"),
      (x, y) => box(x - 5.5, y - 5.5, 11, 11, "cold"),
      (x, y) => tip(x, y, 7, "warm"),
    ];
    let svg = "";
    ["0", "a", "−1"].forEach((name, i) => {
      const x = 65 + i * 95;
      svg += glyph[i](x, 14) + label(x + 14, 19, name, "ink", "start");
    });
    rows.forEach((row, i) => {
      const y = 41 + 23 * i;
      svg += label(9, y + 4.5, `Slot ${i + 1}`, i ? "" : "ink", "start");
      svg += slots(row, y, 88, 34, glyph);
    });
    svg += line(8, 128, 348, 128, "axis") + label(8, 148, "Cost K", "ink", "start");
    const X = (v) => 48 + (v / 12) * 282;
    for (const v of [0, 3, 6, 9, 12]) {
      svg += line(X(v), 158, X(v), 187, v ? "grid" : "axis") + label(X(v), 207, v);
    }
    const value = 16 ** (forced / 7);
    svg += box(X(0), 164, X(value) - X(0), 16, "cold");
    svg += tip(X(1), 156, 4.5, "warm");
    const exact = forced ? `16 to the power ${forced}/7` : "1";
    return {
      title: `With allowed deviation ${short(D)}, slot one has ${b} zeros and ${forced} copies of a. It has no endpoint root. The minimum cost is ${exact}.`,
      headline: forced ? `Minimum K ≈ ${fixed(value, 4)}` : "Minimum K = 1",
      detail: forced
        ? `Slot 1 can take at most ${b} zeros. Its ${forced === 1 ? "one remaining copy" : forced + " remaining copies"} of a ${forced === 1 ? "gives" : "give"} the exact cost ${exact}.`
        : "All eight zeros fit into slot 1. The other three factors each take seven copies of a and one endpoint root.",
      number: short(D),
      svg,
      table: rows.map((row) => row.map(String)),
    };
  }

  // A and B stand for the left and right endpoint roots. A blank word
  // describes a row filled with zeros. Repeated words are repeated rows.
  function prices(index) {
    const plans = [
      ["A", "A", "B", "B"],
      ["AA", "B", "B", ""],
      ["BB", "A", "A", ""],
      ["AA", "BB", "", ""],
      ["AB", "A", "B", ""],
      ["AAB", "B", "", ""],
      ["ABB", "A", "", ""],
      ["AABB", "", "", ""],
      ["AB", "AB", "", ""],
    ];
    const value = [
      28393.6782, 28393.6782, 28393.6782, 28393.6782, 348.44004, 360.68927, 360.68927, 19.7401,
      4.27597,
    ];
    const rows = plans[index].map((word) => {
      const minus = word.split("A").length - 1;
      return [16 - word.length, minus, word.length - minus];
    });
    const glyph = [
      (x, y) => dot(x, y, 4.2, "spare"),
      (x, y) => box(x - 4.7, y - 4.7, 9.4, 9.4, "cold"),
      (x, y) => tip(x, y, 6, "warm"),
    ];
    let svg = "";
    ["0", "A = −1", "B = +1"].forEach((name, i) => {
      const x = [24, 120, 242][i];
      svg += glyph[i](x, 14) + label(x + 12, 19, name, "ink", "start");
    });
    rows.forEach((row, i) => {
      const y = 42 + 23 * i;
      svg += label(8, y + 4.5, `Slot ${i + 1}`, "", "start") + slots(row, y, 72, 17.7, glyph);
    });
    svg +=
      line(8, 128, 348, 128, "axis") + label(8, 148, "Cost K on a log scale", "ink", "start");
    const X = (v) => 18 + 62 * Math.log10(v);
    svg += line(X(1), 177, X(1e5), 177, "axis");
    [1, 10, 100, 1000, 10000, 100000].forEach((v, i) => {
      svg +=
        line(X(v), 170, X(v), 184, "axis") +
        label(X(v), 205, ["1", "10", "100", "1k", "10k", "100k"][i]);
    });
    const Y = (j) => (j === 4 ? 162 : j === 5 || j === 6 ? 182 : 173);
    for (const j of [0, 4, 5, 7, 8]) {
      svg += line(X(value[j]), 177, X(value[j]), Y(j), "axis");
      svg += dot(X(value[j]), Y(j), 3.8, "cold");
    }
    svg += box(X(value[index]) - 6, Y(index) - 6, 12, 12, "outline");
    const cost = format(value[index], 5);
    const pairs = rows.reduce((n, [, a, b]) => n + Math.min(a, b), 0);
    const comment =
      pairs < 2
        ? `This split puts ${pairs === 1 ? "one pair" : "no pair"} of opposite endpoint roots together.`
        : index === 7
          ? "Both pairs share one slot. Moving the second pair into its own slot reduces the cost."
          : "The two opposite pairs occupy different slots. This is the unique winner up to slot order.";
    return {
      title: `Plan ${index + 1} of nine. ${comment} The cost is about ${cost}.`,
      headline: `K ≈ ${cost}${index === 8 ? " · minimum" : ""}`,
      detail: comment + (index === 8 ? "" : " Plan 9 reaches K ≈ 4.27597."),
      svg,
      table: rows.map((row) => row.map(String)),
    };
  }

  // All trial counts and their products by four are safe integers here.
  function readout(selected, copies) {
    const experiments = [
      ["Erased", "Separate", 9147605078190, 52383689825805],
      ["Erased", "Free", 197731, 1188015],
      ["Full", "Separate", 315394, 1980937],
      ["Full", "Free", 96089, 1188015],
      ["Sign", "Either", 315394, 1980937],
    ];
    const multiplier = copies ? 4 : 1;
    const units = copies ? "input copies" : "trials";
    const X = (v) => 148 + 18.5 * (Math.log10(v) - 4);
    let svg = dot(11, 12, 4.4, "cold") + label(22, 17, "Necessary", "ink", "start");
    svg += box(116, 7, 10, 10, "outline") + label(134, 17, "Sufficient", "ink", "start");
    svg += label(346, 17, copies ? "Copies" : "Trials", "ink", "end");
    svg += label(33, 42, "Data", "ink") + label(101, 42, "Roots", "ink");
    for (let i = 0; i <= 5; i++) {
      const x = X(10 ** (4 + 2 * i));
      svg +=
        line(x, 36, x, 181, "grid") +
        label(x, 201, ["10⁴", "10⁶", "10⁸", "10¹⁰", "10¹²", "10¹⁴"][i]);
    }
    const table = experiments.map(([obs, allocation, a, b], i) => {
      const y = 60 + 28 * i,
        active = selected === i;
      const low = a * multiplier,
        high = b * multiplier;
      const x = X(low),
        u = X(high);
      if (active) svg += box(2, y - 12, 352, 24, "selected-band");
      svg +=
        label(33, y + 4.5, obs, active ? "ink" : "") +
        label(101, y + 4.5, allocation, active ? "ink" : "");
      svg += line(x, y, u, y, active ? "original" : "axis");
      svg += dot(x, y, active ? 4.8 : 3.8, "cold") + box(u - 4.3, y - 4.3, 8.6, 8.6, "outline");
      return [`${commas(low)} to ${commas(high)}`];
    });
    const [obs, allocation, a, b] = experiments[selected];
    const description = [
      "The sign disappears on failures and each slot must take one endpoint root.",
      "Placing the two opposite pairs in different slots gives the upper bound even when failures hide the sign.",
      "The sign alone gives this upper bound even with separate roots.",
      "The upper bound uses paired roots and can ignore signs on failures.",
      "The upper bound uses every sign and needs no local polynomial tests.",
    ][selected];
    return {
      svg,
      table,
      title: `${obs === "Sign" ? "Sign alone" : obs}, ${allocation.toLowerCase()} placement. The ${units} range from a lower bound of ${commas(a * multiplier)} to a fixed budget of ${commas(b * multiplier)}.`,
      headline: `${commas(b * multiplier)} ${units} suffice`,
      detail: `At least ${commas(a * multiplier)} ${units} are necessary in worst-case expectation. ${description}`,
    };
  }

  // First example with two eigenvalues x and 1-x. The algebraic second
  // spectrum is represented numerically for plotting only.
  function bits(paired) {
    const x1 = 0.845762495;
    const prob = (x) => {
      const u = x * (1 - x);
      return paired
        ? (1 - 5 * u + 5 * u * u) * (u + 5 * u * u)
        : (u * u * (4 - 16 * u + 9 * u * u)) / 16;
    };
    const X = (x) => 60 + 552 * (x - 0.5);
    const top = paired ? 0.1 : 0.003;
    const Y = (y) => 163 - (124 * y) / top;
    const p0 = prob(0.5),
      p1 = paired ? prob(x1) : p0;
    const values = paired ? ["3.515625%", "≈ 9.32914%"] : ["9/4096", "9/4096"];
    let svg = label(8, 17, "Joint success probability", "ink", "start");
    for (const f of [0, 0.5, 1]) {
      svg += line(X(0.5), Y(f * top), X(1), Y(f * top), f ? "grid" : "axis");
      svg += label(52, Y(f * top) + 4.5, short(100 * f * top) + "%", "", "end");
    }
    const ticks = [0.5, 0.65, x1, 1];
    ticks.forEach((x, i) => {
      svg += line(X(x), 163, X(x), 169, "axis");
      svg += label(X(x), 186, ["0.5", "0.65", "x₁", "1"][i], "ink");
    });
    svg += label(194, 210, "Larger eigenvalue x", "ink");
    const sample = [...seq(161).map((i) => 0.5 + i / 320), x1].sort((a, b) => a - b);
    svg += path(sample.map((x) => [X(x), Y(prob(x))]));
    svg += line(X(0.5), Y(p0), X(x1), Y(p0), "alternative");
    if (paired) svg += line(X(x1), Y(p0), X(x1), Y(p1), "alternative");
    svg += dot(X(0.5), Y(p0), 5.1, "warm") + box(X(x1) - 4.5, Y(p1) - 4.5, 9, 9, "warm");
    return {
      title: paired
        ? "The success probability rises from 3.515625% to about 9.32914% at the second marked state."
        : "Exactly equal success probabilities at two marked states with different targets.",
      headline: paired
        ? "Pairing separates the two states"
        : "Same bit probability, different targets",
      detail: paired
        ? "The circle gives 3.515625% success and the square about 9.32914%. The targets are unchanged."
        : "At both marks the bit is one with probability 9/4096. The target is 0.28125 at the circle and about 0.47482 at the square.",
      svg,
      table: [
        ["0.5", values[0], "0.28125"],
        ["≈ 0.84576", values[1], "≈ 0.47482"],
      ],
    };
  }

  // Keep counts as text. The largest ceiling here exceeds the largest
  // integer that can be represented exactly as a JavaScript Number.
  function single(paired, raw) {
    const entries = [
      ["Separate", "Range", "47952481125737384419328", "191809924502949537677312"],
      ["Separate", "Moment", "52383689825805", "209534759303220"],
      ["Paired", "Range", "24663927", "98655708"],
      ["Paired", "Moment", "1188015", "4752060"],
    ];
    const pick = 2 * paired + raw;
    const [plan, method, trials, copies] = entries[pick];
    const X = (t) => 136 + 8.12 * t;
    let svg =
      label(8, 17, "Rule", "ink", "start") +
      label(99, 17, "Roots", "ink") +
      label(347, 17, "Sufficient trials", "ink", "end");
    for (const t of [0, 6, 12, 18, 24]) {
      svg += line(X(t), 30, X(t), 174, t ? "grid" : "axis");
      svg += label(X(t), 195, ["1", "10⁶", "10¹²", "10¹⁸", "10²⁴"][t / 6]);
    }
    entries.forEach(([plan, method, number], i) => {
      const y = 42 + 34 * i,
        x = X(Math.log10(Number(number)));
      svg += label(9, y + 4.5, method, i === pick ? "ink" : "", "start");
      svg += label(
        99,
        y + 4.5,
        plan === "Paired" ? "Paired" : "Apart",
        i === pick ? "ink" : "",
      );
      svg += line(X(0), y, x, y, i === pick ? "original" : "axis");
      svg += i === pick ? box(x - 5, y - 5, 10, 10, "cold") : dot(x, y, 4.5, "spare");
    });
    svg += line(8, 93, 348, 93, "grid") + label(229, 211, "Log scale", "ink");
    return {
      title: `${plan} endpoint roots. ${method} bound. ${commas(trials)} trials suffice, using ${commas(copies)} copies.`,
      headline: `${commas(trials)} trials suffice`,
      detail: `${commas(copies)} input copies at four per trial. ${raw ? "This guarantee uses a transformed average and a bound on the second moment." : "This guarantee uses the sample mean and the range of each score."}`,
      svg,
      table: [
        [plan],
        [method],
        [paired ? "18.284" : "806,200,961.834"],
        [paired ? "16.103" : "710,021,708.183"],
        [commas(trials)],
        [commas(copies)],
      ],
    };
  }

  const views = { near, radius, prices, readout, bits, single };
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
    document.querySelectorAll("[data-measure-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount };
})();
