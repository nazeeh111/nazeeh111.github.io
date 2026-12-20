"use strict";

(function () {
  const reason = {
    impossible: "Impossible pair. The squared means sum to more than one.",
    pure: "The qubit must be pure. The state is a product and the gap is zero.",
    uniform: "One binary readout is uniform. The theorem of Zhang and Qian gives a nonnegative gap.",
    square: "Both means are at most 0.25. The small square gives a strictly positive gap for every nonproduct state.",
    band: "The average and the difference meet the band test. Every nonproduct state has a strictly positive gap.",
    large: "One outcome has probability at least 99.975%. Every nonproduct state has a strictly positive gap.",
    sum: "The absolute means add to at least 1.2. The earlier bias theorem proves strict positivity for every nonproduct state.",
    open: "These tests are inconclusive. Other information about the state may still prove the inequality."
  };

  // Both coordinates are integer multiples of 1/2000. No rounded percentage
  // is used for a classification, including on the circle and the closed edges.
  function oddTest(a, b) {
    for (const n of [a, b]) {
      if (!Number.isInteger(n) || n < 0 || n > 2000) {
        throw new RangeError("Use integer steps from 0 to 2000.");
      }
    }
    const x = Math.min(a, b), z = Math.max(a, b);
    const t = x*x + z*z;
    if (t > 4000000) return "impossible";
    if (t === 4000000) return "pure";
    if (x === 0) return "uniform";
    if (z <= 500) return "square";
    if (x + z >= 1912 && x + z <= 1924 && z - x <= 100) return "band";
    if (z >= 1999) return "large";
    if (x + z >= 2400) return "sum";
    return "open";
  }

  if (typeof module === "object" && module.exports) module.exports = { oddTest };
  if (typeof document === "undefined") return;
  const el = id => document.getElementById("odd-" + id);
  const fields = ["x", "z"].map(el);
  function update() {
    const [x,z] = fields.map(f => Number(f.value));
    const result = oddTest(x,z);
    for (const axis of ["x", "z"]) {
      const f = el(axis), v = Number(f.value);
      const label = (v/2000).toFixed(4);
      el(axis + "-value").value = label;
      f.setAttribute("aria-valuetext", label);
      el(axis + "-prob").textContent = result === "impossible" ? "—" : (50 + v/40).toFixed(3) + "%";
    }
    el("average").textContent = ((x+z)/4000).toFixed(5);
    el("difference").textContent = (Math.abs(x-z)/2000).toFixed(4);
    el("result").textContent = reason[result];
  }
  for (const f of fields) f.addEventListener("input", update);
  for (const [id,x,z] of [["square",500,500],["band",906,1006],["large",24,1999],["open",700,700]]) {
    el(id).addEventListener("click", () => {
      fields[0].value = String(x);
      fields[1].value = String(z);
      update();
      fields[0].focus();
    });
  }
  update();
  el("reader").hidden = false;
})();
