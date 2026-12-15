"use strict";

// Proposition 12.1. The arguments are the original, unscaled integers.
// A larger number of anchors is impossible even with real coordinates.
function positiveLength(text) {
  const digits = text.trim();
  if (!/^[0-9]{1,160}$/.test(digits)) return null;
  const n = BigInt(digits);
  return n > 0n ? n : null;
}

function gridBound(W,H,a,b) {
  if (![W,H,a,b].every(n => typeof n === "bigint" && n > 0n))
    throw new RangeError("Use four positive lengths");
  if (a > b) [a,b] = [b,a];
  const w = W/a, h = H/a, cap = w*h;
  if (!cap || a === b) return {w,h,cap,attained:true};
  const x = W%a/(b-a), y = H%a/(b-a);
  const allowance = x*h+y*w;
  return {w,h,x,y,cap,allowance,attained:allowance>=cap};
}

if (typeof module === "object" && module.exports)
  module.exports = {positiveLength,gridBound};

if (typeof document === "object") {
  const form = document.getElementById("grid-test");
  const fields = ["pallet-w","pallet-h","side-a","side-b"].map(id => document.getElementById(id));
  const result = document.getElementById("grid-result");
  const math = document.getElementById("grid-math");

  function check() {
    const lengths = fields.map(field => positiveLength(field.value));
    fields.forEach((field,i) => field.setAttribute("aria-invalid",String(lengths[i]===null)));
    const bad = lengths.indexOf(null);
    if (bad >= 0) {
      result.textContent = "Use positive whole numbers of up to 160 digits.";
      math.textContent = "";
      fields[bad].focus();
      return;
    }
    const {w,h,x,y,cap,allowance,attained} = gridBound(...lengths);
    const count = cap === 1n ? "1 tile" : cap+" tiles";
    if (cap === 0n) {
      result.textContent = "No tile fits.";
      math.textContent = "One pallet dimension is smaller than the shorter tile side.";
      return;
    }
    result.textContent = attained ? "Exact maximum of "+count+"." :
      "Fewer than "+count+" fit.";
    const plain = "The short side gives "+w+" × "+h+" = "+cap+" positions.";
    math.textContent = x === undefined ? plain+" A square fills each position." :
      plain+" The orientation test gives "+x+" × "+h+" + "+y+" × "+w+
      " = "+allowance+(attained ? " ≥ " : " < ")+cap+"."+
      (attained ? "" : " This test leaves the best smaller count open.");
  }
  form.addEventListener("submit",event => { event.preventDefault(); check(); });
  form.addEventListener("input",() => {
    result.textContent = "Check the new dimensions to see the result.";
    math.textContent = "";
  });
  check();
  form.hidden = false;
}
