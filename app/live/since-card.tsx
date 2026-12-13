'use client';
import {useState} from 'react';
import {X} from 'lucide-react';

export type Pulse={books:{book:string;ratings:number;readers:number}[];standout:{book:string;chapter:number;kind:'harsher'|'kinder';pct:number;others:number;mine:number;average:number}|null};
const KEY='cmz-since-dismissed';

// Shown to returning readers: what happened on their books, and where their taste stands out.
export default function SinceCard({pulse,titles,onOpen}:{pulse:Pulse;titles:Map<string,string>;onOpen:(book:string,chapter?:number)=>void}){
  const [hidden,setHidden]=useState(()=>{try{return sessionStorage.getItem(KEY)==='1'}catch{return false}});
  const books=pulse.books.filter(b=>titles.has(b.book)).slice(0,2),s=pulse.standout&&titles.has(pulse.standout.book)?pulse.standout:null;
  if(hidden||(!books.length&&!s))return null;
  const n=(x:number,one:string,many:string)=>`${x} ${x===1?one:many}`;
  return <section className="since-card" aria-labelledby="since-title">
    <div className="since-head"><h2 id="since-title">Since your last visit</h2><button type="button" className="since-close" aria-label="Hide since your last visit" onClick={()=>{setHidden(true);try{sessionStorage.setItem(KEY,'1')}catch{}}}><X size={16} aria-hidden="true"/></button></div>
    <ul>
      {books.map(b=><li key={b.book}><button type="button" onClick={()=>onOpen(b.book)}><span><b>{n(b.ratings,'new rating','new ratings')}</b> on {titles.get(b.book)} from {n(b.readers,'reader','readers')}</span><span aria-hidden="true">→</span></button></li>)}
      {s&&<li><button type="button" onClick={()=>onOpen(s.book,s.chapter)}><span>You’re <b>{s.kind} than {s.pct===100?`all ${s.others} readers`:`${s.pct}% of readers`}</b> on {titles.get(s.book)}, chapter {s.chapter}. You gave {s.mine.toFixed(1)}; they average {s.average.toFixed(1)}.</span><span aria-hidden="true">→</span></button></li>}
    </ul>
  </section>;
}
