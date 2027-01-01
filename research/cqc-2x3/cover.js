// The choices are exact on the slider lattice. Only the illustration uses SVG units.
(function () {
  "use strict";
  const local = typeof module !== "undefined" && module.exports;
  const groups = local ? require("./cover-data.js") : cqcRectangles;
  const step = 50000, units = 2000;
  const active = Array.from({ length: units + 1 }, () => []);
  const names = {
    B: "Two bounded scores · §5.1",
    U: "One scaled score · §5.2",
    T: "One disk estimate · §5.4",
    small: "Small means · Appendix B",
    cap: "Nearly certain outcome · Appendix C",
    plane: "Supporting plane · §3 and §8.5",
    axis: "One fair readout · §3",
    product: "Pure qubit · §1.3",
    outside: "No compatible qubit state",
  };
  // Match the plotting order. A shared edge can have several valid witnesses.
  for (const type of "TUB") {
    for (const [group, rows] of Object.entries(groups)) {
      if (!group.startsWith(type)) continue;
      rows.forEach((box, i) => {
        const [l, r, a, b] = box;
        const witness = { type, group, row: i + 1, box, l, r };
        for (let z = Math.ceil(a / step); z * step <= b; z++) active[z].push(witness);
      });
    }
  }
  const fixed = type => Object.freeze({ type });
  const outside = fixed("outside"), product = fixed("product"), axis = fixed("axis");
  const small = fixed("small"), cap = fixed("cap"), plane = fixed("plane");

  function locate(a, b) {
    const x = Math.min(a, b), z = Math.max(a, b);
    if (!Number.isInteger(a) || !Number.isInteger(b) || x < 0 || z > units) {
      throw new RangeError("Means must be integers from 0 through 2000 in slider units.");
    }
    const radius = x * x + z * z;
    if (radius > units * units) return outside;
    if (radius === units * units) return product;
    if (x === 0) return axis;
    if (z <= 400) return small;
    if (z >= 1999) return cap;
    const X = x * step;
    for (const tile of active[z]) if (tile.l <= X && X <= tile.r) return tile;
    return plane;
  }

  // Inclusive ranges of zero-based addresses checked in CheckedSelection.lean.
  // A point on a shared edge has several witnesses. Report all of them.
  const ranges = [
    [0,2], [4,6], [8,8], [11,12], [14,17], [19,19],
    [24,25], [27,28], [31,35], [37,38], [41,42], [46,46],
    [50,50], [52,52], [54,56], [59,60], [62,64], [68,68],
    [72,74], [76,77], [79,79], [82,83], [85,86], [91,91],
    [93,96], [100,100], [103,105], [107,107], [115,115], [117,119],
    [132,133], [138,138], [141,141], [143,143], [147,147], [149,149],
    [151,151], [183,183], [190,190], [196,196], [201,202], [216,216],
    [218,219], [222,222], [224,224], [230,230], [235,235], [238,238],
    [242,242], [252,252], [257,259], [262,263], [275,275], [281,283],
    [294,295], [301,302], [316,317], [328,328], [340,340], [351,351],
    [363,363], [408,409], [420,420], [441,441], [460,460], [471,471],
    [490,490], [983,985], [992,992], [1022,1023], [1272,1752],
  ];
  const selected = ranges.flatMap(([lo, hi]) =>
    Array.from({ length: hi - lo + 1 }, (_, j) => lo + j));
  const catalogue = Object.keys(groups).sort().flatMap(name => groups[name]);
  const proved = Array.from({ length: units + 1 }, () => []);
  for (const row of selected) {
    const [left, right, lo, hi] = catalogue[row];
    for (let z = Math.ceil(lo / step); z * step <= hi; z++) {
      proved[z].push({ row, left, right });
    }
  }

  function provedRows(a, b) {
    const z = Math.max(a, b), x = Math.min(a, b) * step;
    if (!Number.isInteger(a) || !Number.isInteger(b) || x < 0 || z > units) {
      throw new RangeError("Means must be integers from 0 through 2000 in slider units.");
    }
    const rows = [];
    for (const t of proved[z]) if (t.left <= x && x <= t.right) rows.push(t.row);
    return rows;
  }

  function fraction(a, b) {
    const where = locate(a, b);
    if (where === outside || where === product) return null;
    if (where === axis) return { mantissa: 0, exponent: 0 };
    const x = BigInt(Math.min(a, b)), z = BigInt(Math.max(a, b)), u = BigInt(units);
    const n = x * x * (u * u - z * z);
    const d = 10n ** 14n * u ** 4n + n;
    // Divide only after scaling. Dropping the remainder preserves a lower bound.
    let m = n * 10n ** 16n, exponent = -14;
    while (m < 100n * d) { m *= 10n; exponent--; }
    return { mantissa: Number(m / d), exponent };
  }

  function spectrum(a) {
    if (!Number.isInteger(a) || a < 5000 || a > 10000) throw new RangeError("Eigenvalue outside the slider.");
    // The comparison is made in units of 10^-8, before formatting.
    const b = 10000 - a, p = a * a + b * b;
    return { b, p, within: 200000000n * BigInt(p) <= 11282564733503297n, length: a - b };
  }

  if (local) {
    module.exports = { locate, fraction, provedRows, spectrum };
    return;
  }

  const get = name => document.getElementById("cover-" + name);
  const decimal = u => (u / units).toFixed(4);
  const fixedPoint = n => (n / 1e8).toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
  const power = n => String(n).replace(/[-0-9]/g, s => s === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[s]);
  const a = get("a"), b = get("b");
  const explanations = {
    outside: "These means would require a qubit Bloch vector longer than one.",
    product: "The squared means sum to one. The state is a product and the gap is zero.",
    axis: "At least one binary measurement has equally likely outcomes. The gap can vanish for a nonproduct record.",
    small: "Both means are at most 0.2. The small-square estimate covers the entire range.",
    cap: "The larger mean is at least 0.9995. The endpoint estimates cover this narrow cap.",
    plane: "The point lies beyond the rectangles. A tangent plane supports the entropy difference on the entire conditional disk.",
  };

  function show() {
    const p = a.valueAsNumber, q = b.valueAsNumber;
    const x = Math.min(p, q), z = Math.max(p, q);
    const result = locate(p, q);
    get("av").textContent = decimal(p);
    get("bv").textContent = decimal(q);
    a.setAttribute("aria-valuetext", decimal(p));
    b.setAttribute("aria-valuetext", decimal(q));
    const sx = 32 + 192 * x / units, sy = 218 - 192 * z / units;
    get("dot").setAttribute("cx", sx);
    get("dot").setAttribute("cy", sy);
    get("guides").setAttribute("d", "M32 " + sy + "H" + sx + "V218");
    const box = get("box");
    box.setAttribute("visibility", result.box ? "visible" : "hidden");
    get("title").textContent = names[result.type];
    let description = explanations[result.type];
    if (result.box) {
      const [l, r, lo, hi] = result.box;
      box.setAttribute("x", 32 + 192 * l / 1e8);
      box.setAttribute("y", 218 - 192 * hi / 1e8);
      box.setAttribute("width", 192 * (r - l) / 1e8);
      box.setAttribute("height", 192 * (hi - lo) / 1e8);
      description = "Certificate " + result.group + ", rectangle " + result.row +
        ". It covers " + fixedPoint(l) + " ≤ x ≤ " + fixedPoint(r) +
        " and " + fixedPoint(lo) + " ≤ z ≤ " + fixedPoint(hi) + ".";
    }
    get("certificate").textContent = description;
    const rows = provedRows(p, q);
    get("verified").hidden = !rows.length;
    get("verified").textContent = rows.length ?
      "Lean verifies " + (rows.length === 1 ? "row " : "rows ") + rows.join(", ") +
      " here. The gap is at least the product of the measured informations divided by " +
      (z >= 500 ? "6,400,000,000." : "10,000,000,000.") : "";
    const rate = fraction(p, q);
    get("rate").textContent = rate && rate.mantissa ?
      "For a nonproduct, the gap is at least " + (rate.mantissa / 100).toFixed(2) +
      " × 10" + power(rate.exponent) + " times the quantum mutual information." : "";
  }
  const presets = { corner: [80, 700], fair: [0, 1200], middle: [940, 1420], tail: [200, 1900],
                    tangent: [1200, 1540], pure: [1200, 1600] };
  for (const [name, pair] of Object.entries(presets)) {
    get(name).addEventListener("click", () => {
      a.value = pair[0];
      b.value = pair[1];
      show();
      a.focus({ preventScroll: true });
    });
  }
  a.addEventListener("input", show);
  b.addEventListener("input", show);
  show();
  get("selection").setAttribute("visibility", "visible");
  get("reader").hidden = false;

  // Use the same closed rectangles as the point query, in physical units.
  const lambda = get("lambda");
  const shade = ["M32 224V184H72V224Z"];
  for (const i of selected) {
    const [l, r, b, t] = catalogue[i].map(v => v / 500000);
    shade.push("M" + (32 + l) + " " + (224 - b) + "V" + (224 - t) + "H" + (32 + r) + "V" + (224 - b) + "Z");
  }
  get("shade").setAttribute("d", shade.join(""));
  function updateSpectrum() {
    const value = lambda.valueAsNumber;
    const { b, p, within, length } = spectrum(value);
    const r = length / 50, u = r / Math.SQRT2;
    get("arc").setAttribute("d", r ? "M32 " + (224 - r) + "A" + r + " " + r + " 0 0 1 " + (32 + u) + " " + (224 - u) : "M32 224");
    get("radial-dot").setAttribute("cx", 32 + u);
    get("radial-dot").setAttribute("cy", 224 - u);
    const shown = (value / 10000).toFixed(4);
    lambda.setAttribute("aria-valuetext", shown);
    get("lambda-v").textContent = shown;
    get("other").textContent = (b / 10000).toFixed(4);
    get("p").textContent = (p / 100000000).toFixed(8);
    get("verdict").textContent = within ?
      "Within the proven purity range. Lean covers all complementary bases." :
      value === 10000 ? "Pure qubit. The joint state is a product, so the gap is zero." :
      "Above the threshold. This purity test is inconclusive. The unrestricted preprint still applies.";
  }
  lambda.addEventListener("input", updateSpectrum);
  for (const [name, value] of Object.entries({ example: 6700, "just-in": 6790, "just-out": 6791 })) {
    get(name).addEventListener("click", () => {
      lambda.value = value;
      updateSpectrum();
      lambda.focus({ preventScroll: true });
    });
  }
  updateSpectrum();
  get("purity").hidden = false;
})();
