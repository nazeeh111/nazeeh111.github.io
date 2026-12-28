"use strict";

function assignment(record, swapIndex, changed) {
  const [other, cost] = record.swaps[swapIndex];
  const dots = [];
  for (const [j, [a,b]] of record.centers.entries()) {
    for (const side of [-1, 1]) {
      const selected = side < 0 ? j === other : j === swapIndex;
      const first = record.best[j] === 2 || record.best[j] === side;
      dots.push({x: side*a, y:b, first: changed && selected ? !first : first,
        selected, j, side});
    }
  }
  return {dots, cost:changed ? cost : record.direct, other};
}

function mount() {
  const get = id => document.getElementById(id);
  const svg = "http://www.w3.org/2000/svg";
  const format = n => n.toLocaleString("en-US");
  const degree = get("degree"), slider = get("index");
  const rows = document.querySelectorAll("#all tbody tr");
  const chosen = () => filters.find(f => f.degree === +degree.value);

  function render() {
    const r = chosen(), j = +slider.value - 1;
    const on = document.querySelector('input[name="mode"]:checked').value === "swap";
    const {dots, cost, other} = assignment(r,j,on);
    const group = get("points");
    group.replaceChildren();
    for (const p of dots) {
      const x = 129 + 50*p.x, y = 188 - 50*p.y;
      const dot = document.createElementNS(svg, p.first ? "path" : "circle");
      dot.setAttribute("class", p.first ? "one" : "two");
      if (p.first) dot.setAttribute("d", "M"+x+" "+y+"m0 -3.25 3.25 3.25 -3.25 3.25 -3.25 -3.25Z");
      else {
        dot.setAttribute("cx", x);
        dot.setAttribute("cy", y);
        dot.setAttribute("r", 2.45);
      }
      group.append(dot);
      if (p.selected) {
        const ring = get(p.side > 0 ? "right" : "left");
        ring.setAttribute("cx", x);
        ring.setAttribute("cy", y);
      }
    }
    const toFirst = dots.find(p => p.selected && p.side > 0).first;
    const pair = "Left root " + (other+1) + " in " + (toFirst ? "factor two" : "factor one") +
      ", right root " + (j+1) + " in " + (toFirst ? "factor one." : "factor two.");
    get("runs").textContent = format(cost);
    get("relative").textContent = on ?
      (cost/r.direct).toLocaleString("en-US", {maximumFractionDigits:2}) + " times the best trial count" :
      "Best split for this filter";
    get("count").textContent = format(r.partitions);
    get("checks").textContent = format(r.survivors);
    get("which").textContent = (j+1) + " of " + r.centers.length;
    slider.setAttribute("aria-valuetext", "Swap " + get("which").textContent + ". " + pair);
    get("summary").textContent = pair + " The swap changes the trial bound from " +
      format(r.direct) + " to " + format(r.swaps[j][1]) + ".";
    get("chart-desc").textContent = r.degree/4 + " roots in each factor. " + pair +
      " Diamonds belong to the first factor and circles to the second.";
    get("proof").href = rows[filters.indexOf(r)].querySelector("a").href;
  }

  function choose() {
    slider.max = chosen().swaps.length;
    slider.value = 1;
    render();
  }
  slider.addEventListener("input", render);
  document.querySelectorAll('input[name="mode"]').forEach(e => e.addEventListener("change",render));
  degree.addEventListener("change", choose);
  choose();
  get("demo").hidden = false;
}

if (typeof document !== "undefined") mount();
if (typeof module !== "undefined") module.exports = assignment;
