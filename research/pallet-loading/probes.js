"use strict";

// The reference column of the marked run is zero. Endpoints are inclusive.
function probeHits(start, nearLeft, nearRight) {
  if (!Number.isInteger(start) || start < -17 || start > 14) return null;
  const end = start + 17;
  const left = nearLeft ? -1 : -2;
  const right = nearRight ? 15 : 16;
  const hitLeft = start <= left && left <= end;
  const hitRight = start <= right && right <= end;
  return {start, end, left, right, hitLeft, hitRight};
}

if (typeof module !== "undefined") module.exports = {probeHits};

if (typeof document !== "undefined") {
  const el = id => document.getElementById("probe-" + id);
  const leftControl = el("near-left"), rightControl = el("near-right");
  const startControl = el("start");

  function showProbes() {
    const {start, end, left, right, hitLeft, hitRight} =
      probeHits(startControl.valueAsNumber, leftControl.checked, rightControl.checked);
    const hit = hitLeft && hitRight ? "both probes" : hitLeft ? "the left probe" : "the right probe";
    const minus = x => String(x).replace("-", "−");
    const sentence = "The tile covers columns " + minus(start) + " to " + end +
      " and touches " + hit + ".";
    el("tile").setAttribute("transform", "translate(" + (175 + 10*start) + " 0)");
    for (const [name, column, touches] of [["left", left, hitLeft], ["right", right, hitRight]]) {
      const marker = el(name);
      marker.setAttribute("transform", "translate(" + (180 + 10*column) + " 0)");
      marker.querySelector(".hit").setAttribute("visibility", touches ? "visible" : "hidden");
    }
    const label = "Probes at " + minus(left) + " and " + right + ". " + sentence;
    el("desc").textContent = label;
    el("output").textContent = label;
  }

  for (const control of [startControl, leftControl, rightControl])
    control.addEventListener("input", showProbes);
  showProbes();
  el("controls").hidden = false;
}
