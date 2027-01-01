/* Exact one-site formula. Graph samples are illustrations. */
"use strict";
(() => {
  const lengths = [1, 3, 5, 7, 9, 11, 15, 21];
  const ceilings = [6, 1, .5, .4, .3, .25, .2, .15];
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

  const x = (i) => 45 + 288*i/240;
  function square(T,M) {
    if (M>=T) return 2/M;
    if (T===1) return 2*Math.exp(1-M);
    if (M<=T-1) return 2*Math.E/T*(1-1/T)**(T-1);
    return 2/T*Math.exp(T-M)*(M/T)**(T-1);
  }
  const frames = new Map();
  function diagram(T, index) {
    const top=ceilings[index];
    const y=v=>207-130*v/top;
    let svg = label(89,16,"Full list peak","ink")
            + label(267,16,"Selected peak","ink")
            + line(178,5,178,40,"guide")
            + line(10,47,346,47,"guide")
            + label(45,67,"Squared score C²","ink","start")
            + line(235,62,259,62,"reference")
            + label(268,67,"2 / T","hot","start");
    svg += `<rect class="band" x="${coord(x(10*(T-1)))}" y="77" width="12" height="130"/>`;
    for(let j=0;j<=5;j++){
      const v=top*j/5;
      svg+=line(45,y(v),333,y(v),j?"guide":"level")
          +label(37,y(v)+4,String(+v.toFixed(3)),"","end");
    }
    for(let j=0;j<=24;j+=4) {
      svg+=line(x(j*10),207,x(j*10),212,"level")
          +label(x(j*10),230,j);
    }
    svg+=label(189,253,"Distance M from zero","ink");
    svg+=line(45,y(2/T),333,y(2/T),"reference");
    svg+=curve(seq(241).map(i=>[x(i),y(square(T,i/10))]),"gain");
    return {svg,y};
  }
  function view(key, tick, index) {
    if (key!=="cutoff"||!Number.isInteger(tick)||tick<0||tick>240||
        !Number.isInteger(index)||index<0||index>=lengths.length) {
      throw new RangeError("Unknown one-site setting");
    }
    const T=lengths[index],M=tick/10,number=M.toFixed(1),m=(T-1)/2;
    const full=Math.max(0,10*T-tick)/10;
    const sub=Math.max(0,10*(T-1)-tick)/10;
    const z=square(T,M), base=2/T;
    let ways=1;
    for(let j=1;j<=m;j++) ways=ways*(T+1-j)/j;
    if(!frames.has(index))frames.set(index,diagram(T,index));
    const {svg:frame,y}=frames.get(index);
    const detail=M>=T
      ? `Both maxima occur at t = 0. The score is exactly 2 / M. Doubling this distance halves C².`
      : M<T-1
        ? `The two peaks stay one unit apart. Moving the root left keeps C² fixed through M = ${T-1}.`
        : `The selected peak is at zero. The full peak has ${full.toFixed(1)} units left to travel before C² reaches 2 / T.`;
    const title=`One site with ${T} ${T===1?"copy":"copies"}`;
    const headline=`C² ≈ ${z.toFixed(6)}`;
    const desc=`At distance ${number} the full and selected peaks occur at ${full.toFixed(1)} and ${sub.toFixed(1)}, giving a squared coefficient of about ${z.toFixed(6)}.`;
    const body=frame+label(89,35,"t = "+full.toFixed(1),"hot")+label(267,35,"t = "+sub.toFixed(1),"hot")
      +line(x(tick),77,x(tick),207,"probe")+dot(x(tick),y(z),4.7,"pin");
    return {svg:graph(key,title,desc,body),title,headline,detail,number,
      table:columns([T,m,ways,number,full.toFixed(1),sub.toFixed(1),
            z.toFixed(6),Math.sqrt(z).toFixed(6),base.toFixed(6)])};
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
  if(typeof document!=="undefined")document.querySelectorAll("[data-cutoff-example]").forEach(mount);
  if(typeof module!=="undefined")module.exports={view,mount};
})();
