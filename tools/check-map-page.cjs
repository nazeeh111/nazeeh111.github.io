// Exercise the diagrams and the reader's input form on the generated page.
const assert = require("node:assert/strict");
const fs = require("node:fs");

module.exports = async function checkMap(page, width, noOverflow) {
  await page.goto("/research/map-folding/");
  const count = page.locator("#count");
  const result = page.locator("#result");
  const raw = page.locator("#raw");
  const ranks = async () => (await result.locator(".cells td").allTextContents()).map(Number);
  const check = async value => {
    await raw.fill(value);
    assert.equal(await result.textContent(), "", "Edits must clear an old verdict");
    await raw.press("Enter");
  };
  const preview = async name => {
    const dir = process.env.PAPER_SCREENS;
    if (dir && (width === 390 || width === 1440)) {
      fs.mkdirSync(dir, { recursive: true });
      await page.screenshot({ path: dir + "/map-" + name + "-" + width + ".png", fullPage: true });
    }
  };

  await preview("stack");
  await noOverflow();
  assert.equal(await count.innerText(), "Step 6 of 6");
  assert.equal(await raw.inputValue(), "NENWS");
  assert.equal((await ranks()).length, 12);
  await page.locator("#finish").click();
  const active = [[2,3], [1,3], [0,1,3], [3], [4], []];
  for (let i = 0; i < active.length; ++i) {
    assert.equal(await count.innerText(), "Step " + (i + 1) + " of 6");
    assert.equal(await page.locator("#track [aria-current=step]").count(), 1);
    assert.deepEqual(await page.locator(".mark.live").evaluateAll(cols =>
      cols.map(col => Number(col.dataset.col))), active[i]);
    assert.equal(await page.locator("[data-step]:not(.later)").count(), [4,7,8,10,13,13][i]);
    assert.equal(await page.locator("#prev").isDisabled(), i === 0);
    assert.equal(await page.locator("#next").isDisabled(), i === 5);
    await noOverflow();
    if (i < 5) await page.locator("#next").click();
  }
  await page.locator("#track button").nth(3).click();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await count.innerText(), "Step 3 of 6");
  await raw.press("ArrowRight");
  assert.equal(await count.innerText(), "Step 3 of 6");

  await page.locator('[data-sample="NEWS"]').click();
  assert.match(await result.innerText(), /No stack for 2 × 5/);
  assert.match(await result.innerText(), /short obstruction/);
  assert.deepEqual(await ranks(), []);
  const cases = result.locator(".obstruction figure");
  const labels = () => cases.locator("text.wall").allTextContents();
  assert.equal(await cases.count(), 2);
  assert.equal(await cases.locator(".arc").count(), 4);
  assert.deepEqual(await labels(), ["Y0","Y2","Y1","Y3","X1","X3","X2","X4"]);
  assert.equal(await cases.getByRole("img").count(), 2);
  await noOverflow();
  await preview("crossings");
  await check("1000010000001");
  assert.deepEqual(await labels(), ["Y3","Y1","Y2","Y0","X4","X2","X3","X1"]);
  await noOverflow();
  await page.locator('[data-sample="ENWS"]').click();
  assert.equal(await cases.count(), 0);
  assert.deepEqual(await ranks(), [4,3,5,0,9,1,2,6,7,8]);
  await result.locator("summary").click();
  assert.equal(await result.locator("svg .arc").count(), 13);
  await preview("cuts");
  await noOverflow();

  await check("0");
  assert.deepEqual((await ranks()).sort(), [0,1]);
  await check("0000");
  assert.match(await result.innerText(), /local parity fails/);
  await check("11");
  assert.match(await result.innerText(), /3n − 2 bits/);
  await check("N".repeat(39));
  assert.deepEqual((await ranks()).sort((a,b) => a-b), Array.from({ length: 80 }, (_,i) => i));
  await noOverflow();
  await check("N".repeat(40));
  assert.match(await result.innerText(), /limited to 40 columns/);
  await noOverflow();
};
