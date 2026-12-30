"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const base = path.join(__dirname, "../research/parallel-packets");
const read = name => fs.readFileSync(path.join(base, name), "utf8");
const show = x => BigInt(x).toLocaleString("en-US");
const source = read("index.html");
const table = source.match(/<script type="application\/json" id="trials">(.*?)<\/script>/)[1];
const rows = JSON.parse(table);
assert.equal(rows.length, 18);

function compare(folder) {
  assert.deepEqual(fs.readFileSync(path.join(folder, "paper/packets.pdf")),
                   fs.readFileSync(path.join(base, "packets.pdf")));
  const [header, ...body] = fs.readFileSync(path.join(folder, "packets/transfer.csv"), "utf8")
                               .trimEnd().split(/\r?\n/);
  const fields = header.split(",");
  // The proof reader writes a table with numbers and short unquoted labels.
  assert.deepEqual(rows, body.map(line => {
    const values = line.split(",");
    assert.equal(values.length, fields.length);
    const r = Object.fromEntries(fields.map((name, k) => [name, values[k]]));
    assert.equal(Number(r.first) + Number(r.second), 1024);
    return {center:r.center, first:Number(r.first), a:r.first_side, b:r.second_side,
            low:r.K_lo, high:r.K_hi, trials:r.trials_hi};
  }));
}

function offline() {
  function element(tag) {
    return {tag, events:{}, children:[], textContent:"",
            addEventListener(name, fn) {this.events[name] = fn;},
            append(...nodes) {this.children.push(...nodes);},
            replaceChildren() {this.children = []; this.textContent = "";},
            setAttribute(k, v) {this[k] = v;},
            getBoundingClientRect() {return {width:340};}};
  }
  const list = new Map();
  for (const m of source.matchAll(/ id="([^"]+)"/g)) {
    assert(!list.has(m[1]));
    list.set(m[1], element());
  }
  const at = k => list.get(k);
  at("trials").textContent = table;
  at("first-roots").value = "512";
  const document = {getElementById:at, createElement:element, createElementNS:(_, tag)=>element(tag)};
  const window = element();
  vm.runInNewContext(read("window.js"), {document,window}, {timeout:2000});
  assert.equal(at("upper").textContent, "9,547,190,193,416,533,047");
  for (const row of rows) {
    at("shifted").checked = row.center === "shifted";
    at("settings").events.change();
    at("first-roots").value = String(row.first);
    at("first-roots").events.input();
    assert.equal(at("count-b").textContent, String(1024-row.first));
    assert.equal(at("upper").textContent, show(row.trials));
    assert.equal(at("which-a").textContent, row.a);
    assert.equal(at("which-b").textContent, row.b);
    assert.equal(at("range").textContent, row.low + " to " + row.high);
    assert.equal(at("less").disabled, row.first === 508);
    assert.equal(at("more").disabled, row.first === 516);
    const dots = at("graph").children.filter(c=>c.tag==="circle");
    assert.equal(dots.length, 9);
    assert.equal(dots.findIndex(c=>Number(c.r)>6), row.first-508);
    assert.equal(dots[3].cy, String(Math.max(...dots.map(c=>Number(c.cy)))));
    assert.equal(at("outcome").textContent.includes("certified optimal"), row.first === 511);
    const exp = at("budget").children;
    if (row.trials.length <= 12) assert.equal(at("budget").textContent, show(row.trials));
    else {
      assert.equal(exp[0], row.trials[0]+"."+row.trials.slice(1,4)+"… × 10");
      assert.equal(exp[1].textContent, String(row.trials.length-1));
    }
  }
  at("winner").events.click();
  assert.equal(at("upper").textContent, "1,180,484");
  at("equal").events.click();
  assert.equal(at("upper").textContent, "1,078,528,616,303");
  at("less").events.click();
  assert.equal(at("upper").textContent, "1,180,484");
  console.log("Checked both controls and all 18 assignments.");
}

module.exports = async (page, width, noOverflow) => {
  const at = id => page.locator("#"+id);
  assert.equal(await at("graph").locator("circle").count(), 9);
  assert.equal(await at("upper").textContent(), "9,547,190,193,416,533,047");
  await noOverflow();
  await at("less").click();
  assert.equal(await at("cost").textContent(), "2.4356");
  assert.equal(await at("upper").textContent(), "2,596,350");
  await at("shifted").check();
  assert.equal(await at("upper").textContent(), "1,180,484");
  await at("equal").click();
  assert.equal(await at("count-a").textContent(), "512");
  await at("winner").click();
  assert.equal(await at("count-b").textContent(), "513");
  await at("check-data").locator("summary").click();
  for (const center of ["original", "shifted"]) {
    await at(center).check();
    await at("first-roots").press("Home");
    for (const row of rows.filter(r => r.center === center)) {
      if (row.first !== 508) await at("first-roots").press("ArrowRight");
      assert.equal(await at("upper").innerText(), show(row.trials));
      assert.equal(await at("range").innerText(), row.low+" to "+row.high);
      await noOverflow();
    }
  }
  console.log(width, "px, one-root transfer, two centers and 18 certified splits passed");
};

if (require.main === module) {
  if (process.argv[2]) compare(process.argv[2]);
  offline();
}
