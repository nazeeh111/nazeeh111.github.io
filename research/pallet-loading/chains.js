"use strict";

// The SVG already holds the complete packing. Number the visible orientation
// in reading order, using the same rectangles for drawing and counting.
function bindChainComparison(viewer) {
  const controls = viewer.querySelector("#chain-views");
  const buttons = controls.querySelectorAll("button");
  const note = viewer.querySelector("#chain-note");
  const notes = {
    all: note.textContent,
    horizontal: "Each pallet has 24 horizontal tiles. The first has four rows of six. The numbers restart on the second pallet.",
    vertical: "Two rows of 14 give 28 vertical tiles in the first layout. The second layout has room for 29.",
    gaps: "Column 43 is empty in the first layout. On the second pallet, the gaps lie in columns 15, 22 and 29 from the left, seven columns apart. Their sizes add up to 2 + 1 + 2 = 5."
  };

  function display(selected) {
    const mode = selected.dataset.chainView;
    viewer.dataset.view = mode;
    for (const button of buttons) button.setAttribute("aria-pressed", button === selected);
    for (const svg of viewer.querySelectorAll("svg")) {
      const labels = svg.querySelector(".chain-numbers");
      labels.replaceChildren();
      if (mode !== "horizontal" && mode !== "vertical") continue;
      let count = 0;
      for (const tile of svg.querySelectorAll(".chain-" + mode + " rect")) {
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        // Only the labels use ten units per cell, so renderers can measure
        // the figures at 18.5 px. Place the baseline half a digit below center.
        text.setAttribute("x", 10 * (tile.x.baseVal.value + tile.width.baseVal.value / 2));
        text.setAttribute("y", 10 * (tile.y.baseVal.value + tile.height.baseVal.value / 2) + 6.5);
        text.textContent = ++count;
        labels.appendChild(text);
      }
    }
    note.textContent = notes[mode];
  }

  for (const button of buttons) button.addEventListener("click", () => display(button));
  controls.hidden = false;
}

if (typeof module !== "undefined") module.exports = {bindChainComparison};
if (typeof document !== "undefined") {
  const viewer = document.getElementById("chain-comparison");
  if (viewer) bindChainComparison(viewer);
}
