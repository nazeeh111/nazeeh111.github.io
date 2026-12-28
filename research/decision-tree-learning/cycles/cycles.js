"use strict";
// Edge numbers, from bit 0 up, are AB, AC, AD, BC, BD, CD.
// Three consecutive low-to-high sensor bits determine each edge.
const edgeNames = ["AB", "AC", "AD", "BC", "BD", "CD"];
const circuits = [11, 21, 38, 56, 45, 51, 30];
const inputCount = 1 << 18;
function cycle(edges) {
  return Number(circuits.some(mask => (mask & edges) === mask));
}
function selected(word) {
  let edges = 0;
  for (let e = 0; e < 6; e++) {
    const v = (word >> (3*e)) & 7;
    if ((v & (v-1)) !== 0) edges |= 1 << e;
  }
  return edges;
}
function plan(lo, hi) {
  if (cycle(lo) === cycle(hi)) return cycle(lo);
  let y = lo;
  for (let e = 0; e < 6; e++) {
    const bit = 1 << e;
    if ((hi ^ lo) & bit) {
      y |= bit;
      if (cycle(y)) return {e, next: [plan(lo,hi ^ bit), plan(lo | bit,hi)]};
    }
  }
  throw new Error("Expected a pivotal edge");
}
const root = plan(0, 63);
function trace(word, limit) {
  if (!Number.isInteger(word) || word < 0 || word >= inputCount ||
      !Number.isInteger(limit) || limit < 0 || limit > 18) throw new RangeError();
  const path = [];
  let node = root;
  while (typeof node !== "number") {
    const e = node.e;
    let votes = 0;
    for (let k = 0; k < 3; k++) {
      if (path.length === limit) return {label:0, finished:false, path};
      const pos = 3*e + k;
      votes += (word >> pos) & 1;
      path.push(pos);
      if (k >= 1 && (votes >= 2 || votes+2-k < 2)) break;
    }
    node = node.next[Number(votes >= 2)];
  }
  return {label:node, finished:true, path};
}
// Count actual paths. Each edge answer has one length-2 path and
// two length-3 paths. Contributions multiply at each logical step.
function distribution() {
  const at = Array.from({length:19}, () => [0,0]);
  function add(node,d,ways) {
    if (typeof node === "number") at[d][node] += ways;
    else for (const next of node.next) {
      add(next,d+2,ways);
      add(next,d+3,2*ways);
    }
  }
  add(root,0,1);
  let positive = at.reduce((a,row,j) => a+row[1]*2**(18-j),0);
  let done = 0, ongoing = 1;
  return at.map(([no,yes],j) => {
    ongoing -= no+yes;
    positive -= yes*2**(18-j);
    done += no+yes;
    const row = {depth:j, leaves:done+ongoing, wrong:positive, unfinished:ongoing};
    ongoing *= 2;
    return row;
  });
}
const totals = distribution();
const examples = {path:100939, triangle:1581, square:100045};
if (typeof module !== "undefined") {
  module.exports = {cycle, selected, trace, totals, edgeNames, examples};
}

if (typeof document !== "undefined") {
  const get = id => document.getElementById(id);
  const cap = get("limit");
  const format = n => n.toLocaleString("en-US");
  const pct = n => (100*n/inputCount).toFixed(2)+"%";
  const sensors = [];
  let word = examples.square;
  function sensor(e,k) {
    const i = 3*e+k;
    const control = document.createElement("button");
    control.type = "button";
    control.className = "bit";
    control.setAttribute("aria-label",edgeNames[e]+" sensor "+(k+1));
    control.addEventListener("click", () => {
      word ^= 1 << i;
      paint();
    });
    sensors[i] = control;
    return control;
  }
  for (const [e,name] of edgeNames.entries()) {
    const group = document.createElement("div");
    group.className = "lane";
    group.setAttribute("role","group");
    group.setAttribute("aria-label","Edge "+name);
    const label = document.createElement("strong");
    label.textContent = name;
    const status = document.createElement("span");
    status.id = "edge"+e;
    status.className = "answer";
    group.append(label, sensor(e,0), sensor(e,1), sensor(e,2), status);
    get("sensors").append(group);
  }
  const ns = "http://www.w3.org/2000/svg";
  const percentPoints = [];
  for (const [j,row] of totals.entries()) {
    const height = row.leaves*99/11556;
    const mark = document.createElementNS(ns,"rect");
    mark.id = "bar"+j;
    mark.setAttribute("x",43+j*13);
    mark.setAttribute("y",110-height);
    mark.setAttribute("width",9);
    mark.setAttribute("height",height);
    get("bars").append(mark);
    percentPoints.push((47.5+13*j)+","+(110-row.wrong*220/inputCount));
  }
  get("curve").setAttribute("points",percentPoints.join(" "));

  function paint() {
    const d = Number(cap.value);
    const edges = selected(word);
    const target = cycle(edges);
    const ring = circuits.find(m => (edges & m) === m) || 0;
    const out = trace(word,d);
    const exact = trace(word,18);
    const read = new Set(out.path);
    const row = totals[d];
    const present = [];
    for (const [i,control] of sensors.entries()) {
      const value = (word>>i)&1;
      control.textContent = String(value);
      control.setAttribute("aria-pressed",String(Boolean(value)));
      control.classList.toggle("read",read.has(i));
      control.title = edgeNames[Math.floor(i/3)]+" sensor "+(1+i%3)+
                      (read.has(i) ? " was read." : " was not read.");
    }
    for (const [e,name] of edgeNames.entries()) {
      const on = Boolean(edges & (1<<e));
      if (on) present.push(name);
      const style = ring & (1<<e) ? "cycle" : on ? "on" : "absent";
      get("line"+e).setAttribute("class",style);
      get("edge"+e).textContent = on ? "On" : "Off";
      get("edge"+e).classList.toggle("enabled",on);
    }
    get("graphLabel").textContent =
      (present.length ? "Edges present: "+present.join(", ")+". " : "No edges present. ")+
      (target ? "Contains a cycle." : "No cycle.");
    get("truth").textContent = target ? "Cycle present" : "No cycle";
    get("actual").textContent = out.label ? "Cycle present" : "No cycle";
    const error = out.label !== target;
    get("actual").classList.toggle("miss",error);
    const more = exact.path.length-d;
    get("explain").textContent = out.finished
      ? "The tree finishes after "+out.path.length+" tests and answers correctly."
      : "After "+d+" tests the tree stops and returns zero. "+
        (error ? "It misses this cycle." : "That happens to be correct.")+
        " The full rule needs "+more+" more "+(more === 1 ? "test." : "tests.");
    const seq = [];
    for (const pos of out.path) {
      const name = edgeNames[Math.floor(pos/3)];
      if (!seq.length || seq.at(-1).edge !== name) seq.push({edge:name,value:""});
      seq.at(-1).value += String((word>>pos)&1);
    }
    get("order").textContent = seq.map(g => g.edge+" "+g.value).join("  →  ") || "No sensors read";
    get("number").textContent = d;
    get("prev").disabled = d === 0;
    get("next").disabled = d === 18;
    get("leafCount").textContent = format(row.leaves);
    get("errorRate").textContent = row.wrong ? pct(row.wrong) : "0%";
    get("leafDesc").textContent = format(row.leaves-row.unfinished)+" finished and "+
                                    format(row.unfinished)+" stopped early";
    get("errorDesc").textContent = format(row.wrong)+" of 262,144 inputs";
    get("limitNote").textContent = d === 13
       ? "13 is the first limit below the 12.5% error allowance."
       : d < 13 ? "Too early for the 12.5% allowance. The first limit that works is 13."
       : d === 18 ? "All inputs are correct at 18 tests. Every leaf is present."
       : "This meets the 12.5% allowance. A limit of 13 also works with fewer leaves.";
    for (let j=0; j<=18; ++j) get("bar"+j).classList.toggle("now",j===d);
    get("stop").setAttribute("cx",47.5+13*d);
    get("stop").setAttribute("cy",110-row.wrong*220/inputCount);
    for (const b of document.querySelectorAll("[data-input]"))
      b.setAttribute("aria-pressed",String(word === examples[b.dataset.input]));
  }
  for (const b of document.querySelectorAll("[data-input]"))
    b.addEventListener("click",()=> { word = examples[b.dataset.input]; paint(); });
  const set = n => {cap.value = n; paint();};
  get("next").addEventListener("click",()=>set(Number(cap.value)+1));
  get("prev").addEventListener("click",()=>set(Number(cap.value)-1));
  get("reset").addEventListener("click",()=>{word = examples.square; set(13);});
  cap.addEventListener("input",paint);
  paint();
  get("demo").hidden = false;
}
