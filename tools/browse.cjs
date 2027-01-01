// Exercise the actual static pages. Requires Chrome and playwright-core for testing only.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");
require("./check-tournament.cjs");
require("./check-ranking.cjs");

async function run(browser) {
  const baseURL = process.argv[2] || "http://127.0.0.1:8000";
  const faults = [];
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({
      baseURL, viewport: { width, height: 900 },
      colorScheme: width === 390 || width === 1440 ? "dark" : "light",
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5000);
    page.on("pageerror", error => faults.push(error.message));
    const papers = page.locator(".paper:visible");
    await page.goto(width === 390 ? "/research/" : "/");
    const total = await papers.count();
    assert(total > 0);
    const noOverflow = async () =>
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
             "Horizontal overflow at " + width + " on " + page.url());
    await noOverflow();
    await require("./check-map-page.cjs")(page, width, noOverflow);
    // Each choice starts again from the original tournament.
    await page.goto("/research/adams-tournaments/");
    const four = page.locator("#four-choices button");
    assert.equal(await four.count(), 6);
    const testGames = require("../research/adams-tournaments/flip.js");
    for (const [i,j] of testGames.arcs(testGames.matches.four)) {
      const btn = page.locator('#four-choices button[value="'+i+j+'"]');
      await btn.click();
      const size = testGames.compare(testGames.matches.four,i,j).after.length;
      assert.equal(await btn.getAttribute("aria-pressed"),"true");
      assert.equal(await page.locator("#boards .draw:nth-child(2) b").innerText(), size+(size===1?" cycle":" cycles"));
      assert.equal(await page.locator("#boards .ink-move").count(),2);
    }
    assert.equal(await page.locator("#eight-choice option").count(),28);
    for (const [i,j] of testGames.arcs(testGames.matches.eight)) {
      await page.selectOption("#eight-choice",""+i+j);
      const result = testGames.compare(testGames.matches.eight,i,j);
      assert.equal(await page.locator(".scores div:nth-child(2) strong").innerText(),String(result.after.length));
      assert.deepEqual((await page.locator("#breakdown tbody tr td:nth-child(3)").allInnerTexts()).map(Number),result.newCounts);
    }
    await page.locator('#presets button[value="15"]').click();
    assert.equal(await page.inputValue("#eight-choice"),"15");
    assert.equal(await page.locator(".scores div:last-child strong").innerText(),"114 fewer");
    const levelData = require("../research/adams-tournaments/profiles.js");
    for (const size of ["11","15"]) {
      await page.selectOption("#profile-size", size);
      const group=levelData.profiles[size];
      assert.equal(await page.locator("#profile-game option").count(),group.games.length);
      assert.equal(await page.inputValue("#profile-game"),"0");
      assert.equal(await page.locator("#profile-result b").innerText(),size==="11"?"16 more":"1,817,191 more");
      await noOverflow();
      await page.locator("#profile-presets button").last().click();
      assert.equal(await page.locator("#profile-result .cycle-sum span").last().innerText(),size==="11"?"5,893":"51,056,193");
      await page.locator("#profile-presets button").first().click();
      assert.equal(await page.inputValue("#profile-game"),"0");
      const profilesRead = await page.locator("#profile-game").evaluate(node => {
        const all=[];
        for (const option of node.options) {
          node.value=option.value;
          node.dispatchEvent(new Event("change"));
          const total=document.querySelector("#profile-result .cycle-sum span:last-of-type");
          const parse=el=>Number(el.textContent.replaceAll(",",""));
          all.push([parse(total),...[...document.querySelectorAll("#profile-numbers tr td:last-child")].map(parse)]);
        }
        return all;
      });
      assert.deepEqual(profilesRead,group.games.map(x=>[x.total,...x.after]));
      await page.locator("#lengths summary").first().click();
      await noOverflow();
      await page.locator("#lengths summary").first().click();
    }
    await page.selectOption("#profile-size", "11");
    const preview = page.locator("#rank-result .rank-effect");
    assert.equal(await preview.innerText(),"0.046% more");
    assert.equal(await page.locator("#rank-arc option").count(),903);
    await page.locator('#rank-try [value="31"]').click();
    assert.equal(await preview.innerText(),"0.002% fewer");
    await page.locator('#rank-try [value="32"]').click();
    assert.equal(await preview.innerText(),"0.003% more");
    await page.locator('#rank-try [value="43"]').click();
    await noOverflow();
    const ranking=require("../research/adams-tournaments/ranking.js");
    await page.locator("#rank-group").click();
    assert.equal(await page.inputValue("#rank-event"),"R16");
    assert.equal(await page.locator("#rank-arc option:checked").textContent(),"8 → 9");
    assert.equal((await page.locator(".rank-ledger dd").last().innerText()).replaceAll(",",""),"165676828");
    assert.equal(await page.locator("#groups img").evaluate(img=>img.naturalWidth),720);
    await noOverflow();
    for(const key of ["P43-","R16","B18","B27","P17","C17","W15","W11","P43+"]) {
      const g=ranking.openCase(key);
      await page.selectOption("#rank-event",key);
      assert.equal(await page.locator("#rank-arc option").count(),g.games.length);
      const all=ranking.range(g,"through",g.n);
      assert.equal(await page.inputValue("#rank-arc"),String(all.most));
      if(key==="P43-")assert.equal(await preview.innerText(),"1.687% fewer");
      await page.locator('#rank-actions [value="best"]').click();
      assert.equal(await page.inputValue("#rank-arc"),String(all.best));
      await page.locator('#rank-actions [value="most"]').click();
      assert.equal(await page.inputValue("#rank-arc"),String(all.most));
      await page.selectOption("#rank-arc",String(g.games.length-1));
      const numeric=await page.locator(".rank-ledger dd").allTextContents();
      assert.equal(numeric.at(-1).replaceAll(",",""),String(all.scores.at(-1).after));
      await noOverflow();
    }
    await page.selectOption("#rank-mode","exact");
    await page.locator("#rank-stop").press("Home");
    await page.selectOption("#rank-arc","0");
    assert.equal(await page.inputValue("#rank-stop"),"3");
    assert.equal(await page.locator(".rank-difference b").innerText(),"1 fewer");
    await page.selectOption("#rank-mode","from");
    assert.equal(await preview.innerText(),"0.046% more");
    await page.locator('#rank-try [value="43"]').click();
    await noOverflow();
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      fs.mkdirSync(process.env.PAPER_SCREENS, { recursive: true });
      await page.locator('#four-choices button[value="12"]').click();
      await page.locator('#presets button[value="24"]').click();
      for (const name of ["four","eight","lengths","ranking","groups","local","proof"]) {
        await page.locator("#"+name).screenshot({path:process.env.PAPER_SCREENS+"/adam-"+name+"-"+width+".png"});
      }
    }
    await page.goto(width === 390 ? "/research/" : "/");
    if (process.env.PAPER_SCREENS) {
      await page.screenshot({ path: process.env.PAPER_SCREENS + "/" + width + ".png" });
    }
    const query = page.getByRole("searchbox");
    await page.keyboard.press("Tab");
    assert(await query.evaluate(el => el === document.activeElement));
    await query.fill("Golay 164");
    assert.equal(await papers.count(), 1);
    assert.equal(await papers.getAttribute("id"), "golay-lengths");
    await papers.locator("h3 a").click();
    await page.waitForURL("**/research/golay-lengths/");
    await noOverflow();
    const title = await page.locator('meta[name="citation_title"]').getAttribute("content");
    assert.equal(await page.locator("h1").innerText(), title);
    const pdf = page.getByRole("link", { name: "Read the paper (PDF)", exact: true });
    const href = new URL(await pdf.getAttribute("href"), page.url());
    assert.equal(new URL(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content")).pathname,
                 href.pathname);
    const response = await page.request.get(href.href);
    assert.equal(response.status(), 200);
    assert.equal((await response.body()).subarray(0, 5).toString(), "%PDF-");
    if (process.env.PAPER_SCREENS) {
      await page.screenshot({path: process.env.PAPER_SCREENS + "/golay-" + width + ".png"});
    }
    await page.locator('a[href="#exclusion-164"]').first().click();
    await page.waitForURL("**/golay-lengths/#exclusion-164");
    assert.match(await page.locator("#exclusion-164").innerText(), /164/);
    console.log(width, "px, Golay search, article, manuscript and length-164 link passed");
    await page.goto(width === 390 ? "/research/" : "/");
    // A triple is fixed before changing the input. Check both possible minima.
    await query.fill("real gtz");
    await page.locator("#real-gtz").getByRole("link", {name: "Try all twenty choices"}).click();
    await page.waitForURL("**/research/real-gtz/");
    await noOverflow();
    assert.equal(await page.getByRole("radio").count(), 20);
    assert.equal(await page.locator("#share").innerText(), "7/18");
    const showGTZWorst = page.getByRole("button", {name: "Show worst input"});
    await showGTZWorst.click();
    assert.equal(await page.locator("#share").innerText(), "1/6");
    assert.match(await page.locator("#arithmetic").innerText(), /1 [\+] 1 [\+] 5 = 7.*42/);
    assert.equal(await page.locator("#squares .keep").count(), 3);
    if (process.env.PAPER_SCREENS) {
      await page.screenshot({path: process.env.PAPER_SCREENS + "/gtz-" + width + ".png", fullPage:true});
    }
    await page.getByRole("radio", {name:"Rows 1, 4, 5", exact:true}).check();
    await showGTZWorst.click();
    assert.equal(await page.locator("#share").innerText(), "0");
    assert.equal(await page.locator("#guarantee").innerText(), "0");
    await page.getByRole("button", {name:"Set a, b, c to 1"}).click();
    for (const slider of await page.getByRole("slider").all()) await slider.press("ArrowLeft");
    assert.equal(await page.locator("#share").innerText(), "—");
    await page.locator("summary").first().click();
    await noOverflow();
    console.log(width, "px, real GTZ example, sharp and singular triples, keyboard and zero input passed");
    await page.goto(width === 390 ? "/research/" : "/");
    // Check the 69 parallel QSP studies and the separate illustrated guide.
    await query.fill("parallel qsp factorization");
    assert.equal(await papers.count(), 69);
    await page.locator("#parallel-qsp").getByRole("link", {name: "Pair the roots"}).click();
    await page.waitForURL("**/research/parallel-qsp/#experiment");
    assert.equal(await page.locator("h1").innerText(),
                 await page.locator('meta[name="citation_title"]').getAttribute("content"));
    const articlePDF = page.getByRole("link", {name: "Read the preprint (PDF)", exact: true});
    const qspPath = await articlePDF.getAttribute("href");
    assert.equal(qspPath, "/research/parallel-qsp/direct.pdf");
    assert.equal(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content"),
                 "https://nazeeh111.github.io" + qspPath);
    if (width === 320) {
      const paperResponse = await page.request.get(new URL(qspPath, page.url()).href);
      assert.equal(paperResponse.status(), 200);
      assert.deepEqual(await paperResponse.body(), fs.readFileSync(__dirname + "/.." + qspPath));
    }
    assert.equal(await page.locator("#factor").innerText(), "5.8284");
    for (const [name, value, depth, slots] of [
      ["By sign", "56.6098", "4", "A, A, B, B"],
      ["Alternate", "11.2840", "4", "A, B, A, B"],
      ["Opposites", "5.8284", "2", "A, B, B, A"],
    ]) {
      await page.getByRole("radio", {name, exact: true}).check();
      assert.equal(await page.locator("#factor").innerText(), value);
      assert.equal(await page.locator("#split-depth").innerText(), depth);
      assert((await page.locator("#plot-desc").textContent()).includes(slots));
      assert.equal(await page.locator("#locations circle").count(), 2);
      assert.equal(await page.locator("#locations rect").count(), 2);
      await noOverflow();
    }
    for (const [name, depth, direct, signed, copies] of [
      ["2", "6", "9,986", "11,254", "19,972"],
      ["4", "3", "10,810", "12,979", "43,240"],
      ["6", "2", "104,871", "27,143", "629,226"],
      ["8", "2", "10,854,536,640", "196,536", "86,836,293,120"],
    ]) {
      await page.getByRole("radio", {name, exact: true}).check();
      assert.equal(await page.locator("#direct-depth").innerText(), depth);
      assert.equal(await page.locator("#direct-runs").innerText(), direct);
      assert.equal(await page.locator("#basis-runs").innerText(), signed);
      assert((await page.locator("#comparison").innerText()).includes(copies));
      await noOverflow();
    }
    console.log(width, "px, parallel QSP search, article, three allocations and four widths passed");
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(), "parallel qsp factorization");
    await page.locator("#parallel-bounds").getByRole("link", {name: "Follow nine tests"}).click();
    await page.waitForURL("**/research/parallel-bounds/#certificate");
    assert.equal(await page.locator("h1").innerText(),
                 await page.locator('meta[name="citation_title"]').getAttribute("content"));
    const secondPath = "/research/parallel-bounds/endpoints.pdf";
    assert.equal(await articlePDF.getAttribute("href"), secondPath);
    assert.equal(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content"),
                 "https://nazeeh111.github.io" + secondPath);
    if (width === 320) {
      const reply = await page.request.get(secondPath);
      assert.equal(reply.status(), 200);
      assert.deepEqual(await reply.body(), fs.readFileSync("." + secondPath));
    }
    assert.equal(await page.locator("#remaining").innerText(), "24,395");
    await page.locator("#earlier").click();
    assert.equal(await page.locator("#index").innerText(), "2");
    await page.locator("#probe").press("Home");
    assert(await page.locator("#earlier").isDisabled());
    const counts = [352716,175493,164200,24395,10411,835,29,4,2,1];
    for (const [step, left] of counts.entries()) {
      if (step) await page.locator("#later").click();
      assert.equal(await page.locator("#remaining").innerText(), left.toLocaleString("en-US"));
      const removed = step ? counts[step - 1] - left : 0;
      assert.equal(await page.locator("#removed").innerText(), removed.toLocaleString("en-US"));
      assert.equal(await page.locator("#chosen").getAttribute("cy"),
                   await page.locator("#markers circle").nth(step).getAttribute("cy"));
      await noOverflow();
    }
    assert(await page.locator("#later").isDisabled());
    assert.match(await page.locator("#reading").innerText(), /One split remains/);
    await page.locator("#certificate summary").click();
    assert.equal(await page.locator("#counts tbody tr:visible").count(), counts.length);
    await noOverflow();
    console.log(width, "px, certificate counts, step controls, paper and table passed");
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(), "parallel qsp factorization");
    await page.locator("#parallel-counts").getByRole("link", {name: "Narrow the filter"}).click();
    await page.waitForURL("**/research/parallel-counts/#passband");
    const bandPath = "/research/parallel-counts/quantitative.pdf";
    assert.equal(await articlePDF.getAttribute("href"), bandPath);
    assert.equal(await page.locator("h1").innerText(),
                 await page.locator('meta[name="citation_title"]').getAttribute("content"));
    assert.equal(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content"),
                 "https://nazeeh111.github.io" + bandPath);
    if (width === 320) {
      const reply = await page.request.get(bandPath);
      assert.equal(reply.status(), 200);
      assert.deepEqual(await reply.body(), fs.readFileSync("." + bandPath));
    }
    await page.locator("#interactive").waitFor();
    assert.equal(await page.locator("#direct").innerText(), "83,775");
    await page.locator("#case").press("Home");
    assert.match(await page.locator("#result").innerText(), /too low/);
    for (let i = 1; i < 6; ++i) {
      await page.locator("#case").press("ArrowRight");
      assert.match(await page.locator("#result").innerText(), /below the lower bound/);
      await noOverflow();
    }
    assert.equal(await page.locator("#columns").innerText(),
                 "750,000,000,000,000,003,000,000,000,000,000,003");
    assert.equal(await page.locator("#proof-size").innerText(), "1,247");
    await page.locator("#zoom").check();
    assert.match(await page.locator("#axis").textContent(), /Offset/);
    assert(!/NaN|Infinity/.test(await page.locator("#response").getAttribute("d")));
    await page.locator("#passband summary").click();
    assert.equal(await page.locator("#passband tbody tr:visible").count(), 6);
    await noOverflow();
    console.log(width, "px, passband powers, exact integer counts, plot and paper passed");
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(), "parallel qsp factorization");
    await page.locator("#parallel-energy").getByRole("link", {name: "Compare the peaks"}).click();
    await page.waitForURL("**/research/parallel-energy/#comparison");
    const energyPath = "/research/parallel-energy/energy.pdf";
    assert.equal(await articlePDF.getAttribute("href"), energyPath);
    assert.equal(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content"),
                 "https://nazeeh111.github.io" + energyPath);
    assert.equal(await page.locator("h1").innerText(),
                 await page.locator('meta[name="citation_title"]').getAttribute("content"));
    await page.locator("#explorer").waitFor();
    assert.equal(await page.locator("#trial-d").innerText(), "33,368,626");
    if (width === 320) {
      const reply = await page.request.get(energyPath);
      assert.equal(reply.status(), 200);
      assert.deepEqual(await reply.body(), fs.readFileSync("." + energyPath));
    }
    const select = page.locator("#selection");
    for (let index=0; index<13; ++index) {
      await select.selectOption({index});
      const row = page.locator("#filters tbody tr").nth(index);
      assert.equal(await page.locator("#trial-d").innerText(), await row.locator("td").first().textContent());
      assert.equal(await page.locator("#trial-w").innerText(), await row.locator("td").last().textContent());
      assert.equal(await page.locator("#proof").getAttribute("href"),await row.locator("a").getAttribute("href"));
      for (const shape of ["target","product","fcurve","gcurve"]) {
        const points = await page.locator("#"+shape).getAttribute("d");
        assert(points.startsWith("M") && !/NaN|Infinity/.test(points));
      }
      await noOverflow();
    }
    assert.equal(await page.locator("#degree").innerText(), "4,000,000,000,000,000,000");
    await select.selectOption("pure");
    await page.locator("#signal").press("End");
    assert.equal(await page.locator("#rval").innerText(), "1.0000");
    assert.equal(await page.locator("#pval").innerText(), "1.0000");
    await page.locator("#show-factors").uncheck();
    assert(!await page.locator("#fcurve").isVisible());
    await page.locator("#comparison summary").click();
    assert.equal(await page.locator("#filters tbody tr:visible").count(),13);
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      await select.selectOption("lifted-notch");
      await page.locator("#show-factors").check();
      await page.locator("#explorer").screenshot({path: process.env.PAPER_SCREENS + "/quartics-" + width + ".png"});
    }
    console.log(width, "px, all quartic filters, costs, cursor, table and PDF passed");
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(), "parallel qsp factorization");
    await page.locator("#parallel-stability").getByRole("link", {name: "Move the roots"}).click();
    await page.waitForURL("**/research/parallel-stability/#roots");
    const stabilityPath = "/research/parallel-stability/stability.pdf";
    assert.equal(await articlePDF.getAttribute("href"), stabilityPath);
    assert.equal(await page.locator('meta[name="citation_pdf_url"]').getAttribute("content"),
                 "https://nazeeh111.github.io" + stabilityPath);
    assert.equal(await page.locator("h1").innerText(),
                 await page.locator('meta[name="citation_title"]').getAttribute("content"));
    await page.locator("#explore").waitFor();
    assert.equal(await page.locator("#direct").innerText(), "75,549,672");
    if (width === 320) {
      const reply = await page.request.get(stabilityPath);
      assert.equal(reply.status(), 200);
      assert.deepEqual(await reply.body(), fs.readFileSync("." + stabilityPath));
    }
    const order5 = page.locator("#order");
    for (let i=0; i<8; ++i) {
      await order5.selectOption({index:i});
      for (let j=0; j<3; ++j) {
        await page.locator('input[name="radius"]').nth(j).check();
        const row = page.locator("#records tbody tr").nth(3*i+j);
        assert.equal(await page.locator("#direct").innerText(), await row.locator("td").nth(1).textContent());
        assert.equal(await page.locator("#signed").innerText(), await row.locator("td").nth(2).textContent());
        assert.equal(await page.locator("#evidence").getAttribute("href"),await row.locator("a").getAttribute("href"));
        assert.equal(await page.locator("#dots path").count(), 2);
      }
    }
    assert.equal(await page.locator("#direct").innerText(), "73,780");
    assert.equal(await page.locator("#amplitude").innerText(), "1");
    assert.match(await page.locator("#change").innerText(), /83,609/);
    await page.locator("#index").press("End");
    assert.match(await page.locator("#assignment").innerText(), /Second factor/);
    assert.equal(await page.locator("#num").innerText(), "4,096");
    await noOverflow();
    await page.locator("#roots summary").click();
    assert.equal(await page.locator("#records tbody tr:visible").count(), 24);
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      await page.locator("#explore").screenshot({path: process.env.PAPER_SCREENS + "/roots-" + width + ".png"});
    }
    console.log(width, "px, all 24 root assignments, trial prices, slider, table and PDF passed");
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(), "parallel qsp factorization");
    await page.locator("#parallel-windows").getByRole("link", {name: "Swap two roots"}).click();
    await page.waitForURL("**/research/parallel-windows/#swap");
    await require("./check-windows.cjs")(page, width, noOverflow);
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(), "parallel qsp factorization");
    for (const [name, action, hash] of [["powers","Change the power","switch"],["spread","Remove a marker","markers"]]) {
      await page.locator("#parallel-"+name).getByRole("link",{name:action}).click();
      await page.waitForURL("**/research/parallel-"+name+"/#"+hash);
      await require("./check-factors.cjs")(page,width,noOverflow,name);
      await page.goBack();
      await query.waitFor();
      assert.equal(await query.inputValue(),"parallel qsp factorization");
    }
    await page.locator("#parallel-mismatch").getByRole("link",{name:"Compare nine roots"}).click();
    await page.waitForURL("**/research/parallel-mismatch/#switch");
    await require("./check-mismatch.cjs")(page,width,noOverflow);
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(),"parallel qsp factorization");
    for (const [name,action] of [["waves","Compare cosine filters"],["mesh","Compare Gaussian filters"]]) {
      await page.locator("#parallel-"+name).getByRole("link",{name:action}).click();
      await page.waitForURL("**/research/parallel-"+name+"/#compare");
      await require("./check-filter-prices.cjs")(page,width,noOverflow,name);
      await page.goBack();
      await query.waitFor();
      assert.equal(await query.inputValue(),"parallel qsp factorization");
    }
    await page.locator("#parallel-packets").getByRole("link", {name: "Move one root"}).click();
    await page.waitForURL("**/research/parallel-packets/#experiment");
    await require("./check-root-transfer.cjs")(page, width, noOverflow);
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(), "parallel qsp factorization");
    await page.locator("#parallel-circles").getByRole("link", {name:"Compare four heat filters"}).click();
    await page.waitForURL("**/research/parallel-circles/#experiment");
    await require("./check-circles.cjs")(page,width,noOverflow);
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(),"parallel qsp factorization");
    await page.locator("#parallel-lift").getByRole("link", {name:"Compare 16 heat filters"}).click();
    await page.waitForURL("**/research/parallel-lift/#experiment");
    await require("./check-lift.cjs")(page,width,noOverflow);
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(),"parallel qsp factorization");
    await page.locator("#parallel-angles").getByRole("link", {name:"Compare 35 splits"}).click();
    await page.waitForURL("**/research/parallel-angles/#experiment");
    await require("./check-angles.cjs")(page,width,noOverflow);
    await page.goBack();
    await query.waitFor();
    assert.equal(await query.inputValue(),"parallel qsp factorization");
    await query.fill("latin imbalance");
    assert.equal(await papers.count(), 1);
    await query.fill("zzzxq");
    assert.equal(await papers.count(), 0);
    assert.equal(await page.getByRole("status").innerText(), "No results");
    await query.press("Escape");
    assert.equal(await papers.count(), total);
    assert(await query.evaluate(el => el === document.activeElement));
    await query.fill("adam tournament");
    assert.equal(await papers.getAttribute("id"), "adams-tournaments");
    await page.getByText("Browse by subject", { exact: true }).click();
    await page.getByRole("navigation", { name: "Subjects" }).getByText("Quantum information").click();
    assert.equal(await papers.count(), total);
    await query.fill("avoid 43531");
    assert.equal(await papers.getAttribute("id"), "state-avoidance");
    // A pending anchor event can arrive after the reader has started a
    // new search. Reproduce that event order explicitly on every viewport.
    await page.evaluate(() => window.dispatchEvent(new HashChangeEvent("hashchange")));
    assert.equal(await query.inputValue(), "avoid 43531");
    assert.equal(await papers.count(), 1);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", {persisted: true})));
    assert.equal(await query.inputValue(), "avoid 43531");
    await papers.getByRole("link", {name: "Try a word"}).press("Enter");
    await page.waitForURL("**/state-avoidance/#experiment");
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("#query")?.value === "avoid 43531");
    assert.equal(await papers.count(), 1);
    await page.evaluate(() => { location.hash = "#topic-graph-theory"; });
    await page.locator("#topic-graph-theory").waitFor({state: "visible"});
    assert.equal(await papers.count(), total);
    await query.fill("avoid 43531");
    await papers.getByRole("link", {name: "Try a word"}).press("Enter");
    await page.waitForURL("**/state-avoidance/#experiment");
    const verdict = page.getByRole("status");
    const rows = page.locator("#steps tr");
    const runs = page.getByLabel("Clocks before each gate");
    const shorten = page.getByRole("button", {name: "Load shorter example"});
    const check = page.getByRole("button", {name: "Check word"});
    await shorten.waitFor();
    assert.equal(await verdict.innerText(), "Avoids 0. 7 final states.");
    assert.equal(await rows.count(), 9);
    await noOverflow();
    await shorten.press("Enter");
    assert.match(await verdict.innerText(), /38 starts\. First failing start 32/);
    assert.equal(await rows.last().locator("td").last().innerText(), "38");
    assert(await shorten.evaluate(el => el === document.activeElement));
    await page.getByText("Final states", {exact: true}).press("Space");
    assert.equal(await page.locator("#image").innerText(), "0 · 1 · 275 · 501 · 505 · 509 · 10241");
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      await page.locator("#lab").screenshot({path: process.env.PAPER_SCREENS + "/trace-" + width + ".png"});
    }
    await runs.fill("12 -3");
    assert(!await rows.last().isVisible());
    await check.press("Enter");
    assert.equal(await runs.getAttribute("aria-invalid"), "true");
    assert(await runs.evaluate(el => el === document.activeElement));
    await runs.fill("999999 0");
    await check.press("Enter");
    assert.equal(await rows.count(), 2);
    await noOverflow();
    await page.getByRole("button", {name: "Restore example"}).press("Enter");
    assert.equal(await verdict.innerText(), "Avoids 0. 7 final states.");
    console.log(width, "px, 20,481 starts, one-clock edit, failure recovery and focus passed");
    await page.goto("/research/");
    await query.fill("cqc qutrit");
    assert.equal(await papers.getAttribute("id"), "cqc-proof");
    await papers.getByRole("link", {name: "Explore the proof map"}).click();
    await page.waitForURL("**/research/cqc-2x3/#cover");
    const map = page.locator("#cover");
    await map.locator("#cover-reader").waitFor();
    const worked = page.locator("#worked-example");
    const coherence = worked.getByRole("slider", {name: "Coherence s"});
    await coherence.waitFor();
    assert.equal(await worked.locator("#worked-gap").textContent(), "0.09544");
    await worked.getByRole("button", {name: "Classical record", exact: true}).click();
    assert.equal(await worked.locator("#worked-gap").textContent(), "0");
    assert.equal(await worked.locator("#worked-cell-0").textContent(), "1/6");
    assert(await coherence.evaluate(el => el === document.activeElement));
    await worked.getByRole("button", {name: "Pure state", exact: true}).click();
    assert.equal(await worked.locator("#worked-cell-3").textContent(), "0");
    assert.match(await worked.locator("#worked-note").textContent(), /Five eigenvalues/);
    await page.getByRole("button", {name: "Figure 1 example", exact: true}).click();
    await coherence.press("ArrowLeft");
    assert.equal(await coherence.getAttribute("aria-valuetext"), "0.49");
    assert.equal(await worked.locator("#worked-cell-1").textContent(), "151/1200");
    await noOverflow();
    await coherence.press("ArrowRight");
    assert.equal(await worked.locator("#worked-second").textContent(), "0.09328");
    assert.equal(await worked.locator("#worked-gap").textContent(), "0.09544");
    console.log(width, "px, Figure 1 tables, keyboard and all three states passed");
    const choice = page.locator("#basis-choice");
    const firstView = choice.locator("#tilt-rotated");
    const secondView = choice.locator("#tilt-aligned");
    async function checkBasis(shown, hidden, gap) {
      assert(await shown.isVisible());
      assert(await hidden.isHidden());
      assert.equal(await shown.locator("dd").last().textContent(), gap);
      assert(await choice.locator("label").first().evaluate(el => el.getBoundingClientRect().height >= 44));
      assert(await shown.evaluate(el => [el, ...el.querySelectorAll("table, th, td, dl, dd")]
        .every(n => n.scrollWidth <= n.clientWidth + 1)));
      await noOverflow();
    }
    await checkBasis(firstView, secondView, "0.02433 bits");
    await choice.locator('label[for="tilt-on"]').click();
    await checkBasis(secondView, firstView, "0 bits");
    await choice.locator("#tilt-on").press("ArrowLeft");
    assert(await choice.locator("#tilt-off").isChecked());
    await checkBasis(firstView, secondView, "0.02433 bits");
    if (process.env.PAPER_SCREENS) {
      await choice.screenshot({path: process.env.PAPER_SCREENS + "/basis-choice-" + width + ".png"});
    }
    await choice.locator("#tilt-off").press("ArrowRight");
    await checkBasis(secondView, firstView, "0 bits");
    console.log(width, "px, two bases, strict gap, equality and keyboard passed");
    const signalExperiment = page.locator("#two-signals");
    const firstSignal = signalExperiment.getByRole("slider", { name: "First signal", exact: true });
    const secondSignal = signalExperiment.getByRole("slider", { name: "Second signal", exact: true });
    const compareSignals = async (rank, bits, gap) => {
      assert.equal(await signalExperiment.locator("#signal-rank").textContent(), rank);
      assert.equal(await signalExperiment.locator("#signal-quantum").textContent(), bits);
      assert.equal(await signalExperiment.locator("#signal-gap").textContent(), gap);
      assert.equal(await signalExperiment.locator("td").count(), 12);
      assert(await signalExperiment.evaluate(el => [el, ...el.querySelectorAll("table, td, th, dl, dd")]
        .every(n => n.scrollWidth <= n.clientWidth + 1)));
      await noOverflow();
    };
    await firstSignal.waitFor();
    assert.equal(await secondSignal.getAttribute("aria-valuetext"), "−100%");
    await compareSignals("2", "0.65787", "0.53427");
    const fixedProbabilities = await signalExperiment.locator("td").allTextContents();
    await signalExperiment.getByRole("button", {name:"Matching signs", exact:true}).click();
    await compareSignals("2", "0.37864", "0.25504");
    assert(await firstSignal.evaluate(el => document.activeElement === el));
    await firstSignal.press("ArrowLeft");
    assert.equal(await signalExperiment.locator("#signal-rank").textContent(), "3");
    assert.equal(await firstSignal.getAttribute("aria-valuetext"), "+99%");
    await signalExperiment.getByRole("button", {name:"Center", exact:true}).click();
    await compareSignals("4", "0.21454", "0.09093");
    assert.equal(await signalExperiment.locator("#signal-point").getAttribute("cy"), "180");
    await firstSignal.press("End");
    await secondSignal.press("Home");
    await compareSignals("2", "0.65787", "0.53427");
    assert.deepEqual(await signalExperiment.locator("td").allTextContents(), fixedProbabilities);
    if (process.env.PAPER_SCREENS) {
      await signalExperiment.screenshot({path: process.env.PAPER_SCREENS + "/two-signals-" + width + ".png"});
    }
    console.log(width, "px, same twelve probabilities, all three ranks and keyboard controls passed");
    const purity = page.locator("#purity");
    const eigen = purity.getByRole("slider");
    await eigen.waitFor();
    assert.equal(await purity.locator("#cover-p").textContent(), "0.58000000");
    await purity.getByRole("button", {name:"Just inside"}).click();
    assert(await eigen.evaluate(el => el === document.activeElement));
    assert.match(await purity.locator("#cover-verdict").textContent(), /^Within/);
    assert.equal(await eigen.getAttribute("aria-valuetext"), "0.7236");
    await eigen.press("ArrowRight");
    assert.match(await purity.locator("#cover-verdict").textContent(), /^Above/);
    await eigen.press("End");
    assert.match(await purity.locator("#cover-verdict").textContent(), /product/);
    await eigen.press("Home");
    assert.equal(await purity.locator("#cover-p").textContent(), "0.50000000");
    await purity.getByRole("button", {name:"Example", exact:true}).click();
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      await purity.screenshot({path: process.env.PAPER_SCREENS + "/purity-" + width + ".png"});
    }
    console.log(width, "px, both sides of the exact purity limit and degenerate inputs passed");
    const cutoffs = page.locator("#cutoffs");
    const cutoffSlider = cutoffs.getByRole("slider", {name: "Step", exact: true});
    await cutoffSlider.waitFor();
    const cutoffStatus = cutoffs.locator("#cover-cutoff-result");
    assert.equal(await cutoffSlider.getAttribute("aria-valuetext"), "1 of 13");
    assert.match(await cutoffStatus.textContent(), /exactly 67 of/);
    await cutoffs.getByRole("button", {name: "Raise x"}).click();
    assert.equal(await cutoffs.locator("#cover-bound-x").textContent(), "0.02000001");
    assert.match(await cutoffStatus.textContent(), /rectangle 998,/);
    assert(await cutoffs.locator("#cover-omitted").isVisible());
    await cutoffs.getByRole("button", {name: "Raise z"}).press("Space");
    assert.match(await cutoffStatus.textContent(), /rectangle 993,/);
    await cutoffSlider.press("End");
    assert.equal(await cutoffSlider.getAttribute("aria-valuetext"), "13 of 13");
    assert.equal(await cutoffs.locator("#cover-bound-x").textContent(), "0.31749999");
    assert.equal(await cutoffs.locator("#cover-bound-z").textContent(), "0.32666666");
    assert.match(await cutoffStatus.textContent(), /exactly 164 of/);
    assert(await cutoffs.locator("#cover-omitted").isHidden());
    await cutoffs.getByRole("button", {name: "Raise z"}).click();
    assert.match(await cutoffStatus.textContent(), /rectangle 123,/);
    await cutoffs.getByRole("button", {name: "Raise x"}).click();
    assert.match(await cutoffStatus.textContent(), /rectangle 130,/);
    await cutoffs.getByRole("button", {name: "At the limit"}).click();
    assert.match(await cutoffStatus.textContent(), /exactly 164 of/);
    await cutoffSlider.press("Home");
    for (let step = 1; step < 7; step++) await cutoffSlider.press("ArrowRight");
    assert.match(await cutoffStatus.textContent(), /exactly 150 of/);
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      await cutoffs.screenshot({path: process.env.PAPER_SCREENS + "/cutoffs-" + width + ".png"});
    }
    console.log(width, "px, bias limits, closed endpoints, keyboard and omitted corners passed");
    const near = page.locator("#near-equality");
    const nearStrength = near.getByRole("slider", {name:"Signal strength",exact:true});
    await nearStrength.waitFor();
    assert.equal(await nearStrength.getAttribute("aria-valuetext"), "1/6");
    assert.equal(await near.locator("#near-gap").textContent(), "21.09");
    await near.getByRole("button", {name:"Zero",exact:true}).click();
    assert.equal(await near.locator("#near-gap").textContent(), "0");
    await nearStrength.press("ArrowRight");
    assert.equal(await nearStrength.getAttribute("aria-valuetext"), "1/192");
    await near.getByRole("button", {name:"Full signal",exact:true}).click();
    assert.equal(await near.locator("#near-gap").textContent(), "363.2");
    await near.getByRole("button", {name:"Quarter",exact:true}).click();
    assert.equal(await near.locator("#near-gap").textContent(), "1.296");
    await near.getByRole("button", {name:"Half",exact:true}).click();
    assert.equal(await near.locator("#near-lower").textContent(), "0.10092");
    assert.equal(await near.locator("#near-higher").textContent(), "0.12715");
    await noOverflow();
    console.log(width,"px, near-equality plot and keyboard steps passed");
    const radiusPanel = page.locator("#biased-readout");
    const shareInput = radiusPanel.locator("#limit-share");
    await shareInput.waitFor();
    assert.equal(await shareInput.getAttribute("aria-valuetext"), "25.0%");
    assert.equal(await radiusPanel.locator("#limit-best").textContent(), "0.5487576");
    if (process.env.PAPER_SCREENS) {
      await radiusPanel.screenshot({path: process.env.PAPER_SCREENS + "/biased-readout-" + width + ".png"});
    }
    await shareInput.press("End");
    assert.match(await radiusPanel.locator("#limit-summary").textContent(), /equal biases.*100\.0%/);
    await radiusPanel.getByRole("button", {name:"0.9999",exact:true}).click();
    assert(await shareInput.evaluate(el => document.activeElement === el));
    assert.match(await radiusPanel.locator("#limit-summary").textContent(), /one fair readout/);
    assert.equal(await radiusPanel.locator("#limit-peak").getAttribute("cx"), "8");
    await shareInput.press("Home");
    assert.match(await radiusPanel.locator("#limit-summary").textContent(), /100\.0%/);
    await noOverflow();
    await radiusPanel.getByRole("button", {name:"0.999",exact:true}).click();
    assert.equal(await radiusPanel.locator("#limit-peak").getAttribute("cx"), "492");
    await shareInput.press("ArrowRight");
    assert.equal(await shareInput.getAttribute("aria-valuetext"), "0.1%");
    await noOverflow();
    console.log(width,"px, biased readout, endpoint switch and keyboard controls passed");
    const detectors = page.locator("#qubit-detectors");
    const rareInput = detectors.getByRole("slider", {name:"Frequency of 1",exact:true});
    const momentInput = detectors.getByRole("slider", {name:"Sensitivity d",exact:true});
    await rareInput.waitFor();
    assert.equal(await rareInput.getAttribute("aria-valuetext"), "1 in 32");
    assert.equal(await detectors.locator("#detector-retained").textContent(), "58.5%");
    await detectors.getByRole("button", {name:"Very rare",exact:true}).click();
    assert.equal(await detectors.locator("#detector-other").textContent(), "8.8%");
    assert.equal(await detectors.locator("#detector-retained").textContent(), "64.1%");
    assert(await rareInput.evaluate(el => document.activeElement === el));
    await noOverflow();
    await momentInput.press("Home");
    assert.equal(await detectors.locator("#detector-retained").textContent(), "0.0%");
    await momentInput.press("End");
    assert.equal(await detectors.locator("#detector-other").textContent(), "100.0%");
    await detectors.getByRole("button", {name:"Equal chances",exact:true}).click();
    assert.equal(await momentInput.getAttribute("aria-valuetext"), "0.50");
    assert.equal(await detectors.locator("#detector-retained").textContent(), "45.9%");
    await rareInput.press("ArrowRight");
    assert.equal(await rareInput.getAttribute("aria-valuetext"), "1 in 4");
    await noOverflow();
    console.log(width,"px, detector comparison and keyboard steps passed");
    const columns = page.locator("#three-columns");
    const third = columns.getByRole("slider", {name:"Third score",exact:true});
    await third.waitFor();
    assert.equal(await third.getAttribute("aria-valuetext"), "0.30");
    assert.equal(await columns.locator("#column-distance").textContent(), "0.80");
    await columns.getByRole("button", {name:"Outside the pair",exact:true}).click();
    assert.equal(await columns.locator("#column-distance").textContent(), "1.50");
    await columns.getByRole("button", {name:"Coinciding scores",exact:true}).click();
    assert.equal(await columns.locator("#column-distance").textContent(), "1.00");
    await columns.getByRole("button", {name:"Midpoint",exact:true}).click();
    assert.equal(await columns.locator("#column-distance").textContent(), "0.50");
    assert(await third.evaluate(el => el === document.activeElement));
    await third.press("ArrowLeft");
    assert.equal(await columns.locator("#column-chosen").getAttribute("cx"), "302");
    assert.equal(await third.getAttribute("aria-valuetext"), "−0.01");
    await third.press("ArrowRight");
    await third.press("ArrowRight");
    assert.equal(await columns.locator("#column-chosen").getAttribute("cx"), "122");
    assert.equal(await columns.locator("#column-distance").textContent(), "0.51");
    await noOverflow();
    console.log(width,"px, three-column diagram and keyboard steps passed");
    const fixed = page.locator("#fixed-tables");
    const fixedWeight = fixed.getByRole("slider", {name: "Weight of the entangled state"});
    await fixedWeight.waitFor();
    assert.equal(await fixed.locator("#fixed-gap").textContent(), "1.13562");
    await fixed.getByRole("button", {name: "Product", exact: true}).click();
    assert.equal(await fixed.locator("#fixed-rank").textContent(), "1");
    assert.equal(await fixed.locator("#fixed-gap").textContent(), "0");
    assert.equal(await fixed.locator("#fixed-joint").textContent(), "0");
    await fixedWeight.press("ArrowRight");
    assert.equal(await fixedWeight.getAttribute("aria-valuetext"), "1%");
    assert.equal(await fixed.locator("#fixed-rank").textContent(), "2");
    await fixed.getByRole("button", {name: "Entangled", exact: true}).click();
    assert.equal(await fixed.locator("#fixed-rank").textContent(), "1");
    assert.equal(await fixed.locator("#fixed-gap").textContent(), "1.96533");
    assert.equal(await fixed.locator("#fixed-gap-point").getAttribute("cx"), "406");
    await fixed.getByRole("button", {name: "Equal mixture"}).click();
    assert.equal(await fixed.locator("#fixed-joint").textContent(), "1.00000");
    assert.equal(await fixed.locator("#fixed-rank").textContent(), "2");
    await noOverflow();
    console.log(width, "px, fixed-table gaps and keyboard controls passed");
    const mapA = map.locator("#cover-a");
    const proofName = map.locator("#cover-title");
    const point = map.locator("#cover-dot");
    assert.match(await map.locator("#cover-certificate").textContent(), /B05, rectangle 100/);
    assert.match(await map.locator("#cover-rate").textContent(), /1\.09 × 10⁻¹⁵/);
    assert.equal(await point.getAttribute("cx"), String(32 + 192 * 940 / 2000));
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      await map.screenshot({path: process.env.PAPER_SCREENS + "/cover-" + width + ".png"});
    }
    await map.locator("#cover-corner").click();
    const rowsAtPoint = map.locator("#cover-verified");
    assert(await rowsAtPoint.isVisible());
    assert.match(await rowsAtPoint.textContent(), /rows 1280, 1281, 1296, 1297 here/);
    await noOverflow();
    await mapA.press("ArrowRight");
    assert.match(await rowsAtPoint.textContent(), /rows 1296, 1297 here/);
    await map.locator("#cover-b").press("ArrowLeft");
    assert.match(await rowsAtPoint.textContent(), /row 1296 here/);
    await mapA.press("End");
    assert(!await rowsAtPoint.isVisible());
    console.log(width, "px, four certified rows, shared edge and keyboard steps passed");
    await map.locator("#cover-pure").click();
    assert.match(await proofName.textContent(), /Pure qubit/);
    assert(await mapA.evaluate(el => el === document.activeElement));
    await mapA.press("ArrowRight");
    assert.match(await proofName.textContent(), /No compatible/);
    await mapA.press("Home");
    assert.match(await proofName.textContent(), /fair readout/);
    await map.locator("#cover-tail").click();
    assert.match(await map.locator("#cover-certificate").textContent(), /T02, rectangle 61/);
    await map.locator("#cover-tangent").click();
    assert.match(await proofName.textContent(), /Supporting plane/);
    assert.equal(await map.locator("#cover-box").getAttribute("visibility"), "hidden");
    await map.locator("#cover-middle").click();
    await noOverflow();
    console.log(width, "px, CQC proof map and sharp boundary tests passed");
    await page.goto("/research/");
    await query.fill("fixed qubit marginal");
    assert.equal(await papers.getAttribute("id"), "cqc-2x3");
    await papers.getByRole("link", {name: "Compare the gaps"}).click();
    await page.waitForURL("**/research/cqc-2x3/#experiment");
    const strength = page.locator("#strength");
    const gap = page.locator("#actual");
    assert.equal(await gap.textContent(), "0.00171047 bit");
    assert.equal(await page.locator("#bound").textContent(), "−0.00002061 bit");
    await noOverflow();
    await strength.press("Home");
    assert.equal(await gap.textContent(), "0 bit");
    await page.getByRole("button", {name: "return to 0.20"}).click();
    assert.equal(await gap.textContent(), "0.00171047 bit");
    assert(await strength.evaluate(el => el === document.activeElement));
    await noOverflow();
    console.log(width, "px, complementary correlations, product and rank-four state passed");
    await page.goto("/research/");
    await query.fill("bias threshold complementary");
    assert.equal(await papers.getAttribute("id"), "bias-threshold");
    await papers.getByRole("link", {name: "Try the bias test"}).click();
    await page.waitForURL("**/research/cqc-2x3/#biases");
    const biasX = page.locator("#prob-x"), message = page.locator("#bias-note");
    assert.equal(await page.locator("#bias-sum").textContent(), "1.20");
    assert.match(await message.textContent(), /1\/40,000/);
    await noOverflow();
    await biasX.press("ArrowLeft");
    assert.equal(await page.locator("#bias-sum").textContent(), "1.18");
    assert.match(await message.textContent(), /inconclusive/);
    await biasX.press("Home");
    assert.match(await message.textContent(), /Incompatible/);
    await page.getByRole("button", {name: "Restore 80% for both"}).click();
    assert(await biasX.evaluate(el => el === document.activeElement));
    assert.equal(await page.locator("#bias-point").getAttribute("cx"), "60");
    assert.equal(await page.locator("#bias-point").getAttribute("cy"), "40");
    await noOverflow();
    await page.getByRole("button", {name: "Try 55% for both"}).click();
    assert.match(await message.textContent(), /45% and 55%/);
    assert.equal(await page.locator("#bias-point").getAttribute("cx"), "10");
    assert.equal(await page.locator("#bias-point").getAttribute("cy"), "90");
    await biasX.press("ArrowRight");
    assert.match(await message.textContent(), /40% and 60%/);
    await page.getByRole("button", {name: "Try 60% for both"}).click();
    assert(await biasX.evaluate(el => el === document.activeElement));
    assert.equal(await page.locator("#bias-point").getAttribute("cx"), "20");
    assert.equal(await page.locator("#bias-point").getAttribute("cy"), "80");
    assert.match(await message.textContent(), /40% and 60%/);
    await biasX.press("ArrowRight");
    assert.match(await message.textContent(), /inconclusive/);
    await noOverflow();
    console.log(width, "px, both squares, threshold, invalid pair and reset passed");
    await page.goto("/research/");
    await query.fill("complementary pure marginal");
    assert.equal(await papers.getAttribute("id"),"pure-marginal");
    await papers.getByRole("link",{name:"Compare five states",exact:true}).click();
    await page.waitForURL("**/research/cqc-2x3/#purification");
    const liftPanel = page.locator("#purification");
    const liftSize = liftPanel.locator("#lift-size"), liftShare = liftPanel.locator("#lift-share");
    const liftStatus = liftPanel.locator("#lift-status");
    for (const [k,expected] of ["0.371250915","0.257285185","0.198642052","0.094926422","0.009035394"].entries()) {
      await liftPanel.getByRole("button",{name:"State "+(k+1),exact:true}).click();
      assert.equal(await liftPanel.locator("#lift-gap").textContent(),expected);
      assert.equal(await liftPanel.locator("#lift-rank").textContent(),k ? "6":"2");
      assert((await liftStatus.textContent()).startsWith("Row "+(k+1)+" "));
      assert(await liftSize.evaluate(el=>el===document.activeElement));
    }
    await liftSize.press("Home");
    assert.match(await liftStatus.textContent(),/product state/);
    assert.equal(await liftPanel.locator("#lift-gap").textContent(),"0.000000000");
    await liftShare.press("End");
    await liftSize.press("End");
    assert.match(await liftStatus.textContent(),/inconclusive/);
    await noOverflow();
    await page.goto("/research/");
    await query.fill("joint spectral qubit");
    assert.equal(await papers.getAttribute("id"),"joint-spectral");
    await papers.getByRole("link",{name:"Vary the joint spectrum",exact:true}).click();
    await page.waitForURL("**/research/cqc-2x3/#joint");
    const tail=page.locator("#joint"), mass=tail.locator("#tail-mass");
    const amount=tail.locator("#tail-setting"), tailResult=tail.locator("#tail-result");
    assert.equal(await tail.locator("#tail-gap").textContent(),"0.2078416");
    assert.equal(await tail.locator("#tail-rank").textContent(),"2");
    await amount.press("End");
    assert.equal(await tail.locator("#tail-gap").textContent(),"0.2164566");
    await tail.getByRole("button",{name:"Try 4%",exact:true}).click();
    assert.equal(await tail.locator("#tail-rank").textContent(),"6");
    assert.equal(await tail.locator("#tail-threshold").textContent(),"1.4982922");
    await tail.getByRole("button",{name:"Try 7%",exact:true}).click();
    assert.equal(await tail.locator("#tail-lower").textContent(),"0.0176650");
    assert.match(await tailResult.textContent(),/positive gap/);
    await tail.getByRole("button",{name:"Try 12%",exact:true}).click();
    assert.match(await tailResult.textContent(),/inconclusive/);
    assert(await mass.evaluate(el=>el===document.activeElement));
    await mass.press("End");
    assert.equal(await tail.locator("#tail-gap").textContent(),"0.0911470");
    await tail.getByRole("button",{name:"First example",exact:true}).click();
    assert.equal(await amount.inputValue(),"0");
    assert.equal(await mass.inputValue(),"0");
    await noOverflow();
    await page.goto("/research/");
    await query.fill("binary mixing qutrit");
    assert.equal(await papers.getAttribute("id"), "binary-mixing");
    await papers.getByRole("link", {name:"Vary the mixture",exact:true}).click();
    await page.waitForURL("**/research/cqc-2x3/#mixing");
    const mixPanel=page.locator("#mixing"), mixState=mixPanel.locator("#mix-result");
    const mixPhase=mixPanel.locator("#mix-phase"), mixProb=mixPanel.locator("#mix-weight");
    assert.equal(await mixPanel.locator("#mix-lower").textContent(),"0.000815830");
    assert.equal(await mixPanel.locator("#mix-gap").textContent(),"0.038867448");
    assert.equal(await mixPanel.locator("#mix-cost").textContent(),"0.773932877");
    await mixPhase.press("End");
    assert.match(await mixState.textContent(),/at most 0.79/);
    await mixPanel.getByRole("button",{name:"Set phase to zero",exact:true}).click();
    assert.match(await mixState.textContent(),/inconclusive/);
    assert(await mixPhase.evaluate(el=>el===document.activeElement));
    await mixPanel.getByRole("button",{name:"Try 95% on the plane",exact:true}).click();
    assert.match(await mixState.textContent(),/particular qubit/);
    assert(await mixProb.evaluate(el=>el===document.activeElement));
    await mixProb.press("Home");
    assert.match(await mixState.textContent(),/at most 0.79/);
    await mixPanel.getByRole("button",{name:"Restore mixture",exact:true}).click();
    assert.equal(await mixProb.inputValue(),"40");
    assert.equal(await mixPhase.inputValue(),"20");
    await noOverflow();
    await page.goto("/research/");
    await query.fill("odd trial functions");
    assert.equal(await papers.getAttribute("id"), "odd-trials");
    await papers.getByRole("link", {name:"Test two means",exact:true}).click();
    await page.waitForURL("**/research/cqc-2x3/#odd");
    const trial = page.locator("#odd");
    const oddX = trial.locator("#odd-x"), oddZ = trial.locator("#odd-z");
    const outcome = trial.locator("#odd-result");
    assert.match(await outcome.textContent(), /small square/);
    await trial.locator("#odd-band").click();
    assert.match(await outcome.textContent(), /band test/);
    assert.equal(await trial.locator("#odd-average").textContent(), "0.47800");
    assert(await oddX.evaluate(el => el === document.activeElement));
    await oddX.press("ArrowLeft");
    assert.match(await outcome.textContent(), /inconclusive/);
    await trial.locator("#odd-large").click();
    assert.equal(await trial.locator("#odd-z-prob").textContent(), "99.975%");
    await oddZ.press("End");
    assert.match(await outcome.textContent(), /Impossible/);
    await oddX.press("Home");
    assert.match(await outcome.textContent(), /pure/);
    await trial.locator("#odd-open").click();
    assert.match(await outcome.textContent(), /inconclusive/);
    await noOverflow();
    await page.goto("/research/");
    await query.fill("fourth trace qutrit");
    assert.equal(await papers.getAttribute("id"), "fourth-power");
    await papers.getByRole("link", {name:"Explore the trace bound", exact:true}).click();
    await page.waitForURL("**/research/cqc-2x3/#trace");
    const trace = page.locator("#trace");
    const traceMean = trace.locator("#trace-mean");
    const traceGap = trace.locator("#trace-gap");
    assert.equal(await traceGap.textContent(), "0.004896435");
    await trace.locator("#trace-swap").click();
    assert.equal(await traceGap.textContent(), "0.011255448");
    await trace.locator("#trace-upper-pair").click();
    assert.equal(await traceGap.textContent(), "0.012194390");
    assert(await traceMean.evaluate(el => el === document.activeElement));
    await trace.locator("#trace-swap").click();
    assert.equal(await traceGap.textContent(), "0.005519626");
    await trace.locator("#trace-between").click();
    const traceLower = trace.locator("#trace-lower");
    assert.equal(await traceLower.textContent(), "0.000000200");
    assert.match(await trace.locator("#trace-result").textContent(), /full band/);
    await traceMean.press("Home");
    assert.equal(await traceMean.inputValue(), "580000");
    assert.equal(await traceLower.textContent(), "0.000000200");
    await traceMean.press("End");
    assert.equal(await traceLower.textContent(), "Outside range");
    assert.match(await trace.locator("#trace-result").textContent(), /outside the band/);
    await trace.locator("#trace-lower-pair").click();
    assert.match(await trace.locator("#trace-result").textContent(), /stronger bound.*every qutrit marginal/);
    assert.equal(await traceLower.textContent(), "0.000000990");
    assert.equal(await trace.locator("#trace-rank").textContent(), "4");
    await noOverflow();
    await page.goto("/research/");
    await query.fill("every qutrit plane");
    // The plane theorem and the binary mixing result both match.
    assert(await page.locator("#binary-mixing").isVisible());
    assert(await page.locator("#qutrit-planes").isVisible());
    await query.fill("rotate every qutrit plane");
    assert.equal(await papers.getAttribute("id"), "qutrit-planes");
    await papers.getByRole("link", {name: "Rotate the plane", exact:true}).click();
    await page.waitForURL("**/research/cqc-2x3/#plane");
    const planeTurn = page.locator("#plane-turn");
    const planeVerdict = page.locator("#plane-verdict");
    assert.equal(await page.locator("#plane-gap").textContent(), "0.000255716");
    assert.match(await planeVerdict.textContent(), /Both simpler/);
    await planeTurn.press("End");
    assert.match(await planeVerdict.textContent(), /already proves/);
    await page.locator("#plane-aligned").click();
    assert.equal(await page.locator("#plane-gap").textContent(), "0.000247315");
    await page.locator("#plane-turning").click();
    assert.equal(await page.locator("#plane-gap").textContent(), "0.003021411");
    await page.getByRole("button", {name: "Restore plane example", exact: true}).click();
    assert(await planeTurn.evaluate(el=>el===document.activeElement));
    assert.equal(await page.locator("#plane-lower").textContent(), "−0.000004809");
    await noOverflow();
    await page.goto("/research/");
    await query.fill("complex squares qutrit");
    assert.equal(await papers.getAttribute("id"), "complex-squares");
    await papers.getByRole("link", {name: "Compare the weights"}).click();
    await page.waitForURL("**/research/cqc-2x3/#square");
    const squareSlider = page.locator("#square-signal");
    const squareResult = page.locator("#square-result");
    assert.equal(await page.locator("#square-actual").textContent(), "0.062415385");
    await page.getByRole("button", {name: "Rank 6 example", exact: true}).click();
    assert(await squareSlider.evaluate(el => el === document.activeElement));
    assert.equal(await page.locator("#square-unequal").textContent(), "0.000214392");
    assert.match(await squareResult.textContent(), /positive lower/);
    await squareSlider.press("End");
    assert.match(await squareResult.textContent(), /inconclusive/);
    await page.getByRole("button", {name: "Try 0.80", exact: true}).click();
    assert.equal(await page.locator("#square-actual").textContent(), "0.183786136");
    await page.getByRole("button", {name: "Rank 4 example", exact: true}).click();
    assert.equal(await page.locator("#square-unequal").textContent(), "0.000121597");
    await noOverflow();
    await page.goto("/research/");
    await query.fill("weighted pauli swapping");
    assert.equal(await papers.getAttribute("id"), "weighted-information");
    await papers.getByRole("link", {name: "Vary the third axis signal"}).click();
    await page.waitForURL("**/research/cqc-2x3/#weighted");
    const yCoord = page.locator("#third-coordinate");
    const yStatus = page.locator("#weighted-result");
    assert.equal(await page.locator("#third-ratio").textContent(), "8.0444%");
    assert.equal(await page.locator("#weighted-gap").textContent(), "0.000373550");
    await page.getByRole("button", {name: "Set to zero", exact:true}).click();
    assert(await yCoord.evaluate(el => el === document.activeElement));
    assert.match(await yStatus.textContent(), /undecided/);
    await page.getByRole("button", {name: "Try 0.040", exact:true}).click();
    assert.match(await yStatus.textContent(), /combined bound/);
    await page.getByRole("button", {name: "Try 0.088", exact:true}).click();
    assert.match(await yStatus.textContent(), /8% threshold/);
    await yCoord.press("ArrowLeft");
    assert.match(await yStatus.textContent(), /combined bound/);
    await noOverflow();
    await page.goto("/research/");
    await query.fill("separated qutrit eigenvalues");
    assert.equal(await papers.getAttribute("id"), "separated-eigenvalues");
    await papers.getByRole("link", {name:"Test the eigenvalues"}).click();
    await page.waitForURL("**/research/cqc-2x3/#spectrum");
    const spectrum = page.locator("#spectrum");
    const spectrumVerdict = spectrum.locator("#spectrum-result");
    assert.match(await spectrumVerdict.textContent(), /0.008548/);
    await spectrum.getByRole("button", {name:"Rank 4", exact:true}).click();
    assert.match(await spectrumVerdict.textContent(), /0.008552/);
    await spectrum.getByRole("button", {name:"Try 4 parts", exact:true}).click();
    assert.match(await spectrumVerdict.textContent(), /third eigenvalue is too large/);
    const thirdWeight = spectrum.locator("#spectrum-tail");
    assert(await thirdWeight.evaluate(el => el === document.activeElement));
    await thirdWeight.press("ArrowLeft");
    assert.match(await spectrumVerdict.textContent(), /0.008548/);
    await spectrum.locator("#spectrum-share").press("ArrowLeft");
    assert.match(await spectrumVerdict.textContent(), /below 70%/);
    await thirdWeight.press("Home");
    assert.match(await spectrumVerdict.textContent(), /plane theorem/);
    await noOverflow();
    await page.goto("/research/");
    await query.fill("readout variance million");
    assert.equal(await papers.getAttribute("id"), "one-readout");
    await papers.getByRole("link", {name: "Try the variance test"}).click();
    await page.waitForURL("**/research/cqc-2x3/#one-readout");
    const amplitude = page.locator("#signal-size");
    const diagnosis = page.locator("#signal-result");
    assert.equal(await page.locator("#signal-ratio").textContent(), "1.27919");
    assert.equal(await page.locator("#signal-cutoff").textContent(), "2.37912");
    await page.getByRole("button", {name: "Try 54", exact:true}).click();
    assert(await amplitude.evaluate(el => el === document.activeElement));
    assert.match(await diagnosis.textContent(), /positive gap/);
    await amplitude.press("ArrowRight");
    assert.match(await diagnosis.textContent(), /undecided/);
    await page.getByRole("button", {name: "Paper example", exact:true}).click();
    assert.equal(await amplitude.inputValue(), "40");
    await noOverflow();
    await page.goto("/research/");
    await query.fill("qutrit purity probabilities");
    assert.equal(await papers.getAttribute("id"), "qutrit-marginal");
    await papers.getByRole("link", {name: "Mix the two examples"}).click();
    await page.waitForURL("**/research/cqc-2x3/#marginal");
    const mixInput = page.locator("#marginal-weight");
    const mixStatus = page.locator("#marginal-answer");
    assert.match(await mixStatus.textContent(), /pass the deviation test/);
    await mixInput.press("ArrowRight");
    assert.match(await mixStatus.textContent(), /Neither/);
    await page.getByRole("button", {name: "Rank four only"}).click();
    assert(await mixInput.evaluate(el => el === document.activeElement));
    assert.equal(await page.locator("#marginal-rank").textContent(), "4");
    assert.equal(await page.locator("#marginal-purity").textContent(), "0.500000");
    await page.getByRole("button", {name: "Rank six only"}).click();
    assert.match(await mixStatus.textContent(), /purity is at most/);
    await noOverflow();
    await page.goto("/research/");
    await query.fill("mixed moments qubit");
    assert.equal(await papers.getAttribute("id"), "mixed-moments");
    await papers.getByRole("link", {name: "See the rank-three example"}).click();
    await page.waitForURL("**/research/cqc-2x3/#moments");
    assert.equal(await page.locator("#moments strong").innerText(), "40% and 60%");
    await noOverflow();
    await page.goto("/research/");
    await query.fill("two fair qubit readouts");
    assert.equal(await papers.getAttribute("id"), "fair-readouts");
    await papers.getByRole("link", {name: "See the boundary example"}).click();
    await page.waitForURL("**/research/cqc-2x3/#central");
    assert.equal(await page.locator("#central strong").innerText(), "45% and 55%");
    await noOverflow();
    await page.goto("/research/");
    await query.fill("small conditional signals");
    assert.equal(await papers.getAttribute("id"), "conditional-signals");
    await papers.getByRole("link", {name: "Check the conditions"}).click();
    await page.waitForURL("**/research/cqc-2x3/#signals");
    const signals = page.locator("#signals");
    assert.equal(await signals.locator("strong").innerText(), "0.1");
    assert.equal(await signals.locator("sup").allTextContents().then(xs => xs.join(",")), "−6,−14");
    await noOverflow();
    await page.goto("/research/");
    await query.fill("sharp qutrit exclusion");
    assert.equal(await papers.getAttribute("id"), "qutrit-exclusion");
    await papers.getByRole("link", {name: "Adjust the signals"}).click();
    await page.waitForURL("**/research/cqc-2x3/#tradeoff");
    const weight = page.locator("#q-weight"), odds = page.locator("#rarity");
    const fraction = page.locator("#trade-ratio");
    assert.equal(await fraction.textContent(), "0.738524");
    await odds.press("End");
    assert.equal(await fraction.textContent(), "0.785014");
    await noOverflow();
    await weight.press("Home");
    assert.equal(await page.locator("#r-share").textContent(), "100.00%");
    await weight.press("End");
    assert.equal(await page.locator("#q-share").textContent(), "100.00%");
    await page.getByRole("button", {name: /Restore equal weights/}).click();
    assert.equal(await fraction.textContent(), "0.738524");
    assert(await weight.evaluate(el => el === document.activeElement));
    if (process.env.PAPER_SCREENS) {
      await page.locator("#trade-reader").screenshot({
        path: process.env.PAPER_SCREENS + "/qutrit-" + width + ".png"
      });
    }
    await page.locator("#tradeoff summary").click();
    await noOverflow();
    console.log(width, "px, sharp qutrit bound, rare prior and single-setting limits passed");
    await page.goto("/");
    await query.fill("cluster dimer");
    await papers.getByText("Permalink").click();
    await page.waitForURL("**/#phaseglass-quantum");
    await papers.getByRole("heading").getByRole("link").click();
    await page.getByText("Exact verifier").waitFor();
    await noOverflow();
    await page.emulateMedia({media: "print", colorScheme: "dark"});
    const style = await page.locator(".links a").first().evaluate(el => {
      const s = getComputedStyle(el);
      return [s.color, s.backgroundColor];
    });
    assert.deepEqual(style, ["rgb(0, 0, 0)", "rgb(255, 255, 255)"]);
    console.log(width, "px, keyboard, search, empty state, navigation and certificate links passed");
    // End the preceding print preview before using the screen-only index search.
    await page.emulateMedia({media:"screen", colorScheme: width === 390 || width === 1440 ? "dark" : "light"});
    // AlgoFoundry uses the published weights and fits the small rule in the page.
    await page.goto("/research/");
    await query.fill("algofoundry");
    assert.equal(await papers.getAttribute("id"), "algofoundry");
    await papers.getByRole("link", {name: "Run AlgoFoundry"}).click();
    await page.waitForURL("**/research/algofoundry/");
    const labView = async name => {
      await noOverflow();
      assert.equal(await page.locator("#error").isVisible(), false);
      if (process.env.PAPER_SCREENS) {
        await page.screenshot({path: process.env.PAPER_SCREENS + "/algo-" + name + "-" + width + ".png",fullPage:true});
      }
    };
    assert.equal(await page.locator("#cost").innerText(), "401");
    assert.equal(await page.locator("#score-direct b").innerText(), "581");
    await labView("coast");
    await page.locator("#map").press("Space");
    await page.locator("#reset").click();
    await page.locator("#matching").click();
    assert.equal(await page.locator("#cost").innerText(), "401");
    await page.locator("#limit-link").click();
    await page.locator("#limit").waitFor({state:"visible"});
    assert.equal(await page.locator("#challenge-cost").innerText(), "24");
    await page.locator("#try-bit").click();
    assert.equal(await page.locator("#challenge-cost").innerText(), "23");
    await labView("limit");
    await page.locator("#lessons-link").click();
    await page.locator("#lessons").waitFor({state:"visible"});
    assert.equal(await page.locator("#fits").innerText(), "30");
    await labView("lessons");
    await page.locator("#lesson-2").uncheck();
    assert.equal(await page.locator("#fits").innerText(), "1,350");
    await page.locator("#all-lessons").click();
    await page.locator("#capacity").selectOption("3");
    assert.equal(await page.locator("#fits").innerText(), "491");
    assert.equal(await page.locator("#universal").innerText(), "123");
    await noOverflow();
    await page.locator("#growth-link").click();
    await page.locator("#growth").waitFor({state:"visible"});
    assert.equal(await page.locator("#growth-unsafe").innerText(), "27");
    assert.equal(await page.locator("#growth-fits").innerText(), "174");
    await labView("scale");
    await page.locator("#growth-toggle").click();
    assert.match(await page.locator("#growth-detail").innerText(), /9 reached, 2 outside/);
    await page.locator("#growth-full").click();
    assert.equal(await page.locator("#growth-unsafe").innerText(), "0");
    assert.equal(await page.locator("#growth-fits").innerText(), "90");
    assert.match(await page.locator("#growth-detail").innerText(), /18 reached, 1 outside/);
    await page.locator("#growth-view").selectOption("spoke");
    assert.match(await page.locator("#growth-detail").innerText(), /18 reached, 2 outside/);
    await page.locator("#growth-k").press("End");
    await page.locator("#growth-one").click();
    assert.equal(await page.locator("#growth-unsafe").innerText(), "48");
    await page.locator("#growth-base").click();
    assert.equal(await page.locator("#growth-unsafe").innerText(), "3");
    await noOverflow();
    await page.locator("#selector-link").click();
    await page.locator("#selector").waitFor({state:"visible"});
    assert.equal(await page.locator("#selector-fits").innerText(), "822");
    await page.locator("#query-0").click();
    assert.equal(await page.locator("#selector-fits").innerText(), "558");
    await page.locator("#try-again").click();
    await page.locator("#selector-stage").selectOption("2");
    await page.locator("#ask-selector").click();
    assert.equal(await page.locator("#selector-fits").innerText(), "822");
    assert.equal(await page.locator("#predicted-1").innerText(), "0");
    await page.locator("#selector-stage").selectOption("3");
    await page.locator("#ask-selector").click();
    assert.equal(await page.locator("#selector-fits").innerText(), "90");
    assert.equal(await page.locator("#predicted-1").innerText(), "3");
    await labView("selector");
    assert.equal(await page.locator("#fold-old").innerText(), "No");
    assert.equal(await page.locator("#fold-new").innerText(), "Yes");
    await page.locator("#fold-left").click();
    assert.equal(await page.locator("#fold-old").innerText(), "Yes");
    await page.locator("#fold-right").click();
    assert.equal(await page.locator("#fold-new").innerText(), "—");
    await noOverflow();
    await page.locator("#edits-link").click();
    await page.locator("#edits").waitFor({state:"visible"});
    const editCost = async (expected) => {
      assert.equal(await page.locator("#edit-cost").innerText(),String(expected));
      assert.equal(await page.locator("#error").isVisible(),false);
    };
    await editCost(6);
    await page.locator("#edit-case-1").click();
    await editCost(6);
    await page.locator("#edit-case-2").click();
    await editCost(6);
    await page.locator("#edit-case-3").click();
    await editCost(7);
    const previousBits = await page.locator("#edit-bits").innerText();
    await page.locator("#edit-supervised").click();
    await editCost(7);
    assert.notEqual(await page.locator("#edit-bits").innerText(), previousBits);
    await labView("edits");
    await page.locator("#edit-lake").selectOption("1");
    await editCost(4);
    await page.locator("#edit-case-3").click();
    await editCost(5);
    await page.locator("#edit-reset").click();
    await editCost(4);
    await page.locator("#edit-keys button").first().click();
    await editCost(5);
    await page.locator("#edit-lake").selectOption("2");
    await editCost(5);
    for(const opt of await page.locator("#edit-keys button").all()) await opt.click();
    await editCost(6);
    await page.locator("#edit-lake").selectOption("3");
    await editCost(12);
    await page.locator("#edit-case-3").click();
    await editCost(13);
    await noOverflow();
    await page.locator("#pair-study summary").click();
    await page.locator("#pair-total").filter({hasText:"110"}).waitFor({state:"visible"});
    assert.equal(await page.locator("#pair-best").innerText(),"56");
    await page.locator("#pair-next").click();
    assert.equal(await page.locator("#pair-total").innerText(),"54");
    assert.equal(await page.locator("#pair-best").innerText(),"8");
    assert.equal(await page.locator("#pair-rules").innerText(),"2");
    assert.notEqual(await page.locator("#pair-value-0").innerText(),await page.locator("#pair-value-1").innerText());
    await page.locator("#pair-more").click();
    assert.equal(await page.locator("#pair-step").innerText(),"2 / 54");
    await page.locator("#pair-prev").click();
    await labView("contrast");
    console.log(width, "px, all six AlgoFoundry experiments, edit proofs and contrast replay passed");
    await page.getByRole("link",{name:"Test two networks",exact:true}).click();
    await page.waitForURL("**/research/algofoundry/probes/index.html");
    assert.equal(await page.locator("#gap").innerText(),"32,768");
    assert.equal(await page.locator("#tree svg circle").count(),73);
    await labView("networks");
    await page.locator("#before").click();
    assert.equal(await page.locator("#gap").innerText(),"0");
    await page.locator("#solve").click();
    await page.locator("#path").click();
    assert.equal(await page.locator("#gap").innerText(),"0");
    await page.locator("#branch").click();
    assert.equal(await page.locator("#gap").innerText(),"32,768");
    await page.locator("#size").selectOption("7");
    assert.equal(await page.locator("#tree svg circle").count(),1273);
    assert.equal(await page.locator("#gap sup").innerText(),"255");
    await page.locator("#star").click();
    assert.equal(await page.locator("#gap").innerText(),"0");
    await page.locator("#size").selectOption("1");
    assert.equal(await page.locator("#gap").innerText(),"8");
    await page.locator("#step").press("Home");
    assert.equal(await page.locator("#gap").innerText(),"0");
    await page.locator("#step").press("End");
    assert.equal(await page.locator("#gap").innerText(),"8");
    await page.locator("#learn-tab").click();
    await page.locator("#learn").waitFor({state:"visible"});
    assert.equal(await page.locator("#degrees").innerText(),"2");
    await page.locator("#add-one").click();
    assert.equal(await page.locator("#degrees").innerText(),"1");
    assert.equal(await page.locator("#weight-grid .pos,#weight-grid .neg").count(),6);
    assert.deepEqual(await page.locator("#targets .result").allInnerTexts(),["Predicted 31","Predicted 48"]);
    await page.locator("#reveal").click();
    await labView("fitted");
    await page.locator("#counterexample").click();
    assert.match(await page.locator("#targets .wrong").innerText(), /Actual 10/);
    await page.locator("#case").selectOption("tangent-00");
    assert.deepEqual(await page.locator("#targets .result").allInnerTexts(),["Predicted 470","Predicted 1,213"]);
    await page.locator("#untrained").click();
    assert.equal(await page.locator("#degrees").innerText(),"77");
    await noOverflow();
    assert.equal(await page.locator("#error").isVisible(),false);
    console.log(width, "px, graph witnesses and exact retraining passed");
    await page.getByRole("link", {name:"Test a forecast"}).click();
    await page.waitForURL("**/research/algofoundry/precision/index.html");
    await page.locator("#chart svg").waitFor({state:"visible"});
    assert.equal(await page.locator("#bits").innerText(),"6 fractional bits");
    assert.equal(await page.locator("#observed").innerText(),"117.625");
    await labView("precision");
    await page.locator("#reverse").click();
    assert.equal(await page.locator("#observed").innerText(),"94.375");
    await page.locator('[data-mode="clean"]').click();
    assert.equal(await page.locator("#observed").innerText(),"106");
    await page.locator('[data-mode="jitter"]').click();
    await page.locator("#noise").press("Home");
    assert.equal(await page.locator("#observed").innerText(),"106");
    await page.locator("#reset").click();
    await page.locator("#earlier").click();
    assert.equal(await page.locator("#site").innerText(),"Site 2");
    await page.locator("#later").click();
    await page.locator("#inspect").click();
    assert.match(await page.locator("#proof-heading").innerText(),/32 fails/);
    const checkFilterDownload = async (name,digest) => {
      const [file]=await Promise.all([page.waitForEvent("download"),page.locator("#download").click()]);
      assert.equal(file.suggestedFilename(),name);
      const raw=fs.readFileSync(await file.path());
      // Both byte strings also pass a separate standard-library Python checker.
      assert.equal(require("node:crypto").createHash("sha256").update(raw).digest("hex"),digest);
    };
    await checkFilterDownload("next-6-bits.json","77fd4043043f443b25fde234e7a0ad0018f3bb344e73b2fb73d1d5b0447f5878");
    await page.locator("#tree button").last().click();
    assert.equal(await page.locator("#rounded").innerText(),"No integer fits.");
    await labView("proof");
    await page.locator('[data-policy="0"]').click();
    assert.match(await page.locator("#at-step").innerText(),/of 11/);
    await page.locator('[data-policy="512"]').click();
    assert.match(await page.locator("#at-step").innerText(),/of 13/);
    await page.locator('[data-policy="tail"]').click();
    await page.locator("#decision").press("End");
    await page.locator("#back").click();
    await page.locator("#next").click();
    assert.equal(await page.locator("#next").isDisabled(),true);
    await page.locator("#example").selectOption("derivative");
    await page.locator('[data-mode="clean"]').click();
    assert.equal(await page.locator("#observed").innerText(),"1");
    assert.equal(await page.locator("#bits").innerText(),"13 fractional bits");
    await labView("eighth");
    await page.locator("#example").selectOption("block");
    await page.locator('[data-mode="clean"]').click();
    assert.equal(await page.locator("#observed").innerText(),"344");
    await page.locator("#regression").click();
    assert.match(await page.locator("#at-step").innerText(),/23 of 41/);
    await page.locator('[data-axis="1"]').click();
    assert.match(await page.locator("#replay-result").innerText(),/882 units .*194 fewer .*proof valid/);
    await checkFilterDownload("stress-3-bits.json","b64e1be1af7e6f3eb787ae03c8994276a90c1c90f439ed8ff2c49336c0517b4c");
    await labView("decision");
    await page.locator("#undo").click();
    assert.equal(await page.locator('[data-axis="6"]').getAttribute("aria-pressed"),"true");
    await noOverflow();
    console.log(width, "px, forecast limits, 13-bit proof, changed decision and two certificate downloads passed");
    await page.getByRole("link", {name:"Bit lab",exact:true}).click();
    await page.waitForURL("**/research/algofoundry/width/index.html");
    const expectDepth = async d => {
      await page.locator('#result[aria-busy="false"]').waitFor({state:"visible",timeout:20000});
      assert.equal(await page.locator("#depth").innerText(),String(d));
    };
    await expectDepth(20);
    assert.match(await page.locator("#comparison").innerText(),/128 times/);
    await page.locator("#back").click();
    await expectDepth(27);
    await page.locator("#forward").click();
    await expectDepth(20);
    await page.locator("#prove").click();
    assert.match(await page.locator("#proof-title").innerText(),/19 bits cannot work/);
    assert.match(await page.locator("#exclusion").innerText(),/524,288/);
    await checkFilterDownload("width-1537.json","f6b6f52e686029303562641a71415db24388a6283537e2c0922a638ea1d83e44");
    await page.locator("#power").press("End");
    assert.equal(await page.locator("#power-value").innerText(),"128");
    assert.match(await page.locator("#dip").innerText(),/minimum is 258 bits/);
    await labView("width");
    await page.locator("#tolerance").scrollIntoViewIfNeeded();
    await page.locator('#tolerance[aria-busy="false"]').waitFor({state:"visible",timeout:30000});
    assert.equal(await page.locator("#fixed-status").innerText(),"All 20 depths checked locally");
    assert.equal(await page.locator("#tight-depth").innerText(),"121");
    assert.match(await page.locator("#tight-ratio").innerText(),/524,288/);
    assert.equal(await page.locator("#available button.bit-step").count(),11);
    assert.equal(await page.locator("#available span.bit-step").count(),9);
    await page.getByRole("button", {name:/Choose 102 bits/}).click();
    assert.equal(await page.locator("#tight-depth").innerText(),"102");
    await page.locator("#cap").fill("0.9999510181265");
    await page.locator("#cap").press("Enter");
    assert.equal(await page.locator("#tight-depth").innerText(),"118");
    await page.locator("#fixed-proof summary").click();
    const [staircase]=await Promise.all([page.waitForEvent("download"), page.locator("#fixed-download").click()]);
    assert.equal(staircase.suggestedFilename(),"staircase.json");
    const rawProof=fs.readFileSync(await staircase.path());
    assert.equal(rawProof.length,756);
    assert.equal(require("node:crypto").createHash("sha256").update(rawProof).digest("hex"),
                 "a8f3b955c54932bc38ef1e9e9ffc8d4741fa1ad4290ecbed069928d79945e749");
    await labView("tolerance");
    await page.locator("#cap").fill("1.01");
    await page.locator("#cap").press("Enter");
    assert.match(await page.locator("#control-message").innerText(),/0.9996 to 1/);
    await page.locator("#tier").press("End");
    assert.equal(await page.locator("#tight-depth").innerText(),"121");
    await noOverflow();
    console.log(width, "px, verified widths, 19-bit jump, custom tolerance and both proof files passed");
    await page.goto("/research/");
    await query.fill("algofoundry");
    await papers.getByRole("link", {name: "Evidence lab"}).click();
    await page.waitForURL("**/research/algofoundry/evidence/");
    const winning = page.locator("#count");
    await page.getByRole("button", {name:"Hide this result"}).waitFor();
    assert.equal(await winning.innerText(),"23,439");
    await labView("evidence");
    await page.locator("#toggle").click();
    assert.equal(await winning.innerText(),"831,547");
    assert.match(await page.locator("#effect").innerText(), /808,108/);
    await labView("erased");
    await page.locator("#toggle").press("Enter");
    assert.equal(await winning.innerText(),"23,439");
    await page.locator("#next").click();
    await page.locator("#toggle").click();
    assert.equal(await winning.innerText(),"808,108");
    await page.locator("#back").click();
    await page.locator("#full").click();
    await page.locator("#x").fill("702");
    await page.locator("#x").press("Enter");
    assert.match(await page.locator("#detail").innerText(),/215 failures/);
    await page.locator("#focus").click();
    await page.locator("#check").click();
    await page.getByText("640 fits verified").waitFor({timeout:15000});
    const [proofCheck]=await Promise.all([page.waitForEvent("download"),page.locator("#download").click()]);
    assert.equal(proofCheck.suggestedFilename(),"evidence-check.json");
    const auditLog=JSON.parse(fs.readFileSync(await proofCheck.path()));
    assert.deepEqual([auditLog.labels,auditLog.demand,auditLog.surplus,
       auditLog.union,auditLog.more,auditLog.pairs],[1272,108696,92653,870,402,367511]);
    await labView("certificate");
    console.log(width, "px, omission, restored evidence, 640 fits and lower proof verified");
    await page.goto("/research/");
    await query.fill("algofoundry");
    await papers.getByRole("link", {name: "Cost curves"}).click();
    await page.waitForURL("**/research/algofoundry/bounds/");
    await page.getByText("12 of 12 readings match").waitFor();
    assert.equal(await page.locator("#chosen").innerText(),"14,534");
    assert.equal(await page.locator("#verdict").innerText(),"Fail");
    await labView("bounds");
    await page.locator("#minus").click();
    assert.equal(await page.locator("#verdict").innerText(),"Pass");
    await page.locator("#price").press("End");
    assert.equal(await page.locator("#chosen").innerText(),"14,537");
    await page.locator("#inspect").click();
    assert.equal(await page.locator("#values .reading").count(),12);
    await noOverflow();
    await page.locator("#close").click();
    await page.locator("#cycle").click();
    assert.equal(await page.locator("#chosen").innerText(),"10,007");
    const [compareDownload]=await Promise.all([page.waitForEvent("download"),page.locator("#save").click()]);
    const cmpData=JSON.parse(fs.readFileSync(await compareDownload.path()));
    assert.deepEqual([cmpData.measurements.length,cmpData.selected,cmpData.pass],[12,10007,false]);
    await page.locator("#even").check();
    assert.equal(await page.locator("#choices").innerText(),"1");
    assert.equal(await page.locator("#chosen").innerText(),"10,006");
    assert.equal(await page.locator("#verdict").innerText(),"Pass");
    await labView("even");
    await page.locator("#stage").press("Home");
    assert.equal(await page.locator("#asks").innerText(),"4");
    await page.locator("#stage").press("End");
    assert.equal(await page.locator("#asks").innerText(),"3");
    await page.locator("#weights").selectOption("pair");
    assert.equal(await page.locator("#asks").innerText(),"8");
    assert.equal(await page.locator("#matrix i").count(),98);
    await page.locator("#weights").selectOption("simple");
    assert.equal(await page.locator("#asks").innerText(),"28");
    await noOverflow();
    console.log(width, "px, both curves, parity, price export and learned rules verified");
    await page.goto("/research/");
    await query.fill("algofoundry");
    await papers.getByRole("link", {name: "Reading lab", exact:true}).click();
    await page.waitForURL("**/research/algofoundry/reading/");
    await page.getByText("Pick the next reading").waitFor();
    assert.equal(await page.locator("#choices button").count(),12);
    assert.equal(await page.locator("#spent").innerText(),"2");
    assert.equal(await page.locator("#single-1").innerText(),"3,708");
    assert.equal(await page.locator("#memory-1").innerText(),"3,843");
    await labView("reading");
    await page.locator("#read-11").click();
    await page.locator("#read-1").click();
    await page.locator("#read-10").click();
    assert.equal(await page.locator("#spent").innerText(),"6");
    assert.deepEqual(await page.locator(".case-head span").allTextContents(),["Fail","Pass"]);
    await page.locator("#math summary").click();
    const [readingProof]=await Promise.all([page.waitForEvent("download"),page.locator("#save").click()]);
    const priceTrace=JSON.parse(fs.readFileSync(await readingProof.path(),"utf8"));
    assert.deepEqual(priceTrace.map(v=>v.readings.length),[4,2]);
    assert.ok(priceTrace.every(v=>v.proof.total<=v.proof.limit));
    await page.locator("#undo").click();
    assert.equal(await page.locator("#spent").innerText(),"5");
    await page.locator("#single").click();
    assert.equal(await page.locator("#spent").innerText(),"8");
    await page.locator("#cycle").click();
    await page.locator("#table").click();
    assert.equal(await page.locator("#spent").innerText(),"7");
    await noOverflow();
    await page.locator("#reset").click();
    assert.equal(await page.locator("#spent").innerText(),"2");
    await page.locator("#fit").selectOption("5");
    assert.equal(await page.locator("#memory-0").innerText(),"4,231");
    await page.locator("#exclude").uncheck();
    assert.equal(await page.locator("#memory-1").innerText(),"4,382");
    await page.locator("#learning").scrollIntoViewIfNeeded();
    await labView("learning");
    await noOverflow();
    console.log(width, "px, paid access, collisions, export and both training samples checked");
    await page.goto("/research/");
    await query.fill("algofoundry");
    await papers.getByRole("link",{name:"Transfer lab",exact:true}).click();
    await page.waitForURL("**/research/algofoundry/reversal/");
    await page.getByText("Two proofs change the first move").waitFor();
    assert.equal(await page.locator("#root-label").textContent(),"Wide average");
    assert.equal(await page.locator("#training strong").innerText(),"4,634");
    assert.equal(await page.locator("#heat .diff").innerText(),"3,066 more reads");
    assert.equal(await page.locator("#aperture .diff").innerText(),"6,956 more reads");
    await noOverflow();
    await labView("transfer-lab");
    await page.getByText("Reject with two reads").click();
    assert.equal(await page.locator("#training strong").innerText(),"4,664");
    assert.equal(await page.locator("#root-label").textContent(),"Half step");
    await page.locator("#all").click();
    await page.locator("#balanced").click();
    assert.equal(await page.locator("#training strong").innerText(),"4,439");
    assert.equal(await page.locator("#heat .diff").innerText(),"Same cost");
    await page.locator("#none").click();
    assert.equal(await page.locator("#count").innerText(),"108 / 161");
    await page.locator("#details summary").click();
    assert.equal(await page.locator("#additional input").count(),50);
    await page.locator("#extras-on").click();
    await noOverflow();
    await page.locator("#history").click();
    await page.locator("#all").click();
    await page.locator("#mix").press("End");
    assert.equal(await page.locator("#regret").innerText(),"1030.00");
    await page.locator("#solve").click();
    assert.equal(await page.locator("#regret").innerText(),"29.15");
    const [transferReceipt]=await Promise.all([page.waitForEvent("download"),page.locator("#save").click()]);
    const transferRun=JSON.parse(fs.readFileSync(await transferReceipt.path(),"utf8"));
    assert.deepEqual(transferRun.readings.heat,[111401,114467]);
    assert.equal(transferRun.commitment.numerator,3090);
    assert.equal(transferRun.enabled.length,53);
    await noOverflow();
    console.log(width, "px, signed cost differences, rule switches and commitment game checked");
    await require("./check-foundry.cjs")(page, width, noOverflow, labView);
    await require("./check-rice.cjs")(page, width, noOverflow, labView);
    await require("./check-split.cjs")(page, width, noOverflow);
    await require("./check-depth.cjs")(page, width, noOverflow);
    await require("./check-pqsp-peaks.cjs")(page, width, noOverflow);
    await require("./check-pqsp-choices.cjs")(page, width, noOverflow);
    await require("./check-pqsp-measures.cjs")(page, width, noOverflow);
    await require("./check-pqsp-proofs.cjs")(page, width, noOverflow);
    await require("./check-pqsp-certificates.cjs")(page, width, noOverflow);
    await require("./check-pqsp-geometry.cjs")(page, width, noOverflow);
    await require("./check-pqsp-mixtures.cjs")(page, width, noOverflow);
    await require("./check-pqsp-splits.cjs")(page, width, noOverflow);
    await require("./check-pqsp-clearance.cjs")(page, width, noOverflow);
    await require("./check-pqsp-allocations.cjs")(page, width, noOverflow);
    await require("./check-pqsp-endpoints.cjs")(page, width, noOverflow);
    await require("./check-pqsp-cutoff.cjs")(page, width, noOverflow);
    await require("./check-pqsp-purity.cjs")(page, width, noOverflow);
    await require("./check-pqsp-effective.cjs")(page, width, noOverflow);
    await require("./check-pqsp-contacts.cjs")(page, width, noOverflow);
    await require("./check-pqsp-complex.cjs")(page, width, noOverflow);
    await require("./check-pqsp-transport.cjs")(page, width, noOverflow);
    await require("./check-pqsp-quantiles.cjs")(page, width, noOverflow);
    await require("./check-pqsp-plateau.cjs")(page, width, noOverflow);
    await require("./check-pqsp-quota.cjs")(page, width, noOverflow);
    await require("./check-pqsp-frontier.cjs")(page, width, noOverflow);
    await require("./check-pqsp-radial.cjs")(page, width, noOverflow);
    await require("./check-pqsp-guide.cjs")(page, width, noOverflow);
    await require("./check-pqsp-quadratics.cjs")(page, width, noOverflow);
    await page.goto("/research/pqsp-tradeoffs/#experiment");
    for (const [k, ratio] of [["6","0.98118"],["8","0.89912"],["12","0.83734"],["24","0.80401"]]) {
      await page.getByRole("radio", {name:k, exact:true}).check();
      assert.equal(await page.locator("#ratio").innerText(), ratio);
      assert.equal(await page.locator("#which-swap").isVisible(), k === "24");
      if (k === "24") await page.getByRole("radio", {name:"9 and 13"}).check();
      await page.locator("#signal").fill("-77");
      const atSignal = async () => (await page.locator("#fvalues").innerText()).split(" = ")[1];
      const projected = await atSignal();
      assert(projected);
      await page.getByRole("radio", {name:"Opposites"}).check();
      assert.equal(await page.locator("#ratio").innerText(), "1.00000");
      assert.equal(await atSignal(), projected);
      await page.getByRole("radio", {name:"Exchange", exact:true}).check();
      assert.equal(await atSignal(), projected);
      await noOverflow();
    }
    for (const q of [1, 8, 23, 24]) {
      await page.locator("#angle-degree").fill(String(q));
      assert.equal(await page.locator("#alternate-cost").innerText(), "K = " + (4*q*q).toLocaleString("en-US"));
      for (const which of ["alt", "bal"]) {
        const dots = page.locator("#" + which + "-line i");
        assert.equal(await dots.count(), 2*q);
        assert.equal(await page.locator("#" + which + "-line .second").count(), q-1);
      }
      if (q === 1) assert.match(await page.locator("#angle-ratio").innerText(), /agree/);
      else assert((await page.locator("#angle-ratio").innerText()).includes((q**8).toLocaleString("en-US")));
      await noOverflow();
    }
    const errorControl = page.locator("#budget-error");
    await errorControl.fill("1");
    assert.match(await page.locator("#budget-min").innerText(), /Taylor uses the fewest calls/);
    assert.equal(await page.locator("#budget-list tr").count(), 7);
    for (const setting of ["2", "5", "42", "50"]) {
      await errorControl.fill(setting);
      assert.equal(await page.locator("#budget-value").innerText(), (Number(setting)/1000).toFixed(3));
      await noOverflow();
    }
    await page.locator("#budget-reset").click();
    assert.match(await page.locator("#budget-min").innerText(), /61,820/);
    assert.match(await page.locator("#budget-min").innerText(), /12,445/);
    if (process.env.PAPER_SCREENS) {
      await page.locator("#budget").screenshot({
        path:process.env.PAPER_SCREENS + "/pqsp-budget-" + width + ".png"
      });
      await page.locator("#angles").screenshot({
        path:process.env.PAPER_SCREENS + "/pqsp-angles-" + width + ".png"
      });
      await page.locator("#experiment").screenshot({
        path:process.env.PAPER_SCREENS + "/pqsp-pairs-" + width + ".png"
      });
    }
    console.log(width, "px, quadratic assignments and product invariance passed");
    await page.goto("/research/hamiltonian/#walk");
    await page.locator("#controls").waitFor();
    await noOverflow();
    assert.equal(await page.locator("#walk").getByRole("img").count(), 4);
    assert.match(await page.locator("#outcome").innerText(), /only the three-cell filling works/);
    assert.equal(await page.locator("#three [marker-end]").count(), 2);
    if (process.env.PAPER_SCREENS) {
      await page.locator("#walk").screenshot({
        path: process.env.PAPER_SCREENS + "/hamiltonian-" + width + ".png"
      });
    }
    await page.locator("#exit").selectOption("pad");
    assert.match(await page.locator("#outcome").innerText(), /only the two-cell filling works/);
    await page.locator("#apart").check();
    await page.locator("#swap").click();
    assert.equal(await page.locator("#entrance").inputValue(), "pad");
    await page.getByRole("button", {name: "Try pac to pbd"}).click();
    assert.match(await page.locator("#outcome").innerText(), /both fillings work/);
    assert(await page.locator("#entrance").evaluate(el => el === document.activeElement));
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      await page.locator("#walk").screenshot({
        path: process.env.PAPER_SCREENS + "/hamiltonian-apart-" + width + ".png"
      });
    }
    console.log(width, "px, marked paths in both fillings passed");
    const apex = page.locator("#apex");
    const scene = apex.locator("figure:visible");
    assert.equal(await scene.count(), 1);
    assert.equal(await scene.getAttribute("id"), "apex-before-view");
    assert.match(await scene.innerText(), /342 fillings attain/);
    await page.locator("#apex-before").focus();
    await page.keyboard.press("ArrowRight");
    assert(await page.locator("#apex-aligned").isChecked());
    assert.equal(await scene.getAttribute("id"), "apex-aligned-view");
    assert.equal(await scene.locator('[data-site="12"]').getAttribute("cy"), "90");
    assert.match(await scene.innerText(), /zero volume/);
    await noOverflow();
    await page.locator("#apex-after").check();
    assert.equal(await scene.locator(".apex-crossing").count(), 1);
    assert.match(await scene.innerText(), /3 old cells must go/);
    if (process.env.PAPER_SCREENS) {
      await apex.screenshot({path: process.env.PAPER_SCREENS + "/apex-" + width + ".png"});
    }
    await page.locator("#apex-walk summary").click();
    const step = page.locator("#apex-step");
    await page.locator("#apex-pair").selectOption("2");
    assert.match(await page.locator("#apex-cell").innerText(), /^Cell 52 \(new\)/);
    assert.equal(await page.locator("#apex-enter").innerText(), "{p, 7, 9}");
    await page.locator("#apex-next").click();
    assert.equal(await page.locator("#apex-enter").innerText(), "{p, 7, 15}");
    assert.match(await page.locator("#apex-cell").innerText(), /^Cell 51 \(new\)/);
    await page.locator("#apex-locate").click();
    assert.equal(await page.locator("#apex-cell").innerText(), "Cell 51 (new) · {p, 7, 12, 15}");
    assert(await step.evaluate(el => el === document.activeElement));
    await page.locator("#apex-prev").click();
    assert.equal(await step.inputValue(), "1");
    await step.press("End");
    assert.equal(await step.inputValue(), "49");
    assert.equal(await page.locator("#apex-to").innerText(), "Exit");
    assert.equal(await page.locator("#apex-leave").innerText(), "{p, 9, 10}");
    await page.locator("#apex-aligned").check();
    assert.equal(await step.inputValue(), "49");
    await page.locator("#apex-pair").selectOption("1");
    assert.equal(await step.inputValue(), "1");
    assert.match(await page.locator("#apex-cell").innerText(), /^Cell 11 \(original\)/);
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      await page.locator("#apex-walk").screenshot({
        path: process.env.PAPER_SCREENS + "/apex-walk-" + width + ".png"
      });
    }
    await page.locator("#apex-proof summary").click();
    await noOverflow();
    console.log(width, "px, apex alignment and 49-cell walks passed");
    const contactChoice = page.locator("#contact-choice");
    const contactVerdict = page.locator("#contact-verdict");
    assert.match(await contactVerdict.innerText(), /Ten contacts/);
    for (const n of ["3", "4", "2", "5", "6", "1", "0"]) {
      await contactChoice.selectOption(n);
      const full = n === "0";
      assert.equal(await page.locator("#contacts [data-site]:visible").count(), full ? 12 : 11);
      assert.equal(await page.locator("#contacts .used").count(), full ? 0 : 10);
      assert.equal(await page.locator("#contacts .endpoint:visible").count(), full ? 0 : 2);
      if (full) {
        assert.match(await contactVerdict.innerText(), /only nine available/);
      } else {
        assert.equal(await contactVerdict.innerText(), "A walk without path " + n);
        assert(await page.locator('#contacts [data-site="' + n + '"]').isHidden());
      }
      if (n === "3") {
        assert.equal(await page.locator("#contact-route").innerText(), "1 → u → w → v → 2 → V → 4 → U → 6 → W → 5");
        if (process.env.PAPER_SCREENS) {
          await page.locator("#contacts").screenshot({path: process.env.PAPER_SCREENS + "/contacts-" + width + ".png"});
        }
      }
      await noOverflow();
    }
    await page.locator("#contacts-proof summary").click();
    assert.match(await page.locator("#contacts-proof").innerText(), /any eleven/);
    await noOverflow();
    console.log(width, "px, exterior path choices passed");
    {
      const rim = page.locator("#rim-choice"), mode = page.locator("#rim-mode");
      const total = page.locator("#rim-total"), step = page.locator("#rim-step");
      const forward = page.locator("#rim-next");
      assert.equal(await total.innerText(),"13 cells");
      for (const n of [0,1,4,5,6,3,7,2]) {
        await rim.selectOption(String(n));
        assert.equal(await total.innerText(),n===7 ? "No cycle" : n===3 ? "14 cells" : "13 cells");
        assert.equal(await page.locator("#rim-lift").isVisible(),n!==7);
        assert.equal(await page.locator("#rim-cut").isVisible(),n!==3 && n!==7);
        assert.equal(await page.locator("#rim-alternatives").isVisible(),n===3);
        await noOverflow();
      }
      await mode.selectOption("cycle");
      assert.match(await step.innerText(),/1 of 19 .*A016/);
      await page.locator("#rim-prev").click();
      assert.match(await step.innerText(),/19 of 19 .*01/);
      assert(await page.locator("#rim-edge").isVisible());
      await forward.click();
      assert(await page.locator("#rim-current").isVisible());
      await rim.selectOption("3");
      assert.match(await step.innerText(),/1 of 20 .*A014/);
      await rim.selectOption("7");
      assert.equal(await mode.inputValue(),"path");
      assert(await page.locator("#rim-prev").isDisabled());
      assert.match(await step.innerText(),/1 of 16 .*01/);
      await forward.click();
      assert.match(await step.innerText(),/2 of 16 .*A012/);
      await page.locator("#rim-proof summary").click();
      await noOverflow();
      console.log(width, "px, rim cuts, lift and traversal steps passed");
      const branchDiagrams = page.locator("#branches figure svg");
      assert.equal(await branchDiagrams.count(), 2);
      for (const [i, expected] of [[0, 12], [1, 8]]) {
        const item = branchDiagrams.nth(i);
        assert(await item.isVisible());
        assert.equal(await item.locator("[data-dual-site]").count(), expected);
      }
      await page.locator("#branches summary").click();
      await noOverflow();
      console.log(width, "px, both octagon diagrams passed");
      const starts = page.locator("#reach-start");
      const display = page.locator("#reach-verdict");
      assert.equal(await page.locator("#reach-graph [data-edge]").count(), 23);
      for (const vertex of "pgtabcqrvy") {
        await starts.selectOption(vertex);
        const third = vertex === "g" ? "t" : vertex === "t" ? "g" : "None";
        assert.equal(await page.locator("#reach-three").innerText(), third);
        assert.equal((await display.innerText()).includes("two steps suffice"), third === "None");
        assert.equal(await page.locator('#reach-graph [data-step="0"]').getAttribute("data-corner"), vertex);
        await noOverflow();
      }
      await page.locator('#reach-graph [data-corner="g"] text').click();
      assert.equal(await starts.inputValue(), "g");
      await starts.selectOption("p");
      assert.equal(await page.locator("#reach-two").innerText(), "a, g, q, r");
      await page.locator("#radius summary").click();
      assert.equal(await page.locator("#reach-order li").count(), 13);
      await noOverflow();
      console.log(width, "px, all ten starting vertices and the checked path passed");
    }
    await page.close();
  }
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({
      baseURL, viewport: {width, height: 900}, colorScheme: width === 390 ? "dark" : "light",
      reducedMotion: "reduce"
    });
    page.on("pageerror", error => faults.push(error.message));
    await require("./check-precision.cjs")(page, width);
    await require("./check-repetition.cjs")(page, width);
    await require("./check-lists.cjs")(page, width);
    await page.goto("/research/decision-tree-learning/#one-missing-answer");
    const button = page.locator("#erasure-ask");
    const answer = page.locator("#erasure-answer");
    await button.waitFor({timeout: 5000});
    for (const [name, requests, expected] of [
      ["Table A", ["110", "011"], 0], ["Table B", ["110", "011"], 1], ["Table C", ["110"], 1]
    ]) {
      await page.locator("#erasure-table").selectOption({label: name});
      assert.equal(await answer.textContent(), "000 → ? · 3 queries");
      await button.focus();
      for (const query of requests) {
        assert.equal(await button.textContent(), "Ask " + query);
        await page.keyboard.press("Enter");
        assert(await button.evaluate(b => b === document.activeElement));
      }
      assert.equal(await answer.textContent(), "000 → " + expected + " · " + (3 + requests.length) + " queries");
      assert.equal(await page.locator("#erasure-cells .removed").count(), requests.length);
      assert.equal(await button.textContent(), "Start again");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (process.env.PAPER_SCREENS && name === "Table A") {
        await page.locator("#one-missing-answer").screenshot({
          path: process.env.PAPER_SCREENS + "/erased-bit-" + width + ".png"
        });
      }
      await button.click();
      assert.equal(await answer.textContent(), "000 → ? · 3 queries");
    }
    await page.locator("#edge-probes summary").click();
    assert(await page.locator("#edge-probes details").evaluate(node => node.open));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const tree = page.locator("#one-missing-answer .answer-paths svg");
    await page.locator("#one-missing-answer summary").click();
    assert.equal(await tree.getAttribute("role"), "img");
    assert.equal(await tree.locator("text").count(), 13);
    assert.equal(await tree.locator("path").count(), 5);
    assert.match(await tree.locator("desc").textContent(), /discard bit 2/);
    const outside = await tree.evaluate(el => {
      const s = el.viewBox.baseVal;
      return Array.from(el.querySelectorAll("text")).some(t => {
        const box = t.getBBox();
        return box.x < 0 || box.y < 0 || box.x + box.width > s.width ||
               box.y + box.height > s.height;
      });
    });
    assert.equal(outside, false);
    const table = page.locator("#address-table");
    const cells = table.locator("button");
    assert.equal(await cells.count(), 16);
    const addressPairs = ["*000", "*111", "01*0", "10*1", "001*", "110*", "0*01", "1*10"];
    const expectedBit = word => addressPairs.findIndex(pattern =>
      Array.from(pattern).every((bit, j) => bit === "*" || bit === word[j]));
    let reads = 0;
    for (let value = 0; value < 16; ++value) {
      const word = value.toString(2).padStart(4, "0");
      const bit = expectedBit(word);
      const free = addressPairs[bit].indexOf("*");
      const target = table.locator('[data-address="' + word + '"]');
      await target.focus();
      await page.keyboard.press(value % 2 ? "Enter" : "Space");
      assert.equal(await target.getAttribute("aria-pressed"), "true");
      assert.equal(await target.locator("sub").textContent(), String(bit+1));
      assert.equal(await table.locator("button.matching").count(), 2);
      assert.equal(await table.locator("td.remaining").count(), 4);
      assert.equal(await page.locator("#address-label").textContent(), "Address " + word);
      const n = free === 0 || free === 2 ? 5 : 4;
      reads += n;
      assert.equal(await page.locator("#address-total").textContent(),
        n + " reads · bit " + (free+1) + " is free in the certificate");
      const trail = await page.locator("#address-steps li").allTextContents();
      assert.equal(trail.length, n-1);
      assert(trail.at(-1).includes("d" + "₀₁₂₃₄₅₆₇₈"[bit+1]));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    assert.equal(reads, 72);
    const scan = page.locator("#half-example");
    await scan.locator("summary").click();
    const scanButtons = scan.locator("button");
    assert.equal(await scanButtons.count(), 4);
    const expectedScans = ["Answer 0 · 1 probe", "Answer 1 · 55 probes",
                           "Answer 1 · 55 probes", "Answer 0 · 56 probes"];
    for (let address = 0; address < 4; address++) {
      const chosen = scanButtons.nth(address);
      await chosen.focus();
      await page.keyboard.press(address % 2 ? "Enter" : "Space");
      assert.equal(await chosen.getAttribute("aria-pressed"), "true");
      assert.equal(await scan.locator(".block-log b").textContent(), expectedScans[address]);
      assert.equal(await scan.locator("thead .skipped").textContent(), String(address));
      assert.equal(await scan.locator("[aria-pressed=true]").count(), 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    console.log(width, "px, skipped block and four probe counts passed");
    if (process.env.PAPER_SCREENS) {
      await scanButtons.nth(2).click();
      await scan.locator(".block-scan").screenshot({
        path: process.env.PAPER_SCREENS + "/blocks-" + width + ".png"
      });
      await page.locator("#address-demo").screenshot({
        path: process.env.PAPER_SCREENS + "/address-" + width + ".png"
      });
      await page.locator(".answer-paths").screenshot({
        path: process.env.PAPER_SCREENS + "/paths-" + width + ".png"
      });
    }
    console.log(width, "px, 16 addresses, 72 reads and three terminal paths passed");
    console.log(width, "px, missing entry and all three hidden rules passed");
    await page.close();
  }
  const plain = await browser.newPage({baseURL, javaScriptEnabled: false});
  await plain.goto("/research/");
  assert.equal(await plain.locator("search:visible").count(), 0);
  assert((await plain.locator(".paper:visible").count()) > 0);
  await plain.getByText("Browse by subject").click();
  await plain.getByRole("navigation", { name: "Subjects" }).getByText("Graph theory").click();
  await plain.waitForURL("**/#topic-graph-theory");
  for (const [name, n] of [["powers",15],["spread",3]]) {
    await plain.goto("/research/parallel-"+name+"/");
    assert(!await plain.locator("#demo").isVisible());
    await plain.locator("details summary").click();
    assert.equal(await plain.locator("#all tbody tr:visible").count(),n);
  }
  await plain.goto("/research/parallel-windows/");
  assert(!await plain.locator("#demo").isVisible());
  await plain.locator("#swap summary").click();
  assert.equal(await plain.locator("#all tbody tr:visible").count(), 11);
  await plain.goto("/research/parallel-stability/");
  assert(!await plain.locator("#explore").isVisible());
  await plain.locator("#roots summary").click();
  assert.equal(await plain.locator("#records tbody tr:visible").count(), 24);
  await plain.goto("/research/parallel-energy/");
  assert(!await plain.locator("#explorer").isVisible());
  await plain.locator("#comparison summary").click();
  assert.equal(await plain.locator("#filters tbody tr:visible").count(), 13);
  await plain.goto("/research/parallel-counts/");
  assert(!await plain.locator("#interactive").isVisible());
  await plain.locator("#passband summary").click();
  assert.equal(await plain.locator("#passband tbody tr:visible").count(), 6);
  await plain.goto("/research/parallel-bounds/");
  assert(!await plain.locator(".interactive").isVisible());
  await plain.locator("#certificate summary").click();
  assert.equal(await plain.locator("#counts tbody tr:visible").count(), 10);
  assert.equal(await plain.locator("#counts tbody tr:last-child td:last-child").innerText(), "1");
  await plain.goto("/research/parallel-qsp/");
  assert(!await plain.locator("#root-panel").isVisible());
  assert(!await plain.locator("#moment-panel").isVisible());
  await plain.getByText(/Four direct threads need depth three and 10,810 runs/).waitFor();
  assert(await plain.getByRole("link", {name: "Read the preprint (PDF)", exact: true}).isVisible());
  await plain.goto("/research/state-avoidance/");
  assert(!await plain.locator("#lab").isVisible());
  await plain.getByText(/38 starts now reach 0/).waitFor();
  await plain.getByRole("link", {name: "Paper PDF"}).waitFor();
  await plain.goto("/research/real-gtz/");
  assert(await plain.locator("#experiment").isHidden());
  assert.match(await plain.locator("#explanation").innerText(), /7 out of 42/);
  await plain.goto("/research/cqc-2x3/");
  assert(!await plain.locator("#cover-reader").isVisible());
  await plain.locator('label[for="tilt-on"]').click();
  assert(await plain.locator("#tilt-aligned").isVisible());
  assert(await plain.locator("#tilt-rotated").isHidden());
  await plain.locator("#cover").getByText(/1,753 rectangles are closed/).waitFor();
  assert(await plain.locator("#cover svg").isVisible());
  assert(!await plain.locator("#reader").isVisible());
  assert(!await plain.locator("#trade-reader").isVisible());
  assert(!await plain.locator("#bias-reader").isVisible());
  await plain.getByText(/absolute values add to at least/).waitFor();
  assert(!await plain.locator("#lift-reader").isVisible());
  await plain.locator("#purification").getByText("0 < d ≤ 0.3q gives a positive gap",{exact:true}).waitFor();
  assert(!await plain.locator("#odd-reader").isVisible());
  await plain.locator("#odd").getByText("37.5% and 62.5%", {exact:true}).waitFor();
  assert(!await plain.locator("#tail-reader").isVisible());
  await plain.locator("#joint").getByText("1.370 bits of qutrit entropy suffice",{exact:true}).waitFor();
  assert(!await plain.locator("#mix-reader").isVisible());
  await plain.locator("#mixing").getByText("more than four fifths of line orientations", {exact:true}).waitFor();
  await plain.locator("#trace").getByText("Vary the common qubit mean", {exact:true}).waitFor();
  await plain.locator("#plane").getByText("at most the quantum mutual information", {exact:true}).waitFor();
  await plain.locator("#square").getByText("every complementary choice", {exact:true}).waitFor();
  await plain.locator("#weighted").getByText("10861/11242 of this sum", {exact:true}).waitFor();
  await plain.locator("#spectrum").getByText("Test the eigenvalues", {exact:true}).waitFor();
  await plain.locator("#one-readout").getByText("Try the variance test", {exact:true}).waitFor();
  await plain.locator("#marginal").getByText("at most 27/80", {exact:true}).waitFor();
  await plain.locator("#moments").getByText("40% and 60%", {exact:true}).waitFor();
  await plain.locator("#central").getByText("45% and 55%", {exact:true}).waitFor();
  await plain.getByText(/limiting factor is about 1.577/).waitFor();
  await plain.getByText(/0.00171047 bit/).waitFor();
  await require("./check-precision.cjs").plain(plain);
  await require("./check-repetition.cjs").plain(plain);
  await require("./check-lists.cjs").plain(plain);
  await plain.goto("/research/decision-tree-learning/#split-experiment");
  assert.match(await plain.locator("#split-experiment").innerText(), /13 leaves/);
  assert(await plain.locator("#split-lab").isHidden());
  assert.match(await plain.locator("#signed-subcubes").innerText(), /264 leaves/);
  assert(await plain.locator("#depth-lab").isHidden());
  assert(await plain.locator("#erasure-example").isHidden());
  await plain.locator("#one-missing-answer summary").click();
  assert(await plain.locator("#one-missing-answer details p").isVisible());
  assert(await plain.locator("#one-missing-answer .answer-paths svg").isVisible());
  assert.equal(await plain.locator("#address-table td").count(), 16);
  assert.equal(await plain.locator("#address-table button").count(), 0);
  assert.match(await plain.locator("#address-label").textContent(), /0001/);
  await plain.locator("#half-example summary").click();
  assert(await plain.locator(".block-pick").isHidden());
  assert.equal(await plain.locator(".block-log b").textContent(), "Answer 1 · 55 probes");
  for (const part of ["guide", "rates", "strip", "shifts"]) {
    await plain.goto("/research/pqsp-" + part + "/");
    const panel = plain.locator("[data-experiment]");
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert((await panel.locator("[data-note]").innerText()).length > 30);
  }
  await require("./check-pqsp-peaks.cjs").plain(plain);
  await require("./check-pqsp-choices.cjs").plain(plain);
  await require("./check-pqsp-measures.cjs").plain(plain);
  await require("./check-pqsp-proofs.cjs").plain(plain);
  await require("./check-pqsp-certificates.cjs").plain(plain);
  await require("./check-pqsp-geometry.cjs").plain(plain);
  await require("./check-pqsp-mixtures.cjs").plain(plain);
  await require("./check-pqsp-splits.cjs").plain(plain);
  await require("./check-pqsp-clearance.cjs").plain(plain);
  await require("./check-pqsp-allocations.cjs").plain(plain);
  await require("./check-pqsp-endpoints.cjs").plain(plain);
  await require("./check-pqsp-cutoff.cjs").plain(plain);
  await require("./check-pqsp-purity.cjs").plain(plain);
  await require("./check-pqsp-effective.cjs").plain(plain);
  await require("./check-pqsp-contacts.cjs").plain(plain);
  await require("./check-pqsp-complex.cjs").plain(plain);
  await require("./check-pqsp-transport.cjs").plain(plain);
  await require("./check-pqsp-quantiles.cjs").plain(plain);
  await require("./check-pqsp-plateau.cjs").plain(plain);
  await require("./check-pqsp-quota.cjs").plain(plain);
  await require("./check-pqsp-frontier.cjs").plain(plain);
  await require("./check-pqsp-radial.cjs").plain(plain);
  await plain.goto("/research/pqsp-quadratics/");
  assert(await plain.locator("#peak-controls").isHidden());
  assert.equal(await plain.locator("#joint-readout").innerText(), "2.27%");
  assert.equal(await plain.locator("#peaks polyline[points]").count(), 3);
  await plain.goto("/research/pqsp-tradeoffs/");
  assert(!await plain.locator("#swap-test").isVisible());
  assert(!await plain.locator("#budget-test").isVisible());
  await plain.getByText(/719 other assignments/).waitFor();
  await plain.goto("/research/hamiltonian/");
  assert(await plain.locator("#controls").isHidden());
  assert.match(await plain.locator("#outcome").innerText(), /only the three-cell filling works/);
  assert.equal(await plain.locator("#walk svg").count(), 4);
  assert(await plain.locator("#pairs table").isVisible());
  assert(await plain.locator("#apex-walk").isHidden());
  assert(await plain.locator("#apex-before-view").isVisible());
  await plain.locator("#apex-aligned").check();
  assert(await plain.locator("#apex-aligned-view").isVisible());
  await plain.locator("#apex-after").check();
  assert.equal(await plain.locator("#apex figure:visible").count(), 1);
  assert(await plain.locator("#apex-after-view").isVisible());
  await plain.locator("#apex-proof summary").click();
  assert.match(await plain.locator("#apex-proof").innerText(), /342 fillings/);
  assert(await plain.locator("#contact-control").isHidden());
  assert(await plain.locator("#rim-controls").isHidden());
  assert(await plain.locator("#rim-trace").isHidden());
  assert.equal(await plain.locator("#rim-total").innerText(), "13 cells");
  assert(await plain.locator("#rim-cut").isVisible());
  assert.equal(await plain.locator("#branches [data-join]").count(), 24);
  assert(await plain.locator("#reach-controls").isHidden());
  assert.equal(await plain.locator("#reach-graph [data-corner]").count(), 10);
  assert.match(await plain.locator("#reach-verdict").innerText(), /two steps suffice/);
  assert.match(await plain.locator("#contact-verdict").innerText(), /Ten contacts/);
  assert.equal(await plain.locator("#contacts [data-site]:visible").count(), 12);
  await plain.goto("/research/map-folding/");
  assert.equal(await plain.locator("svg").count(), 2);
  assert.equal(await plain.locator("[data-step]").count(), 13);
  assert(await plain.locator("#controls").isHidden());
  assert(await plain.locator("#experiment").isHidden());
  await plain.goto("/research/adams-tournaments/");
  assert(await plain.locator("#four-controls").isHidden());
  assert(await plain.locator("#rank-controls").isHidden());
  assert.equal(await plain.locator("#rank-result .rank-effect").innerText(),"0.046% more");
  assert.equal(await plain.locator("#ranking .rank-strip i").count(),82);
  assert(await plain.locator("#profile-controls").isHidden());
  assert.equal(await plain.locator("#length-plot tbody tr").count(),9);
  assert.equal(await plain.locator("#profile-result b").innerText(),"16 more");
  assert(await plain.locator("#eight-controls").isHidden());
  assert.equal(await plain.locator("svg").count(),4);
  assert.equal(await plain.locator("#breakdown tbody tr").count(),6);
  assert.equal(await plain.locator(".scores div:nth-child(2) strong").innerText(),"211");
  await plain.close();
  assert.deepEqual(faults, []);
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
