"use strict";

// Four instances of Theorem 1.1. Keep all lengths and counts exact.
function heightDecision(example, delta) {
  if (!Number.isInteger(example) || example < 0 || example > 3) throw new RangeError("example");
  if (![-1,0,1].includes(delta)) throw new RangeError("height");
  const [u,g] = [[5n,8n],[6n,8n],[9n,4n],[2n**80n+1n,10n*2n**79n]][example];
  const d = 2n*u - (u%2n === 0n ? 1n : 0n);
  const a = (g+1n)*u-1n, b = d*a+1n;
  const s = a-g-1n, t = a-u, m = (s*t-1n)/a;
  const first = m < u ? m : u, ell = first+BigInt(delta);
  const W = (a+s)*b, H = (ell*a+t)*b;
  const area = W*H/(a*b), count = area - (ell < first ? 1n : 0n);
  return {u,g,d,a,b,s,t,m,first,ell,W,H,area,count};
}

function pairedRows() {
  const starts = [[1233,21011],[10077,26291],[441,19955],
    [10253,29327],[1365,23519],[10209,28403]];
  return starts.map(([a,b],i)=>({a,b,row:i===0 ? 0 : (43*i+1)*441}));
}

if (typeof module !== "undefined") module.exports = {heightDecision,pairedRows};
if (typeof document !== "undefined") {
  const part = name => document.getElementById("pair-"+name);
  const buttons = document.querySelectorAll("[data-pair-offset]");
  const board = part("example");
  const show = n => n.toLocaleString("en-US");
  let delta = 0;
  function update(offset) {
    delta = offset;
    for (const btn of buttons) btn.setAttribute("aria-pressed", Number(btn.dataset.pairOffset) === delta);
    const {a,b,W,H,ell,first,area,count} = heightDecision(Number(board.value), delta);
    part("lengths").textContent = show(W)+" × "+show(H);
    part("tile").textContent = show(a)+" × "+show(b);
    part("periods").textContent = show(ell);
    part("area").textContent = show(area);
    part("count").textContent = show(count);
    part("verdict").textContent = count===area ? "The last tile fits." : "One tile short of the area bound.";
    part("explain").textContent = "The first successful height parameter is "+show(first)+
      ". One step changes the height by "+show(a*b)+".";
  }
  board.addEventListener("change",()=>update(delta));
  for (const btn of buttons) btn.addEventListener("click",()=>update(Number(btn.dataset.pairOffset)));
  update(0);
  part("controls").hidden = false;

  const group = part("drawing"), scale = 548/34839;
  function mark(name,attrs,txt) {
    const node = document.createElementNS("http://www.w3.org/2000/svg",name);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    if (txt) node.textContent = txt;
    group.appendChild(node);
  }
  const rows = pairedRows();
  for (const [i,row] of rows.entries()) {
    const y = 280-54*i;
    mark("text",{x:0,y:y+19},i===0?"Start":"Move "+i);
    mark("rect",{x:96,y,width:548,height:28,class:"bed"});
    for (const [tag,units,fill] of [["a",20,"#164f79"],["b",11,"#9f411a"]]) {
      const x = 96+row[tag]*scale, width = units*441*scale;
      mark("rect",{x,y,width,height:28,fill});
      mark("text",{x:x+width/2,y:y+21,class:"tag","text-anchor":"middle"},tag.toUpperCase());
      if (i) mark("line",{x1:x+width/2,y1:y+28,
        x2:96+rows[i-1][tag]*scale+width/2,y2:y+54,class:"join"});
    }
  }
  part("trace").hidden = false;
}
