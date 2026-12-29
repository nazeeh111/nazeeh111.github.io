/* Five parallel QSP examples. The HTML includes each default view. */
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
  const sample = (extra) =>
    [...seq(161).map((i) => i / 80 - 1), ...extra].sort((a, b) => a - b);

  // D, E and F reflect one vertex of ABC through the midpoint of the
  // opposite edge. Positive increments are enclosed in millionths.
  function triangles(edge) {
    const rows = [
      [1, 2],
      [2, 1],
      [3, 1],
      [0, 2],
      [2, 2],
      [4, 0],
    ];
    const names = "ABCDEF";
    const [i, j, k, lo] = [
      [0, 1, 2, 134414],
      [0, 2, 1, 1098612],
      [1, 2, 0, 542324],
    ][edge];
    const l = edge + 3;
    const pair = names[i] + " + " + names[j];
    const swap = names[k] + " + " + names[l];
    const range = fixed(lo / 1e6, 6) + " to " + fixed((lo + 1) / 1e6, 6);
    const table = rows.map(([x, y], m) => {
      const start = [3, 1, 1, 0, 0, 0][m];
      const end = start - Number(i === m || j === m) + Number(k === m || l === m);
      return [`${x}, ${y}, ${4 - x - y}`, String(start), String(end)];
    });
    const X = (x) => 36 + x * 73;
    const Y = (y) => 169 - y * 35;
    const pos = rows.map(([x, y]) => [X(x), Y(y)]);
    let svg = label(6, 16, "Second root count", "ink", "start");
    for (let u = 0; u <= 4; u++) {
      svg += line(X(u), Y(0), X(u), Y(4 - u), u === 0 ? "axis" : "grid");
      svg += line(X(0), Y(u), X(4 - u), Y(u), u === 0 ? "axis" : "grid");
      svg += label(12, Y(u) + 4.5, u) + label(X(u), 194, u);
      for (let v = 0; v <= 4 - u; v++) svg += dot(X(u), Y(v), 3.3, "neutral");
    }
    svg += label(182, 211, "First root count", "ink");
    svg += line(...pos[i], ...pos[j], "original") + line(...pos[k], ...pos[l], "alternative");
    svg += dot((pos[i][0] + pos[j][0]) / 2, (pos[i][1] + pos[j][1]) / 2, 2.5, "middle");
    pos.forEach(([x, y], m) => {
      if (m === i || m === j) {
        svg += dot(x, y, 10, "cold") + label(x, y + 4.5, names[m], "inverse");
      } else if (m === k || m === l) {
        svg += box(x - 9, y - 9, 18, 18, "outline") + label(x, y + 4.5, names[m], "chosen");
      } else {
        svg += dot(x, y, 10.5, "spare") + label(x, y + 4.5, names[m], "ink");
      }
    });
    svg += line(228, 24, 259, 24, "original") + label(272, 29, pair, "ink", "start");
    svg += line(228, 52, 259, 52, "alternative") + label(272, 57, swap, "chosen", "start");
    return {
      title: `The pair ${pair} and its alternative ${swap} have the same midpoint in the lattice of root counts.`,
      headline: `${pair} costs less than ${swap}`,
      detail: `Switching to ${swap} raises the natural log of the cost by ${range}. The two pairs contain the same eight roots.`,
      svg,
      table,
    };
  }

  function hidden(placement, split) {
    const roots = [
      ["0", "−1/2", "1/2"],
      ["1/11", "−1/2", "−1/3"],
    ][placement];
    const labels = ["Together", "Separate"];
    const first = [
      [6, 0, 0],
      [5, 1, 0],
    ][split];
    const rows = [first, [10 - first[0], 1 - first[1], 1 - first[2]]];
    const results = [
      [
        [1, 1],
        [3, 1],
      ],
      [
        [625, 216],
        [3125, 2592],
      ],
    ][placement];
    const exact = results.map(([a, b]) => (b === 1 ? String(a) : `${a}/${b}`));
    const best = split === placement;
    const loss = ["3", "12/5"][placement];
    const shape = [
      (x, y) => dot(x, y, 6, "ink"),
      (x, y) => box(x - 6, y - 6, 12, 12, "cold"),
      (x, y) => tip(x, y, 7.5, "warm"),
    ];
    let svg = "";
    roots.forEach((root, i) => {
      const x = 30 + i * 115;
      svg += shape[i](x, 16) + label(x + 14, 21, root, "ink", "start");
    });
    rows.forEach((row, i) => {
      const y = 50 + i * 27;
      svg += label(10, y + 4, `Slot ${i + 1}`, "", "start");
      let x = 105;
      row.forEach((count, j) => {
        for (let m = 0; m < count; m++, x += 42) svg += shape[j](x, y);
      });
    });
    svg += line(10, 97, 346, 97, "axis") + label(10, 117, "Norm ratio K", "ink", "start");
    for (let u = 0; u <= 3; u++) {
      const x = 91 + u * 54;
      svg += line(x, 127, x, 190, u === 0 ? "axis" : "grid") + label(x, 209, u);
    }
    results.forEach(([a, b], i) => {
      const y = 141 + 35 * i;
      const selected = split === i;
      svg += label(10, y + 4.5, labels[i], selected ? "ink" : "", "start");
      svg += box(91, y - 9, (54 * a) / b, 18, selected ? "cold" : "spare");
      svg += label(346, y + 4.5, exact[i], selected ? "ink" : "", "end");
    });
    return {
      title: `Placement ${"AB"[placement]}. Together costs ${exact[0]} and separate costs ${exact[1]}. The selected split is ${labels[split].toLowerCase()}.`,
      headline: `K = ${exact[split]} · ${best ? "best split" : loss + " times the minimum"}`,
      detail: `In placement ${"AB"[placement]}, putting the two rare roots ${placement ? "in different slots" : "in the same slot"} wins by a factor of ${loss}. The counts stay fixed when you change the placement.`,
      svg,
      table: rows.map((row) => row.map(String)),
    };
  }

  function fraction(a, b) {
    let x = a,
      y = b;
    while (y) [x, y] = [y, x % y];
    return `${a / x}/${b / x}`;
  }

  // At excluded fraction 1/r the candidates are 1/r and p/(r+p²).
  // For r <= 42 the latter decrease strictly from p = 7 onward.
  function caps(r) {
    const ratios = [[1, r], ...seq(6).map((i) => [i + 2, r + (i + 2) ** 2])];
    const [a, b] = ratios.reduce(([u, v], [x, y]) => (x * v > y * u ? [x, y] : [u, v]));
    const wins = ratios.map(([x, y]) => x * b === y * a);
    const winners = seq(7)
      .filter((i) => wins[i])
      .map((i) => (i ? "p = " + (i + 1) : "base"));
    const top = Math.ceil((25 * a) / b) / 25;
    const Y = (value) => 171 - (125 * value) / top;
    let svg = label(8, 17, "Power of q", "ink", "start");
    svg += label(348, 17, `Degree cap q = ${r === 2 ? "" : r - 1}n/${r}`, "ink", "end");
    for (let i = 0; i <= 4; i++) {
      const v = (i * top) / 4;
      svg += line(47, Y(v), 350, Y(v), i ? "grid" : "axis");
      svg += label(39, Y(v) + 4.5, i ? fixed(v, 2) : "0", "", "end");
    }
    const table = ratios.map(([u, v], i) => {
      const y = Y(u / v),
        x = 68 + 43 * i;
      svg += box(x - 13, y, 26, 171 - y, wins[i] ? "cold" : "spare");
      if (wins[i]) svg += tip(x, y - 10, 5, "cold");
      svg += label(x, 190, i ? i + 1 : "Base", wins[i] ? "ink" : "");
      return [fraction(u, v), wins[i] ? "Yes" : "No"];
    });
    svg += label(219, 210, "Integer p", "ink");
    const power = fraction(a, b);
    const note =
      winners.length > 1
        ? `Two bars tie for first at ${winners.join(" and ")}.`
        : wins[0]
          ? "The base bar wins."
          : `The tallest bar is at ${winners[0]}.`;
    return {
      title: `With 1/${r} excluded, three sites give the power 1/${r} and four give ${power}. ${note}`,
      headline: `Three sites give 1/${r}, four give ${power}`,
      detail: `One factor can hold ${r - 1} of every ${r} roots. ${note} ${wins[0] ? "A fourth site leaves the power unchanged." : "A fourth site raises the worst-case power."}`,
      svg,
      table,
      number: String(r),
    };
  }

  // Evaluate the exchange multiplier only at the original maxima.
  // The new polynomial may also have its maxima elsewhere.
  function sites(pair) {
    const peaks = [-1, -Math.SQRT1_2, 0, Math.SQRT1_2, 1];
    const roots = seq(4).map((i) => -Math.cos(((2 * i + 1) * Math.PI) / 8));
    const letters = "ABCD";
    const from = letters[pair + 1],
      to = letters[pair];
    const ratios = peaks.map((x) => Math.abs((x - roots[pair]) / (x - roots[pair + 1])));
    const X = (x) => 178 + 151 * x;
    const Y = (y) => 109 - 67 * y;
    const table = peaks.map((x, i) => [fixed(x), fixed(ratios[i])]);
    const rises = [];
    let svg = label(178, 16, `Replace one copy of ${from} with ${to}`, "ink");
    for (const y of [0, 0.5, 1]) svg += line(X(-1), Y(y), X(1), Y(y), y ? "grid" : "axis");
    peaks.forEach((x, i) => {
      svg += line(X(x), Y(0), X(x), Y(1));
      svg += label(X(x), 34, i, "ink");
    });
    svg += path(
      sample([...roots, ...peaks]).map((x) => [X(x), Y(Math.abs(8 * x ** 4 - 8 * x * x + 1))]),
    );
    peaks.forEach((x) => {
      svg += dot(X(x), Y(1), 3.3, "cold");
    });
    roots.forEach((x, i) => {
      if (i === pair + 1) svg += box(X(x) - 4.5, Y(0) - 4.5, 9, 9, "outline");
      else svg += dot(X(x), Y(0), 4.6, i === pair ? "warm" : "spare");
      svg += label(X(x), 131, letters[i], i === pair || i === pair + 1 ? "chosen" : "ink");
    });
    svg += label(178, 154, "Multiplier from peak to peak", "ink");
    for (let i = 0; i < 4; i++) {
      const up = ratios[i] < ratios[i + 1],
        x = 46 + i * 88;
      if (up) rises.push(`${i} to ${i + 1}`);
      svg +=
        label(x, 178, `${i} → ${i + 1}`) +
        label(x, 202, up ? "Rises" : "Falls", up ? "chosen" : "ink");
    }
    return {
      title: `At the original five peaks, replacing ${from} with ${to} gives rising multipliers from ${rises.join(" and ")}. The other two steps fall.`,
      headline: `Two rises around ${to} and ${from}`,
      detail: `The multiplier rises from peak ${rises[0]} and from peak ${rises[1]}. A rise compares two multipliers. Both can be below one.`,
      svg,
      table,
    };
  }

  // Figure 1 at degree eight. Bisection on [0, 1] also implements the cap.
  function markers(x) {
    const b = 8 ** (1 / 7);
    const a = (b - 1) / (b + 1);
    const target = (2 * Math.E * (1 - a) ** 7) ** 2;
    const u = (x + 1) ** 2,
      v = (x - a) ** 2;
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 52; i++) {
      const h = (lo + hi) / 2;
      if ((u + h * h) * (v + h * h) ** 7 < target) lo = h;
      else hi = h;
    }
    const h = hi,
      radius = Math.sqrt(Math.min(u, v) + h * h);
    const left = Math.max(-1, x - radius),
      right = Math.min(1, x + radius);
    const hit = left === -1 && right >= a ? "both markers" : left === -1 ? "only −1" : "only a";
    const X = (x) => 186 + 150 * x;
    const Y = (y) => 125 - 91 * y;
    let svg = line(9, 13, 33, 13, "trace") + label(41, 18, "Mixed factor", "ink", "start");
    svg +=
      line(183, 13, 207, 13, "alternative") +
      label(215, 18, "Four copies of a", "ink", "start");
    for (const y of [0, 0.5, 1]) {
      svg += line(X(-1), Y(y), X(1), Y(y), y ? "grid" : "axis");
      svg += label(27, Y(y) + 4.5, y, "", "end");
    }
    const pts = sample([x, a]);
    svg += path(pts.map((t) => [X(t), Y(((1 + t) / 2) * (Math.abs(t - a) / (1 - a)) ** 3)]));
    svg += path(
      pts.map((t) => [X(t), Y((Math.abs(t - a) / (1 + a)) ** 4)]),
      "alternative",
    );
    svg += line(X(x), Y(1), X(x), 168, "probe");
    svg += line(X(-1), 168, X(1), 168, "axis");
    svg += line(X(left), 168, X(right), 168, "original");
    for (const t of [left, right]) svg += line(X(t), 161, X(t), 175, "original");
    svg += dot(X(x), 168, 4.8, "middle");
    for (const [t, tag] of [
      [-1, "−1"],
      [a, "a"],
      [1, "1"],
    ]) {
      if (t !== 1) svg += tip(X(t), 186, 6.5, "warm");
      svg += label(X(t), 208, tag, t === 1 ? "" : "chosen");
    }
    const interval = `[${fixed(left)}, ${fixed(right)}]`;
    const table = [h, radius, left, right].map((y) => [fixed(y, 5)]);
    return {
      title: `The solid and dashed factors peak at 1 and −1 respectively. At x = ${fixed(x, 2)}, the test interval ${interval} contains ${hit}.`,
      headline: `The interval contains ${hit}`,
      detail: `At x = ${fixed(x, 2)} the interval is approximately ${interval}. ${left === -1 && right === 1 ? "It covers the entire domain." : "The tests at −1 and 1 give disjoint intervals."}`,
      number: fixed(x, 2),
      svg,
      table,
    };
  }

  const views = { triangles, hidden, caps, sites, markers };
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
    document.querySelectorAll("[data-choice-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount };
})();
