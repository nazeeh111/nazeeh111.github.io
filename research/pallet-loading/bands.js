/* The first eight grids in Theorem 1.1, then a full extension of width 70. */
"use strict";

function bandColumn(grids, width, x) {
  if (![126,196].includes(width) || !Number.isInteger(x) || x < 0 || x >= width) return null;
  let total = 0, horizontal = 0, vertical = 0;
  for (const [left,,w,h,columns,rows] of grids) {
    if (left >= width) continue;
    total += columns * rows;
    if (left <= x && x < left + columns * w) {
      if (w > h) horizontal += rows;
      else vertical += rows;
    }
  }
  return {total,horizontal,vertical,empty:79-7*horizontal-10*vertical};
}

if (typeof module !== "undefined") module.exports = {bandColumn};
if (typeof document !== "undefined") {
  const reader = document.getElementById("band-reader");
  const svg = document.getElementById("band-board");
  const slider = document.getElementById("band-column");
  const long = document.getElementById("band-long");
  const grids = [...svg.querySelectorAll("#band-grids rect")].map(rect => {
    const group = rect.parentNode;
    const {e,f} = group.transform.baseVal.getItem(0).matrix;
    const [w,h] = group.classList.contains("wide") ? [10,7] : [7,10];
    return [e,f,w,h,rect.width.baseVal.value/w,rect.height.baseVal.value/h];
  });
  function display() {
    const width = long.checked ? 196 : 126;
    slider.max = width-1;
    const x = +slider.value;
    const {total,horizontal,vertical,empty} = bandColumn(grids,width,x);
    svg.setAttribute("viewBox","0 0 "+width+" 79");
    document.getElementById("band-space").setAttribute("width",width);
    document.getElementById("band-extra").setAttribute("display",long.checked ? "inline" : "none");
    document.getElementById("band-track").setAttribute("x",x);
    document.getElementById("band-index").textContent = x;
    document.getElementById("band-board-title").textContent = total+" tiles on a "+width+" by 79 pallet";
    const count = horizontal+" horizontal, "+vertical+" vertical, "+empty+(empty===1 ? " empty square" : " empty squares");
    document.getElementById("band-usage").textContent = total+" tiles in all. Column "+x+" has "+count+".";
  }
  reader.addEventListener("change",display);
  slider.addEventListener("input",display);
  reader.querySelectorAll("button[data-column]").forEach(button => {
    button.addEventListener("click",() => {
      slider.value = button.dataset.column === "end" ? slider.max : button.dataset.column;
      display();
    });
  });
  svg.addEventListener("click",event => {
    const p = svg.createSVGPoint();
    p.x = event.clientX;
    p.y = event.clientY;
    const x = Math.floor(p.matrixTransform(svg.getScreenCTM().inverse()).x);
    if (0 <= x && x <= +slider.max) {
      slider.value = x;
      display();
    }
  });
  display();
  reader.hidden = false;
  svg.style.cursor = "crosshair";
}
