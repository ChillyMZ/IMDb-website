'use client';
// Annual recap ("your year in chapters"): shown from 1 December to 31 January for the year
// that's ending. Built from the reader's own ratings; shareable as a story image.
import {useMemo,useState} from 'react';
import {scoreBand} from './score-bands';
import {shareStory} from './story-card';
import {finishedBooks,finishedIn,type Finished} from './reading-goal';

type Rating={book:string;chapter:number;score:number;date:string};
type Book={id:string;title:string;author:string;chapter_count:number;status?:string};
export type YearRecap={year:number;chapters:number;books:number;finished:number;average?:number;cinema:number;streak:number;
 favBook?:{title:string;author:string;average:number;chapters:number};favAuthor?:{name:string;chapters:number};
 best?:{title:string;chapter:number;score:number};month?:{name:string;chapters:number}};

// Recap year for a date: December shows this year, January shows last year, otherwise none.
export function recapYear(now=new Date()){const m=now.getMonth();return m===11?now.getFullYear():m===0?now.getFullYear()-1:null}

const dayKey=(iso:string)=>{const d=new Date(iso);return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`};
export function yearRecapFor(mine:Rating[],books:Book[],finished:Finished[],year:number):YearRecap{
 const rs=mine.filter(r=>new Date(r.date).getFullYear()===year),byId=new Map(books.map(b=>[b.id,b]));
 const per=new Map<string,Rating[]>();for(const r of rs)per.set(r.book,[...(per.get(r.book)||[]),r]);
 // Favourite book: highest average with at least 3 chapters rated this year.
 let favBook:YearRecap['favBook'];for(const [id,list] of per){const b=byId.get(id);if(!b||list.length<3)continue;const avg=list.reduce((s,r)=>s+r.score,0)/list.length;if(!favBook||avg>favBook.average||(avg===favBook.average&&list.length>favBook.chapters))favBook={title:b.title,author:b.author,average:avg,chapters:list.length}}
 const authors=new Map<string,number>();for(const r of rs){const a=byId.get(r.book)?.author;if(a)authors.set(a,(authors.get(a)||0)+1)}
 const topA=[...authors].sort((a,b)=>b[1]-a[1])[0];
 const top=[...rs].sort((a,b)=>b.score-a.score||a.date.localeCompare(b.date))[0],tb=top&&byId.get(top.book);
 const months=new Array(12).fill(0);for(const r of rs)months[new Date(r.date).getMonth()]++;const mi=months.indexOf(Math.max(...months));
 const days=[...new Set(rs.map(r=>dayKey(r.date)))].map(k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m,d).getTime()}).sort((a,b)=>a-b);
 let streak=0,run=0;for(let i=0;i<days.length;i++){run=i&&Math.round((days[i]-days[i-1])/86400000)===1?run+1:1;streak=Math.max(streak,run)}
 return {year,chapters:rs.length,books:per.size,finished:finishedIn(finishedBooks(mine,books,finished),year).length,
  average:rs.length?rs.reduce((s,r)=>s+r.score,0)/rs.length:undefined,cinema:rs.filter(r=>r.score>=9.7).length,streak,favBook,
  favAuthor:topA&&{name:topA[0],chapters:topA[1]},best:top&&tb?{title:tb.title,chapter:top.chapter,score:top.score}:undefined,
  month:rs.length?{name:new Date(year,mi,1).toLocaleDateString(undefined,{month:'long'}),chapters:months[mi]}:undefined};
}

async function recapImage(r:YearRecap,name:string):Promise<File>{
 const W=1080,H=1920,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');if(!c)throw Error('Image export is unavailable.');
 const paper='#f6f2ea',card='#fffdf8',ink='#1c1a17',muted='#6e675d',teal='#2f6f78',line='#cfc6b6',serif='"Newsreader", Georgia, serif',sans='-apple-system, "Segoe UI", Roboto, Arial, sans-serif';
 const t=(s:string,x:number,y:number,font:string,color=ink,align:CanvasTextAlign='left')=>{c.font=font;c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y)};
 const fit=(s:string,font:string,max:number)=>{c.font=font;let v=s;while(c.measureText(v).width>max&&v.length>3)v=v.slice(0,-2);return v===s?s:v+'…'};
 const box=(x:number,y:number,w:number,h:number,color:string,rad=20)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,rad);c.fill()};
 c.fillStyle=paper;c.fillRect(0,0,W,H);
 t('ChillyMZ',80,150,`600 64px ${serif}`);t(`${r.year} RECAP`,W-80,145,`700 26px ${sans}`,teal,'right');box(80,190,W-160,3,line,0);
 t(`${name?name+'’s':'My'} ${r.year}`,80,320,`500 96px ${serif}`);t('in chapters',80,390,`400 44px ${serif}`,muted);
 const stat=(x:number,y:number,big:string,small:string)=>{box(x,y,430,230,card);let size=104;c.font=`800 ${size}px ${sans}`;while(c.measureText(big).width>350&&size>50){size-=6;c.font=`800 ${size}px ${sans}`}t(big,x+40,y+135,`800 ${size}px ${sans}`);t(small,x+40,y+192,`500 32px ${sans}`,muted)};
 stat(80,450,r.chapters.toLocaleString(),r.chapters===1?'chapter rated':'chapters rated');stat(570,450,String(r.finished),r.finished===1?'book finished':'books finished');
 stat(80,710,r.average!==undefined?r.average.toFixed(1):'–','average score');stat(570,710,String(r.streak),r.streak===1?'day best streak':'day best streak');
 let y=980;
 if(r.best){const b=scoreBand(r.best.score);box(80,y,W-160,250,card);t('TOP CHAPTER',120,y+62,`700 28px ${sans}`,teal);t(`Chapter ${r.best.chapter}`,120,y+136,`600 56px ${serif}`);t(fit(r.best.title,`400 36px ${serif}`,600),120,y+192,`400 36px ${serif}`,muted);
  box(W-300,y+35,180,180,b?.color||'#ccc',20);t(r.best.score.toFixed(1),W-210,y+150,`800 68px ${sans}`,b?.text||ink,'center');y+=280}
 if(r.favBook){box(80,y,W-160,210,card);t('FAVOURITE BOOK',120,y+62,`700 28px ${sans}`,teal);t(fit(r.favBook.title,`600 50px ${serif}`,820),120,y+128,`600 50px ${serif}`);t(`${r.favBook.average.toFixed(1)} average over ${r.favBook.chapters} chapters`,120,y+180,`400 32px ${sans}`,muted);y+=240}
 const lines=[r.favAuthor&&`Most-read author: ${r.favAuthor.name}`,r.month&&`Busiest month: ${r.month.name} (${r.month.chapters} chapters)`].filter(Boolean) as string[];
 lines.forEach((s,i)=>t(fit(s,`500 34px ${sans}`,W-160),W/2,y+50+i*56,`500 34px ${sans}`,muted,'center'));
 box(80,1660,W-160,2,line,0);t('Rate every chapter with me',W/2,1750,`500 52px ${serif}`,ink,'center');t('chillymz.github.io/IMDb-website',W/2,1815,`600 30px ${sans}`,teal,'center');
 const blob=await new Promise<Blob>((ok,no)=>cv.toBlob(b=>b?ok(b):no(Error('Could not create the image.')),'image/png'));
 return new File([blob],`chillymz-${r.year}.png`,{type:'image/png'});
}

export function YearRecapCard({mine,books,finished,name,year}:{mine:Rating[];books:Book[];finished:Finished[];name:string;year:number}){
 const r=useMemo(()=>yearRecapFor(mine,books,finished,year),[mine,books,finished,year]);
 const [busy,setBusy]=useState(false),[msg,setMsg]=useState('');
 if(!r.chapters)return null;
 async function share(){setBusy(true);setMsg('');try{const how=await shareStory(await recapImage(r,name),`My ${year} on ChillyMZ`);if(how!=='cancelled')setMsg(how==='shared'?'Shared.':'Image saved. Post it to your story.')}catch(e){setMsg(e instanceof Error?e.message:'Could not create the image.')}finally{setBusy(false)}}
 const b=r.best&&scoreBand(r.best.score);
 return <section className="p-panel year-recap" aria-labelledby="yr-h">
  <span className="goal-kicker">Your {year} recap</span>
  <h2 id="yr-h">Your {year} in chapters</h2>
  <div className="yr-stats">
   <div><b>{r.chapters.toLocaleString()}</b><span>{r.chapters===1?'chapter rated':'chapters rated'}</span></div>
   <div><b>{r.finished}</b><span>{r.finished===1?'book finished':'books finished'}</span></div>
   <div><b>{r.average!==undefined?r.average.toFixed(1):'–'}</b><span>average score</span></div>
   <div><b>{r.streak}</b><span>day best streak</span></div>
  </div>
  <dl className="yr-list">
   {r.best&&<div><dt>Top chapter</dt><dd><i className="yr-score" style={{background:b?.color,color:b?.text}}>{r.best.score.toFixed(1)}</i>{r.best.title}, chapter {r.best.chapter}</dd></div>}
   {r.favBook&&<div><dt>Favourite book</dt><dd>{r.favBook.title} <span>· {r.favBook.average.toFixed(1)} over {r.favBook.chapters} chapters</span></dd></div>}
   {r.favAuthor&&<div><dt>Most-read author</dt><dd>{r.favAuthor.name} <span>· {r.favAuthor.chapters} chapters</span></dd></div>}
   {r.month&&<div><dt>Busiest month</dt><dd>{r.month.name} <span>· {r.month.chapters} chapters</span></dd></div>}
   {r.cinema>0&&<div><dt>Cinema chapters</dt><dd>{r.cinema} rated 9.7 or higher</dd></div>}
  </dl>
  <button type="button" className="p-primary yr-share" disabled={busy} onClick={share}>{busy?'Creating…':`Share my ${year}`}</button>{msg&&<p className="wr-msg" role="status">{msg}</p>}
 </section>;
}

// Home: a one-line nudge to the recap in Diary, until dismissed.
export function YearRecapTeaser({mine,year,onOpen}:{mine:Rating[];year:number;onOpen:()=>void}){
 const key='cmz-yr-teaser-'+year,[hidden,setHidden]=useState(()=>{try{return !!localStorage.getItem(key)}catch{return false}});
 const n=useMemo(()=>mine.filter(r=>new Date(r.date).getFullYear()===year).length,[mine,year]);
 if(hidden||!n)return null;
 return <div className="p-panel yr-teaser"><p><b>Your {year} recap is ready.</b> {n.toLocaleString()} {n===1?'chapter':'chapters'} rated this year.</p><button type="button" className="p-primary" onClick={onOpen}>See my {year}</button><button type="button" className="wr-close" aria-label="Dismiss recap" onClick={()=>{try{localStorage.setItem(key,'1')}catch{}setHidden(true)}}>×</button></div>;
}
