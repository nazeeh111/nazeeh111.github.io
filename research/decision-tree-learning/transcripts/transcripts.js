"use strict";

// Read the five disjoint triples in mask order. The first two bits have
// been pinned. Use exact integers even for the order-twelve coefficient.
const parts = Array.from({length:5}, (_, j) => 7 << (3*j));
const switches = Array.from({length:15}, (_, j) => 1 << j);
const free = 32764;
const lamp = word => parts.some(p => (word & p) === p);
const negatives = parts.reduce((rows, part) => rows.flatMap(
  row => switches.filter(i => i & part).map(i => row | i)), [0]);

function records(lo, clean) {
  const rows = [];
  const zero = lo ^ 3;
  for (const q of negatives) {
    if (q & lo) continue;
    if (clean && switches.some(i => (q & free & i) && !lamp((free | lo) ^ (q & free) ^ i))) continue;
    for (const p of parts) {
      if (p & zero) continue;
      if (clean && switches.some(i => (p & free & i) && lamp((p | lo) ^ i))) continue;
      rows.push({p, q, pivot: p & q});
    }
  }
  return rows;
}

function count(rows, order) {
  const bins = new Map();
  for (const record of rows) {
    const i = record.pivot;
    bins.set(i, (bins.get(i) || 0n) + 1n);
  }
  const values = Array(order+1).fill(0n);
  values[0] = 1n;
  for (const c of bins.values()) {
    for (let j = order; j > 0; j--) values[j] += values[j-1]*c;
  }
  return values[order];
}

function measure(lo, clean, order) {
  if (!Number.isInteger(lo) || lo < 0 || lo > 3 || typeof clean !== "boolean"
      || !Number.isInteger(order) || order < 1 || order > 12) throw new RangeError("configuration");
  const rows = records(lo, clean);
  const scores = [4,8].map(i => [0,1].map(b =>
    count(rows.filter(row => !((b ? row.q : row.p) & i)), order)));
  const flat = scores.flat();
  const min = flat.reduce((x,y) => x < y ? x : y);
  const index = flat.indexOf(min);
  return {
    rows: rows.length, total: count(rows,order).toString(),
    answer: index % 2, bit: index < 2 ? 4 : 8,
    scores: scores.map(pair => pair.map(String)), relevant: lo === 3,
    lit: 8192 - (lo === 3 ? 1 : 2) * 7**4
  };
}

if (typeof module !== "undefined") module.exports = {measure, lamp, records};
if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const el = (tag, type, text) => {
    const cell = document.createElement(tag);
    if (type) cell.className = type;
    cell.textContent = text;
    return cell;
  };
  const integer = x => BigInt(x).toLocaleString("en-US");
  let lo = 1, clean = false;
  const labels = ["A","B","C","D","E"];
  labels.forEach((letter,j) => {
    $("board").append(el("span","rowlabel",letter));
    for (let k=1; k<=3; k++) {
      const id = letter+k, visible = j === 0 && k < 3;
      const cell = el(visible ? "button" : "span","tile","?");
      cell.id = id;
      if (visible) {
        cell.type = "button";
        cell.addEventListener("click", () => {lo ^= k; render();});
      } else cell.setAttribute("aria-label",id+" unknown");
      $("board").append(cell);
    }
  });

  function render() {
    const order = Number($("group").value);
    const data = measure(lo,clean,order);
    const pickA = data.bit === 4;
    const wasted = pickA && !data.relevant;
    const best = pickA ? "A3" : "B1";
    const before = measure(lo,false,order);
    for (const j of [1,2]) {
      const b = Number(Boolean(lo & j)), button = $("A"+j);
      button.setAttribute("aria-pressed", String(Boolean(b)));
      button.setAttribute("aria-label", "Switch A"+j);
      button.replaceChildren(el("span","small","A"+j), el("span","",String(b)));
    }
    for (const id of ["A3","B1"]) {
      const node = $(id);
      node.classList.toggle("irrelevant",id === "A3" && !data.relevant);
      node.classList.toggle("question", id === best);
      node.textContent = id === best ? id+" ?" : "?";
      node.setAttribute("aria-label",id+(id === best ? " proposed next" : " unknown"));
    }
    $("keep").setAttribute("aria-pressed",String(!clean));
    $("prune").setAttribute("aria-pressed",String(clean));
    $("order").textContent = order;
    $("choice").textContent = "Ask about "+best;
    $("choice").parentElement.classList.toggle("warning",wasted);
    $("explain").textContent = wasted ?
      "Row A already has a zero. Neither answer at A3 can change the light. The score still rewards asking." :
      data.relevant ? (pickA ? "Two ones make A3 decisive for this row. Another one would turn the light on." :
      "Row A is still possible. A larger group changes which question earns the best score.") :
      "Row A already has a zero. B1 begins a fresh row that could still turn the light on.";
    $("truth").textContent = integer(data.lit)+" of 8,192 possible completions turn the light on.";
    const removed = before.rows-data.rows;
    $("why").textContent = clean ?
      (removed ? "The check removes "+integer(removed)+" records that still demand a zero at A3. Row A has already failed." :
      "Each surviving record still needs every switch it mentions.") :
      data.relevant ? "Row A can still light up. All the records that survive are still minimal." :
      "Some records still ask for a zero at A3. Try checking which proofs actually need that switch.";
    const bars = [];
    const scores = data.scores.flat();
    const low = scores.map(BigInt).reduce((x,y) => x < y ? x : y);
    scores.forEach((amount,k) => {
      const hit = k === (pickA ? 0 : 2)+data.answer;
      const line = el("div", hit ? "test chosen" : "test","");
      const track = el("div","track","");
      const fill = el("div","fill","");
      fill.style.width = (Number(10000n*BigInt(amount)/BigInt(data.total))/100)+"%";
      track.setAttribute("aria-hidden","true");
      track.append(fill);
      const name = (k < 2 ? "A3" : "B1")+" = "+(k%2)+(hit ? " · pick" : "");
      line.append(el("span","branch",name),track,el("span","amount",integer(amount)));
      bars.push(line);
    });
    $("bars").replaceChildren(...bars);
    const tied = scores.filter(q => BigInt(q) === low).length > 1;
    $("compared").textContent = "B1 represents all 12 switches in rows B to E. "+(tied ?
      "Ties use the earlier switch, then zero." : "Each bar is the share of the current count left after that answer.");
    $("count").textContent = integer(data.rows)+" records now. "+
      (order === 1 ? "Each one counts by itself." :
       "They give "+integer(data.total)+" groups of "+order+" records with different meeting switches.");
  }
  $("reset").addEventListener("click", () => {lo=1; clean=false; $("group").value=1; render();});
  $("keep").addEventListener("click", () => {clean=false; render();});
  $("prune").addEventListener("click", () => {clean=true; render();});
  $("group").addEventListener("input", render);
  render();
  $("lab").hidden = false;
}
