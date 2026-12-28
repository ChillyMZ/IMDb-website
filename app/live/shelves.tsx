'use client';
// Reading shelves (Want to read, Reading, Finished, Didn't finish) and the Goodreads / StoryGraph import.
// Finished lives in finished_books; the other three in book_shelves. One shelf per book.
import {useEffect,useMemo,useRef,useState} from 'react';
import BookArt from './book-art';
import {trackEvent} from '../analytics-client';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {parseCsv,detectSource,importRows,matchRows,type ImportRow} from './shelf-import';

export type Shelf='want'|'reading'|'dnf';
export type ShelfRow={book:string;shelf:Shelf;dnf_chapter:number|null;updated:string};
type Book={id:string;title:string;author:string;chapter_count:number;cover:string;status:string};
type Rating={book:string;chapter:number;date:string};
type Finished={book:string;finished:string};
export type Place=Shelf|'finished'|null;

export function placeOf(id:string,shelves:ShelfRow[],finished:Finished[]):Place{
 if(finished.some(f=>f.book===id))return 'finished';
 return shelves.find(s=>s.book===id)?.shelf||null;
}

const LABEL:Record<Exclude<Place,null>,string>={want:'Want to read',reading:'Reading',finished:'Finished',dnf:'Didn’t finish'};
const ORDER:Exclude<Place,null>[]=['want','reading','finished','dnf'];

// On a book page: one row of four choices. Tapping the chosen one again clears it.
export function ShelfPicker({place,busy,onPick}:{place:Place;busy:boolean;onPick:(p:Place)=>void}){
 return <div className="shelf-pick" role="group" aria-label="Your shelf for this book">
  {ORDER.map(p=><button key={p} type="button" className={place===p?'on':''} aria-pressed={place===p} disabled={busy} onClick={()=>onPick(place===p?null:p)}>{place===p?'✓ ':''}{LABEL[p]}</button>)}
 </div>;
}

// Diary: the four shelves as tabs. "Reading" also shows books they've started rating but haven't shelved.
export function ShelvesPanel({books,mine,shelves,finished,onOpen,onImport}:{books:Book[];mine:Rating[];shelves:ShelfRow[];finished:Finished[];onOpen:(id:string)=>void;onImport:()=>void}){
 const byId=useMemo(()=>new Map(books.map(b=>[b.id,b])),[books]);
 const lists=useMemo(()=>{
  const rated=new Map<string,{n:Set<number>;last:string}>();for(const r of mine){const x=rated.get(r.book)||{n:new Set<number>(),last:''};x.n.add(r.chapter);if(r.date>x.last)x.last=r.date;rated.set(r.book,x)}
  const placed=new Set([...shelves.map(s=>s.book),...finished.map(f=>f.book)]);
  const out:Record<Exclude<Place,null>,{book:Book;date:string;note:string}[]>={want:[],reading:[],finished:[],dnf:[]};
  for(const s of shelves){const b=byId.get(s.book);if(!b)continue;const n=rated.get(b.id)?.n.size||0;out[s.shelf].push({book:b,date:s.updated,note:s.shelf==='dnf'?(s.dnf_chapter?`Stopped at chapter ${s.dnf_chapter}`:''):s.shelf==='reading'?(n?`${n} of ${b.chapter_count} chapters rated`:''):''})}
  for(const f of finished){const b=byId.get(f.book);if(b)out.finished.push({book:b,date:f.finished,note:''})}
  for(const [id,x] of rated){const b=byId.get(id);if(!b||placed.has(id))continue;if(b.chapter_count>0&&x.n.size>=b.chapter_count)out.finished.push({book:b,date:x.last,note:'Every chapter rated'});else out.reading.push({book:b,date:x.last,note:`${x.n.size} of ${b.chapter_count} chapters rated`})}
  for(const k of ORDER)out[k].sort((a,b)=>b.date.localeCompare(a.date));
  return out;
 },[byId,mine,shelves,finished]);
 const first=ORDER.find(k=>lists[k].length)||'reading';
 const [picked,setPicked]=useState<Exclude<Place,null>|null>(null),tab=picked||first,setTab=setPicked;
 const cur=lists[tab],total=ORDER.reduce((n,k)=>n+lists[k].length,0);
 return <section className="p-panel shelves" aria-labelledby="shelves-h">
  <div className="shelves-head"><h2 id="shelves-h">Your shelves</h2><button type="button" className="shelves-import" onClick={()=>{trackEvent('click',{code:'import_open'});onImport()}}>Import from Goodreads or StoryGraph</button></div>
  {total===0?<p className="shelves-empty">Nothing here yet. Open any book and pick Want to read, Reading, Finished or Didn’t finish, or bring your library over from Goodreads or StoryGraph.</p>:<>
  <div className="shelves-tabs" role="tablist" aria-label="Shelves">{ORDER.map(k=><button key={k} type="button" role="tab" aria-selected={tab===k} className={tab===k?'on':''} onClick={()=>setTab(k)}>{LABEL[k]} <span>{lists[k].length}</span></button>)}</div>
  {cur.length?<ul className="shelves-list" role="tabpanel">{cur.map(x=><li key={x.book.id}><button type="button" onClick={()=>onOpen(x.book.id)}><span className="shelves-cover"><BookArt book={x.book as any}/></span><span className="shelves-text"><b>{x.book.title}</b><span>{x.book.author}</span>{x.note&&<em>{x.note}</em>}</span></button></li>)}</ul>
  :<p className="shelves-empty" role="tabpanel">No books on {LABEL[tab]} yet.</p>}</>}
 </section>;
}

// The import dialog: pick the export file, see what matched, then import.
export function ImportDialog({onClose,onImport}:{onClose:()=>void;onImport:(source:'goodreads'|'storygraph',items:{book:string;shelf:string;date:string}[],missing:{title:string;author:string}[])=>Promise<{finished:number;shelved:number;skipped:number}|false>}){
 const [rows,setRows]=useState<ImportRow[]|null>(null),[source,setSource]=useState<'goodreads'|'storygraph'|null>(null),[err,setErr]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState<{finished:number;shelved:number;skipped:number}|null>(null),[showMissing,setShowMissing]=useState(false);
 const input=useRef<HTMLInputElement>(null),[books,setBooks]=useState<Book[]|null>(null);
 // The whole catalogue, page by page, so every book on ChillyMZ can match.
 useEffect(()=>{let live=true;(async()=>{try{const get=async(page:number)=>{const r=await fetch('/api/catalogue?'+new URLSearchParams({page:String(page)}));const d=await r.json();if(!r.ok)throw Error(d.error);return d};const first=await get(1),rest=await Promise.all(Array.from({length:Math.max(0,(first.pages||1)-1)},(_,i)=>get(i+2)));if(live)setBooks([first,...rest].flatMap((d:any)=>d.books||[]))}catch{if(live)setErr('Couldn’t load the book list. Check your connection and try again.')}})();return()=>{live=false}},[]);
 const result=useMemo(()=>rows&&books?matchRows(rows,books):null,[rows,books]);
 async function pick(f:File|undefined){setErr('');setRows(null);if(!f)return;if(f.size>20*1024*1024){setErr('That file is too big. Export files are usually under 5 MB.');return}
  const text=await f.text(),table=parseCsv(text),src=detectSource(table[0]||[]);
  if(!src){setErr('This doesn’t look like a Goodreads or StoryGraph export. Pick the .csv file you downloaded from either site.');return}
  const r=importRows(table,src);if(!r.length){setErr('The file has no books in it.');return}
  setSource(src);setRows(r);trackEvent('click',{code:'import_file_'+src})}
 async function run(){if(!result||!source)return;setBusy(true);const out=await onImport(source,result.matched.map(m=>({book:m.book.id,shelf:m.row.shelf,date:m.row.date})),result.missing.map(r=>({title:r.title,author:r.author})));setBusy(false);if(out){setDone(out);trackEvent('click',{code:'import_done'})}}
 const counts=result?ORDER.map(k=>[k,result.matched.filter(m=>m.row.shelf===k).length] as const).filter(([,n])=>n>0):[];
 return <Dialog open onOpenChange={v=>{if(!v&&!busy)onClose()}}><DialogContent className="p-dialog import-modal">
   <DialogTitle>Bring your library over</DialogTitle>
   <DialogDescription>From Goodreads or StoryGraph, in about a minute.</DialogDescription>
   {done?<>
    <p className="import-done" role="status">{done.finished+done.shelved===0?'Everything in this file was already on your shelves.':`Added ${done.finished+done.shelved} ${done.finished+done.shelved===1?'book':'books'} to your shelves.`}{done.skipped>0?` ${done.skipped} you’d already shelved here stayed as they were.`:''}</p>
    <p className="import-note">Finished books count toward your reading goal for the year you finished them. Rate their chapters whenever you like.</p>
    <div className="import-actions"><button type="button" className="p-primary" onClick={onClose}>See my shelves</button></div>
   </>:!result?<>
    <ol className="import-steps">
     <li><b>Goodreads:</b> My Books, then Import and export, then Export library. Download the file when it’s ready.</li>
     <li><b>StoryGraph:</b> Manage account, then Manage your data, then Export StoryGraph library. Download the file from the email or the page.</li>
    </ol>
    <p className="import-note">We read the file on your phone and only send which books you’ve read, are reading, want to read or didn’t finish. Your star ratings and reviews stay out, because ratings here are per chapter.</p>
    <input ref={input} type="file" accept=".csv,text/csv" className="import-file" onChange={e=>pick(e.target.files?.[0])} aria-label="Export file"/>
    {err&&<p className="import-err" role="alert">{err}</p>}
    <div className="import-actions"><button type="button" className="p-primary" disabled={!books} onClick={()=>input.current?.click()}>{books?'Choose the export file':'Loading books…'}</button></div>
   </>:<>
    <p className="import-found"><b>{result.matched.length}</b> of {rows!.length} books from your {source==='goodreads'?'Goodreads':'StoryGraph'} file are on ChillyMZ.</p>
    {counts.length>0&&<ul className="import-counts">{counts.map(([k,n])=><li key={k}>{LABEL[k]} <b>{n}</b></li>)}</ul>}
    {result.missing.length>0&&<p className="import-note">We’ll see which books aren’t here yet and add the most-wanted ones.</p>}
    {result.missing.length>0&&<><button type="button" className="import-missing-toggle" aria-expanded={showMissing} onClick={()=>setShowMissing(!showMissing)}>{showMissing?'Hide':'Show'} the {result.missing.length} not on ChillyMZ yet</button>
     {showMissing&&<ul className="import-missing">{result.missing.slice(0,200).map((r,i)=><li key={i}>{r.title}<span> · {r.author}</span></li>)}{result.missing.length>200&&<li>+{result.missing.length-200} more</li>}</ul>}</>}
    <div className="import-actions"><button type="button" disabled={busy} onClick={()=>{setRows(null);setSource(null)}}>Pick another file</button>{(result.matched.length>0||result.missing.length>0)&&<button type="button" className="p-primary" disabled={busy} onClick={run}>{busy?'Importing…':result.matched.length?`Import ${result.matched.length} ${result.matched.length===1?'book':'books'}`:'Ask for these books'}</button>}</div>
   </>}
 </DialogContent></Dialog>;
}
