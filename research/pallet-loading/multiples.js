"use strict";

// Finite examples from the two packing certificates, in the paper's axes.
// Each grid lists x, y, tile width and height, columns, rows.
function periodLayout(stage) {
  if (![0,1,2].includes(stage)) throw new RangeError("stage");
  const grids = stage === 2 ? [
    [0,0,8,17,17,7], [136,0,17,8,5,15], [0,119,17,8,4,15], [68,119,8,17,8,7],
    [132,120,17,8,1,2], [149,120,8,17,9,1], [132,136,8,17,2,6], [148,137,17,8,1,2],
    [165,137,8,17,7,1], [148,153,8,17,2,19], [164,154,17,8,1,2], [181,154,8,17,5,1],
    [164,170,8,17,2,18], [180,171,17,8,1,2], [197,171,8,17,3,1], [180,187,8,17,2,17],
    [196,188,17,8,1,36], [213,188,8,17,1,25], [72,238,17,8,4,15], [140,238,8,17,1,14],
    [0,239,8,17,9,7], [0,358,8,17,7,15], [56,358,17,8,4,17], [124,358,8,17,2,7],
    [141,476,8,17,9,1], [124,477,17,8,1,2], [128,493,17,8,5,15], [56,494,8,17,9,7],
    [0,613,17,8,13,2]
  ] : [
    [0,0,8,17,4,1], [32,0,17,8,1,2], [49,0,8,17,4,1], [81,0,17,8,1,2],
    [98,0,8,17,4,1], [130,0,17,8,1,2], [147,0,8,17,4,1], [179,0,17,8,1,2],
    [196,0,8,17,1,1], [204,0,17,8,1,2], [33,16,8,17,2,2], [82,16,8,17,2,2],
    [131,16,8,17,2,2], [180,16,8,17,2,1], [213,16,8,17,1,2], [0,17,8,17,2,1],
    [16,17,17,8,1,2], [49,17,8,17,2,1], [65,17,17,8,1,2], [98,17,8,17,2,1],
    [114,17,17,8,1,2], [147,17,8,17,2,1], [163,17,17,8,1,2], [196,17,17,8,1,2],
    [17,33,8,17,2,1], [66,33,8,17,2,1], [115,33,8,17,2,1], [164,33,8,17,2,1],
    [180,33,17,8,1,2], [197,33,8,17,2,1], [0,34,17,8,1,2], [49,34,17,8,1,2],
    [98,34,17,8,1,2], [147,34,17,8,1,2], [180,49,8,17,2,2], [0,50,8,17,4,1],
    [32,50,17,8,1,2], [49,50,8,17,4,1], [81,50,17,8,1,2], [98,50,8,17,4,1],
    [130,50,17,8,1,2], [147,50,8,17,2,1], [163,50,17,8,1,2], [196,50,8,17,1,1],
    [204,50,17,8,1,2], [33,66,8,17,2,2], [82,66,8,17,2,2], [131,66,8,17,2,1],
    [164,66,8,17,2,2], [213,66,8,17,1,2], [0,67,8,17,2,1], [16,67,17,8,1,2],
    [49,67,8,17,2,1], [65,67,17,8,1,2], [98,67,8,17,2,1], [114,67,17,8,1,2],
    [147,67,17,8,1,2], [196,67,17,8,1,2], [17,83,8,17,2,1], [66,83,8,17,2,1],
    [115,83,8,17,2,1], [131,83,17,8,1,2], [148,83,8,17,2,1], [180,83,17,8,1,2],
    [197,83,8,17,2,1], [0,84,17,8,1,2], [49,84,17,8,1,2], [98,84,17,8,1,2],
    [131,99,8,17,2,1], [180,99,8,17,2,1], [0,100,8,17,4,1], [32,100,17,8,1,2],
    [49,100,8,17,4,1], [81,100,17,8,1,2], [98,100,8,17,2,1], [114,100,17,8,1,2],
    [147,100,8,17,2,1], [163,100,17,8,1,2], [196,100,8,17,1,1], [204,100,17,8,1,2],
    [0,117,17,8,13,47]
  ];
  if (stage === 1) grids.push([0,493,17,8,13,17]);
  // A gap consists of consecutive vacant cells x, ..., x+length-1 at y.
  const gaps = stage === 2 ? [
    [132,119,4], [148,136,1], [164,153,1], [180,170,1],
    [196,187,1], [68,238,4], [140,476,1], [124,493,4]
  ] : [
    [32,16,1], [81,16,1], [130,16,1], [179,16,1],
    [204,16,9], [16,33,1], [65,33,1], [114,33,1],
    [163,33,1], [196,49,1], [32,66,1], [81,66,1],
    [130,66,1], [163,66,1], [204,66,9], [16,83,1],
    [65,83,1], [114,83,1], [147,99,1], [196,99,1],
    [32,116,17], [81,116,17], [114,116,33], [163,116,33],
    [204,116,17]
  ];
  return {
    height: stage === 0 ? 493 : 629, grids, gaps,
    count: grids.reduce((n,g) => n + g[4]*g[5], 0),
    free: gaps.reduce((n,g) => n + g[2], 0),
  };
}

if (typeof module !== "undefined") module.exports = {periodLayout};

if (typeof document !== "undefined") {
  const figure = document.getElementById("period-figure");
  const buttons = figure.querySelectorAll("[data-period]");
  const tiles = document.getElementById("period-tiles");
  const marks = document.getElementById("period-gaps");
  const toggle = document.getElementById("period-mark");
  function add(parent, tag, attributes) {
    const node = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
    parent.append(node);
  }

  function draw(stage) {
    const {height,grids,gaps,count,free} = periodLayout(stage);
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.period) === stage));
    }
    tiles.replaceChildren();
    marks.replaceChildren();
    // Draw the height to the right, keeping the unit scale identical at all stages.
    add(tiles, "rect", {width:height, height:221, fill:"#ffc34d"});
    for (const [x,y,w,h,c,r] of grids) {
      const width = r*h, depth = c*w;
      const cuts = [];
      for (let i=h;i<width;i+=h) cuts.push("M"+(y+i)+" "+x+"v"+depth);
      for (let i=w;i<depth;i+=w) cuts.push("M"+y+" "+(x+i)+"h"+width);
      add(tiles, "rect", {x:y, y:x, width, height:depth, fill:h > w ? "#246492" : "#99d2df",
        stroke:"#142b40", "stroke-width":0.64});
      if (cuts.length) add(tiles, "path", {d:cuts.join(" "), fill:"none", stroke:"white", "stroke-width":0.54});
    }
    if (stage === 1) add(tiles, "path", {d:"M493 0v221",stroke:"#142b40","stroke-width":2.3});
    for (const [x,y,length] of gaps) {
      add(marks,"rect",{x:y-2.7,y:x-2.7,width:6.4,height:length+5.4,rx:3.2});
    }
    document.getElementById("period-count").textContent =
      "221 × " + height + "  ·  " + count.toLocaleString("en-US") + " tiles  ·  " +
      free + " square units unused.";
    document.getElementById("period-explain").textContent = [
      "The smaller board leaves 153 squares scattered across seven rows. The space outlined on the right is outside this board.",
      "Thirteen columns of 17 tiles fill the strip beyond the dark line. The old gaps stay in place.",
      "Repacking both regions saves 136 square units, exactly one tile. Each remaining gap is on a row divisible by 17, counting from zero."
    ][stage];
  }
  for (const button of buttons) button.addEventListener("click", () => draw(Number(button.dataset.period)));
  function highlight() {
    marks.setAttribute("visibility",toggle.checked ? "visible" : "hidden");
  }
  toggle.addEventListener("change",highlight);
  draw(2);
  highlight();
  figure.hidden = false;
}
