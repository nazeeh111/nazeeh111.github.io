"use strict";

// Each grid in these examples consists of just one tile. Use exact integer
// arithmetic through the final conversion to coordinates inside the SVG.
function boardFor(choice) {
  let a, b, R, T;
  if (choice === "figure") {
    a = 8n; b = 7n; R = 2n; T = 3n;
  } else {
    if (!["3", "16", "64", "256"].includes(choice)) throw new RangeError("Unknown example");
    b = 1n << BigInt(choice);
    a = b + 1n; R = b - 2n; T = 1n;
  }
  const side = R + T;
  const width = T*a + R*b;
  const height = R*a + T*b;
  const n = side * side;
  const waste = width * height - n*a*b;
  if (waste !== R*T || waste >= b || width >= a*b || height >= a*b)
    throw new Error("Invalid cyclic example");
  return { a, b, R, T, side, width, height, n, waste };
}

function position(board, i, j) {
  const {a, b, T, side} = board;
  if (typeof i !== "bigint" || typeof j !== "bigint" ||
      i < 0n || j < 0n || i >= side || j >= side)
    throw new RangeError("Outside the array");
  const ones = z => T*(z/side) + (z%side < T ? z%side : T);
  const x = i*b + ones(i+j) - ones(j);
  const y = j*a - ones(i+j) + ones(i);
  const wide = (i+j)%side < T;
  return {i, j, x, y, w: wide ? a : b, h: wide ? b : a, wide};
}

function neighbourhood(board, i, j) {
  const length = board.side;
  const start = z => z < 2n ? 0n : z+3n > length ? length-5n : z-2n;
  const col = start(i), row = start(j);
  const tiles = [];
  for (let x=0n; x<5n; x++) {
    for (let y=0n; y<5n; y++) tiles.push(position(board,col+x,row+y));
  }
  return tiles;
}

function parseIndex(value, side) {
  if (!/^[0-9]{1,80}$/.test(value.trim())) return null;
  const i = BigInt(value.trim());
  return i < side ? i : null;
}

if (typeof module === "object" && module.exports)
  module.exports = {boardFor, position, neighbourhood, parseIndex};

if (typeof document === "object") {
  const byId = id => document.getElementById(id);
  const set = (id, text) => { byId(id).textContent = text; };
  const column = byId("column"), row = byId("row"), sample = byId("example");
  const svg = byId("tiles");
  let board, i, j;

  function draw() {
    const part = neighbourhood(board, i, j);
    const left = part.reduce((x,r) => r.x<x ? r.x : x,board.width);
    const bottom = part.reduce((y,r) => r.y<y ? r.y : y,board.height);
    const top = part.reduce((y,r) => r.y+r.h>y ? r.y+r.h : y,0n);
    const right = part.reduce((x,r) => r.x+r.w>x ? r.x+r.w : x,0n);
    const scale = right-left > top-bottom ? right-left : top-bottom;
    const screen = x => Number(x*1000000n/scale)/1000;
    const width = screen(right-left), height = screen(top-bottom);
    svg.setAttribute("viewBox", "-5 -5 " + (width+10) + " " + (height+10));
    svg.replaceChildren();
    // Draw the active outline last so all four edges remain visible.
    const selected = r => r.i===i && r.j===j;
    for (const r of [...part.filter(r=>!selected(r)), part.find(selected)]) {
      const tile = document.createElementNS("http://www.w3.org/2000/svg","rect");
      tile.setAttribute("x",screen(r.x-left));
      tile.setAttribute("y",screen(top-r.y-r.h));
      tile.setAttribute("width",screen(r.w));
      tile.setAttribute("height",screen(r.h));
      tile.setAttribute("class",(r.wide ? "wide" : "tall")+(selected(r) ? " active" : ""));
      const title = document.createElementNS(tile.namespaceURI,"title");
      title.textContent = "Column "+r.i+", row "+r.j;
      tile.appendChild(title);
      tile.addEventListener("click", () => select(r.i,r.j));
      svg.appendChild(tile);
    }
    set("caption", board.side===5n
      ? "Full board. Six unit squares remain empty."
      : "Five columns by five rows around the selection. Unit gaps may be too small to see.");
  }

  function select(col, line) {
    const r = position(board, col, line);
    i = col; j = line;
    column.value = String(i);
    row.value = String(j);
    column.removeAttribute("aria-invalid");
    row.removeAttribute("aria-invalid");
    set("error","");
    set("orientation", r.wide ? "Long side horizontal" : "Long side vertical");
    set("point", "("+r.x+", "+r.y+")");
    set("dimensions", r.w+" × "+r.h);
    set("announcement", "Selected column "+i+", row "+j+". Lower left ("+r.x+", "+r.y+").");
    draw();
  }

  function example() {
    board = boardFor(sample.value);
    const {side,n,width,height,waste,T,R,a,b} = board;
    const label = sample.value === "figure" ? "Five tiles per row"
      : "2^"+sample.value+" − 1 tiles per row";
    set("range",label+". Count from zero at the lower left.");
    set("entry-range", "Largest index is "+(side-1n)+".");
    set("size",width+" × "+height);
    set("count",n.toString());
    set("waste",waste.toString());
    set("parameters","("+[R,T,a,b,a,b].join(", ")+")");
    select(side/2n,side/2n);
  }

  byId("lookup").addEventListener("submit", event => {
    event.preventDefault();
    const col = parseIndex(column.value,board.side), line = parseIndex(row.value,board.side);
    if (col === null || line === null) {
      column.setAttribute("aria-invalid",String(col===null));
      row.setAttribute("aria-invalid",String(line===null));
      set("error","Use whole numbers from 0 through "+(board.side-1n)+".");
      (col===null ? column : row).focus();
      return;
    }
    select(col,line);
  });
  byId("first").addEventListener("click",() => select(0n,0n));
  byId("middle").addEventListener("click",() => select(board.side/2n, board.side/2n));
  byId("last").addEventListener("click",() => select(board.side-1n, board.side-1n));
  sample.addEventListener("change",example);
  example();
  byId("reader").hidden = false;
}
