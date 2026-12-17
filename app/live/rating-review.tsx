'use client';
// Owner-only rating review: a list of readers whose ratings look fake, a per-reader panel on their
// profile (remove, undo, warn, pause), and the banner a warned reader sees.
import {useCallback,useEffect,useState} from 'react';
import {apiResponse} from './api-response';
import {scoreBand} from './score-bands';

type Rt={chapter:number;score:number;date:string;gap:number|null;others:number|null;counted:boolean;hidden?:boolean};
type Group={book:string;title:string;n:number;avg:number;gap:number|null;pace:number;veryFast:number;minutes:number;counted:boolean;hidden?:number;level:number;why:string[];ratings:Rt[]};
type Detail={user:{id:string;name:string;owner:boolean};books:Group[];warnings:{id:string;decision:string;state:string;created:string;appeal:string;appeal_state:string}[];paused:{until:string;reason:string}|null;removed:{batch:string;book:string;title:string;count:number;at:string}[]};
type ListRow={user:string;name:string;level:number;ratings:number;books:{book:string;title:string;n:number;avg:number;gap:number|null;level:number;counted:boolean;why:string[]}[]};

const LEVEL=['Looks fine','Worth a check','Likely fake'];
const FAST=6;
const isFast=(r:Rt)=>!r.hidden&&r.gap!==null&&r.gap>0&&r.gap<FAST;
const DEFAULT_WARNING='Some of your ratings didn’t look genuine (lots of chapters rated seconds apart, or the same extreme score on every chapter), so they no longer count toward chapter scores. Please only rate chapters you’ve actually read. If it happens again, your account will be paused.';

async function post(body:object){const r=await fetch('/api/audit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await apiResponse<any>(r);if(!r.ok)throw Error(d.error||'Could not save.');return d}
const Chip=({s}:{s:number})=>{const b=scoreBand(s);return <i className="rr-chip" style={{background:b?.color,color:b?.text}}>{s.toFixed(1)}</i>};
const Level=({n}:{n:number})=><span className={'rr-level rr-l'+n}>{LEVEL[n]}</span>;

export function RatingReview({onOpenReader}:{onOpenReader:(id:string)=>void}){
 const [rows,setRows]=useState<ListRow[]|null>(null),[error,setError]=useState('');
 useEffect(()=>{fetch('/api/audit',{cache:'no-store'}).then(async r=>{const d=await apiResponse<any>(r);if(!r.ok)throw Error(d.error||'Could not load.');setRows(d.readers)}).catch(e=>setError(e instanceof Error?e.message:'Could not load.'))},[]);
 return <div className="rr-page">
  <h1>Rating review</h1>
  <p className="rr-intro">Readers whose ratings look automated or fake: many chapters rated seconds apart, scores far from everyone else’s, or one score on every chapter. Open a reader to see every rating and act on it. Only you can see this.</p>
  {error&&<p role="alert">{error}</p>}
  {!rows&&!error&&<p role="status">Checking every rating…</p>}
  {rows&&!rows.length&&<div className="p-panel"><p>Nothing suspicious right now.</p></div>}
  {rows&&rows.length>0&&<ul className="rr-list">{rows.map(r=><li key={r.user}><button type="button" className="rr-reader" onClick={()=>onOpenReader(r.user)}>
   <span className="rr-row-head"><b>{r.name}</b><Level n={r.level}/></span>
   <span className="rr-books">{r.books.map(b=><span key={b.book}><b>{b.title}</b> · {b.n} rated · avg {b.avg.toFixed(1)}{b.counted?'':' · not counted'}<small>{b.why.join(' · ')}</small></span>)}</span>
   <span className="rr-open">Review ratings →</span>
  </button></li>)}</ul>}
 </div>;
}

export function OwnerRatings({user,onChanged}:{user:string;onChanged?:()=>void}){
 const [d,setD]=useState<Detail|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(''),[confirm,setConfirm]=useState(''),[msg,setMsg]=useState(''),[undo,setUndo]=useState<{batch:string;count:number}|null>(null);
 const [warnOpen,setWarnOpen]=useState(false),[warnText,setWarnText]=useState(DEFAULT_WARNING),[open,setOpen]=useState<string>('');
 const load=useCallback(()=>{fetch('/api/audit?user='+encodeURIComponent(user),{cache:'no-store'}).then(async r=>{const x=await apiResponse<Detail>(r);if(!r.ok)throw Error((x as any).error||'Could not load.');setD(x)}).catch(e=>setError(e instanceof Error?e.message:'Could not load.'))},[user]);
 useEffect(load,[load]);
 async function act(key:string,body:object,done:(r:any)=>void){setBusy(key);setMsg('');try{const r=await post(body);done(r);setConfirm('');load();onChanged?.()}catch(e){setMsg(e instanceof Error?e.message:'Could not save.')}finally{setBusy('')}}
 if(error)return <section className="p-panel rr-owner"><h2>Ratings (owner)</h2><p role="alert">{error}</p></section>;
 if(!d)return <section className="p-panel rr-owner"><h2>Ratings (owner)</h2><p role="status">Loading every rating…</p></section>;
 const total=d.books.reduce((s,b)=>s+b.n,0),flagged=d.books.filter(b=>b.level>0).length;
 const summary=d.books.filter(b=>b.level>0).map(b=>`${b.title}: ${b.n} rated, avg ${b.avg.toFixed(1)} (${b.why.join(', ')})`).join('\n');
 return <section className="p-panel rr-owner" aria-labelledby="rr-h">
  <div className="rr-owner-head"><h2 id="rr-h">Ratings <span className="rr-only">Only you see this</span></h2>
   <p>{total.toLocaleString()} ratings on {d.books.length} {d.books.length===1?'book':'books'}{flagged?<> · <b>{flagged} flagged</b></>:' · nothing flagged'}</p></div>
  {d.user.owner&&<p className="rr-note">This is an owner account. Its ratings never count toward audience scores.</p>}
  {d.paused&&<p className="rr-note">Account paused until {new Date(d.paused.until).toLocaleDateString()}. {d.paused.reason} <button type="button" className="rr-link" disabled={!!busy} onClick={()=>act('unpause',{action:'unpause',user},()=>setMsg('Pause lifted.'))}>Lift pause</button></p>}
  {d.warnings.length>0&&<p className="rr-note">Warned {d.warnings.length} {d.warnings.length===1?'time':'times'}, last on {new Date(d.warnings[0].created).toLocaleDateString()}{d.warnings[0].appeal_state==='pending'?' · appeal waiting in the moderation queue':''}.</p>}
  {undo&&<p className="rr-undo" role="status">Hid {undo.count} {undo.count===1?'rating':'ratings'} from chapter scores. The book’s overall score and count stay the same, and they still see their own scores. <button type="button" className="rr-link" disabled={!!busy} onClick={()=>act('undo',{action:'undo',batch:undo.batch},r=>{setUndo(null);setMsg(`${r.restored} ratings count toward chapters again.`)})}>Undo</button></p>}
  {msg&&<p className="rr-msg" role="status">{msg}</p>}
  <ul className="rr-groups">{d.books.map(b=>{const fast=b.ratings.filter(isFast).map(r=>r.chapter),k=b.book,shown=b.n-(b.hidden||0);return <li key={k} className={'rr-group rr-g'+b.level}>
   <div className="rr-g-head"><b>{b.title}</b><Level n={b.level}/></div>
   <p className="rr-g-meta">{b.n} rated · avg {b.avg.toFixed(1)}{b.gap!==null?` · ${b.gap>0?'+':''}${b.gap.toFixed(1)} vs everyone`:''}{b.minutes>0?` · ${b.minutes} min`:''} · {b.counted?'counts toward scores':'not counted'}{b.hidden?<> · <b>{b.hidden===b.n?'all':b.hidden} hidden from chapter scores</b></>:''}</p>
   {b.why.length>0&&<p className="rr-why">{b.why.join(' · ')}</p>}
   <div className="rr-actions">
    {fast.length>0&&fast.length<shown&&(confirm===k+':fast'
     ?<button type="button" className="rr-danger" disabled={!!busy} onClick={()=>act(k,{action:'remove',user,book:k,chapters:fast,reason:'Rated seconds apart'},r=>setUndo({batch:r.batch,count:r.removed}))}>{busy===k?'Hiding…':`Confirm: hide ${fast.length}`}</button>
     :<button type="button" disabled={!!busy} onClick={()=>setConfirm(k+':fast')}>Hide {fast.length} fast {fast.length===1?'rating':'ratings'}</button>)}
    {shown>0&&(confirm===k+':all'
     ?<button type="button" className="rr-danger" disabled={!!busy} onClick={()=>act(k,{action:'remove',user,book:k,reason:b.why.join(', ')||'Removed by owner'},r=>setUndo({batch:r.batch,count:r.removed}))}>{busy===k?'Hiding…':`Confirm: hide all ${shown}`}</button>
     :<button type="button" disabled={!!busy} onClick={()=>setConfirm(k+':all')}>Hide {shown===b.n?'all ':''}{shown}{shown===b.n?'':' left'}</button>)}
    {confirm.startsWith(k+':')&&<button type="button" className="rr-link" onClick={()=>setConfirm('')}>Cancel</button>}
    <button type="button" className="rr-link" aria-expanded={open===k} onClick={()=>setOpen(open===k?'':k)}>{open===k?'Hide chapters':'See every chapter'}</button>
   </div>
   {open===k&&<ol className="rr-chapters">{[...b.ratings].sort((x,y)=>x.chapter-y.chapter).map(r=><li key={r.chapter} className={(isFast(r)?'fast':'')+(r.hidden?' hid':'')}><span>Ch {r.chapter}</span><Chip s={r.score}/><span className="rr-gap">{r.gap===null?'First rating':r.gap===0?'Quick-rate':`${r.gap}s after previous`}<small>{r.hidden?'Hidden from chapter scores · ':''}{r.others!==null?`Others: ${r.others.toFixed(1)}`:'No other ratings yet'}</small></span></li>)}</ol>}
  </li>})}</ul>
  {d.removed.length>0&&<details className="rr-removed"><summary>Hidden from chapter scores ({d.removed.reduce((s,r)=>s+r.count,0)})</summary><ul>{d.removed.map(r=><li key={r.batch}>{r.count} on {r.title} {r.batch&&<button type="button" className="rr-link" disabled={!!busy} onClick={()=>act('undo'+r.batch,{action:'undo',batch:r.batch},x=>setMsg(`${x.restored} ratings count toward chapters again.`))}>Show again</button>}</li>)}</ul></details>}
  {!d.user.owner&&<div className="rr-reader-actions">
   {warnOpen?<div className="rr-warn"><label>Warning the reader will see<textarea rows={5} maxLength={1000} value={warnText} onChange={e=>setWarnText(e.target.value)}/></label>
    <div className="rr-actions"><button type="button" className="p-primary" disabled={!!busy||!warnText.trim()} onClick={()=>act('warn',{action:'warn',user,message:warnText.trim(),summary},()=>{setWarnOpen(false);setMsg('Warning sent. They’ll see it next time they open the site.')})}>{busy==='warn'?'Sending…':'Send warning'}</button><button type="button" className="rr-link" onClick={()=>setWarnOpen(false)}>Cancel</button></div></div>
    :<button type="button" onClick={()=>setWarnOpen(true)}>Warn reader</button>}
   {!d.paused&&<span className="rr-pause">Pause account:{[1,7,30].map(n=><button key={n} type="button" disabled={!!busy} onClick={()=>confirm==='pause'+n?act('pause'+n,{action:'pause',user,days:n,reason:'Fake ratings.'},()=>setMsg(`Paused for ${n} ${n===1?'day':'days'}. They can’t rate or post until then.`)):setConfirm('pause'+n)}>{confirm==='pause'+n?`Confirm ${n}d`:`${n}d`}</button>)}</span>}
  </div>}
 </section>;
}

export function RatingWarning({warning,onAppeal}:{warning:{id:string;decision:string;created:string}|null|undefined;onAppeal:()=>void}){
 const key='cmz-warn-'+(warning?.id||''),[hidden,setHidden]=useState(true);
 useEffect(()=>{if(!warning)return;try{setHidden(!!localStorage.getItem(key))}catch{setHidden(false)}},[warning,key]);
 if(!warning||hidden)return null;
 return <div className="p-panel rr-banner" role="status"><b>A note from ChillyMZ about your ratings</b><p>{warning.decision}</p>
  <div className="rr-actions"><button type="button" onClick={()=>{try{localStorage.setItem(key,'1')}catch{}setHidden(true)}}>Got it</button><button type="button" className="rr-link" onClick={onAppeal}>Disagree? Appeal</button></div></div>;
}
