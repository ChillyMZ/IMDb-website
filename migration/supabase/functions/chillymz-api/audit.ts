// Owner-only rating review: finds ratings that look fake (very fast single ratings far from what
// everyone else gave, or one score on every chapter), and lets the owner remove them, undo a
// removal, warn the reader or pause their account.
import {db,json,who,ApiError} from './shared.ts';

type R={user:string;book:string;chapter:number;score:number;date:string;counted:boolean};
type Deps={every:(make:()=>any)=>Promise<{data:any[]|null,error:any}>;spamGuard:(user:string,book:string)=>Promise<void>;ownerIds:()=>Promise<string[]>};

const FAST=6,VERY_FAST=3;

// Per user+book: pace, distance from everyone else, and one-score spam.
function analyse(all:R[],owners:Set<string>){
 const sums=new Map<string,{s:number,n:number}>();
 for(const r of all){if(!r.counted)continue;const k=r.book+':'+r.chapter,x=sums.get(k)||{s:0,n:0};x.s+=r.score;x.n++;sums.set(k,x)}
 const groups=new Map<string,R[]>();for(const r of all){if(owners.has(r.user))continue;const k=r.user+'|'+r.book;(groups.get(k)||groups.set(k,[]).get(k)!).push(r)}
 const out:any[]=[];
 for(const [k,list] of groups){
  const [user,book]=k.split('|');list.sort((a,b)=>a.date.localeCompare(b.date));
  const ts=list.map(r=>Date.parse(r.date)),same=new Map<number,number>();
  let fast=0,veryFast=0,pairs=0;const gaps:number[]=[];
  for(let i=0;i<list.length;i++){same.set(list[i].score,(same.get(list[i].score)||0)+1);
   const g=i?(ts[i]-ts[i-1])/1000:null;gaps.push(g===null?-1:g);
   if(g!==null&&g>0){pairs++;if(g<FAST)fast++;if(g<VERY_FAST)veryFast++}}
  let diff=0,dn=0;const others=list.map(r=>{const x=sums.get(r.book+':'+r.chapter);if(!x)return null;const s=x.s-(r.counted?r.score:0),n=x.n-(r.counted?1:0);if(n<2)return null;const avg=s/n/10;diff+=r.score/10-avg;dn++;return Math.round(avg*10)/10});
  const n=list.length,pace=n>1?fast/(n-1):0,gap=dn?diff/dn:0,top=Math.max(...same.values()),topScore=([...same].find(([,c])=>c===top)?.[0]??0)/10,oneScore=n>=10&&top>=0.9*n;
  const singles=ts.filter((t,i)=>gaps[i]!==0&&!(i+1<ts.length&&ts[i+1]===t)),span=singles.length>1?(singles[singles.length-1]-singles[0])/1000:0;
  const avg=list.reduce((s,r)=>s+r.score,0)/n/10,why:string[]=[];
  if(pace>=0.5&&pairs>=4)why.push(`${fast} of ${pairs} ratings under ${FAST}s apart`);
  if(veryFast>=5)why.push(`${veryFast} under ${VERY_FAST}s apart`);
  if(dn>=3&&Math.abs(gap)>=1.5)why.push(`${Math.abs(gap).toFixed(1)} ${gap<0?'below':'above'} everyone else`);
  if(oneScore)why.push(`${top} of ${n} chapters scored ${topScore.toFixed(1)}`);
  const extreme=avg>=9.8||avg<=3.5;
  const far=dn>=3&&Math.abs(gap)>=2.5||dn>=1&&veryFast>=8&&Math.abs(gap)>=2.5;
  const level=n>=5&&pace>=0.5&&(far||(oneScore&&extreme))?2:(oneScore&&extreme)||(n>=5&&pace>=0.5&&dn>=3&&Math.abs(gap)>=1.5)||veryFast>=8?1:0;
  out.push({user,book,n,avg:Math.round(avg*10)/10,gap:dn?Math.round(gap*10)/10:null,pace:Math.round(pace*100),veryFast,minutes:Math.round(span/6)/10,counted:list.every(r=>r.counted),level,why,
   ratings:list.map((r,i)=>({chapter:r.chapter,score:r.score/10,date:r.date,gap:gaps[i]<0?null:Math.round(gaps[i]*10)/10,others:others[i],counted:r.counted}))});
 }
 return out;
}

async function names(ids:string[]){const m:Record<string,string>={};for(let i=0;i<ids.length;i+=200){const {data,error}=await db.from('profiles').select('id,name,anonymous').in('id',ids.slice(i,i+200));if(error)throw error;for(const p of data||[])m[p.id]=p.anonymous?'Guest reader':(p.name||'Reader')}return m}

export async function audit(req:Request,d:Deps){
 const u=await who(req);if(!u?.admin)throw new ApiError(403,'Owner access required.');
 if(req.method==='GET'){
  const url=new URL(req.url),id=url.searchParams.get('user')||'';
  const [{data:all,error},{data:books,error:be}]=await Promise.all([d.every(()=>db.from('ratings').select('user,book,chapter,score,date,counted')),db.from('books').select('id,title,chapter_count')]);
  if(error||be)throw error||be;
  const owners=new Set(await d.ownerIds()),groups=analyse((all||[]) as R[],owners),titles=Object.fromEntries((books||[]).map((b:any)=>[b.id,b.title]));
  if(id){
   const mine=groups.filter(g=>g.user===id).sort((a,b)=>b.level-a.level||b.n-a.n).map(g=>({...g,title:titles[g.book]||'Unknown book'}));
   const [{data:cases,error:ce},{data:rest,error:re},{data:undo,error:ue}]=await Promise.all([
    db.from('moderation_cases').select('id,reason,decision,state,created,appeal,appeal_state').eq('author',id).eq('kind','ratings').order('created',{ascending:false}).limit(20),
    db.from('restrictions').select('until,reason').eq('user',id).maybeSingle(),
    db.from('removed_ratings').select('batch,book,removed_at').eq('user',id).order('removed_at',{ascending:false}).limit(500)]);
   if(ce||re||ue)throw ce||re||ue;
   const batches=new Map<string,{batch:string;book:string;title:string;count:number;at:string}>();for(const r of undo||[]){const b=batches.get(r.batch)||{batch:r.batch,book:r.book,title:titles[r.book]||'Unknown book',count:0,at:r.removed_at};b.count++;batches.set(r.batch,b)}
   const nm=await names([id]);
   return json(req,{user:{id,name:nm[id]||'Reader',owner:owners.has(id)},books:mine,warnings:cases||[],paused:rest&&rest.until>new Date().toISOString()?rest:null,removed:[...batches.values()]});
  }
  const flagged=groups.filter(g=>g.level>0);
  const nm=await names([...new Set(flagged.map(g=>g.user))]);
  const by=new Map<string,any>();for(const g of flagged){const x=by.get(g.user)||{user:g.user,name:nm[g.user]||'Reader',level:0,ratings:0,books:[]};x.level=Math.max(x.level,g.level);x.ratings+=g.n;x.books.push({book:g.book,title:titles[g.book]||'Unknown book',n:g.n,avg:g.avg,gap:g.gap,level:g.level,counted:g.counted,why:g.why});by.set(g.user,x)}
  return json(req,{readers:[...by.values()].sort((a,b)=>b.level-a.level||b.ratings-a.ratings)});
 }
 if(req.method!=='POST')throw new ApiError(405,'Method not allowed.');
 const body=await req.json().catch(()=>({}));const user=String(body.user||'');
 if(body.action==='remove'){
  const book=String(body.book||'');if(!user||!book)throw new ApiError(400,'Choose a reader and a book.');
  if((await d.ownerIds()).includes(user))throw new ApiError(400,'Owner ratings are already left out of audience scores.');
  let q=db.from('ratings').select('user,book,chapter,score,date,counted').eq('user',user).eq('book',book);
  const chapters=Array.isArray(body.chapters)?body.chapters.map(Number).filter((c:number)=>Number.isInteger(c)&&c>0):null;
  if(chapters&&!chapters.length)throw new ApiError(400,'Choose at least one chapter.');if(chapters)q=q.in('chapter',chapters);
  const {data:rows,error}=await q;if(error)throw error;if(!rows?.length)throw new ApiError(404,'No ratings to remove.');
  const batch=crypto.randomUUID(),reason=String(body.reason||'Looks like fake ratings').slice(0,300);
  const {error:ie}=await db.from('removed_ratings').insert(rows.map((r:any)=>({...r,batch,removed_by:u.id,reason})));if(ie)throw ie;
  const {error:de}=await db.from('ratings').delete().eq('user',user).eq('book',book).in('chapter',rows.map((r:any)=>r.chapter));if(de)throw de;
  await d.spamGuard(user,book);
  await db.from('moderation_events').insert({id:crypto.randomUUID(),actor:u.id,action:'remove_ratings',target:user,reason:`${rows.length} ratings on ${book}: ${reason}`,created:new Date().toISOString()});
  return json(req,{ok:true,batch,removed:rows.length});
 }
 if(body.action==='undo'){
  const batch=String(body.batch||'');const {data:rows,error}=await db.from('removed_ratings').select('user,book,chapter,score,date,counted').eq('batch',batch);if(error)throw error;if(!rows?.length)throw new ApiError(404,'Nothing to restore.');
  const {error:ie}=await db.from('ratings').upsert(rows,{onConflict:'user,book,chapter',ignoreDuplicates:true});if(ie)throw ie;
  await db.from('removed_ratings').delete().eq('batch',batch);for(const b of new Set(rows.map((r:any)=>r.book)))await d.spamGuard(rows[0].user,b as string);
  await db.from('moderation_events').insert({id:crypto.randomUUID(),actor:u.id,action:'restore_ratings',target:rows[0].user,reason:`${rows.length} ratings restored`,created:new Date().toISOString()});
  return json(req,{ok:true,restored:rows.length});
 }
 if(body.action==='warn'){
  const message=String(body.message||'').trim();if(!user)throw new ApiError(400,'Choose a reader.');if(!message||message.length>1000)throw new ApiError(400,'Write the warning in under 1,000 characters.');
  const id=crypto.randomUUID();
  const {error}=await db.from('moderation_cases').insert({id,kind:'ratings',target:user,author:user,reporter:u.id,reason:'Rating manipulation',snapshot:String(body.summary||'').slice(0,2000),state:'warned',decision:message,appeal:'',appeal_state:'',created:new Date().toISOString()});if(error)throw error;
  await db.from('moderation_events').insert({id:crypto.randomUUID(),actor:u.id,action:'warn',target:id,reason:message,created:new Date().toISOString()});
  return json(req,{ok:true});
 }
 if(body.action==='pause'||body.action==='unpause'){
  if(!user)throw new ApiError(400,'Choose a reader.');
  if(body.action==='unpause'){const {error}=await db.from('restrictions').delete().eq('user',user);if(error)throw error;return json(req,{ok:true})}
  if(![1,7,30].includes(body.days))throw new ApiError(400,'Choose 1, 7, or 30 days.');
  const reason=String(body.reason||'Rating manipulation.').slice(0,300);
  const {error}=await db.from('restrictions').upsert({user,until:new Date(Date.now()+body.days*864e5).toISOString(),reason},{onConflict:'user'});if(error)throw error;
  await db.from('moderation_events').insert({id:crypto.randomUUID(),actor:u.id,action:'pause',target:user,reason:`${body.days} days: ${reason}`,created:new Date().toISOString()});
  return json(req,{ok:true});
 }
 throw new ApiError(400,'Unknown action.');
}
