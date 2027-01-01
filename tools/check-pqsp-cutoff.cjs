"use strict";
// Standalone arithmetic and interaction checks, with optional paper files.
// The exported function and its .plain property are the browser hooks.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const staged=fs.existsSync(path.join(__dirname,"atlas/pqsp-cutoff"));
const nestedStage=!staged && fs.existsSync(path.join(__dirname,"../atlas/pqsp-cutoff"));
const root=path.resolve(__dirname,staged?"atlas":nestedStage?"../atlas":"../research");
const file=(key,name)=>path.join(root,"pqsp-"+key,name);
const read=f=>fs.readFileSync(f,"utf8");
const {view,mount}=require(file("cutoff","examples.js"));
const seq=n=>Array.from({length:n},(_,i)=>i);
const defaults={cutoff:[45,2]};
const names=["cutoff"];
const settings={cutoff:seq(241).flatMap(t=>seq(8).map(i=>[t,i]))};
const lengths=[1,3,5,7,9,11,15,21];
const close=(x,y)=>assert(Math.abs(x-y)<0.00051,x+" vs "+y);
function attributes(s,tag){
  return Array.from(s.matchAll(new RegExp("<"+tag+" ([^>]+)>","g")),([,body])=>
    Object.fromEntries(Array.from(body.matchAll(/([\w-]+)="([^"]*)"/g),([,k,v])=>[k,v])));
}

// For 0<=d<=10, enclose exp(d/10) by the positive Taylor series
// through power 24 and a tail at most 2/25!.
function expBounds(d){
  const x=BigInt(d);
  let n=1n,w=1n,a=1n;
  for(let i=1n;i<=24n;i++){
    a*=x;
    n=n*10n*i+a;
    w*=10n*i;
  }
  const lo=n*25n;
  return [lo,lo+2n*10n**24n,w*25n];
}
const expTable=seq(11).map(expBounds);
function decimalCheck(label,lo,hi,den,order){
  assert.match(label,/^\d+\.\d{6}$/);
  const z=BigInt(label.replace(".",""));
  const k=BigInt(order);
  const scale=2000000n**k;
  assert((2n*z-1n)**k*den<lo*scale && hi*scale<(2n*z+1n)**k*den,label);
}
function checkMath(papers){
  if (papers) {
    const statement=read(path.join(papers.cutoff,"statement.tex"));
    assert(statement.includes("2e/T"));
    assert(statement.includes("C^2=2/M"));
    assert(read(path.join(papers.profiles,"cutoffs.tex")).includes("single entry"));
  }
  let plateau=0,changing=0,inverse=0;
  for(const [index,T] of lengths.entries()){
    const n=(T-1)/2;
    const ways=seq(n).reduce((q,i)=>q*BigInt(T-i)/BigInt(i+1),1n);
    const initial=view("cutoff",0,index);
    const pts=attributes(initial.svg,"polyline")[0].points.split(" ").map(p=>p.split(",").map(Number));
    assert.equal(pts.length,241);
    const top=[6,1,.5,.4,.30,.25,.2,.15][index];
    let prev=Infinity;
    for(let i=0;i<=240;i++){
      const state=view("cutoff",i,index);
      const fields=state.table.flat();
      const m=Math.max(0,10*T-i);
      const s=Math.max(0,10*(T-1)-i);
      const digits=t=>Math.floor(t/10)+"."+t%10;
      assert.deepEqual(fields.slice(0,6),[String(T),String(n),String(ways),digits(i),digits(m),digits(s)]);
      assert.equal(state.number,digits(i));
      // Twice the ratio of the two weighted maxima evaluated at
      // the stationary points or zero. Empty products equal one.
      const [l,u,w]=expTable[m-s];
      const num=20n*BigInt(i+s)**BigInt(T-1),den=w*BigInt(i+m)**BigInt(T);
      decimalCheck(fields[6],l*num,u*num,den,1);
      decimalCheck(fields[7],l*num,u*num,den,2);
      decimalCheck(fields[8],2n,2n,BigInt(T),1);
      const val=Number(l*num)/Number(den);
      if(i<=10*(T-1)){plateau++;assert.equal(fields[6],initial.table[6][0]);}
      else if(i<10*T){changing++;assert(val<prev && val>2/T);}
      else {inverse++;assert(i===10*T||val<prev);assert.equal(num*BigInt(i),20n*BigInt(i+m)**BigInt(T));}
      prev=val;
      const pin=attributes(state.svg,"circle")[0];
      const x=45+i*1.2,y=207-130*val/top;
      close(+pin.cx,x);close(+pin.cy,y);
      close(pts[i][0],x);close(pts[i][1],y);
      assert.equal(attributes(state.svg,"polyline")[0].points,attributes(initial.svg,"polyline")[0].points);
      assert.equal(state.headline,"C² ≈ "+fields[6]);
      assert(state.svg.includes("t = "+fields[4]));
      assert(state.svg.includes("t = "+fields[5]));
      assert(state.detail.includes(i>=10*T?"exactly 2 / M":s===0?"selected peak":"stay one unit apart"));
    }
  }
  assert.equal(plateau+changing+inverse,1928);
  assert.equal(changing,72);
  assert.equal(view("cutoff",45,2).table[6][0],"0.432690");
  console.log("Exact six-place scores checked",plateau,"plateau cases,",changing,"transitions,",inverse,"inverse cases.");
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
    assert(html.includes('src="../pqsp-cutoff/examples.js"'));
    assert(html.includes('href="../pqsp-cutoff/cutoff.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-cutoff-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    assert(html.includes('<section id="example" class="pq cutoff"'));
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
      assert(key===name||rel==='profiles/cutoffs.tex');
      assert(!parts.includes(".."));
      if (papers) {
        const info = fs.statSync(path.join(papers[key], ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    assert(html.includes('href="/research/pqsp-profiles/#example"'));
    assert(links.some(([,kind,,rel])=>kind==="blob" && rel==="profiles/cutoffs.tex"));
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_CUTOFF_REV) assert(commits.has(process.env.PQSP_CUTOFF_REV));
}

function calculation(source){
  let papers=source;
  if(typeof source==="string"){
    const nested=path.join(source,"problems/parallel-qsp/tradeoffs");
    const base=fs.existsSync(nested)?nested:source;
    papers={cutoff:path.join(base,"cutoff"),profiles:path.join(base,"profiles")};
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
    const panel = page.locator("[data-cutoff-example]");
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
    const cases = [[0,0],[9,0],[10,0],[11,0],[19,1],[20,1],[21,1],[29,1],[30,1],
      [39,2],[40,2],[45,2],[49,2],[50,2],[51,2],[60,3],[70,4],[110,5],[140,6],
      [200,7],[205,7],[210,7],[240,7],defaults.cutoff];
    for (const [a,b] of cases) {
      await first.fill(String(a));
      if (b !== undefined) await second.selectOption({ value: String(b) });
      await compare(a, b);
    }
    {
      await first.press("ArrowRight");
      await compare(defaults[name][0] + 1, defaults[name][1]);
      await first.press("End");
      await compare(240, defaults[name][1]);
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
  console.log(width, "px, parallel QSP cutoff example and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-cutoff-example]");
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
  console.log("All 1,928 settings and both control event types passed.");
  if(source)console.log("Checked paper inputs, companion link and PDF bytes.");
}
