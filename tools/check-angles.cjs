"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const read = name => fs.readFileSync(path.join(__dirname, "../research/parallel-angles", name), "utf8");
const rows = JSON.parse(read("data.js").split(" = ")[1].split(";")[0]).rows;
const printInt = n => BigInt(n).toLocaleString("en-US");
const measured = v => {
  const s = String(BigInt(v)+10000000000000n);
  return s.slice(0,-13)+"."+s.slice(-13);
};
function offline() {
  const html=read("index.html");
  const ids=new Map();
  function node(tag) {
    return {tag,hidden:true, children:[], listen:{}, attrs:{},
            replaceChildren(){this.children=[];}, append(n){this.children.push(n);},
            setAttribute(key,value){this.attrs[key]=value;},
            addEventListener(key,fn){this.listen[key]=fn;},
            getBoundingClientRect(){return {width:280};}};
  }
  for (const m of html.matchAll(/ id="([^"]+)"/g)) {
    assert(!ids.has(m[1])); ids.set(m[1],node("html"));
  }
  const by=id=>ids.get(id);
  const context=vm.createContext({window:node("window"), document:{
    getElementById:by, createElementNS:(ns,kind)=>node(kind),
  }});
  const slider=by("item"); slider.value="2";
  vm.runInContext(read("data.js")+"\n"+read("angles.js"),context,{timeout:3000});
  assert.equal(rows.length,35);
  const first=by("rise").textContent;
  assert.equal(first,"28,671");
  assert.equal(by("rank").textContent,"Rank 2 of 35");
  assert.equal(new Set(rows.map(r=>r.key)).size,35);
  for (const [i,row] of rows.entries()) {
    assert(/1[2-8]{3}/.test(row.key));
    if (i) assert(rows[i-1].hi<row.lo);
    for(const key of ["lo","hi","rise"]) assert(Number.isSafeInteger(row[key]));
    assert.equal(row.hi-row.lo,1);
    slider.value=String(i+1);
    slider.listen.input();
    assert.equal(by("lo").textContent,measured(row.lo));
    assert.equal(by("hi").textContent,measured(row.hi));
    assert.equal(by("rise").textContent,printInt(row.rise));
    assert.equal(by("trials").textContent,printInt(row.trials));
    assert.equal(by("row-a").textContent,row.key.split("").join(", "));
    assert.equal((by("row-a").textContent+by("row-b").textContent)
      .replace(/\D/g,"").split("").sort().join(""),"12345678");
    const dots=by("plot").children.filter(t=>t.tag==="circle");
    assert.equal(dots.length,35);
    assert.equal(dots.findIndex(c=>Number(c.attrs.r)>4),i);
    for (let k=1;k<35;k++)assert(Number(dots[k].attrs.cy)<Number(dots[k-1].attrs.cy));
  }
  for(const [id,expect] of [["worst",35],["small",2],["best",1]]) {
    by(id).listen.click();
    assert.equal(slider.value,String(expect));
    assert.equal(by(id).attrs["aria-pressed"],"true");
  }
  assert.equal(by("rise").textContent,"28,673");
  assert.equal(by("trials").textContent,"295,133");
  console.log("All 35 splits and the three shortcuts agree with the rational calculation.");
}

module.exports=async(page,width,noOverflow)=>{
  const get=id=>page.locator("#"+id);
  const content=async id=>(await get(id).textContent()).trim();
  assert.equal(await page.locator("h1").innerText(),
               await page.locator('meta[name="citation_title"]').getAttribute("content"));
  assert.equal(await content("rank"),"Rank 2 of 35");
  assert.equal(await content("rise"),"28,671");
  assert.equal(await content("trials"),"295,133");
  assert.equal(await page.locator("#plot circle").count(),35);
  await noOverflow();
  await get("best").click();
  assert.equal(await content("rise"),"28,673");
  assert.equal(await content("trials"),"295,133");
  assert.equal(await content("row-a"),"1, 3, 6, 7");
  await get("worst").click();
  assert.equal(await content("trials"),"2,567,633,152,660,503");
  await page.locator("details summary").click();
  await noOverflow();
  await get("item").press("Home");
  for(const [i,row] of rows.entries()) {
    if (i) await get("item").press("ArrowRight");
    assert.equal(await content("trials"),printInt(row.trials));
    assert.equal(await content("lo"),measured(row.lo));
    assert.equal(await content("hi"),measured(row.hi));
    assert.equal(await content("rank"),"Rank "+(i+1)+" of 35");
  }
  await get("small").click();
  assert.equal(await content("rank"),"Rank 2 of 35");
  await noOverflow();
  console.log(width,"px, 35 angular split prices, keyboard and all presets passed");
};

if(require.main===module)offline();
