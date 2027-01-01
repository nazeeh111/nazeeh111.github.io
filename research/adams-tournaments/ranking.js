"use strict";
// The source encodes counts as decimal strings. All comparisons, including
// ties and the percentages displayed below, use integer arithmetic.
const tournamentRanking = (() => {
  const published = typeof module !== "undefined" ? require("./records.js") : tournamentRecords;
  const sum = a => a.reduce((x,y)=>x+y,0n);
  const unpack = s => s.split(" ").map(BigInt);
  const comma = n => n.toLocaleString("en-US");
  const sign = x => x < 0n ? "down" : x > 0n ? "up" : "same";
  const label = g => g.x+" → "+g.y;
  const sets = {};
  function openCase(key) {
    if (!sets[key]) {
      const raw = published[key];
      const profiles = raw.profiles.map(([b,c])=>({lost:unpack(b),made:unpack(c)}));
      const games = raw.games.map(([x,y,k],id)=>({x,y,id,k,...profiles[k]}));
      sets[key] = {key, n:raw.rows.length, before:unpack(raw.base), games, profiles};
    }
    return sets[key];
  }
  function range(group, mode, stop) {
    const low=mode==="through" ? 3 : stop, high=mode==="from" ? group.n : stop;
    const count = v => sum(v.slice(low-3,high-2));
    const base=count(group.before);
    const values=group.profiles.map(item=>{
      const lost=count(item.lost), made=count(item.made), delta=made-lost;
      return {lost,made,delta,after:base+delta};
    });
    const scores=group.games.map(game=>values[game.k]);
    let most=0, best=0, better=0;
    for(let i=0;i<scores.length;i++) {
      if(scores[i].lost>scores[most].lost) most=i;
      if(scores[i].delta<scores[best].delta) best=i;
      if(scores[i].delta<0n)better++;
    }
    const span=low===high ? "Length "+low : "Lengths "+low+"–"+high;
    return {low,high,span,base,scores,most,best,better};
  }
  function pct(diff, base) {
    if (!diff || !base) return "";
    const abs=diff<0n?-diff:diff;
    const units=(abs*100000n+base/2n)/base;
    return (units===0n ? "under 0.001" :
      comma(units/1000n)+"."+(units%1000n).toString().padStart(3,"0"))+
      "% "+(diff<0n?"fewer":"more");
  }
  function review(group, row, id) {
    const game=group.games[id], s=row.scores[id];
    const rank=1+row.scores.filter(a=>a.lost>s.lost).length;
    const ties=row.scores.filter(a=>a.lost===s.lost).length;
    const winner=label(game);
    const effect=s.delta===0n?"No change":pct(s.delta,row.base) ||
      (s.delta>0n?"More cycles":"Fewer cycles");
    const abs=s.delta<0n?-s.delta:s.delta;
    const rankText=(ties>1?"Tied for rank ":"Rank ")+rank+" of "+group.games.length+" by cycles destroyed";
    const verdict=row.span+" · "+winner+" · "+effect;
    const caption=rankText+". "+row.better+" of the "+group.games.length+
      " reversals decrease the count in this range.";
    const split=x=>comma(x).replaceAll(",",",<wbr>");
    const number=(tag,x)=>'<div><dt>'+tag+'</dt><dd>'+split(x)+'</dd></div>';
    const change=split(abs)+(s.delta===0n?" net change":s.delta<0n?" fewer":" more");
    const markup='<p class="rank-scope">'+row.span+' · Reverse '+winner+'</p>'+
      '<p class="rank-effect '+sign(s.delta)+'">'+effect+'</p>'+
      '<p class="rank-meaning">'+caption+'</p>'+
      '<dl class="rank-ledger">'+number("Destroyed",s.lost)+number("Created",s.made)+
      number("Before",row.base)+number("After",s.after)+'</dl>'+
      '<p class="rank-difference">Difference <b class="'+sign(s.delta)+'">'+change+'</b></p>';
    return {markup,spoken:verdict+". "+caption,rank,ties};
  }
  function attach(){
    const el=id=>document.getElementById(id);
    if (!el("rank-controls"))return;
    const pick=el("rank-event"), arc=el("rank-arc"), mode=el("rank-mode"), limit=el("rank-stop");
    const presets=el("rank-actions").querySelectorAll("button");
    let group, active;
    function render() {
      const id=Number(arc.value);
      const view=review(group,active,id), s=active.scores[id];
      el("rank-result").innerHTML=view.markup;
      el("rank-live").textContent=view.spoken;
      el("rank-mark").textContent=limit.value;
      limit.setAttribute("aria-valuetext",active.span);
      presets[0].setAttribute("aria-pressed",s.lost===active.scores[active.most].lost);
      presets[1].setAttribute("aria-pressed",s.delta===active.scores[active.best].delta);
    }
    function chooseRange(){
      active=range(group,mode.value,Number(limit.value));
      render();
    }
    function chooseCase(){
      group=openCase(pick.value);
      arc.replaceChildren(...group.games.map(g=>new Option(label(g),String(g.id))));
      mode.value="through";
      limit.max=String(group.n);
      limit.value=String(group.n);
      active=range(group,mode.value,group.n);
      arc.value=String(active.most);
      el("rank-try").hidden=!pick.value.startsWith("P43");
      render();
    }
    pick.addEventListener("change",chooseCase);
    arc.addEventListener("change",render);
    mode.addEventListener("change",chooseRange);
    limit.addEventListener("input",chooseRange);
    for(const btn of presets)btn.addEventListener("click",()=>{
      arc.value=String(active[btn.value]);render();
    });
    for(const btn of el("rank-try").querySelectorAll("button"))btn.addEventListener("click",()=>{
      arc.value="0";mode.value="through";limit.value=btn.value;chooseRange();
    });
    pick.value="P43+";
    chooseCase();
    el("rank-controls").hidden=false;
    const example=el("rank-group");
    if (example) {
      example.hidden=false;
      example.addEventListener("click",()=>{
        pick.value="R16";
        chooseCase();
        arc.value=String(group.games.find(g=>g.x===8 && g.y===9).id);
        render();
        arc.focus({preventScroll:true});
      });
    }
  }
  return {openCase,range,review,pct,attach};
})();
if (typeof module!=="undefined") module.exports=tournamentRanking;
if (typeof document!=="undefined") tournamentRanking.attach();
