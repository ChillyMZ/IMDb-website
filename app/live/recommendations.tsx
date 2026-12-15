'use client';
// "Picked for you": a few books, each with the reason it was picked, from the reader's own ratings,
// series order, authors they liked and how other readers rate books. No black box: the reason is shown.
import {useEffect,useMemo,useState} from 'react';
import BookArt from './book-art';
import type {CatalogueBook} from './catalogue';
import {nextInSeries,seriesOf} from './series';

type Rating={book:string;chapter:number;score:number};
type Pick={book:CatalogueBook;reason:string;score:number};
const KEY='cmz-catalogue-all';

async function allBooks():Promise<CatalogueBook[]>{
 try{const c=JSON.parse(localStorage.getItem(KEY)||'null');if(c&&Date.now()-c.at<60*60000)return c.books}catch{}
 const out:CatalogueBook[]=[];
 for(let page=1;page<=20;page++){const r=await fetch('/api/catalogue?'+new URLSearchParams({q:'',sort:'Popular',page:String(page),per:'200'}),{cache:'no-store'});if(!r.ok)break;const d=await r.json();out.push(...(d.books||[]));if(page>=(d.pages||1))break}
 try{localStorage.setItem(KEY,JSON.stringify({at:Date.now(),books:out}))}catch{}
 return out;
}
const fmt=(n:number)=>n.toFixed(1);
const same=(a:string,b:string)=>a.normalize('NFKC').replace(/[’']/g,"'").toLowerCase().trim()===b.normalize('NFKC').replace(/[’']/g,"'").toLowerCase().trim();

export function pickBooks(books:CatalogueBook[],mine:Rating[]):Pick[]{
 const byId=new Map(books.map(b=>[b.id,b])),started=new Map<string,{n:number;sum:number}>();
 for(const r of mine){const s=started.get(r.book)||{n:0,sum:0};s.n++;s.sum+=r.score;started.set(r.book,s)}
 const reading=new Map<string,number>();for(const id of started.keys()){const b=byId.get(id);const sr=b&&seriesOf(b.title);if(sr)reading.set(sr.series,Math.max(reading.get(sr.series)??-1,sr.index))}
 const picks=new Map<string,Pick>();const offer=(b:CatalogueBook|undefined,reason:string,score:number)=>{if(!b||started.has(b.id))return;const sr=seriesOf(b.title);if(sr&&reading.has(sr.series)&&sr.index<=reading.get(sr.series)!)return;const p=picks.get(b.id);if(!p||p.score<score)picks.set(b.id,{book:b,reason,score})};
 for(const [id,s] of started){const b=byId.get(id);if(!b)continue;const avg=s.sum/s.n;
  // Next in a series they're enjoying
  const next=nextInSeries(b.title);if(next&&avg>=6.5)offer(books.find(x=>same(x.title,next.title)),`Next in ${next.series} · you rated ${b.title} ${fmt(avg)}`,100+avg);
  // Same author as a book they rated highly: at most 2, readers' favourites first, never an earlier book of a series they're in.
  if(avg>=8){const mySeries=seriesOf(b.title)?.series;books.filter(x=>x.author===b.author&&x.id!==b.id&&!started.has(x.id)).filter(x=>{const sr=seriesOf(x.title);return !sr||(sr.index===0&&sr.series!==mySeries)}).sort((p,q)=>(q.average||0)-(p.average||0)||(q.votes||0)-(p.votes||0)).slice(0,2).forEach(x=>offer(x,`Same author as ${b.title}, which you rated ${fmt(avg)}`,60+avg))}
 }
 // Well-rated books, starting series at book 1 only
 for(const x of books){const sr=seriesOf(x.title);if(sr&&sr.index>0)continue;if((x.votes||0)>=10&&(x.average||0)>=7.5)offer(x,`Readers rate it ${fmt(x.average!)} · ${x.votes} chapter votes`,20+(x.average||0)+Math.min(5,(x.votes||0)/20))}
 return [...picks.values()].sort((a,b)=>b.score-a.score).slice(0,8);
}

export default function Recommendations({mine,onOpen}:{mine:Rating[];onOpen:(b:CatalogueBook)=>void}){
 const [books,setBooks]=useState<CatalogueBook[]|null>(null);
 useEffect(()=>{let off=false;allBooks().then(b=>{if(!off)setBooks(b)}).catch(()=>{});return()=>{off=true}},[]);
 const picks=useMemo(()=>books?pickBooks(books,mine):[],[books,mine]);
 if(!picks.length)return null;
 return <section className="recs" aria-label={mine.length?'Picked for you':'Where to start'}>
  <div className="recs-head"><h2>{mine.length?'Picked for you':'Where to start'}</h2><p>{mine.length?'Based on what you rated, with the reason for each.':'Well-rated books readers are scoring right now.'}</p></div>
  <div className="recs-row">{picks.map(p=><button type="button" key={p.book.id} className="rec" data-track="rec_open" onClick={()=>onOpen(p.book)}>
   <div className="rec-art"><BookArt book={p.book}/></div><b>{p.book.title}</b><span className="rec-author">{p.book.author}</span><span className="rec-why">{p.reason}</span></button>)}</div>
 </section>;
}
