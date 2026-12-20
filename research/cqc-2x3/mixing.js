"use strict";

// The two blocks in Section 6. The phase has tangent of half-angle j/60.
(function () {
  const H = t => 1-((1+t)*Math.log2(1+t)+(1-t)*Math.log2(1-t))/2;

  // In the ordered plane, conjugate the second vector by a phase so
  // the off-diagonal Pauli matrix becomes real. The spectrum is unchanged.
  function planeInfo() {
    const r = [[.22,0,1/15,.02], [0,.38,.02,2/15],
               [1/15,.02,2/15-.02,0], [.02,2/15,0,4/15+.02]];
    const t = r.map((row,i) => row.map((x,j) => Number(i===j)-x));
    let b = r, nats = 0;
    // Sum tr[r (I-r)^n]/n. The least eigenvalue is greater than 1/20.
    for(let n=1; n<=700; n++) {
      b = b.map(row => row.map((_,j) => row.reduce((v,x,k) => v+x*t[k][j],0)));
      nats += b.reduce((v,row,i) => v+row[i],0)/n;
    }
    return H(Math.sqrt(.2))+H(1/3)-nats/Math.LN2;
  }
  const I0 = planeInfo();

  function mixingExample(i,j) {
    if(!Number.isInteger(i) || i<1 || i>99 || !Number.isInteger(j) || j<0 || j>30) {
      throw new RangeError("Use the integer steps of the two sliders.");
    }
    const p=i/100, q=1-p;
    const a=(3600-j*j)/(3600+j*j), b=120*j/(3600+j*j);
    // j/60 <= 1/2, so the zeroth Fourier ray minimizes the ratio.
    const n=3600+49*j*j, d=41*3600+9*j*j;
    const c=n/d, cost=Math.log1p(-q*(1-c))/Math.log(p);
    const test=BigInt(i*d+(100-i)*n)**100n >= BigInt(d)**100n * 100n**21n * BigInt(i)**79n;
    const chi=H(Math.hypot(.2+.2*p,.6-.4*p))-p*H(Math.sqrt(.2))-q*H(Math.sqrt(.4));
    const z=H(.6-.4*p)-p*H(.2)-q*H(.6);
    const x=H(.2+.2*p)-p*H(.4)-q*H(.2);
    const total=p*I0+chi, lower=chi-z-cost*x;
    let measured=H(.6-.4*p)+H(.2+.2*p);
    function outcome(x0, xf, r, s, signal) {
      const prob=p*r+q*s;
      measured-=prob*H((p*(r*x0+signal/25)+q*s*xf)/prob);
    }
    for(let k=0;k<3;k++) {
      outcome(.2,.6,[1/3,32/75,6/25][k],[0,9/25,16/25][k],[1,-.64,-.36][k]);
      const re=k===0?1:-.5, im=k===0?0:(k===1?1:-1)*Math.sqrt(3)/2;
      const s=(1-.96*(a*re+b*im))/3;
      const signal=2*(.8*im+.6*(-a*im-b*re))/3;
      outcome(.4,.2,5/9-2*s/3,s,signal);
    }
    return {test,c,cost,lower,total,measured,gap:total-measured};
  }

  if(typeof module === "object" && module.exports) module.exports={mixingExample};
  if(typeof document === "undefined") return;
  const el=id=>document.getElementById(id);
  const weight=el("mix-weight"), phase=el("mix-phase");
  function refresh() {
    const i=Number(weight.value), j=Number(phase.value);
    const ex=mixingExample(i,j);
    const parts=[i+"%",j+"/60"];
    el("mix-p").value=parts[0];
    el("mix-t").value=parts[1];
    weight.setAttribute("aria-valuetext",parts[0]);
    phase.setAttribute("aria-valuetext",parts[1]);
    for(const key of ["cost","lower","gap"]) {
      el("mix-"+key).textContent=ex[key].toFixed(9).replace("-","−");
    }
    el("mix-result").textContent=ex.test ?
      "The weight is at most 0.79. The test proves the inequality for all qubit states and correlations in these blocks with the same qutrit data." :
      ex.lower>=0 ?
      "The weight exceeds 0.79. The bound using these particular qubit states is positive." :
      "The lower bound is negative. The actual gap is positive, so this test is inconclusive.";
  }
  for (const input of [weight,phase]) input.addEventListener("input",refresh);
  for(const [name,p,j] of [["sample",40,20],["rare",40,0],["large",95,20]]) {
    el("mix-"+name).addEventListener("click",()=>{
      weight.value=String(p);
      phase.value=String(j);
      refresh();
      (name==="large"?weight:phase).focus();
    });
  }
  refresh();
  el("mix-reader").hidden=false;
})();
