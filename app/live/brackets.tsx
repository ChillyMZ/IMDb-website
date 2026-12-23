"use client";
import {useEffect,useMemo,useState} from 'react';
import {Trophy,Crown,Sparkles,ArrowLeft,Share2} from 'lucide-react';
import {apiResponse} from './api-response';
import BookArt from './book-art';
import BookPicker from './book-picker';
import {scoreBand} from './score-bands';
import {saveFrame} from './frames';
import {NativeSelect} from '@/components/ui/native-select';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
type BookLite={id:string;title:string;author:string;cover:string;chapter_count:number;status:string};
type Summary={id:string;title:string;size:number;chapters:number[];creator:string;book:BookLite;entries:number;champion:number|null};
type Full=Summary&{averages:Record<string,number>;counts:Record<string,number>[];mine:number[]|null};
export type Member={number:number;since:string;founding:boolean;total:number;spotsLeft:number;claimed?:boolean}|null;

// Matches run round by round: indexes 0..n/2-1 are round one, then round two, and the last index is the final.
function rounds(size:number){const out:number[][]=[];let start=0,count=size/2;while(count>=1){out.push(Array.from({length:count},(_,i)=>start+i));start+=count;count/=2}return out}
function players(chapters:number[],picks:(number|null)[],match:number){const size=chapters.length;if(match<size/2)return [chapters[match*2],chapters[match*2+1]];let start=0,count=size/2,prev=0;while(match>=start+count){prev=start;start+=count;count/=2}const i=match-start;return [picks[prev+i*2]??null,picks[prev+i*2+1]??null]}
const roundName=(r:number,total:number)=>r===total-1?'Final':r===total-2?'Semifinals':r===total-3?'Quarterfinals':'Round of '+2**(total-r);

export function BracketRow({member,onOpen,onSignIn,refreshKey}:{member:boolean;onOpen:(id:string)=>void;onSignIn:()=>void;refreshKey?:number}){
 const [list,setList]=useState<Summary[]|null>(null),[create,setCreate]=useState(false);
 useEffect(()=>{let off=false;(async()=>{try{const r=await fetch('/api/brackets'),d=await apiResponse<{brackets:Summary[]}>(r);if(r.ok&&!off)setList(d.brackets)}catch{}})();return()=>{off=true}},[refreshKey]);
 if(!list)return null;
 return <section className="hx-row br-row" aria-labelledby="br-title"><div className="hx-head hx-head-action"><div><h2 id="br-title">Bracket fights</h2><p>Which chapter wins it all? Pick a winner in every match.</p></div><button type="button" className="br-start" onClick={()=>member?setCreate(true):onSignIn()}>Start a bracket</button></div>
  <ul className="hx-scroll br-cards">{list.map(b=><li key={b.id}><button type="button" onClick={()=>onOpen(b.id)}>
   <span className="br-card-top"><span className="br-card-art"><BookArt book={b.book as any}/></span><span className="br-card-champ"><Trophy size={18} aria-hidden="true"/><small>Champion</small><b>{b.champion?`Chapter ${b.champion}`:'Not decided'}</b></span></span>
   <b className="br-card-title">{b.title}</b><small>{b.size} chapters{b.entries>=5?` · ${b.entries} filled out`:''} · by {b.creator}</small></button></li>)}</ul>
  {create&&<CreateBracket onClose={()=>setCreate(false)} onCreated={id=>{setCreate(false);onOpen(id)}}/>}
 </section>;
}

function CreateBracket({onClose,onCreated}:{onClose:()=>void;onCreated:(id:string)=>void}){
 const [book,setBook]=useState(''),[size,setSize]=useState('8'),[title,setTitle]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const go=async()=>{setBusy(true);setError('');try{const r=await fetch('/api/brackets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create',book,size:Number(size),title})}),d=await apiResponse<{id:string;error?:string}>(r);if(!r.ok)throw Error(d.error||'Could not start the bracket.');onCreated(d.id)}catch(e){setError(e instanceof Error?e.message:'Could not start the bracket.')}finally{setBusy(false)}};
 return <Dialog open onOpenChange={v=>!v&&!busy&&onClose()}><DialogContent className="p-dialog"><DialogTitle>Start a bracket fight</DialogTitle><DialogDescription>We seed the book’s top-rated chapters, so the best chapters meet late. Everyone then picks their winners.</DialogDescription>
  <BookPicker value={book} onChange={setBook}/>
  <label>Size<NativeSelect value={size} onChange={e=>setSize(e.target.value)}><option value="8">8 chapters</option><option value="16">16 chapters</option></NativeSelect></label>
  <label>Title (optional)<input maxLength={80} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Best chapter of …"/></label>
  {error&&<p role="alert">{error}</p>}<button className="p-primary" disabled={busy||!book} onClick={go}>{busy?'Starting…':'Start bracket'}</button></DialogContent></Dialog>;
}

export function BracketPage({id,member,onSignIn,onBack,onOpenBook}:{id:string;member:boolean;onSignIn:()=>void;onBack:()=>void;onOpenBook:(id:string)=>void}){
 const [b,setB]=useState<Full|null>(null),[error,setError]=useState(''),[picks,setPicks]=useState<(number|null)[]>([]),[view,setView]=useState<'mine'|'community'>('mine'),[busy,setBusy]=useState(false),[saved,setSaved]=useState(false),[reload,setReload]=useState(0);
 useEffect(()=>{let off=false;(async()=>{try{const r=await fetch('/api/brackets?id='+encodeURIComponent(id),{cache:'no-store'}),d=await apiResponse<{bracket:Full;error?:string}>(r);if(!r.ok)throw Error(d.error||'Could not load the bracket.');if(off)return;setB(d.bracket);setPicks(d.bracket.mine||Array(d.bracket.size-1).fill(null));if(d.bracket.mine)setSaved(true);if(!member||d.bracket.mine)setView(d.bracket.mine?'mine':'community')}catch(e){if(!off)setError(e instanceof Error?e.message:'Could not load the bracket.')}})();return()=>{off=true}},[id,reload,member]);
 const rs=useMemo(()=>b?rounds(b.size):[],[b?.size]);
 if(error)return <div className="br-page"><button className="br-back" onClick={onBack}><ArrowLeft size={16}/> Back</button><p role="alert">{error}</p></div>;
 if(!b)return <div className="br-page"><p role="status">Loading bracket…</p></div>;
 const pick=(m:number,ch:number|null)=>{if(ch===null||!member)return;setSaved(false);setPicks(p=>{const next=[...p];const old=next[m];next[m]=ch;// a changed pick clears later picks that relied on the old winner
  if(old!==null&&old!==ch)for(let k=m+1;k<next.length;k++)if(next[k]===old)next[k]=null;return next})};
 const done=picks.every(p=>p!==null),filled=picks.filter(p=>p!==null).length;
 const submit=async()=>{setBusy(true);try{const r=await fetch('/api/brackets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'enter',id:b.id,picks})}),d=await apiResponse<{error?:string}>(r);if(!r.ok)throw Error(d.error||'Could not save.');setSaved(true);setReload(n=>n+1)}catch(e){setError(e instanceof Error?e.message:'Could not save.')}finally{setBusy(false)}};
 const share=async()=>{const url=location.origin+location.pathname+'?bracket='+b.id;try{if(navigator.share)await navigator.share({title:b.title,url});else{await navigator.clipboard.writeText(url)}}catch{}};
 const community=view==='community',myChamp=picks[picks.length-1];
 const cell=(m:number,ch:number|null,other:number|null)=>{if(ch===null)return <span className="br-slot empty">—</span>;const avg=b.averages[String(ch)],band=scoreBand(avg);const counts=b.counts[m]||{},total=Object.values(counts).reduce((t,n)=>t+n,0),pct=total?Math.round((counts[ch]||0)/total*100):null;const won=community?(total>0&&(counts[ch]||0)>=(other!==null?counts[other]||0:0)&&(counts[ch]||0)>0):picks[m]===ch;
  return <button type="button" className={'br-slot'+(won?' won':'')} disabled={community||!member} onClick={()=>pick(m,ch)} aria-pressed={!community?picks[m]===ch:undefined}><span className="br-ch">Ch {ch}</span>{avg!==undefined&&<span className="br-avg" style={{background:band?.color,color:band?.text}}>{avg.toFixed(1)}</span>}{community&&pct!==null&&<span className="br-pct">{pct}%</span>}</button>};
 return <div className="br-page">
  <button className="br-back" onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/> Back</button>
  <div className="br-head"><button type="button" className="br-head-art" onClick={()=>onOpenBook(b.book.id)} aria-label={'Open '+b.book.title}><BookArt book={b.book as any}/></button><div><p className="br-kicker">Bracket fight · {b.book.title}</p><h1>{b.title}</h1><p className="p-muted">{b.size} chapters{b.entries>=5?` · ${b.entries} filled out`:''} · by {b.creator}</p><div className="br-champ"><Crown size={18} aria-hidden="true"/>{community?<>Community champion: <b>{b.champion?`Chapter ${b.champion}`:'no picks yet'}</b></>:<>Your champion: <b>{myChamp?`Chapter ${myChamp}`:'pick your way to the final'}</b></>}</div></div></div>
  <div className="br-tabs" role="tablist"><button role="tab" aria-selected={!community} onClick={()=>member?setView('mine'):onSignIn()}>Your bracket</button><button role="tab" aria-selected={community} onClick={()=>setView('community')}>Community picks</button><button type="button" className="br-share" onClick={share}><Share2 size={15} aria-hidden="true"/> Share</button></div>
  {!member&&<div className="br-join"><Sparkles size={18} aria-hidden="true"/><p><b>Filling out brackets is for Inner Circle members.</b> It’s free. Join and pick your winners.</p><button className="p-primary" onClick={onSignIn}>Join free</button></div>}
  <p className="br-hint">{community?'Share of members who picked each chapter in each match.':'Tap the chapter you think wins each match. Scores are the readers’ chapter averages.'}</p>
  <div className="br-board" style={{gridTemplateColumns:`repeat(${rs.length},minmax(118px,1fr))`}}>{rs.map((ms,r)=><div className="br-round" key={r}><h3>{roundName(r,rs.length)}</h3><div className="br-matches">{ms.map(m=>{const [a,c]=players(b.chapters,community?topPicks(b):picks,m);return <div className="br-match" key={m}>{cell(m,a,c)}{cell(m,c,a)}</div>})}</div></div>)}</div>
  {!community&&member&&<div className="br-submit"><span>{filled} of {b.size-1} picks</span><button className="p-primary" disabled={!done||busy||saved} onClick={submit}>{saved?'Saved':busy?'Saving…':b.mine?'Update my bracket':'Lock in my bracket'}</button></div>}
 </div>;
}
// Community view: each later match shows the chapters most picked to win the matches that feed it.
function topPicks(b:Full){return (b.counts||[]).map(c=>{const top=Object.entries(c).sort((x,y)=>y[1]-x[1])[0];return top?Number(top[0]):null})}

export function InnerCircle({member,signedIn,onJoin,compact=false}:{compact?:boolean;member:Member;signedIn:boolean;onJoin:()=>void}){
 const perks=['VIP member number, for the first 100','2x XP on every chapter during early access','The exclusive VIP profile frame','Gold member mark on your profile and leaderboards','Fill out bracket fights and start your own','Keep your XP, level and streak on every device','Post, follow readers and invite friends'];
 if(member)return <section className="ic-card ic-in" aria-label="Inner Circle membership"><span className="ic-mark" aria-hidden="true">✦</span><div><p className="ic-kicker">ChillyMZ Inner Circle</p><h2>{member.founding?'VIP':'Member'} <span>#{member.number}</span></h2><p>Member since {new Date(member.since).toLocaleDateString(undefined,{month:'long',year:'numeric'})}.{member.founding&&member.spotsLeft>0?` ${member.spotsLeft} founding spots left. Invite a reader you rate.`:''}</p></div></section>;
 return <section className="ic-card" aria-labelledby="ic-title"><span className="ic-mark" aria-hidden="true">✦</span><p className="ic-kicker">Free membership</p><h2 id="ic-title">The ChillyMZ Inner Circle</h2><p className="ic-lead">For readers who take chapters seriously. The first 100 members keep a founding number for good.</p>{compact?<details className="ic-perks"><summary>What you get</summary><ul>{perks.map(p=><li key={p}>{p}</li>)}</ul></details>:<ul>{perks.map(p=><li key={p}>{p}</li>)}</ul>}<button className="ic-join" onClick={onJoin}>{signedIn?'Finish joining':'Join the Inner Circle'} →</button><p className="ic-fine">Free. No ads, ever.</p></section>;
}

// Gold crown in the header: the Early Access pass, "bought" for $0 before launch. Claiming it switches on the perks listed.
export function EarlyAccess({open,onClose,member,signedIn,onJoin,onClaimed}:{open:boolean;onClose:()=>void;member:Member;signedIn:boolean;onJoin:()=>void;onClaimed?:()=>void}){
 const [stage,setStage]=useState<'offer'|'paying'|'done'>('offer'),[error,setError]=useState('');
 useEffect(()=>{if(open){setStage('offer');setError('')}},[open]);
 const owned=!!member?.claimed&&stage!=='done';
 const perks:[string,string][]=[['2x XP','on every chapter you rate. XP earned before launch stays doubled.'],['VIP frame','an exclusive gold-winged frame only Early Access members can wear.'],['Early Access badge','a gold crown on your profile that later members can’t get.'],['Founding number','the first 100 members keep their number for good.'],['Every feature','bracket fights, chapter charts, streaks and everything we add next.']];
 async function buy(){if(!member){onJoin();return}setStage('paying');setError('');const wait=new Promise(r=>setTimeout(r,1100));try{const r=await fetch('/api/core',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'claim-early'})});const d=await apiResponse<{error?:string}>(r);if(!r.ok)throw Error(d.error||'Could not claim the pass.');await wait;setStage('done');onClaimed?.()}catch(e){setStage('offer');setError(e instanceof Error?e.message:'Could not claim the pass.')}}
 // The VIP frame goes into the reader's collection; they choose to put it on.
 async function wear(){saveFrame('founder');try{await fetch('/api/core',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'frame',frame:'founder'})})}catch{}onClaimed?.();onClose()}
 return <Dialog open={open} onOpenChange={v=>!v&&stage!=='paying'&&onClose()}><DialogContent className={'p-dialog ea-dialog'+(stage==='done'?' ea-done':'')}>
  {stage==='done'?<div className="ea-success" role="status">
    <div className="ea-burst" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{['--a' as any]:`${i*360/22}deg`,['--d' as any]:`${70+(i%4)*22}px`,['--t' as any]:`${(i%5)*40}ms`}}/>)}</div>
    <span className="ea-crown-big ea-pop" aria-hidden="true"><Crown size={34}/></span>
    <p className="ic-kicker">Purchase complete</p><DialogTitle>Early Access unlocked</DialogTitle>
    <DialogDescription>Welcome in, {member?.founding?'VIP':'member'} #{member?.number}.</DialogDescription>
    <div className="ea-receipt"><span>Early Access Pass</span><span><s>$4.99</s> $0.00</span></div>
    <ul className="ea-perks ea-perks-on">{perks.slice(0,3).map(([t],i)=><li key={t} style={{animationDelay:`${500+i*160}ms`}}><b>{t}</b> <span>{t==='VIP frame'?'is in your collection':'is on'}</span></li>)}</ul>
    <button className="ic-join" onClick={wear}>Put on the VIP frame</button>
    <button className="ea-later" onClick={onClose}>Not now · Start earning 2x XP</button>
   </div>:<>
  <span className="ea-crown-big" aria-hidden="true"><Crown size={34}/></span><p className="ic-kicker">Early access · pre-launch</p>
  <DialogTitle>{owned?'You own Early Access':'Early Access Pass'}</DialogTitle>
  <DialogDescription>{owned?`${member!.founding?'VIP':'Member'} #${member!.number}. Your perks are on.`:'ChillyMZ hasn’t launched yet. Readers who are here now get the pass free.'}</DialogDescription>
  {!owned&&<div className="ea-price"><s aria-label="was $4.99">$4.99</s><b>$0.00</b><span>Pre-launch only</span></div>}
  <ul className="ea-perks">{perks.map(([t,d])=><li key={t}><b>{t}</b> <span>{d}</span></li>)}</ul>
  {error&&<p role="alert" className="ea-error">{error}</p>}
  {owned?<button className="ic-join ea-owned" onClick={onClose}>✓ Owned · Back to reading</button>:<button className="ic-join" disabled={stage==='paying'} onClick={buy}>{stage==='paying'?<><span className="ea-spin" aria-hidden="true"/>Processing…</>:signedIn||member?'Get it for $0.00':'Create free account & get it for $0.00'}</button>}
  <p className="ic-fine">{owned?'Free. No ads, ever.':'No card needed. Nothing is charged. No ads, ever.'}</p></>}
 </DialogContent></Dialog>;
}
