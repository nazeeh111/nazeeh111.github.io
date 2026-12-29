"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname,"../research");
const text = rel => fs.readFileSync(path.join(root,rel),"utf8");
const directory = name => "parallel-" + name + "/";
const application = text("filter-prices.js");
const numbers = values => values.map(value=>value.toLocaleString("en-US"));

function trial(name) {
  const mesh = name === "mesh", d = directory(name);
  const source = text(d + "index.html");
  const data = JSON.parse(text(d + "data.js").split(" = ")[1].split(";")[0]);
  const ids = new Map();
  function element() {
    const handlers = new Map();
    const inside = new Map();
    return {
      children: [], style: {setProperty(k,v) {this[k] = v;}},
      add(node) {this.children.push(node);},
      addEventListener(type,fn) {handlers.set(type,fn);},
      change() {handlers.get("change")();},
      querySelector(s) {
        if (!inside.has(s)) inside.set(s,element());
        return inside.get(s);
      },
      setAttribute(k,v) {this[k] = v;},
      replaceChildren(...nodes) {this.children=nodes;},
    };
  }
  for (const match of source.matchAll(/ id="([^"]+)"/g)) {
    assert(!ids.has(match[1]));
    ids.set(match[1],element());
  }
  const el = id => ids.get(id);
  const staticValues = [...source.split('<ol id="measurements">')[1].split("</ol>")[0]
                          .matchAll(/<strong>([^<]+)<\/strong>/g)].map(m=>m[1]);
  const bars = staticValues.map(element);
  el("measurements").children = bars;
  const modes = [{checked:true},{checked:false}];
  const document = {getElementById:el, querySelectorAll:()=>modes,
                    createElementNS:(ns,tag)=>Object.assign(element(),{tag})};
  if (mesh) el("budget").value="4";
  const context = vm.createContext({document,Option:function Option(label,key) {this.value=key;}});
  vm.runInContext(text(d + "data.js") + "\n" + application,context,{timeout:5000});
  const read = () => bars.map(b=>b.querySelector("strong").textContent);
  assert.deepEqual(read(),staticValues);
  assert.equal(el("case").children.length,mesh?21:11);
  for (const row of data.rows) {
    for (const m of [0,1]) {
      el("case").value = row.key;
      modes[m].checked=true;
      modes[1-m].checked=false;
      el("settings").change();
      const expected = numbers(row.results[m]).map((s,i)=> !mesh && i?"≥ "+s:s);
      assert.deepEqual(read(),expected);
      assert.equal(el("degree").textContent,row.b.toLocaleString("en-US"));
      const d = Math.ceil(Math.log10(Math.max(...row.results[m])));
      bars.forEach((bar,i)=>{
        const pct = parseFloat(bar.querySelector(".bar").style.width);
        assert(Math.abs(10**(pct*d/100)/row.results[m][i]-1) < 1e-9);
      });
      if (mesh) assert.equal(el("bias").textContent,row.bias);
      else {
        assert.equal(el("outcome").textContent.startsWith("Neither"),row.results[m][1]<=row.results[m][0]);
        assert.equal(el("outcome").textContent.startsWith("Only"),row.results[m][1]>row.results[m][0]&&row.results[m][2]<=row.results[m][0]);
        assert.deepEqual([el("fold").textContent,el("appendix").textContent],numbers(row.upper));
      }
    }
  }
  if (mesh) for (const n of [3,4]) {
    el("budget").value=String(n);
    el("budget").change();
    const p=data.paths[n-3];
    const angles=[0,...p.indices.map(i=>data.points[i][0]).sort((a,b)=>a-b),Math.PI];
    const gaps=angles.slice(1).map((x,i)=>x-angles[i]);
    const g=Math.max(...gaps,...p.indices.map(i=>data.points[i][1]));
    assert(Math.abs(g-Number(p.hi))<1e-7);
    assert.equal(el("space").textContent,p.lo+" to "+p.hi);
    assert.equal(el("geometry").children.filter(z=>z.tag==="rect").length,2*n);
  }
  console.log(name,data.rows.length,"rows in both modes passed");
}

async function inspect(page,width,noOverflow,name) {
  trial(name);
  const mesh=name==="mesh";
  const pdf="/research/"+directory(name)+name+".pdf";
  const loc = s=>page.locator(s);
  await loc("#settings").waitFor();
  assert.equal(await loc("h1").innerText(),await loc('meta[name="citation_title"]').getAttribute("content"));
  assert.equal(await page.getByRole("link",{name:"Read the preprint (PDF)",exact:true}).getAttribute("href"),pdf);
  assert.equal(await loc("#case option").count(),mesh?21:11);
  const read=()=>loc("#measurements strong").allTextContents();
  assert.deepEqual(await read(),mesh?["73,780","8,182,269","295,120","78,610,681","52"]:["73,780","≥ 28,881,610","≥ 2,972,116"]);
  await noOverflow();
  await loc("#settings input").nth(1).check();
  assert.deepEqual(await read(),mesh?["3,022,080","335,151,409","12,088,320","3,219,948,017","2,126"]:["4,301","≥ 462,700","≥ 95,109"]);
  await loc("#case").selectOption(mesh?"256-1024":"64");
  await noOverflow();
  if (mesh) {
    await loc("#budget").selectOption("3");
    assert.equal(await loc("#geometry rect").count(),6);
    assert.match(await loc("#space").textContent(),/^0\.93137/);
    await loc("#budget").selectOption("4");
    assert.equal(await loc("#geometry rect").count(),8);
  } else {
    assert.match(await loc("#outcome").textContent(),/^Neither/);
    await loc("#case").selectOption("192");
    assert.match(await loc("#outcome").textContent(),/^Only/);
  }
  await noOverflow();
  console.log(width,name,"filter controls checked");
}

if (require.main === module) for (const n of ["mesh","waves"]) trial(n);
module.exports = inspect;
