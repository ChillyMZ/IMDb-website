// Books a visitor said they're reading, kept on this device so no account is needed.
// Each entry keeps the book's basics, so the home card works before the catalogue loads.
const KEY='cmz-reading';
export type ReadingBook={id:string;title:string;author:string;chapter_count:number;cover:string;status:string};
export function readingList():ReadingBook[]{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&x.chapter_count>0).slice(0,5):[]}catch{return []}}
function save(list:ReadingBook[]){try{localStorage.setItem(KEY,JSON.stringify(list.slice(0,5)))}catch{}window.dispatchEvent(new Event(KEY))}
export function addReading(b:ReadingBook){const {id,title,author,chapter_count,cover}=b;save([{id,title,author,chapter_count,cover:cover||'',status:'approved'},...readingList().filter(x=>x.id!==id)])}
export function removeReading(id:string){save(readingList().filter(x=>x.id!==id))}
export const READING_EVENT=KEY;
