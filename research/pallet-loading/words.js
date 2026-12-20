"use strict";

function sampleRows(start) {
  if (!Number.isInteger(start) || start < 0 || start > 6) return null;
  const rows = [], gaps = [];
  for (let y = start; y < 31; y += 7) {
    rows.push(y);
    if (y >= 15 && y < 24) gaps.push([7, y]);
    if (y === 7) gaps.push([14, y]);
  }
  const left = gaps.some(([x]) => x < 10);
  const right = gaps.some(([x]) => x > 10);
  const wall = left && right ? "Both sides have a gap." :
    left ? "The right side is clear." : "The left side is clear.";
  const count = gaps.length === 1 ? "One vacant cell." : "Two vacant cells.";
  return {rows, gaps, message: "Rows " + rows.join(", ") + ". " + count + " " + wall};
}

if (typeof module !== "undefined") module.exports = {sampleRows};

if (typeof document !== "undefined") {
  const get = name => document.getElementById("word-" + name);
  const inputs = Array.from(get("controls").querySelectorAll("input"));
  const svg = (name, attrs) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [k, value] of Object.entries(attrs)) node.setAttribute(k, value);
    return node;
  };
  function paintSample() {
    const {rows, gaps, message} = sampleRows(Number(inputs.find(i => i.checked).value));
    get("rows").replaceChildren(...rows.map(y =>
      svg("rect", {x:0, y, width:50, height:1, class:"sample"})));
    get("hits").replaceChildren(...gaps.map(([x, y]) =>
      svg("circle", {cx:x+.5, cy:y+.5, r:.63})));
    get("desc").textContent = message + " " +
      gaps.map(([x,y]) => "Vacancy at column " + x + ", row " + y + ".").join(" ");
    get("output").textContent = message;
  }

  for (const input of inputs) input.addEventListener("change", paintSample);
  paintSample();
  get("controls").hidden = false;
}
