"use client";
import {useEffect,useState} from 'react';
import {apiResponse} from './api-response';
import BookArt from './book-art';
import Avatar from './avatar';
import {scoreBand} from './score-bands';
import {signIn} from './sign-in';
import type {CatalogueBook} from './catalogue';

type Item={id:string;type:'rated'|'finished'|'review'|'post'|'goal';at:string;user:string;book?:string;chapter?:number;count?:number;avg?:number;text?:string;target?:string;spoiler?:boolean};
type Similar={id:string;name:string;shared:number;agree:number};
type Feed={items:Item[];people:Record<string,{id:string;name:string}>;books:Record<string,CatalogueBook>;similar:Similar[];scope:string;following:number|null};

const ago=(iso:string)=>{const m=Math.round((Date.now()-new Date(iso).getTime())/60000);if(m<60)return `${Math.max(1,m)}m`;const h=Math.round(m/60);if(h<24)return `${h}h`;const d=Math.round(h/24);return d<7?`${d}d`:new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(new Date(iso))};

export default function ActivityFeed({signedIn,onOpenReader,onOpenBook,onOpenCommunity}:{signedIn:boolean;onOpenReader:(id:string)=>void;onOpenBook:(b:CatalogueBook,chapter?:number)=>void;onOpenCommunity:()=>void}){
 const [scope,setScope]=useState<'everyone'|'following'>('everyone'),[d,setD]=useState<Feed|null>(null),[err,setErr]=useState('');
 useEffect(()=>{let off=false;setD(null);setErr('');fetch('/api/feed?scope='+scope).then(async r=>{const j=await apiResponse<Feed>(r);if(!r.ok)throw Error((j as any).error);if(!off)setD(j)}).catch(e=>!off&&setErr(e instanceof Error?e.message:'Could not load activity.'));return()=>{off=true}},[scope]);
 const line=(i:Item)=>{const b=i.book?d!.books[i.book]:undefined,t=b?<b>{b.title}</b>:null;switch(i.type){
  case 'rated':return <>rated {i.count===1?`chapter`:`${i.count} chapters`} of {t}{i.avg!==undefined&&<span className="af-score" style={{background:scoreBand(i.avg)?.color,color:scoreBand(i.avg)?.text}}>{i.avg.toFixed(1)}</span>}</>;
  case 'finished':return <>finished {t}</>;
  case 'review':return <>reviewed chapter {i.chapter} of {t}</>;
  case 'post':return <>started a discussion{t?<> about {t}</>:null}: “{i.text}”</>;
  case 'goal':return <>set a goal of {i.count} books for {i.text}</>;
 }};
 return <section className="activity">
  <div className="ideas-head"><h1>Activity</h1><p>What readers on ChillyMZ are rating, finishing and talking about.</p></div>
  <div className="ideas-filters" role="group" aria-label="Whose activity"><button aria-pressed={scope==='everyone'} className={scope==='everyone'?'on':''} onClick={()=>setScope('everyone')}>Everyone</button><button aria-pressed={scope==='following'} className={scope==='following'?'on':''} onClick={()=>signedIn?setScope('following'):signIn('signup','feed_following',{title:'Follow readers you like',lead:'A free account lets you follow readers and see what they rate. Takes 20 seconds.'})}>Following</button></div>
  {err&&<p role="alert">{err}</p>}
  {!d&&!err&&<p className="ideas-empty">Loading…</p>}
  {d&&d.similar.length>0&&<section className="af-similar" aria-labelledby="af-sim"><h2 id="af-sim">Readers like you</h2><p className="ideas-empty">They rate the books you’ve read the way you do.</p><ul className="hx-scroll">{d.similar.map(s=><li key={s.id}><button type="button" onClick={()=>onOpenReader(s.id)}><Avatar name={s.name} size="md"/><b>{s.name}</b><small>{s.agree}% match · {s.shared} {s.shared===1?'book':'books'}</small></button></li>)}</ul></section>}
  {d&&!d.items.length&&<p className="ideas-empty">{scope==='following'?(d.following===0?'You’re not following anyone yet. Open a reader’s profile and tap Follow, or start with the readers above.':'The readers you follow haven’t done anything in the last 30 days.'):'Nothing yet this month.'}</p>}
  {d&&d.items.length>0&&<ol className="af-list">{d.items.map(i=>{const b=i.book?d.books[i.book]:undefined,who=d.people[i.user]?.name||'Reader';return <li key={i.id} className="af-item">
   <button type="button" className="af-who" onClick={()=>onOpenReader(i.user)} aria-label={`Open ${who}’s profile`}><Avatar name={who} size="sm"/></button>
   <div className="af-body"><p><button type="button" className="af-name" onClick={()=>onOpenReader(i.user)}>{who}</button> {line(i)} <span className="af-time">· {ago(i.at)}</span></p>
    {i.type==='review'&&(i.spoiler?<p className="af-quote muted">Contains spoilers. Open the chapter to read it.</p>:i.text&&<p className="af-quote">“{i.text}{i.text.length>=220?'…':''}”</p>)}
    {(b||i.type==='post')&&<button type="button" className="af-open" onClick={()=>i.type==='post'&&!b?onOpenCommunity():b&&onOpenBook(b,i.type==='review'?i.chapter:undefined)}>{i.type==='post'&&!b?'Open discussions':i.type==='review'?`Open chapter ${i.chapter}`:'Open the book'}</button>}
   </div>
   {b&&<button type="button" className="af-cover" tabIndex={-1} aria-hidden="true" onClick={()=>onOpenBook(b)}><BookArt book={b}/></button>}
  </li>})}</ol>}
 </section>;
}
