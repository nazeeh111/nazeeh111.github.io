"use strict";

// A point on a fixed circle. The share is measured in tenths of a percent.
// Compute a small binary probability by rationalizing 1 - sqrt(t).
function readoutProfile(level, share) {
  if (![6000, 8510, 9990, 9999].includes(level) ||
      !Number.isInteger(share) || share < 0 || share > 500) {
    throw new RangeError("Choose a displayed radius and a share between 0% and 50%.");
  }
  const s = level / 10000;
  function entropy(t) {
    const q = (1 - t) / (2 * (1 + Math.sqrt(t)));
    return q === 0 ? 0 : -(q * Math.log(q) + (1 - q) * Math.log1p(-q)) / Math.LN2;
  }
  function at(k) {
    const a = s * k / 1000, b = s - a;
    const bits = entropy(b) - entropy(1 - a);
    return { x: Math.sqrt(a), z: Math.sqrt(b), bits, ratio: bits / (b * (1 - a)) };
  }
  const point = at(share);
  const axis = at(0).ratio, diagonal = at(500).ratio;
  const best = Math.max(axis, diagonal);
  const position = axis > diagonal ? "one fair readout" : "equal biases";
  return { ...point, axis, diagonal, best, position, fraction: point.ratio / best };
}

if (typeof module !== "undefined") module.exports = { readoutProfile };
if (typeof document !== "undefined") {
  const part = name => document.getElementById("limit-" + name);
  const slider = part("share");
  const presets = part("presets").querySelectorAll("button");
  let current = 8510;
  const X = k => 8 + k * 0.968;
  const Y = f => 164 - 154 * f;
  function draw() {
    const path = [];
    for (let i = 0; i <= 500; i++) {
      const point = readoutProfile(current, i);
      path.push(X(i).toFixed(2) + "," + Y(point.fraction).toFixed(2));
    }
    part("curve").setAttribute("points", path.join(" "));
    part("peak").setAttribute("cx", X(readoutProfile(current, 0).position ===
      "equal biases" ? 500 : 0));
    for (const button of presets) {
      button.setAttribute("aria-pressed", String(+button.dataset.level === current));
    }
  }
  function update() {
    const k = +slider.value;
    const d = readoutProfile(current, k);
    const label = (k / 10).toFixed(1) + "%";
    const percent = (100 * d.fraction).toFixed(1) + "%";
    slider.setAttribute("aria-valuetext", label);
    part("share-value").textContent = label;
    part("x").textContent = d.x.toFixed(4);
    part("z").textContent = d.z.toFixed(4);
    part("bits").textContent = d.bits.toFixed(7);
    part("here").setAttribute("cx", X(k));
    part("here").setAttribute("cy", Y(d.fraction));
    part("line").setAttribute("x1", X(k));
    part("line").setAttribute("x2", X(k));
    part("line").setAttribute("y1", Y(d.fraction));
    part("now").textContent = d.ratio.toFixed(7);
    part("best").textContent = d.best.toFixed(7);
    part("summary").textContent = "At s = " + current / 10000 +
      ", the maximum occurs with " + d.position +
      ". The selected direction reaches " + percent + " of that maximum.";
  }
  for (const button of presets) {
    button.addEventListener("click", () => {
      current = +button.dataset.level;
      draw();
      update();
      slider.focus({ preventScroll: true });
    });
  }
  slider.addEventListener("input", update);
  draw();
  update();
  part("controls").hidden = false;
}
