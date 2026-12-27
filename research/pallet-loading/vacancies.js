"use strict";

// Coordinates in the displayed axes. The longer wall runs left to right.
// Store one rectangle per grid and compute a single tile on demand.
function vacancyExample(which) {
  const backward = which === 3;
  const W = [1012,1610,1610,1760][which];
  const H = backward ? 992 : 874;
  const [a,b] = backward ? [21,32] : [13,46];
  const grids = [], gaps = [];
  let count = 0;
  function grid(x,y,c,d,cols,rows,down=false) {
    grids.push({x,y,c,d,cols,rows,down,start:count});
    count += cols*rows;
  }
  if (backward) {
    // The two moves in the corollary. The paper uses exchanged axes.
    for (let i=1;i<=2;i++) {
      const y = (i-1)*336;
      grid(0,y+320,32,21,17*i,16,true);
      grid(i*544+2,y,32,21,17*(3-i),16,true);
      grid((i-1)*544,y,21,32,26,10,true);
      gaps.push([i*544,y+320,2,16]);
    }
    grid(1088,672,21,32,32,10,true);
    grid(1634,0,21,32,6,21,true);
  } else {
    const repack = which===2;
    const end = repack ? W : 1012;
    const stock = repack ? [0,31,62,92] : [0,16,31,46];
    for (let i=0;i<3;i++) {
      const bottom = i*92;
      const x = 13*stock[i], right = x+414, left = 13*stock[i+1];
      grid(x,bottom,46,13,9,7);
      grid(right,bottom,13,46,(end-right)/13,2,true);
      grid(0,bottom+91,13,46,stock[i+1],2,true);
      gaps.push([left,bottom+91,right-left,1]);
    }
    const last = 13*stock[3];
    grid(last,276,46,13,(end-last)/46,7);
    grid(0,367,46,13,end/46,39);
    if (which===1) grid(1012,0,13,46,46,19);
  }

  function at(i) {
    if (!Number.isInteger(i) || i<0 || i>=count) throw new RangeError("tile index");
    const {x,y,c,d,cols,rows,down,start} = grids.find(g=>i<g.start+g.rows*g.cols);
    const j = i-start;
    return [x+c*(down?Math.floor(j/rows):j%cols),y+d*(down?j%rows:Math.floor(j/cols)),c,d];
  }
  function hit(X,Y) {
    for (const {x,y,c,d,cols,rows,down,start} of grids) {
      const i = Math.floor((X-x)/c), j = Math.floor((Y-y)/d);
      if (0<=i && i<cols && 0<=j && j<rows) return start+(down?i*rows+j:j*cols+i);
    }
    return -1;
  }
  return {W,H,a,b,count,grids,gaps,at,hit};
}

if (typeof module !== "undefined") module.exports = {vacancyExample};
if (typeof document !== "undefined") {
  const el = name=>document.getElementById("vacancy-"+name);
  const slider = el("number"), plot = el("plot"), map = el("map");
  const buttons = document.querySelectorAll("[data-vacancy]");
  const show = n=>n.toLocaleString("en-US");
  let current, focus;
  function add(tag,attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [name,value] of Object.entries(attrs)) node.setAttribute(name,value);
    map.appendChild(node);
    return node;
  }
  function choose(i) {
    const [x,y,c,d] = current.at(i);
    slider.value = i+1;
    const desc = "Tile "+show(i+1)+" of "+show(current.count);
    const coords = "Lower left ("+show(x)+", "+show(y)+") · "+c+" × "+d;
    el("id").textContent = desc;
    el("readout").textContent = coords;
    slider.setAttribute("aria-valuetext",desc+", "+coords);
    if (focus) focus.remove();
    focus = add("rect",{class:"focus",x,y:current.H-y-d,width:c,height:d});
  }
  function display(which) {
    current = vacancyExample(which);
    const {W,H,a,b,count,grids,gaps} = current;
    for (const button of buttons) button.setAttribute("aria-pressed",Number(button.dataset.vacancy)===which);
    plot.setAttribute("viewBox","0 0 "+W+" "+H);
    map.replaceChildren();
    for (const {x,y,c,d,cols,rows} of grids) {
      const width=c*cols, height=d*rows, top=H-y-height;
      add("rect",{x,y:top,width,height,class:c===b?"horizontal":"vertical"});
      let lines="";
      for (let j=1;j<cols;j++) lines+="M"+(x+j*c)+" "+top+"v"+height;
      for (let j=1;j<rows;j++) lines+="M"+x+" "+(top+j*d)+"h"+width;
      add("path",{d:lines,class:"lines"});
    }
    for (const [x,y,w,h] of gaps) {
      const d=w>h?"M"+x+" "+(H-y-h/2)+"h"+w:"M"+(x+w/2)+" "+(H-y)+"v"+(-h);
      add("path",{d,class:"gap"});
    }
    if (which===1) add("path",{d:"M1012 0V874",class:"cut"});
    const notes = [
      "Three gaps leave 644 square units empty. The height bound rules out a 1,479th tile.",
      "The new strip to the right of the dashed line holds 874 tiles. The original gaps remain.",
      "The three gaps now total 46 square units. Repacking recovers exactly 598, the area of one tile.",
      "Two backward steps leave two gaps of 2 × 16. In eight grids the packing meets the area bound."
    ];
    el("caption").textContent = show(count)+" tiles of "+a+" × "+b+" on "+show(W)+" × "+show(H)+". "+notes[which];
    slider.max = count;
    choose(count-1);
  }
  for (const button of buttons) button.addEventListener("click",()=>display(Number(button.dataset.vacancy)));
  slider.addEventListener("input",()=>choose(Number(slider.value)-1));
  plot.addEventListener("click",event=>{
    const matrix=plot.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const i = current.hit(p.x,current.H-p.y);
    if (i>=0) choose(i);
  });
  display(2);
  el("viewer").hidden = false;
}
