'use client';
// Chapter of the Week: one chapter everyone rates this week. The owner picks it; Martin's posts point here.
import {useEffect,useState} from 'react';
import {scoreBand} from './score-bands';
import {NativeSelect} from '@/components/ui/native-select';
import BookArt from './book-art';
import {trackEvent} from '../analytics-client';

type Book={id:string;title:string;author:string;chapter_count:number;cover?:string;status?:string};
type Week={book:Book;chapter:number;start:string;end:string|null;count:number;average:number|null;rated:boolean};
type Data={current:Week|null;last:Week|null;admin:boolean};

const Score=({v}:{v:number})=>{const b=scoreBand(v);return <i className="cotw-score" style={{background:b?.color,color:b?.text}}>{v.toFixed(2)}</i>};

export default function ChapterOfTheWeek({books,onOpen}:{books:Book[];onOpen:(b:Book,chapter:number)=>void}){
 const [found,setFound]=useState<Book[]>([]),[q,setQ]=useState(''),[d,setD]=useState<Data|null>(null),[edit,setEdit]=useState(false),[pick,setPick]=useState(''),[ch,setCh]=useState('1'),[busy,setBusy]=useState(false),[err,setErr]=useState('');
 const load=()=>fetch('/api/weekly',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(setD).catch(()=>{});
 useEffect(()=>{load()},[]);
 useEffect(()=>{if(!edit)return;const ab=new AbortController(),t=setTimeout(()=>{fetch('/api/catalogue?'+new URLSearchParams({q,sort:q.trim()?'Title':'Popular'}),{signal:ab.signal}).then(r=>r.json()).then(j=>setFound(j.books||[])).catch(()=>{})},200);return()=>{clearTimeout(t);ab.abort()}},[q,edit]);
 if(!d||(!d.current&&!d.admin))return null;
 const c=d.current,l=d.last,book=found.find(b=>b.id===pick)||books.find(b=>b.id===pick);
 async function save(){setBusy(true);setErr('');try{const r=await fetch('/api/weekly',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({book:pick,chapter:Number(ch)})}),j=await r.json();if(!r.ok)throw Error(j.error);setEdit(false);await load()}catch(e){setErr(e instanceof Error?e.message:'Could not save.')}finally{setBusy(false)}}
 return <section className="p-panel cotw" aria-labelledby="cotw-h">
  <span className="goal-kicker">Chapter of the Week</span>
  {c?<div className="cotw-main">
   <button type="button" className="cotw-cover" onClick={()=>onOpen(c.book,c.chapter)} aria-label={`Open ${c.book.title}`}><BookArt book={c.book as any}/></button>
   <div className="cotw-body">
    <h2 id="cotw-h">{c.book.title} <span>Chapter {c.chapter}</span></h2>
    <p className="cotw-stat">{/* Small counts read as an empty site: show numbers from 5 readers up. */}{c.count>=5?<>{c.count} readers this week · <Score v={c.average!}/></>:'Rate it this week and see where you land.'}</p>
    <button type="button" className={c.rated?'cotw-btn':'p-primary cotw-btn'} onClick={()=>{trackEvent('click',{code:'cotw_open'});onOpen(c.book,c.chapter)}}>{c.rated?'You rated it · See chapter':`Rate chapter ${c.chapter}`}</button>
   </div>
  </div>:<h2 id="cotw-h">No chapter picked yet</h2>}
  {l&&<p className="cotw-last">Last week: {l.book.title}, chapter {l.chapter}{l.count?<> finished at <Score v={l.average!}/> from {l.count} {l.count===1?'reader':'readers'}</>:<> had no ratings</>}.</p>}
  {d.admin&&(edit?<div className="cotw-edit">
   <label>Search books<input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Title or author"/></label>
   <label>Book<NativeSelect value={pick} onChange={e=>{setPick(e.target.value);setCh('1')}}><option value="">Choose a book</option>{book&&!found.some(b=>b.id===book.id)&&<option value={book.id}>{book.title}</option>}{found.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</NativeSelect></label>
   <label>Chapter<NativeSelect value={ch} onChange={e=>setCh(e.target.value)} disabled={!book}>{Array.from({length:book?.chapter_count||1},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</NativeSelect></label>
   {err&&<p role="alert">{err}</p>}
   <div className="goal-actions"><button type="button" disabled={busy} onClick={()=>setEdit(false)}>Cancel</button><button type="button" className="p-primary" disabled={busy||!book} onClick={save}>{busy?'Saving…':'Start this week'}</button></div>
   <p className="goal-note">Starting a new one ends the current week and moves it to “Last week”.</p>
  </div>:<button type="button" className="goal-change" onClick={()=>setEdit(true)}>{c?'Pick next week’s chapter':'Pick a chapter'}</button>)}
 </section>;
}
