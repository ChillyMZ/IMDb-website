'use client';
// Reader-made lists: browse, one list (with owner controls), and "Add to a list" on a book page.
import {useEffect,useState} from 'react';
import BookArt from './book-art';
import {trackEvent} from '../analytics-client';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {apiResponse} from './api-response';

type Book={id:string;title:string;author:string;chapter_count:number;cover:string;status:string};
export type ListCard={id:string;title:string;description:string;owner:string;ownerName:string;updated:string;count:number;covers:Book[]};
type ListPageData={list:{id:string;title:string;description:string;owner:string;ownerName:string;updated:string;mine:boolean};items:{book:Book;note:string}[]};

async function call<T=any>(body:object):Promise<T>{const r=await fetch('/api/lists',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await apiResponse<any>(r);if(!r.ok)throw Error(d.error||'Something didn’t save. Try again.');return d}
const linkTo=(id:string)=>{const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('list',id);return u.toString()};

function Covers({books}:{books:Book[]}){return <span className="list-covers" aria-hidden="true">{books.slice(0,4).map(b=><span key={b.id}><BookArt book={b as any}/></span>)}{Array.from({length:Math.max(0,4-books.length)}).map((_,i)=><span key={'e'+i} className="list-cover-empty"/>)}</span>}

export function ListCards({lists,onOpen}:{lists:ListCard[];onOpen:(id:string)=>void}){
 return <ul className="list-cards">{lists.map(l=><li key={l.id}><button type="button" onClick={()=>onOpen(l.id)}><Covers books={l.covers}/><span className="list-card-text"><b>{l.title}</b><span>{l.count} {l.count===1?'book':'books'} · {l.ownerName}</span></span></button></li>)}</ul>;
}

export function ListsHome({signedIn,onOpen,onSignIn}:{signedIn:boolean;onOpen:(id:string)=>void;onSignIn:()=>void}){
 const [data,setData]=useState<{recent:ListCard[];mine:ListCard[]}|null>(null),[err,setErr]=useState(''),[making,setMaking]=useState(false);
 useEffect(()=>{fetch('/api/lists').then(r=>r.json()).then(setData).catch(()=>setErr('Couldn’t load lists. Check your connection and try again.'))},[]);
 return <div className="lists-page">
  <section className="p-panel lists-intro"><h1>Lists</h1><p>Book lists made by readers: favourite openings, books that get good late, where to start a series.</p>
   <button type="button" className="p-primary" onClick={()=>{if(!signedIn){onSignIn();return}setMaking(true)}}>Make a list</button></section>
  {err&&<p className="lists-err" role="alert">{err}</p>}
  {data&&data.mine.length>0&&<section className="p-panel"><h2>Your lists</h2><ListCards lists={data.mine} onOpen={onOpen}/></section>}
  {data&&<section className="p-panel"><h2>Recent lists</h2>{data.recent.length?<ListCards lists={data.recent} onOpen={onOpen}/>:<p className="lists-empty">No lists yet. Yours could be the first.</p>}</section>}
  {making&&<ListForm onClose={()=>setMaking(false)} onSaved={id=>{setMaking(false);onOpen(id)}}/>}
 </div>;
}

function ListForm({initial,book,onClose,onSaved}:{initial?:{id:string;title:string;description:string};book?:string;onClose:()=>void;onSaved:(id:string)=>void}){
 const [title,setTitle]=useState(initial?.title||''),[desc,setDesc]=useState(initial?.description||''),[busy,setBusy]=useState(false),[err,setErr]=useState('');
 async function save(e:React.FormEvent){e.preventDefault();if(!title.trim()){setErr('Give the list a title.');return}setBusy(true);setErr('');try{const d=await call<{id:string}>({action:initial?'update':'create',id:initial?.id,title,description:desc,book});trackEvent('click',{code:initial?'list_edit':'list_create'});onSaved(d.id)}catch(x){setErr(x instanceof Error?x.message:'Something didn’t save.')}finally{setBusy(false)}}
 return <Dialog open onOpenChange={v=>{if(!v&&!busy)onClose()}}><DialogContent className="p-dialog list-form">
  <DialogTitle>{initial?'Edit list':'New list'}</DialogTitle><DialogDescription>Lists are public. Anyone with the link can see them.</DialogDescription>
  <form onSubmit={save}>
   <label>Title<input value={title} maxLength={80} onChange={e=>setTitle(e.target.value)} placeholder="Books that get good after chapter 10" aria-invalid={!!err&&!title.trim()}/></label>
   <label>Description <span>(optional)</span><textarea value={desc} maxLength={500} rows={3} onChange={e=>setDesc(e.target.value)}/></label>
   {err&&<p className="lists-err" role="alert">{err}</p>}
   <div className="list-form-actions"><button type="button" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="p-primary" disabled={busy}>{busy?'Saving…':initial?'Save changes':book?'Make list with this book':'Make list'}</button></div>
  </form>
 </DialogContent></Dialog>;
}

export function ListPage({id,onBack,onOpenBook,onOpenReader}:{id:string;onBack:()=>void;onOpenBook:(id:string)=>void;onOpenReader:(id:string)=>void}){
 const [data,setData]=useState<ListPageData|null>(null),[err,setErr]=useState(''),[rev,setRev]=useState(0),[editing,setEditing]=useState(false),[busy,setBusy]=useState(false),[copied,setCopied]=useState(false),[confirmDel,setConfirmDel]=useState(false),[noteFor,setNoteFor]=useState(''),[note,setNote]=useState('');
 useEffect(()=>{let live=true;fetch('/api/lists?'+new URLSearchParams({id})).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);if(live)setData(d)}).catch(e=>{if(live)setErr(e instanceof Error&&e.message?e.message:'Couldn’t load this list.')});return()=>{live=false}},[id,rev]);
 async function act(body:object){setBusy(true);setErr('');try{await call({id,...body});setRev(n=>n+1)}catch(x){setErr(x instanceof Error?x.message:'Something didn’t save.')}finally{setBusy(false)}}
 async function share(){const url=linkTo(id);trackEvent('click',{code:'list_share'});try{if(navigator.share){await navigator.share({title:data?.list.title,url});return}}catch{return}try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{}}
 if(err&&!data)return <div className="lists-page"><button type="button" onClick={onBack}>← All lists</button><p className="lists-err" role="alert">{err}</p></div>;
 if(!data)return <div className="lists-page"><p className="lists-empty">Loading list…</p></div>;
 const l=data.list,mine=l.mine;
 return <div className="lists-page">
  <button type="button" onClick={onBack}>← All lists</button>
  <section className="p-panel list-head">
   <span className="list-kicker">List · {data.items.length} {data.items.length===1?'book':'books'}</span>
   <h1>{l.title}</h1>
   <p className="list-by">by <button type="button" className="list-owner" onClick={()=>onOpenReader(l.owner)}>{l.ownerName}</button></p>
   {l.description&&<p className="list-desc">{l.description}</p>}
   <div className="list-actions"><button type="button" onClick={share}>{copied?'Link copied':'Share list'}</button>{mine&&<button type="button" onClick={()=>setEditing(true)}>Edit</button>}</div>
  </section>
  {err&&<p className="lists-err" role="alert">{err}</p>}
  {data.items.length===0?<p className="lists-empty">{mine?'No books yet. Open any book and tap Add to a list.':'No books on this list yet.'}</p>:
  <ol className="list-items">{data.items.map((it,i)=><li key={it.book.id}>
   <span className="list-rank">{i+1}</span>
   <button type="button" className="list-book" onClick={()=>onOpenBook(it.book.id)}><span className="list-book-cover"><BookArt book={it.book as any}/></span><span className="list-book-text"><b>{it.book.title}</b><span>{it.book.author}</span>{it.note&&<em>{it.note}</em>}</span></button>
   {mine&&<div className="list-item-tools">
    <button type="button" aria-label={`Move ${it.book.title} up`} disabled={busy||i===0} onClick={()=>act({action:'move',book:it.book.id,dir:'up'})}>↑</button>
    <button type="button" aria-label={`Move ${it.book.title} down`} disabled={busy||i===data.items.length-1} onClick={()=>act({action:'move',book:it.book.id,dir:'down'})}>↓</button>
    <button type="button" disabled={busy} onClick={()=>{setNoteFor(it.book.id);setNote(it.note)}}>{it.note?'Edit note':'Add note'}</button>
    <button type="button" disabled={busy} onClick={()=>act({action:'remove',book:it.book.id})}>Remove</button>
   </div>}
   {noteFor===it.book.id&&<div className="list-note-edit"><label>Note<input value={note} maxLength={280} onChange={e=>setNote(e.target.value)} placeholder="Why it’s here"/></label><div className="list-form-actions"><button type="button" onClick={()=>setNoteFor('')}>Cancel</button><button type="button" className="p-primary" disabled={busy} onClick={async()=>{await act({action:'note',book:it.book.id,note});setNoteFor('')}}>Save note</button></div></div>}
  </li>)}</ol>}
  {mine&&<div className="list-delete">{confirmDel?<><p>Delete “{l.title}”? This can’t be undone.</p><button type="button" onClick={()=>setConfirmDel(false)}>Keep it</button><button type="button" className="danger" disabled={busy} onClick={async()=>{setBusy(true);try{await call({action:'delete',id});onBack()}catch(x){setErr(x instanceof Error?x.message:'Couldn’t delete.');setBusy(false)}}}>Delete list</button></>:<button type="button" className="list-delete-link" onClick={()=>setConfirmDel(true)}>Delete this list</button>}</div>}
  {editing&&<ListForm initial={l} onClose={()=>setEditing(false)} onSaved={()=>{setEditing(false);setRev(n=>n+1)}}/>}
 </div>;
}

// Book page: lists this book is on, and an "Add to a list" button.
export function BookLists({book,signedIn,onOpen,onSignIn}:{book:string;signedIn:boolean;onOpen:(id:string)=>void;onSignIn:()=>void}){
 const [data,setData]=useState<{mine:ListCard[];withBook:ListCard[]}|null>(null),[picking,setPicking]=useState(false),[making,setMaking]=useState(false),[busy,setBusy]=useState(''),[done,setDone]=useState(''),[rev,setRev]=useState(0);
 useEffect(()=>{fetch('/api/lists?'+new URLSearchParams({book})).then(r=>r.json()).then(setData).catch(()=>{})},[book,rev]);
 const on=new Set((data?.withBook||[]).map(l=>l.id));
 return <section className="p-panel book-lists" aria-labelledby="book-lists-h">
  <div className="book-lists-head"><h2 id="book-lists-h">On lists</h2><button type="button" className="says-edit" onClick={()=>{if(!signedIn){onSignIn();return}setPicking(true)}}>Add to a list</button></div>
  {data?.withBook.length?<ListCards lists={data.withBook} onOpen={onOpen}/>:<p className="says-small">Not on any lists yet.</p>}
  {done&&<p className="says-saved" role="status">{done}</p>}
  {picking&&<Dialog open onOpenChange={v=>{if(!v)setPicking(false)}}><DialogContent className="p-dialog list-pick">
   <DialogTitle>Add to a list</DialogTitle><DialogDescription>Pick one of your lists, or start a new one with this book.</DialogDescription>
   {(data?.mine||[]).length>0&&<ul className="list-pick-list">{data!.mine.map(l=><li key={l.id}><button type="button" disabled={!!busy||on.has(l.id)} onClick={async()=>{setBusy(l.id);try{await call({action:'add',id:l.id,book});trackEvent('click',{code:'list_add'});setDone(`Added to “${l.title}”.`);setPicking(false);setRev(n=>n+1)}catch(x){setDone(x instanceof Error?x.message:'Couldn’t add it.')}finally{setBusy('')}}}><b>{l.title}</b><span>{on.has(l.id)?'Already on this list':`${l.count} ${l.count===1?'book':'books'}`}</span></button></li>)}</ul>}
   <div className="list-form-actions"><button type="button" onClick={()=>setPicking(false)}>Cancel</button><button type="button" className="p-primary" onClick={()=>{setPicking(false);setMaking(true)}}>New list with this book</button></div>
  </DialogContent></Dialog>}
  {making&&<ListForm book={book} onClose={()=>setMaking(false)} onSaved={id=>{setMaking(false);setRev(n=>n+1);onOpen(id)}}/>}
 </section>;
}
