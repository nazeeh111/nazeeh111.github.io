"use strict";

function nameOf(key) {
  const mark = key[0] === "A" ? "" : "′";
  const names = {z:"z", x:"x", "0":"a", "1":"b", "2":"c", "b1":"d"};
  const label = names[key.slice(1)];
  if (!label) throw new Error("Unexpected test " + key);
  return label + mark;
}

function describe(example) {
  const a = nameOf(example.pair + "1"), b = nameOf(example.pair + "b1");
  const both = a + " and " + b;
  const paths = example.paths.map((p, i) => {
    const cached = p.saved === example.pair;
    const last = p.raw.slice(8).map(([key]) => nameOf(key));
    const done = p.answer === 1;
    const title = i === 0 ? "First path" : "Second path";
    const known = nameOf(p.saved + "1");
    let one = cached ? "Reuse " + a + " = 1" : "Need to ask " + a;
    if (!cached && last.length) one = "9 · Ask " + a + " = 1";
    const two = done ? p.raw.length + " · Ask " + b + " = 1" : "No test of " + b;
    const verdict = done ? "On in " + p.raw.length : "Unfinished";
    const next = done ? "Both are on" : "Still need " + (cached || last.length ? b : a);
    return {title, cached, known, one, two, verdict, next, done, raw:p.raw};
  });
  let result;
  if (example.limit === 8) result = "Neither path can finish yet. Both still need " + b + ".";
  else if (example.limit === 9) {
    const [first,second] = paths[0].done ? ["first","second"] : ["second","first"];
    result = "The " + first + " path finishes. The " + second +
             " spends its last question on " + a + " and cannot ask " + b + ".";
  } else result = "Both paths finish. Remembering " + a + " still saves one question.";
  return {both, paths, result};
}

function lane(p, i) {
  const id = "path-" + i;
  const line = i === 0 ? "first" : "second";
  const shape = '<svg class="lane" viewBox="0 0 184 204" role="img" aria-labelledby="' + id + '-title ' + id + '-desc">' +
    '<title id="' + id + '-title">' + p.title + '</title>' +
    '<desc id="' + id + '-desc">The ' + line + ' path knows ' + p.known + ' from its first eight questions and is ' +
      (p.done ? 'finished' : 'still waiting for an answer') + '.</desc>' +
    '<path class="link" d="M92 40V60M92 100V120M92 160V180"/>' +
    '<path class="arrow" d="M88 54L92 60L96 54M88 114L92 120L96 114M88 174L92 180L96 174"/>' +
    '<rect class="step" x="4" y="0.5" width="176" height="39" rx="6"/>' +
    '<text x="92" y="26">Knows ' + p.known + ' = 1</text>' +
    '<rect class="' + (p.cached ? "saved" : "step") + '" x="4" y="60" width="176" height="40" rx="6"/>' +
    '<text x="92" y="86">' + p.one + '</text>' +
    '<rect class="' + (p.done ? "step" : "out") + '" x="4" y="120" width="176" height="40" rx="6"/>' +
    '<text class="' + (p.done ? "" : "muted") + '" x="92" y="146">' + p.two + '</text>' +
    '<text class="muted note" x="92" y="198">' + p.next + '</text></svg>';
  return '<section class="route"><h3>' + p.title + '</h3>' + shape +
    '<p class="verdict ' + (p.done ? "yes" : "waiting") + '">' + p.verdict + '</p></section>';
}

function update() {
  const byId = id => document.getElementById(id);
  const form = new FormData(byId("choices"));
  const ex = TRACES.find(x => x.pair === form.get("pair") && x.limit === +form.get("limit") && x.width === +form.get("width"));
  const {both, paths, result} = describe(ex);
  byId("which").textContent = both;
  byId("question").textContent = "After eight questions, try " + both;
  byId("paths").innerHTML = paths.map(lane).join("");
  byId("result").textContent = result;
  byId("strips").innerHTML = paths.map(p => '<h3>' + p.title + '</h3><ol>' +
    p.raw.map(([key,value], j) => '<li class="' + (j === 3 ? "diff" : j >= 8 ? "fresh" : "") +
      '"><small>' + (j+1) + '</small><span>' + nameOf(key) + '=' + value + '</span></li>').join("") + '</ol>').join("");
  byId("numbers").textContent = "Both paths leave " + ex.left + " of the original " + ex.initial +
    " rows in the planner after eight questions. The remembered answers differ.";
  byId("measure").textContent = "At a limit of " + ex.limit + ", this test has " + ex.leaves +
    " paths, counting the unfinished ones. Here is their share of all " +
    (ex.width === 4 ? "4,096" : "2¹¹⁴⁸") + " switch settings.";
  const bar = byId("bar");
  const labels = ["Off", "On", "Unfinished"];
  ex.units.forEach((u, j) => bar.children[j].style.width = (100*u/1024) + "%");
  byId("legend").innerHTML = ex.units.map((u, j) => '<li><i aria-hidden="true"></i>' +
      labels[j] + ' <strong>' + u + '/1,024</strong></li>').join("");
}

if (typeof document !== "undefined") {
  document.getElementById("choices").addEventListener("change", update);
  // A reset event runs before the browser restores the default radio buttons.
  document.getElementById("choices").addEventListener("reset", () => setTimeout(update, 0));
  update();
  document.getElementById("example").hidden = false;
}
if (typeof module !== "undefined") module.exports = {describe, nameOf, lane};
