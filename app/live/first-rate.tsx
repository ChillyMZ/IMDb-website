'use client';
// First visit: pick a book you've read, rate its first chapter with one tap, then keep going.
// Shown on the home page until the reader has a rating or skips it.
import {useEffect,useState} from 'react';
import BookArt from './book-art';
import {trackEvent} from '../analytics-client';
import {scoreBands} from './score-bands';
import {apiResponse} from './api-response';

type Book={id:string;title:string;author:string;chapter_count:number;cover:string;status:string};
// One tap per band; the score is the band's typical value and can be fine-tuned on the book page.
const CHOICES=[{score:10,name:'Cinema'},{score:9.3,name:'Great'},{score:8.5,name:'Good'},{score:7.5,name:'Mid'},{score:6,name:'Bad'},{score:4,name:'Garbage'}].map(c=>({...c,band:scoreBands.find(b=>c.score>=b.min)!}));
export const FIRST_RATE_KEY='cmz-first-rate-done';
export const firstRateDone=()=>{try{return localStorage.getItem(FIRST_RATE_KEY)==='1'}catch{return false}};
const finish=()=>{try{localStorage.setItem(FIRST_RATE_KEY,'1')}catch{}};

export default function FirstRate({onRate,onOpen,onClose}:{onRate:(book:Book,chapter:number,score:number)=>Promise<boolean>;onOpen:(book:Book,chapter:number)=>void;onClose:()=>void}){
 const [books,setBooks]=useState<Book[]>([]),[book,setBook]=useState<Book|null>(null),[saved,setSaved]=useState<number|null>(null),[busy,setBusy]=useState(false),[err,setErr]=useState('');
 useEffect(()=>{trackEvent('click',{code:'first_rate_shown'});Promise.all(['1','2'].map(page=>fetch('/api/catalogue?'+new URLSearchParams({sort:'Popular',page})).then(r=>apiResponse<{books:Book[]}>(r)).then(d=>d.books||[]).catch(()=>[] as Book[]))).then(pages=>{const seen=new Set<string>();setBooks(pages.flat().filter(b=>{if(!b.chapter_count||seen.has(b.author))return false;seen.add(b.author);return true}).slice(0,8))})},[]);
 async function rate(score:number){if(!book||busy)return;setBusy(true);setErr('');const ok=await onRate(book,1,score).catch(()=>false);setBusy(false);if(ok){setSaved(score);finish();trackEvent('click',{code:'first_rate_saved'})}else setErr('That didn’t save. Check your connection and try again.')}
 const skip=()=>{finish();trackEvent('click',{code:'first_rate_skip'});onClose()};
 if(saved!==null&&book){const band=scoreBands.find(b=>saved>=b.min)!;return <section className="first-rate" aria-live="polite">
  <p className="first-kicker">Your first rating</p>
  <div className="first-done"><span className="first-chip" style={{background:band.color,color:band.text}}>{saved.toFixed(1)}</span><p><b>Saved.</b> Chapter 1 of {book.title}.</p></div>
  <p className="first-lead">Keep going and you’ll see where the book peaks for you, next to everyone else’s scores.</p>
  <div className="first-actions">{book.chapter_count>1&&<button type="button" className="p-primary" onClick={()=>{trackEvent('click',{code:'first_rate_next'});onOpen(book,2)}}>Rate chapter 2</button>}<button type="button" onClick={()=>{trackEvent('click',{code:'first_rate_book'});onOpen(book,0)}}>See everyone’s scores</button></div>
 </section>}
 if(book)return <section className="first-rate">
  <p className="first-kicker">{book.title}</p>
  <h2>How was chapter 1?</h2>
  <div className="first-scores" role="group" aria-label={`Rate chapter 1 of ${book.title}`}>{CHOICES.map(c=><button key={c.name} type="button" disabled={busy} onClick={()=>rate(c.score)} style={{background:c.band.color,color:c.band.text}}><b>{c.name}</b><span>{c.score.toFixed(1)}</span></button>)}</div>
  {err&&<p className="lists-err" role="alert">{err}</p>}
  <p className="first-small">Don’t remember chapter 1? <button type="button" onClick={()=>{finish();onOpen(book,0)}}>Pick any chapter</button> · <button type="button" onClick={()=>setBook(null)}>Another book</button></p>
 </section>;
 return <section className="first-rate">
  <p className="first-kicker">Start here</p>
  <h2>Read any of these?</h2>
  <p className="first-lead">Tap one you’ve read and rate its first chapter. It takes a few seconds.</p>
  <ul className="first-books">{books.map(b=><li key={b.id}><button type="button" onClick={()=>{setBook(b);trackEvent('click',{code:'first_rate_pick'})}}><span className="first-cover"><BookArt book={b as any}/></span><span className="first-title">{b.title}</span></button></li>)}
   {!books.length&&Array.from({length:8}).map((_,i)=><li key={i} aria-hidden="true"><span className="first-cover first-ghost"/></li>)}</ul>
  <p className="first-small">Not here? Search for your book below. <button type="button" onClick={skip}>Skip</button></p>
 </section>;
}
