"use client";
import {useState} from 'react';
import {Bell,BellRing} from 'lucide-react';
import {scoreBand} from './score-bands';
import {signIn} from './sign-in';
import BookArt from './book-art';
import type {CatalogueBook} from './catalogue';

export type Critic={off:boolean;score:number|null;verdict:string;release_at:string|null;released:boolean;scheduled:boolean;watching:boolean};
export type Upcoming=CatalogueBook&{release_at:string};

const past=(iso:string)=>new Date(iso).getTime()<=Date.now();
const day=(iso:string)=>new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(new Date(iso));
const dayTime=(iso:string)=>new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(iso));
const pad=(n:number)=>String(n).padStart(2,'0');
const localInput=(iso:string)=>{const d=new Date(iso);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`};

function Score({value}:{value:number}){const b=scoreBand(value);return <span className="cs-score" style={{background:b?.color,color:b?.text}}>{value.toFixed(1)}</span>}

// Movie-style score tiles at the top of a book: the critic (ChillyMZ) and the audience (readers). Tapping one switches the chapter grid.
export default function CriticTiles({critic,audience,readers,votes,cmzCount,cmzAvg,chapters,mode,onMode,admin,signedIn,onWatch,onSave,busy}:{critic:Critic|null;audience:number|null;readers:number;votes:number;cmzCount:number;cmzAvg:number|null;chapters:number;mode:string;onMode:(m:string)=>void;admin:boolean;signedIn:boolean;onWatch:(v:boolean)=>Promise<unknown>;onSave:(body:Record<string,unknown>)=>Promise<unknown>;busy:boolean}){
 const [watching,setWatching]=useState(!!critic?.watching);
 const canShowCritic=cmzCount>0;
 // Readers only see the critic tile once there is something in it: a score, a release date or chapters in progress.
 const off=!critic||critic.off||(!admin&&critic.score===null&&!(critic.scheduled&&critic.release_at)&&!canShowCritic);
 const watch=async()=>{if(!signedIn){signIn('signup','critic_watch',{title:'Get the critic score first',lead:'A free account lets us tell you the moment the score is out. Takes 20 seconds.'});return}const v=!watching;setWatching(v);try{await onWatch(v)}catch{setWatching(!v)}};
 const criticBody=()=>{
  if(!critic)return null;
  if(critic.score!==null)return <><Score value={critic.score}/>{critic.verdict&&<span className="cs-verdict">“{critic.verdict}”</span>}{admin&&critic.scheduled&&critic.release_at&&<span className="cs-sub">Only you see this until {dayTime(critic.release_at)}</span>}</>;
  if(critic.scheduled&&critic.release_at)return <><span className="cs-soon">{past(critic.release_at)?'Out soon':`Out ${day(critic.release_at)}`}</span><span className="cs-sub">{admin?'Add your score before then. Until you do, it won’t go out.':'The full review and chapter scores unlock then.'}</span></>;
  if(canShowCritic)return <><span className="cs-soon">In progress</span><span className="cs-sub">{cmzCount} of {chapters} chapters scored</span></>;
  return <><span className="cs-soon">Not reviewed yet</span></>;
 };
 return <div className="cs-wrap">
  <div className={'cs-tiles'+(off?' single':'')}>
   {!off&&<div className={'cs-tile'+(mode==='ChillyMZ'?' on':'')}>
    <button type="button" className="cs-main" disabled={!canShowCritic} aria-pressed={mode==='ChillyMZ'} onClick={()=>onMode('ChillyMZ')}>
     <span className="cs-label">Critic</span>{criticBody()}<span className="cs-by">ChillyMZ</span>
    </button>
    {critic!.scheduled&&!admin&&<button type="button" className={'cs-notify'+(watching?' on':'')} aria-pressed={watching} onClick={watch}>{watching?<BellRing size={15} aria-hidden="true"/>:<Bell size={15} aria-hidden="true"/>}{watching?'We’ll tell you':'Notify me'}</button>}
   </div>}
   <div className={'cs-tile'+(mode==='Community'?' on':'')}>
    <button type="button" className="cs-main" aria-pressed={mode==='Community'} onClick={()=>onMode('Community')}>
     <span className="cs-label">Audience</span>
     {audience!==null?<Score value={audience}/>:<span className="cs-soon">No ratings yet</span>}
     <span className="cs-sub">{readers>0?`${readers} ${readers===1?'reader':'readers'} · ${votes.toLocaleString()} ${votes===1?'rating':'ratings'}`:votes>0?`${votes.toLocaleString()} ${votes===1?'rating':'ratings'} · no score yet`:'Yours can be the first.'}</span>
    </button>
   </div>
  </div>
  {!off&&<p className="cs-hint">Tap a score to see its chapter-by-chapter ratings.</p>}
  {admin&&!off&&<CriticEditor key={(critic?.score??'')+(critic?.release_at||'')} critic={critic!} avg={cmzAvg} onSave={onSave} busy={busy}/>}
 </div>;
}

function CriticEditor({critic,avg,onSave,busy}:{critic:Critic;avg:number|null;onSave:(b:Record<string,unknown>)=>Promise<unknown>;busy:boolean}){
 const has=critic.score!==null||critic.scheduled;
 const [score,setScore]=useState(critic.score!==null?critic.score.toFixed(1):'');
 const [verdict,setVerdict]=useState(critic.verdict||'');
 const [when,setWhen]=useState<'now'|'later'>(critic.scheduled?'later':'now');
 const [at,setAt]=useState(critic.release_at&&critic.scheduled?localInput(critic.release_at):'');
 const blank=score.trim()==='',n=Number(score),valid=(blank?when==='later':Number.isFinite(n)&&n>=0&&n<=10)&&(when==='now'||(!!at&&new Date(at).getTime()>Date.now()));
 return <details className="cs-edit"><summary>{has?'Edit your critic score':'Set your critic score'}</summary>
  <div className="live-form">
   <label>Score (0 to 10)<input type="number" inputMode="decimal" min={0} max={10} step={0.1} value={score} onChange={e=>setScore(e.target.value)}/></label>{avg!==null&&<button type="button" className="cs-avg" onClick={()=>setScore(avg.toFixed(1))}>Use my chapter average ({avg.toFixed(2)})</button>}
   <label>Verdict <small>(optional, {280-verdict.length} left)</small><textarea maxLength={280} value={verdict} onChange={e=>setVerdict(e.target.value)} placeholder="One or two lines readers see under the score"/></label>
   <fieldset className="cs-when"><legend>Release</legend>
    <label><input type="radio" name="cs-when" checked={when==='now'} onChange={()=>setWhen('now')}/>Publish now</label>
    <label><input type="radio" name="cs-when" checked={when==='later'} onChange={()=>setWhen('later')}/>Schedule</label>
    {when==='later'&&<input type="datetime-local" aria-label="Release date and time" value={at} onChange={e=>setAt(e.target.value)}/>}
   </fieldset>
   <p className="cs-note">{when==='later'?(blank?'You can leave the score blank for now and add it before the date. Readers see the date and can tap Notify me. Your chapter scores stay hidden until it’s out.':'Readers see the date and can tap Notify me. Your chapter scores stay hidden until it’s out.'):'Readers see it straight away, and anyone who tapped Notify me gets told.'}</p>
   <div className="p-row"><button className="p-primary" disabled={busy||!valid} onClick={()=>onSave({score:blank?null:n,verdict,release_at:when==='later'?new Date(at).toISOString():null})}>{when==='later'?(blank?'Set release date':'Schedule critic score'):'Publish critic score'}</button>{has&&<button disabled={busy} onClick={()=>{if(confirm('Remove the critic score from this book? Readers stop seeing it.'))onSave({remove:true})}}>Remove</button>}</div>
  </div>
 </details>;
}

// Home row: critic scores with a release date still ahead.
export function UpcomingCritic({items,onOpen}:{items:Upcoming[];onOpen:(b:CatalogueBook)=>void}){
 if(!items.length)return null;
 return <section className="hx-row" aria-labelledby="hx-critic"><div className="hx-head"><h2 id="hx-critic">Critic scores coming soon</h2><p>Open one and tap Notify me to hear the moment it’s out.</p></div>
  <ul className="hx-scroll hx-upcoming">{items.map(b=><li key={b.id}><button type="button" onClick={()=>onOpen(b)}><span className="hx-cover"><BookArt book={b}/></span><b>{b.title}</b><small>{past(b.release_at)?'Out soon':`Out ${day(b.release_at)}`}</small></button></li>)}</ul></section>;
}
