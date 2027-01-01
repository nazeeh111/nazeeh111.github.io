/* Two complementary studies on balanced complex factors.
   Scaled displacements and dyadic isolation intervals are in the source data. */
"use strict";
(() => {
  const cases = {
  "compression": [
    {
      "degree": 986,
      "height": 14,
      "bits": 35,
      "a_numerators": [
        5530708947,
        5530708948
      ],
      "marked_factor": {
        "minus_one": 1,
        "shifted": 492
      },
      "other_factor": {
        "minus_one": 0,
        "shifted": 493
      },
      "cost": {
        "base": [
          5,
          1
        ],
        "power": [
          493,
          985
        ]
      }
    },
    {
      "degree": 986,
      "height": 13,
      "bits": 40,
      "a_numerators": [
        166714660924,
        166714660925
      ],
      "marked_factor": {
        "minus_one": 1,
        "shifted": 492
      },
      "other_factor": {
        "minus_one": 0,
        "shifted": 493
      },
      "cost": {
        "base": [
          197,
          34
        ],
        "power": [
          493,
          985
        ]
      }
    },
    {
      "degree": 986,
      "height": 15,
      "bits": 40,
      "a_numerators": [
        185710220657,
        185710220658
      ],
      "marked_factor": {
        "minus_one": 1,
        "shifted": 492
      },
      "other_factor": {
        "minus_one": 0,
        "shifted": 493
      },
      "cost": {
        "base": [
          985,
          226
        ],
        "power": [
          493,
          985
        ]
      }
    },
    {
      "degree": 987,
      "height": 14,
      "bits": 40,
      "a_numerators": [
        176914643258,
        176914643259
      ],
      "marked_factor": {
        "minus_one": 1,
        "shifted": 493
      },
      "other_factor": {
        "minus_one": 0,
        "shifted": 493
      },
      "cost": {
        "base": [
          986,
          197
        ],
        "power": [
          493,
          986
        ]
      }
    },
    {
      "degree": 1971,
      "height": 14,
      "bits": 40,
      "a_numerators": [
        126594414753,
        126594414754
      ],
      "marked_factor": {
        "minus_one": 1,
        "shifted": 985
      },
      "other_factor": {
        "minus_one": 0,
        "shifted": 985
      },
      "cost": {
        "base": [
          10,
          1
        ],
        "power": [
          985,
          1970
        ]
      }
    }
  ],
  "displaced": [
    {
      "x": "5/32",
      "r": "1/512",
      "need": 14480,
      "left": 1875155027200,
      "right": 129504969
    },
    {
      "x": "157/1024",
      "r": "1/1024",
      "need": 14481,
      "left": 3475689440000,
      "right": 240026601
    },
    {
      "x": "1/8",
      "r": "1/1024",
      "need": 14377,
      "left": 1543965104000,
      "right": 107395971
    },
    {
      "x": "1",
      "r": "1",
      "need": 12997,
      "left": 54156918784000,
      "right": 4167171801
    },
    {
      "x": "0",
      "r": "1/64",
      "need": 6583,
      "left": 12025600,
      "right": 1827
    }
  ],
  "supplies": [
    12800,
    13600,
    14400,
    14480,
    14481,
    15200,
    16000,
    16800,
    17600,
    18400,
    19200,
    20000,
    20800,
    21600,
    22400,
    23200,
    24000,
    24800,
    25600,
    26400,
    27200,
    28000,
    28800,
    29600,
    30400,
    31200,
    32000,
    32800,
    33600,
    34400,
    35200,
    36000,
    36800,
    37600,
    38400,
    39200,
    40000,
    40800,
    41600
  ]
};
  const seq = (n) => Array.from({ length: n }, (_, i) => i);
  const num = (n) => n.toLocaleString("en-US");
  const fraction = (a, b) => {
    let x = Math.abs(a),
      y = b;
    while (y) [x, y] = [y, x % y];
    const numer = a / x,
      denom = b / x;
    return (denom === 1 ? String(numer) : numer + "/" + denom).replace(
      "-",
      "−",
    );
  };
  const coord = (n) => String(+n.toFixed(2));
  const line = (x, y, u, v, cls = "grid") =>
    `<line x1="${coord(x)}" y1="${coord(y)}" x2="${coord(u)}" y2="${coord(v)}" class="${cls}"/>`;
  const label = (x, y, t, cls = "", anchor = "middle") =>
    `<text x="${coord(x)}" y="${coord(y)}" text-anchor="${anchor}" class="${cls}">${t}</text>`;
  const dot = (x, y, r, cls) =>
    `<circle cx="${coord(x)}" cy="${coord(y)}" r="${r}" class="${cls}"/>`;
  const box = (x, y, w, h, cls) =>
    `<rect x="${coord(x)}" y="${coord(y)}" width="${coord(w)}" height="${coord(h)}" class="${cls}"/>`;
  const alt = (name, t, d) =>
    `<title id="${name}-title">${t}</title><desc id="${name}-desc">${d}</desc>`;

  // Only the drawing and decimal readings use the midpoint. The answer is
  // the exact rational power for the root defined by the calibration equation.
  function setOfCurves(record) {
    const { height: R, bits, a_numerators, degree: n } = record;
    const a = (a_numerators[0] + 0.5) / 2 ** bits;
    const d = Math.floor(n / 2);
    const h = (x) => R * R + (x - a) ** 2;
    return seq(129).map((i) => {
      const x = (i - 64) / 64;
      return [
        ((1 + x) / 2) * (h(x) / h(1)) ** ((n - d - 1) / 2),
        (h(x) / h(-1)) ** (d / 2),
        ((1 + x) / 2) * (h(x) / h(1)) ** ((n - 1) / 2),
      ];
    });
  }
  const profiles = cases.compression.map(setOfCurves);
  function compression(index, i) {
    const entry = cases.compression[index],
      samples = profiles[index];
    const {
      degree: n,
      height: R,
      cost: {
        base: [p, s],
        power: [d, total],
      },
    } = entry;
    const X = (t) => 39 + t * 2.33,
      Y = (k, h) => (k === 2 ? 289 : 135) - 85 * h;
    const here = fraction(i - 64, 64);
    const cost = (p / s) ** (d / total);
    const exact =
      (s === 1 ? p : "(" + p + "/" + s + ")") + "^(" + d + "/" + total + ")";
    const values = samples[i].map((v) => v.toFixed(5));
    const title = "Degree " + num(n) + " at height " + R;
    const description =
      "Each curve is divided by its own maximum. At x = " +
      here +
      " the marked and other factors are " +
      values[0] +
      " and " +
      values[1] +
      ". The full product is " +
      values[2] +
      ".";
    let svg = alt("compression", title, description);
    svg +=
      line(10, 14, 33, 14, "trace") +
      label(39, 19, "Marked factor", "ink", "start") +
      line(195, 14, 218, 14, "other") +
      label(224, 19, "Other factor", "ink", "start") +
      line(10, 177, 33, 177, "full") +
      label(39, 182, "Full product", "ink", "start");
    for (const y of [135, 289]) {
      for (const level of [0, 0.5, 1])
        svg +=
          line(
            X(0),
            y - 85 * level,
            X(128),
            y - 85 * level,
            level ? "grid" : "axis",
          ) +
          label(30, y - 85 * level + 5, level === 0.5 ? "½" : level, "", "end");
      for (const t of [0, 32, 64, 96, 128])
        svg +=
          line(X(t), y, X(t), y + 4, "axis") +
          label(X(t), y + 19, ["−1", "−½", "0", "½", "1"][t / 32]);
      svg += line(X(i), y - 90, X(i), y + 3, "cursor");
    }
    for (const [k, cls] of ["trace", "other", "full"].entries()) {
      const pts = samples
        .map((row, t) => coord(X(t)) + "," + coord(Y(k, row[k])))
        .join(" ");
      svg += '<polyline class="' + cls + '" points="' + pts + '"/>';
    }
    svg +=
      dot(X(i), Y(0, samples[i][0]), 4.5, "marker") +
      box(X(i) - 3.4, Y(1, samples[i][1]) - 3.4, 6.8, 6.8, "unmarked") +
      dot(X(i), Y(2, samples[i][2]), 4.2, "point");
    svg += label(188, 333, "Position x = " + here, "ink");
    return {
      title,
      description,
      svg,
      height: 342,
      number: here,
      headline: "Minimum cost ≈ " + cost.toFixed(6),
      detail:
        "At x = " +
        here +
        ", the marked factor reaches " +
        values[0] +
        " of its peak and the other factor reaches " +
        values[1] +
        ". The product reaches " +
        values[2] +
        " of its own peak.",
      note:
        "Of the " +
        num(total) +
        " distant roots, " +
        num(total - d) +
        " go with the root at −1 and " +
        num(d) +
        " form the other factor.",
      table: [
        ["Degree", num(n)],
        ["Height", String(R)],
        ["Degree with −1", num(n - d)],
        ["Other degree", num(d)],
        ["Exact cost", exact],
        ["Lower numerator", String(entry.a_numerators[0])],
        ["Upper numerator", String(entry.a_numerators[1])],
        ["Denominator", "2^" + entry.bits],
      ],
    };
  }

  function displaced(index, m) {
    const { x, r, need } = cases.displaced[index];
    const pass = m >= 38400,
      certified = m >= 14481,
      ruledOut = m < need;
    const test = pass ? "Pass" : "Fail";
    const result = certified ? "Pass" : "Fail";
    const title = num(m) + " real roots at zero";
    const description =
      "Probe at x = " +
      x +
      " and r = " +
      r +
      " needs " +
      num(need) +
      " real roots. All probes together require 14,481. The separate estimate uses 16,000 and the box test needs 38,400.";
    const center = (t) => 12 + (332 * t) / 43200;
    let svg = alt("displaced", title, description);
    svg +=
      label(12, 18, "Real roots at zero", "ink", "start") +
      label(344, 18, num(m) + " available", "ink", "end");
    for (const [i, [what, level]] of [
      ["One point", need],
      ["All points and scales", 14481],
      ["Simple estimate", 16000],
      ["Two boxes", 38400],
    ].entries()) {
      const h = 56 + 61 * i;
      svg +=
        label(12, h, what, "ink", "start") +
        label(344, h, num(level), "", "end");
      svg +=
        box(12, h + 12, 332, 11, "band") +
        box(12, h + 12, center(level) - 12, 11, "cold") +
        line(center(m), h + 6, center(m), h + 29, "halo") +
        line(center(m), h + 6, center(m), h + 29, "indicator");
    }
    for (const t of [0, 10800, 21600, 32400, 43200]) {
      const x = center(t);
      svg +=
        line(x, 278, x, 283, "axis") +
        label(
          x,
          299,
          num(t),
          "",
          t === 0 ? "start" : t === 43200 ? "end" : "middle",
        );
    }
    svg += line(12, 278, 344, 278, "axis");
    svg +=
      box(14, 323, 18, 9, "cold") +
      label(39, 332, "Count to reach", "ink", "start") +
      line(201, 318, 201, 337, "indicator") +
      label(211, 332, "Available", "ink", "start");
    const headline = pass
      ? "Both checks pass"
      : certified
        ? "Count proved, boxes fail"
        : ruledOut
          ? "Count disproved at the probe"
          : "This probe passes, another fails";
    const detail = certified
      ? "With " +
        num(m) +
        " real roots, the weighted inequality holds at every position and scale."
      : ruledOut
        ? "Only " + num(m) + " are available, so the weighted inequality fails."
        : "This probe passes. The probe at x = 157/1024 and r = 1/1024 requires 14,481, more than the " +
          num(m) +
          " available.";
    const note = pass
      ? "The two boxes can each take 19,200 distinct occurrences."
      : "The boxes are short by " +
        num(38400 - m) +
        " occurrences in total. That shortfall alone says nothing about the weighted inequality.";
    return {
      title,
      description,
      svg,
      height: 347,
      number: num(m),
      headline,
      detail:
        "At x = " +
        x +
        " and r = " +
        r +
        ", the probe needs " +
        num(need) +
        ". " +
        detail,
      note,
      table: [
        ["Degree", num(m + 2)],
        ["Position x", x],
        ["Scale r", r],
        ["Probe minimum", num(need)],
        ["At the probe", ruledOut ? "Fail" : "Pass"],
        ["All positions and scales", result],
        ["Box test", test],
        ["First box shortfall", num(Math.max(0, 19200 - m))],
      ],
    };
  }
  function view(name, a, b) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0)
      throw new RangeError("Invalid setting");
    if (
      name === "compression" &&
      a < cases.compression.length &&
      b >= 0 &&
      b <= 128
    )
      return compression(a, b);
    if (
      name === "displaced" &&
      a < cases.displaced.length &&
      b >= 0 &&
      b < cases.supplies.length
    )
      return displaced(a, cases.supplies[b]);
    throw new RangeError("Unsupported study or parameter");
  }
  function mount(panel) {
    const name = panel.dataset.experiment;
    const form = panel.querySelector("form");
    const first = form.elements.namedItem("first"),
      second = form.elements.namedItem("second");
    let last;
    function refresh() {
      const pair = first.value + "/" + second.value;
      if (last === pair) return;
      const state = view(name, Number(first.value), Number(second.value));
      last = pair;
      panel.querySelector("svg").innerHTML = state.svg;
      second.setAttribute("aria-valuetext", state.number);
      for (const [key, field] of [
        ["number", "number"],
        ["readout", "headline"],
        ["note", "detail"],
        ["explain", "note"],
      ]) {
        const e = panel.querySelector("[data-" + key + "]");
        if (e.textContent !== state[field]) e.textContent = state[field];
      }
      for (const cell of panel.querySelectorAll("[data-cell]")) {
        cell.textContent = state.table[Number(cell.dataset.cell)][1];
      }
    }
    for (const type of ["input", "change"])
      form.addEventListener(type, refresh);
    form.addEventListener("submit", (e) => e.preventDefault());
    form.elements.namedItem("restore").addEventListener("click", () => {
      first.value = "0";
      second.value = second.defaultValue;
      refresh();
    });
    refresh();
    form.hidden = false;
  }
  // Section 9.6. One root at -63 and seven at 447. For each cap
  // c=4,...,7 the optimal marked factor has degree c and peaks at 1.
  // The full modulus peaks at 3/4, where both distances have denominator 4.
  function capView(cap) {
    if (!Number.isInteger(cap) || cap < 4 || cap > 7)
      throw new RangeError("Choose a cap from 4 through 7.");
    const cost = (c) =>
      (64 * 446 ** (c - 1) * 448 ** (8 - c)) / (63.75 * 446.25 ** 7);
    const k = cost(cap);
    const multiplier = k ** 4;
    const extra = (c) => 100 * (cost(c) ** 4 - 1);
    const summary =
      "Degrees " + cap + " and " + (8 - cap) + " · cost " + k.toFixed(6);
    const detail =
      "The marked factor takes " + (cap - 1) + " of the seven copies at 447. " +
      "The trial multiplier is " + multiplier.toFixed(4) + ", about " +
      extra(cap).toFixed(2) + "% above one.";
    const title = "Optimal split for a degree cap of " + cap;
    const description =
      "One root at −63 is marked. " + detail +
      " The extra percentage falls as the cap increases from 4 to 7.";
    let svg = alt("cap", title, description);
    const group = (y, labelText, count, marked) => {
      let marks = label(10, y, labelText, "ink", "start");
      marks += label(346, y, "Degree " + count, "", "end");
      for (let i = 0; i < count; i++) {
        const x = 10 + 48 * i;
        const special = marked && i === 0;
        marks += box(x, y + 9, 42, 25, special ? "warm" : "cold");
        marks += label(x + 21, y + 26.5, special ? "−63" : "447", "cap-tile");
      }
      return marks;
    };
    svg += group(16, "Marked factor", cap, true);
    svg += group(76, "Other factor", 8 - cap, false);
    svg += label(10, 144, "Extra trials in the bound", "ink", "start");
    for (let c = 4; c <= 7; c++) {
      const i = c - 4;
      const y = 165 + 31 * i;
      const pct = extra(c);
      svg += label(10, y + 5, "Cap " + c, c === cap ? "ink" : "", "start");
      svg += box(73, y - 6, 191, 12, "band");
      svg += box(73, y - 6, (191 * pct) / 8, 12, c === cap ? "warm" : "cold");
      svg += label(346, y + 5, pct.toFixed(2) + "%", c === cap ? "ink" : "", "end");
      if (c === cap) svg += box(4, y - 13, 348, 26, "cap-active");
    }
    return { title, description, svg, summary, detail };
  }

  function mountCap(panel) {
    const form = panel.querySelector("form");
    const slider = form.elements.namedItem("cap");
    let previous;
    const update = () => {
      const cap = Number(slider.value);
      if (cap === previous) return;
      previous = cap;
      const v = capView(cap);
      panel.querySelector("svg").innerHTML = v.svg;
      panel.querySelector("[data-cap-number]").textContent = String(cap);
      panel.querySelector("[data-cap-summary]").textContent = v.summary;
      panel.querySelector("[data-cap-detail]").textContent = v.detail;
      slider.setAttribute("aria-valuetext", "At most " + cap + " per factor");
    };
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("submit", (e) => e.preventDefault());
    form.elements.namedItem("resetCap").addEventListener("click", () => {
      slider.value = slider.defaultValue;
      update();
    });
    update();
    form.hidden = false;
  }

  if (typeof module !== "undefined")
    module.exports = { view, mount, cases, profiles, capView, mountCap };
  if (typeof document !== "undefined") {
    document.querySelectorAll("[data-complex-example]").forEach(mount);
    document.querySelectorAll("[data-cap-example]").forEach(mountCap);
  }
})();
