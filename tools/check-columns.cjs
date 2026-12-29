"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const dir = path.join(__dirname, "../research/cqc-2x3");
const { columnChoice } = require(path.join(dir, "columns.js"));
const source = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const code = fs.readFileSync(path.join(dir, "columns.js"), "utf8");
const view = source.split('<section id="three-columns">')[1].split("</section>")[0];
assert.match(source, /<script src="columns\.js" defer><\/script>/);
assert.match(view, /\/[a-f0-9]{40}\/problems\/cqc-2x3\/paper\/columns\.pdf/);
assert.match(view, /min="-100" max="100" value="30" step="1"/);
assert.match(view, /<label for="column-score">Third score<\/label>/);

const fields = new Map();
for (const match of view.matchAll(/id="column-([a-z-]+)"([^>]*)>([^<]*)/g)) {
  const [, key, attrs, body] = match;
  assert(!fields.has(key));
  const fieldsAtStart = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1],m[2]]));
  fields.set(key, {
    textContent: body, ...fieldsAtStart,
    addEventListener(event, fn) { this[event] = fn; },
    setAttribute(attr, value) { this[attr] = String(value); },
    focus() { this.focused = true; }
  });
}
const item = key => fields.get(key);
const buttons = [...view.matchAll(/<button type="button" data-step="(-?\d+)">/g)].map(m => ({
  dataset:{step:m[1]},addEventListener(event, fn){ this[event] = fn; }
}));
assert.deepEqual(buttons.map(b=>b.dataset.step), ["-100","0","50"]);
item("presets").querySelectorAll = () => buttons;
const snapshot = () => [item("distance").x, item("distance").textContent, item("chosen").cx,
  item("bracket").d, item("marker").transform, item("desc").textContent, item("result").textContent, item("value").textContent];
const fallback = snapshot();
vm.runInNewContext(code, {document: {getElementById(id) {return item(id.replace(/^column-/, ""));}}});
assert.equal(item("controls").hidden, false);
assert.deepEqual(snapshot(), fallback);

for (const x of [NaN, 1.5, "30", null, -101, 101]) assert.throws(() => columnChoice(x), RangeError);
for (let j=-100;j<=100;j++) {
  const slider=item("score");
  slider.value=String(j);
  slider.input();
  const trial = columnChoice(j);
  const t=j/100, a=Math.abs(-0.5-t), b=Math.abs(0.5-t);
  const far = 0.5+Math.abs(t);
  assert(far>=0.5 && Math.abs(far-Math.max(a,b))<1e-14);
  assert.equal(item("distance").textContent, far.toFixed(2));
  assert.equal(item("chosen").cx,j<0?"302":"122");
  assert.equal(item("score")["aria-valuetext"],t.toFixed(2).replace("-","−"));
  assert.equal(item("value").textContent, slider["aria-valuetext"]);
  assert.equal(item("distance").x,String((trial.fixed+trial.point)/2));
  assert.equal(item("marker").transform,"translate("+trial.point+" 0)");
  assert.equal(item("bracket").d,"M"+trial.fixed+" 47V35H"+trial.point+"V47");
  assert(Math.abs((trial.point - 32)/360 - (t+1)/2)<1e-14);
  assert.equal(item("result").textContent, trial.message);
  assert.equal(item("desc").textContent, trial.description);
  assert.equal(trial.left,Math.round(a*100));
  assert.equal(trial.right,Math.round(b*100));
}
for (const button of buttons) {
  item("score").focused=false;
  button.click();
  assert(item("score").focused);
  assert.equal(item("score").value,button.dataset.step);
}
console.log("All 201 third scores, the printed diagram, both collisions, the tie and three shortcuts passed.");
