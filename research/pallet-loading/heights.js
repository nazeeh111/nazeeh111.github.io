"use strict";

// Proposition 3.4 and Theorem 5.1 for 5 by 11 tiles.
// Each added strip increases the width by a full period.
function adjacentHeights(text) {
  const digits = text.trim();
  if (!/^[0-9]{1,160}$/.test(digits)) return null;
  const blocks = BigInt(digits);
  const width = 122n + 55n * blocks;
  if (width < 8250n) return null;
  const lowCap = (width*124n - 3n) / 55n;
  const low = 274n + 124n*blocks;
  const high = (width*125n - 15n) / 55n;
  return {width,lowCap,low,high};
}

if (typeof module === "object" && module.exports)
  module.exports = {adjacentHeights};

if (typeof document === "object") {
  const form = document.getElementById("height-check");
  const input = document.getElementById("cut-input");
  const title = document.getElementById("cut-total");
  const table = document.querySelector("#height-result table");
  const digits = n => n.toLocaleString("en-US");

  function update() {
    const data = adjacentHeights(input.value);
    table.hidden = !data;
    input.setAttribute("aria-invalid",String(!data));
    if (!data) {
      title.textContent = "Use a whole number of at least 148 with at most 160 digits.";
      input.focus();
      return;
    }
    title.textContent = "Width " + digits(data.width);
    for (const [id,value] of [["cut-cap",data.lowCap],["cut-lower",data.low],
                              ["cut-upper",data.high],["cut-opt",data.high]])
      document.getElementById(id).textContent = digits(value);
  }

  form.addEventListener("input",() => {
    input.removeAttribute("aria-invalid");
    title.textContent = "Compare heights to update both counts.";
    table.hidden = true;
  });
  form.addEventListener("submit",event => { event.preventDefault(); update(); });
  for (const [id,n] of [["cut-reset",898n],["cut-power",1n<<128n]]) {
    document.getElementById(id).addEventListener("click",() => {
      input.value = String(n);
      update();
    });
  }
  update();
  form.hidden = false;
}
