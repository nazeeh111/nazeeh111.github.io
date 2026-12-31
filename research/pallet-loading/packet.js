// Example 5.3 of Forced crossings. Only this one-parameter family is decoded here.
// The general header and sparse arithmetic readers are in the mathematics project.
"use strict";
(() => {
  const family = {small:2n, medium:125n, large:(1n<<4096n)+1n};
  function input(k) {
    const a = 4n*k+1n, b = 3n*k+1n, j = 2n*k+1n;
    return [3n*a*j+1n,4n*b*j-1n,a,b,12n*j*j];
  }
  function check(ok) {
    if (!ok) throw new RangeError("Invalid one-packet example");
  }
  function decode(values, bits) {
    check(values.length===5 && values.every(x=>typeof x==="bigint" && x>0n));
    const [W,H,a,b,n] = values;
    const k = (a-1n)/4n;
    check(k>=2n && 4n*k+1n===a && 3n*k+1n===b);
    check(typeof bits==="string" && /^[01]{61}$/.test(bits) && bits.length===61);
    check(bits.slice(0,6)==="001000" && bits.slice(50)==="1".repeat(11));
    // Lower wall, upper wall, near end and far end have zero residues.
    // The first and third quotients agree, as do the second and fourth.
    function recover(start, length, step) {
      const data = [];
      for (let i=0;i<11;i++)
        data.push(parseInt(bits.slice(start+2*i,start+2*i+2),2));
      check(data.slice(0,4).every(q=>q===0));
      check(data.slice(4,8).join()==="0,2,1,3" && data.slice(8).join()==="0,2,0");
      check(length%step===0n && length/step>=2n);
      return length/step;
    }
    const C=3n*a, D=4n*b, j=recover(6,W-1n,C);
    check(recover(28,H+1n,D)===j && j===2n*k+1n && D===C+1n);
    check(n===12n*j*j && W*H-n*a*b===j-1n && W*H<(n+1n)*a*b);
    return {W,H,a,b,n,C,D,j};
  }

  // Rank starts at zero. Rows of groups start at the bottom.
  function locate(board,rank) {
    const {n,a,b,C,D,j}=board;
    check(typeof rank==="bigint" && rank>=0n && rank<n);
    const slot=rank/12n, row=slot/j, col=slot%j, local=rank%12n;
    const [w,h,cols]=row===col ? [b,a,4n] : [a,b,3n];
    const x=col*C+BigInt(col>row)+(local%cols)*w;
    const y=row*D-BigInt(row>col)+(local/cols)*h;
    return {x,y,w,h,row,col};
  }
  const clamp = (x,bound) => x<0n ? 0n : x>bound ? bound : x;
  function windowOf(board,rank) {
    const tile=locate(board,rank);
    const {j,C,D}=board;
    const left=clamp(tile.col-2n,j-5n), bottom=clamp(tile.row-2n,j-5n);
    const boxes=[], gaps=[];
    for (let row=bottom;row<bottom+5n;row++) {
      for (let col=left;col<left+5n;col++) {
        const first = (row*j+col)*12n;
        for (let i=0n;i<12n;i++) boxes.push([first+i,locate(board,first+i)]);
        if (row===col && row>bottom && col>left) gaps.push([col*C,row*D-1n]);
      }
    }
    return {tile,boxes,gaps,left,bottom};
  }

  // All geometry is integral up to the final conversion to display units.
  function drawing(board,rank) {
    const {tile,boxes,gaps}=windowOf(board,rank);
    let lo=board.W, hi=0n, low=board.H, high=0n;
    for (const [,{x,y,w,h}] of boxes) {
      if (x<lo) lo=x;
      if (x+w>hi) hi=x+w;
      if (y<low) low=y;
      if (y+h>high) high=y+h;
    }
    const width=hi-lo, height=high-low;
    const size=width>height?width:height;
    const pixel = v => Number(5000000n*v/size)/10000;
    const X = x => pixel(x-lo);
    const Y = y => pixel(high-y);
    function path(x,y,w,h) {
      const a=X(x),b=X(x+w),c=Y(y),d=Y(y+h);
      return "M"+a+" "+c+"H"+b+"V"+d+"H"+a+"Z";
    }
    const paths={wide:"",tall:"",selected:""};
    for (const [i,{x,y,w,h}] of boxes) {
      const key = i===rank ? "selected" : w>h ? "wide" : "tall";
      paths[key]+=path(x,y,w,h);
    }
    return {tile,paths,w:pixel(width),h:pixel(height),
      dots:gaps.map(([x,y])=>[(X(x)+X(x+1n))/2,(Y(y)+Y(y+1n))/2])};
  }

  function display(doc) {
    const el = key => doc.getElementById("packet-"+key);
    const fields = doc.querySelectorAll("#packet-reader .packet-word code");
    const bits=Array.from(fields,c=>c.textContent).join("");
    const size=el("board"), address=el("index");
    const dec = x => x.toLocaleString("en-US");
    const brief = x => x<1000000000000n ? dec(x) :
      x.toString().slice(0,5)+"…"+x.toString().slice(-5);
    let board;
    function show(index) {
      const {n,W,H,a,b,j}=board;
      const {paths,w,h,dots,tile}=drawing(board,index);
      address.value=String(index+1n);
      el("error").textContent="";
      el("map").setAttribute("viewBox","0 0 "+w+" "+h);
      for (const name of ["wide","tall","selected"]) el(name).setAttribute("d",paths[name]);
      el("border").setAttribute("d","M0 0H"+w+"V"+h+"H0Z");
      el("gaps").replaceChildren(...dots.map(([x,y])=>{
        const pin=doc.createElementNS("http://www.w3.org/2000/svg","circle");
        pin.setAttribute("cx",x);pin.setAttribute("cy",y);pin.setAttribute("r",4.5);
        return pin;
      }));
      el("count").textContent=n<1000000000000n ? dec(n)+" tiles" :
        dec(n.toString(2).length)+" bits in the tile count";
      el("vacancies").textContent=n<1000000000000n ? dec(j-1n)+" empty unit squares" :
        dec(n.toString().length)+" decimal digits in the count";
      el("place").textContent="Tile "+brief(index+1n)+" starts at ("+brief(tile.x)+", "+
        brief(tile.y)+"). It measures "+brief(tile.w)+" × "+brief(tile.h)+".";
      el("caption").textContent=(j===5n ? "Full pallet" : "25 nearby groups")+
        " · Selected tile in navy";
      const data=[["Pallet width",W],["Pallet height",H],["Long tile side",a],
        ["Short tile side",b],["Tile count",n],["Vacant unit squares",j-1n],
        ["Tile number",index+1n],["Left edge",tile.x],["Bottom edge",tile.y],
        ["Tile width",tile.w],["Tile height",tile.h]];
      el("exact").replaceChildren(...data.flatMap(([name,v])=>{
        const dt=doc.createElement("dt"),dd=doc.createElement("dd");
        dt.textContent=name;dd.textContent=String(v);
        if (dd.textContent.length>100) dd.tabIndex=0;
        return [dt,dd];
      }));
    }
    function reset() {
      board=decode(input(family[size.value]),bits);
      show(board.n/2n);
    }
    size.addEventListener("change",reset);
    el("first").addEventListener("click",()=>show(0n));
    el("middle").addEventListener("click",()=>show(board.n/2n));
    el("last").addEventListener("click",()=>show(board.n-1n));
    el("form").addEventListener("submit",event=>{
      event.preventDefault();
      const s=address.value.trim();
      if (!/^\d{1,2500}$/.test(s) || BigInt(s)<1n || BigInt(s)>board.n) {
        el("error").textContent="Enter a whole number from 1 to the tile count.";
        return;
      }
      show(BigInt(s)-1n);
    });
    reset();
    el("reader").hidden=false;
  }
  if (typeof module==="object" && module.exports) module.exports={family,input,decode,locate,windowOf,drawing,display};
  if (typeof document!=="undefined" && document.getElementById("packet-reader")) display(document);
})();
