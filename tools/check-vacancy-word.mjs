// From the site repository, run node tools/check-vacancy-word.mjs [problem directory].
// Only the optional comparison with clean_columns.py needs Python.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import vm from "node:vm";

const dir = resolve(dirname(fileURLToPath(import.meta.url)), "../research/pallet-loading");
const read = file => readFileSync(resolve(dir, file), "utf8");
const page = read("index.html"), css = read("vacancy-word.css"), script = read("vacancy-word.js");
const sections = page.match(/<section aria-labelledby="vacancy-word">[\s\S]*?<\/section>/g);
assert.equal(sections?.length, 1);
const html = sections[0];
const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
for (const id of ids) {
  assert.match(id, /^vacancy-word(?:-|$)/);
  assert.equal(page.split('id="' + id + '"').length, 2, id);
}
for (const attr of ['href="vacancy-word.css"', 'src="vacancy-word.js" defer']) {
  assert.equal(page.split(attr).length, 2);
}
assert.match(page, /href="#vacancy-word"/);
assert.match(html, /<h2 id="vacancy-word">/);
assert.match(html, /id="vacancy-word-controls" hidden/);
assert.match(html, /role="group" aria-label="Choose a pallet size"/);
assert.match(html, /<label for="vacancy-word-column">/);
assert.match(html, /type="range" min="12" max="636" step="12" value="312" aria-describedby="vacancy-word-step"/);
assert.match(html, /id="vacancy-word-result" role="status" aria-live="polite" aria-atomic="true"/);
assert.match(html, /role="img" aria-label="[^"]+"/);
assert.equal((html.match(/<summary>/g) || []).length, 3);
assert.match(html, /702 tiles fit/);
assert.match(html, /703 tiles/);
assert.match(html, /row 0 or 12/);
assert.match(html, /only one square remains/i);
assert.doesNotMatch(script, /\b(fetch|eval|setInterval|setTimeout|innerHTML|import)\b/);
assert.doesNotMatch(css, /url\(|@import|transition:|animation:/);
for (const snippet of ["@media print", "forced-colors: active", "prefers-color-scheme: dark",
                       'button[aria-pressed="true"]', "min-height: 2.8rem", "minmax(0, 1fr)"]) {
  assert.ok(css.includes(snippet), snippet);
}
for (const match of css.matchAll(/(?:^|[{}])\s*([^{}]+)\s*\{/g)) {
  const rule = match[1].trim();
  if (!rule.startsWith("@")) for (const sel of rule.split(",")) assert.match(sel.trim(), /^[.#]vacancy-word/);
}
const bits = html.match(/<code id="vacancy-word-code">([^<]+)<\/code>/)[1];
assert.equal(bits, "01 00 00 01 01");
const word = bits.replaceAll(" ", "");
assert.equal(word, "0100000101");

function luminance(hex) {
  const c = hex.slice(1).match(/../g).map(s => parseInt(s,16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v+.055)/1.055)**2.4);
  return .2126*c[0] + .7152*c[1] + .0722*c[2];
}
function contrast(a,b) {
  const x=luminance(a), y=luminance(b);
  return (Math.max(x,y)+.05) / (Math.min(x,y)+.05);
}
const site = read("../style.css");
assert.match(site, /:focus-visible\s*\{[^}]*outline:/);
const themes = [...site.matchAll(/:root\s*\{([^}]*)\}/g)]
  .map(m => Object.fromEntries([...m[1].matchAll(/--(\w+):\s*(#[0-9a-f]{6})/gi)].map(z => z.slice(1))))
  .filter(t => t.ink && t.paper && t.panel && t.accent && t.muted);
assert.ok(themes.length >= 2);
for (const t of themes.slice(0,2)) {
  for (const bg of [t.paper,t.panel]) for (const fg of [t.ink,t.muted,t.accent]) {
    assert.ok(contrast(fg,bg)>=4.5, [fg,bg].join(" "));
  }
}
for (const paint of ["#92ced2","#f7dfac"]) {
  assert.ok(contrast(paint,"#18394c")>=3);
  for (const ink of ["#a52740","#be3450"]) assert.ok(contrast(paint,ink)>=3);
}

assert.ok(contrast(themes[0].paper,"#a52740")>=3 && contrast(themes[1].paper,"#be3450")>=3);
assert.ok(css.includes("#be3450"));
assert.match(html,/round each tile’s lower left coordinates/);

// Compute the forced locations for one vacant cell using only direct
// coloring sums and candidate tile intersections at the four walls.
const W=649;
function covering(H,x,y) {
  const list=[];
  for (const [w,h] of [[3,4],[4,3]]) {
    for (let i=Math.max(0,x-w+1);i<=Math.min(x,W-w);i++) {
      for (let j=Math.max(0,y-h+1);j<=Math.min(y,H-h);j++) list.push([i,j,w,h]);
    }
  }
  return list;
}
function hit([u,v,w,h],x,y) { return u<=x && x<u+w && v<=y && y<v+h; }
function disjoint([x,y,w,h],[u,v,p,q]) { return x+w<=u || u+p<=x || y+h<=v || v+q<=y; }
function edgeImpossible(H,x,y) {
  const horizontal = y===0 || y===H-1;
  const next = horizontal ? [x, y===0 ? 1 : H-2] : [x===0 ? 1 : W-2, y];
  for(const t of covering(H,...next)) {
    if(hit(t,x,y)) continue;
    const neighbor = horizontal ? [x===t[0] ? x+1 : x-1,y] : [x,y===t[1] ? y+1 : y-1];
    assert.ok(neighbor[0]>=0 && neighbor[0]<W && neighbor[1]>=0 && neighbor[1]<H);
    assert.ok(covering(H,...neighbor).every(r => hit(r,x,y) || !disjoint(r,t)));
  }
}
function survivors(H) {
  const good = new Uint8Array(W*H).fill(1);
  for (const m of [3,4]) {
    const weight = x => x%m ? -1 : m-1;
    const sum = (x,n) => Array.from({length:n},(_,i)=>weight(i+x)).reduce((r,s)=>r+s,0);
    const whole = sum(0,W)*sum(0,H);
    assert.equal(whole,(m-1)**2);
    for (const [w,h] of [[3,4],[4,3]]) {
      const cols = Array.from({length:W-w+1},(_,x)=>sum(x,w));
      const rows = Array.from({length:H-h+1},(_,y)=>sum(y,h));
      for (const u of cols) for (const v of rows) assert.ok(u*v===0);
    }
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(weight(x)*weight(y)!==whole)good[y*W+x]=0;
  }
  const result=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(good[y*W+x]) {
    if(x===0 || x===W-1 || y===0 || y===H-1)edgeImpossible(H,x,y);
    else result.push([x,y]);
  }
  return result;
}
const positions = Array.from({length:53},(_,i)=>12*(i+1));
assert.deepEqual(survivors(13), []);
assert.deepEqual(survivors(25), positions.map(x=>[x,12]));

class Element {
  constructor(tag) {
    this.tag=tag;
    this.attrs={};
    this.dataset={};
    this.listeners={};
    this.textContent="";
    this.children=[];
  }
  setAttribute(k,v) { this.attrs[k]=String(v); }
  replaceChildren(...children) { this.children=children; }
  addEventListener(k,fn) {
    assert.ok(!this.listeners[k]);
    this.listeners[k]=fn;
  }
}
function mount(x, inspect=false) {
  const el=Object.fromEntries(ids.map(id=>[id,new Element("div")]));
  const get=s=>el["vacancy-word-"+s];
  const options=[...html.matchAll(/<button type="button" data-vacancy-height="(\d+)" aria-pressed="(\w+)">([^<]+)<\/button>/g)];
  assert.deepEqual(options.map(m=>m.slice(1)),[["25","true","649 × 25"],["13","false","649 × 13"]]);
  const buttons=options.map(([,size,pressed,name])=>{
    const b=new Element("button");
    b.dataset.vacancyHeight=size;
    b.setAttribute("aria-pressed",pressed);
    b.textContent=name;
    return b;
  });
  get("controls").hidden=true;
  get("controls").querySelectorAll=q=>{ assert.equal(q,"[data-vacancy-height]"); return buttons; };
  get("column").value=String(x);
  get("code").textContent=bits;
  const api={document:{
    getElementById(id){ assert.ok(el[id],id); return el[id]; },
    createElementNS(ns,tag) {
      assert.equal(ns,"http://www.w3.org/2000/svg");
      assert.ok(["path","text","rect"].includes(tag));
      return new Element(tag);
    }
  }};
  const probe=inspect ? script.replace("function draw(state)", "globalThis.plan = packing; globalThis.matches = matches; function draw(state)") : script;
  vm.runInNewContext(probe,api,{timeout:1000});
  assert.equal(get("controls").hidden,false);
  return {get,buttons,plan:api.plan,matches:api.matches};
}
const {plan,matches}=mount(312,true);
for(const height of [13,25]) {
  const state=plan(height,312);
  for(let k=0;k<1024;k++) {
    const text=k.toString(2).padStart(10,"0");
    assert.equal(matches(state,text),height===25 && text===word);
  }
  for(const invalid of ["",word+"0",word.slice(1),word.slice(1)+"x"])assert.equal(matches(state,invalid),false);
}
const app=mount(312);
const snapshots={};
const fallback=html.match(/<svg id="vacancy-word-map"[\s\S]*?<\/svg>/)[0];
function attrs(s) { return Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>m.slice(1))); }
function graphic(get) {
  const render=node=>{
    const aa=Object.entries(node.attrs).map(([k,v])=>k+'="'+v+'"').join(" ");
    return "<"+node.tag+" "+aa+">"+node.textContent+"</"+node.tag+">";
  };
  let svg=fallback;
  for(const id of ["tiles","marks"]) {
    const group=get(id);
    svg=svg.replace(new RegExp('(<g id="vacancy-word-'+id+'"[^>]*>)[\\s\\S]*?<\\/g>'),
      (_,start)=>start+group.children.map(render).join("")+"</g>");
  }
  return svg.replace(/viewBox="[^"]+"/,'viewBox="'+get("map").attrs.viewBox+'"')
    .replace(/height="368"/,'height="'+get("map").attrs.height+'"')
    .replace(/transform="[^"]+"/,'transform="'+get("tiles").attrs.transform+'"')
    .replace(/aria-label="[^"]+"/,'aria-label="'+get("map").attrs["aria-label"]+'"');
}

let states=0, painted=0;
function geometry(H,x) {
  const p=plan(H,x);
  assert.equal(matches(p,word),H===25);
  assert.equal(p.H,H);
  assert.equal(p.x,x);
  assert.equal(p.target,H===25?1352:703);
  assert.equal(p.count,H===25?1352:702);
  assert.equal(p.empty,H===25?1:13);
  assert.equal(p.grids.length,H===25?8:4);
  const board=new Uint8Array(W*H);
  const local=[];
  let count=0;
  for(const [u,v,w,h,n,r] of p.grids) {
    assert.ok([u,v,w,h,n,r].every(Number.isInteger));
    assert.ok(u>=0 && v>=0 && n>=1 && r>=1 && u+n*w<=W && v+r*h<=H);
    assert.ok(w*h===12 && w+h===7);
    for(let i=0;i<n;i++)for(let j=0;j<r;j++) {
      const left=u+i*w, low=v+j*h;
      for (let yy=low;yy<low+h;yy++)for (let xx=left;xx<left+w;xx++) {
        assert.equal(board[yy*W+xx]++,0);
      }
      for (const side of [-1,1]) {
        const col=x+side;
        if(left<=col && col<left+w)local.push([left-x,low,w,h,side<0?"#92ced2":"#f7dfac"]);
      }
      count++;
    }
  }
  assert.equal(count,p.count);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++) {
    const gap = i===x && (H===13 || j===12);
    assert.equal(board[j*W+i],Number(!gap));
    if(gap)local.push([0,j,1,1,"#a52740"]);
  }
  return local;
}

function examine({get,buttons},H,x) {
  assert.equal(get("number").textContent,String(x));
  assert.equal(get("code").textContent,bits);
  assert.deepEqual(buttons.map(b=>b.attrs["aria-pressed"]),H===25?["true","false"]:["false","true"]);
  assert.equal(get("area").textContent,H===25?"649 × 25 = 1,352 × 12 + 1":"649 × 13 = 703 × 12 + 1");
  assert.equal(get("answer").textContent,H===25?"1,352 tiles fit.":"702 tiles fit. 703 cannot.");
  assert.match(get("why").textContent,H===25?/row 12/:/13 empty squares/);
  assert.equal(get("verdict").textContent,H===25?"Accepted for 1,352 tiles":"Rejected for 703 tiles");
  assert.ok(get("map").attrs["aria-label"].endsWith("column "+x+"."));
  const floor=30+H*12;
  assert.equal(get("map").attrs.viewBox,"0 0 272 "+(floor+38));
  assert.equal(get("map").attrs.height,String(floor+38));
  assert.equal(get("tiles").attrs.transform,"translate(130 "+floor+") scale(12 -12)");
  const pieces=get("tiles").children.map(({tag,attrs:a})=>{
    assert.equal(tag,"rect");
    assert.ok(+a.x>=-4 && +a.x+ +a.width<=5 && +a.y>=0 && +a.y+ +a.height<=H);
    return [+a.x,+a.y,+a.width,+a.height,a.fill];
  });
  const target=geometry(H,x);
  assert.deepEqual(pieces.map(String).sort(),target.map(String).sort());
  const marks=get("marks").children;
  const labels=marks.filter(node=>node.tag==="text");
  assert.deepEqual(labels.map(n=>n.textContent),
    H===25?["Column "+(x-1),"13","12","Column "+(x+1),"12","13","Column "+x]:
           ["Column "+(x-1),"13","Column "+(x+1),"13","Column "+x]);
  for(const t of labels) {
    assert.ok(+t.attrs.x>=0 && +t.attrs.x<=272 && +t.attrs.y>=+t.attrs["font-size"] && +t.attrs.y<floor+38);
  }
  const braces=marks.filter(n=>n.tag==="path").map(n=>n.attrs.d);
  assert.deepEqual(braces,H===25
    ?["M76 330h-8V174h8","M76 174h-8V30h8","M196 330h8V186h-8","M196 186h8V30h-8","M110 16H124V24 M162 16H148V24","M120 23h8l-4 6Z M144 23h8l-4 6Z","M130 341l6 -8 6 8Z"]
    :["M76 186h-8V30h8","M196 186h8V30h-8","M110 16H124V24 M162 16H148V24","M120 23h8l-4 6Z M144 23h8l-4 6Z","M130 197l6 -8 6 8Z"]);
  states++;
}
function sameFallback(get) {
  for(const name of ["tiles","marks"]) {
    const group=fallback.split('id="vacancy-word-'+name+'"')[1].split("</g>")[0];
    const nodes=[...group.matchAll(/<(rect|text|path)\b([^>]+?)(?:\/>|>([^<]+)<\/text>)/g)]
      .map(([,tag,a,text])=>[tag,attrs(a),text||""]);
    assert.deepEqual(nodes,get(name).children.map(e=>[e.tag,e.attrs,e.textContent]));
  }
  assert.match(fallback,/viewBox="0 0 272 368"/);
  assert.match(fallback,/transform="translate\(130 330\) scale\(12 -12\)"/);
  for(const id of ["answer","area","why","verdict","number"]) {
    assert.ok(html.includes('id="vacancy-word-'+id+'"'+(id==="number"?' aria-hidden="true"':'')+
                            '>'+get(id).textContent+'<'),id);
  }
}
sameFallback(app.get);
snapshots.fallback=fallback;
for(const H of [25,13]) {
  app.buttons[H===25?0:1].listeners.click();
  for(const x of positions) {
    app.get("column").value=String(x);
    app.get("column").listeners.input();
    examine(app,H,x);
    painted+=H===25?1352:702;
    if(x===312)snapshots[H]=graphic(app.get);
  }
}
for(const x of [12,312,636]) {
  const restored=mount(x);
  examine(restored,25,x);
  for(const i of [1,1,0,1,0]) {
    restored.buttons[i].listeners.click();
    restored.get("column").listeners.change();
    examine(restored,i?13:25,x);
  }
}
vm.runInNewContext(script,{document:{getElementById(){return null;}}},{timeout:1000});
console.log("PASS displayed records agree with all 2,048 ten-bit trials on the two constructions");
console.log("PASS exact coloring and edge tests leave 53 possible single squares at height 25, none at 13");
console.log("PASS 106 full layouts, "+painted+" tiles, every local rectangle and empty cell, all bracket positions");
console.log("PASS "+states+" UI states including restored columns, repeated controls, fallback and missing widget");
console.log("PASS unique page IDs, navigation, accessible controls, scoped CSS and light/dark color contrast");
if (process.argv[2]) {
  const py=String.raw`
import json,sys
from clean_columns import _decode, encode, verify
word="0100000101"
for H,n in [(25,1352),(13,703)]:
    passed=[format(k,"010b") for k in range(1024) if verify(649,H,3,4,n,format(k,"010b"))]
    assert passed==([word] if H==25 else [])
for x in range(12,637,12):
    assert encode(3,4,1,[(x,[1])])==word
seam,wall,frames,final=_decode(649,25,3,4,1352,word,True)
assert len(frames)==1
start,z,left,right=frames[0]
assert start==0 and z==[1]
tiles=[]
for face,side in [(left,-1),(right,1)]:
    y=0
    for shift in (0,1):
        for w in (3,4):
            h=12//w
            for _ in range(face.get((w,shift),0)):
                tiles.append([shift-w if side<0 else shift,y,w,h])
                y+=h
    assert y==25
print(json.dumps(tiles))
`;
  const run=spawnSync("python3",["-B","-c",py],{cwd:resolve(process.argv[2]),encoding:"utf8"});
  assert.equal(run.status,0,run.stderr||String(run.error));
  const drawn=geometry(25,312).filter(t=>t[2]>1).map(t=>String(t.slice(0,4))).sort();
  assert.deepEqual(JSON.parse(run.stdout).map(String).sort(),drawn);
  console.log("PASS clean_columns.py, all 2,048 ten-bit trials, 53 start encodings and 16 physical neighbors");
}
if (process.env.VACANCY_WORD_SNAPSHOTS==="1") console.log(JSON.stringify({snapshots,themes:themes.slice(0,2)}));
