"use strict";

(function () {
  const messages = {
    readouts: "Both qutrit readouts pass the deviation test. The gap is nonnegative.",
    purity: "The qutrit purity is at most 27/80. The gap is nonnegative.",
    neither: "Neither of these two tests decides the sign. This does not establish a violation."
  };

  // Section 7. Mix a fraction w/100 of the rank-six state into the rank-four state.
  // Use integer arithmetic for every decision and round only the display.
  function marginalTests(w) {
    if (!Number.isInteger(w) || w < 0 || w > 100) throw new RangeError("Use an integer percentage from 0 to 100.");
    const a = 100n - BigInt(w), b = BigInt(w);
    const high = [109n, 100n, 91n];
    const den = 100n * 11106n * 300n;
    const mix = cells => cells.map((n, i) => a * n * 300n + b * high[i] * 11106n);
    const q = mix([3602n, 3752n, 3752n]);
    const r = mix([3678n, 3678n, 3750n]);
    const square = x => x * x;
    const deviation = ([x, y, z]) => square(x-y) + square(y-z) + square(z-x);
    const dq = deviation(q), dr = deviation(r);
    const bigger = dq > dr ? dq : dr;
    // Tr(tau4 tau6) = 1/3 + .03(3678-3750+3602-3752)/11106.
    const scale = 7500n * 1110600n;
    const pp = a*a*(scale/2n) + b*b*2527n*1110600n + 2n*a*b*369534n*7500n;
    const pd = 10000n * scale;
    const result = 900n * bigger <= den*den ? "readouts" : 80n * pp <= 27n * pd ? "purity" : "neither";
    const law = v => v.map(t => Number(t) / Number(den));
    return { q: law(q), r: law(r), purity: Number(pp) / Number(pd),
      deviation: Number(bigger) / Number(den*den), rank: w ? 6 : 4,
      result, explanation: messages[result] };
  }

  if (typeof module === "object" && module.exports) module.exports = { marginalTests };
  if (typeof document === "undefined") return;
  const get = id => document.getElementById(id);
  const slider = get("marginal-weight");
  function draw() {
    const value = marginalTests(Number(slider.value));
    get("marginal-percent").value = slider.value + "%";
    slider.setAttribute("aria-valuetext", slider.value + " percent of the rank-six example");
    get("marginal-purity").textContent = value.purity.toFixed(6);
    get("marginal-deviation").textContent = value.deviation.toFixed(6);
    get("marginal-rank").textContent = String(value.rank);
    for (const key of ["q", "r"]) {
      value[key].forEach((n, i) => {
        get("law-" + key + i).textContent = (100*n).toFixed(2) + "%";
      });
    }
    get("marginal-answer").textContent = value.explanation;
  }
  slider.addEventListener("input", draw);
  for (const weight of [0, 70, 100]) {
    get("mix-" + weight).addEventListener("click", () => {
      slider.value = String(weight);
      draw();
      slider.focus();
    });
  }
  draw();
  get("marginal-reader").hidden = false;
})();
