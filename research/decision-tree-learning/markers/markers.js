/* A six-bit run of the ordered search. Discover every table from its
   edges. Read individual input values only after building the tree. */
"use strict";

(function () {
  const names = "xyzABC";
  const mask = c => 1 << names.indexOf(c);
  const high = (x,c) => Number(Boolean(x & mask(c)));
  function permutations(s) {
    return !s ? [""] : [...s].flatMap(c=>permutations(s.replace(c,"")).map(t=>c+t));
  }
  const dataOrders = permutations("xyz");
  const controlOrders = permutations("ABC");
  const orders = dataOrders.flatMap(d=>controlOrders.map(s=>d+s));
  function lamp(word) {
    if (!Number.isInteger(word) || word<0 || word>=64) throw new RangeError("input");
    const address = word >>> 3;
    if (address===0) return 0;
    if (address & (address-1)) return 1;
    return Number(Boolean(address & word));
  }
  function* subsets(m) {
    for (let x=m;; x=(x-1)&m) {
      yield x;
      if (!x) break;
    }
  }
  function* bits(m) {
    for (let a=m;a;a&=a-1) yield a & -a;
  }
  const first = m=>m&-m;
  function* choose(seq,k,start=0) {
    if (!k) {yield 0;return;}
    for(let i=start; i+k<=seq.length; i++) {
      for (const rest of choose(seq,k-1,i+1)) yield seq[i]|rest;
    }
  }

  function learn(order="xyzABC") {
    if (!orders.includes(order)) throw new RangeError("order");
    const tag = i=>order[Math.log2(i)];
    function external(local) {
      let out=0;
      for (const i of bits(local)) out |= mask(tag(i));
      return out;
    }
    const truth = Array.from({length:64},(_,word)=>lamp(external(word)));
    const rootAttempts=[];
    let rootVote;

    function keys(base,free) {
      const found=[];
      for (const i of bits(free)) {
        for (const word of subsets(free^i)) {
          if (truth[base|word]===truth[base|word|i]) continue;
          let fixed=free^i;
          for (const j of bits(fixed)) {
            const smaller=fixed^j;
            const rest=free^(smaller|i);
            const low=base|(word&smaller);
            // Both corners must give the named single-bit table.
            if (truth[low|rest]===0 && truth[low|i]===1) fixed=smaller;
          }
          found.push({i,fixed,on:word&fixed});
          break;
        }
        if (found.length===3) break;
      }
      return found;
    }

    function scores(items) {
      const votes=Array(64).fill(0);
      const rows=[];
      for (const p of items) for (const q of items) {
        const conflicts=p.fixed & q.fixed & (p.on ^ q.on);
        const group = p.i | q.i | first(conflicts);
        const candidates = [...bits(group)];
        // Six times the score in the paper, using exact integers.
        for (const i of candidates) votes[i] += 6/candidates.length;
        rows.push({p:tag(p.i),q:tag(q.i),pins:external(conflicts),
                   kept:conflicts ? tag(first(conflicts)) : null});
      }
      const ranked=[...bits(63)].filter(i=>votes[i]).sort((a,b)=>votes[b]-votes[a]||a-b);
      return {votes, ranked, rows};
    }

    function full(group,base,label) {
      if (!group) return label(base);
      const i=first(group);
      return {bit:tag(i),lo:full(group^i,base,label),hi:full(group^i,base|i,label)};
    }
    function visit(base,free,left) {
      const items=keys(base,free);
      if (items.length < 3) {
        return full(items.reduce((acc,p)=>acc|p.i,0),base,x=>truth[x]);
      }
      if (!left) return null;
      const result=scores(items);
      if (free===63) {
        const table=items.map(item=>({name:tag(item.i),on:external(item.on),
                                       fixed:external(item.fixed)}));
        rootVote={table,rows:result.rows,counts:[...names].map(c=>result.votes[1<<order.indexOf(c)]/2)};
      }
      for (let j=1;j<=left;j++) {
        for (const group of choose(result.ranked.slice(0,6*j),j)) {
          const branches=new Map();
          let works=true;
          for (const answer of subsets(group)) {
            const tree=visit(base|answer,free^group,left-j);
            if (tree===null) {works=false;break;}
            branches.set(answer,tree);
          }
          if (free===63) rootAttempts.push({group:[...bits(group)].map(tag).join(""),works});
          if (works) return full(group,0,word=>branches.get(word));
        }
      }
      return null;
    }
    // Reproduce the successful price-four trial at (k,w,a)=(2,1,0).
    const tree=visit(0,63,2);
    if (tree===null) throw new Error("no complete tree");
    return {tree,order,rootAttempts,...rootVote};
  }
  function preorder(tree) {
    return typeof tree==="number" ? String(tree) : tree.bit+preorder(tree.lo)+preorder(tree.hi);
  }
  function trace(tree,word) {
    const steps=[];
    while (typeof tree!=="number") {
      const answer=high(word,tree.bit);
      steps.push({bit:tree.bit,answer});
      tree=answer ? tree.hi : tree.lo;
    }
    return {steps,answer:tree};
  }
  function measure(t) {
    if (typeof t==="number") return {leaves:1,depth:0};
    const a=measure(t.lo), b=measure(t.hi);
    return {leaves:a.leaves+b.leaves,depth:1+Math.max(a.depth,b.depth)};
  }
  if (typeof module!=="undefined" && module.exports) {
    module.exports={learn,trace,preorder,measure,lamp,names,orders};
    return;
  }

  const $=id=>document.getElementById(id);
  const element=(tag,text,css="")=>{
    const node=document.createElement(tag);
    node.textContent=text;
    if (css) node.className=css;
    return node;
  };
  const initial=18;
  let word=initial, selected="xy", result;
  const compact=window.matchMedia("(max-width: 660px)");
  const svgNS="http://www.w3.org/2000/svg";
  function drawTree() {
    const svg=$("tree");
    svg.replaceChildren();
    const mobile=compact.matches;
    svg.setAttribute("viewBox",mobile?"0 0 312 436":"0 0 728 298");
    const put=(type,attrs,text)=>{
      const t=document.createElementNS(svgNS,type);
      for (const [key,v] of Object.entries(attrs)) t.setAttribute(key,v);
      if (text!==undefined) t.textContent=text;
      svg.append(t);
    };
    let leaf=0;
    const coordinates=(t,d,chosen)=>{
      const end=typeof t==="number";
      const n={end,chosen};
      if (!end) {
        n.val=high(word,t.bit);
        n.a=coordinates(t.lo,d+1,chosen && n.val===0);
        n.b=coordinates(t.hi,d+1,chosen && n.val===1);
      }
      n.lane=end ? leaf++ : (n.a.lane+n.b.lane)/2;
      n.x=mobile ? 24+d*66 : 28+n.lane*56;
      n.y=mobile ? 20+n.lane*33 : 25+d*62;
      n.name=end ? String(t) : t.bit;
      return n;
    };
    const root=coordinates(result.tree,0,true);
    const edges=n=>{
      if (n.end) return;
      [n.a,n.b].forEach((c,j)=>{
        put("line",{x1:n.x,y1:n.y,x2:c.x,y2:c.y,
            class:"branch "+(c.chosen?"chosen":j===0?"zero":"")});
        edges(c);
      });
    };
    const nodes=n=>{
      const type=n.end?"leaf":"fork";
      const cls=type+(n.chosen?" seen":"");
      if(n.end) put("rect",{x:n.x-12,y:n.y-11,width:24,height:22,rx:4,class:cls});
      else put("circle",{cx:n.x,cy:n.y,r:13,class:cls});
      put("text",{x:n.x,y:n.y+5,class:cls+"-label"},n.name);
      if (!n.end) {nodes(n.a);nodes(n.b);}
    };
    edges(root);nodes(root);
    const route=trace(result.tree,word);
    svg.setAttribute("aria-label","Tree with 13 leaves. Read "+
      route.steps.map(s=>s.bit+" equals "+s.answer).join(", ")+". Predict "+route.answer+".");
  }
  function showWord() {
    for (const c of names) {
      const button=$("bit-"+c);
      const on=high(word,c);
      button.setAttribute("aria-pressed",String(on===1));
      button.lastElementChild.textContent=on;
    }
    const route=trace(result.tree,word);
    const label=lamp(word);
    const address=word>>3;
    const picked=names[Math.log2(address)];
    const why=address===0?"No selector is on.":
      (address & (address-1)) ? "At least two selectors are on." :
      "Only "+"ABC"["xyz".indexOf(picked)]+" is on, so the light follows "+picked+".";
    $("lamp").classList.toggle("lit",Boolean(label));
    $("lamp").textContent=label?"Light on":"Light off";
    $("reason").textContent=why;
    $("path").replaceChildren(...route.steps.map(step=>element("span",step.bit+" = "+step.answer)),
                                element("strong","Answer "+route.answer));
    $("case").textContent="Input "+(word+1)+" of 64";
    drawTree();
  }
  function showPair() {
    const [a,b]=selected;
    const row=result.rows.find(x=>x.p===a&&x.q===b);
    for(const child of $("pairs").children) {
      child.setAttribute("aria-pressed",String(child.dataset.pair===selected));
    }
    const cells=$("keys");
    cells.replaceChildren();
    for (const item of result.table) {
      const on=item.name===a||item.name===b;
      const tr=document.createElement("tr");
      if (on) tr.className="compare";
      const caption=element("th",item.name);
      caption.scope="row";
      tr.append(caption);
      for(const c of "ABC") {
        const css=on && high(row.pins,c) ? row.kept===c?"used":"split" : "";
        tr.append(element("td",String(high(item.on,c)),css));
      }
      cells.append(tr);
    }
    const opposing=[..."ABC"].filter(c=>high(row.pins,c)).join(" and ");
    $("pin").textContent=opposing+" disagree. Keep "+row.kept+
      ", the first in the selected order. This pair gives one third each to "+a+", "+b+" and "+row.kept+".";
    const list=$("scores");
    list.replaceChildren();
    const sorted=[...result.order].sort((x,y)=>result.counts[names.indexOf(y)]-result.counts[names.indexOf(x)]);
    for (const c of sorted) {
      const units=result.counts[names.indexOf(c)];
      const tr=element("li","","vote"+(c===result.tree.bit?" kept":""));
      const bar=element("span","","bar");
      const fill=element("span","","fill");
      fill.style.width=100*units/7+"%";
      bar.append(fill);
      const attempt=result.rootAttempts.find(a=>a.group===c);
      tr.append(element("strong",c),bar,element("span",units ? units+"/3" : "0","amount"),
                element("span",attempt ? attempt.works ? "Keep" : "Fails" : "","attempt"));
      list.append(tr);
    }
    $("first").textContent=result.tree.bit;
    $("actual").textContent=result.rootAttempts.map(x=>x.group).join(", ");
  }
  function refresh() {
    result=learn($("dataOrder").value+$("controlOrder").value);
    showPair();
    showWord();
  }
  for(const [name,options] of [["dataOrder",dataOrders],["controlOrder",controlOrders]]) {
    for(const s of options) $(name).add(new Option([...s].join("  "),s));
    $(name).addEventListener("change",refresh);
  }
  for (const c of names) {
    const b=element("button","","switch");
    b.type="button"; b.id="bit-"+c;
    b.setAttribute("aria-label",(c<="C"?"Selector ":"Data ")+c);
    b.append(element("span",c),element("b","0"));
    b.addEventListener("click",()=>{word^=mask(c);showWord();});
    $(c<="C"?"selectors":"data").append(b);
  }
  for (const button of $("pairs").children) {
    button.addEventListener("click",()=>{selected=button.dataset.pair;showPair();});
  }
  $("prev").addEventListener("click",()=>{word=(word+63)%64;showWord();});
  $("next").addEventListener("click",()=>{word=(word+1)%64;showWord();});
  $("short").addEventListener("click",()=>{
    const root=result.tree.bit;
    word=mask(root)|mask("xyz"["ABC".indexOf(root)]);
    showWord();
  });
  $("reset").addEventListener("click",()=>{
    $("dataOrder").value="xyz";$("controlOrder").value="ABC";
    selected="xy";word=initial;refresh();
  });
  compact.addEventListener("change",drawTree);
  refresh();
  $("study").hidden=false;
}());
