"use client";
import {useMemo,useState} from 'react';
import {Users,UsersRound,Megaphone,BookCheck,Compass,Flame,PenLine,Sunrise,Rocket,Crown,BookOpen,BookMarked,Trophy,Footprints,Library,Zap,CalendarCheck,Star} from 'lucide-react';
import {scoreBand} from './score-bands';
import {nextUnrated} from './reading-links';
import {readerStats,type Badge,type MineRating,type Progress,type StatsBook,type StatsEntry} from './stats';
import {shareStatsCard} from './stats-card';

type Props={name:string;progress?:Progress|null;mine:MineRating[];books:StatsBook[];onOpen:(book:string,chapter:number)=>void;onBrowse:()=>void};

const Score=({value}:{value:number})=>{const b=scoreBand(value);return <span className="rs-score" style={{background:b?.color,color:b?.text}}>{value.toFixed(1)}</span>};

// Level bar: progress within the current level, plus how much of today's XP allowance is used.
export const Level=({p,boost=false}:{p:Progress;boost?:boolean})=><div className="rs-level">
 <div className="rs-level-top"><span className="rs-level-badge">Level {p.level}</span><b>{p.xp} XP</b><span className="rs-sub">{p.nextXp-p.xp} XP to Level {p.level+1}</span></div>
 <progress value={p.xp-p.levelXp} max={p.nextXp-p.levelXp} aria-label={`Level ${p.level} progress`}/>
 <small>Today: {p.ratingsToday} of {p.ratingCap} chapters earning XP · {boost?<><b className="rs-boost">200 XP per chapter (2x early access)</b></>:'100 XP per chapter'}, 500 for finishing a book</small>
</div>;

// Badge shelf: earned badges first; locked ones show progress, untracked ones say "Coming soon".
const badgeIcons={recruiter:Users,'book-club':UsersRound,ambassador:Megaphone,'warming-up':Sunrise,unstoppable:Rocket,legend:Crown,'first-page':BookOpen,regular:BookMarked,century:Trophy,explorer:Footprints,bookworm:Library,marathon:Zap,'on-a-roll':CalendarCheck,'perfect-ten':Star,finisher:BookCheck,pioneer:Compass,'hot-take':Flame,critic:PenLine};
export const BadgeIcon=({id,size=16}:{id:Badge['id'];size?:number})=>{const Icon=badgeIcons[id];return <Icon size={size} strokeWidth={2} aria-hidden="true"/>};
// Badges the site can't work out yet (earned:null, waiting on the server update) are hidden rather than shown as "coming soon".
export const Badges=({list:all,equipped,onEquip}:{list:Badge[];equipped?:string;onEquip?:(id:string)=>void})=>{const list=all.filter(b=>b.earned!==null);return <article className="p-panel"><h2>Badges <span className="rs-sub rs-inline">{list.filter(b=>b.earned).length} of {list.length} earned</span></h2><ul className="rs-badges">{[...list].sort((a,b)=>Number(!!b.earned)-Number(!!a.earned)).map(b=><li key={b.id} className={b.earned?'earned':b.earned===null?'soon':'locked'}>
 <span className="rs-badge-icon" aria-hidden="true"><BadgeIcon id={b.id} size={22}/></span>
 <span><span className="rs-name">{b.name}{!!b.xp&&<span className="rs-badge-xp">+{b.xp.toLocaleString()} XP</span>}</span><span className="rs-sub">{b.description}</span>
 {b.earned?<><span className="rs-badge-detail">Earned{b.detail?' · '+b.detail:''}</span>{onEquip&&<button type="button" className={'rs-equip'+(equipped===b.id?' on':'')} aria-pressed={equipped===b.id} onClick={()=>onEquip(equipped===b.id?'':b.id)}>{equipped===b.id?'Equipped · Remove':'Equip'}</button>}</>:b.earned===null?<span className="rs-badge-detail">Coming soon</span>:b.need>1&&<><progress value={b.have} max={b.need} aria-label={`${b.name} progress`}/><span className="rs-badge-detail">{b.detail||`${b.have} of ${b.need}`}</span></>}</span>
</li>)}</ul></article>};

export default function ReaderStats({name,progress,mine,books,onOpen,onBrowse}:Props){
 const s=useMemo(()=>readerStats(mine,books),[mine,books]);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[showAll,setShowAll]=useState(false);
 const canShare=typeof navigator!=='undefined'&&typeof navigator.share==='function';
 const chapterRow=(r:StatsEntry,extra?:string)=><button type="button" className="rs-chapter" onClick={()=>onOpen(r.book,r.chapter)}><Score value={r.score}/><span><span className="rs-name">{r.title}</span><span className="rs-sub">Chapter {r.chapter}{extra?' · '+extra:''}</span></span></button>;
 async function card(preferShare:boolean){
  setBusy(true);setMessage('');
  try{const how=await shareStatsCard(name,s,preferShare);setMessage(how==='shared'?'Stats card shared.':'Stats card downloaded. Post it anywhere!')}
  catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setMessage(e instanceof Error?e.message:'Could not create the image.')}
  finally{setBusy(false)}
 }
 if(!s.total)return <section className="reader-stats"><div className="rs-head"><div><h1>Reading stats</h1></div></div><div className="p-panel"><p>Rate your first chapter and your reading stats will appear here: favourite chapters, harshest takes, streaks and a card you can share.</p><button className="p-primary" onClick={onBrowse}>Find a book to rate</button></div></section>;
 const recent=showAll?s.recent:s.recent.slice(0,15);
 const bookList=<article className="p-panel rs-reading"><h2>Your books</h2>{s.progress.map(p=>{const next=nextUnrated(p.book.chapter_count,mine.filter(r=>r.book===p.book.id));return <button type="button" key={p.book.id} className="rs-book" onClick={()=>onOpen(p.book.id,next)}><span className="rs-name">{p.book.title}</span><span className="rs-sub">{p.finished?'Finished · ':''}{p.rated} / {p.book.chapter_count} chapters · avg {p.average.toFixed(1)}</span><progress value={p.rated} max={p.book.chapter_count}/>{next>0&&<span className="rs-next">Continue · Chapter {next}</span>}</button>})}</article>;
 return <section className="reader-stats rs-layout">
  <div className="rs-head">
   <div><h1>Reading stats</h1><p className="rs-sub">{name||'Reader'}</p></div>
   <div className="rs-actions">
    {canShare&&<button className="p-primary" disabled={busy} onClick={()=>card(true)}>Share stats card</button>}
    <button className={canShare?'':'p-primary'} disabled={busy} onClick={()=>card(false)}>{busy?'Creating image…':'Download stats card'}</button>
   </div>
  </div>
  {message&&<p role="status" className="rs-message">{message}</p>}
  <dl className="rs-summary">
   <div><dt>Chapters rated</dt><dd>{s.total}</dd></div>
   <div><dt>Books</dt><dd>{s.books}{s.finished>0&&<small> · {s.finished} finished</small>}</dd></div>
   <div><dt>Average score</dt><dd>{s.average?.toFixed(2)??'—'}</dd></div>
   <div><dt>Day streak</dt><dd>{s.current}<small> · best {s.best}</small></dd></div>
  </dl>
  <div className="rs-columns">
   <div className="rs-main">
    {bookList}
    <article className="p-panel"><h2>Diary</h2><ol className="rs-list">{recent.map(r=><li key={r.book+r.chapter}>{chapterRow(r,new Date(r.date).toLocaleDateString())}</li>)}</ol>{s.recent.length>15&&<button type="button" onClick={()=>setShowAll(v=>!v)}>{showAll?'Show fewer':'Show all '+s.recent.length+' ratings'}</button>}</article>
   </div>
   <aside className="rs-side">
    {progress&&<article className="p-panel rs-level-panel"><h2>Your level</h2><Level p={progress}/></article>}
    <article className="p-panel"><h2>Favourite chapters</h2><ol className="rs-list">{s.favourites.map(r=><li key={r.book+r.chapter}>{chapterRow(r)}</li>)}</ol>
     {s.harshest&&<><h3 className="rs-subhead">Harshest take</h3>{chapterRow(s.harshest)}</>}</article>
    <article className="p-panel"><h2>Your score mix</h2>
     <div className="rs-mix" role="img" aria-label={s.bands.filter(b=>b.count).map(b=>b.label+': '+b.count).join(', ')}>{s.bands.filter(b=>b.count).map(b=><i key={b.min} style={{flexGrow:b.count,background:b.color}}/>)}</div>
     <ul className="rs-legend">{s.bands.map(b=><li key={b.min}><i style={{background:b.color}}/>{b.label}<b>{b.count}</b></li>)}</ul>
    </article>
   </aside>
  </div>
 </section>;
}
