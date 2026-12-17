"use strict";

// The family, spectrum and crossed bound are from Section 7 of the paper.
// Values returned and displayed here use bits.
function compareGaps(step) {
  if (!Number.isInteger(step) || step < 0 || step > 35) throw new RangeError("Invalid slider step");
  const a = step / 100;
  // One bit minus the entropy of the binary law with signed mean t.
  const g = t => ((1 + t) * Math.log1p(t) + (1 - t) * Math.log1p(-t)) / (2 * Math.LN2);
  const F = (x, z) => g(Math.hypot(x, z)) - g(x) - g(z);
  const d = Math.sqrt(80 / 9);
  const total = (g(a * Math.sqrt(4 + d)) + g(a * Math.sqrt(4 - d))) / 2 - g(Math.SQRT2 * a);
  const measured = g(2 * a) - 2 * g(a);
  const bound = F(2 * a, 2 * a / 3) / 2 - F(a, a);
  return {
    a, total, measured, bound, gap: total - measured,
    first: [(1 + 2 * a) / 4, (1 - 2 * a) / 4],
  };
}

if (typeof module !== "undefined") module.exports = { compareGaps };

if (typeof document !== "undefined") {
  const get = id => document.getElementById(id);
  const slider = get("strength");
  function bits(n) {
    if (n === 0) return "0 bit";
    const value = Math.abs(n) < 1e-7 ? n.toExponential(3) : n.toFixed(8);
    return value.replaceAll("-", "−") + " bit";
  }
  function render() {
    const result = compareGaps(Number(slider.value));
    const { a, first, gap, bound } = result;
    get("chosen").value = a.toFixed(2);
    slider.setAttribute("aria-valuetext", a.toFixed(2));
    first.forEach((p, i) => { get("p" + i).textContent = p.toFixed(3); });
    for (const name of ["total", "measured"]) {
      get(name).textContent = bits(result[name]);
      get(name + "-bar").style.width = (result[name] * 400) + "%";
    }
    get("actual").textContent = bits(gap);
    get("bound").textContent = bits(bound);
    get("readout").textContent = a === 0
      ? "The product state gives equality. Both tables have independent outcomes."
      : bound < 0
        ? "The lower bound is negative here. The gap itself stays positive."
        : "Both the lower bound and the gap are positive here.";
  }
  slider.addEventListener("input", render);
  get("reset").addEventListener("click", () => {
    slider.value = "20";
    render();
    slider.focus();
  });
  render();
  get("reader").hidden = false;
}
