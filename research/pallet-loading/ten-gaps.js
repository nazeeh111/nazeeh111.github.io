// A finite illustration of the complementary-residue theorem. The independent
// Python reader also supports inputs for which drawing every tile is infeasible.
(() => {
  "use strict";
  const W = 560, H = 569, a = 13, b = 15;
  // Coordinates in the physical pallet, in order of the diagonal reader.
  const blocks = [
    [208,0,313,104],
    [104,120,209,224], [222,119,312,210], [351,105,456,209],
    [221,225,326,329], [352,239,442,330], [455,240,560,344],
    [0,360,105,464], [235,359,325,450], [338,345,443,449],
    [234,465,339,569]
  ];

  function layout() {
    const tiles = [], anchors = [];
    for (const [l,d,r,t] of blocks) {
      if ((r-l)%b || (t-d)%a) throw new Error("Nonintegral grid");
      for (let y=d; y<t; y+=a)
        for (let x=l; x<r; x+=b) tiles.push([x,y,b,a]);
      anchors.push([Math.floor(l/a), Math.ceil(d/b), Math.floor(r/a), Math.ceil(t/b)]);
    }
    // Each crossed block changes a coordinate by one. Cells covered by
    // blocks have already been filled with the other orientation.
    for (let j=0; j<(H+1)/b; ++j) {
      for (let i=0; i<(W-1)/a; ++i) {
        let h=0, v=0, covered=false;
        for (const [l,d,r,t] of anchors) {
          if (d<=j && j<t) {
            if (l<=i && i<r) covered=true;
            if (r<=i) h^=1;
          }
          if (l<=i && i<r && t<=j) v^=1;
        }
        if (!covered) tiles.push([a*i+h,b*j-v,a,b]);
      }
    }
    // Verify in the original units, including all ten missing cells.
    const cells = new Uint8Array(W*H), holes = [];
    for (const [x,y,w,h] of tiles) {
      if (x<0 || y<0 || x+w>W || y+h>H) throw new Error("Tile outside pallet");
      for (let j=y; j<y+h; ++j)
        for (let i=x; i<x+w; ++i)
          if (cells[j*W+i]++) throw new Error("Overlapping tiles");
    }
    for (let x=0; x<W; ++x)
      for (let y=0; y<H; ++y)
        if (!cells[y*W+x]) holes.push([x,y]);
    if (holes.length!==10 || tiles.length!==1634) throw new Error("Unexpected count");
    return {tiles, holes};
  }

  function display(root) {
    const el = id => root.getElementById("ten-" + id);
    const {tiles, holes} = layout();
    const path = w => tiles.filter(t => t[2]===w).map(([x,y,u,v]) =>
      "M"+x+" "+(H-y-v)+"h"+u+"v"+v+"h-"+u+"Z").join("");
    el("across").setAttribute("d", path(b));
    el("up").setAttribute("d", path(a));
    const points = holes.map(([x,y]) => [x+.5,H-y-.5]);
    const markers = points.map(([x,y],i) => {
      const dot = root.createElementNS("http://www.w3.org/2000/svg","circle");
      dot.setAttribute("cx",x);
      dot.setAttribute("cy",y);
      dot.setAttribute("r",11);
      dot.addEventListener("click", () => show(i));
      el("pins").appendChild(dot);
      return dot;
    });
    let current=0;
    function show(i) {
      current = (i+holes.length)%holes.length;
      const [x,y] = holes[current], [cx,cy] = points[current];
      for (let j=0; j<markers.length; ++j)
        markers[j].classList.toggle("selected", j===current);
      el("square").setAttribute("x",cx-17.5);
      el("square").setAttribute("y",cy-17.5);
      el("detail").setAttribute("viewBox",[cx-17.5,cy-17.5,35,35].join(" "));
      el("gap").setAttribute("x",x);
      el("gap").setAttribute("y",H-y-1);
      el("position").textContent="Gap "+(current+1)+" of 10";
      el("xy").textContent="Lower left corner ("+x+", "+y+")";
      el("mods").textContent=x+" = "+(x/a)+" × 13 and "+y+" = "+((y+1)/b)+" × 15 − 1.";
    }
    el("prev").addEventListener("click", () => show(current-1));
    el("next").addEventListener("click", () => show(current+1));
    show(2);
    el("reader").hidden=false;
  }
  if (typeof module!=="undefined" && module.exports) module.exports={layout,display};
  if (typeof document!=="undefined" && document.getElementById("ten-reader")) display(document);
})();
