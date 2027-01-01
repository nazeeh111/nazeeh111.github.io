/* Compare the projected peak of a repeated nonreal root with the continuous
   phase average. The maximum is analytic. A separate integer checker
   verifies every six-place readout and the displayed average. */
"use strict";
(() => {
  const degrees=[2,4,6,8,12,16,32,64];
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

  function average(n) {
    // -log cos(u) is the integral of tan(u). The Taylor coefficients c_j
    // of u^(2j-1) in tan(u) follow from tan' = 1 + tan².
    const a=Math.PI/(2*n);
    const c=[0,1];
    let gap=0;
    for(let j=1;j<=40;j++){
      if(j>1){
        let p=0;
        for(let i=1;i<j;i++) p+=c[i]*c[j-i];
        c[j]=p/(2*j-1);
      }
      gap+=c[j]*a**(2*j)*(2*j*(n-1)+1)/(2*j*(2*j+1));
    }
    return {gap,J:Math.LN2-gap,geometric:2*Math.exp(-gap)};
  }
  const horizontal=x=>182+149*x;
  const vertical=v=>153-113*v;
  const rect=(x,y,w,h,cls)=>
    `<rect x="${coord(x)}" y="${coord(y)}" height="${h}" width="${coord(w)}" class="${cls}"/>`;
  function diagram(theta,n,b,peak,x0,loss,endpoint){
    const top=(1+b*b)**(n/2);
    let svg=line(20,14,43,14,"envelope")+label(49,19,"Original","ink","start")
           +line(174,14,197,14,"gain")+label(204,19,"Projection","ink","start");
    for(const z of [0,.5,1]){
      svg+=line(33,vertical(z),331,vertical(z),z===0?"level":"guide")+
        label(24,vertical(z)+4,z,"","end");
    }
    for(const x of [-1,-.5,0,.5,1]){
      svg+=line(horizontal(x),153,horizontal(x),158,"level")+
        label(horizontal(x),174,String(x).replace("-","−"));
    }
    const values=seq(161).map(i=>{
      const x=(i-80)/80, magnitude=(x*x+b*b)**(n/2)/top;
      const projection=magnitude*Math.abs(Math.cos(n*Math.atan(x/b)-theta));
      return [horizontal(x),vertical(magnitude),vertical(projection)];
    });
    svg+=curve(values.map(([u,v])=>[u,v]),"envelope");
    svg+=curve(values.map(([u,,v])=>[u,v]),"gain");
    svg+=line(horizontal(x0),vertical(peak),horizontal(x0),153,"probe");
    svg+=dot(horizontal(x0),vertical(peak),4.4,"pin");
    if(endpoint){
      svg+=line(horizontal(-1),vertical(peak),horizontal(-1),153,"probe");
      svg+=dot(horizontal(-1),vertical(peak),4.4,"pin");
    }
    svg+=label(33,201,"Mean log increase","ink","start")+
      label(331,201,loss.toFixed(4),"hot","end");
    svg+=rect(33,211,298,10,"backing")+rect(33,211,298*loss/Math.LN2,10,"average");
    svg+=line(331,206,331,226,"limit")+label(33,243,"0","","start")
       +label(331,243,"log 2 ≈ 0.6931","","end");
    return svg;
  }
  function view(key,tick,index){
    if(key!=="transport"||!Number.isInteger(tick)||tick<0||tick>89||
      !Number.isInteger(index)||index<0||index>=degrees.length)
      throw new RangeError("Unknown projection setting");
    const n=degrees[index],theta=Math.PI*tick/180;
    const a=Math.PI/(2*n),b=1/Math.tan(a);
    const endpoint=tick*n>=90*(n-1);
    const t=theta/(n-1);
    const x=endpoint?1:b*Math.tan(t);
    const M=endpoint?Math.sin(theta):Math.cos(a)**n/Math.cos(t)**(n-1);
    const divisor=Math.cos(theta),ratio=M/divisor;
    const {J,gap,geometric}=average(n);
    const number=tick+"°",title="Projection at "+number+" for degree "+n;
    const headline=`This draw · ${ratio.toFixed(4)}×`;
    const detail=`The geometric mean across all angles is ${geometric.toFixed(4)}×. `+
      (endpoint?"For this angle both endpoints attain the projected maximum.":
       `For this angle the projection peaks at x ≈ ${x.toFixed(4)}.`);
    const desc=`At ${number} the peak of the projection is ${M.toFixed(4)} and the rescaled norm is ${ratio.toFixed(4)} times the original.`;
    const body=diagram(theta,n,b,M,x,J,endpoint);
    const digits=values=>values.map(y=>y.toFixed(6));
    return {title,number,headline,detail,svg:graph(key,title,desc,body),
      table:columns([n,number,...digits([b,x,M,divisor,ratio,J,geometric,gap])])};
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
  if(typeof document!=="undefined")document.querySelectorAll("[data-transport-example]").forEach(mount);
  if(typeof module!=="undefined")module.exports={view,mount};
})();
