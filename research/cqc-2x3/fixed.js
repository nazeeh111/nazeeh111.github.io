"use strict";

// Spectra from equation (5) of the fixed-table paper. The two endpoints
// are orthogonal pure states. Each Born table is uniform at every weight.
function fixedTableState(step) {
  if (!Number.isInteger(step) || step < 0 || step > 100) {
    throw new RangeError("Weight must be an integer percentage.");
  }
  const t = step / 100;
  const p = 1 / Math.sqrt(3);
  const a = (1 - p) * t;
  const c = 1 - p * t;
  const det = t * (1 - t) / 3;
  const large = (c + Math.sqrt(c * c - 4 * det)) / 2;
  // The smaller eigenvalue is exactly zero at either endpoint.
  const small = det / large;
  function entropy(...eigenvalues) {
    return eigenvalues.reduce((acc, v) => v === 0 ? acc : acc - v * Math.log2(v), 0);
  }
  const joint = entropy(t, 1 - t);
  const alice = entropy(a, 1 - a);
  const bob = entropy(p * t, large, small);
  return { t, joint, alice, bob, gap: alice + bob - joint, rank: step === 0 || step === 100 ? 1 : 2 };
}

if (typeof module !== "undefined") module.exports = { fixedTableState };

if (typeof document !== "undefined") {
  const get = name => document.getElementById("fixed-" + name);
  const slider = get("slider");
  const format = n => n === 0 ? "0" : n.toFixed(5);
  function update() {
    const s = fixedTableState(slider.valueAsNumber);
    const weight = Math.round(100 * s.t) + "%";
    slider.setAttribute("aria-valuetext", weight);
    get("value").value = weight;
    get("gap").textContent = format(s.gap);
    get("joint").textContent = format(s.joint);
    get("rank").textContent = s.rank;
    const x = 36 + 370 * s.t;
    const y = n => 180 - 77 * n;
    get("cursor").setAttribute("d", "M" + x + " 20V180");
    for (const name of ["gap", "joint"]) {
      const mark = get(name + "-point");
      mark.setAttribute("cx", x);
      mark.setAttribute("cy", y(s[name]));
    }
    get("state").textContent = s.t === 0
      ? "Pure product state. The gap is zero because the state has no correlations."
      : s.t === 1
        ? "Pure entangled state. Both measurements reveal zero bits even though the state contains " + format(s.gap) + " bits of mutual information."
        : "Mixture of two pure states. The gap is " + format(s.gap) + " bits. Every cell in both tables stays at 1/6.";
  }
  slider.addEventListener("input", update);
  for (const button of get("presets").querySelectorAll("button")) {
    button.addEventListener("click", () => {
      slider.value = button.dataset.weight;
      update();
      slider.focus({ preventScroll: true });
    });
  }
  update();
  get("controls").hidden = false;
}
