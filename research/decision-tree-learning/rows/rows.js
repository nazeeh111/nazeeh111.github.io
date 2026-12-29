"use strict";

// Exact preorder returned by orientations.learn for board(3), size 80,
// tolerance 1/2048. S is the switch. A through I are row-major cells.
// Each test is followed by its zero and one branches. No nodes are shared.
const encoded = "SCFI0H0G01EI0H0G01DI0H0G011BFI0H0G01EI0H0G01DI0H0G011AFI0H0G01EI0H0G01DI0H0G0111CFI0BEH0ADG0111ADG0111ADG0111BEH0ADG0111ADG0111ADG0111BEH0ADG0111ADG0111ADG0111";
function decode(code) {
  let at = 0;
  function parse(used) {
    const action = code[at++];
    if (action === "0" || action === "1") return Number(action);
    const bit = "SABCDEFGHI".indexOf(action);
    if (bit < 0 || (used & (1 << bit))) throw Error("Invalid test");
    const next = used | (1 << bit);
    return { bit, children:[parse(next), parse(next)] };
  }
  const root = parse(0);
  if (at !== code.length) throw Error("Unexpected trailing nodes");
  return root;
}
const tree = decode(encoded);
const samples = { diagonal: 273, row: 7, empty: 0 };
const axis = [0,1,2];
function rule(word) {
  const marks = word >> 1;
  const rows = axis.filter(i => ((marks >> (3*i)) & 7) === 7);
  const cols = axis.filter(j => (marks & (73 << j)) !== 0);
  return {rows, cols, label:Number((word & 1) ? cols.length === 3 : rows.length > 0)};
}
function walk(word, limit) {
  if (!Number.isInteger(word) || word < 0 || word > 1023 ||
      !Number.isInteger(limit) || limit < 0 || limit > 10) throw new RangeError();
  const path = [];
  let node = tree;
  while (typeof node !== "number" && path.length < limit) {
    path.push(node.bit);
    node = node.children[(word >> node.bit) & 1];
  }
  const finished = typeof node === "number";
  return {path, finished, label:finished ? node : 0};
}
function profile(limit) {
  const counts = {depth:limit, leaves:0, unfinished:0, wrong:0};
  function descend(node, depth) {
    if (typeof node === "number") {
      if (depth <= limit) counts.leaves++;
      else if (node === 1) counts.wrong += 2 ** (10-depth);
      return;
    }
    if (depth === limit) {
      counts.leaves++;
      counts.unfinished++;
    }
    node.children.forEach(branch => descend(branch, depth+1));
  }
  descend(tree,0);
  return counts;
}
const totals = Array.from({length:11},(_,j) => profile(j));

function start() {
  const el = id => document.getElementById(id);
  const cells = [];
  const presets = document.querySelectorAll("[data-board]");
  const switches = document.querySelectorAll("[data-switch]");
  const coords = i => "ABC"[Math.floor((i-1)/3)]+String(1+(i-1)%3);
  let input = (samples.diagonal << 1) | 1;

  function chart(id, field, height) {
    const svg = el(id);
    function add(tag, attrs, label) {
      const node = document.createElementNS("http://www.w3.org/2000/svg",tag);
      for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
      if (label !== undefined) node.textContent = label;
      svg.append(node);
      return node;
    }
    const y = value => 116 - 104*value/height;
    for (const level of [0, height/2, height]) {
      add("line",{x1:35,y1:y(level),x2:342,y2:y(level)});
      add("text",{x:15,y:y(level)+4},level);
    }
    const points = totals.map((t,j)=>[49+j*28,y(t[field])]);
    if (field === "wrong") {
      add("polyline",{points:points.map(p=>p.join(",")).join(" "),fill:"none",stroke:"currentColor","stroke-width":2});
    }
    const marks = points.map(([x,top],index)=>{
      add("text",{x,y:134},index);
      return field === "leaves"
        ? add("rect",{x:x-9,y:top,width:18,height:116-top,rx:2,fill:"currentColor"})
        : add("circle",{cx:x,cy:top,r:3.1,fill:"currentColor"});
    });
    add("text",{x:188,y:152},"Test limit");
    return limit=>marks.forEach((mark,i)=>{
      mark.setAttribute("opacity",i===limit ? 1 : field==="leaves" ? .36 : .67);
      if (field==="wrong") mark.setAttribute("r",i===limit ? 6 : 3.1);
    });
  }
  const bar = chart("leaves","leaves",80);
  const line = chart("missed","wrong",512);
  const table = totals.map(row=>{
    const tr = document.createElement("tr");
    for (const key of ["depth","leaves","unfinished","wrong"]) {
      const cell = document.createElement(key==="depth" ? "th" : "td");
      if (key==="depth") cell.scope="row";
      cell.textContent = row[key];
      tr.append(cell);
    }
    el("counts").append(tr);
    return tr;
  });

  function update() {
    const mode = input & 1;
    const limit = el("depth").valueAsNumber;
    const truth = rule(input);
    const result = walk(input,limit);
    const wrong = result.label !== truth.label;
    const count = result.path.length;
    el("number").textContent = limit;
    el("less").disabled = limit === 0;
    el("more").disabled = limit === 10;
    switches.forEach(b => b.setAttribute("aria-pressed", Number(b.dataset.switch)===mode));
    el("board").className = mode ? "cols" : "rows";
    cells.forEach((button,index)=>{
      const i=index+1, pos=result.path.indexOf(i);
      button.firstChild.textContent = pos < 0 ? "" : pos+1;
      button.setAttribute("aria-pressed",Boolean(input & (1 << i)));
      button.setAttribute("aria-label","Square "+coords(i)+(pos<0 ? ", unread" : ", test "+(pos+1)));
      button.classList.toggle("witness",mode ? truth.cols.includes(index%3) : truth.rows.includes(Math.floor(index/3)));
    });
    el("oracle").textContent = truth.label ? "Yes" : "No";
    el("guess").textContent = result.label ? "Yes" : "No";
    el("guess").classList.toggle("mistake",wrong);
    el("note").classList.toggle("mistake",wrong);
    const exact = walk(input,10);
    let note;
    if (wrong) {
      const missing = exact.path.length-count;
      note = "The tree stops early and answers no. "+
        (missing===1 ? "One more test gives the correct answer." : "Give it "+missing+" more tests to reach the correct answer.");
    } else if (result.finished) {
      note = "Correct. The tree reached a leaf after "+count+" tests.";
    } else {
      note = "The tree stops early and answers no. This time that answer is correct.";
    }
    el("note").textContent=note;
    el("path").replaceChildren();
    for (const i of result.path) {
      const step=document.createElement("li");
      const val=(input >> i) & 1;
      step.textContent=(i===0 ? "Switch" : coords(i))+" = "+val;
      if (val) step.className="on";
      el("path").append(step);
    }
    el("reason").textContent = limit===0 ? "No tests yet. The tree answers no on every input." :
      (mode ? "The board has a mark in "+truth.cols.length+" of 3 columns. " :
        (truth.rows.length===0 ? "No row is full. " : "Full rows include "+truth.rows.map(i=>"ABC"[i]).join(", ")+". "))+
        "Rows run A to C from the top. Columns run 1 to 3 from the left.";
    const d=totals[limit];
    bar(limit);
    line(limit);
    el("leaf-count").textContent=d.leaves+(d.leaves===1 ? " leaf" : " leaves");
    el("errors").textContent=d.wrong+" of 1,024";
    el("unfinished").textContent=(d.leaves-d.unfinished)+" finished, "+d.unfinished+" stopped early.";
    const percent=Number((100*d.wrong/1024).toFixed(2));
    el("tolerance").textContent=percent+"% error. "+
      (limit<6 ? "Six tests bring it down to one in eight." : limit===6 ? "Exactly one in eight." :
      limit<10 ? "Below one in eight." : "Every input is correct.");
    table.forEach((tr,d)=>tr.setAttribute("aria-current",String(d===limit)));
  }

  for (let i=1; i<=9; i++) {
    const button=document.createElement("button");
    button.type="button";
    button.dataset.coordinate=coords(i);
    button.append(document.createElement("span"));
    button.addEventListener("click",()=>{input ^= 1 << i; update();});
    el("board").append(button);
    cells.push(button);
  }
  presets.forEach(b=>b.addEventListener("click",()=>{
    input=(samples[b.dataset.board] << 1) | (input & 1);
    update();
  }));
  switches.forEach(b=>b.addEventListener("click",()=>{
    input=(input & ~1) | Number(b.dataset.switch);
    update();
  }));
  el("depth").addEventListener("input",update);
  el("less").addEventListener("click",()=>{el("depth").stepDown(); update();});
  el("more").addEventListener("click",()=>{el("depth").stepUp(); update();});
  el("reset").addEventListener("click",()=>{
    input=(samples.diagonal << 1) | 1;
    el("depth").value="6";
    update();
  });
  update();
  el("experiment").hidden=false;
}

if (typeof document !== "undefined") start();
if (typeof module !== "undefined") module.exports={encoded, rule, walk, totals, samples};
