"use strict";
(function () {
  const get = (id) => document.getElementById(id);
  const data = JSON.parse(get("trials").textContent);
  const pick = get("first-roots");
  const group = get("settings");
  const plot = get("graph");
  const svg = "http://www.w3.org/2000/svg";
  const position = i => 58 + i * 49;
  const top = Math.ceil(Math.max(...data.map(r => Math.log10(Number(r.high)))) / 3) * 3;
  const ordinate = value => 216 - 192 * (Math.log10(Number(value)) / top);
  const small = () => plot.getBoundingClientRect().width < 430;
  const n = new Intl.NumberFormat("en-US");
  const price = new Intl.NumberFormat("en-US", {maximumSignificantDigits: 5});
  function showNumber(id, str, compact) {
    const elem = get(id);
    elem.replaceChildren();
    if (!compact) {
      elem.textContent = str;
      return;
    }
    const prefix = str[0] + "." + str.slice(1, 4);
    const power = document.createElement("sup");
    power.textContent = String(str.length - 1);
    elem.append(prefix + "… × 10", power);
  }
  function render() {
    const j = Number(pick.value);
    const center = get("shifted").checked ? "shifted" : "original";
    const series = data.filter(r => r.center === center);
    const i = j - 508, row = series[i];
    const size = small() ? 18 : 12;
    const choice = j === 511;
    get("less").disabled = j === 508;
    get("more").disabled = j === 516;
    get("count-a").textContent = String(j);
    get("count-b").textContent = String(1024-j);
    get("background-a").textContent = n.format(1048576-j);
    get("background-b").textContent = n.format(1048576-1-(1024-j));
    get("which-a").textContent = row.a;
    get("which-b").textContent = row.b;
    pick.setAttribute("aria-valuetext", j + " in factor A, " + (1024-j) + " in factor B");
    const cost = Number(row.high);
    const logCost = Math.log10(cost);
    showNumber("cost", logCost < 6 ? price.format(cost) : row.high.split(".")[0],logCost>=6);
    showNumber("budget", row.trials.length<=12 ? n.format(BigInt(row.trials)) : row.trials,row.trials.length>12);
    const title = center === "shifted" ? "Shifted center" : "Original center";
    get("legend").textContent = title + " · normalization cost";
    const selected = choice ? "This split is certified optimal over all allocations." :
      "Moving " + Math.abs(j-511) + (Math.abs(j-511)===1 ? " root" : " roots") +
      (j>511 ? " from A to B" : " from B to A") + " and swapping the same number back from the background gives the optimum.";
    get("outcome").textContent = selected;
    get("range").textContent = row.low + " to " + row.high;
    get("upper").textContent = n.format(BigInt(row.trials));
    plot.replaceChildren();
    const add = (name, attrs, text) => {
      const e = document.createElementNS(svg,name);
      for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,String(v));
      if (text !== undefined) e.textContent = text;
      plot.append(e);
    };
    const text = {"font-size":size,fill:"var(--muted)"};
    plot.setAttribute("aria-label",title + ". The lowest cost occurs at 511 roots in A. At " + j + " the upper bound is " + row.high + ".");
    for (let tick=0; tick<=top; tick+=3) {
      const y = 216 - 192 * tick / top;
      add("line",{x1:50,x2:460,y1:y,y2:y,stroke:"var(--edge)","stroke-opacity":.42});
      if (!tick) {
        add("text",{...text,x:38,y:y+5,"text-anchor":"end"},"1");
      } else {
        add("text",{...text,x:4,y:y+5},"10");
        add("text",{...text,x:small()?26:19,y:y-4,"font-size":size*.77},tick);
      }
    }
    for (let k=0; k<series.length;k++) {
      add("text",{...text,x:position(k),y:243,"text-anchor":"middle",
          fill:i===k?"var(--point)":"var(--muted)","font-weight":i===k?700:400},508+k);
    }
    const line = series.map((r,k)=>position(k)+","+ordinate(r.high)).join(" ");
    add("polyline",{points:line,stroke:"var(--plot)","stroke-width":2.3,fill:"none","stroke-linejoin":"round"});
    const x0=position(i), y0=ordinate(row.high);
    add("line",{x1:x0,x2:x0,y1:y0,y2:225,stroke:"var(--point)","stroke-width":1.5,"stroke-dasharray":"4 4"});
    series.forEach((r,k) => add("circle",{cx:position(k),cy:ordinate(r.high),r:k===i?6.8:3.6,fill:k===i?"var(--point)":"var(--paper)",stroke:k===i?"var(--point)":"var(--plot)","stroke-width":2}));
  }
  group.addEventListener("input",render);
  group.addEventListener("change",render);
  function setCount(next) {
    pick.value = String(next);
    render();
  }
  get("less").addEventListener("click",()=>setCount(Number(pick.value)-1));
  get("more").addEventListener("click",()=>setCount(Number(pick.value)+1));
  get("winner").addEventListener("click",()=>setCount(511));
  get("equal").addEventListener("click",()=>setCount(512));
  window.addEventListener("resize",render);
  get("steps").hidden=false;
  pick.addEventListener("input",render);
  group.hidden=false;
  get("chart").hidden=false;
  render();
}());
