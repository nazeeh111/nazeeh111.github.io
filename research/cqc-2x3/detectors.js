"use strict";

// Two orthogonal messages, with a rare message of prior probability p.
// Classically the first POVM is a detector without false positives.
// The second is a symmetric crossover channel with the same moment d.
function detectorSample(level, exponent) {
  if (!Number.isInteger(level) || level < 0 || level > 100 ||
      !Number.isInteger(exponent) || exponent < 1 || exponent > 19) {
    throw new RangeError("Choose a whole sensitivity step and a valid message frequency.");
  }
  const p = 2 ** (-exponent), d = level / 100;
  const limit = 2 * d / (1 + d);
  const mistake = (1 - Math.sqrt(d)) / 2;
  const h = x => x === 0 || x === 1 ? 0 :
    -(x * Math.log(x) + (1 - x) * Math.log1p(-x)) / Math.LN2;
  const encoded = h(p);
  const signal = h(limit * p) - p * h(limit);
  const symmetric = h(mistake + p * (1 - 2 * mistake)) - h(mistake);
  const percent = x => (100 * x).toFixed(1) + "%";
  const fraction = signal / encoded;
  const comparison = symmetric / encoded;
  const value = d.toFixed(2);
  const prior = "1 in " + (2 ** exponent).toLocaleString("en-US");
  const summary = "At this frequency the first detector retains " + percent(fraction) +
    " of the input information. The second retains " + percent(comparison) + ".";
  return {
    p, d, limit, encoded, mistake, signal, symmetric, fraction, comparison,
    value, prior, summary,
    retained: percent(fraction), other: percent(comparison),
    ceiling: percent(limit), errors: percent(mistake)
  };
}

if (typeof module !== "undefined") module.exports = { detectorSample };
if (typeof document !== "undefined") {
  const el = key => document.getElementById("detector-" + key);
  const level = el("level"), exponent = el("exponent");
  function update() {
    const data = detectorSample(+level.value, +exponent.value);
    for (const name of ["value", "prior", "retained", "other", "ceiling", "errors"]) {
      el(name).textContent = data[name];
    }
    level.setAttribute("aria-valuetext", data.value);
    exponent.setAttribute("aria-valuetext", data.prior);
    el("signal").setAttribute("value", data.fraction);
    el("symmetric").setAttribute("value", data.comparison);
    el("limit").setAttribute("value", data.limit);
    el("signal").textContent = data.retained;
    el("symmetric").textContent = data.other;
    el("limit").textContent = data.ceiling;
    el("summary").textContent = data.summary;
  }
  level.addEventListener("input", update);
  exponent.addEventListener("input", update);
  for (const button of el("presets").querySelectorAll("button")) {
    button.addEventListener("click", () => {
      level.value = "50";
      exponent.value = button.dataset.step;
      update();
      exponent.focus({ preventScroll: true });
    });
  }
  update();
  el("controls").hidden = false;
}
