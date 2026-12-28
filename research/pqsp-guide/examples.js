"use strict";

// All diagrams have a text readout. The values shown before JavaScript
// starts are generated from these same functions.
(function () {
  const guide = "guide",
    rates = "rates",
    strip = "strip",
    shifts = "shifts";
  const fmt = (x, digits = 2) =>
    x.toLocaleString("en-US", { maximumFractionDigits: digits });
  function label(x, y, value, anchor = "middle", cls = "") {
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${value}</text>`;
  }
  function line(x1, y1, x2, y2, cls = "axis") {
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
  }
  const circle = (x, y, r, cls) =>
    `<circle cx="${x}" cy="${y}" r="${r}" class="${cls}"/>`;
  function square(x, y, r, cls) {
    return `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" class="${cls}"/>`;
  }
  function plot(f, left, right, baseline, scale, n = 280, cls = "trace") {
    const points = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      points.push(
        `${(left + (right - left) * t).toFixed(3)},${(baseline - scale * f(t)).toFixed(3)}`,
      );
    }
    return `<polyline class="${cls}" points="${points.join(" ")}"/>`;
  }

  function depth(q) {
    const bare = 6 - q,
      multiplier = 6 ** ((4 * bare) / 5);
    let svg =
      label(7, 17, "Slot", "start") +
      label(182, 17, "Assigned roots") +
      label(347, 17, "Degree", "end");
    const loads = [q, q, bare, bare];
    loads.forEach((v, i) => {
      const y = 43 + 33 * i;
      svg += label(20, y + 4, i + 1);
      svg += label(329, y + 4, v);
      for (let col = 0; col < 6; col++) {
        const x = 77 + 41 * col;
        if (col >= q) continue;
        if (col >= v) svg += circle(x, y, 7, "vacancy");
        else if (i < 2 && col === 0) svg += square(x, y, 7, "warm");
        else svg += circle(x, y, 7, "cold");
      }
    });
    svg += line(9, 164, 347, 164, "grid");
    svg += square(17, 186, 5, "warm") + label(29, 190, "Root at −1", "start");
    svg += circle(141, 186, 5, "cold") + label(152, 190, "Root at a", "start");
    svg += circle(257, 186, 5, "vacancy") + label(269, 190, "Unused", "start");
    return {
      svg,
      multiplier,
      loads,
      headline: `${fmt(multiplier, 2)}× multiplier`,
      detail: `${2 * bare} ordinary roots remain in slots without a square. Joint success at a target peak is ${fmt(100 / multiplier, 2)}%.`,
      title: `Degree limit ${q}. Slot degrees ${loads.join(", ")}. Two squares, ten ordinary roots.`,
    };
  }

  const rateCosts = [
    [244152754.6875582, 19.1951601917],
    [1, 173354.2655668],
  ];
  function cycles(which, restart) {
    const m = rateCosts[which][restart];
    const one = which === 1,
      same = restart === 1;
    const star = one ? "−0.99" : "−1",
      end = one ? "−1" : "1";
    let svg =
      label(9, 17, "Slot", "start") + label(192, 17, "Twelve roots per slot");
    for (let i = 0; i < 4; i++) {
      const y = 43 + 31 * i;
      svg += label(20, y + 4, i + 1);
      let c = 0;
      if (i < 2) svg += square(55 + 25 * c++, y, 6, "warm");
      if (i < 2 === same) {
        const x = 55 + 25 * c++;
        svg += `<path class="cold" d="M${x} ${y - 8}l8 8 -8 8 -8 -8Z"/>`;
      }
      for (; c < 12; c++) svg += circle(55 + 25 * c, y, 4.6, "neutral");
    }
    svg += line(9, 159, 347, 159, "grid");
    svg += square(19, 183, 5, "warm") + label(30, 187, "At " + star, "start");
    svg +=
      '<path class="cold" d="M134 176l7 7 -7 7 -7 -7Z"/>' +
      label(147, 187, "At " + end, "start");
    svg +=
      circle(235, 183, 4.6, "neutral") +
      label(247, 187, "At " + (one ? "1/8" : "0"), "start");
    const best = m < rateCosts[which][1 - restart];
    const location = same
      ? "Slots 1 and 2 receive both special roots."
      : "Each slot receives one special root.";
    return {
      svg,
      multiplier: m,
      best,
      headline: `${fmt(m)}× multiplier`,
      detail:
        location +
        (best
          ? " This split is optimal among all nine count tables."
          : " The other split is optimal among all nine count tables."),
      title:
        (one
          ? "Both special sites on the left. "
          : "Special sites at opposite ends. ") + location,
    };
  }

  function exceptions(k, m) {
    const fraction = (i) => {
      const r = Math.min(i, Math.floor(k / 2));
      return (r * (k - r)) / k;
    };
    const price = fraction(m);
    const hi = fraction(k);
    const x = (i) => 40 + (290 * i) / k;
    const y = (i) => 153 - (111 * fraction(i)) / hi;
    let svg = label(8, 15, "Power of q", "start");
    svg += line(40, 42, 330, 42, "grid") + line(40, 153, 330, 153, "axis");
    svg += label(30, 157, "0", "end") + label(30, 46, fmt(hi, 2), "end");
    for (let i = 0; i <= k; i++) {
      const u = x(i),
        v = y(i);
      svg += line(u, 153, u, v, i === m ? "picked" : "stem");
      svg += i === m ? square(u, v, 4.8, "warm") : circle(u, v, 3, "cold");
      svg += label(u, 170, i, "middle", i === m ? "chosen" : "");
    }
    svg += label(184, 194, "Allowed exceptions");
    const r = Math.min(m, Math.floor(k / 2));
    return {
      svg,
      price,
      headline: `Power of q  ·  ${fmt(price, 4)}`,
      detail: `${r * (k - r)}/${k} is the exact exponent. ${r === 0 ? "With no exceptions, the cost stays bounded as q grows." : m < Math.floor(k / 2) ? "Allowing one more exception still raises the power." : "The power has reached its maximum within this model."}`,
      title: `At ${k} slots, ${m} exceptions give exponent ${r * (k - r)}/${k}. The curve levels off at ${Math.floor(k / 2)}.`,
    };
  }

  function variation(b) {
    // All seven imaginary parts are 1/28. Common factors cancel.
    const d = (t, j) => (28 * t - (4 * j + 2)) ** 2 + 1;
    const few = b === 1;
    const choice = few ? [3] : [2, 4];
    const removed = few ? [] : [3];
    const ratio = (t) => (few ? d(t, 3) : (d(t, 2) * d(t, 4)) / d(t, 3));
    const mm = few ? 1 : 2 * Math.sqrt(320) - 32;
    // With u=(28x−14)^2 the exchanged ratio is (u²−30u+289)/(u+1).
    // Its minimum occurs at u=√320−1 and equals 2√320−32.
    const high = few ? 197 : 289; // In the exchanged split the central peak wins.
    const width = high / mm;
    let svg = label(10, 17, "Relative squared magnitude", "start");
    svg += line(41, 42, 336, 42, "grid") + line(41, 151, 336, 151);
    svg += label(33, 46, "1", "end") + label(33, 155, "0", "end");
    svg += plot((t) => ratio(t) / high, 41, 336, 151, 109, 392);
    for (let j = 0; j < 7; j++) {
      const x = 41 + (295 * (2 * j + 1)) / 14;
      svg += circle(x, 151, 3, "neutral");
      if (choice.includes(j)) svg += square(x, 151, 4.6, "cold");
      if (removed.includes(j))
        svg +=
          line(x - 5, 146, x + 5, 156, "cut") +
          line(x - 5, 156, x + 5, 146, "cut");
      svg += label(x, 173, j + 1);
    }
    svg += label(188, 195, "Root label, from left to right");
    return {
      svg,
      width,
      headline: `${fmt(width, 3)}× variation`,
      detail: few
        ? "Add root 4. Seven choices were checked."
        : `Add roots 3 and 5 and remove root 4. The checker covers ${[0, 7, 112, 322, 357][b]} signed choices.${b > 2 ? " The extra freedom brings no further gain." : ""}`,
      title: few
        ? "One new root, at the middle label."
        : "The signed change puts the new roots either side of the removed root.",
    };
  }

  function view(kind, first, second) {
    switch (kind) {
      case guide:
        return depth(first);
      case rates:
        return cycles(first, second);
      case strip:
        return exceptions(first, second);
      case shifts:
        return variation(first);
      default:
        throw Error("Unknown demonstration");
    }
  }
  if (typeof module !== "undefined" && module.exports)
    module.exports = { view };
  if (typeof document === "undefined") return;
  for (const root of document.querySelectorAll("[data-experiment]")) {
    const controls = root.querySelector("form");
    const get = (name) => controls.elements.namedItem(name);
    const kind = root.dataset.experiment;
    function refresh() {
      const first = Number(get("first").value);
      if (kind === strip) {
        get("second").max = first;
        if (Number(get("second").value) > first) get("second").value = first;
      }
      const second = get("second");
      const state = view(kind, first, second ? Number(second.value) : 0);
      for (const target of root.querySelectorAll("[data-number]")) {
        target.textContent = get(target.dataset.number).value;
      }
      const svg = root.querySelector("svg");
      svg.innerHTML = state.svg;
      svg.setAttribute("aria-label", state.title);
      root.querySelector("[data-readout]").textContent = state.headline;
      root.querySelector("[data-note]").textContent = state.detail;
    }
    controls.addEventListener("input", refresh);
    controls.addEventListener("change", refresh);
    controls.addEventListener("submit", (e) => e.preventDefault());
    controls.hidden = false;
    refresh();
  }
})();
