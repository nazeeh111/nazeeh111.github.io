// A ten-strip example from Figures 1 and 2 of the sweep paper.
// Coordinates of tiles and vacant unit cells start at the lower left.
"use strict";
(() => {
  function build() {
    const steps = [], tiles = [], holes = [], levels = [[0,13]];
    let x = 0, y = 13, previousRise = false;
    function grid(left,bottom,cols,rows,w,h) {
      for (let j=0; j<rows; j++)
        for (let i=0; i<cols; i++)
          tiles.push([left+i*w,bottom+j*h,w,h]);
    }
    for (const delta of [-9,2,2,2,-9,2,2,2,2,-9]) {
      const rise = delta>0, width = rise ? 3 : 8;
      const lower = Math.min(y,y+delta), upper = Math.max(y,y+delta);
      const start = tiles.length;
      grid(7*x,0,width,lower,7,11);
      if (rise) {
        grid(7*x-1,11*lower,2,3,11,7);
        if (previousRise) holes.push([7*x-1,11*y-1]);
      } else {
        grid(7*x,11*lower,5,3,11,7);
        grid(7*x,11*lower+21,5,8,11,7);
        grid(7*x,11*lower+77,5,3,11,7);
      }
      grid(7*x-1,11*upper-1,width,13-upper,7,11);
      x+=width;
      y+=delta;
      levels.push([x,y]);
      steps.push({start, end:tiles.length, gaps:holes.length,
                  join:rise && previousRise, rise});
      previousRise = rise;
    }
    return {steps, tiles, holes, levels};
  }

  function display(doc) {
    const {steps,tiles,holes,levels} = build();
    const el = name => doc.getElementById("sweep-"+name);
    const svg = (tag,attrs) => {
      const node = doc.createElementNS("http://www.w3.org/2000/svg",tag);
      for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
      return node;
    };
    const X = i => levels[i][0]*314/45;
    const Y = i => 52-levels[i][1]*3.2;
    const path = (name,data) => el(name).setAttribute("d",data);
    const line = n => levels.slice(0,n+1).map((_,i)=>
      (i ? "L" : "M")+X(i)+" "+Y(i)).join("");
    const parts = tiles.map(([x,y,w,h])=>"M"+x+" "+y+"h"+w+"v"+h+"h-"+w+"Z");
    const slider = el("slider");
    path("guides",levels.slice(1,-1).map((_,i)=>"M"+X(i+1)+" 0v62").join(""));
    path("skyline",line(steps.length));
    let current;
    function show(size) {
      const n = current = Math.max(1,Math.min(steps.length,Math.round(size)));
      const {start,end,gaps,rise,join} = steps[n-1];
      slider.value = String(n);
      slider.setAttribute("aria-valuetext",n+" of 10 strips complete");
      el("prev").disabled = n===1;
      el("next").disabled = el("full").disabled = n===steps.length;
      el("step").textContent = "Strip "+n+" of 10";
      el("total").textContent = end+" tiles · "+gaps+(gaps===1 ? " gap" : " gaps");
      const change = (rise ? "Rise" : "Fall")+" from "+levels[n-1][1]+" to "+levels[n][1]+". ";
      const effect = join ? "A new gap opens at ("+holes[gaps-1].join(", ")+")." :
                     n===10 ? "All five gaps are accounted for." : "No new gap.";
      el("note").textContent = change+"Add "+(end-start)+" tiles. "+effect;
      path("later",parts.slice(end).join(""));
      for (const [name,width] of [["across",11],["up",7]]) {
        path(name,parts.slice(0,end).filter((_,i)=>tiles[i][2]===width).join(""));
      }
      el("holes").replaceChildren(...holes.slice(0,gaps).map(([x,y])=>
        svg("circle",{cx:x+.5,cy:y+.5,r:2.05})));
      path("line",line(n));
      el("current").setAttribute("x",X(n-1));
      el("current").setAttribute("width",X(n)-X(n-1));
      const dots = [];
      for (let i=0; i<n; i++) {
        if (steps[i].join) dots.push(svg("circle",{cx:X(i),cy:Y(i),r:2.15}));
      }
      // Place the endpoint just inside the view at the right edge.
      dots.push(svg("circle",{class:"sweep-end",cx:Math.min(312,X(n)),cy:Y(n),r:1.8}));
      el("knots").replaceChildren(...dots);
    }
    slider.addEventListener("input",()=>show(Number(slider.value)));
    el("prev").addEventListener("click",()=>show(current-1));
    el("next").addEventListener("click",()=>show(current+1));
    el("full").addEventListener("click",()=>show(steps.length));
    show(Number(slider.value));
    el("reader").hidden = false;
  }

  if (typeof module==="object" && module.exports) module.exports = {build,display};
  if (typeof document!=="undefined" && document.getElementById("sweep-reader")) display(document);
})();
