"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const read=file=>fs.readFileSync(path.join(__dirname,"../research/parallel-circles",file),"utf8");
const html=read("index.html");
const rows=JSON.parse(read("data.js").split(" = ")[1].split(";")[0]);
const fmt=n=>n.toLocaleString("en-US");
const deg=[2,4,8,16,32,64];

function offline(){
  const nodes=new Map();
  function element() {
    return {
      attr:{},listeners:{},style:{},
      setAttribute(k,v) {this.attr[k]=v;},
      getAttribute(k){return this.attr[k];},
      addEventListener(k,f){this.listeners[k]=f;}
    };
  }
  for(const m of html.matchAll(/ id="([^"]+)"/g)){
    assert(!nodes.has(m[1]),"duplicate id "+m[1]);
    nodes.set(m[1],element());
  }
  const get=id=>nodes.get(id);
  get("input").attr.href=html.match(/id="input" href="(.*?)"/)[1];
  get("size").value="8";
  get("pairs").value="63";
  const ctx=vm.createContext({document:{getElementById:get},window:element()});
  for(const f of ["data.js","circles.js"])vm.runInContext(read(f),ctx);
  assert.equal(get("best").textContent,"86,577");
  assert.equal(get("price").textContent,Math.pow(8,4/7).toFixed(4));
  for(const n of deg){
    get("size").value=String(n);
    get("size").listeners.change();
    const k=n**((n/2)/(n-1));
    assert.equal(get("price").textContent,k.toFixed(4));
    for(const id of ["f","g","full"]){
      const pts=get(id).attr.d.split(" ");
      assert.equal(pts.length,257);
      for(const i of [0,1,32,64,110,128,200,244,255,256]){
        const [x,y]=pts[i].slice(1).split(",").map(Number);
        const t=i/256, z=Math.abs(t-n**(1/(n-1))*(1-t));
        const expected=id==="f" ? z**(n/2)/k : id==="g" ?
          t*z**(n/2-1)/k : t*z**(n-1);
        assert(Math.abs(x-(32+t*216))<.0006 && Math.abs(y-(130-109*expected))<.0006);
      }
    }
  }
  assert.equal(rows.length,4);
  for(const r of rows){
    get("pairs").value=String(r.m);
    get("pairs").listeners.change();
    for(const name of ["alt","cuts","polish","best","mix"]){
      assert.equal(get(name).textContent,fmt(r[name]));
      assert.equal(get(name+"-bar").style.width,(r[name]/3200).toFixed(6)+"%");
    }
    assert.equal(get("bias").textContent,r.bias);
    assert.equal(get("lower").textContent,r.lo);
    assert.equal(get("upper").textContent,r.hi);
    assert.equal(get("classes").textContent,r.classes);
    assert(get("input").attr.href.endsWith("/pair-"+r.m+".json"));
    assert(get("proof").attr.href.endsWith("/pair-"+r.m+".proof.json"));
    assert(get("reading").textContent.includes(fmt(r.alt-r.best)));
    assert(get("reading").textContent.includes(fmt(r.best-r.mix)));
  }
  console.log("Checked all six root examples, four heat comparisons, bounds and URLs.");
}
if(require.main===module) offline();

module.exports=async function check(page,width,noOverflow){
  const get=id=>page.locator("#"+id);
  const value=async id=>(await get(id).textContent()).trim();
  assert.equal(await page.locator("h1").innerText(),
    await page.locator('meta[name="citation_title"]').getAttribute("content"));
  assert.equal(await value("best"),"86,577");
  await get("size").focus();
  await get("size").press("Home");
  assert.equal(await value("price"),"2.0000");
  await page.locator(".example-lab summary").click();
  await get("pairs").focus();
  await get("pairs").press("Home");
  assert.equal(await value("best"),"86,589");
  await page.locator("#detail summary").click();
  await noOverflow();
  for(const n of deg){
    await get("size").selectOption({label:String(n)});
    assert.equal(await value("price"),(n**((n/2)/(n-1))).toFixed(4));
    assert(!(await get("full").getAttribute("d")).includes("NaN"));
  }
  for(const row of rows){
    await get("pairs").selectOption({label:String(row.m)});
    assert.equal(await value("best"),fmt(row.best));
    assert.equal(await value("polish"),fmt(row.polish));
    assert.equal(await value("cuts"),fmt(row.cuts));
    assert.equal(await value("classes"),row.classes);
    assert((await get("proof").getAttribute("href")).endsWith("/pair-"+row.m+".proof.json"));
    await noOverflow();
  }
};
