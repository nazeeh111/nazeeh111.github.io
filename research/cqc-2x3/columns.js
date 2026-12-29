"use strict";

// Lemma 3 with scores -1/2 and 1/2. Use integer hundredths so that
// the equality case is exact even where the diamond meets a circle.
function columnChoice(step) {
  if (!Number.isInteger(step) || step < -100 || step > 100) {
    throw new RangeError("The third score must be an integer number of hundredths between −100 and 100.");
  }
  const left = Math.abs(step + 50);
  const right = Math.abs(step - 50);
  const chooseLeft = left >= right;
  const fixed = chooseLeft ? 122 : 302;
  const point = 212 + 180 * step / 100;
  const number = n => (n / 100).toFixed(2).replace("-", "−");
  const summary = "The distances to the third score are " + number(left) +
    " from the left and " + number(right) + " from the right.";
  const message = (step === 0 ? "Either column works. " :
    chooseLeft ? "Start with the left column. " : "Start with the right column. ") + summary;
  return {
    fixed, point, left, right, distance: number(Math.max(left, right)),
    value: number(step), message,
    description: "The third score is " + number(step) + ". The left score is " +
      number(left) + " away and the right score is " + number(right) + " away."
  };
}

if (typeof module !== "undefined") module.exports = { columnChoice };
if (typeof document !== "undefined") {
  const el = id => document.getElementById("column-" + id);
  const slider = el("score");
  function draw() {
    const { fixed, point, distance, value, message, description } = columnChoice(Number(slider.value));
    el("value").textContent = value;
    slider.setAttribute("aria-valuetext", value);
    el("chosen").setAttribute("cx", fixed);
    el("bracket").setAttribute("d", "M" + fixed + " 47V35H" + point + "V47");
    el("distance").setAttribute("x", (fixed + point) / 2);
    el("distance").textContent = distance;
    el("marker").setAttribute("transform", "translate(" + point + " 0)");
    el("result").textContent = message;
    el("desc").textContent = description;
  }
  slider.addEventListener("input", draw);
  for (const button of el("presets").querySelectorAll("button")) {
    button.addEventListener("click", () => {
      slider.value = button.dataset.step;
      draw();
      slider.focus({ preventScroll: true });
    });
  }
  draw();
  el("controls").hidden = false;
}
