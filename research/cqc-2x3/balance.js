"use strict";

(function () {
  // Section 6, rank four, epsilon = 1/40 and eta = k/10^6.
  // The two variances have a common denominator 81*10^12*37*43*53.
  function conditionalTest(k) {
    if (!Number.isInteger(k) || k < 1 || k > 80) throw new RangeError("Choose a whole number from 1 to 80.");
    const square = BigInt(k) ** 2n;
    const q = 9n * square * 120n * 80n * 53n;
    const r = 16n * square * 90n * 43n * 53n +
      (2n * 100000n ** 2n + 8n * square) * 180n * 37n * 43n;
    const scale = 81n * 1000000n ** 2n * 37n * 43n * 53n;
    const passes = 120n * 360n ** 2n * q <= 37n * r;
    return {
      q: Number(q) / Number(scale), r: Number(r) / Number(scale),
      ratio: Number(q) / Number(r), cutoff: 37 / (120 * 360 ** 2), passes,
      result: passes ? "The variance test proves a positive gap for this state." :
        "The ratio exceeds the cutoff. This test leaves the sign undecided."
    };
  }

  if (typeof module === "object" && module.exports) module.exports = { conditionalTest };
  if (typeof document === "undefined") return;
  const el = id => document.getElementById(id);
  const slider = el("signal-size");
  function show() {
    const k = Number(slider.value);
    const a = conditionalTest(k);
    el("signal-k").value = String(k);
    slider.setAttribute("aria-valuetext", k + " millionths");
    el("signal-ratio").textContent = (1e6 * a.ratio).toFixed(5);
    el("signal-cutoff").textContent = (1e6 * a.cutoff).toFixed(5);
    el("signal-result").textContent = a.result;
  }
  slider.addEventListener("input", show);
  for (const k of [40, 54, 55]) {
    el("signal-" + k).addEventListener("click", () => {
      slider.value = String(k);
      show();
      slider.focus();
    });
  }
  show();
  el("conditional-reader").hidden = false;
})();
