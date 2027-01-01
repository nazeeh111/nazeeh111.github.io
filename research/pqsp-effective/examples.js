/* Every integer in the three series is floor(10^10 times the exact value).
   The source solver compares quadratic radicals before truncating. */
"use strict";
(() => {
  const data = [
    {"name":"long","k":2,"q":1024,"Q":256,"p":263211,"s":262144,"best":9,"mass":63062205,"M":5132563062205,"cost":[452554711890,288128731871,216669145341,174633922953,146598365823,126461872573,111258325489,99355144248,89774161917,83004757604,83342610373,83681838298,84022446977,84364442029,84707829098,85052613848,85398801970,85746399175,86095411198,86445843799,86797702760,87150993886,87505723006,87861895973,88219518666,88578596983,88939136850,89301144216,89664625055,90029585363,90396031162,90763968499,91133403444,91504342094,91876790569,92250755015,92626241601,93003256523,93381806002,93761896285,94143533642,94526724370,94911474794,95297791259,95685680142,96075147842,96466200785,96858845424,97253088237,97648935730,98046394434,98445470907,98846171733,99248503525,99652472921,100058086586,100465351213,100874273522,101284860260,101697118201,102111054149,102526674933,102943987411,103362998468,103783715018],"norm":[56551629623,35858860760,26856095778,21558091142,18023814522,15485066527,13568188647,12067452527,10859566448,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000],"peak":[5181968281,7123534326,7836655640,8247363474,8520801013,8717830862,8867275751,8984838318,9079897178,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000]},
    {"name":"pair","k":2,"q":112,"Q":28,"p":33567,"s":32768,"best":1,"mass":236551105,"M":572736551105,"cost":[77455272840,40159748280,40441795547,41427909885,42438069187,43472859753,44532882182,45618751715,46731098597,47870568439,49037822595,50233538545,51458410288,52713148747],"norm":[20097671625,10172393374,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000],"peak":[2497988557,6496173598,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000]},
    {"name":"seven","k":7,"q":180,"Q":45,"p":33257,"s":32768,"best":1,"mass":509146178,"M":3168009146178,"cost":[31092892877918,4269290117109,4405738128921,4605937983566,4815235061112,5034042745797,5262793206332,5501938249480,5751950212420,6013322895670,6286572538391,6572238838015,6870886016210,7183103933271,7509509253166,7850746661507,8207490138876,8580444292011,8970345745477],"norm":[19758186838,10043354638,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000],"peak":[2443308339,6493655954,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000]},
    {"name":"eight","k":8,"q":128,"Q":24,"p":534185,"s":524288,"best":1,"mass":710549124,"M":1940710549124,"cost":[31215104936703,4280099479670,4612548523227,4970819949439,5356919465522,5773008568401,6221416645394,6704654014796,7225425979371,7786647971418,8391461874206,9043253611146],"norm":[16743625635,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000,10000000000],"peak":[1566494265,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000,-10000000000]}
  ];
  const format = (n) => n.toLocaleString("en-US");
  const decimal = (n, digits = 10) => {
    const [whole, part] = [
      Math.floor(n / 1e10),
      String(n % 1e10).padStart(10, "0"),
    ];
    return format(whole) + "." + part.slice(0, digits);
  };
  const coord = (x) => String(+x.toFixed(2));
  const line = (x, y, u, v, cls = "grid") =>
    `<line x1="${coord(x)}" y1="${coord(y)}" x2="${coord(u)}" y2="${coord(v)}" class="${cls}"/>`;
  const label = (x, y, value, cls = "", anchor = "middle") =>
    `<text x="${coord(x)}" y="${coord(y)}" text-anchor="${anchor}" class="${cls}">${value}</text>`;
  const dot = (x, y, r, cls) =>
    `<circle cx="${coord(x)}" cy="${coord(y)}" r="${r}" class="${cls}"/>`;

  function graph(name, d, j) {
    const last = d.cost.length - 1;
    const title =
      "Degree " + format(d.k * d.q) + " · " + d.cost.length + " choices";
    const description =
      "The cost falls to " +
      decimal(d.cost[d.best]) +
      " at j = " +
      d.best +
      " and then rises. The selected j = " +
      j +
      " gives " +
      decimal(d.cost[j]) +
      ". Costs are truncated to ten decimal places.";
    const x = (i) => 52 + (287 * i) / last;
    const top = d.k > 2 ? 3200 : d.q === 112 ? 10 : 50;
    const y = (i) => 174 - (129 * d.cost[i]) / (1e10 * top);
    const header = `<title id="${name}-title">${title}</title><desc id="${name}-desc">${description}</desc>`;
    let svg =
      header +
      label(8, 18, "Cost K", "ink", "start") +
      label(347, 18, d.cost.length + " choices", "ink", "end");
    for (const f of [0, 0.5, 1]) {
      const v = 174 - 129 * f;
      svg +=
        line(52, v, 339, v, f ? "grid" : "axis") +
        label(43, v + 5, format(f * top), "", "end");
    }
    for (let i = 0; i <= 4; i++) {
      const tick = Math.round((last * i) / 4);
      svg +=
        line(x(tick), 174, x(tick), 179, "axis") + label(x(tick), 195, tick);
    }
    svg += label(195, 218, "Zeros at 0 per marked factor (j)", "ink");
    svg += line(x(j), 174, x(j), y(j), "cursor");
    svg +=
      '<polyline class="trace" points="' +
      d.cost.map((v, i) => coord(x(i)) + "," + coord(y(i))).join(" ") +
      '"/>';
    d.cost.forEach((_, i) => {
      svg += dot(x(i), y(i), last > 20 ? 1.2 : 2.4, "cold");
    });
    // A square denotes the minimizer. The filled circle denotes the slider.
    const a = x(d.best),
      b = y(d.best);
    svg += `<rect x="${coord(a - 6)}" y="${coord(b - 6)}" width="12" height="12" class="optimum"/>`;
    svg += dot(x(j), y(j), 4.6, "selected");
    svg +=
      '<rect x="133" y="54" width="11" height="11" class="optimum"/>' +
      label(152, 64, "Best j = " + d.best, "ink", "start") +
      dot(138.5, 84, 4.6, "selected") +
      label(152, 89, "Selected j = " + j, "ink", "start");
    return { height: 228, title, description, svg };
  }

  function view(name, example, j) {
    const d = data[example];
    if (
      name !== "effective" ||
      !Number.isInteger(example) ||
      !d ||
      !Number.isInteger(j) ||
      j < 0 ||
      j >= d.cost.length
    ) {
      throw new RangeError("Unknown example or marked root count");
    }
    const { k, q, Q, best } = d,
      r = Math.floor(k / 2),
      m = k * Q;
    const last = d.cost.length - 1,
      start = Math.min(last - 2, Math.max(0, j - 1));
    const rows = Array.from({ length: 3 }, (_, h) => {
      const i = start + h;
      return [
        i === j ? i + " ✓" : String(i),
        decimal(d.norm[i], 5),
        decimal(d.cost[i]),
      ];
    });
    const fmtPeak =
      d.peak[j] === -1e10 ? "−1" : "about " + decimal(d.peak[j], 5);
    const detail =
      j === best
        ? "The minimum occurs at j = " + best + "."
        : "The minimum at j = " +
          best +
          " is " +
          decimal(d.cost[best]) +
          " when truncated.";
    const direction =
      j < best
        ? " Raising j by one lowers the cost."
        : j > best
          ? " Lowering j by one lowers the cost."
          : " Either adjacent count costs more.";
    const slack = m - r * j,
      per = Math.floor(slack / (k - r)),
      rem = slack % (k - r);
    const groups = [[r, 1, j, q - j - 1]];
    if (k - r - rem) groups.push([k - r - rem, 0, per, q - per]);
    if (rem) groups.push([rem, 0, per + 1, q - per - 1]);
    const allocation =
      groups
        .map(
          ([count, h, c, f]) =>
            count +
            (count === 1 ? " factor" : " factors") +
            " with " +
            h +
            " at 1, " +
            c +
            " at 0 and " +
            f +
            " distant",
        )
        .join(". ") + ".";
    const summary =
      format(k * q) +
      " roots give an effective count of about " +
      decimal(d.M, 4) +
      ". The " +
      format(k * q - m - r) +
      " distant roots contribute only " +
      decimal(d.mass, 6) +
      " to that count.";
    return {
      ...graph(name, d, j),
      headline: "K ≈ " + decimal(d.cost[j]),
      detail: detail + direction,
      peak:
        (r === 1 ? "The marked factor peaks" : "Each marked factor peaks") +
        " at x = " +
        fmtPeak +
        ".",
      allocation,
      summary,
      groups,
      rows,
      best,
      last,
      j,
      parameters:
        "Each factor has degree " +
        format(q) +
        ". B = " +
        d.p +
        "/" +
        d.s +
        ".",
      interval:
        "[" +
        decimal(d.cost[j]).replaceAll(",", "") +
        ", " +
        decimal(d.cost[j] + 1).replaceAll(",", "") +
        ")",
    };
  }

  function mount(panel) {
    const form = panel.querySelector("form");
    const first = form.elements.namedItem("first");
    const second = form.elements.namedItem("second");
    const reset = form.elements.namedItem("best");
    let previous, prevCount;
    const paint = (snap) => {
      const index = Number(first.value);
      const d = data[index];
      const changed = previous !== undefined && previous !== index;
      second.max = String(d.cost.length - 1);
      if (changed || snap) second.value = String(d.best);
      if (previous === index && Number(second.value) === prevCount) return;
      previous = index;
      prevCount = Number(second.value);
      const state = view(panel.dataset.experiment, index, Number(second.value));
      panel.querySelector("svg").innerHTML = state.svg;
      panel.querySelector("[data-number]").textContent = String(state.j);
      panel.querySelector("[data-readout]").textContent = state.headline;
      panel.querySelector("[data-note]").textContent = state.detail;
      for (const field of [
        "summary",
        "parameters",
        "allocation",
        "peak",
        "interval",
      ]) {
        panel.querySelector("[data-" + field + "]").textContent = state[field];
      }
      for (const cell of panel.querySelectorAll("[data-cell]")) {
        const [i, h] = cell.dataset.cell.split("-").map(Number);
        cell.textContent = state.rows[i][h];
      }
    };
    for (const type of ["input", "change"])
      form.addEventListener(type, () => paint(false));
    form.addEventListener("submit", (ev) => ev.preventDefault());
    reset.addEventListener("click", () => paint(true));
    paint(false);
    form.hidden = false;
  }

  if (typeof module !== "undefined")
    module.exports = { view, mount, records: data };
  if (typeof document !== "undefined") {
    for (const panel of document.querySelectorAll("[data-effective-example]"))
      mount(panel);
  }
})();
