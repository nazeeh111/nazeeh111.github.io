"use strict";

// Browser and static builder share the drawings. The first two examples
// use lower endpoints of certified natural-log intervals. The checker tests
// every displayed rounding against both endpoints and independent bounds.
(function () {
  const price = (x) => {
    for (const [scale, unit] of [
      [1e15, "quadrillion"],
      [1e12, "trillion"],
      [1e9, "billion"],
      [1e6, "million"],
    ]) {
      if (x >= scale) return (x / scale).toFixed(2) + " " + unit;
    }
    return x.toLocaleString("en-US", {
      maximumFractionDigits: x < 100 ? 5 : 2,
    });
  };
  const text = (x, y, content, anchor = "middle", cls = "") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${content}</text>`;
  const line = (x, y, u, v, cls = "grid") =>
    `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" class="${cls}"/>`;
  const rect = (x, y, size, cls) =>
    `<rect x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" class="${cls}"/>`;
  const dot = (x, y, r, cls) =>
    `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
  const trace = (points, cls = "trace") =>
    `<polyline class="${cls}" points="${points.map(([x, y]) => x.toFixed(3) + "," + y.toFixed(3)).join(" ")}"/>`;
  const signs = (x) => (x > 0 ? "+" + x : x < 0 ? "−" + -x : "0");
  const count = (letter, x) =>
    x === 0 ? letter : letter + (x < 0 ? " − " : " + ") + Math.abs(x);
  const powers = (i) =>
    "10" + String(i).replace(/\d/g, (x) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(x)]);

  // In endpoint.proof.json the cyclic order ends with the +1 slot.
  // Display that slot first in every plan, as in Figure 1.
  const splits = [
    ["Cyclic", "31.095680954050276", [0, -1, -1], [0, 1, 1]],
    ["Trial 1", "19.868968634948751", [0, -1, -1], [1, 1, 0]],
    ["Trial 2", "12.441621874768912", [-2, 3, -3], [1, 1, 0]],
    ["Optimum", "2.891728438637409", [-8, 3, 3], [0, 1, 1]],
  ];
  function clusters(plan) {
    const [name, log, shifts, left] = splits[plan];
    const m = 50000000;
    const rows = shifts.map((shift, i) => {
      const right = Number(i === 0);
      return [m - shift - left[i] - right, m + shift, left[i], right];
    });
    const table = rows.map(([a, b, c, d]) => [
      count("M", a - m),
      count("M", b - m),
      String(c),
      String(d),
    ]);
    let svg =
      text(22, 17, "Slot") +
      text(85, 17, "Ends") +
      text(241, 17, "Positive root vs 50 million") +
      line(4, 28, 350, 28) +
      line(248, 28, 248, 131, "axis");
    rows.forEach(([, , l, r], i) => {
      const y = 47 + 33 * i;
      const ends = l ? (r ? "−1, +1" : "−1") : r ? "+1" : "None";
      const shift = shifts[i];
      svg += text(22, y + 5, i + 1) + text(85, y + 5, ends);
      for (let j = 0; j < Math.abs(shift); j++) {
        const x = 248 + Math.sign(shift) * (7 + 13 * j);
        svg += rect(x, y, 10.5, shift < 0 ? "warm" : "cold");
      }
      svg += text(340, y + 5, signs(shift), "end", "ink");
    });
    svg +=
      line(4, 131, 350, 131) +
      text(9, 155, "Amplitude cost K", "start", "ink") +
      text(345, 155, name, "end", "chosen");
    const x = (e) => 18 + 21 * e;
    svg += line(x(0), 179, x(15), 179, "axis");
    for (const v of [0, 5, 10, 15]) {
      svg +=
        line(x(v), 173, x(v), 185, "axis") +
        text(x(v), 204, v ? powers(v) : "1");
    }
    splits.forEach(([, value], i) => {
      const spot = x(Number(value) / Math.LN10);
      svg +=
        i === plan
          ? rect(spot, 179, 12, "warm halo")
          : dot(spot, 179, 4, "cold");
    });
    const k = Math.exp(Number(log));
    const explanation = [
      "Each slot holds one endpoint root. The counts of both interior roots are nearly equal across slots.",
      "The first slot now holds both endpoint types. The counts of the positive interior root are unchanged from the cyclic split.",
      "The endpoint roots stay where they were in trial 1. Changing only the interior counts cuts the cost again.",
      "Keep the endpoint roots in their cyclic slots. Swap eight positive interior roots from slot 1 for four negative ones from each other slot.",
    ][plan];
    return {
      svg,
      rows,
      table,
      log,
      k,
      headline: `K ≈ ${price(k)}`,
      detail: `${name}. ${explanation}`,
      title: `${name}. Positive interior counts relative to 50 million are ${shifts.map(signs).join(", ")}. The square marks a cost of about ${price(k)}. The table lists all four counts.`,
    };
  }

  // Indexed by signed t + 7, from moments/cases/moves.csv.
  const moves = [
    "36.731713262403",
    "33.206218914335",
    "29.680724566266",
    "26.155230218198",
    "22.629735870130",
    "19.104241522061",
    "15.578747173993",
    "12.053252825924",
    "9.597070029837",
    "7.834322855810",
    "6.071575681785",
    "6.357553074111",
    "8.120300248158",
    "9.883047422207",
    "11.645794596259",
  ];
  function moments(pairs, reverse) {
    const t = (reverse ? -1 : 1) * pairs;
    const log = moves[7 + t];
    const k = Math.exp(Number(log));
    const L = 1e12;
    const rows = [
      [L + 1 + t, L - t, 0],
      [L - t, L + t, 1],
    ];
    const table = rows.map(([a, b, c]) => [
      count("L", a - L),
      count("L", b - L),
      String(c),
    ]);
    const labels = reverse ? [5, 8, 11, 14, 17] : [2, 3, 4, 5, 6];
    const y = (e) => 164 - (126 * (e - labels[0])) / (labels[4] - labels[0]);
    let svg =
      text(7, 16, "Amplitude cost K", "start", "ink") +
      text(345, 16, reverse ? "Reverse" : "Forward", "end", "chosen");
    for (const e of labels) {
      svg +=
        text(43, y(e) + 4.5, powers(e), "end") +
        line(54, y(e), 338, y(e), e === labels[0] ? "axis" : "grid");
    }
    const points = moves
      .slice(0, 8)
      .map((_, j) => [
        57 + 40 * j,
        y(Number(moves[7 + (reverse ? -j : j)]) / Math.LN10),
      ]);
    svg += trace(points);
    points.forEach(([x, v], j) => {
      svg += j === pairs ? rect(x, v, 12, "warm halo") : dot(x, v, 3.6, "cold");
      svg += text(x, 184, j, "middle", j === pairs ? "chosen" : "");
    });
    svg += text(196, 207, "Pairs exchanged");
    const explanation =
      t === 0
        ? "Both slots start with a trillion copies of each frequent root. Slot 1 also gets one extra a. Slot 2 gets the root at 1."
        : t === 3
          ? "Three forward exchanges give the unique best split with the root at 1 in slot 2. A fourth exchange raises K to about 577."
          : t < 0
            ? "Slot 1 receives b in each exchange. Every step in this direction increases the cost."
            : t < 3
              ? "Slot 1 receives a in each exchange. The cost keeps falling until the third exchange."
              : "Slot 1 receives a in each exchange. Returning to three exchanges lowers K to about 433.";
    return {
      svg,
      rows,
      table,
      t,
      log,
      k,
      headline: `K ≈ ${price(k)}`,
      detail: `t = ${signs(t)}. ${explanation}`,
      title: `${pairs} ${reverse ? "reverse" : "forward"} exchanges give a cost of about ${price(k)}. The vertical axis is logarithmic. The table gives both slot counts.`,
    };
  }

  // Pressure, Figure 1. x runs left to right on [-1,1].
  function magnitudes(L, x) {
    const t6 = 1 - 2 * (1 - x * x) * (4 * x * x - 1) ** 2;
    const base = (Math.sqrt(5 + 4 * t6) / 3) ** L;
    return [base, (base * (1 - x)) / 2];
  }
  function pressure(L, mark) {
    const inputs = [-1, -0.5, 0.5, 1];
    const x = inputs[mark];
    const degrees = [3 * L, 3 * L + 1];
    const sample = magnitudes(L, x);
    const sixth = (1 - 3 * L) / 2;
    const px = (v) => 42 + 149 * (v + 1);
    const py = (v) => 167 - 125 * v;
    let svg =
      line(10, 13, 39, 13, "trace") +
      text(47, 17, "Slot 1", "start") +
      line(191, 13, 220, 13, "second-curve") +
      text(228, 17, "Slot 2", "start");
    for (const v of [0, 0.5, 1]) {
      svg +=
        line(px(-1), py(v), px(1), py(v), v ? "grid" : "axis") +
        text(32, py(v) + 4, v === 0.5 ? "½" : v, "end");
    }
    for (const v of [...inputs, 0]) {
      const name =
        v === 0.5 ? "½" : v === -0.5 ? "−½" : String(v).replace("-", "−");
      svg +=
        line(px(v), py(0), px(v), py(1), v === x ? "probe" : "grid") +
        text(px(v), 188, name, "middle", v === x ? "chosen" : "");
    }
    // Cosine spacing resolves the two narrow endpoint peaks.
    const points = Array.from({ length: 361 }, (_, j) => {
      const v = -Math.cos((Math.PI * j) / 360);
      return [px(v), ...magnitudes(L, v).map(py)];
    });
    svg +=
      trace(points.map(([u, v]) => [u, v])) +
      trace(
        points.map(([u, , v]) => [u, v]),
        "second-curve",
      );
    svg +=
      dot(px(x), py(sample[1]), 6.6, "ring") +
      dot(px(x), py(1), 3.4, "cold") +
      text(190, 209, "Input x");
    const percent = sample[1] * 100;
    const point = String(x).replace("-", "−");
    return {
      svg,
      degrees,
      sample,
      sixth,
      k: 1,
      x,
      headline: `K = 1 · Sixth moment ${signs(sixth)}`,
      detail: `At x = ${point}, slot 1 reaches 100% of its peak and slot 2 reaches ${percent}%. The two degrees are ${degrees[0]} and ${degrees[1]}. Both peak at −1.`,
      title: `L = ${L}. The solid curve peaks at −1, −0.5, 0.5 and 1. The dashed curve reaches its only maximum at −1. The marked input is ${point}.`,
    };
  }

  function view(kind, first, second = 0) {
    const valid = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
    if (kind === "clusters" && valid(first, 0, 3)) return clusters(first);
    if (kind === "moments" && valid(first, 0, 7) && valid(second, 0, 1))
      return moments(first, second);
    if (kind === "pressure" && valid(first, 1, 12) && valid(second, 0, 3))
      return pressure(first, second);
    throw new RangeError("Invalid example setting");
  }

  function mount(root) {
    const form = root.querySelector("form");
    const field = (name) => form.elements.namedItem(name);
    const refresh = () => {
      const first = Number(field("first").value);
      const second = field("second");
      const state = view(
        root.dataset.experiment,
        first,
        second ? Number(second.value) : 0,
      );
      for (const el of root.querySelectorAll("[data-number]")) {
        el.textContent = field(el.dataset.number).value;
      }
      const svg = root.querySelector("svg");
      svg.innerHTML = state.svg;
      svg.setAttribute("aria-label", state.title);
      root.querySelector("[data-readout]").textContent = state.headline;
      root.querySelector("[data-note]").textContent = state.detail;
      for (const cell of root.querySelectorAll("[data-cell]")) {
        const [i, j] = cell.dataset.cell.split("-").map(Number);
        cell.textContent = state.table[i][j];
      }
    };
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    form.addEventListener("submit", (event) => event.preventDefault());
    refresh();
    form.hidden = false;
  }
  if (typeof module !== "undefined" && module.exports)
    module.exports = { view, magnitudes, mount };
  if (typeof document !== "undefined") {
    for (const root of document.querySelectorAll("[data-peak-example]"))
      mount(root);
  }
})();
