"use strict";

// Layer order in Figure 1. Coordinates are measured from the lower left.
// Each record gives x, y, tile width, tile height, columns and rows.
const staggeredGrids = [
  [0,0,23,11,7,2],
  [0,22,23,11,3,2],
  [161,0,11,23,46,1],
  [69,22,11,23,8,1],
  [0,44,11,23,6,1],
  [157,23,23,11,4,2],
  [66,45,23,11,2,2],
  [249,23,11,23,38,1],
  [112,45,11,23,12,1],
  [0,67,11,23,10,1],
  [244,46,23,11,5,2],
  [110,68,23,11,3,2],
  [359,46,11,23,28,1],
  [179,68,11,23,16,1],
  [0,90,11,23,16,1],
  [355,69,23,11,4,2],
  [176,91,23,11,2,2],
  [447,69,11,23,20,1],
  [222,91,11,23,20,1],
  [0,113,11,23,20,1],
  [442,92,23,11,5,2],
  [220,114,23,11,2,2],
  [557,92,11,23,10,1],
  [266,114,11,23,26,1],
  [0,136,11,23,23,1],
  [552,115,23,11,5,2],
  [253,137,23,11,18,2],
  [0,159,23,11,29,19]
];

function gridPosition(value, a) {
  const bound = Math.floor(value/23);
  const start = value%11;
  const at = j => a*Math.floor((value-j)/11)+5*j;
  if (start>bound) return at(bound);
  const end = start+11*Math.floor((bound-start)/11);
  return Math.max(at(start),at(end),at(bound));
}

function staggeredLayout(which) {
  const [W,H,a,b] = [[667,368,11,23],[3395,1873,56,117],[3279,1811,54,113]][which];
  const tiles = [];
  for (const [x,y,w,h,n,m] of staggeredGrids) {
    for (let j=0;j<m;j++) {
      for (let i=0;i<n;i++) {
        const l = x+i*w, bottom = y+j*h;
        tiles.push(which===0 ? [l,bottom,w,h] :
          [gridPosition(l,a),gridPosition(bottom,a),w===23?b:a,h===23?b:a]);
      }
    }
  }
  return {W,H,a,b,tiles};
}

if (typeof module !== "undefined") module.exports = {staggeredLayout,gridPosition};
if (typeof document !== "undefined") {
  const part = id => document.getElementById("staggered-"+id);
  const plot = part("plot"), slider = part("number");
  const buttons = document.querySelectorAll("[data-staggered-board]");
  const show = n => n.toLocaleString("en-US");
  const layouts = [0,1,2].map(staggeredLayout);
  let current, selected;
  function draw(tag, attrs) {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key,v] of Object.entries(attrs)) e.setAttribute(key,v);
    part("map").appendChild(e);
    return e;
  }
  function choose(number) {
    const [x,y,w,h] = current.tiles[number-1];
    slider.value = number;
    const t = "Tile "+number+" of 970";
    part("id").textContent = t;
    part("readout").textContent = "Lower left ("+show(x)+", "+show(y)+") · "+w+" × "+h;
    slider.setAttribute("aria-valuetext",t+", lower left "+show(x)+", "+show(y));
    if (selected) selected.remove();
    selected = draw("rect",{x,y:current.H-y-h,width:w,height:h,class:"focus"});
  }
  function display(which) {
    current = layouts[which];
    for (const button of buttons) {
      button.setAttribute("aria-pressed",Number(button.dataset.staggeredBoard)===which);
    }
    const {W,H,b,tiles} = current;
    plot.setAttribute("viewBox","0 0 "+W+" "+H);
    part("map").replaceChildren();
    const strokes = ["",""];
    for (const [x,y,w,h] of tiles) {
      strokes[Number(w===b)] += "M"+x+" "+(H-y-h)+"h"+w+"v"+h+"h-"+w+"Z";
    }
    for (const [i,d] of strokes.entries()) draw("path",{d,class:i?"horizontal":"vertical"});
    part("caption").textContent = which===0 ?
      "A 667 × 368 pallet with ten short gaps. The gaps total 46 square units." :
      which===1 ? "The new pallet measures 3,395 × 1,873. The tiles keep their orientations." :
      "On 3,279 × 1,811, area allows 973 tiles. The line capacities rule out even 971.";
    choose(Number(slider.value));
  }
  for (const button of buttons) button.addEventListener("click",()=>display(Number(button.dataset.staggeredBoard)));
  slider.addEventListener("input",()=>choose(Number(slider.value)));
  plot.addEventListener("click",event=>{
    const matrix = plot.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const y = current.H-point.y;
    const i = current.tiles.findIndex(([x,b,w,h])=>x<=point.x && point.x<x+w && b<=y && y<b+h);
    if (i>=0) choose(i+1);
  });
  display(0);
  part("viewer").hidden = false;
}
