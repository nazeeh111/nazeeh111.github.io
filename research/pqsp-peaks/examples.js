/* The angular coordinate u spaces the seven maxima evenly.
   Only the SVG uses samples. The value at each control is evaluated directly. */
"use strict";
(() => {
  const powers = [1,2,3,4,6,12];
  const seq = (n) => Array.from({length:n}, (_,i) => i);
  const coord = (x) => String(+x.toFixed(3));
  const label = (x, y, text, cls = "", align = "middle") =>
    `<text x="${coord(x)}" y="${coord(y)}" class="${cls}" text-anchor="${align}">${text}</text>`;
  const line = (x, y, u, v, cls = "guide") =>
    `<line x1="${coord(x)}" y1="${coord(y)}" x2="${coord(u)}" y2="${coord(v)}" class="${cls}"/>`;
  const dot = (x, y, r, cls) =>
    `<circle cx="${coord(x)}" cy="${coord(y)}" r="${r}" class="${cls}"/>`;
  const curve = (points, cls) =>
    `<polyline class="${cls}" points="${points.map((p) => p.map(coord).join(",")).join(" ")}"/>`;
  const columns = (xs) => xs.map(x=>[String(x)]);
  const graph = (key, title, desc, body) =>
    `<title id="${key}-title">${title}</title><desc id="${key}-desc">${desc}</desc>${body}`;

  const x = j => 31+51*j;
  const y = (v,row) => (row?208:92)-65*v;
  function magnitudes(j,N){
    const phase=j%60;
    const a=phase===0 ? 1 : phase===30 ? 0 :
      phase===20||phase===40 ? .5 : Math.abs(Math.cos(Math.PI*phase/60));
    const s=a*a;
    const b=(4*s-1)**4*Math.abs(20*s-19)/81;
    return [a**N,b**N];
  }
  const cache=new Map();
  function diagram(N){
    const marker=Math.acos(Math.sqrt(19/20))/Math.PI;
    let chart="";
    for(let row=0;row<=1;row++) {
      const base=y(0,row),top=y(1,row);
      const heading=row?"24 root locations":"6 root locations";
      chart+=label(31,top-11,heading,"ink","start");
      chart+=label(337,top-11,"Degree "+(row?60:6)*N,"ink","end");
      chart+=line(31,top,337,top)+line(31,base,337,base,"level");
      chart+=label(19,top+4,"1","","end")+label(19,base+4,"0","","end");
      for(let i=0;i<7;i++) chart+=line(x(i),top,x(i),base,"guide");
      const samples=seq(721).map(i=>[x(i/120),y(magnitudes(i/2,N)[row],row)]);
      chart+=curve(samples,"gain");
      const offsets=row?[marker,1/3,2/3,1-marker]:[.5];
      for(let j=0;j<6;j++) {
        for(const u of offsets) chart+=dot(x(j+u),base,2.1,"zero");
      }
    }
    for(let i=0;i<7;i++)chart+=label(x(i),230,i);
    return chart+label(184,253,"Position u","ink");
  }
  function fraction(v) {
    function gcd(a,b) {return b?gcd(b,a%b):a;}
    const d=gcd(v,60);
    return d===60?String(v/60):String(v/d)+"/"+(60/d);
  }
  function view(key,tick,index){
    if(key!=="peaks"||!Number.isInteger(tick)||tick<0||tick>360||
       !Number.isInteger(index)||index<0||index>=powers.length)
      throw new RangeError("Unknown figure setting");
    const N=powers[index],number=fraction(tick),d=6*N;
    const t=tick===180?0:-Math.cos(Math.PI*tick/360);
    const coordinate=t.toFixed(6).replace("-","−");
    const [a,b]=magnitudes(tick,N);
    const fmt=v=>v===0?"0":v===1?"1":v<.00005?"below 0.0001":v.toFixed(4);
    const headline=`Top ${fmt(a)} · bottom ${fmt(b)}`;
    const intro=`At u = ${number} and power ${N}, `;
    const detail = intro + (a===1?"both curves reach their maximum.":a===0?
      "the top curve vanishes. The lower one is at a smaller local peak.":b===0?
      "the bottom curve vanishes. The top one is a power of one half.":
      "both magnitudes lie strictly between zero and one.");
    if(!cache.has(N))cache.set(N,diagram(N));
    let chart=cache.get(N);
    const at=x(tick/60);
    for(let row=0;row<2;row++){
      chart+=line(at,y(1,row),at,y(0,row),"probe");
      chart+=dot(at,y(row?b:a,row),4.4,"pin");
    }
    const title="Seven shared peaks at power "+N;
    const desc=`At position ${number}, the normalized magnitude is ${fmt(a)} above and ${fmt(b)} below.`;
    return {title,number,headline,detail,svg:graph(key,title,desc,chart),
      table:columns([N,number,coordinate,d,10*d,a.toFixed(6),b.toFixed(6),7])};
  }
  function mount(panel) {
    const form=panel.querySelector("form");
    const svg=panel.querySelector("svg");
    const headline=panel.querySelector("[data-readout]");
    const detail=panel.querySelector("[data-note]");
    const number=panel.querySelector("[data-number]");
    const cells=panel.querySelectorAll("[data-cell]");
    const first=form.elements.namedItem("first");
    const second=form.elements.namedItem("second");
    function refresh() {
      const state=view(panel.dataset.experiment,Number(first.value),Number(second.value));
      svg.innerHTML=state.svg;
      svg.setAttribute("aria-label",state.title);
      number.textContent=state.number;
      first.setAttribute("aria-valuetext",state.number);
      for(const cell of cells) {
        const [i,j]=cell.dataset.cell.split("-");
        cell.textContent=state.table[i][j];
      }
      if(headline.textContent!==state.headline)headline.textContent=state.headline;
      if(detail.textContent!==state.detail)detail.textContent=state.detail;
    }
    form.addEventListener("submit",event=>event.preventDefault());
    form.addEventListener("input",refresh);
    form.addEventListener("change",refresh);
    refresh();
    form.hidden=false;
  }
  if(typeof document!=="undefined")document.querySelectorAll("[data-contacts-example]").forEach(mount);
  if(typeof module!=="undefined")module.exports={view,mount};
})();
