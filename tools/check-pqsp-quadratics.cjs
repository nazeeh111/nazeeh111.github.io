"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

function arithmetic() {
  const html = fs.readFileSync(path.join(__dirname, "../research/pqsp-quadratics/index.html"), "utf8");
  const code = html.match(/<script id="probability-model">([\s\S]*?)<\/script>/)[1];
  const {atSignal, parameters, trace} = vm.runInNewContext(code + "\n;({atSignal, parameters, trace})");
  const close = (x,y) => assert(Math.abs(x-y)<3e-12, x + " vs " + y);
  for (const m of [2, 3]) {
    const model = parameters(m);
    const a = (1-model.r)/(1+model.r);
    const b = (1-model.s)/(1+model.s);
    const peak = (m*b-a)/(m+1);
    const monic = x => (x+a)**m*(x-b);
    const den = monic(1);
    close(model.K, m===2 ? 3.35530139760812 : 6.63923966206460);
    close(model.peak, peak);
    for (const x of [-1,peak,1]) {
      const p = atSignal(model,x);
      close(p.target,1);
      close(p.joint,1/(model.K*model.K));
    }
    for (const x of [-a,b]) close(atSignal(model,x).joint,0);
    for (let j=-1000; j<=1000; j++) {
      const x = j/1000;
      const p = atSignal(model,x);
      for (const t of Object.values(p)) assert(0 <= t && t <= 1+3e-12);
      close(p.first, ((x+a)*(x-b)/((1-a)*(1+b)))**2);
      close(p.second, ((x+a)/(1+a))**(2*(m-1)));
      close(p.target, (monic(x)/den)**2);
      close(p.target,p.joint*model.K**2);
    }
    for (const key of ["target","first","second"]) {
      const points = trace(model,key);
      assert.equal(points.split(" ").length,196);
      if (m===3) assert(html.includes('id="curve-'+key+'" points="'+points+'"'));
    }
  }
  console.log("Both exact costs, all three peaks, zeros, 4002 input checks and static plot data passed.");
}

async function browser(page, width, noOverflow) {
  await page.goto("/research/pqsp-quadratics/#peaks");
  const pdf = "/research/pqsp-quadratics/two.pdf";
  assert.equal(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content"),
               "https://nazeeh111.github.io" + pdf);
  assert.equal(await page.locator("h1").innerText(),
               await page.locator('meta[name="citation_title"]').getAttribute("content"));
  assert.equal(await page.getByRole("link",{name:"Read the preprint (PDF)"}).getAttribute("href"),pdf);
  await noOverflow();
  for (const [degree, rate] of [["Eight","2.27%"],["Six","8.88%"]]) {
    await page.getByRole("radio",{name:degree,exact:true}).check();
    for (const name of ["Left peak", "Middle peak", "Right peak"]) {
      await page.getByRole("button",{name,exact:true}).click();
      assert.equal(await page.locator("#target-readout").innerText(), "100.00%");
      assert.equal(await page.locator("#joint-readout").innerText(), rate);
    }
    await page.locator("#peak-input").fill("0");
    assert.equal(await page.locator("#x-readout").innerText(),"0.0000");
    await page.locator("#peak-input").press("ArrowRight");
    assert.equal(await page.locator("#x-readout").innerText(),"0.0010");
    await noOverflow();
  }
  if (process.env.PAPER_SCREENS) {
    await page.getByRole("radio",{name:"Eight"}).check();
    await page.getByRole("button",{name:"Middle peak"}).click();
    await page.locator("#peaks").screenshot({path:process.env.PAPER_SCREENS+"/pqsp-quadratics-"+width+".png"});
  }
  console.log(width, "px, both quadratic examples, all target peaks and keyboard input passed");
}

if (require.main === module) arithmetic();
module.exports = browser;
