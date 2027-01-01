// Headless event test of the actual article scripts. No graphical browser involved.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const {Worker}=require('node:worker_threads');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../research/balan-wang');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read("index.html"),records=require(path.join(root,'records.js'));
class Element extends EventTarget{
  constructor(tag){ super(); this.tag=tag;this.children=[];this.style={setProperty:(k,v)=>this[k]=v};this.dataset={};}
  get options(){return this.children;}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  setAttribute(k,v){this[k]=v;}
  querySelectorAll(name){return this.children.flatMap(z=>z.tag===name?[z]:z.querySelectorAll(name));}
  emit(kind){this.dispatchEvent(new Event(kind));}
}
const byId={};
for (const [old,tag,id] of html.matchAll(/<([a-z0-9]+)\s[^>]*?\bid="([^"]+)"[^>]*>/g)){
  assert(!byId[id]);
  const e=byId[id]=new Element(tag);
  const pre=old.match(/data-prefix="([^"]+)"/);
  if (pre)e.dataset.prefix=pre[1];
  e.hidden=old.includes("hidden");
}
let active;
class WorkerBridge {
  constructor(file){
    assert.equal(file,"proof.js");
    const intro = 'const {parentPort}=require("node:worker_threads");const self={postMessage:data=>parentPort.postMessage(data)};\n';
    const trailer = '\nparentPort.on("message",data=>self.onmessage({data}));';
    this.worker=new Worker(intro+read(file)+trailer,{eval:true});
    active=this;
    this.worker.on("message",data=>this.onmessage({data}));
    this.worker.on("error",err=>this.onerror(err));
    this.done=new Promise(resolve=>this.finish=resolve);
  }
  terminate(){this.worker.terminate();this.finish();}
  postMessage(data){this.worker.postMessage(data);}
}
const document={getElementById:id=>{assert(byId[id],id);return byId[id]},createElement:t=>new Element(t),
  createElementNS:(ns,t)=>{assert.equal(ns,"http://www.w3.org/2000/svg");return new Element(t);}};
const window=new Element('window');
window.BigInt=BigInt;
const ctx=vm.createContext({window,document,Worker:WorkerBridge});
const get=id=>byId[id];
const change=m=>{get("dimension").value=""+m;get("dimension").emit("change");};
const values = id => {
  const select = html.match(new RegExp('<select[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</select>'))[1];
  return [...select.matchAll(/<option value="([^"]+)"/g)].map(x=>x[1]);
};
for(const id of ["dimension","neighbor-design"]) get(id).value=values(id)[0];
const scripts=Array.from(html.matchAll(/<script src="([^"]+)" defer/g),m=>m[1]);
assert.deepEqual(scripts,['swap.js','rounding.js','gain-list.js','neighbors.js','proof.js','records.js','reader.js']);
for(const name of scripts)vm.runInContext(read(name),ctx,{filename:name});
{
  const checkGain = (winner,ratio) => {
    assert.equal(get('gain-panel').hidden,false);
    assert.equal(get('gain-fallback').hidden,true);
    assert.equal(get('gain-winner').textContent,'Sensors '+winner);
    assert.equal(get('gain-ratio').textContent,'≤ '+ratio+' × RMS');
    const selected = Array.from({length:7},(_,k)=>k).filter(k=>get('gain-block-'+k).dataset.min==='yes');
    assert.equal(selected.length,1);
    assert.equal(get('gain-upper-'+selected[0]).textContent,'≤ '+ratio);
  };
  checkGain('3, 4, 5, 6','0.044215');
  get('gain-default').emit('click');
  checkGain('1, 4, 5, 6','0.082390');
  get('gain-four').emit('click');
  checkGain('2, 3, 4, 7','0.011517');
  for(let i=0;i<7;i++){
    for(let k=-4;k<=4;k++){
      const switcher=get('gain-control-'+i);
      switcher.value=String(k);
      switcher.emit('input');
      assert(!get('gain-panel').hidden);
      assert.equal(switcher['aria-valuetext'],(k<0?'1/'+2**(-k):String(2**k))+'×');
      assert(Number(get('gain-ratio').textContent.split(' ')[1])<=.083);
    }
  }
  get('gain-control-3').value='5';
  get('gain-control-3').emit('input');
  assert(get('gain-panel').hidden);
  assert(!get('gain-fallback').hidden);
  get('gain-one').emit('click');
  checkGain('3, 4, 5, 6','0.044215');
  console.log('Verified all 63 sensor slider positions, three presets and an invalid setting.');
}
{
  const view = (k,t,s1,s2) => {
    assert(!get('quant-panel').hidden && get('quant-fallback').hidden);
    assert.equal(get('quant-bits').value,k+'');
    assert.equal(get('quant-sensor').value,'17');
    assert.equal(get('quant-code-0').textContent,s1);
    assert.equal(get('quant-code-1').textContent,s2);
    assert.equal(get('quant-match').textContent,t+' of 47 codes match');
  };
  view(22,47,'1,826,000','1,826,000');
  assert.equal(get('quant-raw-0').textContent,'0.435352310142');
  assert.equal(get('quant-raw-1').textContent,'0.435352548328');
  get('quant-show-23').emit('click');
  view(23,46,'3,651,999','3,652,001');
  const marks=get('quant-marks').children;
  assert.equal(marks.length,47);
  for(let i=1;i<=47;i++) {
    get('quant-sensor').value=String(i);
    get('quant-sensor').emit('input');
    assert.equal(get('quant-label').textContent,'Sensor '+i);
    assert.equal(marks[i-1].dataset.selected,'yes');
    assert.equal(marks.filter(x=>x.dataset.selected==='yes').length,1);
    assert.equal(get('quant-code-0').textContent===get('quant-code-1').textContent,i!==17);
    assert.equal(get('quant-raw-0').textContent===get('quant-raw-1').textContent,i!==17);
  }
  for(let n=1;n<=30;n++) {
    get('quant-bits').value=String(n);
    get('quant-bits').emit('input');
    assert.equal(get('quant-match').textContent,(n>22?46:47)+' of 47 codes match');
    assert.equal(marks[16].dataset.match,n>22?'no':'yes');
  }
  get('quant-bits').value='31';
  get('quant-bits').emit('input');
  assert(get('quant-panel').hidden && !get('quant-fallback').hidden);
  get('quant-show-22').emit('click');
  view(22,47,'1,826,000','1,826,000');
  console.log('Verified the 47 labels, 30 precisions, both presets and an invalid input.');
}
{
  const panel = get('swap-panel'), design = get('swap-design'), gain = get('swap-gain');
  const anchor = get('swap-anchor');
  assert.equal(panel.hidden,false);
  assert.equal(get('swap-fallback').hidden,true);
  assert.equal(get('swap-trade').textContent,'Trade sensors 1 and 2');
  assert.equal(get('swap-ratio').textContent,'× 4,676,362.52…');
  assert.match(get('swap-certificate').textContent,/2,162/);
  assert.equal(values('swap-anchor').length,13);
  assert.equal(values('swap-design').length,3);
  for (const key of values('swap-design')) {
    design.value=key; design.emit('change');
    for (const id of values('swap-anchor')) {
      anchor.value=id; anchor.emit('change');
      const cells=get('swap-cells').children;
      assert.equal(cells.length,52);
      const group=r=>cells.slice(r*13,(r+1)*13).filter(s=>s.dataset.kind!=='blank').map(s=>+s.textContent);
      const [a,b,c,d]=[0,1,2,3].map(group);
      for (const row of [a,b,c,d]) assert.equal(row.length,7);
      assert.equal(a.filter(k=>b.includes(k)).length,3);
      assert(a.includes(+id) && !b.includes(+id) && !c.includes(+id) && d.includes(+id));
      assert.deepEqual([...a,...b].sort(),[...c,...d].sort());
      const fixed = get('swap-fraction').textContent;
      const [p,q] = fixed.split(' / ').map(BigInt);
      assert(p > q && q > 0n);
      const f = get('swap-one').textContent, g = get('swap-two').textContent;
      for(const e of [-10,1,10]){
        gain.value=String(e); gain.emit('input');
        assert.equal(get('swap-fraction').textContent,fixed);
        assert.notEqual(get('swap-one').textContent,f);
        assert.notEqual(get('swap-two').textContent,g);
      }
      get('swap-reset').emit('click');
      assert.equal(get('swap-one').textContent,f);
      assert.equal(get('swap-two').textContent,g);
      assert.equal(gain.value,'0');
    }
  }
  console.log('Checked 39 fixed choices, both extreme gain settings and reset.');
}
assert(!get('reader').hidden);
const keys = values("dimension");
assert.deepEqual(keys.sort(),Object.keys(records).sort());
const rows=()=>get('sensors').querySelectorAll('input');
function exerciseNeighbors() {
  const start = get("neighbor-start");
  const design = get("neighbor-design");
  const diagram = get("neighbor-diagram");
  const options = values("neighbor-design");
  assert.deepEqual(options,["free-4","random-4"]);
  assert.equal(start.options.length,21);
  assert(get("neighbor-static").hidden);
  assert(!get("neighbor-live").hidden);
  for(const name of options){
    design.value = name;
    design.emit("change");
    assert.equal(get("neighbor-score").textContent,name==="free-4"?"0.1845905":"0.0039927");
    for(let i=0;i<21;i++){
      assert.equal(start.value,String(i));
      const kept = start.options[i].textContent.split(" and ").map(Number);
      const buttons = get("neighbor-list").querySelectorAll("button");
      const tests = get("neighbor-list").children.map(row => Number(row.children[2].textContent));
      const best = tests.indexOf(Math.min(...tests));
      assert.equal(buttons.length,5);
      assert.equal(buttons[best]["aria-pressed"],"true");
      const used = new Set(kept);
      buttons.forEach((button,index)=>{
        button.emit("click");
        const pair = button.textContent.split(" + ").map(Number);
        assert.equal(button["aria-label"],"Add rows "+pair.join(" and "));
        used.add(pair[0]);
        const rows = kept.concat(pair).sort((a,b)=>a-b);
        assert.equal(new Set(rows).size,4);
        assert.equal(get("neighbor-block").textContent,rows.join(", "));
        assert(buttons.every((b,k)=>b["aria-pressed"]===String(k===index)));
        const score = Number(get("neighbor-score").textContent);
        assert(0<score && score<=tests[index]);
        const points = diagram.querySelectorAll("circle");
        assert.equal(points.length,5);
        assert(points.every((p,k)=>p.class===(k===index||k===(index+1)%5?"active":"idle")));
        assert.equal(diagram.querySelectorAll("title")[0].textContent,"Cyclic order with rows "+button.textContent+" selected");
      });
      assert.equal(used.size,7);
      get("neighbor-reset").emit("click");
      assert.equal(buttons[best]["aria-pressed"],"true");
      get("neighbor-next").emit("click");
    }
    assert.equal(start.value,"0");
  }
  start.value="19";
  start.emit("change");
  assert.equal(get("neighbor-start").options[19].textContent,"5 and 7");
  assert(/5, (6, )?7/.test(get("neighbor-block").textContent));
  console.log("Verified 42 starts, 210 selections, both designs, plotted neighbors, reset and wraparound.");
}
exerciseNeighbors();

(async()=>{
  get("check").emit("click");
  const oldMalformed=active;
  vm.runInContext("frameRecords['4k'].frame.witness=[0,0,0,1]",ctx);
  change("4k");
  assert(get("check").disabled);
  await oldMalformed.done;
  oldMalformed.onmessage({data:{count:35,other:35}});
  assert(get("reader-content").hidden && !get("load-error").hidden && get("check").disabled);
  vm.runInContext("frameRecords['4k'].frame.witness="+JSON.stringify(records['4k'].frame.witness),ctx);
  change("4");
  assert(!get("reader-content").hidden && get("load-error").hidden && !get("check").disabled);
  vm.runInContext("for(const rec of [frameRecords[4].frame,frameRecords[4].gain])for(const key of ['lo','hi','den'])rec[key]*=2;",ctx);
  change("4");
  assert(get("frame-range").textContent.includes("369049630/2000000000"));
  assert(get("ls-range").textContent.includes("2153824900/200000000"));
  vm.runInContext("for(const rec of [frameRecords[4].frame,frameRecords[4].gain])for(const key of ['lo','hi','den'])rec[key]/=2;",ctx);
  for(const key of Object.keys(records)){
    const m=key==='4k'?4:Number(key);
    change(key); assert(!get("reader-content").hidden);
    const inputs=rows(), entry=records[key];
    assert.equal(inputs.length,2*m-1);
    const ids=inputs.flatMap((z,i)=>z.checked?[i]:[]);
    assert.deepEqual(ids,entry.frame.witness);
    const original=get('interval').textContent;
    assert(original.includes(' < σ ≤ '));
    const toggle=id=>{const x=inputs[id];assert(!x.disabled);x.checked=!x.checked;x.emit('change');};
    toggle(ids[1]);
    assert.equal(get('interval').textContent,'Select 1 more row.');
    toggle(inputs.findIndex((_,i)=>!ids.includes(i)));
    assert.notEqual(get('interval').textContent,original);
    get("first").emit("click");
    assert.notEqual(get("interval").textContent,original);
    get("witness").emit("click");
    assert.equal(get('interval').textContent,original);
    assert(get("frame-data").href.endsWith((key==='4k'?'/criteria/':'/frames/')+entry.file));
    assert(get("ls-data").href.endsWith(key==='4k'?'/criteria/row-k-gain.json':'/amplification/'+entry.file));
    assert(get("cycle-data").href.endsWith('/cyclic/cyclic-'+m+'.json'));
    assert.match(get("frame-data").href,/open-mathematics\/blob\/[0-9a-f]{40}\/problems\/balan-wang\//);
    if(m===10){
      get("check").emit("click");
      assert(!get("progress").hidden);
      const old=active;
      change(4);await old.done;old.onmessage({data:{error:'old message'}});
      assert(get("proof-status").textContent.startsWith('The full check'));
      change(10);
      get("check").emit("click");get("check").emit("click");await active.done;
      assert(get("proof-status").textContent.startsWith('Check stopped'));
      get("check").emit("click");window.emit('pagehide');await active.done;
      assert(get("proof-status").textContent.includes('interrupted'));
    }
    get("check").emit("click");await active.done;
    const message=get('proof-status').textContent;
    assert(message.startsWith("Verified all ")); assert(message.includes("both witnesses"));
    assert(get('progress').hidden);
    assert(get('initial-channel').textContent.includes(' ≤ τ < '));
    assert(get('refined-channel').textContent.includes(' ≤ τ < '));
    assert(get('refined-omega').textContent.includes(' < ω ≤ '));
    assert(get('alternative').href.endsWith('/radius/'+(m===4?'unit-direction.json':'refined/m'+m+'.json')));
    assert(get('comparison').textContent.includes(m===9?'overlap':'falls'));
    for (const [id,x,channel] of [["selected",entry.frame,entry.pair.initial],
        ["alternative",entry.pair.alternative,entry.pair.channel]]) {
      const a=get("download-"+id);
      assert.equal(a.download,"bw-"+key+"-"+id+".json");
      assert(get("replay-channel").textContent.includes(a.download));
      assert(get("replay-omega").textContent.includes(a.download));
      assert(a.href.startsWith("data:application/json;charset=utf-8,"));
      const content=decodeURIComponent(a.href.slice(a.href.indexOf(",")+1));
      assert.deepEqual(JSON.parse(content),{...x,channel});
    }
    const checkPair=()=>get("compare-check").emit("click");
    if(m===10){
      checkPair(); const other=active;
      assert(!get("compare-progress").hidden);
      change(4);await other.done;
      other.onmessage({data:{error:'old'}});
      assert(get('compare-status').textContent.startsWith("Both checks run"));
      change(10);
      checkPair();checkPair();await active.done;
      assert(get("compare-status").textContent.startsWith("Comparison stopped"));
      checkPair();window.emit('pagehide');await active.done;
      assert(get("compare-status").textContent.includes("interrupted"));
    }
    checkPair(); await active.done;
    const pairMessage=get("compare-status").textContent;
    assert(pairMessage.startsWith("Verified ω and τ"),pairMessage);
    assert(get('compare-progress').hidden);
    console.log(m,original,message,pairMessage);
  }
  console.log('Verified script load order, labels, selection, updates, actual worker events, cancellation and stale messages.');
})().catch(e=>{console.error(e);if(active)active.terminate();process.exitCode=1});
