/* Gaussian purity example. Both graphs and the initial data are in the HTML as well. */
"use strict";
(() => {
  const sequence = (length) => Array.from({ length }, (_, i) => i);
  const coord = (number) => String(+number.toFixed(2));
  const commas = (number) => String(number).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const line = (x, y, u, v, cls = "grid") =>
    `<line x1="${coord(x)}" y1="${coord(y)}" x2="${coord(u)}" y2="${coord(v)}" class="${cls}"/>`;
  const label = (x, y, value, cls = "", anchor = "middle") =>
    `<text x="${coord(x)}" y="${coord(y)}" text-anchor="${anchor}" class="${cls}">${value}</text>`;
  const dot = (x, y, r, cls) =>
    `<circle cx="${coord(x)}" cy="${coord(y)}" r="${r}" class="${cls}"/>`;
  const box = (x, y, width, height, cls) =>
    `<rect x="${coord(x)}" y="${coord(y)}" width="${coord(width)}" height="${coord(height)}" class="${cls}"/>`;

  const curve = (points, cls) =>
    `<polyline class="${cls}" points="${points.map(([x, y]) => coord(x) + "," + coord(y)).join(" ")}"/>`;

  // Each record gives the reserve, paired count and cyclic count.
  // The note certifies each integer ceiling by outward interval arithmetic.
  const budgets = [
    ["Original", "0.004386", 17363, 33586502000],
    ["Quadratic", "0.000851", 12652, 24473214422],
    ["Uniform", "0.00083548004431623", 12635, 24441788080],
    ["Spectrum", "0.00049639327394556", 12288, 23770005988],
    ["Adjusted", "0.00024819695722520", 12043, 23295693151],
  ];
  const offset = "0.00024819631672036";
  const choice = ["Whole pairs", "Cyclic"];
  const rows = (...args) => args.map((value) => [String(value)]);
  const description = [
    "The original logarithmic estimate reserves 0.004386 for bias.",
    "Keeping the quadratic term in the logarithm tightens the error bound.",
    "The largest error at a single point bounds the error of every spectrum.",
    "The worst spectrum gives a smaller bound because the eigenvalues must add to one.",
    "Add " + offset + " to the sample mean. The smaller reserve requires this adjustment.",
  ];

  // Illustration only. The plotted heights come from products of the
  // given squared distances. The budgets above never use a plotted value.
  const sites = sequence(128)
    .flatMap((j) => {
      const r = 4 + j / 128,
        h = j % 2 ? (3 * r) / 5 : 0;
      return [
        [0.25 - r, h, j],
        [0.25 + r, h, j],
      ];
    })
    .sort(([a], [b]) => a - b);
  function profile(group) {
    const distance = (x, a, h) => (x - a) ** 2 + h ** 2;
    const slope = (x) => group.reduce((s, [a, h]) => s + (x - a) / distance(x, a, h), 0);
    let l = -1,
      r = 1;
    for (let j = 0; j < 56; j++) {
      const t = (l + r) / 2;
      if (slope(t) > 0) l = t;
      else r = t;
    }
    const peak = slope(-1) <= 0 ? -1 : slope(1) >= 0 ? 1 : (l + r) / 2;
    const height = (x) =>
      group.reduce((s, [a, h]) => (s * distance(x, a, h)) / distance(peak, a, h), 1);
    const xs = [...new Set([...sequence(161).map((i) => i / 80 - 1), peak])].sort(
      (a, b) => a - b,
    );
    return xs.map((x) => [188 + 150 * x, 123 - 83 * height(x)]);
  }
  const profiles = sequence(2).map((mode) =>
    sequence(2).map((row) =>
      profile(sites.filter(([, , pair], i) => (mode ? i % 2 === row : pair % 2 !== row))),
    ),
  );

  function view(name, mode, rule) {
    const [labelName, reserve] = budgets[rule],
      count = budgets[rule][mode + 2];
    const adjusted = rule === 4;
    const note = description[rule] + (adjusted ? "" : " No offset is needed.");
    let svg =
      line(12, 13, 38, 13, "trace") +
      label(45, 18, "Factor A", "ink", "start") +
      line(184, 13, 210, 13, "second") +
      label(217, 18, "Factor B", "ink", "start");
    for (const [v, t] of [
      [0, "0"],
      [0.5, "½"],
      [1, "1"],
    ]) {
      svg +=
        line(38, 123 - 83 * v, 338, 123 - 83 * v, v ? "grid" : "axis") +
        label(28, 127 - 83 * v, t, "", "end");
    }
    svg += line(225.5, 33, 225.5, 128, "axis");
    for (const [v, t] of [
      [-1, "−1"],
      [-0.5, "−½"],
      [0, "0"],
      [0.25, "¼"],
      [0.5, "½"],
      [1, "1"],
    ])
      svg += label(188 + 150 * v, 143, t, v === 0.25 ? "ink" : "");
    svg += curve(profiles[mode][0], "trace") + curve(profiles[mode][1], "second");
    svg += label(188, 166, mode ? "Separate peaks" : "Both peaks at ¼", "ink");
    svg +=
      label(10, 199, "Bias bound", "ink", "start") +
      label(346, 199, "Sufficient trials", "ink", "end");
    budgets.forEach(([title, ...row], i) => {
      const value = row[mode + 1],
        y = 224 + 31 * i;
      svg += label(10, y + 5, title, i === rule ? "ink" : "", "start");
      svg += box(98, y - 6, 99, 12, "band");
      const w = (99 * value) / budgets[0][mode + 2];
      svg += box(98, y - 6, w, 12, i === rule ? "warm" : "cold");
      if (i === rule) svg += box(98 + w - 4, y - 9, 8, 18, "selected");
      svg += label(346, y + 5, commas(value), i === rule ? "ink" : "", "end");
    });
    const title = choice[mode] + " and the " + labelName.toLowerCase() + " bound";
    const desc =
      (mode
        ? "The two factors peak at different points."
        : "Both factors peak at one quarter.") +
      " The selected bound gives " +
      commas(count) +
      " trials. " +
      note;
    const alt = `<title id="${name}-title">${title}</title><desc id="${name}-desc">${desc}</desc>`;
    return {
      height: 368,
      svg: alt + svg,
      title,
      description: desc,
      headline: commas(count) + " sufficient trials",
      detail: note,
      table: rows(
        choice[mode],
        labelName,
        mode ? "≈ 37.294193" : "1",
        mode ? "≈ 1,390.856837" : "1",
        reserve,
        adjusted ? offset : "0",
        commas(count),
        commas(2 * count),
        commas(512 * count),
        commas(budgets[rule][3 - mode]),
        mode ? "Whole pairs" : "Cyclic",
      ),
    };
  }

  // Each band represents unit mass. Four segments show the eigenvalues.
  function spectra() {
    const x = 0.80774376371855,
      u = 0.01222169100167316;
    const distributions = [
      [
        "Largest positive bias",
        [x, ...Array(3).fill((1 - x) / 3)],
        "0.807744 and three near 0.064085",
      ],
      ["Zero bias", Array(4).fill(0.25), "Four equal eigenvalues of 0.25"],
      [
        "Most negative bias",
        [0.25 - u, 0.25 - u, 0.25 + u, 0.25 + u],
        "Two near 0.237778 and two near 0.262222",
      ],
    ];
    const title = "Three spectra of rank four";
    const description =
      "Each strip adds to one. " +
      distributions
        .map(
          ([label, , sizes]) =>
            label + " with " + sizes[0].toLowerCase() + sizes.slice(1) + ".",
        )
        .join(" ");
    let svg = `<title id="spectra-title">${title}</title><desc id="spectra-desc">${description}</desc>`;
    distributions.forEach(([heading, masses, text], i) => {
      const y = 18 + i * 86;
      svg += label(9, y, heading, "ink", "start");
      let x = 9;
      masses.forEach((t, j) => {
        const width = 338 * t;
        svg += box(
          x + 1,
          y + 10,
          width - 2,
          20,
          i === 1 || (i === 0 && j > 0) || (i === 2 && j < 2) ? "cold" : "warm",
        );
        x += width;
      });
      svg += label(9, y + 52, text, "", "start");
    });
    return { height: 254, title, description, svg };
  }
  function mount(panel) {
    const form = panel.querySelector("form"),
      svg = panel.querySelector("svg");
    const cells = panel.querySelectorAll("[data-cell]");
    const heading = panel.querySelector("[data-readout]"),
      detail = panel.querySelector("[data-note]");
    const value = (key) => Number(form.elements.namedItem(key).value);
    function refresh() {
      const state = view(panel.dataset.experiment, value("first"), value("second"));
      svg.innerHTML = state.svg;
      for (const cell of cells) {
        const [i, j] = cell.dataset.cell.split("-");
        cell.textContent = state.table[i][j];
      }
      if (heading.textContent !== state.headline) heading.textContent = state.headline;
      if (detail.textContent !== state.detail) detail.textContent = state.detail;
    }
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    form.addEventListener("submit", (event) => event.preventDefault());
    refresh();
    form.hidden = false;
  }
  if (typeof document !== "undefined")
    document.querySelectorAll("[data-purity-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount, spectra };
})();
