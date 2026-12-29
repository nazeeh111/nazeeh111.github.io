// node check-chains.mjs [path/to/index.html] [path/to/recursive-chains.tex]
// The HTML, CSS and JS are checked from the same directory, without a browser.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {runInNewContext} from "node:vm";

const file = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL("../research/pallet-loading/index.html", import.meta.url);
const html = readFileSync(file, "utf8");
const script = readFileSync(new URL("chains.js", file), "utf8");
const css = readFileSync(new URL("chains.css", file), "utf8");
const section = html.match(/<section aria-labelledby="chains">([\s\S]*?)<\/section>/)?.[1];
assert.ok(section, "missing chains section");
for (const [,id] of section.matchAll(/\bid="([^"]+)"/g)) {
  assert.equal(html.split('id="' + id + '"').length, 2, "duplicate ID " + id);
}
assert.match(css, /\[data-view="gaps"\] \.chain-tally\s*\{\s*opacity:\s*1/);
assert.match(css, /@media print/);

// Figure 1 records lower left x, y, then tile width, height, columns and rows.
// The generated HTML uses the upper left as SVG origin and lists every tile.
const reference = [
  [[0,0,3,7,14,2], [0,14,7,3,6,4]],
  [[0,0,7,3,2,4], [0,12,3,7,5,2], [14,0,3,7,5,1], [14,7,7,3,2,1],
   [15,10,3,7,2,1], [15,17,7,3,1,2], [21,10,7,3,1,2], [29,0,7,3,2,3],
   [28,9,3,7,5,1], [22,16,3,7,7,1], [15,23,7,3,4,1]]
];
if (process.argv[3]) {
  const paper = readFileSync(process.argv[3], "utf8");
  const figure = paper.split("\\label{opening}")[0].split("\\begin{figure}").at(-1);
  const grids = [...figure.matchAll(/\\tilegrid((?:\{\d+\}){6})/g)];
  assert.deepEqual(grids.map(m => m[1].match(/\d+/g).map(Number)), reference.flat());
  console.log("All 13 grids match Figure 1 of", process.argv[3]);
}

const figures = [...section.matchAll(/<figure>([\s\S]*?)<\/figure>/g)];
assert.equal(figures.length, 2);
const boards = figures.map(([,figure], index) => {
  const n = 52 + index;
  const label = "chain-" + n;
  assert.ok(figure.includes('<strong>' + n + ' tiles</strong> <span>' + (1118 - 21*n) + ' empty cells</span>'));
  assert.ok(figure.includes('id="' + label + '" role="img" aria-labelledby="' + label + '-title ' + label + '-desc" viewBox="0 0 43 26"'));
  assert.ok(figure.includes('<title id="' + label + '-title">'));
  assert.ok(figure.includes('<desc id="' + label + '-desc">'));
  const [geometry, labels] = figure.split('<g class="chain-labels" transform="scale(.1)" aria-hidden="true">');
  assert.ok(labels && !labels.includes("<rect"));
  assert.doesNotMatch(geometry, /\btransform=/);
  const seen = new Map(), actual = [], empty = [];
  const groups = {};
  for (const [name,w,h,total] of [["horizontal",7,3,24],["vertical",3,7,n-24],["gaps",1,1,1118-21*n]]) {
    const body = figure.split('<g class="chain-' + name + '"')[1].split("</g>")[0];
    const rects = [...body.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"\/>/g)];
    assert.equal(rects.length, total, label + " " + name);
    if (name !== "gaps") assert.ok(figure.includes(">" + total + " " + name + "</span>"));
    let previous = -1;
    groups[name] = rects.map(match => {
      const [x,top,width,height] = match.slice(1).map(Number);
      const y = 26 - top - height;
      assert.deepEqual([width,height], [w,h]);
      assert.ok(x+w <= 43 && y >= 0, "off board");
      assert.ok(top*43+x > previous, "numbering out of reading order");
      previous = top*43+x;
      for (let u=x; u<x+w; u++) for (let v=y; v<y+h; v++) {
        const cell = u + "," + v;
        assert.ok(!seen.has(cell), label + " overlap at " + cell);
        seen.set(cell, name);
      }
      if (name === "gaps") empty.push([x,y]);
      else actual.push([x,y,w,h]);
      return {x, y:top, width, height};
    });
  }
  assert.equal([...figure.matchAll(/<rect\b/g)].length, n+empty.length);
  assert.equal(seen.size, 43*26, "incomplete cover");
  const expected = [];
  for (const [x,y,w,h,cols,rows] of reference[index]) {
    for (let i=0; i<cols; i++) for (let j=0; j<rows; j++) expected.push([x+i*w, y+j*h, w, h]);
  }
  assert.deepEqual(actual.sort(), expected.sort(), "tile coordinates diverge from Figure 1");
  const vacancies = index ? [[14,10],[14,11],[21,16],[28,7],[28,8]] : Array.from({length:26}, (_,i) => [42,i]);
  assert.deepEqual(empty.sort(), vacancies.sort(), "vacant cells");
  assert.ok(figure.includes('class="chain-tally" opacity="0"'));
  const tally = [...figure.matchAll(/<text [^>]*>(\d+)<\/text>/g)].map(m => Number(m[1]));
  assert.deepEqual(tally, index ? [2,1,2] : [26]);
  console.log(label + ": all " + n + " tiles, " + empty.length + " empty cells, " + seen.size + " cells checked");
  return groups;
});

// Run the shipped event handlers on the real coordinates. The small DOM
// substitute exercises state and labels only. Rendering is a separate check.
const modeNames = ["all","horizontal","vertical","gaps"];
const buttons = [...section.matchAll(/data-chain-view="(\w+)" aria-pressed="(true|false)"/g)].map(([,mode,pressed]) => ({
  dataset: {chainView:mode}, pressed,
  addEventListener(event, handler) { assert.equal(event,"click"); this.click = handler; },
  setAttribute(key,val) { assert.equal(key,"aria-pressed"); this.pressed = String(val); }
}));
assert.deepEqual(buttons.map(b => b.dataset.chainView), modeNames);
assert.match(section, /id="chain-views" [^>]* hidden>/);
const controls = {hidden:true, querySelectorAll: key => key === "button" && buttons};
const initial = section.match(/id="chain-note" role="status" [^>]*>([^<]+)<\/p>/)[1];
const note = {textContent:initial};
const svgs = boards.map(groups => ({
  labels: [],
  querySelector(key) {
    assert.equal(key,".chain-numbers");
    return {replaceChildren: () => this.labels.length=0, appendChild: text => this.labels.push(text)};
  },
  querySelectorAll(key) {
    return groups[key.match(/^\.chain-(horizontal|vertical) rect$/)[1]].map(rect =>
      Object.fromEntries(Object.entries(rect).map(([k,value]) => [k, {baseVal:{value}}])));
  }
}));
const viewer = {
  dataset:{},
  querySelector: key => ({"#chain-views":controls, "#chain-note":note})[key],
  querySelectorAll: key => key==="svg" && svgs
};
const document = {
  getElementById: key => key==="chain-comparison" && viewer,
  createElementNS(ns, name) {
    assert.equal(ns,"http://www.w3.org/2000/svg");
    assert.equal(name,"text");
    return {setAttribute(k,v) { this[k] = Number(v); }};
  }
};
runInNewContext(script, {document});
assert.equal(controls.hidden,false);
assert.deepEqual(buttons.map(b => b.pressed), ["true","false","false","false"]);
const messages = new Set();
for (const i of [1,2,3,3,1,0,2,0]) {
  buttons[i].click();
  const mode = modeNames[i];
  assert.equal(viewer.dataset.view,mode);
  assert.deepEqual(buttons.map(b => b.pressed), modeNames.map(name => String(name === mode)));
  assert.ok(note.textContent);
  if (i===0) assert.equal(note.textContent,initial);
  messages.add(note.textContent);
  for (const [j,svg] of svgs.entries()) {
    const target = i===1 || i===2 ? boards[j][mode] : [];
    assert.deepEqual(svg.labels.map(t => [t.x/10,(t.y-6.5)/10,Number(t.textContent)]),
      target.map(({x,y,width,height},k) => [x+width/2, y+height/2, k+1]));
  }
}
assert.equal(messages.size,4);
console.log("Four views, eight transitions, all tile number positions, button and status updates passed.");
