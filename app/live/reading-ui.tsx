'use client';
import {useEffect,useState} from 'react';
import {readingList,addReading,removeReading,READING_EVENT,type ReadingBook} from './reading-list';
import {trackEvent} from '../analytics-client';
import BookArt from './book-art';

export function useReadingList(){const [ids,setIds]=useState<ReadingBook[]>([]);useEffect(()=>{const sync=()=>setIds(readingList());sync();window.addEventListener(READING_EVENT,sync);window.addEventListener('storage',sync);return()=>{window.removeEventListener(READING_EVENT,sync);window.removeEventListener('storage',sync)}},[]);return ids}

// On a book page: one tap to say "I'm reading this", no account needed.
export function ReadingToggle({book}:{book:ReadingBook}){
 const list=useReadingList(),id=book.id,on=list.some(b=>b.id===id);
 return <button type="button" className={'reading-toggle'+(on?' on':'')} aria-pressed={on} onClick={()=>{if(on){removeReading(id)}else{addReading(book);trackEvent('click',{code:'reading_add'})}}}>
  {on?'Saved for your next visit · Undo':'Reading this now? Save it for next time'}
 </button>;
}

type Book={id:string;title:string;author:string;chapter_count:number;cover:string;status:string};
// Home page: the book they're reading, with the next chapter to rate.
export function ReadingCard({book,rated,next,onOpen}:{book:Book;rated:number;next:number;onOpen:()=>void}){
 return <div className="continue-card reading-card"><div className="continue-cover"><BookArt book={book as any}/></div><div className="continue-body">
  <span className="continue-label">You’re reading</span><h2>{book.title}</h2>
  <p>{rated?`${rated} of ${book.chapter_count} chapters rated`:'Rate each chapter as you finish it.'}</p>
  <button className="p-primary" onClick={()=>{trackEvent('click',{code:'reading_open'});onOpen()}}>Rate chapter {next} →</button>
  <button type="button" className="reading-remove" onClick={()=>removeReading(book.id)}>Not reading it anymore</button>
 </div></div>;
}
