/* Five bits, all 120 global orders. Each returned tree is ordinary.
   Trees are chosen without seeing the input used to trace the path. */
"use strict";

(function () {
  const names = "ABCDE";
  const order = Array.from(names);
  const bit = Object.fromEntries(order.map((c,i)=>[c,1<<i]));
  const words = Array.from({length:32},(_,x)=>x);
  function permutations(s) {
    return !s ? [""] : [...s].flatMap(c=>permutations(s.replace(c,"")).map(t=>c+t));
  }
  const orders = permutations(names);
  const pairs = ["BE","CD","BD","CE"];
  const value = (x,c)=>Number(Boolean(x & bit[c]));
  const digits = x=>order.map(c=>value(x,c)).join("");
  function requireWord(x) {
    if (!Number.isInteger(x) || x<0 || x>=32) throw new RangeError("word");
  }
  function winners(x) {
    requireWord(x);
    return pairs.filter(([l,r],i)=>(i<2 || value(x,"A")) && value(x,l) && value(x,r));
  }
  const rule = x=>Number(winners(x).length>0);

  function chain(lower,free) {
    let virtual=lower;
    const steps=[{word:virtual,changed:null,answer:rule(virtual)}];
    for (const c of free) {
      virtual |= bit[c];
      steps.push({word:virtual,changed:c,answer:rule(virtual)});
    }
    return steps;
  }

  // All nondominated pairs (number of wrong words, number of leaves).
  // A tied optimum keeps the first split and first pair of child budgets.
  // Only an early stop uses the majority label. A tie predicts zero.
  function choices(free,inputs,restricted) {
    const ones=inputs.reduce((s,x)=>s+rule(x),0);
    const stop=Math.min(ones,inputs.length-ones);
    const leaf={wrong:stop,size:1,label:Number(2*ones>inputs.length)};
    if (!stop) return [leaf];
    const best=new Map([[stop,leaf]]);
    const changes=chain(inputs[0],free);
    const pivot=changes.find(r=>r.answer===1).changed;
    for (const c of restricted ? [pivot] : free) {
      if (!inputs.some(x=>!value(x,c) && rule(x)!==rule(x|bit[c]))) continue;
      const rest=free.replace(c,"");
      const [low,high]=[0,1].map(b=>choices(rest,inputs.filter(x=>value(x,c)===b),restricted));
      for (const a of low) for (const b of high) {
        const wrong=a.wrong+b.wrong;
        const size=a.size+b.size;
        if (wrong>=stop || (best.has(wrong) && best.get(wrong).size<=size)) continue;
        best.set(wrong,{wrong,size,test:c,low:a,high:b});
      }
    }
    let cost=Infinity;
    return [...best.values()].sort((a,b)=>a.wrong-b.wrong).filter(row=>{
      if (row.size>=cost) return false;
      cost=row.size;
      return true;
    });
  }
  // This tiny example needs just one unrestricted search and 120 restricted ones.
  const cache=new Map();
  function tree(permutation,allowed) {
    if (!Number.isInteger(allowed) || allowed<0 || allowed>16) throw new RangeError("errors");
    if (permutation!==null && !orders.includes(permutation)) throw new RangeError("order");
    if (!cache.has(permutation)) cache.set(permutation,choices(permutation || names,words,permutation!==null));
    let result;
    for (const row of cache.get(permutation)) if (row.wrong<=allowed) result=row;
    return result;
  }
  function preorder(t) {
    return t.size===1 ? String(t.label) : t.test+preorder(t.low)+preorder(t.high);
  }
  function trace(permutation,allowed,word) {
    requireWord(word);
    let t=tree(permutation,allowed);
    const steps=[];
    let lower=0, free=permutation || names;
    while (t.size>1) {
      const c=t.test, answer=value(word,c);
      const virtual=chain(lower,free);
      steps.push({virtual,test:c,answer});
      if (answer) lower |= bit[c];
      free=free.replace(c,"");
      t=answer ? t.high : t.low;
    }
    return {steps,label:t.label,wrong:t.wrong,volume:2**free.length};
  }
  function profile(allowed) {
    const rows=orders.map(p=>({p,size:tree(p,allowed).size}));
    const counts={};
    rows.forEach(r=>{counts[r.size]=(counts[r.size] || 0)+1;});
    const extreme=op=>{
      const n=op(...rows.map(r=>r.size));
      return rows.find(r=>r.size===n);
    };
    return {counts,best:extreme(Math.min),worst:extreme(Math.max),ordinary:tree(null,allowed).size};
  }
  if (typeof module!=="undefined" && module.exports) {
    module.exports={names,orders,words,rule,tree,trace,preorder,profile,digits};
  }
  if (typeof document==="undefined") return;

  const $=id=>document.getElementById(id);
  const element=(tag,content,css)=>{
    const el=document.createElement(tag);
    if (content!==undefined) el.textContent=content;
    if (css) el.className=css;
    return el;
  };
  const phrase=(n,single,plural=single+"s")=>String(n)+" "+(n===1?single:plural);
  const leaves=n=>phrase(n,"leaf","leaves");
  const asPair=s=>s.split("").join("–");
  const initial=()=>({p:names,allowed:0,word:11,index:0});
  let state=initial();

  function drawInput() {
    for (const c of names) {
      const on=Boolean(value(state.word,c));
      $("bit"+c).setAttribute("aria-pressed",String(on));
      $("bit"+c).querySelector("b").textContent=Number(on);
      if (c!=="A") {
        $("dot"+c).classList.toggle("lit",on);
        $("dot"+c).querySelector("text").textContent=c+" "+Number(on);
      }
    }
    const won=winners(state.word);
    for (const [i,edge] of pairs.entries()) {
      const enabled=i<2 || value(state.word,"A");
      $(edge).classList.toggle("lit",won.includes(edge));
      $(edge).classList.toggle("absent",!enabled);
    }
    $("enabled").textContent=value(state.word,"A") ? "A adds the two diagonals." : "A leaves just the two horizontal pairs.";
    $("pairs").textContent=won.length ? won.map(asPair).join(", ")+" "+(won.length===1?"is":"are")+" on." : "No allowed pair is on.";
    $("label").textContent="Answer "+rule(state.word);
  }

  function drawWalk() {
    const {steps,label,wrong,volume}=trace(state.p,state.allowed,state.word);
    const idx=Math.min(state.index,steps.length);
    state.index=idx;
    const correct=label===rule(state.word);
    const summary=steps.map(s=>s.test+" = "+s.answer);
    $("real").textContent=(summary.length ? summary.join("  →  ")+"  →  " : "No tests  →  ")+label;
    $("accuracy").textContent=correct ? "Correct on this input" : "Wrong on this input";
    $("accuracy").classList.toggle("wrong",!correct);
    $("back").disabled=idx===0;
    $("forward").disabled=idx===steps.length;
    $("num").textContent=idx<steps.length ? "Test "+(idx+1)+" of "+steps.length : "Leaf after "+phrase(steps.length,"test");
    const boxes=$("chain");
    boxes.replaceChildren();
    $("headings").hidden=idx===steps.length;
    if (idx===steps.length) {
      $("do").textContent="The tree returns "+label+".";
      boxes.append(element("p","This leaf contains "+phrase(volume,"input")+". It gets "+wrong+" wrong.","leaf"));
      $("observed").textContent=wrong ? "The tree stops while the right answer can still vary." : "Every input at this leaf has the same answer.";
      return;
    }
    const s=steps[idx];
    $("do").textContent="The first change is at "+s.test+".";
    const start=s.virtual.findIndex(r=>r.answer);
    for (const [i,r] of s.virtual.entries()) {
      const row=element("div",undefined,i===start?"turn":"");
      const head=element("span",i ? "Raise "+r.changed : "Start");
      const code=element("code",digits(r.word));
      const score=element("strong",String(r.answer));
      row.append(head,code,score);
      boxes.append(row);
    }
    $("observed").textContent="Read "+s.test+" on the actual input. Its value is "+s.answer+".";
  }

  function drawTotals() {
    const t=tree(state.p,state.allowed);
    const all=profile(state.allowed);
    $("permutation").value=state.p;
    $("budget").value=state.allowed;
    $("allow").textContent=state.allowed+" of 32";
    $("cost").textContent=t.size;
    $("minimum").textContent=all.best.size;
    $("ordinary").textContent=all.ordinary;
    $("mistakes").textContent="This tree makes "+phrase(t.wrong,"error")+" on the 32 inputs.";
    const hist=$("bars");
    hist.replaceChildren();
    for (const [cost,n] of Object.entries(all.counts)) {
      const row=element("div",undefined,Number(cost)===t.size?"chosen":"");
      const track=element("span",undefined,"track");
      const line=element("i");
      line.style.width=(100*n/120)+"%";
      track.append(line);
      row.append(element("span",leaves(Number(cost))),track,element("b",String(n)));
      hist.append(row);
    }
    $("compare").textContent=all.best.size===all.ordinary ?
      "At least one order matches the unrestricted minimum at this allowance." :
      "The best order costs "+leaves(all.best.size-all.ordinary)+" more than an unrestricted tree.";
    $("expensive").disabled=state.p===all.worst.p;
    $("cheapest").disabled=state.p===all.best.p;
    const missed=words.find(x=>trace(state.p,state.allowed,x).label!==rule(x));
    $("mistake").disabled=missed===undefined;
  }
  function update() {
    state.index=0;
    drawTotals(); drawInput(); drawWalk();
  }
  for (const [j,p] of orders.entries()) {
    const option=element("option",p.split("").join(" ")+"  ("+(j+1)+"/120)");
    option.value=p;
    $("permutation").append(option);
  }
  $("permutation").addEventListener("change",e=>{state.p=e.target.value; update();});
  $("budget").addEventListener("input",e=>{state.allowed=Number(e.target.value); update();});
  $("cheapest").addEventListener("click",()=>{state.p=profile(state.allowed).best.p;update();});
  $("expensive").addEventListener("click",()=>{state.p=profile(state.allowed).worst.p;update();});
  $("reset").addEventListener("click",()=>{state=initial();update();});
  $("mistake").addEventListener("click",()=>{
    const x=words.find(x=>trace(state.p,state.allowed,x).label!==rule(x));
    if (x!==undefined) {state.word=x; state.index=0; drawInput(); drawWalk();}
  });
  for (const c of names) $("bit"+c).addEventListener("click",()=>{
    state.word ^= bit[c]; state.index=0; drawInput(); drawWalk();
  });
  $("back").addEventListener("click",()=>{state.index--;drawWalk();});
  $("forward").addEventListener("click",()=>{state.index++;drawWalk();});
  update();
  $("lab").hidden=false;
})();
