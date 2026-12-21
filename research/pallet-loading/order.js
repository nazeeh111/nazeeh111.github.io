"use strict";

// All possible cumulative vacancy totals and associated levels from
// Theorem 1.2. A placement could skip any intermediate entries.
function orderBounds() {
  const result = [];
  for (let total = 0; total <= 24; total++) {
    for (let level = 0; level <= 3; level++) {
      if ((4*level+total)%9 === 0) {
        result.push({total,level,limit:3*Math.floor(total/9)+level%2});
      }
    }
  }
  return result;
}

function orderGrid(grids,x,y) {
  return grids.findIndex(([left,bottom,w,h,c,r]) =>
    left<=x && x<left+c*w && bottom<=y && y<bottom+h*r);
}

if (typeof module !== "undefined") module.exports = {orderBounds,orderGrid};

if (typeof document !== "undefined") {
  const byId = id => document.getElementById(id);
  const svg = byId("order-board");
  const fig = byId("order-reader");
  const boxes = [...svg.querySelectorAll("#order-grids rect")].map(rect => {
    const group = rect.parentNode;
    const {e,f} = group.transform.baseVal.getItem(0).matrix;
    const [w,h] = group.classList.contains("wide") ? [31,9] : [9,31];
    return [e,f,w,h,rect.width.baseVal.value/w,rect.height.baseVal.value/h];
  });
  const buttons = [...fig.querySelectorAll("button[data-grid]")];
  function showGrid(i) {
    const [x,y,w,h,c,r] = boxes[i];
    const box = byId("order-outline");
    const inset = 1.1;
    const dimensions = {x:x+inset,y:272-y-h*r+inset,width:w*c-2*inset,height:h*r-2*inset};
    for (const [key,value] of Object.entries(dimensions)) box.setAttribute(key,value);
    box.setAttribute("display","inline");
    for (const button of buttons) button.setAttribute("aria-pressed",String(+button.dataset.grid===i));
    byId("order-answer").textContent = "Grid "+(i+1)+" holds "+c*r+" tiles in "+c+
      " columns and "+r+" rows. Its lower left corner is ("+x+", "+y+").";
  }
  function gridUnder(event) {
    const p = svg.createSVGPoint();
    p.x = event.clientX;
    p.y = event.clientY;
    const hit = p.matrixTransform(svg.getScreenCTM().inverse());
    return orderGrid(boxes,hit.x,272-hit.y);
  }
  for (const button of buttons) button.addEventListener("click",()=>showGrid(+button.dataset.grid));
  svg.addEventListener("click",event=>{
    const i = gridUnder(event);
    if (i >= 0) showGrid(i);
  });
  showGrid(0);
  fig.hidden = false;
  svg.style.cursor = "pointer";

  const slider = byId("order-stop");
  const values = orderBounds();
  const bars = values.map(item=>{
    const cell = document.createElement("span");
    const bar = document.createElement("span");
    const top = document.createElement("b");
    top.textContent = item.limit;
    bar.style.height = 0.86*item.limit+"rem";
    bar.append(top);
    cell.append(bar,String(item.total));
    byId("order-bars").append(cell);
    return cell;
  });
  function showLimit() {
    const i = +slider.value;
    const {total,level,limit} = values[i];
    slider.setAttribute("aria-valuetext",total+" empty squares");
    bars.forEach((b,j)=>b.classList.toggle("marked",i===j));
    byId("order-value").textContent = total+" empty squares. Level "+level+
      ". The score is at most "+limit+" of the 9 needed.";
  }
  slider.addEventListener("input",showLimit);
  bars.forEach((b,j)=>b.addEventListener("click",()=>{slider.value = j;showLimit();}));
  showLimit();
  byId("order-walk").hidden = false;
}
