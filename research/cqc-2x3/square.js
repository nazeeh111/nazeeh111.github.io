"use strict";

(function () {
  // Section 4.1. s is the strength of the two qubit signals. The last
  // qutrit level has mass zero or 1/50 and carries a maximally mixed qubit.
  function squareExample(step, rank) {
    if (!Number.isInteger(step) || step < 20 || step > 80 || ![4, 6].includes(rank)) {
      throw new RangeError("Use an integer from 20 to 80 and rank four or six.");
    }
    const s = step / 100, eta = 1 / 20, t = rank === 4 ? 0 : 1 / 50;
    const m = 1 - t, w = m / 2, f = (1 + t) / 2, c = w / f;
    const h = Math.sqrt(3 / 8), x = w * s;
    const u = s * (1 - h) / 2, v = s * (1 + h) / 2;
    const g = r => ((1 + r) * Math.log1p(r) + (1 - r) * Math.log1p(-r)) / (2 * Math.LN2);
    const mixed = (a, b) => g(Math.hypot(a, b)) - g(a) - g(b);
    const crossed = w * mixed(u, v) + f * mixed(c * v, c * u) - mixed(x, x);
    const det = (1 - t * t) * (1 - Math.sqrt(1 - s * s)) / 8;
    const gamma = 2 * det / (1 + Math.sqrt(1 - 4 * det));
    const cost = (1 - h) / (1 + t);
    function lower(a, b) {
      const L = Math.sqrt(a*a + b*b + 2*a*b/3);
      const correction = (2 - Math.SQRT2) * gamma * Math.max(0, a + b - L - b * cost);
      return crossed + correction / (a * Math.LN2);
    }
    const r = sign => Math.sqrt(s*s + eta*eta + sign * .75 * Math.SQRT2 * s * eta);
    const quantum = m * (g(r(1)) + g(r(-1))) / 2 - g(Math.SQRT2 * x);
    const measured = 2 * (w * g(u) + f * g(c * v) - g(x));
    return { equal: lower(1, 1), weighted: lower(5, 2), reversed: lower(2, 5),
      actual: quantum - measured };
  }

  if (typeof module === "object" && module.exports) module.exports = { squareExample };
  if (typeof document === "undefined") return;
  const el = id => document.getElementById(id);
  const signal = el("square-signal");
  const format = v => v.toFixed(9).replace("-", "−");
  let rank = 4;
  function refresh() {
    const s = Number(signal.value);
    const value = squareExample(s, rank);
    const label = (s / 100).toFixed(2);
    el("square-value").value = label;
    signal.setAttribute("aria-valuetext", label);
    el("square-rank").textContent = String(rank);
    el("square-equal").textContent = format(value.equal);
    el("square-unequal").textContent = format(value.weighted);
    el("square-actual").textContent = format(value.actual);
    el("square-result").textContent = value.weighted > 0 ?
      "The unequal weights give a positive lower bound, even if Bob changes one basis while keeping the other fixed." :
      "The test is inconclusive here. The actual gap for the displayed pair stays positive.";
  }
  signal.addEventListener("input", refresh);
  for (const [button, newRank, step] of [["square-four", 4, 50], ["square-six", 6, 50], ["square-control", 4, 80]]) {
    el(button).addEventListener("click", () => {
      rank = newRank;
      signal.value = String(step);
      refresh();
      signal.focus();
    });
  }
  refresh();
  el("square-reader").hidden = false;
})();
