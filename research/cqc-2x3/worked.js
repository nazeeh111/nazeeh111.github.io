"use strict";

// Figure 1. The state has entries 1/2 on the diagonal of the occupied
// two-by-two block and s/2 off the diagonal. All other entries vanish.
function workedState(step) {
  if (!Number.isInteger(step) || step < 0 || step > 100) {
    throw new RangeError("Choose one of the 101 coherence settings.");
  }
  const s = step / 100;
  function h(t) {
    if (t === 0 || t === 1) return 0;
    return -t * Math.log2(t) - (1-t) * Math.log1p(-t) / Math.LN2;
  }
  function gcd(a, b) {
    while (b) [a, b] = [b, a % b];
    return a;
  }
  // Exact weights with one common denominator for the whole second table.
  const weights = [200+2*step, 200-step, 200-step, 200-2*step, 200+step, 200+step];
  const factor = weights.reduce(gcd, 1200);
  const cells = weights.map(n => n ? (n/factor) + "/" + (1200/factor) : "0");
  const p = (100-step) / 200;
  const q = (200-step) / 400;
  const total = 2 - h(p);
  const gap = 2 * (h(q)-h(p)) / 3;
  const second = total - 1 - gap;
  return {s, p, total, gap, second, cells, weights};
}

if (typeof module !== "undefined") module.exports = { workedState };

if (typeof document !== "undefined") {
  const item = id => document.getElementById("worked-" + id);
  const slider = item("slider");
  const bits = n => n === 0 ? "0" : n.toFixed(5);
  function update() {
    const v = workedState(Number(slider.value));
    item("value").value = v.s.toFixed(2);
    slider.setAttribute("aria-valuetext", v.s.toFixed(2));
    for (let i = 0; i < 6; ++i) {
      item("cell-" + i).textContent = v.cells[i];
      item("cell-" + i).style.setProperty("--shade", v.weights[i]/12 + "%");
    }
    item("total").textContent = bits(v.total);
    item("second").textContent = bits(v.second);
    item("gap").textContent = bits(v.gap);
    item("bar-q").style.width = 100/v.total + "%";
    item("bar-r").style.width = 100*v.second/v.total + "%";
    item("bar-gap").style.width = 100*v.gap/v.total + "%";
    let note;
    if (v.s === 0) {
      note = "Equality. Only the first setting carries information. Every cell in the second table has probability 1/6.";
    } else if (v.s === 1) {
      note = "The state is pure. Five eigenvalues are zero. One outcome pair in the second table now has zero probability.";
    } else if (v.s === 0.5) {
      note = "The paper’s example. The two nonzero eigenvalues are 3/4 and 1/4. Both measurements reveal information.";
    } else {
      note = "The two nonzero eigenvalues are " + (1-v.p).toFixed(3) + " and " + v.p.toFixed(3) +
             ". Both measurements reveal information.";
    }
    item("note").textContent = note;
  }
  slider.addEventListener("input", update);
  for (const [button, value] of [["record", "0"], ["reference", "50"], ["pure", "100"]]) {
    item(button).addEventListener("click", () => {
      slider.value = value;
      update();
      slider.focus();
    });
  }
  update();
  item("controls").hidden = false;
}
