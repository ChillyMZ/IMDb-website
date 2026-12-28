'use client';
// Book page: the series strip, and what readers say (mood, pace, where they stopped, content warnings).
import {useEffect,useState} from 'react';
import BookArt from './book-art';
import {trackEvent} from '../analytics-client';

export type Tags={moods:string[];pace:string|null;warnings:string[]};
export type Insights={taggers:number;moods:{mood:string;pct:number}[];pace:{pace:string;pct:number}|null;warnings:{warning:string;readers:number}[];quit:null|{readers:number;median:number;from:number;to:number;inRange:number};dnf:number};
type SeriesBook={id:string;title:string;author:string;chapter_count:number;cover:string;status:string;series?:string;series_no:number};

const MOODS=['adventurous','dark','emotional','funny','hopeful','inspiring','lighthearted','mysterious','reflective','romantic','sad','tense'];
const PACES=['slow','medium','fast'];
const WARNINGS=['violence','gore','death','war','abuse','sexual content','self-harm','suicide','addiction','animal death','torture','racism'];
const cap=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
const no=(n:number)=>Number.isInteger(n)?String(n):String(n).replace(/\.5$/,'.5');

export function SeriesStrip({current,series,finished,onOpen}:{current:string;series:SeriesBook[];finished:Set<string>;onOpen:(id:string)=>void}){
 if(series.length<2)return null;
 const me=series.find(b=>b.id===current),name=series[0].series||'';
 return <section className="p-panel series-strip" aria-labelledby="series-h">
  <span className="series-kicker">{me?`Book ${no(me.series_no)} of`:'Series'}</span>
  <h2 id="series-h">{name}</h2>
  <ol className="series-row">{series.map(b=><li key={b.id}><button type="button" className={b.id===current?'on':''} aria-current={b.id===current?'true':undefined} onClick={()=>{if(b.id!==current){trackEvent('click',{code:'series_open'});onOpen(b.id)}}}>
   <span className="series-cover"><BookArt book={b as any}/>{finished.has(b.id)&&<i aria-label="Finished">✓</i>}</span>
   <span className="series-no">Book {no(b.series_no)}</span><span className="series-title">{b.title}</span>
  </button></li>)}</ol>
 </section>;
}

export function ReaderSays({insights,mine,prompt,busy,onSave}:{insights:Insights|null;mine:Tags|null;prompt:boolean;busy:boolean;onSave:(t:Tags)=>Promise<boolean>}){
 const [edit,setEdit]=useState(false),[moods,setMoods]=useState<string[]>([]),[pace,setPace]=useState<string|null>(null),[warn,setWarn]=useState<string[]>([]),[saved,setSaved]=useState(false);
 useEffect(()=>{setMoods(mine?.moods||[]);setPace(mine?.pace||null);setWarn(mine?.warnings||[])},[mine?.moods?.join(),mine?.pace,mine?.warnings?.join()]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{if(prompt&&!mine)setEdit(true)},[prompt]);// eslint-disable-line react-hooks/exhaustive-deps
 const i=insights,has=!!i&&(i.moods.length>0||!!i.pace||!!i.quit||i.warnings.length>0);
 const toggle=(l:string[],x:string,max=99)=>l.includes(x)?l.filter(y=>y!==x):l.length>=max?l:[...l,x];
 async function save(){const ok=await onSave({moods,pace,warnings:warn});if(ok){setEdit(false);setSaved(true);trackEvent('click',{code:'tags_saved'})}}
 return <section className="p-panel reader-says" aria-labelledby="says-h">
  <h2 id="says-h">What readers say</h2>
  {has?<>
   {(i!.moods.length>0||i!.pace)&&<ul className="says-moods" aria-label="Mood and pace">{i!.moods.map(m=><li key={m.mood}>{cap(m.mood)} <b>{m.pct}%</b></li>)}{i!.pace&&<li className="says-pace">{cap(i!.pace.pace)}-paced <b>{i!.pace.pct}%</b></li>}</ul>}
   {i!.quit&&<p className="says-quit"><b>Where readers stopped:</b> {i!.quit.inRange} of the {i!.quit.readers} readers who didn’t finish stopped between chapters {i!.quit.from} and {i!.quit.to}.</p>}
   {i!.warnings.length>0&&<details className="says-warn"><summary>Content warnings from readers ({i!.warnings.length})</summary><ul>{i!.warnings.map(w=><li key={w.warning}>{cap(w.warning)} <span>· {w.readers} readers</span></li>)}</ul></details>}
   <p className="says-small">From {i!.taggers} {i!.taggers===1?'reader':'readers'} who tagged it{i!.dnf?` and ${i!.dnf} who didn’t finish`:''}.</p>
  </>:<p className="says-small">Once 3 readers tag this book, its mood and pace show here.</p>}
  {!edit&&<div className="says-mine">{mine&&(mine.moods.length||mine.pace||mine.warnings.length)?<p>Your tags: {[...mine.moods.map(cap),mine.pace?cap(mine.pace)+'-paced':''].filter(Boolean).join(', ')||'content warnings only'}</p>:null}
   <button type="button" className="says-edit" onClick={()=>setEdit(true)}>{mine?'Change your tags':'Tag this book'}</button>{saved&&<span className="says-saved" role="status">Saved</span>}</div>}
  {edit&&<div className="says-form">
   <fieldset><legend>How did it feel? Pick up to 3</legend><div className="says-chips">{MOODS.map(m=><button key={m} type="button" aria-pressed={moods.includes(m)} className={moods.includes(m)?'on':''} disabled={!moods.includes(m)&&moods.length>=3} onClick={()=>setMoods(toggle(moods,m,3))}>{cap(m)}</button>)}</div></fieldset>
   <fieldset><legend>Pace</legend><div className="says-chips">{PACES.map(p=><button key={p} type="button" aria-pressed={pace===p} className={pace===p?'on':''} onClick={()=>setPace(pace===p?null:p)}>{cap(p)}</button>)}</div></fieldset>
   <details className="says-warn-pick" open={warn.length>0}><summary>Content warnings (optional)</summary><div className="says-chips">{WARNINGS.map(w=><button key={w} type="button" aria-pressed={warn.includes(w)} className={warn.includes(w)?'on':''} onClick={()=>setWarn(toggle(warn,w))}>{cap(w)}</button>)}</div></details>
   <div className="says-actions"><button type="button" disabled={busy} onClick={()=>setEdit(false)}>Cancel</button><button type="button" className="p-primary" disabled={busy} onClick={save}>{busy?'Saving…':'Save my tags'}</button></div>
  </div>}
 </section>;
}
