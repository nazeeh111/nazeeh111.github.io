"use strict";
// CLI for offline checks, or require as the two portfolio browser hooks.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const staged=fs.existsSync(path.join(__dirname,"atlas/pqsp-game"));
const root=path.resolve(__dirname,staged?"atlas":"../research");
const file=(key,name)=>path.join(root,"pqsp-"+key,name);
const read=f=>fs.readFileSync(f,"utf8");
const source=read(file("game","examples.js"));
const {view,mount}=require(file("game","examples.js"));
const embedded=JSON.parse(source.match(/const \{ lists, counts \} = (.*?);\s*\n/)[1]);
const seq=(k)=>Array.from({length:k},(_,i)=>i);
const defaults={game:[354,5],profiles:[1,0]};
const names=Object.keys(defaults);
const settings={
  game:seq(173).flatMap(i=>seq(6).map(j=>[i+278,j])),
  profiles:seq(19).flatMap(i=>[[i+1,0],[i+1,1]])
};
const close=(x,y,tol=0.00051)=>assert(Math.abs(x-y)<tol,x+" expected "+y);
function attributes(s,tag){
  return Array.from(s.matchAll(new RegExp("<"+tag+" ([^>]+)>","g")),([,body])=>
    Object.fromEntries(Array.from(body.matchAll(/([\w-]+)="([^"]*)"/g),([,k,v])=>[k,v])));
}
function checkGames(papers) {
  const expected=[
    [15,14,7,50144148],[32,31,15,57613852],[64,63,31,60355842],
    [128,126,62,63691092],[256,251,123,64590610],[512,503,247,65838685],
  ];
  const reader=papers&&JSON.parse(read(path.join(papers.game,"software/quantiles.json")));
  if(papers){
    const text=read(path.join(papers.game,"game.tex"));
    assert(text.includes("66.43<D_K<68"));
    assert(text.includes("fixed enlargement"));
    const printed=Array.from(text.matchAll(/^(\d+)\s*&(\d+)\s*&(\d+)\s*&([\d.]+)&([\d.]+)\\\\$/gm),
      ([,k,p,b,l,u])=>[+k,+p,+b,+l.replace(".",""),+u.replace(".","")]);
    assert.deepEqual(printed,expected.map(row=>row.concat(row.at(-1)+1)));
  }
  assert.equal(embedded.lists.length,6);
  for(const [index,[k,p,b,low]] of expected.entries()){
    const data=embedded.lists[index];
    assert.deepEqual([data.k,data.p,data.b,data.low,data.high],[k,p,b,low,low+1]);
    if(reader){
      const r=reader[index];
      assert.equal(k,r.k);
      assert.deepEqual(data.entries,r.A.concat(r.B));
      assert.equal(r.A.reduce((t,[x,m])=>t+m,0),p);
      assert.equal(r.B.reduce((t,[x,m])=>t+m,0),b);
    }
    const L=data.entries.flatMap(([a,n])=>Array(n).fill(a/1e10))
      .map(z=>Math.max(Math.log(z),-1-z)).sort((x,y)=>x-y);
    assert.equal(L.length,p+b);
    assert.equal(L[b-1],Math.log(.354));
    assert.equal(L[b],Math.log(.354));
    const main=(low+.5)/1e6;
    const before=L.filter(x=>x<Math.log(.354)).length;
    const tied=L.filter(x=>x===Math.log(.354)).length;
    if(k===512)assert.deepEqual([before,tied],[206,175]);
    const base=(tick)=>{
      // Charge the log gap separately for shortages among the first b
      // and excesses among the rest, rather than subtracting two sums.
      const u=Math.log(tick/1000);
      const cost=L.reduce((d,y,i)=>d+Math.max(0,i<b?y-u:u-y),0);
      return main*Math.exp(-4*cost/k);
    };
    const chart=view("game",354,index).svg;
    const pairs=attributes(chart,"polyline")[0].points.split(" ").map(p=>p.split(",").map(Number));
    assert.equal(pairs.length,173);
    const test=seq(173).map(i=>base(i+278));
    assert.equal(test.indexOf(Math.max(...test)),76);
    assert.equal(test[76],main);
    for(const [i,score] of test.entries()){
      const tick=i+278;
      const t=tick/1000;
      const state=view("game",tick,index);
      const y=207-(score-30)*4.15,x=38+i*296/172;
      close(pairs[i][0],x);close(pairs[i][1],y);
      const dot=attributes(state.svg,"circle").at(-1);
      close(+dot.cx,x);close(+dot.cy,y);
      assert.equal(dot.class,"pin");
      const eligible=L.filter(q=>q<Math.log(t)).length;
      const ties=L.filter(q=>q===Math.log(t)).length;
      assert.deepEqual(state.table.flat(),[
        k,p,b,eligible,ties,t.toFixed(3),"0.354",(low/1e6).toFixed(6),((low+1)/1e6).toFixed(6)
      ].map(String));
      assert(state.headline.endsWith(score.toFixed(4)));
      assert.equal(state.headline.startsWith("Best threshold"),tick===354);
      assert.equal(state.number,t.toFixed(3));
      assert(state.svg.includes("66.43 · limiting lower bound"));
      if(tick===354)assert(state.detail.includes("Taking "+(b-before)+" of the ties"));
    }
  }
}

// Numerical cross-check of all 19 scores. Exact Sturm verification uses
// check_papers.py and the published rational interval code.
function weighted(entries,counts,exponent) {
  const f=(x)=>entries.reduce((p,[a,b],i)=>p*Math.hypot(x-a,b)**(exponent*counts[i]),Math.exp(-x));
  const step=1/256;
  let best=f(0),loc=0;
  for(let i=1;i<=16/step;i++){
    const v=f(i*step);
    if(v>best){best=v;loc=i*step;}
  }
  let left=Math.max(0,loc-step),right=loc+step;
  for(let i=0;i<64;i++){
    const l=(2*left+right)/3,r=(left+2*right)/3;
    if(f(l)<f(r))left=l;else right=r;
  }
  return Math.max(best,f((left+right)/2));
}
function checkProfiles(papers){
  if(papers){
    const raw=JSON.parse(read(path.join(papers.profiles,"software/example.json")));
    assert.deepEqual(raw,{A:[["1/4","1/3",3],["7/5","1/40",2]],B:[["-2/7",0,1],["3/2","-1/9",3]]});
    assert(read(path.join(papers.profiles,"examples.tex")).includes("0.5949194958700764286647"));
  }
  const A=[[1/4,1/3],[7/5,1/40]],B=[[-2/7,0],[3/2,-1/9]];
  const denom=weighted(A,[3,2],1)*weighted(B,[1,3],1);
  const all=[];
  for(let a=0;a<=3;a++)for(let b=0;b<=2;b++)for(let c=0;c<=1;c++){
    const d=4-a-b-c;
    if(d<0||d>3)continue;
    const score=2*weighted(A,[a,b],2)*weighted(B,[c,d],2)/denom;
    const ways=[1,3,3,1][a]*[1,2,1][b]*[1,3,3,1][d];
    all.push({vector:[a,b,c,d],score,ways});
  }
  all.sort((a,b)=>a.score-b.score);
  assert.equal(all.length,19);assert.equal(embedded.counts.length,19);
  assert.deepEqual(all[0].vector,[1,1,1,1]);
  assert.deepEqual(all[1].vector,[2,0,1,1]);
  assert.equal(all.reduce((t,d)=>t+d.ways,0),126);
  assert.equal(all[0].ways,18);
  assert(all[1].score>1.11109);
  for(const [i,data] of all.entries()){
    const [counts,lo,hi]=embedded.counts[i];
    assert.deepEqual(counts,data.vector);
    const exact=s=>BigInt(s.replace(".",""));
    assert.equal(exact(hi)-exact(lo),1n);
    close(data.score,Number(lo),1e-10);
    if(i)assert(exact(lo)>exact(embedded.counts[i-1][2]));
    const coeff=Math.sqrt(data.score),multiple=Math.sqrt(data.score/all[0].score);
    for(const mode of [0,1]){
      const state=view("profiles",i+1,mode);
      assert.equal(state.number,(i+1)+" of 19");
      const values=state.table.flat();
      assert.deepEqual(values.slice(0,5),[
        counts.slice(0,2).join(", "),counts.slice(2).join(", "),String(data.ways),
        coeff.toFixed(6),multiple.toFixed(6)
      ]);
      assert(exact(values[5])*1000000000000n<=exact(lo));
      assert(exact(values[6])*1000000000000n>exact(hi));
      assert.equal(exact(values[6])-exact(values[5]),1n);
      assert.equal(state.headline.startsWith("Minimum"),i===0);
      const marks=["circle","rect"].flatMap(tag=>attributes(state.svg,tag));
      const draw=marks.filter(p=> +(p.cy||p.y)<45);
      assert.equal(draw.length,9);
      for(let j=0;j<4;j++){
        const found=draw.filter(s=>Math.abs(Number(s.cx||s.x)-(52+84*j))<27);
        assert.equal(found.length,[3,2,1,3][j]);
        assert.equal(found.filter(s=>s.class==="ordinary").length,counts[j]);
      }
      const plotted=marks.filter(p=> +(p.cy||p.y)>60);
      assert.equal(plotted.length,19);
      for(const p of plotted) {
        const x=+(p.cx||p.x)+(p.x?5:0),y=+(p.cy||p.y)+(p.y?5:0);
        const j=Math.round((x-46)/16);
        close(x,46+16*j);
        assert.equal(p.class==="pin",i===j);
        const ratio=mode?Math.sqrt(all[j].score/all[0].score):2*Math.sqrt(all[j].score);
        close(y,207-130*Math.log(ratio)/Math.log(mode?32:50));
      }
    }
  }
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
    assert(html.includes('src="../pqsp-game/examples.js"'));
    assert(html.includes('href="../pqsp-game/endpoints.css"'));
    assert(html.includes('<form hidden aria-describedby="how-to">'));
    assert(html.includes(`data-experiment="${name}" data-endpoint-example`));
    assert(html.toLowerCase().includes("parallel qsp factorization"));
    assert.equal(localPDF.subarray(0, 5).toString("ascii"), "%PDF-");
    assert(html.includes('<section id="example" class="pq endpoints"'));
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
      assert.equal(key, name);
      assert(!parts.includes(".."));
      if (papers) {
        const info = fs.statSync(path.join(papers[key], ...parts));
        assert(kind === "tree" ? info.isDirectory() : info.isFile());
      }
    }
    for (const other of names) {
      if (name !== other)
        assert(html.includes('href="/research/pqsp-' + other + '/#example"'));
    }
    exerciseControls(name, html);
  }
  assert.equal(commits.size, 1);
  if (process.env.PQSP_ENDPOINTS_REV) assert(commits.has(process.env.PQSP_ENDPOINTS_REV));
}

function calculation(source) {
  const papers =
    typeof source === "string"
      ? Object.fromEntries(names.map((key) => [key, path.join(source, key)]))
      : source;
  checkGames(papers);
  checkProfiles(papers);
  staticChecks(papers);
}

// Hook for the portfolio's browser suite. No browser dependency is
// needed for the mathematical checks or the simulated control events.
async function browser(page, width, noOverflow) {
  if (width === 320) calculation();
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-endpoint-example]");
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
    const cases = {
      game: [ [278,0], [354,0], [354,1], [320,2], [350,3], [354,4], [355,5], [450,5], defaults.game ],
      profiles: [ [1,1], [19,0], [17,1], [2,0], [9,1], [11,0], defaults.profiles ],
    };
    for (const [a, b] of cases[name]) {
      await first.fill(String(a));
      if (b !== undefined) await second.selectOption({ value: String(b) });
      await compare(a, b);
    }
    {
      await first.press("ArrowRight");
      await compare(defaults[name][0] + 1, defaults[name][1]);
      await first.press("End");
      await compare(name === "game" ? 450 : 19, defaults[name][1]);
      await first.press("Home");
      await compare(name === "game" ? 278 : 1, defaults[name][1]);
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
  console.log(width, "px, two parallel QSP endpoint examples and controls passed");
}

browser.plain = async function (page) {
  for (const name of names) {
    await page.goto("/research/pqsp-" + name + "/#example");
    const panel = page.locator("[data-endpoint-example]");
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
  const source = process.argv[2] === "--map" ? JSON.parse(process.argv[3]) : process.argv[2];
  calculation(source);
  console.log("Checked 1,038 game settings and both views of all 19 profile allocations. Input and change events passed.");
  if(source)console.log("Compared the exact source lists, printed base intervals, profile locations and PDFs.");
}
