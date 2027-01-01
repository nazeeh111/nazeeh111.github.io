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

  // Inclusive ranges of zero-based addresses checked in ExpandedRows.lean.
  // A point on a shared edge has several witnesses. Report all of them.
  const ranges = [
    [0,8], [10,20], [22,29], [31,43], [46,70], [72,86],
    [88,96], [100,101], [103,108], [114,115], [117,120], [125,125],
    [127,127], [132,133], [138,141], [143,143], [147,149], [151,152],
    [156,156], [163,163], [166,166], [168,168], [171,171], [174,174],
    [177,178], [180,183], [186,186], [188,188], [190,190], [195,197],
    [201,205], [207,207], [216,220], [222,224], [226,227], [230,230],
    [234,236], [238,240], [242,242], [245,246], [248,248], [250,250],
    [252,252], [255,255], [257,259], [262,263], [266,266], [268,269],
    [272,272], [274,275], [278,278], [280,285], [287,292], [294,295],
    [299,299], [301,303], [307,307], [316,317], [320,320], [324,324],
    [327,329], [333,333], [336,336], [340,341], [343,343], [345,346],
    [350,351], [353,353], [356,357], [359,359], [363,363], [369,369],
    [383,383], [391,391], [394,394], [402,402], [408,410], [412,413],
    [420,420], [423,423], [429,429], [432,432], [441,442], [450,450],
    [453,453], [460,460], [464,464], [470,471], [490,490], [500,500],
    [511,511], [983,985], [992,992], [1022,1023], [1035,1035], [1037,1037],
    [1190,1190], [1267,1267], [1272,1752],
  ];
  const selected = ranges.flatMap(([lo, hi]) =>
    Array.from({ length: hi - lo + 1 }, (_, j) => lo + j));
  const catalogue = Object.keys(groups).sort().flatMap(name => groups[name]);
  // For positive ordered bounds (A,B), a rectangle is necessary exactly when
  // its ordered lower corner lies strictly below both positive bounds.
  // All comparisons use integer multiples of 10^-8. The drawing is separate.
  const checkedIds = new Set(selected);
  const corners = catalogue.map(([l, , b], id) => [l, Math.max(l, b), id]);
  const omitted = corners.filter(([, , id]) => !checkedIds.has(id));
  omitted.sort(([x, z, id], [u, v, k]) => x - u || z - v || id - k);
  const steps = [];
  for (const corner of omitted) {
    if (!steps.length || corner[1] < steps[steps.length - 1][1]) steps.push(corner);
  }
  function cutoff(i, raise = "limit") {
    if (!Number.isInteger(i) || i < 1 || i >= steps.length ||
        !["limit", "x", "z"].includes(raise)) throw new RangeError("Invalid step or direction");
    const x = steps[i][0] + Number(raise === "x");
    const z = steps[i - 1][1] + Number(raise === "z");
    const needed = corners.filter(([l, b]) => l < x && b < z);
    const missing = steps.find(([l, b]) => l < x && b < z);
    return { x, z, count: needed.length, missing };
  }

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
    return { b, p, within: 64000 * p <= 38401 * 1e8, length: a - b };
  }

  if (local) {
    module.exports = { locate, fraction, provedRows, spectrum, cutoff };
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
  // The axes have different scales to show the narrow steps near x = 1/4.
  const xx = x => 32 + 600 * x / 1e8, zz = z => 224 - 200 * z / 1e8;
  const outline = ["M32 224"];
  for (let i = 1; i < steps.length; i++) {
    outline.push("V" + zz(steps[i - 1][1]) + "H" + xx(steps[i][0]));
  }
  const lastX = steps[steps.length - 1][0];
  get("stair").setAttribute("d", outline.join("") + "V" + zz(lastX) + "Z");
  const pair = get("pair"), modes = ["limit", "x", "z"];
  function choose(raise) {
    const i = pair.valueAsNumber;
    const { x, z, count, missing } = cutoff(i, raise);
    const description = i + " of " + (steps.length - 1);
    pair.setAttribute("aria-valuetext", description);
    get("pair-v").textContent = description;
    get("bound-x").textContent = fixedPoint(x);
    get("bound-z").textContent = fixedPoint(z);
    get("rectangle").setAttribute("d", "M32 224V" + zz(z) + "H" + xx(x) + "V" + zz(x) + "Z");
    get("pair-dot").setAttribute("cx", xx(x));
    get("pair-dot").setAttribute("cy", zz(z));
    get("omitted").setAttribute("visibility", missing ? "visible" : "hidden");
    if (missing) {
      get("omitted").setAttribute("cx", xx(missing[0]));
      get("omitted").setAttribute("cy", zz(missing[1]));
    }
    for (const name of modes) get("step-" + name).setAttribute("aria-pressed", name === raise);
    get("cutoff-result").textContent = missing ?
      "Outside this test. The larger region needs rectangle " + missing[2] +
      ", which is missing from the 734. The ring shows its corner." :
      "Covered. The central triangle and exactly " + count + " of the 734 rectangles suffice.";
  }
  for (const name of modes) get("step-" + name).addEventListener("click", () => choose(name));
  pair.addEventListener("input", () => choose("limit"));
  choose("limit");
  get("cutoffs").hidden = false;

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
  for (const [name, value] of Object.entries({ example: 7000, "just-in": 7236, "just-out": 7237 })) {
    get(name).addEventListener("click", () => {
      lambda.value = value;
      updateSpectrum();
      lambda.focus({ preventScroll: true });
    });
  }
  updateSpectrum();
  get("purity").hidden = false;
})();
