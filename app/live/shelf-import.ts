// Reads a Goodreads or StoryGraph library export (CSV) and matches it to catalogue books.
// Pure functions, so tests can run them without a browser.

export type ImportRow={title:string;author:string;shelf:'want'|'reading'|'finished'|'dnf';date:string};
type Book={id:string;title:string;author:string;status?:string};

// RFC 4180 CSV: quoted fields, doubled quotes, newlines inside quotes.
export function parseCsv(text:string):string[][]{
 const out:string[][]=[];let row:string[]=[],cell='',q=false;
 const s=text.replace(/^\uFEFF/,'');
 for(let i=0;i<s.length;i++){const c=s[i];
  if(q){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c;continue}
  if(c==='"')q=true;else if(c===',' ){row.push(cell);cell=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);out.push(row);row=[];cell=''}else cell+=c}
 if(cell!==''||row.length){row.push(cell);out.push(row)}
 return out.filter(r=>r.some(x=>x.trim()!==''));
}

export function detectSource(header:string[]):'goodreads'|'storygraph'|null{
 const h=header.map(x=>x.trim().toLowerCase());
 if(h.includes('exclusive shelf')&&h.includes('title'))return 'goodreads';
 if(h.includes('read status')&&h.includes('title'))return 'storygraph';
 return null;
}

const GR:Record<string,ImportRow['shelf']>={'read':'finished','currently-reading':'reading','to-read':'want','did-not-finish':'dnf','dnf':'dnf'};
const SG:Record<string,ImportRow['shelf']>={'read':'finished','currently-reading':'reading','to-read':'want','did-not-finish':'dnf','paused':'reading'};

// "2023/05/14" or "2023-05-14" to ISO; '' when missing or unreadable.
function day(v:string){const m=/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/.exec((v||'').trim());if(!m)return '';const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],12));return isNaN(+d)?'':d.toISOString()}

export function importRows(table:string[][],source:'goodreads'|'storygraph'):ImportRow[]{
 const [head,...rest]=table;if(!head)return [];const h=head.map(x=>x.trim().toLowerCase()),col=(n:string)=>h.indexOf(n);
 const t=col('title'),a=source==='goodreads'?col('author'):col('authors'),s=source==='goodreads'?col('exclusive shelf'):col('read status');
 const read=source==='goodreads'?col('date read'):col('last date read'),added=col('date added');
 const map=source==='goodreads'?GR:SG,out:ImportRow[]=[];
 for(const r of rest){const title=(r[t]||'').trim();if(!title)continue;
  const raw=(r[s]||'').trim().toLowerCase(),shelf=map[raw];if(!shelf)continue;
  const author=(r[a]||'').split(',')[0].trim();
  const date=shelf==='finished'?(day(r[read])||day(r[added])):day(r[added]);
  out.push({title,author,shelf,date})}
 return out;
}

// Title keys: lowercase, accents and series tags removed, no leading article. Also the part before a colon.
const fold=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function titleKeys(t:string){
 const base=fold(t).replace(/\([^)]*#[^)]*\)/g,' ').replace(/\[[^\]]*\]/g,' ');
 const clean=(x:string)=>x.replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim().replace(/^(the|a|an) /,'').replace(/ /g,'');
 const keys=[clean(base)],pre=base.split(/[:\u2013\u2014]| - /)[0];if(pre!==base)keys.push(clean(pre));
 return keys.filter(Boolean);
}
const surname=(a:string)=>{const w=fold(a).replace(/[^a-z\s.-]/g,' ').trim().split(/\s+/);return (w[w.length-1]||'').replace(/[^a-z]/g,'')};

// Same surname, allowing small spelling differences between sites (Dostoevsky / Dostoyevsky).
function near(a:string,b:string){if(!a||!b)return false;if(a===b)return true;if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>2)return false;
 let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const cur=[i];for(let j=1;j<=b.length;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur}return prev[b.length]<=2}
export function matchRows(rows:ImportRow[],books:Book[]){
 const byTitle=new Map<string,Book[]>();
 for(const b of books){if(b.status&&b.status!=='approved')continue;for(const k of titleKeys(b.title)){const l=byTitle.get(k)||[];if(!l.includes(b))l.push(b);byTitle.set(k,l)}}
 const matched:{row:ImportRow;book:Book}[]=[],missing:ImportRow[]=[],used=new Set<string>();
 for(const row of rows){let hit:Book|undefined;const sn=surname(row.author);
  for(const k of titleKeys(row.title)){const l=byTitle.get(k)||[];hit=l.find(b=>sn&&surname(b.author)===sn)||l.find(b=>near(sn,surname(b.author)))||(l.length===1&&(!sn||!surname(l[0].author))?l[0]:undefined);if(hit)break}
  if(hit&&!used.has(hit.id)){used.add(hit.id);matched.push({row,book:hit})}else if(!hit)missing.push(row)}
 return {matched,missing};
}
