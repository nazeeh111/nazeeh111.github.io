"use strict";
(function () {
  const by = id => document.getElementById(id);
  const rows = window.angleRows.rows;
  const range = by("item");
  const formatted = new Intl.NumberFormat("en-US");
  const point = i => 54 + i * (409/34);
  const height = value => 165 - 18 * (Math.log10(value) - 8);
  const places = v => {
    const x = BigInt(v) + 10000000000000n;
    return (x/10000000000000n).toString() + "." + (x%10000000000000n).toString().padStart(13,"0");
  };
  const rank = i => "Rank "+(i+1)+" of "+rows.length;
  const show = () => {
    const i = Number(range.value)-1, r=rows[i];
    const p = by("plot");
    const small = p.getBoundingClientRect().width < 425;
    const size = small ? 18 : 13;
    range.setAttribute("aria-valuetext",rank(i));
    by("rank").textContent=rank(i);
    by("row-a").textContent=Array.from(r.key).join(", ");
    by("row-b").textContent=Array.from("12345678").filter(c=>!r.key.includes(c)).join(", ");
    by("rise").textContent=formatted.format(r.rise);
    by("trials").textContent=formatted.format(BigInt(r.trials));
    by("norm").textContent=places(((BigInt(r.lo)+50n)/100n)*100n).slice(0,-2);
    by("lo").textContent=places(r.lo);
    by("hi").textContent=places(r.hi);
    by("interpret").textContent=i===1 ?
      "The smallest slope gives the second-lowest cost. It needs the same rounded number of trials as the optimum." :
      i===0 ? "This is the unique lowest cost up to swapping the two factors. Its slope is slightly larger." :
      "This choice adds "+formatted.format(BigInt(r.trials)-295133n)+" trials to the sufficient count for the cheapest split.";
    p.replaceChildren();
    const add=(name,attrs,value)=>{
      const el=document.createElementNS("http://www.w3.org/2000/svg",name);
      for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,String(v));
      if (value!==undefined) el.textContent=value;
      p.append(el);
    };
    const text={"font-size":size,fill:"var(--muted)"};
    const axis = ["10⁻⁵","10⁻³","10⁻¹","10¹","10³"];
    for (let j=0;j<axis.length;j++) {
      const y=165-36*j;
      add("line",{x1:50,x2:467,y1:y,y2:y,stroke:"var(--edge)","stroke-opacity":.48});
      add("text",{...text,x:43,y:y+5,"text-anchor":"end"},axis[j]);
    }
    for (const label of [1,5,10,15,20,25,30,35]) {
      add("text",{...text,x:point(label-1),y:195,"text-anchor":"middle"},label);
    }
    add("line",{x1:point(i),x2:point(i),y1:height(r.hi),y2:173,stroke:"var(--focus-point)","stroke-dasharray":"3 3"});
    rows.forEach((row,k)=>add("circle",{cx:point(k),cy:height(row.hi),r:k===i?6:3.35,
       fill:k===i?"var(--focus-point)":"var(--data)",stroke:"var(--paper)","stroke-width":1}));
    p.setAttribute("aria-label",rank(i)+". The two lowest costs are close. Rank 35 has the greatest excess, over 300.");
    for (const [name,num] of [["small",2],["best",1],["worst",35]]) by(name).setAttribute("aria-pressed",String(i+1===num));
  };
  for (const [name,num] of [["small",2],["best",1],["worst",35]]) {
    by(name).addEventListener("click",()=>{range.value=String(num); show();});
  }
  for (const id of ["selection","actions","chart"]) by(id).hidden=false;
  range.addEventListener("input",show);
  window.addEventListener("resize",show);
  show();
}());
