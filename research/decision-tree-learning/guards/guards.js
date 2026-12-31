"use strict";

// Each mask selects the two ends of a wire, in the order a b c d y z.
const names = ["a", "b", "c", "d", "y", "z"];
const edges = [3, 6, 12, 17, 20, 48];
const light = x => Number(edges.some(pair => (x & pair) === pair));

function calculate(m) {
  if (!Number.isInteger(m) || m < 2 || m > 200) throw new RangeError("Expected a price from 2 to 200");
  const price = [1, 1, m, 2, m+5, 2];
  const solutions = new Map();

  function best(lo, hi) {
    // The function increases, so matching corner answers settle the cell.
    if (light(lo) === light(hi)) return {total:0, tree:light(lo)};
    const key = (hi << 6) | lo;
    if (solutions.has(key)) return solutions.get(key);
    let chosen;
    for (let j=0; j<6; j++) {
      if (!((hi ^ lo) & (1 << j))) continue;
      const row = split(lo, hi, j);
      if (!chosen || row.total < chosen.total) chosen = row;
    }
    solutions.set(key, chosen);
    return chosen;
  }

  function split(lo, hi, j) {
    const off = best(lo, hi ^ (1 << j));
    const on = best(lo | (1 << j), hi);
    return {price:price[j], zero:off.total, one:on.total,
            total:price[j]+Math.max(off.total,on.total), tree:[j,off.tree,on.tree]};
  }

  return names.map((_, j) => split(0,63,j));
}

function follow(rows, start, answers) {
  let tree = rows[start].tree;
  let spent = 0;
  const path = [];
  for (const b of answers) {
    if (!Array.isArray(tree) || (b !== 0 && b !== 1)) throw new RangeError("Invalid path");
    const j = tree[0];
    spent += rows[j].price;
    path.push({j,b,price:rows[j].price});
    tree = tree[1+b];
  }
  return {path, spent, next:Array.isArray(tree) ? tree[0] : null,
          value:Array.isArray(tree) ? null : tree};
}

function setup() {
  const byId = id => document.getElementById(id);
  let start = 0;
  let answers = [];
  let rows;
  const buttons = names.map((name,j) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "score";
    const key = document.createElement("i");
    key.textContent = name;
    b.append(key,document.createElement("strong"),document.createElement("span"));
    b.onclick = () => choose(j);
    byId(name).onclick = () => choose(j);
    byId("scores").append(b);
    return b;
  });

  function showPath() {
    const {path,spent,next,value} = follow(rows, start, answers);
    byId("startNote").textContent = "Start at "+names[start]+". Each later question uses an optimal continuation. Choose the answers to see when the light is decided.";
    byId("path").replaceChildren();
    for (const {j,b,price} of path) {
      const item = document.createElement("li");
      const note = document.createElement("small");
      note.textContent = "cost "+price;
      item.append(names[j]+(b ? " on" : " off"), note);
      byId("path").append(item);
    }
    byId("back").disabled = !path.length;
    byId("off").hidden = byId("on").hidden = next === null;
    byId("again").hidden = next !== null;
    byId("next").textContent = next === null ?
      "The light is "+(value ? "on." : "off.") : "Is "+names[next]+" on? This check costs "+rows[next].price+".";
    byId("account").textContent = "Spent "+spent+" of a possible "+rows[start].total+" units.";
  }

  function choose(j) {
    start = j;
    answers = [];
    display();
  }

  function display() {
    const m = Number(byId("price").value);
    rows = calculate(m);
    byId("m").textContent = m;
    const best = Math.min(...rows.map(r => r.total));
    names.forEach((name,j) => {
      const r = rows[j];
      const gap = r.total-best;
      const node = byId(name);
      node.setAttribute("aria-label", "Start at "+name+", price "+r.price);
      node.setAttribute("aria-pressed", String(j === start));
      node.querySelector("span").textContent = r.price;
      const b = buttons[j];
      b.setAttribute("aria-label", "Start at "+name+", total "+r.total+(gap === 0 ? ", optimal" : ""));
      b.setAttribute("aria-pressed", String(j === start));
      b.classList.toggle("good", gap === 0);
      b.querySelector("strong").textContent = r.total;
      b.querySelector("span").textContent = gap ? "+"+gap : "best";
    });
    const row = rows[start];
    const key = names[start];
    byId("headline").textContent = "Starting at "+key;
    byId("feeLabel").textContent = "Cost to check "+key;
    byId("total").textContent = row.total;
    byId("fee").textContent = row.price;
    byId("low").textContent = row.zero;
    byId("high").textContent = row.one;
    byId("math").textContent = row.price+" + "+Math.max(row.zero,row.one)+" = "+row.total+
      ". Allow for the costlier answer.";
    const gap = row.total-best;
    byId("judgment").classList.toggle("good", !gap);
    byId("judgment").textContent = gap ?
      "Start at c or y to save "+gap+(gap===1 ? " unit." : " units.") :
      "An optimal start. Both c and y guarantee a total of at most "+best+".";
    byId("gap").textContent = "The cheapest pair, ab, costs 2 to read. The cheapest pair containing an optimal start costs "+(m+1)+".";
    showPath();
  }

  byId("price").oninput = () => display();
  byId("reset").onclick = () => {
    byId("price").value = 100;
    choose(0);
  };
  byId("back").onclick = () => {
    answers.pop();
    showPath();
    byId("off").focus({preventScroll:true});
  };
  byId("again").onclick = () => {
    answers = [];
    showPath();
    byId("off").focus({preventScroll:true});
  };
  ["off","on"].forEach((id,b) => {
    byId(id).onclick = () => {
      answers.push(b);
      showPath();
      if (!byId("again").hidden) byId("again").focus({preventScroll:true});
    };
  });
  display();
  byId("lab").hidden = false;
}

if (typeof module !== "undefined") module.exports = {calculate,light,follow};
if (typeof document !== "undefined") setup();
