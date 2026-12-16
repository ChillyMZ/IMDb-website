"use client";
import {useEffect,useState,useCallback} from 'react';
import {ChevronUp,Plus,Check,X} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {apiResponse} from './api-response';
import {NativeSelect} from '@/components/ui/native-select';
import {signIn} from './sign-in';
import {trackEvent} from '../analytics-client';

type Suggestion={id:string;title:string;body:string;category:string;status:string;note:string;hidden:boolean;created:string;author:string;authorId:string;mine:boolean;votes:number;voted:boolean};
type Poll={id:string;question:string;closes:string|null;open:boolean;total:number;mine:number|null;options:{label:string;votes:number}[]};
type Correction={id:string;book:string;bookTitle:string;chapter:number|null;field:string;current:string;proposed:string;note:string;status:string;created:string;author:string;mine:boolean};
type Data={suggestions:Suggestion[];polls:Poll[];corrections:Correction[];categories:string[];admin:boolean;signedIn:boolean};

export const STATUS_LABEL:Record<string,string>={received:'Received',review:'Under review',planned:'Planned',done:'Live',declined:'Declined'};
export const FIELD_LABEL:Record<string,string>={title:'Book title',author:'Author',chapter_count:'Number of chapters',chapter_title:'Chapter title',chapter_description:'Chapter description',other:'Something else'};
const pitch={title:'Have your say on ChillyMZ',lead:'A free account lets you suggest ideas, vote and answer polls. Takes 20 seconds.'};

async function send(body:Record<string,unknown>){const r=await fetch('/api/ideas',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await apiResponse<{ok?:boolean;held?:boolean;error?:string}>(r);if(!r.ok)throw Error(d.error||'Could not save. Try again.');return d}
const day=(iso:string)=>new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(new Date(iso));

export default function Ideas(){
 const [d,setD]=useState<Data|null>(null),[err,setErr]=useState(''),[sort,setSort]=useState<'top'|'new'>('top'),[filter,setFilter]=useState('open'),[writing,setWriting]=useState(false),[note,setNote]=useState('');
 const load=useCallback(async()=>{try{const r=await fetch('/api/ideas'),j=await apiResponse<Data>(r);if(!r.ok)throw Error((j as any).error);setD(j)}catch(e){setErr(e instanceof Error?e.message:'Could not load ideas.')}},[]);
 useEffect(()=>{load()},[load]);
 const act=async(body:Record<string,unknown>,done?:string)=>{if(!d?.signedIn){signIn('signup','ideas_'+String(body.action),pitch);return}try{setErr('');const r=await send(body);if(r.held)setNote('Thanks. It’s held for a quick check before it shows.');else if(done)setNote(done);await load()}catch(e){setErr(e instanceof Error?e.message:'Could not save.')}};
 if(!d)return <section className="ideas"><p>{err||'Loading ideas…'}</p></section>;
 const list=d.suggestions.filter(s=>filter==='all'?true:filter==='open'?['received','review','planned'].includes(s.status):filter==='mine'?s.mine:s.status===filter).sort((a,b)=>sort==='top'?b.votes-a.votes||b.created.localeCompare(a.created):b.created.localeCompare(a.created));
 const pending=d.corrections.filter(c=>c.status==='pending'||c.status==='held');
 return <section className="ideas">
  <div className="ideas-head"><h1>Ideas & polls</h1><p>Tell us what to build next and vote on what others asked for. Votes show what readers want most; ChillyMZ still makes the final call, and every status update shows here.</p></div>
  {note&&<p className="live-toast" role="status">{note}</p>}{err&&<p role="alert" className="ideas-err">{err}</p>}
  {d.admin&&<NewPoll onSave={b=>act({action:'poll',...b},'Poll is live.')}/>}
  {d.polls.length>0&&<div className="polls">{d.polls.map(p=><PollCard key={p.id} p={p} admin={d.admin} onVote={o=>{trackEvent('click',{code:'poll_vote'});act({action:'poll_vote',id:p.id,option:o})}} onClose={()=>act({action:'poll_close',id:p.id})} onDelete={()=>{if(confirm('Delete this poll and its votes?'))act({action:'poll_delete',id:p.id})}}/>)}</div>}
  <div className="ideas-bar"><h2>Suggestions</h2><button className="p-primary" onClick={()=>d.signedIn?setWriting(true):signIn('signup','ideas_suggest',pitch)}><Plus size={16} aria-hidden="true"/>Suggest an idea</button></div>
  <div className="ideas-filters" role="group" aria-label="Filter suggestions">{[['open','Open'],['planned','Planned'],['done','Live'],['declined','Declined'],['mine','Mine'],['all','All']].map(([k,l])=><button key={k} aria-pressed={filter===k} className={filter===k?'on':''} onClick={()=>setFilter(k)}>{l}</button>)}<span className="ideas-sort"><button aria-pressed={sort==='top'} className={sort==='top'?'on':''} onClick={()=>setSort('top')}>Top</button><button aria-pressed={sort==='new'} className={sort==='new'?'on':''} onClick={()=>setSort('new')}>New</button></span></div>
  {list.length?<ol className="ideas-list">{list.map(s=><SuggestionRow key={s.id} s={s} admin={d.admin} onVote={()=>act({action:'vote',id:s.id,value:!s.voted})} onStatus={(status,n,hidden)=>act({action:'status',id:s.id,status,note:n,hidden},'Status updated.')} onRemove={()=>{if(confirm('Remove this suggestion?'))act({action:'remove',id:s.id})}}/>)}</ol>:<p className="ideas-empty">{filter==='mine'?'You haven’t suggested anything yet.':'Nothing here yet. Be the first to suggest something.'}</p>}
  {(d.admin||d.corrections.length>0)&&<section className="ideas-corrections"><h2>{d.admin?`Book corrections${pending.length?` · ${pending.length} to review`:''}`:'Your corrections'}</h2>{d.corrections.length?<ul>{d.corrections.map(c=><CorrectionRow key={c.id} c={c} admin={d.admin} onDecide={(approve,value)=>act({action:'decide',id:c.id,approve,value},approve?'Correction applied.':'Correction rejected.')}/>)}</ul>:<p className="ideas-empty">No corrections yet. Readers send them from the “Suggest a correction” link on a book page.</p>}</section>}
  <SuggestDialog open={writing} categories={d.categories} onOpenChange={setWriting} onSave={async b=>{await act({action:'suggest',...b},'Thanks. Your idea is up, with your vote on it.');trackEvent('click',{code:'idea_submitted'})}}/>
 </section>;
}

function SuggestionRow({s,admin,onVote,onStatus,onRemove}:{s:Suggestion;admin:boolean;onVote:()=>void;onStatus:(st:string,note:string,hidden:boolean)=>void;onRemove:()=>void}){
 const [edit,setEdit]=useState(false),[st,setSt]=useState(s.status),[n,setN]=useState(s.note),[hid,setHid]=useState(s.hidden);
 return <li className={'idea'+(s.hidden?' held':'')}>
  <button className={'idea-vote'+(s.voted?' on':'')} aria-pressed={s.voted} aria-label={`${s.voted?'Remove your vote':'Vote'} for ${s.title}. ${s.votes} votes`} onClick={onVote}><ChevronUp size={18} aria-hidden="true"/><b>{s.votes}</b></button>
  <div className="idea-body"><div className="idea-meta"><span className={'idea-status st-'+s.status}>{STATUS_LABEL[s.status]||s.status}</span><span>{s.category}</span><span>{s.author} · {day(s.created)}</span>{s.hidden&&<span>Hidden</span>}</div>
   <h3>{s.title}</h3>{s.body&&<p>{s.body}</p>}{s.note&&<p className="idea-note"><b>ChillyMZ:</b> {s.note}</p>}
   {(admin||s.mine)&&<div className="idea-actions">{admin&&<button onClick={()=>setEdit(!edit)}>{edit?'Close':'Set status'}</button>}<button onClick={onRemove}>Remove</button></div>}
   {admin&&edit&&<div className="idea-edit live-form"><label>Status<NativeSelect value={st} onChange={e=>setSt(e.target.value)}>{Object.entries(STATUS_LABEL).map(([k,v])=><option key={k} value={k}>{v}</option>)}</NativeSelect></label><label>Note to readers <small>(optional)</small><textarea maxLength={500} rows={2} value={n} onChange={e=>setN(e.target.value)}/></label><label className="idea-hide"><input type="checkbox" checked={hid} onChange={e=>setHid(e.target.checked)}/>Hide from readers</label><button className="p-primary" onClick={()=>{onStatus(st,n,hid);setEdit(false)}}>Save status</button></div>}
  </div></li>;
}

function PollCard({p,admin,onVote,onClose,onDelete}:{p:Poll;admin:boolean;onVote:(o:number)=>void;onClose:()=>void;onDelete:()=>void}){
 const show=p.mine!==null||!p.open;const top=Math.max(...p.options.map(o=>o.votes));
 return <article className="poll"><span className="poll-kicker">{p.open?'Poll':'Poll closed'}{p.open&&p.closes?` · closes ${day(p.closes)}`:''}</span><h3>{p.question}</h3>
  <ul>{p.options.map((o,i)=>{const pct=p.total?Math.round(100*o.votes/p.total):0;return <li key={i}>{show?<button type="button" className={'poll-result'+(p.mine===i?' mine':'')+(o.votes===top&&top>0?' lead':'')} disabled={!p.open} onClick={()=>onVote(i)} aria-label={`${o.label}: ${pct}%${p.mine===i?', your vote':''}${p.open?'. Tap to change your vote':''}`}><i style={{transform:`scaleX(${pct/100})`}} aria-hidden="true"/><span>{p.mine===i&&<Check size={14} aria-hidden="true"/>}{o.label}</span><b>{pct}%</b></button>:<button type="button" className="poll-option" onClick={()=>onVote(i)}>{o.label}</button>}</li>})}</ul>
  <p className="poll-total">{p.total} {p.total===1?'vote':'votes'}{p.mine!==null&&p.open?' · tap another option to change your vote':''}</p>
  {admin&&<div className="idea-actions">{p.open&&<button onClick={onClose}>Close poll</button>}<button onClick={onDelete}>Delete</button></div>}</article>;
}

function NewPoll({onSave}:{onSave:(b:Record<string,unknown>)=>Promise<void>}){
 const [q,setQ]=useState(''),[opts,setOpts]=useState(['','']),[closes,setCloses]=useState('');
 const ok=q.trim().length>=4&&opts.filter(o=>o.trim()).length>=2;
 return <details className="cs-edit poll-new"><summary>Start a poll</summary><div className="live-form"><label>Question<input maxLength={200} value={q} onChange={e=>setQ(e.target.value)}/></label>{opts.map((o,i)=><label key={i}>Option {i+1}<input maxLength={80} value={o} onChange={e=>setOpts(opts.map((x,j)=>j===i?e.target.value:x))}/></label>)}{opts.length<8&&<button type="button" onClick={()=>setOpts([...opts,''])}>Add an option</button>}<label>Closes <small>(optional)</small><input type="datetime-local" value={closes} onChange={e=>setCloses(e.target.value)}/></label><button className="p-primary" disabled={!ok} onClick={async()=>{await onSave({question:q,options:opts.filter(o=>o.trim()),closes:closes?new Date(closes).toISOString():null});setQ('');setOpts(['','']);setCloses('')}}>Publish poll</button></div></details>;
}

function SuggestDialog({open,categories,onOpenChange,onSave}:{open:boolean;categories:string[];onOpenChange:(v:boolean)=>void;onSave:(b:Record<string,unknown>)=>Promise<void>}){
 const [title,setTitle]=useState(''),[body,setBody]=useState(''),[cat,setCat]=useState(''),[busy,setBusy]=useState(false);
 return <Dialog open={open} onOpenChange={x=>!busy&&onOpenChange(x)}><DialogContent className="p-dialog idea-dialog"><DialogTitle>Suggest an idea</DialogTitle><DialogDescription>A book to add, a stat you want, something to fix. Other readers can vote on it.</DialogDescription>
  <div className="live-form"><label>Category<NativeSelect value={cat} onChange={e=>setCat(e.target.value)}><option value="">Pick one</option>{categories.map(c=><option key={c}>{c}</option>)}</NativeSelect></label><label>Your idea<input maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Add a reading speed stat"/></label><label>Details <small>(optional)</small><textarea rows={4} maxLength={2000} value={body} onChange={e=>setBody(e.target.value)}/></label></div>
  <div className="owner-edit-actions"><button disabled={busy} onClick={()=>onOpenChange(false)}>Cancel</button><button className="p-primary" disabled={busy||title.trim().length<4||!cat} onClick={async()=>{setBusy(true);try{await onSave({title,body,category:cat});setTitle('');setBody('');setCat('');onOpenChange(false)}finally{setBusy(false)}}}>{busy?'Posting…':'Post idea'}</button></div></DialogContent></Dialog>;
}

function CorrectionRow({c,admin,onDecide}:{c:Correction;admin:boolean;onDecide:(approve:boolean,value?:string)=>void}){
 const [v,setV]=useState(c.proposed);const open=c.status==='pending'||c.status==='held';
 return <li className="correction"><div className="idea-meta"><span className={'idea-status st-'+(c.status==='approved'?'done':c.status==='rejected'?'declined':'review')}>{c.status==='approved'?'Applied':c.status==='rejected'?'Not applied':c.status==='held'?'Held':'Waiting'}</span><span>{c.bookTitle}{c.chapter?` · Chapter ${c.chapter}`:''}</span><span>{admin?c.author+' · ':''}{day(c.created)}</span></div>
  <p><b>{FIELD_LABEL[c.field]||c.field}:</b> {c.current?<><s>{c.current}</s> → </>:null}{c.proposed}</p>{c.note&&<p className="idea-note">Source: {c.note}</p>}
  {admin&&open&&<div className="correction-act">{c.field!=='other'&&<input aria-label="Value to apply" value={v} onChange={e=>setV(e.target.value)}/>}<button className="p-primary" onClick={()=>onDecide(true,v)}><Check size={15} aria-hidden="true"/>{c.field==='other'?'Mark done':'Apply'}</button><button onClick={()=>onDecide(false)}><X size={15} aria-hidden="true"/>Reject</button></div>}</li>;
}

// "Suggest a correction" on a book page.
export function CorrectionLink({book,chapters,signedIn}:{book:{id:string;title:string};chapters:number;signedIn:boolean}){
 const [open,setOpen]=useState(false),[field,setField]=useState('chapter_title'),[ch,setCh]=useState('1'),[val,setVal]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[err,setErr]=useState('');
 const chapterField=field==='chapter_title'||field==='chapter_description';
 const submit=async()=>{setBusy(true);setErr('');try{const r=await send({action:'correct',book:book.id,field,chapter:chapterField?Number(ch):null,proposed:val,note});setMsg(r.held?'Thanks. It’s held for a quick check first.':'Thanks. ChillyMZ will review it, and you can follow it under Community → Ideas.');setVal('');setNote('');trackEvent('click',{code:'correction_sent'})}catch(e){setErr(e instanceof Error?e.message:'Could not send.')}finally{setBusy(false)}};
 return <><button type="button" className="quick-rate-link" onClick={()=>signedIn?(setMsg(''),setOpen(true)):signIn('signup','correction',{title:'Help fix book info',lead:'A free account lets you send corrections and suggest ideas. Takes 20 seconds.'})}>Suggest a correction</button>
  <Dialog open={open} onOpenChange={x=>!busy&&setOpen(x)}><DialogContent className="p-dialog idea-dialog"><DialogTitle>Suggest a correction</DialogTitle><DialogDescription>For {book.title}. ChillyMZ checks every change before it goes live.</DialogDescription>
   {msg?<><p role="status">{msg}</p><div className="owner-edit-actions"><button className="p-primary" onClick={()=>setOpen(false)}>Done</button></div></>:<><div className="live-form"><label>What needs fixing<NativeSelect value={field} onChange={e=>setField(e.target.value)}>{Object.entries(FIELD_LABEL).map(([k,l])=><option key={k} value={k}>{l}</option>)}</NativeSelect></label>
    {chapterField&&<label>Chapter<NativeSelect value={ch} onChange={e=>setCh(e.target.value)}>{Array.from({length:chapters},(_,i)=><option key={i} value={i+1}>Chapter {i+1}</option>)}</NativeSelect></label>}
    <label>{field==='other'?'What’s wrong':field==='chapter_description'?'Short description (no big spoilers)':'Correct version'}{field==='chapter_description'?<textarea rows={3} maxLength={600} value={val} onChange={e=>setVal(e.target.value)}/>:<input maxLength={200} inputMode={field==='chapter_count'?'numeric':undefined} value={val} onChange={e=>setVal(e.target.value)}/>}</label>
    <label>Source or note <small>(optional)</small><input maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="Which edition, or a link"/></label></div>
    {err&&<p role="alert">{err}</p>}<div className="owner-edit-actions"><button disabled={busy} onClick={()=>setOpen(false)}>Cancel</button><button className="p-primary" disabled={busy||!val.trim()} onClick={submit}>{busy?'Sending…':'Send correction'}</button></div></>}
  </DialogContent></Dialog></>;
}
