"use client";
import {finishedBooks,type Finished} from './reading-goal';

type Rating={book:string;chapter:number;score:number;date:string};
type Book={id:string;title:string;author:string;chapter_count:number};

const MONTH=new Intl.DateTimeFormat(undefined,{month:'short'});
const DAY=new Intl.DateTimeFormat(undefined,{weekday:'long'});

// Deeper Diary numbers: books, averages, authors, months and habits.
export default function ReadingStats({mine,books,finished}:{mine:Rating[];books:Book[];finished:Finished[]}){
 if(mine.length<3)return null;
 const byBook=new Map<string,Rating[]>();for(const r of mine){const a=byBook.get(r.book)||[];a.push(r);byBook.set(r.book,a)}
 const meta=new Map(books.map(b=>[b.id,b]));
 const done=finishedBooks(mine as any,books as any,finished);
 const avg=mine.reduce((t,r)=>t+r.score,0)/mine.length;
 const bookAvgs=[...byBook].map(([id,rs])=>({id,title:meta.get(id)?.title||'A book',n:rs.length,avg:rs.reduce((t,r)=>t+r.score,0)/rs.length}));
 const bookAvg=bookAvgs.reduce((t,b)=>t+b.avg,0)/bookAvgs.length;
 const rated=bookAvgs.filter(b=>b.n>=3).sort((a,b)=>b.avg-a.avg);
 const authors=new Map<string,number>();for(const [id,rs] of byBook){const a=meta.get(id)?.author;if(a)authors.set(a,(authors.get(a)||0)+rs.length)}
 const topAuthors=[...authors].sort((a,b)=>b[1]-a[1]).slice(0,3);
 const now=new Date(),months=Array.from({length:12},(_,i)=>{const d=new Date(now.getFullYear(),now.getMonth()-11+i,1);return {key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,label:MONTH.format(d),n:0}});
 for(const r of mine){const m=months.find(x=>x.key===String(r.date).slice(0,7));if(m)m.n++}
 const peak=Math.max(1,...months.map(m=>m.n)),busiest=[...months].sort((a,b)=>b.n-a.n)[0];
 const days=Array(7).fill(0);for(const r of mine){const d=new Date(r.date);if(!isNaN(d.getTime()))days[d.getDay()]++}
 const topDay=days.indexOf(Math.max(...days)),dayName=DAY.format(new Date(2024,0,7+topDay));
 const tiles:[string,string][]=[['Books started',String(byBook.size)],['Books finished',String(done.length)],['Chapters rated',mine.length.toLocaleString()],['Average chapter',avg.toFixed(1)],['Average book',bookAvg.toFixed(1)],['Favourite day',dayName]];
 return <section className="p-panel reading-stats" aria-labelledby="rs2-h">
  <h2 id="rs2-h">Your reading in numbers</h2>
  <dl className="rs2-tiles">{tiles.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
  <h3>Chapters rated, last 12 months</h3>
  <div className="rs2-months" role="img" aria-label={months.map(m=>`${m.label}: ${m.n}`).join(', ')}>{months.map(m=><div key={m.key}><i style={{transform:`scaleY(${m.n/peak})`}}/><span>{m.label.slice(0,1)}</span></div>)}</div>
  {busiest.n>0&&<p className="rs2-note">Busiest month: <b>{busiest.label}</b>, {busiest.n} {busiest.n===1?'chapter':'chapters'}.</p>}
  <div className="rs2-cols">
   {topAuthors.length>0&&<div><h3>Most-read authors</h3><ol>{topAuthors.map(([a,n])=><li key={a}><b>{a}</b><span>{n} {n===1?'chapter':'chapters'}</span></li>)}</ol></div>}
   {rated.length>=2&&<div><h3>Highest and lowest</h3><ol><li><b>{rated[0].title}</b><span>{rated[0].avg.toFixed(1)} average</span></li><li><b>{rated[rated.length-1].title}</b><span>{rated[rated.length-1].avg.toFixed(1)} average</span></li></ol></div>}
  </div>
 </section>;
}
