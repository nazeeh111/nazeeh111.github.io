"use strict";

// Section 8 of A fourth-power trace bound for qubit–qutrit
// complementary correlations. The two measured Pauli means agree.
(function () {
  const entropy = p => p.reduce((h, t) => t === 0 ? h : h - t * Math.log2(t), 0);
  const binary = u => entropy([(1 + u) / 2, (1 - u) / 2]);

  function traceExample(n, rank) {
    if (!Number.isInteger(n) || n < 580000 || n > 667000 ||
        (rank !== 4 && rank !== 6)) {
      throw new RangeError("Choose a valid numerator and joint rank.");
    }
    const m = n / 1450000, s = rank === 4 ? 0 : 0.1, t = (1 - s) / 2;
    const delta = 1 / 12, d = 10 * delta / 9;
    const a = 2 * delta / (3 * Math.sqrt(6));
    const b = Math.hypot(m * t / Math.SQRT2, 4 * delta / Math.sqrt(27));
    const r = Math.SQRT2 * m;
    const joint = [
      t/2 + a + b, t/2 + a - b, t/2 - a + b, t/2 - a - b,
      s * (1 + r) / 2, s * (1 - r) / 2
    ];
    const total = binary(r) + entropy([t, t, s]) - entropy(joint);
    const measured = 2 * (binary(m) - t * binary(m + d/t) -
                          (1-t) * binary(m - d/(1-t)));
    const variance = 2 * d * d / (t * (1-t));
    // Make the decision in integer units even at an exact endpoint.
    const covered = n <= 455 * 1450;
    const strong = (408 * 1450 <= n && n <= 411 * 1450) ||
                   (449 * 1450 <= n && n <= 451 * 1450);
    return { m, rank, strong, total, measured, gap: total - measured,
      lower: covered ? variance / ((strong ? 100000 : 500000) * Math.LN2) : null };
  }

  if (typeof module === "object" && module.exports) module.exports = {traceExample};
  if (typeof document === "undefined") return;
  const el = id => document.getElementById("trace-" + id);
  const slider = el("mean");
  let rank = 4;
  function update() {
    const r = traceExample(Number(slider.value), rank);
    const label = r.m.toFixed(7);
    el("value").value = label;
    slider.setAttribute("aria-valuetext", label);
    for (const field of ["total", "measured", "gap"]) {
      el(field).textContent = r[field].toFixed(9);
    }
    el("lower").textContent = r.lower === null ? "Outside range" : r.lower.toFixed(9);
    el("rank").textContent = String(rank);
    el("result").textContent = r.lower === null ?
      "This mean is outside the band. The displayed gap describes only the selected example." :
      r.strong ?
      "The stronger bound applies for every qutrit marginal at these qubit coordinates." :
      "The bound for the full band applies for every qutrit marginal at these qubit coordinates.";
  }
  slider.addEventListener("input", update);
  for (const [id, n, kind] of [["lower-pair",593933,4],["upper-pair",652500,6],["between",623500,6]]) {
    el(id).addEventListener("click", () => {
      slider.value = String(n);
      rank = kind;
      update();
      slider.focus();
    });
  }
  el("swap").addEventListener("click", () => {
    rank = 10 - rank;
    update();
  });
  update();
  el("reader").hidden = false;
})();
