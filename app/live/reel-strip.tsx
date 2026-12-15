"use client";
import {reelBooks,type ReelBook} from '../rate/reel-books';
import {nextUnrated} from './reading-links';
import {thumb} from './book-art';
type Props={mine:{book:string;chapter:number}[];onOpen:(book:ReelBook,chapter:number)=>void};
// "From this week's Reels": people who tap Rate on Martin's home page land here, so the Reel's books
// sit first and one tap opens the next chapter to rate, instead of a search through the whole catalogue.
export default function ReelStrip({mine,onOpen}:Props){
 if(!reelBooks.length)return null;
 return <section className="reel-strip" aria-labelledby="reel-strip-title"><div className="hh-head"><h2 id="reel-strip-title">From this week’s Reels</h2><span>Tap a book to rate it. No account needed.</span></div>
  <ul>{reelBooks.map(b=>{const next=nextUnrated(b.chapter_count,mine.filter(r=>r.book===b.id));return <li key={b.id}><button type="button" onClick={()=>onOpen(b,next||1)}>{b.cover&&<img src={thumb(b.cover)} alt="" loading="lazy"/>}<b>{b.title}</b><small>{next>1?`Continue · chapter ${next}`:'Rate chapter 1'} →</small></button></li>})}</ul></section>;
}
