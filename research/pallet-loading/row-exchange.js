"use strict";
(() => {
  const byId = name => document.getElementById("row-exchange-" + name);
  const controls = byId("controls");
  if (!controls) return;
  const buttons = controls.querySelectorAll("[data-row-exchange]");
  const large = byId("large");
  const ink = "#203d4a", blue = "#92ced2", gold = "#f7dfac", red = "#992f3e";
  let mode = "wide";

  // Coordinates use the lower left as origin. A grid contains a single row.
  function plan(a, choice) {
    const b = a + 2n;
    const H = a + b, W = choice === "wide" ? b * b : 2n * b;
    const cut = b * ((a + 1n) / 2n);
    const end = W - 3n;
    const holes = choice === "free" ? [[2n * a, a, 4n, b]]
      : [[0n, a, 1n, b], [end, 0n, 3n, b]];
    const grids = choice === "wide" ? [
      [0n, 0n, b, a, cut / b],
      [1n, a, a, b, (cut - 1n) / a],
      [cut, 0n, a, b, (end - cut) / a],
      [cut, b, b, a, (W - cut) / b]
    ] : choice === "short" ? [[0n, 0n, b, a, 1n], [1n, a, a, b, 1n]]
      : [[0n, 0n, b, a, 2n], [0n, a, a, b, 2n]];
    return {a,b,W,H,cut,end,holes,grids,capacity: W * H / (a * b)};
  }

  function draw(P, big) {
    const nodes = [];
    function add(tag, attrs, text) {
      const item = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
      if (text) item.textContent = text;
      nodes.push(item);
    }
    const label = (x, y, text, anchor = "middle", fill = "currentColor") =>
      add("text", {x, y, "text-anchor":anchor, "font-size":24, fill}, text);
    const path = (d, stroke, width, extra = {}) =>
      add("path", {d, stroke, "stroke-width":width, fill:"none", ...extra});
    const rect = (x,y,width,height,fill) =>
      add("rect", {x, y, width, height, fill, stroke:ink, "stroke-width":1.25});
    const wide = mode === "wide", free = mode === "free";
    const left = wide ? 6 : free ? 216 : 42;
    const width = wide ? 588 : 168;
    const right = left + width;
    const edge = big ? (wide ? 300 : 387) : left + 12 * Number(P.cut);
    rect(left,12,width,144,"#f6f8fa");

    if (!big) {
      for (const [x,y,w,h,n] of P.grids) {
        for (let j=0n; j<n; j++) {
          rect(left+12*Number(x+j*w),156-12*Number(y+h),12*Number(w),12*Number(h),
               w===P.b ? blue : gold);
        }
      }
      for (const [x,y,w,h] of P.holes)
        rect(left+12*Number(x),156-12*Number(y+h),12*Number(w),12*Number(h),ink);
    } else {
      // At this scale show groups and enlarge the gaps; never expand a grid.
      if (free) {
        rect(left,84,84,72,blue); rect(left+84,84,84,72,blue);
        rect(left,12,78,72,gold); rect(left+78,12,78,72,gold);
        rect(right-12,12,12,72,ink);
      } else {
        const x = wide ? 300 : left+84;
        rect(left,84,x-left,72,blue);
        // The tall tile in the short case ends one unit before the short tile.
        rect(left+6,12,x-left-6-(wide ? 0 : 6),72,gold);
        rect(left,12,6,72,ink);
        rect(right-18,84,18,72,ink);
        if (wide) {
          rect(x,12,right-x,72,blue);
          rect(x,84,right-18-x,72,gold);
          label(152,55,"Tall","middle",ink);
          label(152,127,"Short","middle",ink);
          label(448,55,"Short","middle",ink);
          label(448,127,"Tall","middle",ink);
        }
      }
    }
    if (wide) {
      const x=edge;
      path("M"+x+" 4V169",red,4);
      label(left,196,"0","start");
      label(x,196,big?"x = b(a + 1)/2":"x = "+P.cut);
      label(right,196,big?"b²":String(P.W),"end");
    } else if (free) {
      label(300,196,big?"Width 2b":"Width "+P.W);
    } else {
      const x=edge;
      path("M"+right+" 84H"+x,ink,2,{"stroke-dasharray":"6 5"});
      if (big) path("M280 96l12-24m2 24l12-24",ink,3);
      path("M"+x+" 12V156",red,4);
      label(left,196,"0","start");
      if (!big) {
        const gap=left+12*Number(P.end);
        path("M"+gap+" 156v10",ink,2);
        label(gap,196,String(P.end));
      }
      label(right,196,big?"2b":String(P.W));
      label(x+16,76,big?"First cut":"x = "+P.cut,"start",ink);
      label(x+16,109,big?"Off the board":(P.cut-P.end)+" units past gap start","start",ink);
    }
    byId("drawing").replaceChildren(...nodes);
  }

  function show() {
    const big=large.checked, wide=mode==="wide", free=mode==="free";
    const P=plan(big ? (1n<<4096n)+1n : 5n, mode);
    const digits=n=>n.toString().length.toLocaleString("en-US");
    const descriptions = big ? ["b² · Fixed gaps","2b · Fixed gaps","2b · Free gaps"]
      : ["49 · Fixed gaps","14 · Fixed gaps","14 · Free gaps"];
    buttons.forEach((button,i)=>{
      button.setAttribute("aria-pressed",String(button.dataset.rowExchange===mode));
      button.textContent=descriptions[i];
    });
    let title,why;
    if (wide) {
      title=big ? "The tile count has "+digits(P.capacity)+" digits." :
        P.capacity+" tiles fit. The only switch is at "+P.cut+".";
      why=big ? "All four groups fit. The only possible switch is at a "+digits(P.cut)+"-digit coordinate." :
        "Starting from the left, the short tiles end at 7, 14 and 21. The tall tiles end at 6, 11, 16 and 21. The right gap starts at "+P.end+".";
    } else if (free) {
      title="Four tiles fit when the empty space can move.";
      why=big ? "Two straight rows leave one gap, 4 units wide and b units high." :
        "The short tiles stay below the tall ones. The empty space is now a single 4 × 7 gap at the upper right.";
    } else {
      title="Four tiles cannot fit with these fixed gaps.";
      why=big ? "The right gap starts at 2b − 3. The first common cut is beyond the pallet. Only the first two tiles are shown." :
        "The right gap starts at "+P.end+", but the first common cut is at "+P.cut+". Only the first two tiles are shown.";
    }
    const key=big ? "Schematic with enlarged gaps. Blue tiles are b × a and gold tiles are a × b, with b = a + 2." :
      "Blue tiles are 7 × 5, gold tiles are 5 × 7. "+(free?"The dark area is movable.":"The dark gaps are 1 × 7 and 3 × 7.");
    draw(P,big);
    byId("key").textContent=key;
    byId("map").setAttribute("aria-label",title+" "+why);
    byId("answer").textContent=title;
    byId("why").textContent=why;
    const values=[["Tile side a",P.a],["Tile side b",P.b],["Pallet width",P.W],
                  ["Pallet height",P.H],["Capacity with movable gaps",P.capacity]];
    if (!free) values.push(["First common cut",P.cut],["Start of the right gap",P.end]);
    const exact=[];
    for(const [name,v] of values) {
      const term=document.createElement("dt"), data=document.createElement("dd");
      term.textContent=name;
      data.textContent=String(v);
      if(big && v>10000n)data.setAttribute("tabindex","0");
      exact.push(term,data);
    }
    byId("values").replaceChildren(...exact);
    byId("numbers").hidden=false;
  }
  for(const button of buttons)button.addEventListener("click",()=>{
    mode=button.dataset.rowExchange;
    show();
  });
  large.addEventListener("change",show);
  show();
  controls.hidden=false;
})();
