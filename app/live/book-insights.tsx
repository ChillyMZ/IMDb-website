'use client';
// Chapter insights for a book: where readers drop off, best and weakest chapters, the strongest stretch,
// and how the opening and ending compare. Built from the public chapter averages and vote counts,
// so authors can read their own book's feedback here.
type Total={chapter:number;average:number;count:number};
const fmt=(n:number)=>n.toFixed(1);

export function insights(totals:Total[],chapters:number){
 const by=new Map(totals.map(t=>[t.chapter,t])),votes=totals.reduce((a,t)=>a+t.count,0);
 const rated=totals.filter(t=>t.count>0).sort((a,b)=>a.chapter-b.chapter);
 if(votes<10||rated.length<3)return null;
 const solid=rated.filter(t=>t.count>=2).length>=3?rated.filter(t=>t.count>=2):rated;
 const best=[...solid].sort((a,b)=>b.average-a.average||b.count-a.count)[0],worst=[...solid].sort((a,b)=>a.average-b.average||b.count-a.count)[0];
 let stretch:{from:number;avg:number}|null=null;
 for(let n=1;n+2<=chapters;n++){const w=[n,n+1,n+2].map(c=>by.get(c));if(w.some(x=>!x))continue;const avg=w.reduce((a,x)=>a+x!.average,0)/3;if(!stretch||avg>stretch.avg)stretch={from:n,avg}}
 const avgOf=(list:Total[])=>list.length?list.reduce((a,t)=>a+t.average,0)/list.length:null;
 const cut=Math.max(1,Math.round(chapters*0.2)),overall=avgOf(rated)!;
 const opening=avgOf(rated.filter(t=>t.chapter<=cut)),ending=avgOf(rated.filter(t=>t.chapter>chapters-cut));
 // Drop-off: readers who rated each chapter (one vote per reader per chapter).
 const reach=Array.from({length:chapters},(_,i)=>by.get(i+1)?.count||0);
 let drop:{at:number;from:number;to:number}|null=null;
 for(let n=1;n<chapters;n++){const a=reach[n-1],b=reach[n];if(a>=3&&a-b>=2&&(!drop||a-b>drop.from-drop.to))drop={at:n,from:a,to:b}}
 const lastRead=reach.reduce((m,c,i)=>c>0?i+1:m,0);
 return {votes,overall,best,worst,stretch,opening,ending,cut,reach,drop,lastRead,start:reach[0]};
}

export default function BookInsights({totals,chapters,pos}:{totals:Total[];chapters:number;pos:number|null}){
 if(pos!==null&&pos!==Infinity)return <details className="book-statistics book-insights"><summary>Chapter insights</summary><p className="p-muted">Hidden while spoiler-safe mode is on, because it covers the whole book. Choose “I've finished it” above to see it.</p></details>;
 const s=insights(totals,chapters);
 const max=Math.max(1,...(s?.reach||[1]));
 return <details className="book-statistics book-insights"><summary>Chapter insights <small>for readers and authors</small></summary>
  {!s?<p className="p-muted">Not enough ratings yet. Insights appear once readers have rated at least 3 chapters (10 votes).</p>:<>
  <ul className="bi-facts">
   <li><b>Best chapter</b><span>Chapter {s.best.chapter} · {fmt(s.best.average)} <small>({s.best.count} vote{s.best.count===1?'':'s'})</small></span></li>
   <li><b>Weakest chapter</b><span>Chapter {s.worst.chapter} · {fmt(s.worst.average)} <small>({s.worst.count} vote{s.worst.count===1?'':'s'})</small></span></li>
   {s.stretch&&<li><b>Strongest stretch</b><span>Chapters {s.stretch.from}–{s.stretch.from+2} · {fmt(s.stretch.avg)} average</span></li>}
   {s.opening!==null&&<li><b>Opening</b><span>First {s.cut} chapters · {fmt(s.opening)} <small>({s.opening>=s.overall?'above':'below'} the book's {fmt(s.overall)})</small></span></li>}
   {s.ending!==null&&<li><b>Ending</b><span>Last {s.cut} chapters · {fmt(s.ending)} <small>({s.ending>=s.overall?'above':'below'} the book's {fmt(s.overall)})</small></span></li>}
   <li><b>Where readers stop</b><span>{s.drop?<>Biggest drop after chapter {s.drop.at}: {s.drop.from} readers → {s.drop.to}</>:<>No sharp drop yet</>}. Furthest rated: chapter {s.lastRead} of {chapters}.</span></li>
  </ul>
  <h3 className="bi-h">Readers per chapter</h3>
  <div className="bi-reach" role="img" aria-label={`Readers who rated each chapter, from ${s.start} on chapter 1 to ${s.reach[chapters-1]} on chapter ${chapters}`}>{s.reach.map((c,i)=><i key={i} title={`Chapter ${i+1}: ${c} reader${c===1?'':'s'}`} style={{height:Math.max(c?6:2,c/max*100)+'%'}} className={c?'':'none'}/>)}</div>
  <div className="bi-axis"><span>Ch 1</span><span>Ch {chapters}</span></div>
  <p className="p-muted bi-note">Each reader rates a chapter once, so this shows how far readers get. Small numbers are early signals, not verdicts.</p></>}
 </details>;
}
