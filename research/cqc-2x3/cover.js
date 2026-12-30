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

  // Zero-based addresses in StripAtlas. The file names determine the order.
  // Include every certified rectangle at a seam, even if locate picked another one.
  const selected = [72, 1023, 1272, 1273, 1274, 1275, 1276, 1277, 1278, 1279, 1280,
                    1281, 1282, 1288, 1289, 1290, 1291, 1297, 1298, 1306, 1331];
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

  if (local) {
    module.exports = { locate, fraction, provedRows };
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
      " here. The gap is at least the product of the measured informations divided by 6,400,000,000." : "";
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
})();
