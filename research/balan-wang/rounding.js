// Direct integer reconstruction from pairs/witness/mod-24-1-omega.json.
// Each reading is represented by its squared numerator and denominator.
(() => {
  "use strict";
  if (typeof BigInt !== "function") return;
  const x0 = [150744647883495295398796392088863292n,-22039543252615935611264864120104720n,24130662900788354470550041332675732n,-54661451478904979138628487695585536n,-160704998270652802589614844421499554n,16887599561118313217439209687643024n,159179883740309690462583635218722142n,-50994229813717103848075342634024n,18534959776318670741375326782224552n,-51207657911262717069932983180923696n,9742651808288502778086141416772494n,-12563025297462809798852829713093460n,-2815311218740080773039963272721756n,-81592722941716611039210361432438272n,82436370361874299649049701008101450n,-127984285787181129657590667399023816n,192552715744900332252732784895178214n,-109922062455347227070214916671388800n,217259172371753919009540448407389254n,38331278869225011269411759465771000n,-17679635825285576793087140987887472n,-66619402190449636552940787457789928n,-19778811396464306974659069499714084n,-144850237831656841529330462487245164n];
  const y0 = [150744647883495295398796392088863292n,-21884617162611694344236172354110216n,24003589154668131405884210887641224n,-54523770938908991777308628772397984n,-160555282445986875884397966951592816n,16622407543809319823172711819500240n,159217658361338027646245746045010676n,-68766819479010044496321917884088n,18557817442964173587971022694999334n,-51295762812223892091275042088082984n,9983853023671946104986173362508190n,-12676385980960660674716746023889380n,-2531571339969578834893762006672518n,-81642643528141551592004244338090032n,82526643000447330889565319016846600n,-128227544005130302179934462809465504n,192518471940976726279688624895194030n,-109802872948339737863076118181961712n,217315855522997192699463746775272948n,38200204144314851694777112050826240n,-17816275925705613976087519541599830n,-66827925846835600896336206736410832n,-19683102514323494327491784834686130n,-144824822819547973496946096458527876n];
  const plus = x0.map((u,i) => u+y0[i]);
  const minus = x0.map((u,i) => u-y0[i]);
  const abs = a => a<0n ? -a : a;
  const dot = (u,v) => u.reduce((s,x,i) => s+x*v[i],0n);
  const square = x => x*x;
  function root(n) {
    if (n < 2n) return n;
    let r = 1n << BigInt(Math.ceil(n.toString(2).length/2));
    for (;;) {
      const q = (r+n/r)/2n;
      if (q>=r) return r;
      r = q;
    }
  }
  function row(i) {
    const r = [];
    for (let k=0,t=1n;k<24;k++,t=t*BigInt(i)%53n) r.push(t>26n ? t-53n : t);
    return r;
  }
  const sensor = row(16);
  const a = abs(dot(sensor,plus)), b = abs(dot(sensor,minus));
  const center = 1826000n, L = 4194303n;
  const num = dot(sensor,sensor), den = square(2048n*L*a*b);
  const [x,y] = [1n,-1n].map(sign => plus.map((t,i) => 2048n*center*b*t+sign*1023n*a*minus[i]));
  const dist = [1n,-1n].map(sign => x.reduce((s,t,i) => s+square(t+sign*y[i]),0n));
  if (den===0n || [x,y].some(t=>num*dot(t,t)>=den) ||
      dist.some(t=>num*t*100000000n<=den*13617n**2n)) return;
  const rows = Array.from({length:47},(_,i) => {
    const u = row(i);
    return [x,y].map(t => [num*square(dot(t,u)),den*dot(u,u)]);
  });
  const digits = ([p,q]) => {
    const s = root(p*10n**24n/q).toString().padStart(13,"0");
    return s.slice(0,-12)+"."+s.slice(-12);
  };
  const amplitudes = rows.map(r=>r.map(digits));
  function codes(bits) {
    if (!Number.isInteger(bits) || bits<1 || bits>30) throw new RangeError("Invalid bit depth");
    const levels = (1n<<BigInt(bits))-1n;
    return rows.map(r=>r.map(([p,q]) => Number((root(4n*levels*levels*p/q)+1n)/2n)));
  }
  for (let n=1;n<=30;n++) {
    if (codes(n).some(([s,t],i) => (s!==t)!==(n>22 && i===16))) return;
  }
  if (typeof module!=="undefined" && module.exports) {
    module.exports = {amplitudes,codes};
    return;
  }
  const el = id => document.getElementById("quant-"+id);
  const bits = el("bits"), label = el("sensor");
  const marks = rows.map((r,i) => {
    const cell = document.createElement("span");
    cell.title = "Sensor "+(i+1);
    el("marks").append(cell);
    return cell;
  });
  function draw() {
    const n = Number(bits.value), i = Number(label.value)-1;
    const valid = Number.isInteger(n) && n>=1 && n<=30 && Number.isInteger(i) && i>=0 && i<47;
    el("fallback").hidden = valid;
    el("panel").hidden = !valid;
    if (!valid) return;
    const values = codes(n);
    const count = values.filter(([s,t])=>s===t).length;
    el("match").textContent = count+" of 47 codes match";
    el("levels").textContent = (2**n).toLocaleString("en-US")+" levels per sensor";
    el("label").textContent = "Sensor "+(i+1);
    el("depth").textContent = n+(n===1?" bit":" bits");
    label.setAttribute("aria-valuetext",el("label").textContent);
    bits.setAttribute("aria-valuetext",el("depth").textContent);
    for (let k=0;k<2;k++) {
      el("raw-"+k).textContent = amplitudes[i][k];
      el("code-"+k).textContent = values[i][k].toLocaleString("en-US");
    }
    el("detail").textContent = values[i][0]!==values[i][1] ? "Different codes" :
        (i===16?"Different readings, same code":"Equal before rounding");
    marks.forEach((cell,k) => {
      cell.dataset.selected = k===i?"yes":"no";
      cell.dataset.match = values[k][0]===values[k][1]?"yes":"no";
    });
  }
  bits.addEventListener("input",draw);
  label.addEventListener("input",draw);
  for (const n of [22,23]) el("show-"+n).addEventListener("click",() => {
    bits.value = String(n);
    label.value = "17";
    draw();
  });
  bits.value = "22";
  label.value = "17";
  draw();
})();
