"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const pageDir = name => path.join(__dirname, "../research/parallel-"+name);
function read(name) {
  const data = fs.readFileSync(path.join(pageDir(name),"data.js"),"utf8");
  return JSON.parse(data.match(/^const cases = (.*);$/m)[1]);
}

function numerical() {
  const powers=read("powers");
  assert.equal(powers.length,15);
  const [a,b]=[Math.cos(Math.PI/8),Math.cos(3*Math.PI/8)];
  const price = p => 1+2/((p-1)*2**p)+4*(7-(-1)**((p-1)/2)*p/(p-1))/4**p;
  for (const [i,[p,x,v,n,words]] of powers.entries()) {
    assert.equal(p,3+2*i);
    const f = t => 8**p*(t-a)**(p+1)*(t-b)**(p-3)*(t+b)**(p+3)*(t+a)**(p-1);
    assert(Math.abs(v-f(x))<1e-7);
    for (let j=-8000;j<=8000;j++) assert(f(j/8000)<v+1e-7);
    assert.equal(Math.ceil(73780*f(x)**4),n);
    assert.equal(n<85142057,p>=17);
    assert.equal(Math.ceil(73780*(p===3?33/13:p===5?1073/1024:price(p))**2),words);
  }
  const sets = read("spread");
  assert.deepEqual(sets.map(row=>row[2].length),[1,3,13]);
  for (const [,count,pins] of sets) {
    assert(count>0);
    for (const [j,[m,l,r,x]] of pins.entries()) {
      assert(-1<=l && r<=1 && l<=x && x<=r && l<=m && m<=r);
      if (j) assert(l>pins[j-1][2]);
      assert.equal(pins.filter(([a])=>l<=a&&a<=r).length,1);
    }
  }
  console.log("15 peaks, trial counts and 17 distinct witness intervals checked.");
}

async function inspect(page,width,noOverflow,name) {
  const url="/research/parallel-"+name+"/"+name+".pdf";
  await page.locator("#demo").waitFor();
  assert.equal(await page.locator("h1").innerText(),await page.locator('meta[name="citation_title"]').getAttribute("content"));
  assert.equal(await page.getByRole("link",{name:"Read the preprint (PDF)",exact:true}).getAttribute("href"),url);
  assert.equal(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content"),"https://nazeeh111.github.io"+url);
  if (width===320) {
    const reply=await page.request.get(url);
    assert.equal(reply.status(),200);
    assert.deepEqual(await reply.body(),fs.readFileSync(path.join(pageDir(name),name+".pdf")));
  }
  const table=read(name);
  const screen=async suffix=>{
    if(process.env.PAPER_SCREENS) await page.locator("#demo").screenshot({
      path:process.env.PAPER_SCREENS+"/"+name+suffix+"-"+width+".png"
    });
  };
  if (name==="powers") {
    assert.equal(await page.locator("#power").inputValue(),"15");
    await page.locator("#next").click();
    assert.match(await page.locator("#verdict").innerText(),/Triangular wins at power 17 by 4,612,967 trials/);
    await screen("-17");
    await page.locator("#prev").click();
    assert.match(await page.locator("#verdict").innerText(),/Balanced wins at power 15/);
    await page.locator("#power").press("Home");
    await screen("-3");
    assert(await page.locator("#prev").isDisabled());
    for (const [p,,cost,n] of table) {
      assert.equal(await page.locator("#p").innerText(),String(p));
      assert.equal(await page.locator("#tk").innerText(),cost.toFixed(6));
      assert.equal(await page.locator("#tr").innerText(),n.toLocaleString("en-US")+" trials");
      assert.equal(await page.locator("#samples circle").count(),5);
      assert((await page.locator("#proof").getAttribute("href")).endsWith("/t4-"+p+".proof.json"));
      assert.equal(await page.evaluate(()=>document.getElementById("curve").getAttribute("d").includes("NaN")),false);
      if(p===3||p===31) await noOverflow();
      if (p<31) await page.locator("#power").press("ArrowRight");
    }
    assert(await page.locator("#next").isDisabled());
  } else {
    assert.equal(await page.locator("#filter").inputValue(),"1");
    await screen("-3");
    for(const [i,[key,,pts]] of table.entries()) {
      await page.locator("#filter").selectOption(String(i));
      assert((await page.locator("#proof").getAttribute("href")).endsWith("/"+key+".json"));
      assert.equal(await page.locator("#witness g").count(),pts.length);
      assert.equal(await page.locator("#pins rect").count(),pts.length);
      const states=await page.evaluate(()=>{
        const box=document.getElementById("remove");
        return Array.from(box.options,option=>{
          box.value=option.value;
          box.dispatchEvent(new Event("change"));
          return [document.querySelectorAll(".miss").length,document.querySelectorAll("#pins rect").length];
        });
      });
      assert.deepEqual(states,[[0,pts.length],...pts.map(()=>[1,pts.length-1])]);
      if (pts.length===13) await screen("-13");
      await noOverflow();
    }
    await page.locator("#remove").selectOption("-1");
    assert.equal(await page.locator(".miss").count(),0);
    const family = page.locator("#family");
    for (const [i, [p,a,fraction,id]] of [
      [1,Math.E,"372/439","chebyshev"], [2,Math.sqrt(Math.E),"1","one"],
      [2,Math.E,"372/439","chebyshev"], [1,3.3,"3/4","three-quarters"],
      [1,3.45,"3/4","three-quarters"]
    ].entries()) {
      await family.selectOption(String(i));
      assert.equal(await page.locator("#fraction-value").innerText(),fraction);
      const b = Math.max(1,a/Math.exp(1/p));
      const cost = p===2 ? "1" : (1+2*(1+Math.sqrt(b+1))/b).toFixed(6);
      assert.equal(await page.locator("#direct-cost").innerText(),cost);
      const curve = await page.locator("#response-line").getAttribute("d");
      const v = curve.slice(1).split("L").map(q=>q.split(",").map(Number));
      assert.equal(v.length,1601);
      const heights = v.map(q=>q[1]);
      assert(Math.abs(Math.max(...heights)-(99-87*(1-1/(b*b))**p)) < .00051);
      assert.equal(Math.min(...heights),12);
      assert((await page.locator("#chain-proof").getAttribute("href")).endsWith("/"+id+".json"));
      await noOverflow();
    }
  }
  await page.locator("details summary").click();
  assert.equal(await page.locator("#all tbody tr:visible").count(),table.length);
  await noOverflow();
  console.log(width,name,"metadata, interaction and table OK");
}

if(require.main===module) numerical();
module.exports=inspect;
