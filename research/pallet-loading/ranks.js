"use strict";

// Row sections of the 2,995-tile certificate. Positive counts are horizontal
// tiles, negative counts are vertical tiles, and zero denotes five empty cells.
function crossingRows(move) {
  if (!Number.isInteger(move) || move < 1 || move > 4) throw new RangeError("move");
  const bands = [
    [[1,-19,7,-15],[7,0,7,-15],[7,-13,1,-21]],
    [[7,-34,1],[7,-13,0,-2,7],[1,-34,7]],
    [[-11,1,-23,7],[-11,7,-4,0,7],[-11,7,-23,1]],
    [[-11,7,-19,1,-4],[-11,7,0,7,-4],[-11,1,-19,7,-4]]
  ][move - 1];
  return bands.map((runs,i) => {
    let x = 0;
    const row = [], ranks = [];
    for (const n of runs) {
      const w = n > 0 ? 34 : n < 0 ? 11 : 5;
      for (let j=0;j<(Math.abs(n) || 1);j++) {
        if (n > 0) ranks.push(x);
        row.push([x,w]);
        x += w;
      }
    }
    return {y:340*move+i-1, row, ranks};
  });
}

function crossing(move,rank) {
  if (!Number.isInteger(rank) || rank < 1 || rank > 8) throw new RangeError("rank");
  const rows = crossingRows(move);
  const x = rows[0].ranks[rank-1], z = rows[2].ranks[rank-1];
  const gap = rows[1].row.find(([,w]) => w === 5)[0];
  const shift = z === x ? "stays in place" :
    "shifts " + Math.abs(z-x) + " units " + (z < x ? "left" : "right");
  return {rows,x,z,gap,shift};
}

if (typeof module !== "undefined") module.exports = {crossing};
if (typeof document !== "undefined") {
  const byId = name => document.getElementById("rank-"+name);
  const moves = document.querySelectorAll("[data-crossing]");
  const marks = byId("marks"), slider = byId("input");
  function mark(name,attrs,label) {
    const node = document.createElementNS("http://www.w3.org/2000/svg",name);
    for (const [key,v] of Object.entries(attrs)) node.setAttribute(key,v);
    if (label) node.textContent = label;
    marks.appendChild(node);
  }
  function show(move) {
    for (const button of moves) button.setAttribute("aria-pressed",Number(button.dataset.crossing) === move);
    const rank = Number(slider.value);
    const {rows,x,z,gap,shift} = crossing(move,rank);
    marks.replaceChildren();
    for (const [i,{y,row}] of rows.entries()) {
      const top = (2-i)*85+32;
      mark("text",{x:0,y:top-10},["Before","Marker","After"][i]+" · row "+y);
      for (const [p,w] of row) {
        const picked = w === 34 && ((i===0 && p===x) || (i===2 && p===z));
        mark("rect",{x:p,y:top,width:w,height:36,fill:w===5?"#ffc135":picked?"#b83710":w===34?"#246492":"#99d2df",
          stroke:"#fff","stroke-width":1.2});
        if (picked) mark("text",{x:p+17,y:top+26,"text-anchor":"middle",class:"selected"},String(rank));
      }
      mark("rect",{x:0,y:top,width:646,height:36,fill:"none",stroke:"#142b40","stroke-width":1.4});
    }
    mark("path",{d:"M"+(gap-6)+" 98h17l-8.5 15Z",fill:"#ffbd33",stroke:"#713a04","stroke-width":1.5});
    byId("number").textContent = "Rank "+rank+" of 8";
    byId("readout").textContent = "Rank "+rank+" "+shift+". Its left edge is at "+x+" below the marker and "+z+" above it.";
    byId("gap").textContent = "Row "+rows[1].y+" leaves columns "+gap+" through "+(gap+4)+" empty.";
  }
  for (const button of moves) button.addEventListener("click",() => show(Number(button.dataset.crossing)));
  slider.addEventListener("input",() => show(Number(document.querySelector('[data-crossing][aria-pressed="true"]').dataset.crossing)));
  show(2);
  byId("figure").hidden = false;
}
