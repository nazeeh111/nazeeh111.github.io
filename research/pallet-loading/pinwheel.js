// This control compares two necessary residue tests on one fixed packing.
"use strict";
(() => {
  const demo = document.getElementById("pinwheel-demo");
  if (!demo) return;
  const controls = document.getElementById("pinwheel-controls");
  const rings = document.getElementById("pinwheel-rings");
  const count = document.getElementById("pinwheel-count");
  const note = document.getElementById("pinwheel-note");
  const choices = controls.querySelectorAll('input[name="pinwheel-pair"]');

  function show() {
    const first = Number(Array.from(choices).find(choice => choice.checked).value);
    const positions = [];
    for (let i = 0; i < 22; i++) {
      const remainder = i % 4;
      if (i % 5 < 2 && (remainder === first || remainder === first + 1)) positions.push(i);
    }
    const markers = [];
    let hits = 0;
    for (const y of positions) {
      for (const x of positions) {
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", x + .5);
        circle.setAttribute("cy", y + .5);
        circle.setAttribute("r", ".27");
        if (x >= 10 && x < 12 && y >= 10 && y < 12) {
          circle.setAttribute("stroke", "white");
          hits++;
        }
        markers.push(circle);
      }
    }
    rings.replaceChildren(...markers);
    count.textContent = hits + " of 4 empty cells match";
    note.textContent = hits === 4
      ? "Rows and columns 10 and 11 leave 2 and 3 after division by 4. This pinwheel works."
      : "This choice rules out the center gap. The other pair still allows all 24 tiles.";
  }

  for (const choice of choices) choice.addEventListener("change", show);
  show();
  demo.setAttribute("data-ready", "");
  controls.hidden = false;
})();
