"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const read = file => fs.readFileSync(path.join(__dirname, "../research/parallel-lift", file), "utf8");
const html=read("index.html");
const data=JSON.parse(read("data.js").split(" = ")[1].split(";")[0]);
const int=n=>n.toLocaleString("en-US");

function offline() {
  const nodes=new Map();
  function element() {
    return {
      attrs:{}, listeners:{}, style:{},
      setAttribute(k,v) {this.attrs[k]=v;},
      getAttribute(k) {return this.attrs[k];},
      addEventListener(k,f) {this.listeners[k]=f;}
    };
  }
  for (const m of html.matchAll(/ id="([^"]+)"/g)) {
    assert(!nodes.has(m[1]));
    nodes.set(m[1],element());
  }
  const get = id=>nodes.get(id);
  get("case").attrs.href = html.match(/id="case" href="([^"]+)"/)[1];
  get("degree").value="1023";
  get("spread").value="28";
  const ctx=vm.createContext({document:{getElementById:get}, window:element()});
  for(const file of ["data.js","lift.js"]) vm.runInContext(read(file),ctx);
  assert.equal(get("optimal").textContent,"80,593");
  assert.equal(data.length,16);
  assert.equal(new Set(data.map(r=>r.m+"/"+r.drift)).size,16);
  for(const v of data) {
    get("degree").value=String(v.m);
    get("spread").value=String(v.drift);
    get("degree").listeners.change();
    for(const [name,n] of [["cyclic",v.na],["optimal",v.nb],["mixed",v.nc]]) {
      assert.equal(get(name).textContent,int(n));
      assert.equal(get(name+"-bar").style.width,(n/2200).toFixed(6)+"%");
    }
    assert.equal(get("bias").textContent,v.error);
    assert.equal(get("lower").textContent,v.lo);
    assert.equal(get("upper").textContent,v.hi);
    assert(get("reading").textContent.includes(int(v.nb-v.nc)));
    assert(get("case").attrs.href.endsWith("/heat-"+v.m+"-"+v.drift+".json"));
    assert(get("witness").attrs.href.endsWith("/heat-"+v.m+"-"+v.drift+".proof.json"));
  }
  console.log("Checked 16 paired filters with all costs, bounds and URLs.");
}
if(require.main===module) offline();

module.exports=async (page,width,noOverflow)=>{
  const get = id=>page.locator("#"+id);
  const value = async id=>(await get(id).textContent()).trim();
  assert.equal(await page.locator("h1").innerText(),
      await page.locator('meta[name="citation_title"]').getAttribute("content"));
  assert.equal(await value("optimal"),"80,593");
  assert.equal(await value("bias"),"0.0001491430");
  await get("degree").focus();
  await get("degree").press("Home");
  await get("spread").press("Home");
  assert.equal(await value("optimal"),"198,361");
  await page.locator("#detail summary").click();
  await noOverflow();
  const snapped=await page.evaluate(rows=>rows.map(r=>{
    const get=id=>document.getElementById(id);
    get("degree").value=String(r.m);
    get("spread").value=String(r.drift);
    get("spread").dispatchEvent(new Event("change"));
    return [get("cyclic").textContent,get("optimal").textContent,get("mixed").textContent,
      get("bias").textContent,get("tau").textContent,get("witness").href.split("/").pop(),
      document.documentElement.scrollWidth<=innerWidth+1];
  }),data);
  assert.deepEqual(snapped,data.map(r=>[int(r.na),int(r.nb),int(r.nc),r.error,r.time,
    "heat-"+r.m+"-"+r.drift+".proof.json",true]));
  await noOverflow();
  assert.equal(await value("optimal"),"80,593");
};
