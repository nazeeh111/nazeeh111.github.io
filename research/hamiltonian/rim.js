/* Seven-site example in Closing prescribed exterior paths around a bipyramid.
   The horizontal coordinates have two poles over (0,0), at heights -100 and
   100. All rim heights vanish except the chosen site, at height one. */
(() => {
  "use strict";
  const xy = [[0,5],[-3,4],[-5,1],[-2,-4],[2,-4],[5,-2],[4,3]];
  const routes = {
    "0": "A014 A046 0456 B056 56 A456 45 B045 B034 34 A134 0134 0123 B023 23 A123 12 B012 01",
    "1": "A015 A125 12 B123 23 A234 34 B134 1234 1245 A245 45 B145 B156 56 A056 0156 B016 01",
    "2": "A016 0126 B026 B256 56 A356 2356 2345 B245 45 A345 34 B234 23 A236 A126 12 B012 01",
    "3": "A014 A045 45 B345 34 A234 23 B123 12 A124 1234 0134 0345 0356 A056 56 B356 B036 B013 01",
    "4": "A012 12 B124 0124 0234 A023 23 B234 34 A034 A045 45 B456 56 A056 0456 B046 B014 01",
    "5": "A016 0156 B056 56 A156 A145 45 B345 34 A134 1345 1235 B235 23 A123 12 B125 B015 01",
    "6": "A012 12 B126 B236 23 A234 34 B346 2346 2456 A245 45 B456 56 A256 A026 0126 B016 01",
    "path": "01 A012 12 B012 B023 23 A023 A034 34 B034 B045 45 A045 A056 56 B056"
  };
  function situation(n) {
    if (n === 7) return {
      total: "No cycle",
      reason: "All seven vertices are in one plane. A flat rim permits at most two marked paths in a cycle. Here there are six."
    };
    if (n === 3) return {
      total: "14 cells",
      reason: "Each of the three possible cuts misses vertex 3. One piece stays flat in every split. We need four cells avoiding both tips."
    };
    const a = n % 4, b = a + 4;
    return {
      total: "13 cells", a, b,
      reason: "Vertex " + n + " lies on the cut from " + a + " to " + b +
        ". Both pieces are nonplanar. Three cells avoiding the tips suffice."
    };
  }
  function point(i) { return [165 + 23 * xy[i][0], 144 - 23 * xy[i][1]]; }
  function stepText(order, index, closed) {
    const here = order[index];
    const prev = index > 0 ? order[index-1] : closed ? order.at(-1) : null;
    let caption = (index+1) + " of " + order.length + " · " +
      (here.length === 2 ? "Path on " : "Cell ") + here;
    if (prev) {
      let face = Array.from(prev).filter(v => here.includes(v));
      if (face.length === 2) face.unshift((here.length === 4 ? here : prev)[0]);
      caption += " via face " + face.join("");
    } else {
      caption += " · start";
    }
    return caption;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {xy, routes, situation, point, stepText};
    return;
  }
  const el = id => document.getElementById("rim-" + id);
  const picker = el("choice"), mode = el("mode");
  const line = (id, a, b) => {
    const [x1,y1] = point(a), [x2,y2] = point(b);
    Object.entries({x1,y1,x2,y2}).forEach(([key,val]) => el(id).setAttribute(key,val));
  };
  const show = (id, yes) => { el(id).style.display = yes ? "" : "none"; };
  const shape = (id, vertices) => {
    el(id).setAttribute("points", vertices.map(i => point(i).join(",")).join(" "));
  };
  let at = 0;
  function draw() {
    const n = Number(picker.value);
    const {total, reason, a, b} = situation(n);
    const flat = n === 7;
    mode.querySelector('[value="cycle"]').disabled = flat;
    if (flat && mode.value === "cycle") mode.value = "path";
    el("total").textContent = total;
    el("reason").textContent = reason;
    const overview = mode.value === "overview";
    const split = a !== undefined && overview;
    show("cut", split);
    show("piece", split);
    show("alternatives", overview && n === 3);
    show("lift", !flat);
    if (!flat) {
      const [x,y] = point(n);
      el("lift").setAttribute("cx",x);
      el("lift").setAttribute("cy",y);
    }
    if (split) {
      line("cut",a,b);
      shape("piece",[a,a+1,a+2,a+3,b]);
    }
    el("steps").hidden = overview;
    let detail = "";
    show("current",false);
    show("edge",false);
    if (!overview) {
      const closed = mode.value === "cycle";
      const order = routes[closed ? n : "path"].split(" ");
      at = closed ? (at+order.length)%order.length : Math.max(0, Math.min(order.length-1, at));
      const here = order[at];
      const labels = Array.from(here).filter(x => /[0-6]/.test(x));
      if (here.length === 2) {
        line("edge",labels[0],labels[1]);
        show("edge",true);
      } else {
        shape("current",labels);
        show("current",true);
      }
      detail = stepText(order, at, closed);
      el("step").textContent = detail;
      el("prev").disabled = !closed && at === 0;
      el("next").disabled = !closed && at === order.length - 1;
    }
    const summary = flat ? "The rim is flat." : "Vertex " + n + " is lifted.";
    el("description").textContent = "The edge from 6 to 0 is unmarked. " +
      (overview ? reason : summary + " " + detail);
  }
  const reset = () => { at = 0; draw(); };
  picker.addEventListener("change",reset);
  mode.addEventListener("change",reset);
  el("prev").addEventListener("click",() => { at--; draw(); });
  el("next").addEventListener("click",() => { at++; draw(); });
  window.addEventListener("pageshow",reset);
  el("controls").hidden = false;
  el("trace").hidden = false;
  draw();
})();
