"use strict";

// node tools/check-packet.cjs [path to problems/14-pallet-loading]
const assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const {readFileSync}=require("node:fs");
const {resolve}=require("node:path");
const page=resolve(__dirname,"../research/pallet-loading");
const html=readFileSync(resolve(page,"index.html"),"utf8")
  .match(/<section aria-labelledby="sixty-one">[\s\S]*?<\/section>/)[0];
const {family,input,decode,locate,windowOf,drawing,display}=require(resolve(page,"packet.js"));
const fields=[...html.matchAll(/<code>([01]+)<\/code>/g)].map(m=>({textContent:m[1]}));
const bits=fields.map(b=>b.textContent).join("");
assert.deepEqual(fields.map(f=>f.textContent.length),[6,22,22,11]);
function install() {
  const nodes={};
  function element() {
    const events={};
    return {
      attrs:{}, children:[], textContent:"",
      setAttribute(k,v) { this.attrs[k]=String(v); },
      replaceChildren(...u) { this.children=u; },
      addEventListener(k,f) { events[k]=f; },
      emit(k) { events[k]({preventDefault(){}}); }
    };
  }
  for (const [,id] of html.matchAll(/id="([^"]+)"/g)) {
    assert.ok(!nodes[id]);
    nodes[id]=element();
  }
  const get=x=>nodes["packet-"+x];
  get("board").value="small";
  display({
    getElementById:id=>nodes[id],
    createElement:element,
    createElementNS:element,
    querySelectorAll:q=>{ assert.equal(q,"#packet-reader .packet-word code");return fields; }
  });
  return get;
}
const get=install();
const examples=[];
let queried=0;
function exact(board,index) {
  const {x,y,w,h}=locate(board,index);
  const {n,W,H,a,b}=board;
  assert.ok((w===a&&h===b)||(w===b&&h===a));
  assert.ok(x>=0n&&y>=0n&&x+w<=W&&y+h<=H);
  return [index,x,y,w,h].map(String);
}
function check(board,index) {
  const {n,W,H,a,b,j}=board, {x,y,w,h}=locate(board,index);
  assert.equal(get("index").value,String(index+1n));
  assert.equal(get("error").textContent,"");
  assert.equal(get("reader").hidden,false);
  assert.deepEqual(get("exact").children.filter((_,i)=>i%2).map(el=>el.textContent),
    [W,H,a,b,n,j-1n,index+1n,x,y,w,h].map(String));
  const drawn=drawing(board,index);
  assert.equal(get("gaps").children.length,drawn.dots.length);
  const view=windowOf(board,index);
  assert.equal(view.boxes.length,300);
  assert.equal(view.boxes.filter(([k])=>k===index).length,1);
  let regions=[];
  for (const key of ["wide","tall","selected"]) {
    const d=get(key).attrs.d;
    const parts=[...d.matchAll(/M([\d.]+) ([\d.]+)H([\d.]+)V([\d.]+)H([\d.]+)Z/g)];
    if (key==="selected") assert.equal(parts.length,1);
    assert.equal(parts.map(v=>v[0]).join(""),d);
    for (const group of parts) {
      const [l,b,r,t,u]=group.slice(1).map(Number);
      assert.equal(l,u);
      assert.ok(0<=l&&l<r&&r<=drawn.w&&0<=t&&t<b&&b<=drawn.h);
      if (key==="wide") assert.ok(r-l>b-t);
      if (key==="tall") assert.ok(r-l<b-t);
      for (const [L,T,R,B] of regions)
        assert.ok(l>=R||L>=r||t>=B||T>=b);
      regions.push([l,t,r,b]);
    }
  }
  assert.equal(regions.length,300);
  for (const [k,v] of view.boxes) assert.deepEqual(v,locate(board,k));
}
for (const [name,k] of Object.entries(family)) {
  const A=input(k), B=decode(A,bits), {W,H,n,j,a,b}=B;
  for (let i=0;i<bits.length;i++) {
    const corrupt = bits.slice(0,i)+(bits[i]==="0"?"1":"0")+bits.slice(i+1);
    assert.throws(()=>decode(A,corrupt));
  }
  for (const mod of [bits.slice(1),bits+"1",bits+"\n"]) assert.throws(()=>decode(A,mod));
  for (let i=0;i<A.length;i++)
    assert.throws(()=>decode(A.map((v,t)=>t===i?v+1n:v),bits));
  assert.throws(()=>locate(B,-1n));
  assert.throws(()=>locate(B,n));
  assert.equal(W*H-n*a*b,j-1n);
  assert.ok((n+1n)*a*b>W*H);
  if (name==="small") assert.deepEqual(A,[136n,139n,9n,7n,300n]);
  if (name==="medium") assert.equal(n,756012n);
  if (name==="large") assert.equal(n.toString(2).length,8198);
  get("board").value=name;
  get("board").emit("change");
  check(B,n/2n);
  for (const [id,index] of [["first",0n],["last",n-1n],["middle",n/2n]]) {
    get(id).emit("click");check(B,index);
  }
  for (const i of [1n,12n,13n,12n*j,12n*j+1n,n-12n,n]) {
    get("index").value=String(i);
    get("form").emit("submit");
    check(B,i-1n);
  }
  for (const v of ["", "1.5", "1e3", "-3", "0", String(n+1n), "3".repeat(2600)]) {
    get("index").value=v;get("form").emit("submit");
    assert.ok(get("error").textContent);
  }
  const ranks=new Set([0n,1n,n-1n,n/2n,n/2n-1n,n/2n+1n]);
  for (let t=0n;t<17n;t++) ranks.add((n-1n)*t/16n);
  for (const i of [0n,j/2n,j-1n])
    for (const q of [0n,j/2n,j-1n])
      for (const r of [0n,11n]) ranks.add(12n*(i*j+q)+r);
  if (name==="small") {
    const cells=new Set();
    for (let i=0n;i<n;i++) {
      ranks.add(i);
      const {x,y,w,h}=locate(B,i);
      for (let r=x;r<x+w;r++) for (let s=y;s<y+h;s++) cells.add(r+W*s);
    }
    assert.equal(cells.size,300*63);
    for (let i=1n;i<5n;i++) assert.ok(!cells.has(27n*i+W*(28n*i-1n)));
  }
  queried+=ranks.size;
  examples.push([String(k),[...ranks].map(i=>exact(B,i))]);
}
if (process.argv[2]) {
  const script=[
    "from verify_61 import word,member",
    "from run_packets import read",
    "import sys,json",
    "bits,examples=json.load(sys.stdin)",
    "assert bits==word()",
    "for k,queries in examples:",
    "    obj=read(*member(int(k)),bits)",
    "    for row in queries:",
    "        i,x,y,w,h=map(int,row)",
    "        assert obj.tile(i)==(x,y,w,h)"
  ].join("\n");
  execFileSync("python3",["-B","-c",script],{cwd:resolve(process.argv[2]),input:JSON.stringify([bits,examples])});
  console.log("The 61 bits and",queried,"tile addresses match the general Python verifier.");
}
console.log("Checked all 61 single-bit changes, the three pallet sizes, exact coordinates, paths and controls.");
