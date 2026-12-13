'use client';
// One tap copies a short link straight to this book, for stories, bios and DMs.
// The owner's copy is tagged src=ig so posts show up as Instagram in the stats.
import {useState} from 'react';
import {readingLink} from './reading-links';
import {trackEvent} from '../analytics-client';
export default function CopyBookLink({id,admin}:{id:string;admin:boolean}){
 const [done,setDone]=useState(false);
 async function copy(){const u=new URL(readingLink(id));u.searchParams.set('src',admin?'ig':'share');const link=u.toString();
  try{await navigator.clipboard.writeText(link)}catch{const t=document.createElement('textarea');t.value=link;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch{}t.remove()}
  trackEvent('click',{code:'copy_book_link'});setDone(true);setTimeout(()=>setDone(false),2500)}
 return <button type="button" className="quick-rate-link copy-book-link" onClick={copy} aria-live="polite">{done?'Link copied. Paste it in your story or bio':'Copy link to this book'}</button>;
}
