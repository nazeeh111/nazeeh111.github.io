"use strict";

// The first three cross-sections of the change in Section 8.
// Intervals use the original horizontal units. Only the row heights are stretched.
function firstTransfer(a) {
  if (a !== 34 && a !== 39) throw new RangeError("short side");
  const b = 5*a+1, left = 2, right = a === 34 ? 2 : 1;
  const middle = a === 34 ? 23 : 28, tail = a === 34 ? 110 : 185;
  const first = b-tail, early = 5*(left+right);
  const width = (a+left+middle+right)*b, height = (6*a-5)*b;
  const count = Math.floor(width*height/(a*b));
  const old = n => ["upright",n,a], fresh = ["new",early,a];
  const side = n => ["outside",n,b], block = ["middle",middle,b];
  const gap = n => ["gap",1,n];
  const runs = [
    [old(first),side(left),block,side(right),old(tail)],
    [old(first),gap(left),block,fresh,gap(right),old(tail)],
    [old(first-5*left),side(left),block,fresh,side(right),old(tail-5*right)]
  ];
  const rows = runs.map((groups,i) => {
    let x = 0;
    const pieces = [];
    for (const [kind,n,w] of groups) {
      for (let j=0;j<n;j++) {
        pieces.push({x,w,kind});
        x += w;
      }
    }
    const start = pieces.find(p => p.kind === "middle").x;
    return {y:b-2+i,pieces,start};
  });
  const vacancies = rows[1].pieces.filter(p => p.kind === "gap")
    .flatMap(({x,w}) => Array.from({length:w},(_,i) => x+i));
  return {a,b,width,height,count,middle,early,rows,vacancies};
}

if (typeof module !== "undefined") module.exports = {firstTransfer};
if (typeof document !== "undefined") {
  const element = id => document.getElementById("transfer-"+id);
  const buttons = document.querySelectorAll("[data-transfer]");
  const format = n => n.toLocaleString("en-US");
  function draw(tag,attrs,label) {
    const node = document.createElementNS("http://www.w3.org/2000/svg",tag);
    for (const [key,v] of Object.entries(attrs)) node.setAttribute(key,v);
    if (label) node.textContent = label;
    element("drawing").appendChild(node);
  }
  function choose(a) {
    const {width,height,count,middle,early,rows,vacancies} = firstTransfer(a);
    for (const button of buttons) button.setAttribute("aria-pressed",Number(button.dataset.transfer)===a);
    const scale = 640/width;
    const fill = {upright:"#a8d6e1",outside:"#57778e",middle:"#114f7a",new:"#ed903b"};
    element("drawing").replaceChildren();
    for (const [i,{y,pieces}] of rows.entries()) {
      const top = 202-i*86;
      const label = ["Below","First change","Above"][i];
      draw("text",{x:0,y:top-9},label+" · row "+y);
      for (const {x,w,kind} of pieces) {
        const pos = x*scale;
        if (kind==="gap") {
          const point = (x+w/2)*scale;
          draw("path",{d:"M"+point+" "+(top+38)+" l-9 15 h18 Z",class:"pointer"});
        } else {
          draw("rect",{x:pos,y:top,width:w*scale,height:34,fill:fill[kind],
            stroke:"#fff","stroke-width":kind==="middle"||kind==="outside"?0.9:0.32});
        }
      }
    }
    const start = rows[0].start, end = rows[2].start;
    element("result").textContent = format(count)+" tiles on "+format(width)+" × "+format(height)+".";
    element("movement").textContent = "The "+middle+" middle tiles start at column "+format(start)+
      " below and "+format(end)+" above, a shift of "+(start-end)+" units to the left. "+
      "All "+early+" new upright tiles begin on their right.";
    element("gaps").textContent = "The pointers mark vacant columns "+vacancies.slice(0,-1).join(", ")+
      " and "+vacancies.at(-1)+".";
  }
  for (const button of buttons) button.addEventListener("click",() => choose(Number(button.dataset.transfer)));
  choose(34);
  element("figure").hidden = false;
}
