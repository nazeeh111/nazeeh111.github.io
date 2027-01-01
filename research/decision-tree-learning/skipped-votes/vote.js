"use strict";
const names = "ABCD";
const label = i => names[Math.floor(i/3)] + (1+i%3);
const binary = b => b ? "yes" : "no";
function runPath(tree, x) {
  if (!Number.isInteger(x) || x < 0 || x >= 4096) throw new RangeError("Twelve bits required");
  const asked = [];
  while (Array.isArray(tree)) {
    const i = tree[0];
    if (asked.includes(i) || !Number.isInteger(i) || i < 0 || i > 11) throw new Error("Invalid path");
    asked.push(i);
    tree = tree[1+((x>>i)&1)];
  }
  const answers = [0,1,2,3].map(j => +[3,5,6,7].includes((x>>(3*j))&7));
  const pairs = [0,1,2].filter(i => answers[i] && answers[i+1]);
  const uses = answers.map((_,j) => asked.filter(i => Math.floor(i/3)===j).length);
  const skip = [...names].filter((_,i) => !uses[i]);
  return {asked, answers, uses, skip, pairs, result:tree, truth:+!!pairs.length};
}

function catalogue(run) {
  const cells = [], errors = [];
  let yes = 0;
  for (let x=0; x<4096; x++) {
    const {result,truth} = runPath(run.tree,x);
    const correct = result === truth;
    if (!correct) errors.push(x);
    if (result && correct) yes++;
    cells.push(correct ? result : 2);
  }
  return {cells, errors, yes};
}

function setup(runs) {
  const byId = id => document.getElementById(id);
  const make = (tag, cls, parent, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text!==undefined) node.textContent = text;
    parent.append(node);
    return node;
  };
  const maps = runs.map(catalogue);
  const grid = byId("grid"), ctx = grid.getContext("2d");
  const initial = 3+8*5+64+512*6;
  let word = initial, index = 0;
  const buttons = [], groups = [], choices = [];
  const allowances = ["Exact","1 in 32","1 in 8"];
  for (let j=0;j<4;j++) {
    const root = make("div","",byId("groups"));
    const top = make("div","top",root);
    make("b","",top,names[j]);
    const answer = make("span","",top);
    for (let k=0;k<3;k++) {
      const i = 3*j+k;
      const button = make("button","vote",root);
      button.type="button";
      button.onclick = () => { word ^= 1<<i; render(); };
      buttons.push({button,v:make("span","",button),rank:make("span","rank",button)});
    }
    groups.push({root,top,answer,stat:make("div","stat",root)});
  }
  runs.forEach((run,j) => {
    const row = make("button","option",byId("rows"));
    row.type="button";
    row.setAttribute("aria-label",allowances[j]+", "+run.leaves+" leaves, depth "+run.depth+", "+run.errors+" errors");
    row.onclick=()=>{index=j;render();};
    make("span","",row,allowances[j]);
    const size = make("span","sizebar",row);
    make("i","",make("b","",size)).style.width = 100*run.leaves/126+"%";
    make("span","",size,run.leaves);
    make("span","",row,run.depth);
    make("span","",row,run.errors);
    choices.push(row);
  });

  function draw(data) {
    const colors = ["#cee0df","#16877b","#dd5b2e"];
    ctx.fillStyle="#253c47";
    ctx.fillRect(0,0,512,512);
    data.cells.forEach((c,x)=>{
      ctx.fillStyle=colors[c];
      ctx.fillRect(8*(x%64),8*(x>>6),7,7);
    });
    const a=8*(word%64),b=8*(word>>6);
    ctx.strokeStyle="#132831";ctx.lineWidth=3;
    ctx.strokeRect(a-4.5,b-4.5,16,16);
    ctx.strokeStyle="white";ctx.lineWidth=2;
    ctx.strokeRect(a-2,b-2,11,11);
  }
  function render() {
    const run = runs[index], map = maps[index], p = runPath(run.tree, word);
    buttons.forEach(({button,v,rank},i)=>{
      const b=(word>>i)&1, order=1+p.asked.indexOf(i);
      button.setAttribute("aria-pressed",String(Boolean(b)));
      button.classList.toggle("read",!!order);
      v.textContent=b?"Yes":"No";
      rank.textContent=order||"–";
      button.setAttribute("aria-label","Vote "+label(i)+", "+binary(b)+", "+(order ? "question "+order : "not asked"));
    });
    groups.forEach(({root,top,answer,stat},i)=>{
      root.classList.toggle("skipped",!p.uses[i]);
      top.classList.toggle("on",!!p.answers[i]);
      top.classList.toggle("linked",p.pairs.includes(i-1));
      answer.textContent=binary(p.answers[i]);
      stat.textContent=p.uses[i] ? p.uses[i]+" read" : "Skipped";
    });
    choices.forEach((row,j)=>row.setAttribute("aria-pressed",String(index===j)));
    byId("result").classList.toggle("bad",p.truth!==p.result);
    byId("verdict").textContent=p.truth===p.result ? "Correct · Light "+(p.truth?"on":"off") : "Mistake · Tree says off, light is on";
    byId("used").textContent=p.asked.length+" of 12 votes read";
    const open=p.answers[1]?"B votes yes, so A or C can light the lamp.":"B votes no, so only C and D can light the lamp together.";
    const note=p.truth!==p.result?" The smaller tree stops early here.":" It skips "+p.skip.join(" and ")+".";
    byId("explain").textContent=open+note;
    const path = byId("path");
    path.replaceChildren();
    p.asked.forEach(i=>{
      const b=(word>>i)&1;
      make("span",b?"hot":"",path,label(i)+" "+binary(b));
    });
    byId("cube").textContent=run.errors ?
      run.errors+" orange squares show mistakes. Each is a setting where stopping early missed a light that was on." :
      "This tree is correct on every setting. Choose a smaller tree to see which answers change.";
    byId("word").textContent="Your input · "+[0,1,2,3].map(j=>[0,1,2].map(k=>(word>>(3*j+k))&1).join("")).join(" ");
    byId("example").textContent=p.truth!==p.result ? "Another mistake" : "Show a mistake";
    draw(map);
  }

  byId("reset").onclick=()=>{index=0;word=initial;render();};
  byId("flip").onclick=()=>{word^=56;render();};
  byId("example").onclick=()=>{
    if (!index) {index=1;word=maps[index].errors[0];}
    else {
      const errors=maps[index].errors;
      word=errors[(1+errors.indexOf(word))%errors.length];
    }
    render();
  };
  byId("jump").onclick=()=>{byId("reset").focus();byId("try").scrollIntoView({block:"start"});};
  grid.addEventListener("click",event=>{
    const box=grid.getBoundingClientRect();
    const cell=v=>Math.max(0,Math.min(63,Math.floor(64*v)));
    word=cell((event.clientX-box.left)/box.width)+64*cell((event.clientY-box.top)/box.height);
    render();
  });
  grid.addEventListener("keydown",event=>{
    const choices={ArrowLeft:-1,ArrowRight:1,ArrowDown:64,ArrowUp:-64};
    if (!Object.hasOwn(choices,event.key)) return;
    event.preventDefault();
    word=(word+4096+choices[event.key])%4096;
    render();
  });
  render();
  byId("experiment").hidden=false;
}
if (typeof module!=="undefined") module.exports={runPath,catalogue};
if (typeof document!=="undefined") setup(LEARNED);
