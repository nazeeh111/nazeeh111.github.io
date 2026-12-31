"use strict";

// node tools/check-sweep.cjs [path to problems/14-pallet-loading]
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const {readFileSync} = require("node:fs");
const {resolve} = require("node:path");
const page = resolve(__dirname, "../research/pallet-loading");
const html = readFileSync(resolve(page, "index.html"), "utf8")
  .match(/<section aria-labelledby="sweep">[\s\S]*?<\/section>/)[0];
const {build,display} = require(resolve(page,"sweep.js"));
const {levels,tiles,steps,holes} = build();
assert.equal(tiles.length,579);
assert.deepEqual(holes,[[76,65],[97,87],[195,32],[216,54],[237,76]]);
assert.deepEqual(levels.map(p=>p[0]),[0,8,11,14,17,25,28,31,34,37,45]);
assert.deepEqual(levels.map(p=>p[1]),[13,4,6,8,10,1,3,5,7,9,0]);
assert.deepEqual(steps.map(p=>p.end),[102,141,180,219,321,360,399,438,477,579]);

const nodes = {};
function element() {
  const events = {};
  return {
    children:[], attrs:{},
    setAttribute(k,v) { this.attrs[k]=String(v); },
    replaceChildren(...children) { this.children=children; },
    addEventListener(k,cb) { events[k]=cb; },
    send(k) { assert.equal(typeof events[k],"function"); events[k](); }
  };
}
for (const [,id] of html.matchAll(/id="([^"]+)"/g)) {
  assert.ok(!nodes[id]);
  nodes[id] = element();
}
function get(s) { return nodes["sweep-"+s]; }
const slider = get("slider");
slider.value = html.match(/id="sweep-slider"[^>]+value="(\d+)"/)[1];
assert.ok(html.includes('type="range" min="1" max="10"'));
display({
  getElementById: id=>nodes[id],
  createElementNS(ns,type) {
    assert.equal(ns,"http://www.w3.org/2000/svg");
    assert.equal(type,"circle");
    return element();
  }
});
assert.equal(get("reader").hidden,false);
function boxes(d) {
  const re = /M(\d+) (\d+)h(\d+)v(\d+)h-(\d+)Z/g;
  const found = [...d.matchAll(re)];
  assert.equal(found.map(m=>m[0]).join(""),d);
  return found.map(([,x,y,w,h,u])=>{
    assert.equal(w,u);
    return [+x,+y,+w,+h];
  });
}
function check(n) {
  assert.equal(slider.value,String(n));
  assert.equal(slider.attrs["aria-valuetext"],n+" of 10 strips complete");
  assert.equal(get("step").textContent,"Strip "+n+" of 10");
  assert.equal(get("prev").disabled,n===1);
  assert.equal(get("next").disabled,n===10);
  assert.equal(get("full").disabled,n===10);
  const {start,end,gaps,join} = steps[n-1];
  const done = tiles.slice(0,end);
  const shown = [];
  for (const [name,w] of [["across",11],["up",7]]) {
    const drawn = boxes(get(name).attrs.d);
    assert.deepEqual(drawn,done.filter(tile=>tile[2]===w));
    shown.push(...drawn);
  }
  assert.deepEqual(boxes(get("later").attrs.d),tiles.slice(end));
  assert.equal(get("total").textContent,end+" tiles · "+gaps+(gaps===1?" gap":" gaps"));
  const label=get("note").textContent;
  assert.ok(label.includes("from "+levels[n-1][1]+" to "+levels[n][1]));
  assert.ok(label.includes("Add "+(end-start)+" tiles."));
  if (join) assert.ok(label.includes(holes[gaps-1].join(", ")));
  const pins = get("holes").children.map(c=>[c.attrs.cx-.5,c.attrs.cy-.5]);
  assert.deepEqual(pins,holes.slice(0,gaps));
  assert.equal(get("knots").children.length,gaps+1);
  const line = [...get("line").attrs.d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)];
  assert.equal(line.length,n+1);
  for (const [i,[,x,y]] of line.entries()) {
    assert.ok(Math.abs(x*45/314-levels[i][0])<1e-10);
    assert.ok(Math.abs((52-y)/3.2-levels[i][1])<1e-10);
  }
  const cells = new Uint8Array(314*142);
  for (const [x,y,w,h] of shown) {
    assert.ok(w*h===77 && (w===11 || w===7));
    assert.ok(x>=0 && x+w<=314 && y>=0 && y+h<=142);
    for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++)
      assert.equal(cells[314*j+i]++,0);
  }
  for (const [x,y] of pins) assert.equal(cells[314*y+x]++,0);
  if (n===10) assert.ok(cells.every(x=>x===1));
}
check(10);
for (let i=9;i>=1;--i) { get("prev").send("click"); check(i); }
for (let i=2;i<=10;++i) { get("next").send("click"); check(i); }
for (let i=10;i>=1;--i) { slider.value=String(i); slider.send("input"); check(i); }
get("full").send("click");
check(10);
if (process.argv[2]) {
  const code=[
    "import json,sys",
    "from prefix_sweeps import assess",
    "p=assess(314,142,7,11,579)",
    "assert p.optimum==579 and p.answer is True",
    "assert [list(p.tile(i)) for i in range(579)]==json.load(sys.stdin)",
    "q=assess(331475,294176,143,175,3896583)",
    "assert q.optimum==3896583 and q.answer is True",
    "assert q.tile(3896582)==(217900,284583,175,143)",
    "assert assess(331475,294176,143,175,3896584).answer is False"
  ].join("\n");
  execFileSync("python3",["-B","-c",code],{cwd:resolve(process.argv[2]),input:JSON.stringify(tiles)});
  console.log("Python agrees on all 579 tile indices and the two-sweep optimum.");
}
console.log("Checked all ten steps, controls, paths, five gaps and 44,588 cells.");
