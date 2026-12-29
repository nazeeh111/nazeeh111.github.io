"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const folder = path.join(__dirname,"../research/parallel-mismatch");
const source = fs.readFileSync(path.join(folder,"data.js"),"utf8");
const {rows, copies, changes} = JSON.parse(source.match(/^const signedCounts = (.*);$/m)[1]);
const format = n => n.toLocaleString("en-US")+" trials";

function numerical() {
  assert.equal(rows.length,9);
  function split(p,d,s) {
    assert.equal(s.length,9);
    for (const sign of [-1,1]) {
      const counts = s.map(v => (p+sign*v)/2);
      assert(counts.every(n=>Number.isInteger(n)&&n>=0));
      assert.equal(counts.reduce((x,y)=>x+y,0),(9*p+sign*d)/2);
    }
  }
  function runs(k,n) {
    assert.equal(Math.ceil(73780*k**4),n);
  }
  for (const [i,[p,a,b,n,m]] of rows.entries()) {
    assert.equal(p,2977+2*i);
    assert.equal(a<b,p<=2983);
    assert.equal(n<m,p<=2983);
    for (const s of copies) split(p,1,s);
    runs(a/1e12,n);
    runs(b/1e12,m);
  }
  assert.equal(rows[4][3]-rows[4][4],3);
  for (const [d,k,n,s] of changes) {
    split(101,d,s);
    runs(k/1e9,n);
  }
  assert.deepEqual(changes.map(([d,,n])=>[d,n]),[[1,11593180],[3,1196151]]);
  console.log("All nine comparisons, degree sums and displayed trial counts passed.");
}

async function inspect(page,width,noOverflow) {
  numerical();
  const id = name=>page.locator("#"+name);
  const url = "/research/parallel-mismatch/mismatch.pdf";
  await id("interactive").waitFor();
  assert.equal(await page.locator("h1").innerText(),await page.locator('meta[name="citation_title"]').getAttribute("content"));
  assert.equal(await page.getByRole("link",{name:"Read the preprint (PDF)",exact:true}).getAttribute("href"),url);
  assert.equal(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content"),"https://nazeeh111.github.io"+url);
  if (width===320) {
    const reply=await page.request.get(url);
    assert.equal(reply.status(),200);
    assert.deepEqual(await reply.body(),fs.readFileSync(path.join(folder,"mismatch.pdf")));
  }
  assert.equal(await id("readout").innerText(),"2985");
  await id("prev").click();
  assert.match(await id("verdict").innerText(),/^Split A wins at 2983/);
  await id("power").press("Home");
  assert(await id("prev").isDisabled());
  for (const [i,[p,a,b,n,m]] of rows.entries()) {
    if (i) await id("next").click();
    assert.equal(await id("readout").innerText(),String(p));
    const letter = a<b ? "A" : "B";
    assert((await id("verdict").innerText()).startsWith("Split "+letter+" wins at "+p+"."));
    assert.equal(await page.locator("#bars .current text").textContent(),String(p));
    assert.equal(await id("cost-a").textContent(),(a/1e12).toFixed(9));
    assert.equal(await id("cost-b").textContent(),(b/1e12).toFixed(9));
    assert.equal(await id("trials-a").textContent(),format(n));
    assert.equal(await id("trials-b").textContent(),format(m));
    await noOverflow();
    if (p===2985 && process.env.PAPER_SCREENS) {
      await id("interactive").screenshot({path:process.env.PAPER_SCREENS+"/mismatch-"+width+".png"});
    }
  }
  assert(await id("next").isDisabled());
  await page.locator("summary").click();
  await noOverflow();
  for (const i of [0,1,0]) {
    const button=id(i?"loose":"tight");
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"),"true");
    const [,cost,n,s]=changes[i];
    assert.equal(await id("load-cost").textContent(),"K = "+(cost/1e9).toFixed(6));
    assert.equal(await id("load-runs").textContent(),format(n));
    assert.deepEqual(await page.locator("#load-positions span").allTextContents(),s.map(v=>v<0?"−"+(-v):"+"+v));
    await noOverflow();
  }
}
if (require.main===module) numerical();
module.exports=inspect;
