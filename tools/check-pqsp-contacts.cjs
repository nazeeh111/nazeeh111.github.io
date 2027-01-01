"use strict";
// Standalone arithmetic and interaction checks, with optional paper files.
// The exported function and its .plain property are the browser hooks.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const staged=fs.existsSync(path.join(__dirname,"atlas/pqsp-peaks"));
const nestedStage=!staged && fs.existsSync(path.join(__dirname,"../atlas/pqsp-peaks"));
const root=path.resolve(__dirname,staged?"atlas":nestedStage?"../atlas":"../research");
const file=(key,name)=>path.join(root,"pqsp-"+key,name);
const read=f=>fs.readFileSync(f,"utf8");
const {view,mount}=require(file("peaks","examples.js"));
const seq=n=>Array.from({length:n},(_,i)=>i);
const defaults={peaks:[140,0]};
const names=["peaks"];
const settings={peaks:seq(361).flatMap(t=>seq(6).map(i=>[t,i]))};
const powers=[1,2,3,4,6,12];
const close=(x,y)=>assert(Math.abs(x-y)<0.00051,x+" vs "+y);
function attributes(s,tag){
  return Array.from(s.matchAll(new RegExp("<"+tag+" ([^>]+)>","g")),([,body])=>
    Object.fromEntries(Array.from(body.matchAll(/([\w-]+)="([^"]*)"/g),([,k,v])=>[k,v])));
}


// Independent interval evaluation. x=−cos(jπ/360) is enclosed with
// rational Taylor bounds. T6 is then evaluated as a polynomial in x.
// All elementary operations use integers with denominator 10^90.
const S=10n**90n;
const div=(a,b)=>a>=0n?a/b:-((-a+b-1n)/b);
const ceil=(a,b)=>-div(-a,b);
const rat=(a,b=1n)=>[div(a*S,b),ceil(a*S,b)];
const add=([a,b],[c,d])=>[a+c,b+d];
const neg=([a,b])=>[-b,-a];
const scale=([a,b],d)=>d>=0n?[a*d,b*d]:[b*d,a*d];
const divide=([a,b],d)=>[div(a,d),ceil(b,d)];
const mul=([a,b],[c,d])=>{
  const terms=[a*c,a*d,b*c,b*d];
  return [div(terms.reduce((u,v)=>u<v?u:v),S),ceil(terms.reduce((u,v)=>u>v?u:v),S)];
};
const magnitude=([a,b])=>a>=0n?[a,b]:b<=0n?[-b,-a]:[0n,-a>b?-a:b];
const pow=(a,n)=>seq(n).reduce(t=>mul(t,a),rat(1n));
function atan(d){
  let answer=rat(0n),v=d;
  for(let i=0;i<70;i++){
    const term=rat(1n,BigInt(2*i+1)*v);
    answer=add(answer,i%2?neg(term):term);
    v*=d*d;
  }
  assert(141n*v>S);
  return add(answer,[0n,1n]);
}
const pi=add(scale(atan(5n),16n),scale(atan(239n),-4n));
const facts=seq(80).reduce((p,i)=>p*BigInt(i+1),1n);
assert(facts>S*2n**80n);
function position(j) {
  const arg=divide(scale(pi,BigInt(Math.min(j,360-j))),360n);
  const y=mul(arg,arg);
  let sum=rat(1n),term=rat(1n);
  for(let i=1;i<40;i++){
    term=divide(mul(term,y),BigInt(2*i*(2*i-1)));
    sum=add(sum,i%2?neg(term):term);
  }
  sum=add(sum,[-1n,1n]);
  return j<=180?neg(sum):sum;
}
function base(j) {
  const x=position(j),s=mul(x,x);
  const T=add(mul(s,add(mul(s,add(scale(s,32n),rat(-48n))),rat(18n))),rat(-1n));
  const y=mul(T,T);
  const d=add(scale(y,4n),rat(-1n));
  const q=mul(pow(d,4),add(scale(y,20n),rat(-19n)));
  return {x,a:magnitude(T),b:divide(magnitude(q),81n)};
}
function digits(label,bounds,n=6){
  assert.equal(label.split(".")[1].length,n);
  const x=BigInt(label.replace("−","-").replace(".",""));
  const m=2n*10n**BigInt(n);
  assert((2n*x-1n)*S<m*bounds[0]&&m*bounds[1]<(2n*x+1n)*S,label+" not separated");
}
function published(folder) {
  const table=JSON.parse(read(path.join(folder,"cases/columns.json")));
  const interval=2000000000000n;
  assert.equal(table.positions.length,7);
  for(let i=0;i<7;i++)digits(table.positions[i],position(60*i),12);
  const dist=[];
  for(const type of ["simple","multiple"]) {
    assert.equal(table[type].poles.length,6);
    const roots=[];
    for(const [i,cell] of table[type].poles.entries()){
      assert.equal(cell.length,type==="simple"?1:4);
      const scaled=cell.map(z=>BigInt(z.replace(".",""))*2n);
      for(const [h,z] of scaled.entries()){
        if(roots.length)assert(z>roots.at(-1)+2n);
        roots.push(z);
        const f=p=>{
          const p2=p*p,L=interval**2n;
          const t=((32n*p2-48n*L)*p2+18n*L*L)*p2-L**3n;
          return type==="simple"?t:h===0||h===3?20n*t*t-19n*L**6n:4n*t*t-L**6n;
        };
        assert(f(z-1n)*f(z+1n)<0n,"root bracket");
        const left=position(60*i),right=position(60*(i+1));
        assert(left[1]*interval<(z-1n)*S&&(z+1n)*S<right[0]*interval);
      }
    }
    dist.push(roots.length);
  }
  assert.deepEqual(dist,[6,24]);
  assert(read(path.join(folder,"examples.tex")).includes("Q=(4T_6^2-1)^4(20T_6^2-19)"));
  // The other stationary height is below 81.
  assert(56n**4n*14n <81n*25n**4n*5n);
}
function checkMath(papers) {
  if(papers)published(papers.peaks);
  const inputs=seq(361).map(base);
  for(const [choice,N] of powers.entries()){
    const initial=view("peaks",140,choice);
    const curves=attributes(initial.svg,"polyline").map(v=>v.points.split(" ").map(x=>x.split(",").map(Number)));
    assert.equal(curves.length,2);
    const roots=attributes(initial.svg,"circle").filter(v=>v.class==="zero");
    assert.equal(roots.length,30);
    for(const z of roots) {
      const x=-Math.cos(Math.PI*(+z.cx-31)/306);
      const t=32*x**6-48*x**4+18*x**2-1;
      if(+z.cy===92)close(t,0);
      else{
        assert.equal(+z.cy,208);
        assert(Math.min(Math.abs(t*t-.25),Math.abs(t*t-.95))<.00004,"root sample");
      }
    }
    let peaks=0;
    for(const [tick,row] of inputs.entries()){
      const state=view("peaks",tick,choice);
      const block=state.table.flat();
      const a=pow(row.a,N),b=pow(row.b,N);
      assert.equal(block[0],String(N));
      assert.equal(block[3],String(N*6));
      assert.equal(block[4],String(N*60));
      assert.equal(block[7],"7");
      const [p,d=1]=block[1].split("/").map(Number);
      assert.equal(p*60,d*tick);
      assert.equal(state.number,block[1]);
      digits(block[2],row.x);
      digits(block[5],a);digits(block[6],b);
      const dots=attributes(state.svg,"circle").filter(z=>z.class==="pin");
      assert.equal(dots.length,2);
      for(const [j,u] of [a,b].entries()){
        const val=Number(u[0])/Number(S),x=31+.85*tick,y=(j?208:92)-65*val;
        close(+dots[j].cx,x);close(+dots[j].cy,y);
        close(curves[j][2*tick][0],x);close(curves[j][2*tick][1],y);
      }
      if(tick%60===0){peaks++;assert(state.detail.includes("both curves reach"));assert(a[0]<=S&&a[1]>=S&&b[0]<=S&&b[1]>=S);}
      else{
        assert(a[1]<S&&b[1]<S);
        if(tick%60===30){assert(state.detail.includes("top curve vanishes"));assert(a[0]<=0n);}
        else if(tick%60===20||tick%60===40){assert(state.detail.includes("bottom curve vanishes"));assert(b[0]<=0n);}
        else {assert(state.detail.includes("strictly between"));assert(a[0]>0n&&b[0]>0n);}
      }
    }
    assert.equal(peaks,7);
    for(const [j,pts] of curves.entries()){
      assert.equal(pts.length,721);
      for(const [h,[u,v]] of pts.entries()){
        const x=-Math.cos(Math.PI*h/720);
        const m=32*x**6-48*x**4+18*x*x-1;
        const z=j?(4*m*m-1)**4*(20*m*m-19)/81:m;
        close(u,31+51*h/120);close(v,(j?208:92)-65*Math.abs(z)**N);
      }
    }
  }
  console.log("Checked 2,166 exact inspector rows and 8,652 sampled plot points.");
}
function exerciseControls(name, html) {
  const controls = {};
  for (const [, key, options] of html.matchAll(/<select name="(\w+)">(.+?)<\/select>/g)) {
    controls[key] = {
      value: options.match(/value="(\d+)" selected/)[1],
      values: Array.from(options.matchAll(/value="(\d+)"/g), (m) => Number(m[1])),
    };
  }
  for (const [, key, low, high, step, initial] of html.matchAll(
    /<input type="range" name="(\w+)" min="([^"]+)" max="([^"]+)" step="([^"]+)" value="([^"]+)"/g,
  )) {
    const values = seq(Math.round((Number(high) - Number(low)) / Number(step)) + 1).map((i) =>
      Number((Number(low) + i * Number(step)).toFixed(8)),
    );
    controls[key] = {
      value: initial,
      values,
      setAttribute(k, v) {
        this[k] = v;
      },
    };
  }
  assert.deepEqual(
    ["first", "second"].filter((k) => controls[k]).map((k) => Number(controls[k].value)),
    defaults[name],
  );
  const combinations = controls.first.values.flatMap((x) =>
    controls.second ? controls.second.values.map((y) => [x, y]) : [[x]],
  );
  assert.deepEqual(combinations, settings[name]);
  const cells = Array.from(
    html.matchAll(/<td data-cell="(\d+-\d+)">([^<]+)<\/td>/g),
    ([, cell, textContent]) => ({ dataset: { cell }, textContent }),
  );
  const rows = Array.from(html.matchAll(/<tr data-row="(\d+)"( hidden)?>/g), ([, row, flag]) => ({
    dataset: { row },
    hidden: Boolean(flag),
  }));
  const flags = (v) => v.table.map((row) => row[0] === "—");
  const state = view(name, ...defaults[name]);
  assert.deepEqual(
    rows.map((r) => r.hidden),
    flags(state),
  );
  assert.deepEqual(
    cells.map((e) => e.textContent),
    state.table.flat(),
  );
  const form = new EventTarget();
  form.hidden = true;
  form.elements = { namedItem: (key) => controls[key] };
  const nodes = {
    form,
    svg: {
      setAttribute(k, v) {
        this[k] = v;
      },
    },
    "[data-note]": {},
    "[data-readout]": {},
    "[data-number]": html.includes("data-number") ? {} : null,
  };
  mount({
    dataset: { experiment: name },
    querySelector: (k) => nodes[k],
    querySelectorAll: (k) => (k === "[data-cell]" ? cells : k === "[data-row]" ? rows : []),
  });
  assert.equal(form.hidden, false);
  assert.equal(form.dispatchEvent(new Event("submit", { cancelable: true })), false);
  for (const event of ["input", "change"]) {
    for (const args of combinations) {
      controls.first.value = String(args[0]);
      if (controls.second) controls.second.value = String(args[1]);
      form.dispatchEvent(new Event(event));
      const v = view(name, ...args);
      assert.equal(nodes.svg.innerHTML, v.svg);
      assert.equal(nodes.svg["aria-label"], v.title);
      assert(!/NaN|undefined|Infinity/.test(v.svg));
      assert.equal(nodes["[data-readout]"].textContent, v.headline);
      assert.equal(nodes["[data-note]"].textContent, v.detail);
      if (nodes["[data-number]"]) {
        assert.equal(nodes["[data-number]"].textContent, v.number);
        assert.equal(controls.first["aria-valuetext"], v.number);
      }
      assert.deepEqual(
        rows.map((r) => r.hidden),
        flags(v),
      );
      assert.deepEqual(
        cells.map((e) => e.textContent),
        v.table.flat(),
      );
    }
  }
}

function staticChecks(papers) {
  const commits = new Set();
  for (const name of names) {
    const html = read(file(name, "index.html"));
    const v = view(name, ...defaults[name]);
    const pdf = name + ".pdf";
    const localPDF = fs.readFileSync(file(name, pdf));
    const route = `/research/pqsp-${name}/`;
    const host = "https://nazeeh111.github.io";
    const title = html.match(/<h1>(.+)<\/h1>/)[1];
    assert(html.includes(`<meta name="citation_title" content="${title}">`));
    assert(html.includes(`<title>${title}</title>`));
    assert(html.includes(`<meta name="citation_pdf_url" content="${host + route + pdf}">`));
    assert(html.includes('<meta name="citation_publication_date" content="2026/12/31">'));
    assert(html.includes(`<link rel="canonical" href="${host + route}">`));
    assert(html.includes(`<a href="${route + pdf}">Read the preprint (PDF)</a>`));
    assert(html.includes('src="../pqsp-peaks/examples.js"'));
    assert(html.includes('href="../pqsp-peaks/contacts.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-contacts-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    assert(html.includes('<section id="example" class="pq contacts"'));
    assert(html.includes('aria-labelledby="example-name"'));
    assert(html.includes('<h2 id="example-name">'));
    assert(html.includes('<p id="how-to">'));
    assert(html.includes('aria-live="polite" aria-atomic="true"'));
    assert(html.includes('<svg viewBox="0 0 356 262" role="img" aria-labelledby="'+name+'-title '+name+'-desc" aria-label="'));
    assert(html.includes('<title id="'+name+'-title">'+v.title+'</title>'));
    assert.equal((html.match(/<label>[^<>]+/g) || []).length, 2);
    assert.equal((html.match(/<th scope="row">/g) || []).length, v.table.length);
    assert(html.includes("<summary>") && html.includes("<caption>"));
    if (v.number) assert(html.includes('aria-valuetext="' + v.number + '"'));
    const graphic = html.match(/<svg .*?aria-label="([^"]+)">\s*(.*?)\s*<\/svg>/s);
    assert.equal(graphic[1], v.title);
    assert.equal(graphic[2], v.svg);
    assert(html.includes(`<strong data-readout>${v.headline}</strong>`));
    assert(html.includes(`<p data-note>${v.detail}</p>`));
    if (v.number) assert(html.includes(`data-number="first">${v.number}</span>`));
    if (papers) {
      assert(localPDF.equals(fs.readFileSync(path.join(papers[name], pdf))));
      assert(read(path.join(papers[name], `${name}.tex`)).includes(`pdftitle={${title}}`));
    }
    const links = Array.from(
      html.matchAll(
        /href="https:\/\/github\.com\/nazeeh111\/open-physics\/(tree|blob)\/([0-9a-f]{40})\/problems\/parallel-qsp\/tradeoffs\/([^"]+)"/g,
      ),
    );
    assert.equal(links.length, (html.match(/github\.com/g) || []).length);
    assert(links.some(([, kind, , rel]) => kind === "tree" && rel === name));
    assert(
      links.some(([, kind, , rel]) => kind === "blob" && rel === `${name}/arxiv/${name}.tar.gz`),
    );
    for (const [, kind, commit, rel] of links) {
      commits.add(commit);
      const [key, ...parts] = rel.split("/");
      assert.equal(key,name);
      assert(!parts.includes(".."));
      if (papers) {
        const info = fs.statSync(path.join(papers[key], ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    assert(html.includes('href="/research/pqsp-realroots/#example"'));
    assert(links.some(([,kind,,rel])=>kind==="blob" && rel==="peaks/cases/columns.json"));
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_CONTACTS_REV) assert(commits.has(process.env.PQSP_CONTACTS_REV));
}

function calculation(source){
  let papers=source;
  if(typeof source==="string"){
    const nested=path.join(source,"problems/parallel-qsp/tradeoffs");
    const base=fs.existsSync(nested)?nested:source;
    papers={peaks:fs.existsSync(path.join(base,"peaks.tex"))?base:path.join(base,"peaks")};
  }
  checkMath(papers);
  staticChecks(papers);
}
// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-contacts-example]");
    const first = panel.locator("[name=first]");
    const second = panel.locator("[name=second]");
    assert(await panel.locator("form").isVisible());
    assert.equal(await panel.locator("label").count(), 2);
    assert.equal(await panel.getByRole("img").count(), 1);
    async function compare(...args) {
      const state = view(name, ...args);
      assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
      assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
      assert.equal(await panel.locator("svg").getAttribute("aria-label"), state.title);
      assert.deepEqual(await panel.locator("[data-cell]").allTextContents(), state.table.flat());
      if (state.number) {
        assert.equal(await panel.locator("[data-number]").innerText(), state.number);
        assert.equal(await first.getAttribute("aria-valuetext"), state.number);
      }
      const hidden = await panel
        .locator("[data-row]")
        .evaluateAll((rows) => rows.map((r) => r.hidden));
      assert.deepEqual(
        hidden,
        state.table.map((r) => r[0] === "—"),
      );
      const clipped = await panel.locator("svg").evaluate((svg) => {
        const frame = svg.viewBox.baseVal;
        const boxes = [];
        const violations = [];
        for (const text of svg.querySelectorAll("text")) {
          const b = text.getBBox();
          if (
            b.x < -0.2 ||
            b.y < -0.2 ||
            b.x + b.width > frame.width + 0.2 ||
            b.y + b.height > frame.height + 0.2
          ) {
            violations.push(text.textContent);
          }
          for (const [prior, label] of boxes) {
            if (
              b.x < prior.x + prior.width &&
              b.x + b.width > prior.x &&
              b.y < prior.y + prior.height &&
              b.y + b.height > prior.y
            )
              violations.push([label, text.textContent]);
          }
          boxes.push([b, text.textContent]);
        }
        return violations;
      });
      assert.deepEqual(clipped, []);
      await noOverflow();
    }
    await compare(...defaults[name]);
    const summary = panel.locator("summary");
    await summary.press("Enter");
    assert(await panel.locator("table").isVisible());
    const cases=[[0,0],[20,0],[30,1],[40,2],[50,3],[89,4],[90,4],[140,5],[180,1],[220,2],[330,0],[360,5],defaults.peaks];
    for (const [a,b] of cases) {
      await first.fill(String(a));
      if (b !== undefined) await second.selectOption({ value: String(b) });
      await compare(a, b);
    }
    {
      await first.press("ArrowRight");
      await compare(defaults[name][0] + 1, defaults[name][1]);
      await first.press("End");
      await compare(360, defaults[name][1]);
      await first.press("Home");
      await compare(0, defaults[name][1]);
      await first.fill(String(defaults[name][0]));
      await compare(...defaults[name]);
    }
    await summary.press("Enter");
    assert(await panel.locator("table").isHidden());
    if (process.env.PAPER_SCREENS) {
      await panel.screenshot({
        path: path.join(process.env.PAPER_SCREENS, `pqsp-${name}-${width}.png`),
      });
    }
  }
  console.log(width, "px, parallel QSP peak comparison and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-contacts-example]");
    const state = view(name, ...defaults[name]);
    assert(await panel.locator("form").isHidden());
    assert(await panel.locator("svg").isVisible());
    assert.equal(await panel.locator("svg").getAttribute("aria-label"), state.title);
    assert.equal(await panel.locator("[data-readout]").innerText(), state.headline);
    assert.equal(await panel.locator("[data-note]").innerText(), state.detail);
    await panel.locator("summary").click();
    assert(await panel.locator("table").isVisible());
    assert.deepEqual(await panel.locator("[data-cell]").allTextContents(), state.table.flat());
    assert.equal(
      await panel.locator("tbody tr:visible").count(),
      state.table.filter((r) => r[0] !== "—").length,
    );
  }
};
module.exports = browser;

if (require.main === module) {
  const source = process.argv[2] === "--map" ? JSON.parse(process.argv[3]) :
     process.argv[2]==="--papers" ? process.argv[3] : process.argv[2];
  calculation(source);
  console.log("All 2,166 settings and both control event types passed.");
  if(source)console.log("Checked 30 rounded roots, seven positions, article formulas, companion link and PDF bytes.");
}
