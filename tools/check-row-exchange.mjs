// From the site repository: node tools/check-row-exchange.mjs [absolute problem folder]
// Default needs only Node. The optional folder supplies exchange_strands.py.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import vm from "node:vm";

const folder = resolve(dirname(fileURLToPath(import.meta.url)), "../research/pallet-loading");
const read = name => readFileSync(resolve(folder,name),"utf8");
const page = read("index.html");
const sections = page.match(/<section aria-labelledby="exchange-rows">[\s\S]*?<\/section>/g);
assert.equal(sections?.length,1);
const html=sections[0], css=read("row-exchange.css"), code=read("row-exchange.js");
const words=html.replace(/<[^>]+>/g,"").replace(/\s+/g," ");
const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
for(const id of ids) assert.equal(page.split('id="'+id+'"').length,2,"duplicate "+id);
assert.equal(page.split('href="row-exchange.css"').length,2);
assert.equal(page.split('src="row-exchange.js" defer').length,2);
assert.match(page,/href="#exchange-rows"/);
assert.match(html,/<h2 id="exchange-rows">/);
assert.match(html,/id="row-exchange-controls" hidden/);
assert.match(html,/role="group" aria-label="[^"]+"/);
assert.match(html,/id="row-exchange-result" role="status" aria-live="polite" aria-atomic="true"/);
assert.match(html,/<label><input id="row-exchange-large" type="checkbox" aria-label="Try a = 2 to the power of 4096 plus 1">/);
assert.match(html,/viewBox="0 0 600 210" role="img" aria-label="[^"]+"/);
assert.match(words,/Four tiles still fit if we can move the gaps/);
assert.match(words,/first common cut at 21 is ten units too late/);
assert.match(words,/Width 2b puts that cut beyond the pallet, but still fits four tiles when the gaps can move/);
assert.doesNotMatch(code,/\b(fetch|eval|setInterval|setTimeout|innerHTML|import)\b/);
assert.doesNotMatch(css,/url\(|@import|transition:|animation:/);
for(const s of ["@media print","forced-colors: active","prefers-color-scheme: dark",
                 'button[aria-pressed="true"]',"min-height: 2.8rem","overflow-wrap: anywhere"]) assert.ok(css.includes(s),s);
for(const block of css.matchAll(/(?:^|[{}])\s*([^{}]+)\s*\{/g)){
  const rule=block[1].trim();
  if(!rule.startsWith("@"))for(const one of rule.split(","))assert.match(one.trim(),/^[.#]row-exchange/);
}

const A=(1n<<4096n)+1n;
const modes=["wide","short","free"];
const cases=[5n,7n,11n,A];
const textData=x=>JSON.stringify(x,(_,v)=>typeof v==="bigint"?v.toString():v);
const actual=[];
let changes=0;

class Element {
  constructor(tag){this.tag=tag;this.attrs={};this.children=[];this.textContent="";this.events={};}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,f){assert.ok(!this.events[k]);this.events[k]=f;}
  replaceChildren(...nodes){this.children=nodes;}
}

function mount(restored) {
  const els=Object.fromEntries(ids.map(id=>[id,new Element("container")]));
  const item=s=>els["row-exchange-"+s];
  const options=[...html.matchAll(/<button type="button" data-row-exchange="(\w+)" aria-pressed="(\w+)">([^<]+)<\/button>/g)];
  assert.deepEqual(options.map(m=>[m[1],m[2]]),[["wide","true"],["short","false"],["free","false"]]);
  const buttons=options.map(([,mode,pressed,label])=>{
    const b=new Element("button");b.dataset={rowExchange:mode};
    b.textContent=label;b.setAttribute("aria-pressed",pressed);return b;
  });
  item("controls").querySelectorAll=q=>{assert.equal(q,"[data-row-exchange]");return buttons;};
  item("numbers").hidden=item("controls").hidden=true;
  item("large").checked=restored;
  const document={
    getElementById(id){assert.ok(els[id],id);return els[id];},
    createElement(tag){assert.ok(["dt","dd"].includes(tag));return new Element(tag);},
    createElementNS(ns,tag){
      assert.equal(ns,"http://www.w3.org/2000/svg");
      assert.ok(["rect","path","text"].includes(tag));return new Element(tag);
    }
  };
  // Inspect the helper from the installed script without adding globals to
  // the live widget. UI assertions below execute the unmodified script.
  const instrumented=code.replace("function draw(", "globalThis.probe=plan; function draw(");
  const clone={document:{...document,getElementById(id){
    if(id==="row-exchange-controls")return {querySelectorAll(){return [];}};
    return new Element("container");
  }}};
  vm.runInNewContext(instrumented,clone,{timeout:1000});
  vm.runInNewContext(code,{document},{timeout:1000});
  assert.equal(item("controls").hidden,false);
  assert.equal(item("numbers").hidden,false);
  const current=()=>buttons.find(b=>b.attrs["aria-pressed"]==="true").dataset.rowExchange;
  function check(mode,big){
    assert.equal(current(),mode);
    assert.equal(buttons.filter(b=>b.attrs["aria-pressed"]==="true").length,1);
    assert.deepEqual(buttons.map(b=>b.textContent),
      big?["b² · Fixed gaps","2b · Fixed gaps","2b · Free gaps"]:
          ["49 · Fixed gaps","14 · Fixed gaps","14 · Free gaps"]);
    const p=clone.probe(big?A:5n,mode);
    const {a,b,W,H,cut,end,holes,grids,capacity}=p;
    const values=item("values").children;
    const exact=values.filter(e=>e.tag==="dd").map(e=>BigInt(e.textContent));
    assert.deepEqual(exact,[a,b,W,H,capacity,...(mode==="free"?[]:[cut,end])]);
    const result=item("answer").textContent,why=item("why").textContent;
    assert.ok(item("map").attrs["aria-label"].includes(why));
    if(mode==="wide"){
      assert.equal(capacity,2n*a+6n);
      if(big) {
        assert.match(result,/1,234 digits/);assert.match(why,/2,466-digit/);
        assert.match(item("key").textContent,/Schematic/);
      } else assert.match(result,/16 tiles fit.*at 21/);
    }else if(mode==="short"){
      assert.match(result,/Four tiles cannot fit with these fixed gaps/);
      assert.match(why,/first two tiles/);
      if(!big)assert.match(why,/at 11.*at 21/);
    }else{
      assert.match(result,/Four tiles fit when the empty space can move/);
      assert.match(why,big?/Two straight rows/:/4 × 7 gap/);
    }

    const drawing=item("drawing").children;
    const rects=drawing.filter(e=>e.tag==="rect");
    const marks=drawing.filter(e=>e.tag==="path" && e.attrs.stroke==="#992f3e");
    assert.equal(marks.length,mode==="free"?0:1);
    const wide=mode==="wide", free=mode==="free";
    const left=wide?6:free?216:42;
    const bounds=rects[0].attrs;
    assert.equal(+bounds.x,left);assert.equal(+bounds.y,12);
    assert.equal(+bounds.width,wide?588:168);assert.equal(+bounds.height,144);
    if(!free){
      const x=+marks[0].attrs.d.match(/^M(\d+) /)[1];
      if(big)assert.equal(x,wide?300:387);
      else assert.equal(x,left+12*Number(cut));
      assert.equal(x<left+(+bounds.width),wide);
    }
    if(mode==="short" && !big){
      const labels=drawing.filter(e=>e.tag==="text");
      for(const v of [0n,end,W])assert.ok(labels.some(t=>+t.attrs.x===left+12*Number(v)
        && t.textContent===String(v)));
      assert.ok(labels.some(t=>t.textContent==="10 units past gap start"));
    }
    let area=0;
    const seen=[];
    for(const node of rects.slice(1)){
      const {x,y,width,height}=node.attrs;
      const u=+x + +width,v=+y + +height;
      assert.ok(+x>=left&&+y>=12&&u<=left+(+bounds.width)&&v<=156&&+width>0&&+height>0);
      for(const [l,t,r,d] of seen)assert.ok(r<=+x||l>=u||d<=+y||t>=v);
      seen.push([+x,+y,u,v]);area+=width*height;
    }
    assert.equal(area===bounds.width*bounds.height,mode!=="short");
    if(mode==="short"){
      const rowEnd=fill=>rects.slice(1).flatMap(e=>e.attrs.fill===fill?
        [+e.attrs.x + +e.attrs.width]:[]);
      const tall=rowEnd("#f7dfac"),short=rowEnd("#92ced2");
      assert.ok(tall.length===1 && short.length===1 && tall[0]<short[0]);
    }
    if(!big){
      const physical=seen.map(([x,y,u,v])=>[(x-left)/12,(156-v)/12,(u-x)/12,(v-y)/12].join(",")).sort();
      const target=[];
      for(const [x,y,w,h,n] of grids)for(let i=0n;i<n;i++)target.push([x+i*w,y,w,h].join(","));
      for(const hole of holes)target.push(hole.join(","));
      assert.deepEqual(physical,target.sort());
    }
    for(const z of drawing.filter(e=>e.tag==="text")){
      assert.ok(+z.attrs.x>=0&&+z.attrs.x<=600&&+z.attrs.y<=210);
      assert.doesNotMatch(z.textContent,/NaN|Infinity|undefined/);
    }
    changes++;
  }
  check("wide",restored);
  for(const big of [true,false,true,false]){
    item("large").checked=big;
    item("large").events.change();
    check(current(),big);
    for(const idx of [1,2,0,1,0]){
      buttons[idx].events.click();check(modes[idx],big);
    }
  }
  return clone.probe;
}
const plan=mount(false);
mount(true);
vm.runInNewContext(code,{document:{getElementById(){return null;}}},{timeout:1000});

function geometry(a,mode) {
  const p=plan(a,mode);
  const {b,W,H,cut,end,holes,grids,capacity}=p;
  assert.equal(b,a+2n);assert.equal(H,a+b);
  assert.equal(W,mode==="wide"?b*b:2n*b);
  assert.equal(end,W-3n);
  assert.equal(cut%b,0n);assert.equal(cut%a,1n);
  assert.ok(cut>1n && cut<a*b);
  assert.equal(cut<end,mode==="wide");assert.ok(cut+a*b>end);
  assert.equal(capacity,mode==="wide"?2n*a+6n:4n);
  assert.equal(W*H-capacity*a*b,4n*b);
  const wanted=mode==="free"?[[2n*a,a,4n,b]]:[[0n,a,1n,b],[end,0n,3n,b]];
  assert.equal(textData(holes),textData(wanted));
  const pieces=[];
  let area=0n;
  function add(x,y,w,h){
    assert.ok(0n<=x&&0n<=y&&w>0n&&h>0n&&x+w<=W&&y+h<=H);
    for(const [l,t,r,d] of pieces)assert.ok(r<=x||x+w<=l||d<=y||y+h<=t);
    area+=w*h;pieces.push([x,y,x+w,y+h]);
  }
  for(const [x,y,w,h,n] of grids){
    assert.equal(w*h,a*b);assert.equal(w+h,a+b);
    add(x,y,n*w,h);
  }
  for(const h of holes)add(...h);
  if(mode==="short"){
    assert.equal(grids.length,2);assert.equal(W*H-area,2n*a*b);
  }else assert.equal(area,W*H);
  if(mode==="wide"){
    assert.equal(grids.length,4);
    assert.equal(grids[0][0]+grids[0][2]*grids[0][4],cut);
    assert.equal(grids[1][0]+grids[1][2]*grids[1][4],cut);
    assert.equal(grids[2][0],cut);assert.equal(grids[3][0],cut);
    assert.deepEqual(Array.from(grids,g=>g[1]),[0n,a,0n,b]);
    assert.deepEqual(Array.from(grids,g=>g[2]),[b,a,a,b]);
  }
  if(a<=105n){
    const common=[];
    for(let x=2n;x<end;x++)if(x%b===0n && (x-1n)%a===0n)common.push(x);
    assert.deepEqual(common,mode==="wide"?[cut]:[]);
  }
  return p;
}
for(let a=5n;a<=105n;a+=2n)for(const mode of modes)geometry(a,mode);
for(const a of cases){
  for(const mode of modes)geometry(a,mode);
  const p=plan(a,"wide");
  actual.push({instance:[p.W,p.H,a,p.b,p.capacity],grids:Array.from(p.grids,g=>[...g,1n]),holes:p.holes});
}
assert.equal(plan(5n,"short").cut-plan(5n,"short").end,10n);
assert.equal(changes,50);
const fallback=Array.from(html.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#[0-9a-f]+)"\/>/g),
                         m=>m.slice(1).join(",")).sort();
const expected=[];
for(const [x,y,w,h,n] of plan(5n,"wide").grids)
  for(let i=0n;i<n;++i)expected.push([x+w*i,y,w,h,w===5n?"#f7dfac":"#92ced2"].join(","));
assert.deepEqual(fallback,expected.concat(["0,5,1,7,#203d4a","46,0,3,7,#203d4a"]).sort());
assert.match(html,/transform="translate\(6 156\) scale\(12 -12\)"/);
assert.match(html,/d="M258 4V169"/);
console.log("PASS fallback includes 16 tiles, two prescribed gaps and the cut at x = 21");
console.log("PASS 50 interface states, three choices, two scales, restored checkbox and missing widget");
console.log("PASS 51 odd sizes and 2^4096+1, common cuts, fixed vs free gaps, geometry, live counts");
if(process.argv[2]){
  const py=String.raw`
from exchange_strands import replay, word
import json
def strings(rows):return [[str(x) for x in r] for r in rows]
def witness(a):
    z,L=replay(a)
    return dict(instance=[str(v) for v in z],grids=strings(sorted(L.grids)),holes=strings(L.vacancies))
assert len(word())==212
print(json.dumps([witness(a) for a in (5,7,11,2**4096+1)]))
`;
  const run=spawnSync("python3",["-B","-c",py],{cwd:resolve(process.argv[2]),encoding:"utf8"});
  assert.equal(run.status,0,run.stderr||String(run.error));
  assert.deepEqual(JSON.parse(textData(actual)),JSON.parse(run.stdout));
  console.log("PASS exchange_strands.replay at 5, 7, 11 and 2^4096+1 including the 212-bit witness");
}
