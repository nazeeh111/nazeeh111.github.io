"use strict";

// Run with Node in this directory or as part of the Pages browser checks.
const assert = require("node:assert/strict");
const {fits, evaluate, mount, digits, cell} = require("../research/decision-tree-learning/precision/maps.js");

function inspect(tree, used = 0, seen = new Set()) {
  if (!Array.isArray(tree)) {
    assert(tree === 0 || tree === 1);
    return [1,0];
  }
  assert(!seen.has(tree));
  seen.add(tree);
  const [i,lo,hi] = tree;
  assert.equal(tree.length, 3);
  assert([1,2,4,8,16,32,64,128].includes(i));
  assert.equal(i & used, 0);
  const [a,x] = inspect(lo,used|i,seen);
  const [b,y] = inspect(hi,used|i,seen);
  return [a+b,Math.max(x,y)+1];
}

// Compare all answers with the verbal rule and against each fitted path.
function expected(x,j) {
  const bits = x.toString(2).padStart(8,"0").split("").reverse().map(Number);
  const [a,b,c,d,e,f,g,h] = bits;
  const left = a | b, right = c & d, vote = Number(e+f+g>1);
  const actual = left === right ? left : left ? vote : h;
  return [bits,actual,[vote, vote ? left : right, actual,actual][j]];
}

class Element {
  constructor() { this.handlers = {}; this.children = []; this.hidden = true; }
  setAttribute(name, val) { this[name] = val; }
  addEventListener(name,fn) { this.handlers[name] = fn; }
  click() { this.handlers.click(); }
  focus() { this.selected = true; }
  append(item) { this.children.push(item); }
}
const ids = Object.fromEntries(["lab","stages","votes","pairs","rest","start","summary","explain","verdict","route"]
  .map(id => [id,new Element()]));
for (let j=0;j<4;j++) ids.stages.append(new Element());
mount({getElementById:id => ids[id], createElement:() => new Element()});
assert.equal(ids.lab.hidden,false);
const buttons = grid => grid.children.filter(c => c.handlers.click);
const left = buttons(ids.pairs), right = buttons(ids.rest);
assert.deepEqual([left.length,right.length,ids.votes.children.length],[16,16,8]);
const index = n => cell(Math.floor(n/4),n%4);
for (let i=0;i<16;i++) assert.equal(index(index(i)),i);
const say = b => b ? "Yes" : "No";
const stats = [[261,6,3,56],[678,18,5,8],[120,36,8,0],[4752,28,7,0]];
assert.equal(fits.length,4);
for (const [j,item] of fits.entries()) {
  ids.stages.children[j].click();
  assert.deepEqual([item.states,item.leaves,item.depth,item.errors],stats[j]);
  assert.deepEqual(inspect(item.tree),[item.leaves,item.depth]);
  const mistakes = Array(16).fill(0);
  for (let x=0;x<256;x++) {
    const [bits,y,p] = expected(x,j);
    if (p!==y) ++mistakes[x%16];
    const out = evaluate(x,j);
    assert.equal(digits(x,0,8),bits.join(""));
    assert.deepEqual([out.result,out.predicted,out.right],[y,p,y===p]);
    let node = item.tree;
    for (const step of out.path) {
      const k = "ABCDEFGH".indexOf(step[0]);
      assert.equal(1<<k,node[0]);
      assert.equal(step.slice(1),"="+bits[k]);
      node = node[1+bits[k]];
    }
    assert.equal(node,p);
    if (j===1 || j===2) {
      const before = evaluate(x,j-1).path;
      assert.deepEqual(out.path.slice(0,before.length),before);
    }
    left[index(x%16)].click();
    right[index(x>>4)].click();
    assert.equal(ids.verdict.textContent,(p===y?"Correct":"Mistake")+" · Rule "+say(y)+" · Tree "+say(p));
    assert(ids.route.textContent.endsWith(out.path.join(" → ")+" → "+say(p)));
    assert.equal(right[index(x>>4)].textContent,p===y?"✓":"×");
    for (const [i,control] of ids.votes.children.entries()) {
      assert.equal(control["aria-pressed"],String(Boolean(bits[i])));
      control.click();
      const other = x ^ (1<<i);
      assert.equal(left[index(other%16)]["aria-pressed"],"true");
      assert.equal(right[index(other>>4)]["aria-pressed"],"true");
      control.click();
    }
  }
  assert.deepEqual(item.cells,mistakes);
  assert.equal(item.errors,mistakes.reduce((x,y) => x+y));
  for (const [i,btn] of left.entries()) assert.equal(btn.textContent,String(mistakes[index(i)]));
}
ids.start.click();
assert.equal(ids.verdict.textContent,"Mistake · Rule No · Tree Yes");
right[0].handlers.keydown({key:"ArrowRight",preventDefault(){}});
assert(right[1].selected);
assert.equal(right[1].tabIndex,0);
console.log("Four trees, 1,024 paths, all 8,192 single-vote changes and both mistake maps passed.");

const url = "/research/decision-tree-learning/precision/";
module.exports = async function check(page,width,target=url) {
  await page.goto(target);
  const text = id => page.locator("#"+id).innerText();
  const fitsPage = async () => assert(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth &&
    [...document.querySelectorAll(".maps,.grid,table,#votes,button")].every(e => e.scrollWidth <= e.clientWidth+1)
  ), "Overflow at "+width);
  await fitsPage();
  assert.equal(await text("verdict"),"Mistake · Rule No · Tree Yes");
  assert.equal(await page.locator("#pairs .miss").count(),1);
  assert.equal(await page.locator("#rest .miss").count(),8);
  await page.getByRole("button",{name:"Vote H",exact:true}).press("Space");
  assert.equal(await text("verdict"),"Correct · Rule Yes · Tree Yes");
  await page.locator("#start").click();
  await page.getByRole("button",{name:/Pass 3/}).click();
  assert.match(await text("route"),/H=0/);
  assert.equal(await page.locator("#rest .miss").count(),0);
  const cur = page.locator('#pairs [aria-pressed="true"]');
  await cur.press("ArrowRight");
  assert.match(await cur.getAttribute("aria-label"),/AB 01, CD 11/);
  await page.locator("#rest button").last().click();
  assert.equal(await text("verdict"),"Correct · Rule Yes · Tree Yes");
  await page.getByRole("button",{name:/Pass 1/}).click();
  assert.equal(await page.locator("#pairs .miss").count(),7);
  await page.getByRole("button",{name:/Deep fit/}).click();
  assert.match(await text("summary"),/4,752/);
  assert.equal(await page.locator("#pairs .miss").count(),0);
  await page.locator("summary").click();
  assert(await page.locator("details a").first().isVisible());
  await fitsPage();
  console.log(width,"px, linked mistake maps, keyboard, pass selection and exact replay passed");
};
module.exports.plain = async function plain(page,target=url) {
  await page.goto(target);
  assert(await page.locator("#lab").isHidden());
  assert.equal(await page.locator("tbody tr").count(),4);
  assert.match(await page.locator("article").innerText(),/1,059/);
  assert(await page.locator("figure img").evaluate(async i => { await i.decode(); return i.naturalWidth > 0; }));
};
