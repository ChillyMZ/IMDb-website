'use client';
// Buddy reads: start one from a book page, invite friends with a link, read on a weekly schedule
// and talk chapter by chapter. Comments on chapters you haven't reached stay hidden.
import {useEffect,useState} from 'react';
import BookArt from './book-art';
import {trackEvent} from '../analytics-client';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {apiResponse} from './api-response';

type Book={id:string;title:string;author:string;chapter_count:number;cover:string;status:string};
type Schedule={week:number;from:number;to:number;started:boolean;done:boolean};
type Post={id:string;user:string;name:string;text:string|null;created:string;mine:boolean;held:boolean};
type Data={read:{id:string;title:string;start:string;perWeek:number;owner:string;mine:boolean};book:Book;schedule:Schedule;members:{id:string;name:string;at:number;owner:boolean}[];isMember:boolean;myAt:number;full:boolean;chapters:{chapter:number;count:number;locked:boolean;posts:Post[]}[]};

async function call<T=any>(body:object):Promise<T>{const r=await fetch('/api/buddy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await apiResponse<any>(r);if(!r.ok)throw Error(d.error||'Something didn’t save. Try again.');return d}
const today=()=>new Date().toISOString().slice(0,10);
const range=(a:number,b:number)=>a===b?`chapter ${a}`:`chapters ${a}–${b}`;
const fmtDate=(s:string)=>{try{return new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short'}).format(new Date(s+'T12:00:00Z'))}catch{return s}};

export function scheduleText(s:Schedule,start:string){if(!s.started)return `Starts ${fmtDate(start)} with ${range(s.from,s.to)}`;if(s.done)return 'Schedule finished';return `Week ${s.week}: ${range(s.from,s.to)}`}

// Book page entry: your buddy reads for this book, and a way to start one.
export function BuddyEntry({book,signedIn,onOpen,onSignIn}:{book:Book;signedIn:boolean;onOpen:(id:string)=>void;onSignIn:()=>void}){
 const [reads,setReads]=useState<{id:string;title:string;schedule:Schedule}[]>([]),[making,setMaking]=useState(false);
 useEffect(()=>{if(!signedIn)return;fetch('/api/buddy?'+new URLSearchParams({book:book.id})).then(r=>r.json()).then(d=>setReads(d.reads||[])).catch(()=>{})},[book.id,signedIn]);
 return <section className="p-panel buddy-entry" aria-labelledby="buddy-h">
  <div className="book-lists-head"><h2 id="buddy-h">Read with friends</h2><button type="button" className="says-edit" onClick={()=>{if(!signedIn){onSignIn();return}setMaking(true)}}>Start a buddy read</button></div>
  {reads.length?<ul className="buddy-mine">{reads.map(r=><li key={r.id}><button type="button" onClick={()=>onOpen(r.id)}><b>{r.title}</b><span>{r.schedule.done?'Schedule finished':r.schedule.started?`Week ${r.schedule.week}: ${range(r.schedule.from,r.schedule.to)}`:'Not started yet'}</span></button></li>)}</ul>:
  <p className="says-small">Pick a pace, send friends the link, and talk about each chapter once you’ve all read it.</p>}
  {making&&<BuddyForm book={book} onClose={()=>setMaking(false)} onSaved={id=>{setMaking(false);onOpen(id)}}/>}
 </section>;
}

function BuddyForm({book,onClose,onSaved}:{book:Book;onClose:()=>void;onSaved:(id:string)=>void}){
 const suggested=Math.max(1,Math.min(10,Math.round(book.chapter_count/6)));
 const [per,setPer]=useState(String(suggested)),[start,setStart]=useState(today()),[title,setTitle]=useState(''),[busy,setBusy]=useState(false),[err,setErr]=useState('');
 const n=Math.max(1,Math.min(50,Number(per)||1)),weeks=Math.ceil(book.chapter_count/n);
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);setErr('');try{const d=await call<{id:string}>({action:'create',book:book.id,perWeek:n,start,title});trackEvent('click',{code:'buddy_create'});onSaved(d.id)}catch(x){setErr(x instanceof Error?x.message:'Something didn’t save.')}finally{setBusy(false)}}
 return <Dialog open onOpenChange={v=>{if(!v&&!busy)onClose()}}><DialogContent className="p-dialog list-form">
  <DialogTitle>Buddy read: {book.title}</DialogTitle><DialogDescription>You’ll get a link to send friends. Up to 20 readers.</DialogDescription>
  <form onSubmit={save}>
   <label>Chapters a week<input type="number" inputMode="numeric" min={1} max={50} value={per} onChange={e=>setPer(e.target.value)}/></label>
   <p className="says-small">{book.chapter_count} chapters at {n} a week takes {weeks} {weeks===1?'week':'weeks'}.</p>
   <label>Start date<input type="date" value={start} onChange={e=>setStart(e.target.value)}/></label>
   <label>Name <span>(optional)</span><input value={title} maxLength={80} onChange={e=>setTitle(e.target.value)} placeholder={`Reading ${book.title} together`}/></label>
   {err&&<p className="lists-err" role="alert">{err}</p>}
   <div className="list-form-actions"><button type="button" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="p-primary" disabled={busy}>{busy?'Starting…':'Start buddy read'}</button></div>
  </form>
 </DialogContent></Dialog>;
}

export function BuddyPage({id,signedIn,onBack,onOpenBook,onOpenReader,onSignIn}:{id:string;signedIn:boolean;onBack:()=>void;onOpenBook:(id:string)=>void;onOpenReader:(id:string)=>void;onSignIn:()=>void}){
 const [d,setD]=useState<Data|null>(null),[err,setErr]=useState(''),[rev,setRev]=useState(0),[busy,setBusy]=useState(false),[copied,setCopied]=useState(false),[openCh,setOpenCh]=useState(0),[text,setText]=useState(''),[note,setNote]=useState(''),[confirm,setConfirm]=useState(false);
 useEffect(()=>{let live=true;fetch('/api/buddy?'+new URLSearchParams({id})).then(async r=>{const x=await r.json();if(!r.ok)throw Error(x.error);if(live)setD(x)}).catch(e=>{if(live)setErr(e instanceof Error&&e.message?e.message:'Couldn’t load this buddy read.')});return()=>{live=false}},[id,rev]);
 async function act(body:object,after?:()=>void){setBusy(true);setErr('');try{const r=await call({id,...body});after?.();if(r.held)setNote('Your comment is waiting for a quick check before others see it.');setRev(n=>n+1)}catch(x){setErr(x instanceof Error?x.message:'Something didn’t save.')}finally{setBusy(false)}}
 async function invite(){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('buddy',id);trackEvent('click',{code:'buddy_invite'});try{if(navigator.share){await navigator.share({title:d?.read.title,text:`Read ${d?.book.title} with me on ChillyMZ`,url:u.toString()});return}}catch{return}try{await navigator.clipboard.writeText(u.toString());setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{}}
 if(err&&!d)return <div className="lists-page"><button type="button" onClick={onBack}>← Back</button><p className="lists-err" role="alert">{err}</p></div>;
 if(!d)return <div className="lists-page"><p className="lists-empty">Loading buddy read…</p></div>;
 const s=d.schedule,total=d.book.chapter_count;
 // Chapters to show: this week's, plus any with comments, up to where the furthest member is.
 const shown=new Set<number>();if(d.isMember){for(let c=s.from;c<=Math.min(s.to,total);c++)shown.add(c);for(const c of d.chapters)shown.add(c.chapter)}
 const chapters=[...shown].sort((a,b)=>a-b);const byCh=new Map(d.chapters.map(c=>[c.chapter,c]));
 return <div className="lists-page buddy-page">
  <button type="button" onClick={onBack}>← Back</button>
  <section className="p-panel buddy-head">
   <button type="button" className="buddy-book" onClick={()=>onOpenBook(d.book.id)}><span className="list-book-cover"><BookArt book={d.book as any}/></span><span className="list-book-text"><span className="list-kicker">Buddy read</span><b>{d.read.title}</b><span>{d.book.title} · {d.book.author}</span></span></button>
   <p className="buddy-sched">{scheduleText(s,d.read.start)}<span> · {d.read.perWeek} a week</span></p>
   {d.isMember?<div className="list-actions"><button type="button" className="p-primary" onClick={invite}>{copied?'Link copied':'Invite friends'}</button></div>:
    <div className="list-actions">{d.full?<p className="says-small">This buddy read is full.</p>:<button type="button" className="p-primary" disabled={busy} onClick={()=>{if(!signedIn){onSignIn();return}act({action:'join'},()=>trackEvent('click',{code:'buddy_join'}))}}>Join this buddy read</button>}</div>}
  </section>
  {err&&<p className="lists-err" role="alert">{err}</p>}
  <section className="p-panel"><h2>Readers</h2><ul className="buddy-members">{d.members.map(m=><li key={m.id}><button type="button" className="list-owner" onClick={()=>onOpenReader(m.id)}>{m.name}</button>{m.owner&&<span className="buddy-tag">started it</span>}<span className="buddy-at">{m.at?`chapter ${m.at}`:'not started'}</span><span className="buddy-bar" aria-hidden="true"><span style={{transform:`scaleX(${Math.min(1,m.at/total)})`}}/></span></li>)}</ul>
   {d.isMember&&<label className="buddy-reached">I’ve read up to<select value={d.myAt} disabled={busy} onChange={e=>act({action:'reached',chapter:Number(e.target.value)})}>{Array.from({length:total+1},(_,i)=><option key={i} value={i}>{i?`chapter ${i}`:'not started'}</option>)}</select></label>}
   {d.isMember&&<p className="says-small">Rating a chapter also moves you forward. You only see comments on chapters you’ve reached.</p>}
  </section>
  {d.isMember&&<section className="p-panel"><h2>Chapters</h2>{note&&<p className="says-saved" role="status">{note}</p>}
   <ul className="buddy-chapters">{chapters.map(c=>{const info=byCh.get(c),locked=c>d.myAt,count=info?.count||0;return <li key={c}>
    <button type="button" className="buddy-ch" aria-expanded={openCh===c} onClick={()=>{setOpenCh(openCh===c?0:c);setText('')}}><b>Chapter {c}</b><span>{count?`${count} ${count===1?'comment':'comments'}`:'No comments yet'}{locked?' · hidden until you reach it':''}</span></button>
    {openCh===c&&<div className="buddy-thread">
     {locked&&<p className="says-small">Comments here stay hidden until you’ve read chapter {c}. <button type="button" className="list-owner" disabled={busy} onClick={()=>act({action:'reached',chapter:c})}>I’ve read it</button></p>}
     {(info?.posts||[]).filter(p=>p.text!==null).map(p=><div key={p.id} className="buddy-post"><p className="buddy-post-by"><b>{p.name}</b>{p.held&&<span className="buddy-tag">waiting for a check</span>}</p><p>{p.text}</p>{(p.mine||d.read.mine)&&<button type="button" className="list-delete-link" disabled={busy} onClick={()=>act({action:'delete_post',post:p.id})}>Delete</button>}</div>)}
     {!locked&&<form onSubmit={e=>{e.preventDefault();if(!text.trim())return;act({action:'post',chapter:c,text},()=>{setText('');trackEvent('click',{code:'buddy_post'})})}}><label className="sr-only" htmlFor={'bp'+c}>Comment on chapter {c}</label><textarea id={'bp'+c} rows={3} maxLength={1000} value={text} onChange={e=>setText(e.target.value)} placeholder="What did you think?"/><div className="list-form-actions"><button type="submit" disabled={busy||!text.trim()}>{busy?'Posting…':'Post comment'}</button></div></form>}
    </div>}
   </li>})}</ul>
  </section>}
  {d.isMember&&<div className="list-delete">{confirm?<><p>{d.read.mine?`Delete “${d.read.title}” for everyone? Comments are deleted too.`:`Leave “${d.read.title}”?`}</p><button type="button" onClick={()=>setConfirm(false)}>Stay</button><button type="button" className="danger" disabled={busy} onClick={async()=>{setBusy(true);try{await call({action:d.read.mine?'delete':'leave',id});onBack()}catch(x){setErr(x instanceof Error?x.message:'Couldn’t do that.');setBusy(false)}}}>{d.read.mine?'Delete buddy read':'Leave buddy read'}</button></>:<button type="button" className="list-delete-link" onClick={()=>setConfirm(true)}>{d.read.mine?'Delete this buddy read':'Leave this buddy read'}</button>}</div>}
 </div>;
}
