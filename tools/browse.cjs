// Exercise the actual static pages. Requires Chrome and playwright-core for testing only.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");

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
    await page.goto(width === 390 ? "/research/" : "/");
    const papers = page.locator(".paper:visible");
    const total = await papers.count();
    assert(total > 0);
    const noOverflow = async () =>
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
             "Horizontal overflow at " + width + " on " + page.url());
    await noOverflow();
    if (process.env.PAPER_SCREENS) {
      fs.mkdirSync(process.env.PAPER_SCREENS, { recursive: true });
      await page.screenshot({ path: process.env.PAPER_SCREENS + "/" + width + ".png" });
    }
    const query = page.getByRole("searchbox");
    await page.keyboard.press("Tab");
    assert(await query.evaluate(el => el === document.activeElement));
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
    console.log(width, "px, AlgoFoundry mask, obstruction and teaching checks passed");
    await page.close();
  }
  const plain = await browser.newPage({baseURL, javaScriptEnabled: false});
  await plain.goto("/research/");
  assert.equal(await plain.locator("search:visible").count(), 0);
  assert((await plain.locator(".paper:visible").count()) > 0);
  await plain.getByText("Browse by subject").click();
  await plain.getByRole("navigation", { name: "Subjects" }).getByText("Graph theory").click();
  await plain.waitForURL("**/#topic-graph-theory");
  await plain.goto("/research/state-avoidance/");
  assert(!await plain.locator("#lab").isVisible());
  await plain.getByText(/38 starts now reach 0/).waitFor();
  await plain.getByRole("link", {name: "Paper PDF"}).waitFor();
  await plain.goto("/research/cqc-2x3/");
  assert(!await plain.locator("#reader").isVisible());
  assert(!await plain.locator("#trade-reader").isVisible());
  assert(!await plain.locator("#bias-reader").isVisible());
  await plain.getByText(/absolute values add to at least/).waitFor();
  await plain.locator("#one-readout").getByText("Try the variance test", {exact:true}).waitFor();
  await plain.locator("#marginal").getByText("at most 27/80", {exact:true}).waitFor();
  await plain.locator("#moments").getByText("40% and 60%", {exact:true}).waitFor();
  await plain.locator("#central").getByText("45% and 55%", {exact:true}).waitFor();
  await plain.getByText(/limiting factor is about 1.577/).waitFor();
  await plain.getByText(/0.00171047 bit/).waitFor();
  await plain.close();
  assert.deepEqual(faults, []);
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
