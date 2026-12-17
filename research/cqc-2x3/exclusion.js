"use strict";

// The two signals are the common dark vector and the leading eigenvector
// of a Q_0 + (1-a) R_0. Section 1 gives the construction and the limit.
function exclusion(weight, exponent) {
  if (!Number.isInteger(weight) || weight < 0 || weight > 100 ||
      !Number.isInteger(exponent) || exponent < 1 || exponent > 128) {
    throw new RangeError("Invalid weight or prior");
  }
  const a = weight / 100, b = 1 - a, p = 2 ** (-exponent);
  const d = Math.sqrt((a - b) ** 2 + 4 * a * b / 3);
  const q = Math.min(1, (1 + (a - b / 3) / d) / 2);
  const r = Math.min(1, (1 + (b - a / 3) / d) / 2);
  const h = t => t === 0 || t === 1 ? 0
    : -(t * Math.log(t) + (1 - t) * Math.log1p(-t)) / Math.LN2;
  const chi = h(p);
  const info = t => h(p * t) - p * h(t);
  const Q = info(q), R = info(r);
  return { a, b, p, q, r, chi, Q, R, ratio: (a * Q + b * R) / chi, limit: (1 + d) / 2 };
}

if (typeof module !== "undefined") module.exports = { exclusion };
if (typeof document !== "undefined") {
  const get = id => document.getElementById(id);
  const weight = get("q-weight"), prior = get("rarity");
  function renderTradeoff() {
    const e = Number(prior.value);
    const { a, b, chi, Q, R, ratio, limit } = exclusion(Number(weight.value), e);
    get("weights").value = a.toFixed(2) + " / " + b.toFixed(2);
    weight.setAttribute("aria-valuetext", "Q " + a.toFixed(2) + ", R " + b.toFixed(2));
    get("prior").value = "1 / 2^" + e;
    prior.setAttribute("aria-valuetext", "One in two to the power " + e);
    for (const [key, value] of [["q-share", Q / chi], ["r-share", R / chi]]) {
      get(key).textContent = (100 * value).toFixed(2) + "%";
      get(key + "-bar").style.width = Math.min(100, 100 * value) + "%";
    }
    get("trade-ratio").textContent = ratio.toFixed(6);
    get("trade-limit").textContent = limit.toFixed(6);
    get("trade-status").textContent = a === b
      ? "With equal weights the unweighted sum is " + (2 * ratio).toFixed(6) +
        " times the label entropy. Its limit is " + (2 * limit).toFixed(6) + "."
      : a * b === 0
        ? "Only one measurement has weight. It distinguishes these two signals perfectly."
        : "The weighted ratio is " + (limit - ratio).toFixed(6) +
          " below the sharp bound. Rarer signals bring the ratio closer.";
  }
  for (const slider of [weight, prior]) slider.addEventListener("input", renderTradeoff);
  get("restore-signals").addEventListener("click", () => {
    weight.value = "50";
    prior.value = "8";
    renderTradeoff();
    weight.focus();
  });
  renderTradeoff();
  get("trade-reader").hidden = false;
}
