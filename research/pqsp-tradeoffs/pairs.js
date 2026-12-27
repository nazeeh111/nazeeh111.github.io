"use strict";

// Positive zeros, numbered from largest to smallest. Each list describes
// disjoint swaps in the feasible assignment stored in matching/wave-k.
const exchanges = {
  6: [[1, 4]],
  8: [[1, 5]],
  12: [[2, 7]],
  24: [[1, 14], [9, 13]],
};

function assignment(k, paired, swap = 0) {
  const pairs = exchanges[k];
  const root = i => Math.cos(Math.PI * (2 * i - 1) / (4 * k));
  function quadratic(i, j) {
    const a = root(i), b = root(j);
    const value = x => (x + a) * (x - b);
    const test = [-1, (b - a) / 2, 1];
    const peak = test.reduce((u, v) => Math.abs(value(u)) > Math.abs(value(v)) ? u : v);
    return {i, j, a, b, value, peak, norm: Math.abs(value(peak))};
  }
  const columns = Array.from({length: k}, (_, i) => i + 1);
  const after = columns.slice();
  if (paired) {
    for (const [i, j] of pairs)
      [after[i - 1], after[j - 1]] = [j, i];
  }
  const all = columns.map(i => quadratic(i, after[i - 1]));
  const curves = pairs[swap].map(i => all[i - 1]);
  const product = curves[0].norm * curves[1].norm;
  const ratio = all.reduce((v, p) => v * p.norm / quadratic(p.i, p.i).norm, 1);
  return {curves, pairs, all, product, ratio};
}

function startPairs() {
  const el = id => document.getElementById(id);
  const area = el("swap-test");
  const controls = el("pair-controls");
  const index = n => String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
  const value = n => (Math.abs(n) < 0.000005 ? 0 : n).toFixed(5).replace("-", "−");
  const set = (id, s) => { el(id).textContent = s; };
  let curves;
  function mark() {
    const x = Number(el("signal").value) / 100;
    const fx = curves.map(p => p.value(x));
    set("xvalue", value(x).slice(0, -3));
    el("signal").setAttribute("aria-valuetext", x.toFixed(2));
    set("fvalues", value(fx[0]) + " × " + value(fx[1]) + " = " + value(fx[0] * fx[1]));
    el("guide").setAttribute("x1", X(x));
    el("guide").setAttribute("x2", X(x));
    fx.forEach((y, i) => {
      const point = el("point" + i);
      point.setAttribute("cx", X(x));
      point.setAttribute("cy", Y(y));
    });
  }
  const X = x => 184 + 144 * x;
  const Y = y => 97 - 80 * y;
  function draw() {
    const k = Number(controls.elements.width.value);
    const paired = controls.elements.pair.value === "exchange";
    el("which-swap").hidden = k !== 24;
    const swap = k === 24 ? Number(controls.elements.position.value) : 0;
    const info = assignment(k, paired, swap);
    curves = info.curves;
    const [u, v] = info.pairs[swap];
    set("swap-names", "a" + index(u) + " and a" + index(v));
    set("product", info.product.toFixed(5));
    set("ratio", info.ratio.toFixed(5));
    set("ratio-text", paired ? ((1 - info.ratio) * 100).toFixed(2) + "% lower" : "Reference cost");
    const descriptions = curves.map((p, i) => {
      // In the affine x coordinate, this quadratic Bezier is the polynomial itself.
      const left = p.value(-1), right = p.value(1);
      const control = 2 * p.value(0) - (left + right) / 2;
      const path = "M " + X(-1) + " " + Y(left) + " Q " + X(0) + " " + Y(control) +
        " " + X(1) + " " + Y(right);
      el("curve" + i).setAttribute("d", path);
      const title = "(x + a" + index(p.i) + ")(x − a" + index(p.j) + ")";
      set("name" + i, title);
      set("norm" + i, p.norm.toFixed(5));
      const marker = el("peak" + i);
      marker.setAttribute("x", X(p.peak) - 3);
      marker.setAttribute("y", Y(p.value(p.peak)) - 3);
      return title + " has norm " + p.norm.toFixed(5);
    });
    set("pqsp-pairs-desc", descriptions.join(" and ") + ".");
    set("pair-note", k === 24 ? "Both swaps enter the overall cost. The graph shows the selected pair." :
      "Only these two factors change.");
    mark();
  }
  controls.addEventListener("change", draw);
  el("signal").addEventListener("input", mark);
  draw();
  area.hidden = false;
}

function splitAngles(q) {
  if (!Number.isInteger(q) || q < 1 || q > 24) throw new RangeError("Degree must be between 1 and 24");
  const sums = [0, 0], cyclic = [], balanced = [];
  for (let n = 0; n < q; ++n) {
    const first = sums[0] >= sums[1] ? 0 : 1;
    cyclic.push([n, 0], [n + 1, 1]);
    balanced.push([n, first], [n + 1, 1 - first]);
    sums[first] += n;
    sums[1 - first] += n + 1;
  }
  return {cyclic, balanced, cyclicCost: 4 * q * q, optimalCost: 4};
}

function startAngles() {
  const el = id => document.getElementById(id);
  const degree = el("angle-degree");
  const format = value => value.toLocaleString("en-US");
  function place(id, q, marks) {
    const line = el(id);
    line.replaceChildren();
    for (const [index, thread] of marks) {
      const dot = document.createElement("i");
      dot.style.left = (100 * index / q) + "%";
      dot.className = "thread-" + thread + " " + (index === 0 || index === q ? "single" : "");
      if (index > 0 && index < q && line.lastElementChild &&
          line.lastElementChild.dataset.index === String(index)) dot.classList.add("second");
      dot.dataset.index = index;
      line.appendChild(dot);
    }
  }
  function update() {
    const q = Number(degree.value);
    const view = splitAngles(q);
    el("angle-value").textContent = q;
    el("alternate-cost").textContent = "K = " + format(view.cyclicCost);
    el("balance-cost").textContent = "K = 4";
    el("angle-ratio").textContent = q === 1 ? "The assignments agree." :
      "The first cost is " + format(q * q) + " times the second. The fourth-power budget changes by a factor of " +
      format(q ** 8) + ".";
    place("alt-line", q, view.cyclic);
    place("bal-line", q, view.balanced);
  }
  degree.addEventListener("input", update);
  update();
  el("angle-test").hidden = false;
}

// Upward decimal bounds from counts/gaussian.csv, large.csv and the
// quartic certificate. Compute the Hoeffding budgets in integer ticks.
const filters = [
  ["Quartic", 4, 4, "0.9967788394775", "0.003221160526", "0.000000000001"],
  ["Taylor", 12, 24, "1", "0.000651041667", "0.0000000000004560"],
  ["q = 7", 14, 28, "1.260207210558", "0.041980117991", "0.0000000000008471"],
  ["q = 15", 30, 60, "1.098675499664", "0.019352374582", "0.0000000000006895"],
  ["q = 31", 48, 96, "1.051340046336", "0.008389104543", "0.0000000000006231"],
  ["q = 63", 52, 104, "1.021969059545", "0.004095948000", "0.0000000000005647"],
  ["q = 127", 52, 104, "1.012171059726", "0.001987872995", "0.0000000000005376"]
];

function gaussianBudgets(units) {
  if (!Number.isInteger(units) || units < 1 || units > 50) throw RangeError("Error in thousandths");
  const ticks = text => {
    const [whole, fraction = ""] = text.split(".");
    return BigInt(whole + fraction.padEnd(16, "0"));
  };
  return filters.map(([label, depth, calls, amplitude, model, gate]) => {
    const bias = ticks(model) + ticks(gate);
    const residual = BigInt(units) * 10n**13n - bias;
    const numerator = 7378n * ticks(amplitude)**2n;
    const denominator = 1000n * residual**2n;
    const shots = residual > 0n ? (numerator + denominator - 1n) / denominator : null;
    const queries = shots === null ? null : shots * BigInt(calls);
    return {label, depth, calls, bias, shots, queries};
  });
}

function startBudget() {
  const el = id => document.getElementById(id);
  const slider = el("budget-error");
  const format = n => n.toLocaleString("en-US");
  function update() {
    const units = Number(slider.value);
    const rows = gaussianBudgets(units);
    const feasible = rows.filter(r => r.shots !== null);
    const winner = key => feasible.reduce((a, b) => a[key] < b[key] ? a : b);
    const work = winner("queries");
    const count = winner("shots");
    const error = (units / 1000).toFixed(3);
    el("budget-value").textContent = error;
    slider.setAttribute("aria-valuetext", error);
    el("budget-min").textContent = work.label + " uses the fewest calls (" +
      format(work.queries) + "). " + count.label + " uses the fewest shots (" +
      format(count.shots) + ").";
    const list = el("budget-list");
    list.replaceChildren();
    for (const r of rows) {
      const tr = document.createElement("tr");
      const fields = [r.label, r.depth, r.shots === null ? "—" : format(r.shots),
                      r.queries === null ? "—" : format(r.queries)];
      for (const [i, value] of fields.entries()) {
        const cell = document.createElement(i ? "td" : "th");
        if (!i) cell.scope = "row";
        if ((r === work && i === 3) || (r === count && i === 2)) cell.className = "lowest";
        cell.textContent = value;
        tr.appendChild(cell);
      }
      list.appendChild(tr);
    }
  }
  slider.addEventListener("input", update);
  el("budget-reset").addEventListener("click", () => {
    slider.value = "25";
    update();
  });
  update();
  el("budget-test").hidden = false;
}

if (typeof module !== "undefined") module.exports = {assignment, exchanges, splitAngles, filters, gaussianBudgets};
else {
  startPairs();
  startAngles();
  startBudget();
}
