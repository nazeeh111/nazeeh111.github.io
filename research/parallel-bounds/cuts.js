"use strict";
(() => {
  const node = id => document.getElementById(id);
  const data = Array.from(node("counts").tBodies[0].rows, row =>
    Array.from(row.cells, cell => cell.textContent));
  const markers = Array.from(node("markers").querySelectorAll("circle"));
  const control = node("probe");
  const number = i => Number(data[i][3].replaceAll(",", ""));
  function display() {
    const step = Number(control.value);
    const [, x, y, left] = data[step];
    const count = number(step);
    const removed = step ? number(step - 1) - count : 0;
    node("index").textContent = String(step);
    node("earlier").disabled = step === 0;
    node("later").disabled = step === data.length - 1;
    node("remaining").textContent = left;
    node("removed").textContent = removed.toLocaleString("en-US");
    for (const key of ["cx", "cy"]) {
      node("chosen").setAttribute(key, markers[step].getAttribute(key));
    }
    const prefix = step ? "Test " + step + " uses x = " + x + " and y = " + y + ". " :
      "No tests applied. ";
    node("reading").textContent = prefix + (count === 1 ?
      "One split remains." : left + " splits remain.");
  }
  control.addEventListener("input", display);
  node("earlier").addEventListener("click", () => { control.stepDown(); display(); });
  node("later").addEventListener("click", () => { control.stepUp(); display(); });
  display();
  document.querySelector(".interactive").hidden = false;
})();
