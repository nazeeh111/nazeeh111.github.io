// Native Node.js + the Python standard library. No browser, npm or network.
// Pass the mathematics problem directory for the cross-repository checks.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import vm from "node:vm";

const home = dirname(fileURLToPath(import.meta.url));
const base = resolve(home,"../research/pallet-loading");
const file = resolve(base,"index.html");
const refs = process.argv[2] ? resolve(process.argv[2]) : null;
const read = f => readFileSync(f, "utf8");
const page = read(file);
const section = page.match(/<section aria-labelledby="pinwheel">[\s\S]*?<\/section>/g);
assert.equal(section?.length, 1, "one pinwheel section");
const html = section[0];
const js = read(resolve(base, "pinwheel.js"));
const css = read(resolve(base, "pinwheel.css"));
const svg = html.match(/<svg\b[\s\S]*?<\/svg>/)[0];
const text = html.replace(/<[^>]+>/g," ").replace(/\s+/g," ");
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
assert.equal(ids.length,new Set(ids).size);
for (const id of ids) assert.equal(page.split('id="'+id+'"').length,2, "duplicate "+id);
for (const m of html.matchAll(/aria-(?:labelledby|describedby)="([^"]+)"/g)) {
  for (const id of m[1].split(" ")) assert.ok(ids.includes(id),"missing label "+id);
}
assert.match(html, /<h2 id="pinwheel">/);
assert.match(html, /<fieldset aria-describedby="pinwheel-rule">\s*<legend>Remainders after division by 4<\/legend>/);
assert.match(html, /id="pinwheel-controls" hidden/);
assert.match(html, /id="pinwheel-result" role="status" aria-live="polite" aria-atomic="true"/);
assert.match(html, /<details\b[\s\S]*?<summary>.*?<\/summary>/);
assert.match(html, /role="img" aria-labelledby="pinwheel-title pinwheel-desc"/);
assert.doesNotMatch(html, /<script|<style|on(?:change|input|click)=|(?:href|src)=/i);
assert.doesNotMatch(css, /@import|url\(|animation:|transition:/);
assert.doesNotMatch(js, /\b(fetch|eval|import|setInterval|setTimeout|XMLHttpRequest|innerHTML)\b/);
for(const rule of ["prefers-color-scheme: dark","forced-colors: active","@media print","var(--accent)","min-height: 2.8rem"]) {
  assert.ok(css.includes(rule),rule);
}
assert.match(text, /24 tiles/);
assert.match(text, /3 × 4 \+ 2 × 5 = 22/);
assert.match(text, /12 \+ 10 = 22 tiles, contradicting 24/);
assert.match(text, /\(\+1, −1\)[\s\S]*?Only this choice fails/);
assert.match(text, /\(−1, −1\)[\s\S]*?test is inconclusive[\s\S]*?pinwheel proves that all 24 fit/);
{
  assert.equal((page.match(/href="pinwheel\.css"/g)||[]).length,1);
  assert.equal((page.match(/src="pinwheel\.js" defer/g)||[]).length,1);
  assert.match(page, /href="#pinwheel"/);
}

// Use the exact geometry of the stored SVG, and reconstruct the proof fixture
// independently from the four grids in the reference function's syntax tree.
const tiles = [...svg.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"\s*\/>/g)]
  .map(m=>m.slice(1).map(Number));
assert.equal(tiles.length,24);
assert.equal((svg.match(/<rect\b/g)||[]).length,24);
assert.deepEqual([...svg.matchAll(/transform="([^"]+)"/g)].map(m=>m[1]),["translate(0 22) scale(1 -1)"]);
if (refs) {
const py = String.raw`
import ast,inspect,io,json,sys
from contextlib import redirect_stdout
from itertools import product
from xml.etree import ElementTree as ET
from return_sweeps import Board, solve
from verify_ties import ring
with redirect_stdout(io.StringIO()): ring()
root=ET.fromstring(sys.stdin.read())
assert root.get("viewBox")=="0 0 22 22"
space="{http://www.w3.org/2000/svg}"
g=root.find(space+"g")
assert g.get("transform")=="translate(0 22) scale(1 -1)"
assert [e.get("d") for e in g.findall(space+"path")]==["M10 10h2v2h-2Z","M11 10v2m-1-1h2"]
rects=root.findall(".//"+space+"rect")
assert len(rects)==24 and all(z.get("transform")==None for z in rects)
actual=[[int(t.get(key)) for key in ("x","y","width","height")] for t in rects]
loops=[s for s in ast.walk(ast.parse(inspect.getsource(ring))) if isinstance(s,ast.For) and isinstance(s.iter,ast.List)]
assert len(loops)==1
tiles=[]
for x,y,w,h in ast.literal_eval(loops[0].iter):
    for i,j in product(range((12 if w==4 else 10)//w),range((12 if h==4 else 10)//h)):
        tiles.append([x+i*w,y+j*h,w,h])
assert sorted(actual)==sorted(tiles)
queries=[]
for s in (1,-1):
    b=Board.make(22,22,4,5,(s,-1))
    answer,layout=solve(22,22,4,5,signs=(s,-1))
    queries.append([s,b.tied,b.count,b.floor,answer])
print(json.dumps([actual,queries]))
`;
const run = spawnSync("python3",["-B","-c",py],{cwd:refs,encoding:"utf8",input:svg});
assert.equal(run.status,0,run.stderr || String(run.error));
const [fromPython,queries]=JSON.parse(run.stdout);
assert.deepEqual(tiles,fromPython);
assert.deepEqual(queries,[[1,true,24,22,false],[-1,true,24,12,null]]);
const replay=spawnSync("python3",["-B","verify_ties.py"],{cwd:refs,encoding:"utf8"});
assert.equal(replay.status,0,replay.stderr);
assert.match(replay.stdout,/--signs 1 -1 impossible for selected products/);
assert.match(replay.stdout,/--signs -1 -1 inconclusive/);
assert.match(replay.stdout,/PASS/);

console.log("The board and both sign choices agree with the Python checks.");
}

const covered = new Set();
for(const [x,y,w,h] of tiles){
  assert.ok(x>=0 && y>=0 && x+w<=22 && y+h<=22 && w*h===20 && w+h===9);
  for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++) {
    const z=22*j+i;
    assert.ok(!covered.has(z),"overlap at "+i+","+j);
    covered.add(z);
  }
}
const cells=Array.from({length:484},(_,i)=>i);
const gaps=cells.filter(z=>!covered.has(z));
assert.deepEqual(gaps,[230,231,252,253]);
assert.equal(covered.size,480);
assert.equal(tiles.filter(t=>t[2]===5).length,12);
assert.equal(Math.floor(484/20),tiles.length);
const sums=[];
for(let wide=0;wide<=5;wide++) for(let tall=0;tall<=4;tall++)
  if(4*wide+5*tall===22)sums.push([wide,tall]);
assert.deepEqual(sums,[[3,2]]);
for(const [width,residue,expected] of [[4,2,5],[4,0,6],[5,2,4]]){
  const sample=cells.slice(0,22).filter(i=>i%width===residue);
  assert.equal(sample.length,expected);
  const columnList=sample.slice(0,-1).join(", ")+" and "+sample.at(-1);
  assert.ok(text.includes("Columns "+columnList+" must be full"),columnList);
  for(const [x,,w] of tiles.filter(t=>t[2]===width))
    assert.equal(sample.filter(i=>x<=i && i<x+w).length,1);
  if (residue!==2 || width===5) {
    for(const x of sample){
      const across=tiles.filter(([left,,w])=>left<=x && x<left+w);
      assert.deepEqual(across.map(t=>t[2]).sort(),[4,4,5,5,5]);
    }
  }
}

// Exercise the real script with the markup's control values and defaults.
// Only the DOM operations the fragment actually uses are supplied.
const options=[...html.matchAll(/<label><input type="radio" name="pinwheel-pair" value="(\d)"( checked)?> ([^<]+)<\/label>/g)];
assert.deepEqual(options.map(m=>[m[1],!!m[2],m[3]]),[["0",false,"0 or 1"],["2",true,"2 or 3"]]);
function mount(restored=false){
  const elements=Object.fromEntries(ids.map(id=>[id,{attrs:{},setAttribute(k,v){this.attrs[k]=String(v);}}]));
  const choices=options.map(([,value,checked])=>({
    value, checked:restored? !checked : !!checked, addEventListener(event,fn){
      assert.equal(event,"change");this.change=fn;
    }
  }));
  const controls=elements["pinwheel-controls"];
  controls.hidden=true;
  controls.querySelectorAll=sel=>{
    assert.equal(sel,'input[name="pinwheel-pair"]');return choices;
  };
  const rings=elements["pinwheel-rings"];
  rings.replaceChildren=(...dots)=>{rings.dots=dots;};
  const document={
    getElementById(id){assert.ok(Object.hasOwn(elements,id),id);return elements[id];},
    createElementNS(ns,tag){
      assert.equal(ns,"http://www.w3.org/2000/svg");assert.equal(tag,"circle");
      return {attrs:{},setAttribute(k,v){this.attrs[k]=String(v);}};
    }
  };
  vm.runInNewContext(js,{document},{timeout:1000});
  assert.equal(controls.hidden,false);
  assert.ok("data-ready" in elements["pinwheel-demo"].attrs);
  function check(target){
    const first=Number(target);
    const valid=i=>[first,first+1].includes(i%4) && [0,1].includes(i%5);
    const allowed=cells.filter(z=>valid(z%22) && valid(Math.floor(z/22)));
    const seen=rings.dots.map(({attrs:d})=>{
      const x=d.cx-.5,y=d.cy-.5,z=22*y+x;
      assert.ok(Number.isInteger(x) && Number.isInteger(y) && +d.r>0 && +d.r<.4);
      assert.equal(d.stroke==="white",gaps.includes(z));
      return z;
    });
    assert.deepEqual(seen.sort((a,b)=>a-b),allowed);
    const count=gaps.filter(z=>allowed.includes(z)).length;
    assert.equal(count,first===0?0:4);
    assert.equal(allowed.length,first===0?36:16);
    assert.equal(elements["pinwheel-count"].textContent,count+" of 4 empty cells match");
    assert.match(elements["pinwheel-note"].textContent,
                 first===0?/other pair still allows all 24 tiles/:/pinwheel works/);

  }
  check(restored?"0":"2");
  for (const index of [0,1,0,0,1,1,0,1]){
    choices.forEach((radio,j)=>{radio.checked=j===index;});
    choices[index].change();
    check(choices[index].value);
  }
}
mount();mount(true);
vm.runInNewContext(js,{document:{getElementById(){return null;}}},{timeout:1000});
console.log("PASS 24 tiles | 12 wide, 12 tall | 480 covered cells, four central holes");
console.log("PASS 36 or 16 candidate cells | 0 or 4 center matches");
console.log("PASS 18 control states including restored selection | native radio labels, status and fallback");
console.log("PASS each sampled tile counted once | first choice forces 22, pinwheel attains 24");
