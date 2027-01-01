"use strict";
// Standalone arithmetic and interaction checks, with optional paper files.
// The exported function and its .plain property are the browser hooks.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const staged=fs.existsSync(path.join(__dirname,"atlas/pqsp-transport"));
const nestedStage=!staged && fs.existsSync(path.join(__dirname,"../atlas/pqsp-transport"));
const root=path.resolve(__dirname,staged?"atlas":nestedStage?"../atlas":"../research");
const file=(key,name)=>path.join(root,"pqsp-"+key,name);
const read=f=>fs.readFileSync(f,"utf8");
const {view,mount}=require(file("transport","examples.js"));
const seq=n=>Array.from({length:n},(_,i)=>i);
const defaults={transport:[75,3]};
const names=["transport"];
const settings={transport:seq(90).flatMap(t=>seq(8).map(i=>[t,i]))};
const degrees=[2,4,6,8,12,16,32,64];
const close=(x,y)=>assert(Math.abs(x-y)<0.00051,x+" vs "+y);
function attributes(s,tag){
  return Array.from(s.matchAll(new RegExp("<"+tag+" ([^>]+)>","g")),([,body])=>
    Object.fromEntries(Array.from(body.matchAll(/([\w-]+)="([^"]*)"/g),([,k,v])=>[k,v])));
}


// Arithmetic independent of the tangent series used in the article page.
// Bound the integral of -log cos by Simpson's rule, with an analytic
// fourth derivative bound. All interval endpoints are scaled integers.
const S=10n**60n;
const flo=(a,b)=>a>=0n?a/b:-((-a+b-1n)/b);
const ceil=(a,b)=>-flo(-a,b);
const rat=(a,b=1n)=>[flo(a*S,b),ceil(a*S,b)];
const add=([a,b],[c,d])=>[a+c,b+d];
const neg=([a,b])=>[-b,-a];
const scale=([a,b],d)=>d>=0n?[a*d,b*d]:[b*d,a*d];
const divide=([a,b],d)=>[flo(a,d),ceil(b,d)];
const mul=([a,b],[c,d])=>{
  const u=[a*c,b*c,a*d,b*d];
  return [flo(u.reduce((s,t)=>s<t?s:t),S),ceil(u.reduce((s,t)=>s>t?s:t),S)];
};
const invert=([a,b])=>{assert(a>0n);return [flo(S*S,b),ceil(S*S,a)];};
const power=(a,n)=>seq(n).reduce(t=>mul(t,a),rat(1n));
function atan(d){
  let sum=rat(0n),v=d;
  for(let j=0;j<48;j++){
    sum=add(sum,rat(j%2?-1n:1n,BigInt(2*j+1)*v));
    v*=d*d;
  }
  assert(97n*v>S);
  return add(sum,[0n,1n]);
}
const PI=add(scale(atan(5n),16n),scale(atan(239n),-4n));
function sincos(x,odd){
  let q=mul(x,x),z=odd?x:rat(1n),sum=z;
  for(let j=1;j<36;j++){
    const k=2*j+odd;
    z=divide(mul(z,q),BigInt(k*(k-1)));
    sum=add(sum,j%2?neg(z):z);
  }
  // |x| <= pi/2 < 2, first omitted term below 1/S.
  assert(x[0]>=0n&&x[1]<2n*S);
  return add(sum,[-1n,1n]);
}
const facts=seq(72).reduce((p,i)=>p*BigInt(i+1),1n);
assert(facts>S*2n**72n);
const cos=u=>sincos(u,0);
const sin=u=>sincos(u,1);
const tan=u=>mul(sin(u),invert(cos(u)));
function nlog(value){
  const z=add(rat(1n),neg(value));
  // True argument 0 <= z <= 1/2. The tail is at most 2*z^91.
  assert(z[1]<=S/2n);
  const w=[z[0]<0n?0n:z[0],z[1]];
  let sum=rat(0n),p=rat(1n);
  for(let i=1n;i<=90n;i++){
    p=mul(p,w);
    sum=add(sum,divide(p,i));
  }
  return add(sum,[0n,2n*mul(p,w)[1]]);
}
const ln2=nlog(rat(1n,2n));
function sampleCounts(){
  const ln40=add(scale(ln2,5n),nlog(rat(4n,5n)));
  const base=scale(ln40,200n);
  const mult=[rat(15714958n,100000n)[0],rat(15714961n,100000n)[1]];
  for(const [band,count] of [[base,738n],[mul(base,mult),115942n]]){
    assert(band[0]>(count-1n)*S&&band[1]<count*S);
  }
}
function expI(x) {
  assert(x[0]>=0n&&x[1]<S);
  let sum=rat(1n),p=sum;
  for(let i=1n;i<=50n;i++){
    p=divide(mul(p,x),i);
    sum=add(sum,p);
  }
  return add(sum,[0n,2n*p[1]]);
}
function inspector(a,n,tick){
  const theta=divide(scale(PI,BigInt(tick)),180n);
  const edge=tick*n>=90*(n-1);
  const t=edge?a:divide(theta,BigInt(n-1));
  const b=invert(tan(a));
  const x=edge?rat(1n):mul(b,tan(t));
  const M=edge?sin(theta):mul(power(cos(a),n),invert(power(cos(t),n-1)));
  const c=cos(theta);
  const R=mul(M,invert(c));
  return {x,b,M,c,R,edge};
}
const means=new Map();
function expected(a,n){
  if(means.has(n))return means.get(n);
  const m=128;
  let sum=rat(0n);
  for(let i=0;i<=m;i++){
    const t=divide(scale(a,BigInt(i)),BigInt(m));
    const w=i===m||i===0?1n:i%2?4n:2n;
    sum=add(sum,scale(nlog(cos(t)),w));
  }
  // Simpson approximates the mean of -log cos on [0,a].
  // The fourth derivative is at most 16 on [0,pi/4].
  const err=ceil(16n*power(a,4)[1],180n*BigInt(m)**4n);
  const area=add(divide(sum,BigInt(3*m)),[-err,err]);
  const gap=add(scale(nlog(cos(a)),BigInt(n-1)),scale(area,BigInt(2-n)));
  const J=add(ln2,neg(gap));
  assert(gap[0]>0n&&J[0]>0n);
  if(n===2){
    const mid=divide(ln2,2n);
    assert(J[0]<=mid[1]&&J[1]>=mid[0]);
  }
  const result={gap,J,G:expI(J)};
  means.set(n,result);
  return result;
}
function rounded(s,[lo,hi],d=6){
  assert.equal(s.split(".")[1].length,d);
  const x=BigInt(s.replace(".",""));
  const m=2n*10n**BigInt(d);
  assert((2n*x-1n)*S<m*lo&&m*hi<(2n*x+1n)*S,"rounding "+s);
}
const numeric=([l,h])=>Number(l+h)/(2*Number(S));
function verifyFiles(dir) {
  const arc=JSON.parse(read(path.join(dir,"cases/arc-report.json")));
  assert.equal(arc.degree,20);
  assert.equal(arc.isolated_real_roots,20);
  assert.equal(arc.separation_probability_lower,"0.26315740");
  assert.equal(arc.separated_cost_lower,"103.06915758");
  assert.deepEqual(arc.one_joined_split,["2.11819788","2.11819789"]);
  const band=JSON.parse(read(path.join(dir,"cases/band-report.json")));
  assert.equal(band.unordered_splits,35);
  assert.deepEqual(band.methods.direct.best_upper_bound_group,[1,4,5,8]);
  assert.deepEqual(band.methods.direct.cost_of_group,["3.5406118","3.5406119"]);
  assert.deepEqual(band.methods.projected.cost_of_group,["3.3792760","3.8482812"]);
  for(const item of Object.values(band.methods)){
    assert.equal(item.unique_minimum_proved,true);
    assert.deepEqual(item.best_upper_bound_group,[1,4,5,8]);
  }
  const [low,high]=band.methods.direct.cost_of_group.map(z=>BigInt(z.replace(".","")));
  assert(low**4n>15714958n*10n**23n && high**4n<15714961n*10n**23n);
  assert(read(path.join(dir,"loss.tex")).includes("1+O(n^{-1})"));
}
function checkMath(papers) {
  sampleCounts();
  if(papers)verifyFiles(papers.transport);
  let edgeCount=0;
  for(const [index,n] of degrees.entries()){
    const a=divide(PI,BigInt(2*n));
    const {J,G,gap}=expected(a,n);
    for(let i=0;i<90;i++){
      const state=view("transport",i,index);
      const {x,b,M,c,R,edge}=inspector(a,n,i);
      const values=state.table.flat();
      assert.equal(values[0],String(n));
      assert.equal(values[1],String(i)+"°");
      assert.equal(state.number,values[1]);
      const rows=[b,x,M,c,R,J,G,gap];
      for(const [j,v] of rows.entries())rounded(values[j+2],v);
      assert.equal(state.detail.includes("both endpoints"),edge);
      rounded(state.headline.match(/([0-9]+\.[0-9]+)×/)[1],R,4);
      rounded(state.detail.match(/([0-9]+\.[0-9]+)×/)[1],G,4);
      if(edge)edgeCount++;
      const dot=attributes(state.svg,"circle");
      assert.equal(dot.length,edge?2:1);
      if(edge){close(+dot[1].cx,33);close(+dot[1].cy,153-113*numeric(M));}
      close(+dot[0].cx,182+149*numeric(x));close(+dot[0].cy,153-113*numeric(M));
      const bar=attributes(state.svg,"rect").find(v=>v.class==="average");
      close(+bar.width,298*numeric(J)/Math.log(2));
      const data=attributes(state.svg,"polyline").map(v=>v.points.split(" ").map(q=>q.split(",").map(Number)));
      assert.equal(data.length,2);
      assert.equal(data[0].length,161);
      assert.equal(data[1].length,161);
      const h=numeric(b),d=Math.hypot(1,h),u=i*Math.PI/180;
      // Direct complex multiplication independently of the angle formula.
      for(let j=0;j<=160;j++){
        const z=(j-80)/80;
        let re=1,im=0;
        for(let l=0;l<n;l++) [re,im]=[(re*z+im*h)/d,(im*z-re*h)/d];
        const original=Math.hypot(re,im);
        const projected=Math.abs(re*Math.cos(u)+im*Math.sin(u));
        assert(projected<=numeric(M)+1e-11,"sample exceeded maximum");
        for(const [k,v] of [original,projected].entries()){
          close(data[k][j][0],182+149*z);
          close(data[k][j][1],153-113*v);
        }
      }
    }
  }
  console.log("Verified 720 phase and degree choices, "+edgeCount+" with endpoint maxima, and 231,840 plotted points.");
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
    assert(html.includes('<meta name="citation_publication_date" content="2027/01/01">'));
    assert(html.includes(`<link rel="canonical" href="${host + route}">`));
    assert(html.includes(`<a href="${route + pdf}">Read the preprint (PDF)</a>`));
    assert(html.includes('src="../pqsp-transport/examples.js"'));
    assert(html.includes('href="../pqsp-transport/transport.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-transport-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    assert(html.includes('<section id="example" class="pq transport"'));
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
    assert(links.some(([,kind,,rel])=>kind==="blob" && rel==="transport/cases/arc-report.json"));
    assert(html.includes("157.14958 and 157.14961"));
    assert(html.includes("115,942 independent trials")&&html.includes("formula gives 738."));
    assert(html.includes("conditional on that angle"));
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_TRANSPORT_REV) assert(commits.has(process.env.PQSP_TRANSPORT_REV));
}

function calculation(source){
  let papers=source;
  if(typeof source==="string"){
    const nested=path.join(source,"problems/parallel-qsp/tradeoffs");
    const base=fs.existsSync(nested)?nested:source;
    papers={transport:fs.existsSync(path.join(base,"transport.tex"))?base:path.join(base,"transport")};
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
    const panel = page.locator("[data-transport-example]");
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
    const cases=[[0,0],[44,0],[45,0],[46,0],[89,0],[33,1],[75,2],[77,3],
      [78,3],[79,3],[89,3],[25,4],[65,5],[20,6],[0,7],[88,7],[89,7],defaults.transport];
    for (const [a,b] of cases) {
      await first.fill(String(a));
      if (b !== undefined) await second.selectOption({ value: String(b) });
      await compare(a, b);
    }
    {
      await first.press("ArrowRight");
      await compare(defaults[name][0] + 1, defaults[name][1]);
      await first.press("End");
      await compare(89, defaults[name][1]);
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
  console.log(width, "px, parallel QSP transport example and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-transport-example]");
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
  console.log("All 720 settings and both control event types passed.");
  if(source)console.log("Checked paper inputs, companion link and PDF bytes.");
}
