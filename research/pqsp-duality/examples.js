/* Worked examples for three papers on polynomial factors. Each page also
 * embeds its complete initial figure, result and table in the HTML. */
"use strict";
(() => {
  const sequence = (length) => Array.from({ length }, (_, i) => i);
  const coord = (number) => String(+number.toFixed(2));
  const commas = (number) => String(number).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const decimal = (x, digits) => {
    const [a, b] = x.toFixed(digits).split(".");
    return commas(a) + "." + b;
  };
  const line = (x, y, u, v, cls = "grid") =>
    `<line x1="${coord(x)}" y1="${coord(y)}" x2="${coord(u)}" y2="${coord(v)}" class="${cls}"/>`;
  const label = (x, y, value, cls = "", anchor = "middle") =>
    `<text x="${coord(x)}" y="${coord(y)}" text-anchor="${anchor}" class="${cls}">${value}</text>`;
  const dot = (x, y, r, cls) =>
    `<circle cx="${coord(x)}" cy="${coord(y)}" r="${r}" class="${cls}"/>`;
  const box = (x, y, width, height, cls) =>
    `<rect x="${coord(x)}" y="${coord(y)}" width="${coord(width)}" height="${coord(height)}" class="${cls}"/>`;
  const path = (points, cls = "trace") =>
    `<polyline class="${cls}" points="${points.map(([x, y]) => coord(x) + "," + coord(y)).join(" ")}"/>`;
  const marker = (x, y) => box(x - 5.5, y - 5.5, 11, 11, "marker");

  // The two dyadic numerators per degree come from duality/cases/examples.json.
  // The return values p and g are each normalized by their own maximum.
  const parameters = {
    16: [52332202731834, 219630525615682],
    32: [31534534942074, 214290942064987],
    64: [18594836914054, 211164548859847],
    128: [10756360107823, 209322507303709],
  };
  function profile(n, center) {
    const a = parameters[n][center] / 2 ** 48;
    if (!center) {
      const d = (x) => (x + a) ** 2 + 1;
      return {
        p: (x) => ((1 - x) / 2) * (d(x) / d(-1)) ** ((n - 1) / 2),
        g: (x) => (d(x) / d(1)) ** (n / 4),
        cost: (d(1) / d(-1)) ** (n / 4),
      };
    }
    const q = (x) => (a * a + 0.04) ** 2 - 2 * (a * a - 0.04) * x * x + x ** 4;
    return {
      p: (x) => Math.abs(x) * Math.sqrt((1 + x * x) / 2) * (q(x) / q(1)) ** ((n - 2) / 4),
      g: (x) => (q(x) / q(0)) ** (n / 8),
      cost: (q(0) / q(1)) ** (n / 8),
    };
  }

  function duality(n, center) {
    const cases = [profile(n, 0), profile(n, 1)];
    const { p, g, cost } = cases[center];
    const X = (x) => 188 + 150 * x;
    const Y = (y) => 150 - 114 * y;
    const root = 1 - center;
    // Cluster samples near the ends to retain the narrow peaks at degree 128.
    const samples = sequence(257).map((i) => {
      const t = (i - 128) / 128;
      return Math.sign(t) * (1 - (1 - Math.abs(t)) ** 2);
    });
    let svg = line(8, 13, 32, 13, "trace") + label(40, 18, "Product P", "ink", "start");
    svg += line(186, 13, 210, 13, "omitted") + label(218, 18, "Factor G", "ink", "start");
    for (const t of [0, 0.5, 1]) {
      svg += line(X(-1), Y(t), X(1), Y(t), t ? "grid" : "axis");
      svg += label(29, Y(t) + 4, t === 0.5 ? "½" : t, "", "end");
    }
    for (const x of [-1, 0, 1]) svg += label(X(x), 171, x === -1 ? "−1" : x);
    svg += line(X(root), Y(1), X(root), Y(0), "guide");
    svg += path(samples.map((x) => [X(x), Y(p(x))]));
    svg += path(
      samples.map((x) => [X(x), Y(g(x))]),
      "omitted",
    );
    svg += dot(X(root), Y(0), 4, "cold") + marker(X(root), Y(1));
    svg += label(8, 201, `Optimal cost K · degree ${n}`, "ink", "start");
    for (const [i, name] of ["Endpoint", "Center"].entries()) {
      const y = 227 + 30 * i;
      const emphasis = i === center ? "ink" : "";
      svg += label(8, y + 5, name, emphasis, "start");
      svg += box(90, y - 6, (154 * cases[i].cost) / 12, 12, i === center ? "cold" : "other");
      svg += label(348, y + 5, cases[i].cost.toFixed(6), emphasis, "end");
    }
    const peak = center ? "both endpoints" : "the left endpoint";
    const allocations = center ? n - 1 : 1;
    return {
      height: 278,
      title: "A factor peaks where the product vanishes",
      description: `At degree ${n}, G peaks at ${root} while P vanishes there and peaks at ${peak}. The optimal cost is about ${cost.toFixed(6)}.`,
      headline: `Minimum cost K ≈ ${cost.toFixed(6)}`,
      detail: `At x = ${root}, the factor G reaches its maximum and the product is zero. The product reaches its maximum magnitude at ${peak}.`,
      svg,
      table: [
        [String(n)],
        [String(n / 2)],
        [String(root)],
        [center ? "−1 and 1" : "−1"],
        [String(allocations)],
        [cost.toFixed(6)],
      ],
    };
  }

  // Table 1 of moves/repair.tex, for the tree with 255 pairs. The last four
  // switches align the peaks. Earlier steps provide upper bounds only.
  const schedule = sequence(9).map((j) => 4 * ((11 - j) * 2 ** j - 11) + (j === 8 ? 4 : 0));
  function moves(budget) {
    const j = schedule.filter((cost) => cost <= budget).length - 1;
    const used = schedule[j];
    const unused = budget - used;
    const h = 8 - j;
    const next = schedule[j + 1];
    const X = (e) => 32 + (296 * e) / 3060;
    const Y = (levels) => 164 - 16 * levels;
    let svg = label(8, 17, "Levels corrected", "ink", "start");
    svg += label(348, 17, "Move budget", "ink", "end");
    for (const t of [0, 2, 4, 6, 8]) {
      svg += line(X(0), Y(t), X(3060), Y(t), t ? "grid" : "axis");
      svg += label(21, Y(t) + 4, t, "", "end");
    }
    for (const e of [0, 1000, 2000, 3060]) svg += label(X(e), 186, commas(e));
    const steps = [[X(0), Y(0)]];
    for (let level = 1; level <= 8; level++) {
      const x = X(schedule[level]);
      steps.push([x, Y(level - 1)], [x, Y(level)]);
    }
    steps.push([X(3060), Y(8)]);
    svg += path(steps);
    schedule.forEach((value, i) => {
      svg += dot(X(value), Y(i), 3.2, "cold");
    });
    svg += line(X(budget), Y(0), X(budget), Y(j), "guide") + marker(X(budget), Y(j));
    svg += label(10, 219, `Used · ${commas(used)}`, "ink", "start");
    svg += label(346, 219, `Unused · ${commas(unused)}`, "ink", "end");
    if (budget) {
      svg += box(10, 232, 336, 17, "other");
      if (used) svg += box(10, 232, (336 * used) / budget, 17, "cold");
    } else svg += label(178, 246, "No moves available");
    let detail;
    if (!h) {
      detail =
        "The rule uses 3,032 moves. Both factors now peak at the same point, so the cost is exactly one.";
    } else {
      const more = next - budget;
      detail = `The rule uses ${commas(used)} of ${commas(budget)} moves. The next step needs ${commas(more)} more ${more === 1 ? "move" : "moves"} than the current budget allows.`;
    }
    // At eta = 10^(-6), the scaled log bound is 0.51 h + 220 / 10^12.
    const scaled = h * 510000000000 + 220;
    const upper = h ? (scaled / 1e12).toFixed(11) : "0";
    return {
      height: 264,
      number: commas(budget),
      title: "How many levels the budget can correct",
      description: `With a budget of ${commas(budget)}, the rule corrects ${j} of eight levels by using ${commas(used)} moves.`,
      headline: `${j} of 8 levels corrected`,
      detail,
      svg,
      table: [
        [commas(budget)],
        [commas(used)],
        [commas(unused)],
        [h ? commas(next) : "Complete"],
        [String(h)],
        [budget === 0 ? "2.4" : "0"],
        [upper],
      ],
    };
  }

  // Each entry is floor(2^56 z) in the tuning equation of twosites.
  // The sign tests in the independent checker cover all 20 counts. This
  // extends the five candidates in lean/examples.json to the whole plot.
  const brackets = [
    62453523245269603n,
    63469908053061849n,
    64047017757679270n,
    64442755490450681n,
    64738421390299540n,
    64970310091692777n,
    65157783331003676n,
    65312376045378552n,
    65441497694866118n,
    65550172647535940n,
    65641947291755618n,
    65719400615338684n,
    65784449158078843n,
    65838537828161233n,
    65882763720769441n,
    65917958678927559n,
    65944745324073156n,
    65963575293935754n,
    65974754999504152n,
    65978462152378230n,
  ];
  const costs = brackets.map((a, i) => {
    const rem = (i + 1) % 10;
    const D = 4 * rem * (10 - rem);
    const power = BigInt(D);
    const scale = 1n << 56n;
    const numerator = 1000000n * scale ** power;
    const lower = numerator / (a + 1n) ** power;
    const upper = (numerator + a ** power - 1n) / a ** power;
    const z = Number(a) / Number(scale);
    return { D, lower, upper, z, cost: z ** -D };
  });
  const millionths = (value) =>
    commas(value / 1000000n) + "." + String(value % 1000000n).padStart(6, "0");

  function twosites(m) {
    const { D, lower, upper, z, cost } = costs[m - 1];
    const other = 40 - m;
    const X = (i) => 65 + 14.2 * (i - 1);
    const Y = (k) => 278 - 24 * Math.log10(k);
    let svg = label(8, 17, "One optimal split · 10 factors of degree 4", "ink", "start");
    for (const i of sequence(10)) {
      const x = 25 + 34 * i;
      svg += box(x - 12, 29, 24, 64, "slot");
      for (const j of sequence(4)) {
        const y = 40 + 14 * j;
        svg += 10 * j + i < m ? box(x - 4, y - 4, 8, 8, "warm") : dot(x, y, 3.8, "root");
      }
    }
    svg += box(14, 108, 8, 8, "warm") + label(31, 117, `At A · ${m}`, "ink", "start");
    svg += dot(192, 112, 3.8, "root") + label(205, 117, `At B · ${other}`, "ink", "start");
    svg += label(8, 145, "Worst cost K · log scale", "ink", "start");
    svg += label(348, 145, `At A · ${m}`, "chosen", "end");
    for (const exponent of sequence(5)) {
      const y = Y(10 ** exponent);
      svg += line(X(1) - 6, y, X(20) + 6, y, exponent ? "grid" : "axis");
      svg += label(51, y + 4, commas(10 ** exponent), "", "end");
    }
    for (const i of [1, 5, 10, 15, 20]) svg += label(X(i), 300, i);
    svg += line(X(m), Y(1), X(m), Y(cost), "guide");
    costs.forEach(({ cost: k }, i) => {
      if (i + 1 !== m) svg += dot(X(i + 1), Y(k), 3.8, "cold");
    });
    svg += marker(X(m), Y(cost));
    svg += label(193, 323, "Occurrences at A", "ink");
    const hint =
      m === 4
        ? "Four at A and 36 at B give the largest cost. Five at A would raise the integer loss but lower the cost."
        : D === 0
          ? `All ten factors take ${m / 10} at A and ${other / 10} at B. Identical factors share a maximum at every choice of sites.`
          : `For ${m} at A and ${other} at B, the minimum integer loss is ${D}. The cost stays below the peak at four.`;
    return {
      height: 336,
      number: String(m),
      title: "Worst cost for two root locations",
      description: `A count of ${m} at A and ${other} at B gives a worst cost of ${D ? "about " + decimal(cost, 3) : "one"}. Four at A gives the largest cost.`,
      headline: D ? `Worst cost K ≈ ${decimal(cost, 3)}` : "Worst cost K = 1",
      detail: hint,
      svg,
      table: [
        [String(m)],
        [String(other)],
        [String(D)],
        [z.toFixed(6)],
        [millionths(lower)],
        [millionths(upper)],
      ],
    };
  }

  const views = { duality, moves, twosites };
  const view = (key, first, second = 0) => {
    const state = views[key](first, second);
    const alt = `<title id="${key}-title">${state.title}</title><desc id="${key}-desc">${state.description}</desc>`;
    return { ...state, svg: alt + state.svg };
  };

  function mount(panel) {
    const form = panel.querySelector("form");
    const svg = panel.querySelector("svg");
    const cells = panel.querySelectorAll("[data-cell]");
    const headline = panel.querySelector("[data-readout]");
    const detail = panel.querySelector("[data-note]");
    const number = panel.querySelector("[data-number]");
    const value = (name) => Number(form.elements.namedItem(name)?.value || 0);
    function refresh() {
      const state = view(panel.dataset.experiment, value("first"), value("second"));
      svg.innerHTML = state.svg;
      if (number) number.textContent = state.number;
      for (const cell of cells) cell.textContent = state.table[Number(cell.dataset.cell)][0];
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
    document.querySelectorAll("[data-geometry-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount };
})();
