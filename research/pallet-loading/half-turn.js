"use strict";

// Compare both lists of usable line lengths in the upper-bound proof.
function lineCapacity(axis, omitted) {
  if (axis !== 0 && axis !== 1) throw RangeError("axis");
  const [length, changed, max] = axis === 0 ? [1007, 567, 27] : [381, 213, 10];
  if (!Number.isInteger(omitted) || omitted < 0 || omitted > max) throw RangeError("omitted");
  const long = max - omitted;
  const before = Math.floor((length - long * 37) / 18);
  const after = Math.floor((changed - long * 21) / 10);
  return {length, changed, long, before, after};
}

if (typeof module !== "undefined") module.exports = {lineCapacity};

if (typeof document !== "undefined") {
  const get = id => document.getElementById(id);
  const controls = get("turn-steps");
  const steps = [...controls.querySelectorAll("button[data-stage]")];
  const captions = [
    "Eight grids hold 247 tiles. Their steps leave space for a rotated copy.",
    "247 + 247 = 494 tiles in 16 grids. The empty strip at the top is 54 units high.",
    get("turn-count").textContent
  ];
  for (const button of steps) {
    button.addEventListener("click", () => {
      const stage = Number(button.dataset.stage);
      get("turn-copy").style.display = stage < 1 ? "none" : "";
      get("turn-cap").style.display = stage < 2 ? "none" : "";
      for (const el of steps) el.setAttribute("aria-pressed", String(el === button));
      get("turn-count").textContent = captions[stage];
    });
  }
  controls.hidden = false;

  const axis = get("turn-axis");
  const slider = get("turn-omit");
  function compare() {
    const direction = Number(axis.value);
    slider.max = direction === 0 ? "27" : "10";
    const omitted = slider.valueAsNumber;
    const {length, changed, long, before, after} = lineCapacity(direction, omitted);
    slider.setAttribute("aria-valuetext", omitted + " of " + slider.max + " removed");
    get("turn-capacity").textContent =
      "Remove " + omitted + " of " + slider.max + ", leaving " + long + " long. " +
      "At length " + length + " there is room for " + before + " short sides. " +
      "At length " + changed + " there is room for " + after + "." +
      (after > before ? " The new width gains one." : " The counts match.");
  }
  axis.addEventListener("change", compare);
  slider.addEventListener("input", compare);
  compare();
  get("turn-lengths").hidden = false;
}
