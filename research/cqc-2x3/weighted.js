"use strict";

(function () {
  // In the last example of Section 4 the two conditional Pauli tables
  // interchange X and Z. Each information sum is twice a binary Jensen gap.
  function weightedExample(k) {
    if (!Number.isInteger(k) || k < 0 || k > 100) throw new RangeError("Choose a whole number from 0 to 100.");
    const p = 0.46, e = k / 1000;
    const q = [p / 2 + 1 / 6, (1 - p) / 2 + 1 / 6, 1 / 6];
    const H = x => -((1+x) * Math.log2((1+x)/2) + (1-x) * Math.log2((1-x)/2)) / 2;
    function both(first, second, last) {
      const spread = (p * second + (1-p) * last) / 6;
      const mean = [p * first / 2 + spread, (1-p) * last / 2 + spread, spread];
      const avg = mean.reduce((s, v) => s + v, 0);
      const info = H(avg) - q.reduce((s, v, i) => s + v * H(mean[i] / v), 0);
      return 2 * info;
    }
    const matched = both(.72, .31, .49), crossed = both(.31, .72, .49);
    const third = k === 0 ? 0 : both(0, 0, e);
    const a = (10861/11242 - 1) * matched + 23/54 * third;
    const b = (452/525 - 1) * matched + 4269/22258 * crossed + 323/718 * third;
    const lower = Math.max(a, b);
    let message = "Both lower bounds are negative. They leave the sign undecided.";
    if (third >= 2/25 * matched) message = "The third axis clears the 8% threshold and proves a positive gap.";
    else if (lower > 0) message = "The combined bound proves a positive gap even below both simple thresholds.";
    return { matched, crossed, third, lower, message };
  }

  if (typeof module === "object" && module.exports) module.exports = { weightedExample };
  if (typeof document === "undefined") return;
  const el = id => document.getElementById(id);
  const slider = el("third-coordinate");
  function show() {
    const k = Number(slider.value);
    const a = weightedExample(k);
    el("third-value").value = (k / 1000).toFixed(3);
    slider.setAttribute("aria-valuetext", (k / 1000).toFixed(3));
    el("third-ratio").textContent = (100 * a.third / a.matched).toFixed(4) + "%";
    el("weighted-gap").textContent = a.lower.toFixed(9).replace("-", "−");
    el("weighted-result").textContent = a.message;
  }
  slider.addEventListener("input", show);
  for (const k of [0, 40, 88]) {
    el("third-" + k).addEventListener("click", () => {
      slider.value = String(k);
      show();
      slider.focus();
    });
  }
  show();
  el("weighted-reader").hidden = false;
})();
