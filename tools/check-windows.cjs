"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const article = path.join(__dirname, "../research/parallel-windows");
const assignment = require(path.join(article, "windows.js"));
const data = fs.readFileSync(path.join(article,"filters.js"), "utf8");
const filters = JSON.parse(data.match(/^const filters = (.*);$/m)[1]);
const fmt = v => v.toLocaleString("en-US");

// Numerical cross-check from rounded positions. check-windows.py verifies the
// continuous inequalities with rational bounds using the source certificates.
function logPeak(points) {
  const evaluate = t => points.reduce((v, {x,y}) =>
    v + Math.log(((t-x)**2+y*y)/(x*x+y*y)), 0);
  let max = 0, at = 0;
  for (let i=-100; i<=100; ++i) {
    const val = evaluate(i/100);
    if (val>max) { max = val; at = i/100; }
  }
  let l = Math.max(-1, at-.02), h = Math.min(1, at+.02);
  for (let j=0;j<45;j++) {
    const a=(l*2+h)/3, b=(l+2*h)/3;
    if (evaluate(a)<evaluate(b)) l=a;
    else h=b;
  }
  return Math.max(max, evaluate((l+h)/2));
}
function test() {
  let count = 0;
  assert.deepEqual(filters.map(f => f.degree), Array.from({length:11},(_,i)=>28+8*i));
  for (const f of filters) {
    const n=f.degree/4;
    assert.equal(f.centers.length,n);
    assert.equal(f.swaps.length,n);
    assert.equal(f.direct,73781);
    for (let j=0;j<n;j++) {
      const before=assignment(f,j,false), after=assignment(f,j,true);
      assert.equal(before.dots.length,2*n);
      assert.equal(before.cost,f.direct);
      assert(after.cost>before.cost);
      assert.equal(after.dots.filter(p=>p.selected).length,2);
      for (const [i,p] of before.dots.entries()) {
        const q=after.dots[i], d=f.best[p.j];
        assert.equal(q.x,p.x);
        assert.equal(q.y,p.y);
        assert.equal(q.first!==p.first,p.selected);
        assert.equal(p.first, d===2 || (Math.abs(d)===1 && d*p.x>0));
        assert(50*Math.abs(q.x)<114 && q.y>0 && q.y<3.5);
      }
      const a=after.dots.filter(p=>p.first), b=after.dots.filter(p=>!p.first);
      assert.equal(a.length,n);
      assert.equal(b.length,n);
      const estimate=73780*Math.exp(2*(logPeak(a)+logPeak(b)));
      assert(Math.abs(estimate-after.cost) <= 1+2e-7*after.cost);
      count++;
    }
  }
  assert.equal(count,187);
  console.log(count, "swaps, degrees, assignments and costs checked numerically");
}

async function browser(page,width,noOverflow) {
  if (width===320) test();
  const pdf="/research/parallel-windows/windows.pdf";
  assert.equal(await page.getByRole("link", {name:"Read the preprint (PDF)",exact:true}).getAttribute("href"),pdf);
  assert.equal(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content"),"https://nazeeh111.github.io"+pdf);
  assert.equal(await page.locator("h1").innerText(),await page.locator('meta[name="citation_title"]').getAttribute("content"));
  if (width===320) {
    const reply=await page.request.get(pdf);
    assert.equal(reply.status(),200);
    assert.deepEqual(await reply.body(),fs.readFileSync("."+pdf));
  }
  await page.locator("#demo").waitFor();
  assert.equal(await page.locator("#count").innerText(),"973,469,712,824,056");
  assert.equal(await page.locator("#runs").innerText(),"73,781");
  await page.getByRole("radio",{name:"After swap"}).check();
  assert.equal(await page.locator("#runs").innerText(),"76,149");
  for (const [i,f] of filters.entries()) {
    await page.locator("#degree").selectOption(String(f.degree));
    const result=await page.evaluate(() => {
      const slider=document.getElementById("index");
      const run=[];
      for (let j=1;j<=+slider.max;j++) {
        slider.value=String(j);
        slider.dispatchEvent(new Event("input",{bubbles:true}));
        run.push([document.getElementById("runs").textContent,
                  document.querySelectorAll("#points .one").length,
                  document.querySelectorAll("#points .two").length]);
      }
      return run;
    });
    assert.deepEqual(result,f.swaps.map(([,n])=>[fmt(n),f.degree/4,f.degree/4]));
    assert.equal(await page.locator("#count").innerText(),fmt(f.partitions));
    assert.equal(await page.locator("#checks").innerText(),String(f.survivors));
    assert.equal(await page.locator("#proof").getAttribute("href"),
      await page.locator("#all tbody tr").nth(i).locator("a").getAttribute("href"));
    if (i===0 || i===10) await noOverflow();
  }
  await page.locator("#index").press("Home");
  assert.equal(await page.locator("#which").innerText(),"1 of 27");
  await page.locator("#index").press("ArrowRight");
  assert.equal(await page.locator("#runs").innerText(),"79,386");
  if (process.env.PAPER_SCREENS) {
    await page.locator("#demo").screenshot({path:process.env.PAPER_SCREENS+"/windows-"+width+".png"});
  }
  await page.getByRole("radio",{name:"Best split"}).check();
  assert.equal(await page.locator("#runs").innerText(),"73,781");
  await page.locator("#swap summary").click();
  assert.equal(await page.locator("#all tbody tr:visible").count(),11);
  await noOverflow();
  console.log(width, "px, all eleven Gaussian assignments, swaps and proof links passed");
}
if (require.main === module) test();
module.exports = browser;
