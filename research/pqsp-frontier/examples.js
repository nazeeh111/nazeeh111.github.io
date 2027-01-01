// The paper supplies the polynomial and both asymptotic coefficients.
// The third experiment is an illustrative inventory on the [-1, 1] scale.
(() => {
  "use strict";
  const seq = (length) => Array.from({ length }, (_, i) => i);
  const requireInt = (n, min, max) => {
    if (!Number.isInteger(n) || n < min || n > max)
      throw new RangeError("Control out of range");
    return n;
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function fraction(a, b) {
    const d = gcd(a, b);
    return d === b ? String(a / d) : a / d + "/" + b / d;
  }
  const pos = (x) => Number(x.toFixed(3));
  const txt = (x, y, s, style = "ink", anchor = "middle") =>
    '<text x="' +
    pos(x) +
    '" y="' +
    pos(y) +
    '" text-anchor="' +
    anchor +
    '" class="' +
    style +
    '">' +
    s +
    "</text>";
  const line = (a, b, c, d, style = "guide") =>
    '<line x1="' +
    pos(a) +
    '" y1="' +
    pos(b) +
    '" x2="' +
    pos(c) +
    '" y2="' +
    pos(d) +
    '" class="' +
    style +
    '"/>';
  const dot = (x, y, r, style) =>
    '<circle cx="' +
    pos(x) +
    '" cy="' +
    pos(y) +
    '" r="' +
    r +
    '" class="' +
    style +
    '"/>';
  const box = (x, y, w, h, style) =>
    '<rect x="' +
    pos(x) +
    '" y="' +
    pos(y) +
    '" width="' +
    pos(w) +
    '" height="' +
    pos(h) +
    '" class="' +
    style +
    '"/>';
  const curve = (style, pts) =>
    '<polyline class="' +
    style +
    '" points="' +
    pts.map(([x, y]) => pos(x) + "," + pos(y)).join(" ") +
    '"/>';
  function figure(
    key,
    height,
    title,
    description,
    body,
    number,
    headline,
    detail,
    values,
  ) {
    return {
      height,
      title,
      description,
      number,
      headline,
      detail,
      svg:
        '<title id="' +
        key +
        '-title">' +
        title +
        '</title><desc id="' +
        key +
        '-desc">' +
        description +
        "</desc>" +
        body,
      table: values.map((v) => [String(v)]),
    };
  }

  // Two endpoint roots and four copies of G. Sample a graph on a 0.01
  // grid, but determine peak positions from the continuous functions.
  function factors(k, apart) {
    if (k === 2) return apart ? ["0GG", "1GG"] : ["01G", "GGG"];
    return apart ? ["0G", "1G", "GG"] : ["01", "GG", "GG"];
  }
  function squared(group, t) {
    let y = 1;
    for (const item of group)
      y *=
        item === "0"
          ? t * t
          : item === "1"
            ? (1 - t) ** 2
            : (t - 0.5) ** 2 + 0.25;
    return y;
  }
  function norm2(group) {
    return squared(
      group,
      group.includes("0") ? (group.includes("1") ? 0.5 : 1) : 0,
    );
  }
  const sixX = (i) => 40 + 3 * i;
  const sixY = (y) => 256 - 148 * y;
  function six(tick, k, apart) {
    requireInt(tick, 0, 100);
    requireInt(k, 2, 3);
    requireInt(apart, 0, 1);
    const groups = factors(k, apart),
      q = 6 / k;
    const denominator = groups.reduce((d, g) => d / norm2(g), 1);
    const cost = fraction(54 ** 2, denominator),
      fourth = fraction(54 ** 4, denominator ** 2);
    const best = k === 3 ? "729/64" : "729/128";
    const pattern = apart ? "Separate" : "Together";
    const x = tick / 100,
      number = x.toFixed(2);
    // On the slider grid the squared magnitudes have denominator 100^(2q).
    // Multiplication by 2000 stays below 2^53, even in a cubic.
    const values = groups.map((g) => {
      const unit = 100 ** (2 * q);
      const peak = norm2(g) * unit;
      const observed = Math.round(squared(g, x) * unit);
      return (Math.floor((2000 * observed + peak) / (2 * peak)) / 1000).toFixed(
        3,
      );
    });
    const ratio = apart ? (k === 3 ? 16 : 32) : 1;
    const all = k === 3 ? 15 : 10,
      together = k === 3 ? 3 : 4;
    const same = apart ? all - together : together;
    const title =
      k + " factors · endpoints " + pattern.toLowerCase() + " · t = " + number;
    const headline = "Signal multiplier K² = " + cost;
    const detail = apart
      ? "Separating the two real roots multiplies K² by " +
        ratio +
        " and the trial term K⁴ by " +
        ratio ** 2 +
        ", compared with grouping them together."
      : "This is the minimum. " +
        together +
        " of " +
        all +
        " partitions attain it. Separating the two real roots multiplies the trial term K⁴ by " +
        (k === 3 ? 256 : 1024) +
        ".";
    const names = ["A", "B", "C"];
    const description =
      groups
        .map((g, i) => names[i] + " holds " + g.split("").join(", "))
        .join(". ") +
      ". At t = " +
      number +
      " their squared magnitudes relative to their own peaks are " +
      values.join(", ") +
      ". " +
      headline +
      ".";
    let body = "";
    groups.forEach((group, i) => {
      const cx = ((i + 0.5) * 356) / k;
      body += txt(cx, 17, "Factor " + names[i], "name" + i);
      [...group].forEach((label, j) => {
        const px = cx + 36 * (j - (group.length - 1) / 2);
        body +=
          label === "G"
            ? box(px - 13, 32, 26, 26, "copy")
            : dot(px, 45, 14, "endroot");
        body += txt(px, 50, label, label === "G" ? "ink" : "inverse");
      });
      if (i > 0) body += line((i * 356) / k, 3, (i * 356) / k, 63);
    });
    body += txt(5, 88, "Squared magnitude relative to peak", "ink", "start");
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      const py = sixY(f);
      body += line(40, py, 340, py, f === 0 ? "axis" : "guide");
      if (f === 0 || f === 1 || f === 0.5)
        body += txt(28, py + 5, String(f), "tick", "end");
    }
    for (const i of [0, 25, 50, 75, 100]) {
      body +=
        line(sixX(i), 256, sixX(i), 261, "axis") +
        txt(sixX(i), 278, String(i / 100), "tick");
    }
    body +=
      line(40, 108, 40, 256, "axis") +
      line(sixX(tick), 101, sixX(tick), 257, "probe");
    // Identical factors share one trace and an explicit legend.
    const unique = [...new Set(groups)];
    unique.forEach((group, i) => {
      const pts = seq(101).map((j) => [
        sixX(j),
        sixY(squared(group, j / 100) / norm2(group)),
      ]);
      body += curve("f" + i, pts);
    });
    unique.forEach((group, i) => {
      const y = sixY(squared(group, x) / norm2(group));
      const l = unique.length === 3 ? 48 + i * 109 : 67 + 139 * i;
      const label = groups
        .map((g, n) => (g === group ? names[n] : ""))
        .filter(Boolean)
        .join(" = ");
      body +=
        line(l, 305, l + 27, 305, "f" + i) +
        txt(l + 36, 310, label, "ink", "start");
      body += dot(sixX(tick), y, 4.3, "p" + i);
    });
    return figure(
      "six",
      324,
      title,
      description,
      body,
      number,
      headline,
      detail,
      [
        k,
        q,
        pattern,
        groups.map((s) => s.split("").join(" ")).join(" · "),
        same + " of " + all,
        number,
        values.join(" · "),
        "1/2916",
        cost,
        best,
        fourth,
        ratio ** 2 + "×",
      ],
    );
  }

  // Keep the three rational coefficients separate from the degree-six example.
  function exponents(k) {
    const c = Math.ceil((2 * (k - 1)) / 3);
    return [
      [Math.floor((k * k) / 4), k],
      [c * (c - 1) + 4 * c * (k - c), 4 * k],
      [Math.floor((k * (3 * k - 1)) / 4), 2 * k],
    ];
  }
  function powerX(k) {
    return 43 + 44.5 * Math.log2(k / 2);
  }
  function powerY(v) {
    return 211 - 830 * (v - 0.2);
  }
  function powers(k) {
    requireInt(k, 2, 128);
    const number = String(k),
      bounds = exponents(k);
    const coeff = bounds.map(([a, b]) => fraction(a, b * k));
    const raw = bounds.map(([a, b]) => fraction(a, b));
    const title = "Leading exponents per factor at k = " + k;
    const headline =
      k === 2
        ? "Both exponents equal 1/4 per factor"
        : "Per factor, " + coeff[0] + " to " + coeff[1];
    const detail =
      "At width " +
      k +
      ", the lower example gives exponent " +
      raw[0] +
      " for the whole product. Balancing the endpoints gives an upper exponent of " +
      raw[1] +
      ".";
    const description =
      detail +
      " Before balancing, the upper exponent is " +
      raw[2] +
      ". The plot divides each exponent by " +
      k +
      " at the pointer.";
    let body = txt(7, 19, "Exponent per factor", "ink", "start");
    for (const mark of [20, 25, 30, 35, 40]) {
      const py = powerY(mark / 100);
      body +=
        line(43, py, 310, py, mark === 20 ? "axis" : "guide") +
        txt(35, py + 5, (mark / 100).toFixed(2), "tick", "end");
    }
    for (const [v, t] of [
      [1 / 3, "1/3"],
      [1 / 4, "1/4"],
    ]) {
      body +=
        line(43, powerY(v), 315, powerY(v), "limit") +
        txt(323, powerY(v) + 5, t, "ink", "start");
    }
    for (const n of [2, 4, 8, 16, 32, 64, 128]) {
      body +=
        line(powerX(n), 211, powerX(n), 216, "axis") +
        txt(powerX(n), 234, String(n), "tick");
    }
    body +=
      line(43, 45, 43, 211, "axis") +
      txt(175, 258, "Factors k · log scale", "ink");
    const x = powerX(k);
    body += line(x, 37, x, 211, "probe");
    const series = ["lower", "upper", "prior"];
    for (const i of [2, 0, 1]) {
      const pts = seq(127).map((h) => {
        const [a, b] = exponents(h + 2)[i];
        return [powerX(h + 2), powerY(a / (b * (h + 2)))];
      });
      body += curve(series[i], pts);
    }
    [2, 0, 1].forEach((i) => {
      const [a, b] = bounds[i];
      body += dot(x, powerY(a / (b * k)), 4.5, "mark-" + series[i]);
    });
    for (const [p, i, t] of [
      [6, 2, "Two ends"],
      [125, 1, "Balanced"],
      [247, 0, "Lower"],
    ])
      body +=
        line(p, 282, p + 22, 282, series[i]) +
        txt(p + 29, 287, t, "ink", "start");
    return figure(
      "powers",
      299,
      title,
      description,
      body,
      number,
      headline,
      detail,
      [
        k,
        Math.floor(k / 2),
        Math.ceil((2 * (k - 1)) / 3),
        raw[0],
        raw[2],
        raw[1],
        coeff[0],
        coeff[2],
        coeff[1],
      ],
    );
  }

  function distance(r) {
    requireInt(r, 0, 31);
    const d = (1 + r) ** 2;
    const number = String(r),
      side = 192 / (1 + r),
      per = fraction(1024, d),
      A = fraction(1024 + d, d);
    const title = "Weight of 1,024 roots at radius " + r;
    const headline = "Effective count per factor = " + per;
    const detail =
      "The degree per factor stays at 1,024. Each root contributes " +
      fraction(1, d) +
      ", so the base 1 + Z/k equals " +
      A +
      ".";
    const description =
      "A square of 32 by 32 units has a shaded square with side 32/" +
      (1 + r) +
      ". " +
      detail;
    let grid = "";
    for (let i = 1; i < 32; i++) {
      const t = 8 + 6 * i;
      grid += "M" + t + " 8v192M8 " + t + "h192";
    }
    let body =
      box(8, 8, 192, 192, "tile") +
      box(8, 8, side, side, "share") +
      '<path class="net" d="' +
      grid +
      '"/>' +
      box(8, 8, 192, 192, "frame");
    for (const [i, [name, value]] of [
      ["Degree", "1,024"],
      ["Weight", per],
      ["Base", A],
    ].entries()) {
      body +=
        txt(219, 30 + 64 * i, name, "tick", "start") +
        txt(219, 52 + 64 * i, value, i === 1 ? "weight" : "ink", "start");
    }
    body += txt(104, 222, "32 × 32 units", "tick");
    return figure(
      "distance",
      233,
      title,
      description,
      body,
      number,
      headline,
      detail,
      [
        r,
        "16,384",
        16,
        "1,024",
        fraction(1, d),
        fraction(16384, d),
        per,
        A,
        "1",
      ],
    );
  }

  function view(key, tick, width, apart) {
    if (key === "six") return six(tick, width, apart);
    if (key === "powers") return powers(tick);
    if (key === "distance") return distance(tick);
    throw new RangeError("Unknown experiment");
  }
  function mount(panel) {
    const form = panel.querySelector("form"),
      svg = panel.querySelector("svg");
    const controls = ["first", "second", "third"].map((name) =>
      form.elements.namedItem(name),
    );
    const headline = panel.querySelector("[data-readout]"),
      note = panel.querySelector("[data-note]");
    const number = panel.querySelector("[data-number]"),
      cells = panel.querySelectorAll("[data-cell]");
    function refresh() {
      const v = view(
        panel.dataset.experiment,
        ...controls.map((el) => (el ? Number(el.value) : undefined)),
      );
      svg.innerHTML = v.svg;
      svg.setAttribute("aria-label", v.title);
      number.textContent = v.number;
      controls[0].setAttribute("aria-valuetext", v.number);
      for (const cell of cells) {
        const [i, j] = cell.dataset.cell.split("-");
        cell.textContent = v.table[i][j];
      }
      if (headline.textContent !== v.headline)
        headline.textContent = v.headline;
      if (note.textContent !== v.detail) note.textContent = v.detail;
    }
    form.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    refresh();
    form.hidden = false;
  }
  if (typeof document !== "undefined")
    document.querySelectorAll("[data-frontier-example]").forEach(mount);
  if (typeof module !== "undefined") module.exports = { view, mount };
})();
