/* Proposition 5.1, with k = beta = 1, q = h, z = w = 2 and tau = 1.
   Index arithmetic is exact. The final empty slot is omitted. */
"use strict";

function exchangeCase(large) {
  const h = large ? 2n**1200n : 2n;
  const a = large ? 4n*h+1n : 7n;
  const L = (a-1n)/2n;
  const b = large ? a*(h+2n)+L : 17n;
  const D = 2n*L;
  const F = h*(L-1n);
  const W = (large ? 2n*h+1n : 10n)*b-D;
  const H = (3n*h+1n)*b-F;
  const total = (W*H-D*F-2n*h*b)/(a*b);
  return {h,a,b,D,W,H,last:3n*h+3n,total};
}

function exchangeGrid(large, field) {
  if (typeof large!=="boolean" || typeof field!=="string" || !/^[0-9]{1,365}$/.test(field)) return null;
  const {h,a,b,D,W,last} = exchangeCase(large);
  const i = BigInt(field)-1n;
  if (i<0n || i>=last) return null;
  const l = b-D/2n;
  const P = 2n*b-D;
  const base = b+h*l;
  if (i<3n*h) {
    const j = i/3n;
    const stop = 2n*(j+1n)*b;
    if (i%3n===0n) return [0n,b+j*l,b,a,stop/b,l/a];
    if (i%3n===1n) return [stop-D,j*l,b,a,(W-stop+D)/b,l/a];
    return [2n*j*b,j*l,a,b,P/a,1n];
  }
  if (i===3n*h) return [2n*h*b,h*l,a,b,(W-2n*h*b)/a,1n];
  if (i===3n*h+1n) return [0n,base,a,b,P/a,2n*h];
  return [P,base,b,a,(W-P)/b,h*(2n*b+1n)/a];
}

function compactDigits(n) {
  const s = String(n);
  return s.length<=18 ? s : s.slice(0,6)+"…"+s.slice(-5)+" ("+s.length+" digits)";
}

if (typeof module!=="undefined" && module.exports) {
  module.exports = {exchangeCase,exchangeGrid,compactDigits};
}
if (typeof document!=="undefined") {
  const get = id=>document.getElementById(id);
  const field = get("exchange-number");
  const form = get("exchange-form");
  const big = get("exchange-huge");
  const blocks = document.querySelectorAll("#exchange-grids > g");
  const render = ()=>{
    const board=exchangeCase(big.checked);
    const data=exchangeGrid(big.checked,field.value.trim());
    get("exchange-picture").hidden=big.checked;
    get("exchange-scale").textContent=big.checked ?
      "There are 3 × 2¹²⁰⁰ + 3 nonempty grids. Their indices can have 362 digits." :
      "Choose a grid from 1 through 9. The highlighted region contains the selected grid.";
    blocks.forEach((g,i)=>g.classList.toggle("chosen",!!data && !big.checked && Number(field.value)===i+1));
    field.setAttribute("aria-invalid",String(!data));
    get("exchange-values").hidden=!data;
    get("exchange-error").textContent=data ? "" :
      (big.checked ? "Enter a whole number from 1 through 3 × 2¹²⁰⁰ + 3." : "Enter a whole number from 1 through 9.");
    get("exchange-details").hidden=!data || !big.checked;
    if (!data) return;
    const [x,y,w,h,c,r]=data;
    get("exchange-readout").textContent=(w>h ? "Horizontal" : "Vertical")+" tiles. "+
      compactDigits(c)+" columns × "+compactDigits(r)+" rows. Lower left at ("+
      compactDigits(x)+", "+compactDigits(y)+").";
    get("exchange-count").textContent=compactDigits(c*r)+" tiles in grid "+
      compactDigits(BigInt(field.value))+" of "+compactDigits(board.last)+".";
    if (big.checked) {
      get("exchange-exact").textContent=[
        "Board width "+board.W, "Board height "+board.H, "Total tiles "+board.total,
        "Grid number "+BigInt(field.value), "Left edge "+x, "Bottom edge "+y,
        "Tile width "+w, "Tile height "+h, "Columns "+c, "Rows "+r, "Tiles here "+(c*r)
      ].join("\n");
    }
  };
  const go = position=>{
    const {last}=exchangeCase(big.checked);
    const current=exchangeGrid(big.checked,field.value.trim()) ? BigInt(field.value) : 1n;
    const target=position==="first" ? 1n : position==="last" ? last :
      position==="middle" ? (last+1n)/2n : current+(position==="next" ? 1n : -1n);
    field.value=String(target<1n ? 1n : target>last ? last : target);
    render();
  };
  form.addEventListener("submit", e=>{e.preventDefault();render();});
  field.addEventListener("input",render);
  form.querySelectorAll("input[type=radio]").forEach(x=>x.addEventListener("change",()=>go("middle")));
  form.querySelectorAll("[data-step]").forEach(x=>x.addEventListener("click",()=>go(x.dataset.step)));
  blocks.forEach((g,i)=>g.addEventListener("click",()=>{field.value=String(i+1);render();}));
  render();
}
