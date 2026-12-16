'use client';
// Yearly reading goal: books finished per calendar year. A book counts when the reader marks it
// finished, or when they've rated every chapter, whichever comes first.
import {useEffect,useMemo,useState} from 'react';

export type Goal={year:number;target:number};
export type Finished={book:string;finished:string};
type Rating={book:string;chapter:number;score:number;date:string};
type Book={id:string;title:string;author:string;chapter_count:number;status?:string};
export type Done={book:Book;date:string;marked:boolean};

// Every finished book with the date it was finished.
export function finishedBooks(mine:Rating[],books:Book[],finished:Finished[]=[]):Done[]{
 const byId=new Map(books.map(b=>[b.id,b])),out=new Map<string,Done>();
 for(const f of finished){const b=byId.get(f.book);if(b)out.set(b.id,{book:b,date:f.finished,marked:true})}
 const seen=new Map<string,{ch:Set<number>;last:string}>();
 for(const r of mine){const x=seen.get(r.book)||{ch:new Set<number>(),last:''};x.ch.add(r.chapter);if(r.date>x.last)x.last=r.date;seen.set(r.book,x)}
 for(const [id,x] of seen){const b=byId.get(id);if(b&&!out.has(id)&&b.chapter_count>0&&x.ch.size>=b.chapter_count)out.set(id,{book:b,date:x.last,marked:false})}
 return [...out.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
export const finishedIn=(list:Done[],year:number)=>list.filter(d=>new Date(d.date).getFullYear()===year);

// Which years get a goal card: this year once a goal is set, and next year during December.
export function goalYears(goals:Goal[],now=new Date()){
 const y=now.getFullYear(),out:number[]=[];
 if(goals.some(g=>g.year===y)||now.getMonth()<11)out.push(y);
 if(now.getMonth()===11)out.push(y+1);
 return out;
}

const PRESETS=[12,25,50,75,100];
const MILESTONES=[25,50,75,100];

export function GoalCard({year,goal,done,onSave}:{year:number;goal?:Goal;done:Done[];onSave:(target:number|null)=>Promise<boolean>}){
 const [editing,setEditing]=useState(!goal),[pick,setPick]=useState(goal?.target||25),[custom,setCustom]=useState(''),[busy,setBusy]=useState(false),[cheer,setCheer]=useState(0);
 useEffect(()=>{setEditing(!goal);if(goal)setPick(goal.target)},[goal?.target]);// eslint-disable-line react-hooks/exhaustive-deps
 const count=done.length,target=goal?.target||0,pct=target?Math.min(100,Math.round(count/target*100)):0;
 const now=new Date(),future=now.getFullYear()<year;
 // Pace: where they'd be today if they read evenly through the year.
 const pace=useMemo(()=>{if(!target||future||now.getFullYear()>year)return '';const start=new Date(year,0,1).getTime(),end=new Date(year+1,0,1).getTime(),due=target*(now.getTime()-start)/(end-start),diff=count-Math.floor(due);return count>=target?'':diff>=0?'On pace':`${-diff} ${-diff===1?'book':'books'} behind pace`},[target,count,year]);// eslint-disable-line react-hooks/exhaustive-deps
 // Celebrate 25, 50, 75 and 100% once each, on this device.
 useEffect(()=>{if(!target)return;const key='cmz-goal-m-'+year,hit=MILESTONES.filter(m=>pct>=m).pop()||0;let seen=0;try{seen=Number(localStorage.getItem(key)||0)}catch{}if(hit>seen){setCheer(hit);try{localStorage.setItem(key,String(hit))}catch{}}},[pct,target,year]);
 const value=custom?Number(custom):pick,valid=Number.isInteger(value)&&value>=1&&value<=1000;
 async function save(t:number|null){setBusy(true);const ok=await onSave(t);setBusy(false);if(ok)setEditing(false)}
 if(editing||!goal)return <section className="p-panel goal-card" aria-labelledby={'goal-h-'+year}>
  <span className="goal-kicker">{year} reading goal</span>
  <h2 id={'goal-h-'+year}>How many books in {year}?</h2>
  <div className="goal-presets" role="group" aria-label="Goal">{PRESETS.map(n=><button key={n} type="button" aria-pressed={!custom&&pick===n} className={!custom&&pick===n?'on':''} onClick={()=>{setPick(n);setCustom('')}}>{n}</button>)}</div>
  <label className="goal-custom">Or your own number<input type="number" inputMode="numeric" min={1} max={1000} placeholder="30" value={custom} onChange={e=>setCustom(e.target.value.replace(/\D/g,'').slice(0,4))}/></label>
  <p className="goal-note">Finishing a book counts, even if you didn’t rate every chapter.</p>
  <div className="goal-actions">{goal&&<button type="button" disabled={busy} onClick={()=>{setEditing(false);setCustom('')}}>Cancel</button>}<button type="button" className="p-primary" disabled={busy||!valid} onClick={()=>save(value)}>{busy?'Saving…':`Set my goal: ${valid?value:'…'} books`}</button></div>
  {goal&&<button type="button" className="goal-remove" disabled={busy} onClick={()=>save(null)}>Remove my {year} goal</button>}
 </section>;
 return <section className="p-panel goal-card" aria-labelledby={'goal-h-'+year}>
  <span className="goal-kicker">{year} reading goal</span>
  <h2 id={'goal-h-'+year}><b>{count}</b> of {target} books</h2>
  <div className="goal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(count,target)} aria-label={`${count} of ${target} books`}><span style={{transform:`scaleX(${pct/100})`}}/></div>
  <p className="goal-meta">{future?'Starts 1 January. Books you finish from then count.':count>=target?`Goal complete. ${count} ${count===1?'book':'books'} in ${year}.`:`${pct}%${pace?' · '+pace:''}`}</p>
  {cheer>0&&<p className="goal-cheer" role="status">{cheer===100?`You hit your ${year} goal.`:`${cheer}% of your ${year} goal done.`}</p>}
  {done.length>0&&<ol className="goal-books">{done.slice(0,6).map(d=><li key={d.book.id}><b>{d.book.title}</b><span>{new Date(d.date).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span></li>)}{done.length>6&&<li className="goal-more">+{done.length-6} more</li>}</ol>}
  {!future&&!done.length&&<p className="goal-note">Mark a book finished on its page, or rate every chapter, and it shows up here.</p>}
  <button type="button" className="goal-change" onClick={()=>setEditing(true)}>Change goal</button>
 </section>;
}

// Book page: mark the book finished (counts toward the reader's goal).
export function FinishToggle({on,busy,onToggle}:{on:boolean;busy:boolean;onToggle:()=>void}){
 return <button type="button" className={'reading-toggle'+(on?' on':'')} aria-pressed={on} disabled={busy} onClick={onToggle}>{on?'Marked finished · Undo':'Finished this book? Mark it finished'}</button>;
}
