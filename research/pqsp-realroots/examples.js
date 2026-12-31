/* Worked examples for three papers on polynomial factors. Each page also
 * embeds its complete initial figure, result and table in the HTML. */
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
  const path = (points, cls = "trace") =>
    `<polyline class="${cls}" points="${points.map(([x, y]) => coord(x) + "," + coord(y)).join(" ")}"/>`;
  const marker = (x, y) => box(x - 5.5, y - 5.5, 11, 11, "marker");

  const signed = (value) => String(value).replace("-", "−");
  const percent = (value) => coord(value) + "%";
  const fixed = (value, places = 6) => value.toFixed(places).replace("-", "−");

  // One simple exterior zero and n-1 repetitions at a real location.
  // F is the longer factor when n is odd. Index 0 puts the special zero in F.
  function realroots(n, holder) {
    const B = n ** (1 / (n - 1));
    const u = 1 / n ** 3;
    const degrees = [Math.ceil(n / 2), Math.floor(n / 2)];
    const cost = B ** degrees[1 - holder];
    const optimum = B ** degrees[1];
    const special = holder === 0 ? "F" : "G";
    const other = holder === 0 ? "G" : "F";
    const X = (t) => 36 + 302 * t,
      Y = (v) => 250 - 110 * v;
    const rows = [43, 74];
    let svg = box(9, 8, 9, 9, "warm") + label(25, 17, "Exterior zero", "ink", "start");
    svg += dot(188, 12.5, 3.6, "root") + label(199, 17, "Interior copies", "ink", "start");
    for (const [i, y] of rows.entries()) {
      svg += label(8, y + 5, i ? "G" : "F", "ink", "start");
      svg += box(32, y - 11, 266, 22, "slot");
      const gap = Math.min(18, 248 / Math.max(1, degrees[0] - 1));
      for (let j = 0; j < degrees[i]; j++) {
        const x = 41 + gap * j;
        svg +=
          j === 0 && i === holder ? box(x - 4, y - 4, 8, 8, "warm") : dot(x, y, 2.45, "root");
      }
      svg += label(343, y + 5, degrees[i], "ink", "end");
    }
    svg += line(9, 113, 35, 113, "trace") + label(42, 118, "Factor F", "ink", "start");
    svg += line(186, 113, 212, 113, "second") + label(219, 118, "Factor G", "ink", "start");
    for (const v of [0, 0.5, 1]) {
      svg += line(X(0), Y(v), X(1), Y(v), v ? "grid" : "axis");
      svg += label(26, Y(v) + 4, v === 0.5 ? "½" : v, "", "end");
    }
    const tRoot = B / (1 + B);
    const samples = sequence(161).map((i) => i / 160);
    samples.push(tRoot);
    samples.sort((a, b) => a - b);
    for (let i = 0; i < 2; i++) {
      const normalized = (t) => {
        const z = Math.abs((1 + B) * t - B);
        return i === holder
          ? ((t + u) / (1 + u)) * z ** (degrees[i] - 1)
          : (z / B) ** degrees[i];
      };
      svg += path(
        samples.map((t) => [X(t), Y(normalized(t))]),
        i ? "second" : "trace",
      );
      svg += dot(X(i === holder ? 1 : 0), Y(1), 4, i ? "warm" : "cold");
    }
    for (const t of [0, 0.5, 1]) svg += label(X(t), 271, signed(2 * t - 1));
    const status =
      n % 2 === 0
        ? "The two degrees are equal. Exchanging the factors leaves the cost unchanged."
        : holder === 0
          ? "Giving the exterior zero to the longer factor is optimal."
          : "Moving the exterior zero to F lowers the cost to " + fixed(optimum) + ".";
    return {
      height: 282,
      number: String(n),
      title: "A single exterior zero separates two maxima",
      description: `At degree ${n}, factor ${special} contains the exterior zero and peaks at 1. Factor ${other} peaks at −1. The cost is about ${fixed(cost)}.`,
      headline: `Cost K ≈ ${fixed(cost)}`,
      detail: `${special} peaks at 1 and ${other} at −1. ${status}`,
      svg,
      table: [
        [String(n)],
        [special],
        [fixed(-1 - 2 * u)],
        [fixed((B - 1) / (B + 1))],
        [String(degrees[1 - holder])],
        [fixed(cost)],
        [fixed(optimum)],
        [fixed(Math.sqrt(n))],
      ],
    };
  }

  // Even local degrees, with a mean of 1/2 central roots. The two rules
  // preserve all expected counts, so mixing them interpolates log costs.
  function paired(share, q) {
    const alpha = share / 100;
    const H = (q * Math.log(q)) / (2 * (2 * q - 1));
    const z = -Math.expm1(-Math.log(q) / (q - 0.5));
    const a = Math.sqrt(1.16 / (1 + Math.sqrt(1 - 1.16 * z)) - 0.04);
    const J = Math.log(((1 + a) ** 2 + 0.04) / ((1 - a) ** 2 + 0.04)) / 4;
    const costs = [(3 * H) / 4, (H + J) / 2];
    const optimum = Math.min(...costs);
    const chosen = (1 - alpha) * costs[0] + alpha * costs[1];
    const winner = costs[0] < costs[1] ? 0 : 1;
    const saving = chosen - optimum;
    // The 5% mixture at q=770 improves by less than half a millionth.
    const digits = saving < 0.00001 ? 8 : 6;
    const names = ["0 or 2", "0 or 1"];
    const probabilities = [75 - share / 4, share / 2, 25 - share / 4];
    let svg = label(8, 18, "Copies of the center root per factor", "ink", "start");
    for (const [i, p] of probabilities.entries()) {
      const y = 43 + i * 30;
      svg += label(8, y + 4, ["None", "One", "Two"][i], "ink", "start");
      svg += box(66, y - 7, 198, 14, "slot");
      if (p > 0) svg += box(66, y - 7, 1.98 * p, 14, "cold");
      svg += label(346, y + 4, percent(p), "ink", "end");
    }
    svg += label(8, 142, "Log cost per factor · detail", "ink", "start");
    const X = (t) => 63 + 230 * t;
    const Y = (t) => (winner === 0 ? 236 - 65 * t : 171 + 65 * t);
    const high = Math.max(...costs);
    svg += line(X(0), Y(0), X(1), Y(0));
    svg += line(X(0), Y(1), X(1), Y(1));
    svg += line(X(0), Y(0), X(1), Y(1), "trace");
    for (const i of [0, 1]) {
      svg += dot(X(i), Y(i), 4.2, "root");
      svg += label(X(i), Y(i) + (costs[i] === high ? -10 : 21), fixed(costs[i]), "ink");
      svg += label(X(i), 283, names[i], i === winner ? "ink" : "");
    }
    svg += marker(X(alpha), Y(alpha));
    const detail =
      share === winner * 100
        ? `At degree ${commas(q)}, this is optimal. Use ${names[winner]} copies of the center root per factor.`
        : `At degree ${commas(q)}, the best rule uses ${names[winner]} center roots. It lowers the log cost by about ${fixed(saving, digits)} per factor.`;
    return {
      height: 296,
      number: percent(share),
      title: "The best distribution changes with the degree",
      description: `At degree ${q}, the minimum log cost per factor is about ${fixed(optimum)}. The selected mixture has zero, one or two center roots with probabilities ${probabilities.map(percent).join(", ")}, respectively.`,
      headline: `Log cost ≈ ${fixed(chosen)}`,
      detail,
      svg,
      table: [
        [commas(q)],
        [percent(share)],
        [percent(probabilities[0])],
        [percent(probabilities[1])],
        [percent(probabilities[2])],
        ["1/2"],
        [fixed(costs[0])],
        [fixed(costs[1])],
        [fixed(optimum)],
      ],
    };
  }
  // floor(10^7 K / 1024) for each pair of outer-root assignments. The
  // columns give the holders of the left and right exterior roots in order.
  const costs = [
    [5547179239, 260903471, 4338869338, 935599],
    [1513505130, 71181514, 1183795115, 255264],
    [413000233, 19422686, 962896034, 327034],
    [112712324, 5300368, 962949984, 1197776],
    [30764313, 2129594, 963003936, 4387451],
    [8398036, 2129474, 963057891, 16073247],
    [2292783, 2769108, 963111849, 58891096],
    [626041, 10146501, 963165810, 215799464],
    [207719, 37183257, 963219774, 790871263],
    [488941, 136280348, 2267328487, 2898784495],
  ];
  const location = ["G G", "G F", "F G", "F F"];
  const intervalEnd = (n) => fixed(n / 1e7, 7);
  const nearest = (n) => fixed(Math.floor((n + 50) / 100) / 1e5, 5);
  function leading(d, selector) {
    const active = (d + 9) / 2,
      row = costs[active],
      best = row.indexOf(Math.min(...row));
    const placement = selector ? selector - 1 : best;
    const value = row[placement];
    const s = placement < 2 ? -1 : 1,
      t = placement % 2 ? 1 : -1;
    const totals = [1, 16384, 1015805, 16385, 1];
    const delta = [s, d - s, 1 - 2 * d, d - 1 - t, t];
    const counts = totals.map((n, i) => [
      commas((n + delta[i]) / 2),
      commas((n - delta[i]) / 2),
    ]);
    const X = (i) => 56 + 31 * i;
    const Y = (u) => 126 - (360 * u) / 1e7;
    let svg = label(8, 18, "Best scaled cost at each difference", "ink", "start");
    for (const v of [0, 0.1, 0.2]) {
      const y = Y(v * 1e7);
      svg += line(40, y, 348, y, v ? "grid" : "axis");
      svg += label(32, y + 4, v, "", "end");
    }
    for (const [i, values] of costs.entries()) {
      const y = Y(Math.min(...values)),
        x = X(i);
      svg += box(x - 9, y, 18, 126 - y, active === i ? "cold" : "other");
      svg += label(x, 146, signed(2 * i - 9), active === i ? "ink" : "");
    }
    svg += label(194, 168, "Left difference d", "ink");
    svg += label(8, 198, "Outer roots", "ink", "start");
    svg += label(348, 198, "Scaled cost · log axis", "ink", "end");
    const position = (k) => 88 + 30 * (Math.log10(k) + 2);
    for (const v of [0.01, 1, 100]) {
      const x = position(v);
      svg += line(x, 210, x, 315) + label(x, 338, String(v));
    }
    for (const [j, v] of row.entries()) {
      const y = 223 + 27 * j;
      const cls = j === placement ? "ink" : "";
      svg += label(13, y + 4, location[j], cls, "start");
      svg += line(86, y, 239, y);
      const x = position(v / 1e7);
      svg += j === placement ? marker(x, y) : dot(x, y, 3.7, "cold");
      svg += label(347, y + 4, nearest(v), cls, "end");
    }
    const verdict =
      placement !== best
        ? `For these differences, ${location[best]} is cheaper.`
        : d === 7
          ? "This split is globally optimal up to exchanging the factors."
          : "This is the cheapest of the four choices at this difference.";
    return {
      height: 352,
      number: signed(d),
      title: "Changing the two root counts together",
      description: `At left difference ${signed(d)} and right difference ${signed(d - 1)}, the exterior roots go to ${location[placement].split(" ").join(" and ")}. The cost divided by the square root of the degree is about ${nearest(value)}.`,
      headline: `K / √n ≈ ${nearest(value)}`,
      detail: `The scaled cost is at least ${intervalEnd(value)} and below ${intervalEnd(value + 1)}. ${verdict}`,
      svg,
      table: [...counts, ["524,288", "524,288"]],
    };
  }

  // Certified fixed inputs from the four-contact calculation. A separate
  // degree-106 input uses a different rational choice of the four roots.
  function contacts() {
    const data = [
      [32, 36015116],
      [106, 38727015],
      [128, 37276276],
      [512, 37296403],
      [1024, 37082828],
      [2048, 36967568],
      [1048576, 36834729],
    ];
    const X = (n) => 66 + (Math.log2(n) - 5) * 17.6;
    const Y = (k) => 193 - 400 * (k - 3.5);
    let svg =
      '<title id="contacts-title">Seven certified four-site examples</title>' +
      '<desc id="contacts-desc">The degree-106 input reaches a scaled cost of about 3.873. The rounded example at degree 1,048,576 reaches about 3.68347, just above the limit.</desc>';
    svg += label(8, 17, "Cost divided by √n", "ink", "start");
    for (const k of [3.5, 3.6, 3.7, 3.8, 3.9]) {
      const y = Y(k);
      svg += line(51, y, 343, y, k === 3.5 ? "axis" : "grid");
      svg += label(42, y + 4, k, "", "end");
    }
    svg += line(51, Y(3.68343057), 343, Y(3.68343057), "second");
    for (const [n, labelText] of [
      [32, "2⁵"],
      [1024, "2¹⁰"],
      [32768, "2¹⁵"],
      [1048576, "2²⁰"],
    ]) {
      svg += line(X(n), 193, X(n), 198, "axis");
      svg += label(X(n), 216, labelText);
    }
    for (const [n, value] of data) {
      const x = X(n),
        y = Y(value / 1e7);
      svg += n === 106 ? marker(x, y) : dot(x, y, 4.2, "cold");
      if (n === 106) svg += label(x + 12, y + 4, "Degree 106", "ink", "start");
    }
    svg += label(193, 240, "Degree n · log scale", "ink");
    svg +=
      line(46, 265, 70, 265, "second") +
      label(78, 270, "Four-site limit ≈ 3.68343", "ink", "start");
    return {
      height: 281,
      svg,
      rows: data.map(([n, x]) => [commas(n), intervalEnd(x), intervalEnd(x + 1)]),
    };
  }
  const views = { realroots, paired, leading };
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
    document.querySelectorAll("[data-splits-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount, contacts };
})();
