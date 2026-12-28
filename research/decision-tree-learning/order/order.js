(() => {
"use strict";
"use strict";

// Exact values use a,b,c positions numbered from 0 internally.
// This is the unrolled 300-leaf approximation exported by the learner.
const tests = [
  [1,1,154],
  [2,2,70],
  [0,3,34],
  [4,4,19],
  [11,5,13],
  [8,-1,6],
  [5,7,10],
  [10,-1,8],
  [9,-1,9],
  [3,-1,-1],
  [10,-1,11],
  [9,-1,12],
  [3,-1,-1],
  [8,-1,14],
  [5,15,17],
  [10,-1,16],
  [9,-1,-2],
  [10,-1,18],
  [9,-1,-2],
  [11,20,28],
  [8,-1,21],
  [5,22,25],
  [10,-1,23],
  [9,-1,24],
  [3,-1,-1],
  [10,-1,26],
  [9,-1,27],
  [3,-1,-1],
  [8,-1,29],
  [5,30,32],
  [10,-1,31],
  [9,-1,-2],
  [10,-1,33],
  [9,-1,-2],
  [4,35,50],
  [11,36,44],
  [8,-1,37],
  [5,38,41],
  [10,-1,39],
  [9,-1,40],
  [3,-1,-1],
  [10,-1,42],
  [9,-1,43],
  [3,-1,-1],
  [8,-1,45],
  [5,46,48],
  [10,-1,47],
  [9,-1,-2],
  [10,-1,49],
  [9,-1,-2],
  [11,51,59],
  [8,-1,52],
  [5,53,56],
  [10,-1,54],
  [9,-1,55],
  [3,-1,-1],
  [10,-1,57],
  [9,-1,58],
  [3,-1,-1],
  [8,60,65],
  [5,61,63],
  [10,-1,62],
  [9,-1,-2],
  [10,-1,64],
  [9,-1,-2],
  [5,66,68],
  [10,-1,67],
  [9,-1,-2],
  [10,-1,69],
  [9,-1,-2],
  [0,71,110],
  [4,72,91],
  [11,73,81],
  [8,-1,74],
  [5,75,78],
  [10,-1,76],
  [9,-1,77],
  [3,-1,-1],
  [10,-1,79],
  [9,-1,80],
  [3,-1,-1],
  [8,-1,82],
  [5,83,87],
  [10,84,86],
  [9,-1,85],
  [3,-1,-1],
  [9,-1,-2],
  [10,88,90],
  [9,-1,89],
  [3,-1,-1],
  [9,-1,-2],
  [11,92,100],
  [8,-1,93],
  [5,94,97],
  [10,-1,95],
  [9,-1,96],
  [3,-1,-1],
  [10,-1,98],
  [9,-1,99],
  [3,-1,-1],
  [8,-1,101],
  [5,102,106],
  [10,103,105],
  [9,-1,104],
  [3,-1,-1],
  [9,-1,-2],
  [10,107,109],
  [9,-1,108],
  [3,-1,-1],
  [9,-1,-2],
  [4,111,130],
  [11,112,120],
  [8,-1,113],
  [5,114,117],
  [10,-1,115],
  [9,-1,116],
  [3,-1,-1],
  [10,-1,118],
  [9,-1,119],
  [3,-1,-1],
  [8,-1,121],
  [5,122,126],
  [10,123,125],
  [9,-1,124],
  [3,-1,-1],
  [9,-1,-2],
  [10,127,129],
  [9,-1,128],
  [3,-1,-1],
  [9,-1,-2],
  [11,131,139],
  [8,-1,132],
  [5,133,136],
  [10,-1,134],
  [9,-1,135],
  [3,-1,-1],
  [10,-1,137],
  [9,-1,138],
  [3,-1,-1],
  [8,140,145],
  [5,141,143],
  [10,-1,142],
  [9,-1,-2],
  [10,-1,144],
  [9,-1,-2],
  [5,146,150],
  [10,147,149],
  [9,-1,148],
  [3,-1,-1],
  [9,-1,-2],
  [10,151,153],
  [9,-1,152],
  [3,-1,-1],
  [9,-1,-2],
  [2,155,219],
  [0,156,185],
  [4,157,171],
  [11,158,166],
  [8,-1,159],
  [5,160,163],
  [10,-1,161],
  [9,-1,162],
  [3,-1,-1],
  [10,-1,164],
  [9,-1,165],
  [3,-1,-1],
  [8,-1,167],
  [5,168,170],
  [10,-1,169],
  [9,-1,-2],
  [10,-1,-2],
  [11,172,180],
  [8,-1,173],
  [5,174,177],
  [10,-1,175],
  [9,-1,176],
  [3,-1,-1],
  [10,-1,178],
  [9,-1,179],
  [3,-1,-1],
  [8,-1,181],
  [5,182,184],
  [10,-1,183],
  [9,-1,-2],
  [10,-1,-2],
  [4,186,200],
  [11,187,195],
  [8,-1,188],
  [5,189,192],
  [10,-1,190],
  [9,-1,191],
  [3,-1,-1],
  [10,-1,193],
  [9,-1,194],
  [3,-1,-1],
  [8,-1,196],
  [5,197,199],
  [10,-1,198],
  [9,-1,-2],
  [10,-1,-2],
  [11,201,209],
  [8,-1,202],
  [5,203,206],
  [10,-1,204],
  [9,-1,205],
  [3,-1,-1],
  [10,-1,207],
  [9,-1,208],
  [3,-1,-1],
  [8,210,215],
  [5,211,213],
  [10,-1,212],
  [9,-1,-2],
  [10,-1,214],
  [9,-1,-2],
  [5,216,218],
  [10,-1,217],
  [9,-1,-2],
  [10,-1,-2],
  [0,220,257],
  [4,221,239],
  [11,222,230],
  [8,-1,223],
  [5,224,227],
  [10,-1,225],
  [9,-1,226],
  [3,-1,-1],
  [10,-1,228],
  [9,-1,229],
  [3,-1,-1],
  [8,-1,231],
  [5,232,236],
  [10,233,235],
  [9,-1,234],
  [3,-1,-1],
  [9,-1,-2],
  [10,237,-2],
  [9,-1,238],
  [3,-1,-1],
  [11,240,248],
  [8,-1,241],
  [5,242,245],
  [10,-1,243],
  [9,-1,244],
  [3,-1,-1],
  [10,-1,246],
  [9,-1,247],
  [3,-1,-1],
  [8,-1,249],
  [5,250,254],
  [10,251,253],
  [9,-1,252],
  [3,-1,-1],
  [9,-1,-2],
  [10,255,-2],
  [9,-1,256],
  [3,-1,-1],
  [4,258,276],
  [11,259,267],
  [8,-1,260],
  [5,261,264],
  [10,-1,262],
  [9,-1,263],
  [3,-1,-1],
  [10,-1,265],
  [9,-1,266],
  [3,-1,-1],
  [8,-1,268],
  [5,269,273],
  [10,270,272],
  [9,-1,271],
  [3,-1,-1],
  [9,-1,-2],
  [10,274,-2],
  [9,-1,275],
  [3,-1,-1],
  [11,277,285],
  [8,-1,278],
  [5,279,282],
  [10,-1,280],
  [9,-1,281],
  [3,-1,-1],
  [10,-1,283],
  [9,-1,284],
  [3,-1,-1],
  [8,286,291],
  [5,287,289],
  [10,-1,288],
  [9,-1,-2],
  [10,-1,290],
  [9,-1,-2],
  [5,292,296],
  [10,293,295],
  [9,-1,294],
  [3,-1,-1],
  [9,-1,-2],
  [10,297,-2],
  [9,-1,298],
  [3,-1,-1]
];

const switches=[8,9,10,11];
const inputOrder=[0,1,2,3,4,5,6,7,8,9,10,11];
const learnedOrder=[0,1,2,4,5,6,11,8,3,7,9,10];
const groupedOrder=[8,0,4,9,1,5,10,2,6,11,3,7];
const orders=[inputOrder,learnedOrder,groupedOrder];

function rule(word) {
  const off = switches.filter(i => !word[i]);
  return off.length===0 || (off.length===1 && !!word[off[0]-8] && !!word[off[0]-4]);
}

// On a given prefix two states coincide exactly when they give the
// same answer on every common continuation. Combine pairs from the end.
function stateCounts(order) {
  if (order.length!==12 || [...order].sort((a,b)=>a-b).some((x,i)=>x!==i))
    throw new RangeError("Specify all twelve bits once");
  let table = Array.from({length:4096}, (_,x) => {
    const assigned = [];
    order.forEach((pos,j)=>{assigned[pos]=(x>>(11-j))&1;});
    return Number(rule(assigned));
  });
  const result=[new Set(table).size];
  for (let d=11;d>=0;d--) {
    const states=new Map();
    const next=[];
    for(let i=0;i<table.length;i+=2) {
      const key=table[i]+","+table[i+1];
      if(!states.has(key)) states.set(key,states.size);
      next.push(states.get(key));
    }
    result.unshift(states.size);
    table=next;
  }
  return result;
}


function examine(word) {
  if (word.length!==12 || !word.every(x=>x===0 || x===1)) throw new RangeError("Twelve binary inputs required");
  let k=0;
  const path=[];
  while (k>=0) {
    const [i,no,yes]=tests[k];
    path.push(i);
    k=word[i] ? yes : no;
  }
  const answer=rule(word);
  const prediction=k===-2;
  return { answer, prediction, path };
}

const swName=i=>"abc"[Math.floor(i/4)] + (i%4+1);
const samples = {
  working: [1,1,1,1,1,1,1,1,1,1,1,1],
  miss: [0,0,0,1,0,0,0,1,1,1,1,0],
  double: [1,0,0,0,1,0,0,0,0,1,0,1],
  single: [1,0,0,0,1,0,0,0,0,1,1,1]
};

if (typeof module !== "undefined") module.exports={rule, examine, samples, orders, tests, stateCounts, swName};
if (typeof document === "undefined") return;

const el=key=>document.getElementById(key);
const widths=orders.map(stateCounts);
const step=el('after');
const bars=Array.from(document.querySelectorAll('[data-depth]'));
const rows=Array.from(document.querySelectorAll('.sequence'));
function showWidths() {
  const k=Number(step.value);
  el("cut-number").textContent=k;
  step.setAttribute("aria-valuetext",k+" of 12 bits read");
  const costs=widths.map(v=>v[k]);
  rows.forEach((r,i)=>{
    r.querySelectorAll('[data-letter]').forEach((x,j)=>x.classList.toggle('seen',j<k));
    r.querySelector('strong').textContent=costs[i]+(costs[i]===1?" state":" states");
  });
  bars.forEach(b=>b.classList.toggle('chosen',Number(b.dataset.depth)===k));
  const intro=k===0?"Before any answers":k===12?"After all twelve answers":"After "+k+(k===1?" answer":" answers");
  el("comparison").textContent=intro+", the three readers need "+costs[0]+", "+costs[1]+" and "+costs[2]
      +(k===0?" state each.":" states, in the order shown.");
}
step.addEventListener("input",showWidths);
el("go-cut").addEventListener("click",()=>{step.value=4;showWidths();});
showWidths();

const toggles=Array.from(document.querySelectorAll("button[data-pin]"));
let word=[...samples.miss];
function draw() {
  const data=examine(word);
  const failed=switches.filter(i=>!word[i]);
  const read=new Map(data.path.map((x,i)=>[x, i+1]));
  toggles.forEach(b=>{
    const i=Number(b.dataset.pin);
    b.textContent=word[i] ? "On" : "Off";
    b.setAttribute("aria-pressed", String(!!word[i]));
    b.classList.toggle("unused",!read.has(i));
  });
  el("rule-outcome").textContent=data.answer ? "Yes" : "No";
  el("tree-outcome").textContent=data.prediction ? "Yes" : "No";
  let why="All four switches work.";
  if(failed.length===1) {
    const i=failed[0]-7;
    why="Switch "+i+" is off. "+(data.answer?"Both its backups work.":"It needs both backups on.");
  } else if(failed.length>1) why="More than one switch is off. Backups can cover only one.";
  el("explain").textContent=why;
  const ok=data.prediction===data.answer;
  el("match").classList.toggle("gap",!ok);
  el("match").textContent=ok?"The tree agrees.":"This is one of the 128 misses.";
  el("questions").textContent=data.path.length;
  const line=el("trace");
  line.replaceChildren(...data.path.map(i=>{
    const entry=document.createElement('li');
    entry.textContent=swName(i)+"="+word[i];
    return entry;
  }));
  const unknown=inputOrder.filter(i=>!read.has(i));
  el("unread").textContent=unknown.length ? "Unread bits include "+unknown.map(swName).join(", ")+"."
    : "The tree has checked every bit.";
  let total=0, yes=0;
  for(let mask=0;mask<4096;mask++) {
    const candidate=inputOrder.map(i=>(mask>>i)&1);
    if(!data.path.every(i=>candidate[i]===word[i])) continue;
    ++total;
    if(rule(candidate)) ++yes;
  }
  el("leaf-mass").textContent="The "+total+" inputs reaching this leaf include "+yes+" with answer yes and "+(total-yes)+" with answer no.";
}
toggles.forEach(b=>b.addEventListener('click',()=>{word[Number(b.dataset.pin)]^=1; draw();}));
document.querySelectorAll('[data-sample]').forEach(b=>b.addEventListener('click',()=>{word=[...samples[b.dataset.sample]];draw();}));
draw();
document.querySelectorAll('[data-interactive]').forEach(s=>{s.hidden=false;});
})();
