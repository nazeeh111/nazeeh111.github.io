"use strict";

// Column order b, b^-1. Row order a, a^-1. All coefficients scaled by ten.
function lastSignal(partner, last) {
  if (!["1", "2"].includes(partner) || !["a", "b"].includes(last)) {
    throw new RangeError("Expected partner 1 or 2 and signal a or b");
  }
  const p = ["3", "4i", "4i", "3"];
  const q = partner === "1" ? ["3", "−4i", "4i", "−3"] : ["3", "4i", "−4i", "−3"];
  const other = last === "a" ? 1 : 2;
  const face = last === "a" ? "top row" : "left column";
  const match = p[other] === q[other];
  const order = partner === "1" ? ["a", "b"] : ["b", "a"];
  return {p, q, order, other, match, face};
}

if (typeof module !== "undefined") module.exports = lastSignal;

if (typeof document !== "undefined") {
  const panel = document.getElementById("interactive");
  function update() {
    const partner = panel.querySelector('input[name="partner"]:checked').value;
    const last = panel.querySelector('input[name="last"]:checked').value;
    const {p, q, order, other, match, face} = lastSignal(partner, last);
    const label = partner === "1" ? "Q₁" : "Q₂";
    document.getElementById("q-label").textContent = label;
    panel.querySelectorAll("td").forEach((cell, index) => {
      const k = index % 4;
      cell.textContent = (index < 4 ? p : q)[k];
      cell.classList.toggle("selected", k === 0 || k === other);
      cell.classList.toggle("conflict", !match && k === other);
    });
    document.getElementById("verdict").textContent = last + (match ? " can" : " cannot") + " come last.";
    document.getElementById("comparison").textContent = "The " + face + " reads 3, " + p[other] +
      " in 10P and 3, " + q[other] + " in 10" + label + (match ? ". Both coefficients agree." : ". The second signs differ.");
    document.getElementById("word").textContent = "For " + label + " use A(" + order[0] + ") D(u) A(" + order[1] + ").";
  }
  panel.addEventListener("change", update);
  window.addEventListener("pageshow", update);
  update();
  panel.hidden = false;
}
