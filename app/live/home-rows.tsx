"use client";
import {useEffect,useRef,useState} from 'react';
import {Search} from 'lucide-react';
import {apiResponse} from './api-response';
import BookArt from './book-art';
import {scoreBand} from './score-bands';
import type {CatalogueBook} from './catalogue';
import Avatar,{type Look} from './avatar';
import {UpcomingCritic,type Upcoming} from './critic-score';
type Card=CatalogueBook&{average:number|null;votes:number;rated:number;week:number;grid?:(number|null)[]};
type Reader={id:string;name:string;chapters:number;books:number;level:number;member?:number|null;look?:Look|null};
type Argued={book:string;chapter:number;count:number;average:number;loved:number;disliked:number;info:Card};
type Home={upcoming?:Upcoming[];popular:Card[];charts:Card[];readers:Reader[];argued?:Argued[]};
// Home page in rows: a search hero, books rated most this week, chapter-grid previews and the week's top readers.
export function HomeHero({onOpen}:{onOpen:(b:CatalogueBook)=>void}){
 const [q,setQ]=useState(''),[hits,setHits]=useState<CatalogueBook[]>([]),box=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(q.trim().length<2){setHits([]);return}const a=new AbortController(),t=setTimeout(async()=>{try{const r=await fetch('/api/catalogue?'+new URLSearchParams({q,sort:'Popular',page:'1'}),{signal:a.signal}),d=await apiResponse<{books:CatalogueBook[]}>(r);if(r.ok)setHits(d.books.slice(0,6))}catch{}},200);return()=>{clearTimeout(t);a.abort()}},[q]);
 useEffect(()=>{const off=(e:MouseEvent)=>{if(box.current&&!box.current.contains(e.target as Node))setHits([])};document.addEventListener('click',off);return()=>document.removeEventListener('click',off)},[]);
 const tryBook=async(title:string)=>{try{const r=await fetch('/api/catalogue?'+new URLSearchParams({q:title,sort:'Popular',page:'1'})),d=await apiResponse<{books:CatalogueBook[]}>(r);if(d.books?.[0])onOpen(d.books[0])}catch{}};
 return <section className="hx-hero"><h1>Explore books through <em>chapter ratings</em></h1><p>See where a story peaks, where it drags, and which chapters readers can’t stop talking about. Rate as you read.</p>
  <div className="hx-search" ref={box}><Search size={18} aria-hidden="true"/><input type="search" placeholder="Search for a book or author…" aria-label="Search for a book or author" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&hits[0])onOpen(hits[0])}}/>
   {hits.length>0&&<ul className="hx-hits" role="listbox">{hits.map(b=><li key={b.id}><button type="button" onClick={()=>onOpen(b)}><span className="hx-hit-art"><BookArt book={b}/></span><span><b>{b.title}</b><small>{b.author} · {b.chapter_count} chapters</small></span></button></li>)}</ul>}</div>
  <p className="hx-try">You can try: {['Golden Son','Pet Sematary','A Game of Thrones'].map((t,i)=><span key={t}>{i>0&&', '}<button type="button" onClick={()=>tryBook(t)}>{t}</button></span>)}</p></section>;
}
export function MiniGrid({grid}:{grid:(number|null)[]}){
 const cols=Math.min(10,Math.max(5,Math.ceil(Math.sqrt(grid.length*1.6))));
 return <div className="hx-grid" style={{gridTemplateColumns:`repeat(${cols},1fr)`}} aria-hidden="true">{grid.slice(0,100).map((v,i)=><i key={i} style={v===null?undefined:{background:scoreBand(v)?.color}}/>)}</div>;
}
// One request feeds both halves of the home page (top: Top rated + Top readers, rest: Chapter charts).
let homeLoad:Promise<Home|null>|null=null;
// The last copy is kept on the phone so a returning visitor sees the rows at once; the fresh copy replaces it when it arrives.
const HOME_KEY='cmz-home-v1';
const savedHome=():Home|null=>{try{const v=JSON.parse(localStorage.getItem(HOME_KEY)||'null');return v&&Date.now()-v.at<7*864e5?v.home:null}catch{return null}};
const loadHome=()=>homeLoad||(homeLoad=(async()=>{try{const r=await fetch('/api/home'),j=await apiResponse<Home>(r);if(r.ok){try{localStorage.setItem(HOME_KEY,JSON.stringify({at:Date.now(),home:j}))}catch{}}return r.ok?j:null}catch{return null}finally{setTimeout(()=>{homeLoad=null},30000)}})());
export default function HomeRows({onOpen,onOpenReader,part='shelf'}:{onOpen:(b:CatalogueBook,chapter?:number)=>void;onOpenReader?:(id:string)=>void;part?:'shelf'|'critic'|'social'}){
 const [d,setD]=useState<Home|null>(null);
 useEffect(()=>{let off=false;const c=savedHome();if(c)setD(c);loadHome().then(j=>{if(j&&!off)setD(j)});return()=>{off=true}},[]);
 if(!d)return part==='shelf'?<div className="hx-rows-loading" aria-hidden="true"/>:null;
 const top=part==='shelf',social=part==='social';
 if(part==='critic')return d.upcoming?.length?<UpcomingCritic items={d.upcoming} onOpen={b=>onOpen(b)}/>:null;
 return <div className="hx-rows">
  {top&&d.popular.length>0&&<section className="hx-row" aria-labelledby="hx-pop"><div className="hx-head"><h2 id="hx-pop">Top rated</h2><p>Weighted by how many readers rated each book, so a few perfect scores can’t top the list.</p></div>
   <ol className="hx-scroll hx-ranked">{d.popular.map((b,i)=><li key={b.id}><button type="button" onClick={()=>onOpen(b)} aria-label={`${i+1}. ${b.title}`}><span className="hx-rank" aria-hidden="true">{i+1}</span><span className="hx-cover"><BookArt book={b}/></span><b>{b.title}</b><small>{b.average!==null?`★ ${b.average.toFixed(1)} · `:''}{b.votes} ratings</small></button></li>)}</ol></section>}
  
  {social&&d.readers.length>0&&<section className="hx-row" aria-labelledby="hx-readers"><div className="hx-head"><h2 id="hx-readers">Top readers</h2><p>Most chapters rated on ChillyMZ</p></div>
   <ol className="hx-scroll hx-readers">{d.readers.map((r,i)=><li key={r.id}><button type="button" onClick={()=>onOpenReader?.(r.id)}><span className="hx-avatar"><Avatar name={r.name} look={r.look||{level:r.level,streak:0}} size="lg"/><i>{i+1}</i></span><b>{r.name}</b>{r.member&&<span className="ic-mini" title={r.member<=100?'VIP member':'Inner Circle member'}>✦ #{r.member}</span>}<small>{r.chapters} chapters</small><small>{r.books} {r.books===1?"book":"books"} · Level {r.level}</small></button></li>)}</ol></section>}
  {social&&!!d.argued?.length&&<section className="hx-row" aria-labelledby="hx-argued"><div className="hx-head"><h2 id="hx-argued">Most argued chapters</h2><p>Readers can’t agree on these. Open one and say where you stand.</p></div>
   <ul className="hx-argued">{d.argued.map(a=><li key={a.book+a.chapter}><button type="button" onClick={()=>onOpen(a.info as unknown as CatalogueBook,a.chapter)}><span className="hx-cover"><BookArt book={a.info as unknown as CatalogueBook}/></span><span className="hx-arg-body"><b>{a.info.title} · Chapter {a.chapter}</b><span className="hx-split" aria-label={`${a.loved}% gave 8 or more, ${a.disliked}% gave under 7`}><i className="hx-loved" style={{width:a.loved+'%'}}/><i className="hx-mid" style={{width:Math.max(0,100-a.loved-a.disliked)+'%'}}/><i className="hx-disliked" style={{width:a.disliked+'%'}}/></span><small>{a.loved}% loved it · {a.disliked}% didn’t · {a.count} ratings</small></span></button></li>)}</ul></section>}
  {social&&d.charts.length>0&&<section className="hx-row" aria-labelledby="hx-charts"><div className="hx-head"><h2 id="hx-charts">Chapter charts</h2><p>See how readers rate each book, chapter by chapter</p></div>
   <ul className="hx-scroll hx-charts">{d.charts.map(b=><li key={b.id}><button type="button" onClick={()=>onOpen(b)}><b className="hx-chart-title">{b.title}</b><span className="hx-chart"><span className="hx-chart-art"><BookArt book={b}/></span><MiniGrid grid={b.grid||[]}/></span><small>{b.chapter_count} chapters · <span className="hx-star">★</span> {b.average?.toFixed(1)} · {b.votes} ratings</small></button></li>)}</ul></section>}

 </div>;
}
