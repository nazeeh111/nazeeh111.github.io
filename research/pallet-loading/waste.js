// The fixed word is waste_kernel.encode(*family(5)) with the grids
// unpacked as in tools/check-waste.cjs. Coordinates start at bottom left.
(() => {
  "use strict";
  const word = "bbbbbbaaaabbbbbbaaaabbbbbbaaaabbbbbbaaaabbbbbbaaaaaaaabaaa.aaaaaaaabaaa.aaaaaaaabbbbbbbaaaabbbbbbaaaabbbbbbaaaabbbbbbaaaabbbbbb";

  function read(text) {
    if (typeof text !== "string" || text.length !== 127) return null;
    const used = new Uint8Array(56 * 67);
    const pieces = [];
    let cell = 0, count = 0;
    for (const symbol of text) {
      while (cell < used.length && used[cell]) ++cell;
      if (cell === used.length || !"ab.".includes(symbol)) return null;
      const x = cell % 56, y = Math.floor(cell / 56);
      const w = symbol === "." ? 1 : symbol === "a" ? 5 : 6;
      const h = symbol === "." ? 1 : symbol === "a" ? 6 : 5;
      if (x + w > 56 || y + h > 67) return null;
      for (let row = y; row < y + h; row++) {
        for (let col = x; col < x + w; col++) {
          const i = row * 56 + col;
          if (used[i]) return null;
          used[i] = 1;
        }
      }
      if (symbol !== ".") count++;
      pieces.push({x, y, w, h, symbol, count});
    }
    return count === 125 && used.every(x => x === 1) ? pieces : null;
  }

  function layout(t) {
    if (typeof t !== "bigint" || t < 5n) throw new RangeError("Side too small");
    const b = t + 1n, s = t*t, q = s-t;
    const W = 2n*s + t + 1n, H = 2n*s + 3n*t + 2n;
    const n = 4n*s + 4n*t + 5n;
    const grids = [];
    const pair = (x,y,w,h,c,r) => {
      grids.push([x, y, w, h, c, r], [W-x-w*c, H-y-h*r, w, h, c, r]);
    };
    pair(0n, 0n, b, t, b, t);
    pair(0n, s, t, b, t-1n, t+2n);
    pair(q, s+t, t, b, 1n, 2n);
    pair(q+t, s+t+b, t, b, 1n, 1n);
    for (let j=0n; j<3n; j++) grids.push([q+j*t, s+j*b, b, t, 1n, 1n]);
    const boxes = [];
    let total = 0n;
    for (const [x,y,w,h,c,r] of grids) {
      const right = x+w*c, top = y+h*r;
      if (x<0n || y<0n || c<1n || r<1n || w*h!==t*b || w+h!==t+b ||
          right>W || top>H ||
          boxes.some(([u,v,e,f]) => x<e && u<right && y<f && v<top)) {
        throw new Error("Bad grid");
      }
      boxes.push([x,y,right,top]);
      total += c*r;
    }
    if (total!==n || W*H-t*b*n!==2n) throw new Error("Bad total");
    return {W,H,t,b,n,grids};
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {read, word, layout};
    return;
  }
  const by = id => document.getElementById("waste-" + id);
  const pieces = read(word);
  if (!pieces || !by("viewer")) return;
  const rail = by("step");
  const plot = by("map");
  const ns = "http://www.w3.org/2000/svg";
  const cells = pieces.map(({x,y,w,h,symbol}) => {
    const tile = document.createElementNS(ns, "rect");
    for (const [name,value] of Object.entries({x,y:67-y-h,width:w,height:h}))
      tile.setAttribute(name, value);
    tile.setAttribute("class", symbol === "." ? "hole" : symbol);
    plot.appendChild(tile);
    return tile;
  });
  function jump(value) {
    rail.value = value;
    const i = Number(rail.value)-1;
    const {x,y,w,h,symbol,count} = pieces[i];
    const gaps = i+1-count;
    const what = symbol === "." ? "Unit gap" : w+" × "+h+" tile";
    by("index").textContent = (i+1)+" of 127";
    by("step").setAttribute("aria-valuetext",(i+1)+" of 127. "+what);
    by("current").textContent = what + " at (" + x + ", " + y + ")";
    by("progress").textContent = count + (count===1?" tile":" tiles") +
      " and " + gaps + (gaps===1?" gap":" gaps") + " placed";
    cells.forEach((cell,j) => {
      cell.setAttribute("visibility", j>i ? "hidden" : "visible");
      cell.classList.toggle("selected", j===i && symbol!==".");
    });
    const mark = by("ring");
    mark.setAttribute("visibility",symbol==="." ? "visible" : "hidden");
    mark.setAttribute("cx",x+w/2);
    mark.setAttribute("cy",67-y-h/2);
    by("prefix").textContent = word.slice(0,i);
    by("letter").textContent = symbol;
    by("suffix").textContent = word.slice(i+1);
    for (const btn of by("jumps").querySelectorAll("button"))
      btn.setAttribute("aria-pressed",String(Number(btn.value)===i+1));
  }
  function resize() {
    const value = by("size").value;
    const size = value==="power" ? 2n**300n : BigInt(value);
    const {W,H,t,b,n} = layout(size);
    const show = x=>x.toLocaleString("en-US");
    by("big").textContent = show(n) + " tiles";
    by("bounds").textContent = "Each " + show(t) + " × " + show(b) +
      " on " + show(W) + " × " + show(H) + ".";
    by("proof").textContent = "Checked 11 disjoint grids. Exactly two unit squares remain.";
  }
  rail.addEventListener("input", () => jump(rail.value));
  for (const button of by("jumps").querySelectorAll("button"))
    button.addEventListener("click",() => jump(button.value));
  by("size").addEventListener("change",resize);
  jump(127);
  resize();
  by("viewer").hidden = false;
  by("fallback").hidden = true;
})();
