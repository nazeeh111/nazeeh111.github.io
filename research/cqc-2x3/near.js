"use strict";

// Curve eta=1 of Figure 1. The paper's anc/verify.py certifies these
// natural-unit ratios to eight decimal places, including the limit at 0.
const cqcRatios = [
  0.04166667, 0.04166757, 0.04167028, 0.04167481, 0.04168114,
  0.04168929, 0.04169925, 0.04171104, 0.04172465, 0.04174008,
  0.04175735, 0.04177647, 0.04179743, 0.04182024, 0.04184492,
  0.04187147, 0.04189990, 0.04193022, 0.04196244, 0.04199658,
  0.04203265, 0.04207065, 0.04211061, 0.04215254, 0.04219645,
  0.04224235, 0.04229028, 0.04234024, 0.04239226, 0.04244634,
  0.04250253, 0.04256082, 0.04262125, 0.04268385, 0.04274863,
  0.04281561, 0.04288484, 0.04295633, 0.04303011, 0.04310621,
  0.04318466, 0.04326550, 0.04334876, 0.04343446, 0.04352265,
  0.04361337, 0.04370665, 0.04380253, 0.04390105, 0.04400226,
  0.04410620, 0.04421291, 0.04432244, 0.04443485, 0.04455018,
  0.04466849, 0.04478983, 0.04491425, 0.04504182, 0.04517260,
  0.04530665, 0.04544403, 0.04558482, 0.04572908, 0.04587689,
];

function nearEquality(k) {
  if (!Number.isInteger(k) || k < 0 || k > 64) {
    throw new RangeError("Signal index must be an integer from 0 to 64.");
  }
  const t = k / 192;
  const bits = (4 / (9 * Math.LN2)) * t ** 4 * cqcRatios[k];
  // Rationalized lower endpoint in (11), avoiding subtraction near zero.
  const low = 4 * t / (3 * (1 + Math.sqrt(1 + 8 * t / 3)));
  const high = 2 * t / 3 + t * t / Math.sqrt(3);
  return { t, bits, low, high };
}

if (typeof module !== "undefined") module.exports = { nearEquality };

if (typeof document !== "undefined") {
  const el = id => document.getElementById("near-" + id);
  const slider = el("signal");
  const end = nearEquality(64);
  const precision = n => n === 0 ? "0" : n.toPrecision(4);
  function draw() {
    const k = slider.valueAsNumber;
    const s = nearEquality(k);
    let unit = 192;
    let numerator = k;
    while (unit) [numerator, unit] = [unit, numerator % unit];
    const signal = k === 0 ? "0" : (k / numerator) + "/" + (192 / numerator);
    const bits = precision(s.bits * 1e6);
    const d = k ? (Math.floor(s.low * 1e5) / 1e5).toFixed(5) : "0";
    el("value").value = signal;
    slider.setAttribute("aria-valuetext", signal);
    el("gap").textContent = bits;
    el("lower").textContent = d;
    el("higher").textContent = k ? (Math.ceil(s.high * 1e5) / 1e5).toFixed(5) : "0";
    const share = 100 * s.bits / end.bits;
    const label = share < 0.01 ? "less than 0.01" : share.toFixed(2);
    const x = 58 + 344 * k / 64;
    el("cursor").setAttribute("d", "M" + x + " 20V174");
    for (const key of ["bits", "low"]) {
      const mark = el(key + "-mark");
      mark.setAttribute("cx", x);
      mark.setAttribute("cy", 174 - 148 * s[key] / end[key]);
    }
    el("result").textContent = k === 0
      ? "The maximally mixed state is a product. Both the gap and the distance are zero."
      : "The gap is " + label +
        "% of its value at full signal. The distance lower bound retains " +
        (100 * s.low / end.low).toFixed(2) + "% of its full value.";
  }
  slider.addEventListener("input", draw);
  for (const button of el("presets").querySelectorAll("button")) {
    button.addEventListener("click", () => {
      slider.value = button.dataset.step;
      draw();
      slider.focus({ preventScroll: true });
    });
  }
  draw();
  el("controls").hidden = false;
}
