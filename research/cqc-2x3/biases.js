"use strict";

(function () {
  const message = {
    outside: "Incompatible means. No qubit measured along perpendicular axes can give this pair.",
    pure: "The qubit must be pure, so the joint state is a product and the gap is zero.",
    threshold: "The bias theorem applies. The gap is at least 1/40,000 of the quantum mutual information.",
    fair: "One readout is uniform. The earlier uniform-readout theorem proves a nonnegative gap.",
    central: "Both probabilities lie between 45% and 55%. The result for nearly fair readouts proves a positive gap unless the state is a product.",
    moments: "Both probabilities lie between 40% and 60%. The mixed moments bound gives a positive gap unless the state is a product.",
    undecided: "These tests are inconclusive. The inputs alone do not establish a violation."
  };

  // Integer percentages keep the unit circle and all thresholds exact.
  function classifyBias(px, pz) {
    for (const p of [px, pz]) {
      if (!Number.isInteger(p) || p < 0 || p > 100) throw new RangeError("Use whole percentages from 0 to 100.");
    }
    const x = Math.abs(2 * px - 100), z = Math.abs(2 * pz - 100);
    const radiusSquared = x * x + z * z, sum = x + z;
    let result;
    if (radiusSquared > 10000) result = "outside";
    else if (radiusSquared === 10000) result = "pure";
    else if (sum >= 120) result = "threshold";
    else if (x === 0 || z === 0) result = "fair";
    else if (x <= 10 && z <= 10) result = "central";
    else if (x <= 20 && z <= 20) result = "moments";
    else result = "undecided";
    return { x, z, sum, result, explanation: message[result] };
  }

  if (typeof module === "object" && module.exports) module.exports = { classifyBias };
  if (typeof document === "undefined") return;
  const get = name => document.getElementById(name);
  const px = get("prob-x"), pz = get("prob-z");
  const units = n => (n / 100).toFixed(2);
  function draw() {
    const { x, z, sum, explanation } = classifyBias(Number(px.value), Number(pz.value));
    for (const [p, axis] of [[px, "x"], [pz, "z"]]) {
      get("shown-" + axis).value = p.value + "%";
      p.setAttribute("aria-valuetext", p.value + " percent");
    }
    get("abs-x").textContent = units(x);
    get("abs-z").textContent = units(z);
    get("bias-sum").textContent = units(sum);
    get("bias-note").textContent = explanation;
    get("bias-point").setAttribute("cx", String(x));
    get("bias-point").setAttribute("cy", String(100 - z));
    get("bias-guide").setAttribute("d", "M0 " + (100 - z) + " H" + x + " V100");
  }
  for (const p of [px, pz]) p.addEventListener("input", draw);
  for (const [button, probability] of [["near-bias", "55"], ["moment-bias", "60"], ["reset-bias", "80"]]) {
    get(button).addEventListener("click", () => {
      px.value = pz.value = probability;
      draw();
      px.focus();
    });
  }
  draw();
  get("bias-reader").hidden = false;
})();
