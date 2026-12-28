// Buddy reads: friends read one book on a shared schedule and talk chapter by chapter.
// Spoiler-free: a member sees comments only on chapters they've reached (rated, or marked as read).
// Up to 20 members. Comments go through the automatic check; held or removed ones show only to their author.
import {db,ApiError,json,who,rateLimit,inspectContent,parseJson,bookCover} from './shared.ts';

const now=()=>new Date().toISOString();
const MAX_MEMBERS=20;
export const weekOf=(start:string,today=new Date())=>{const s=Date.parse(start+'T00:00:00Z');if(!Number.isFinite(s))return 0;return Math.floor((Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate())-s)/(7*86400000))};
export function scheduleNow(start:string,perWeek:number,chapters:number,today=new Date()){const w=weekOf(start,today);if(w<0)return {week:0,from:1,to:Math.min(chapters,perWeek),started:false,done:false};const from=w*perWeek+1,to=Math.min(chapters,(w+1)*perWeek);return {week:w+1,from:Math.min(from,chapters),to,started:true,done:from>chapters}}

async function names(ids:string[]){if(!ids.length)return new Map<string,string>();const {data}=await db.from('profiles').select('id,name').in('id',[...new Set(ids)]);return new Map((data||[]).map((p:any)=>[p.id,p.name||'Reader']))}

export async function buddy(req:Request){
 const url=new URL(req.url);
 if(req.method==='GET'){
  const u=await who(req,true,true),id=url.searchParams.get('id')||'';
  if(!id){// The reader's buddy reads (optionally for one book).
   if(!u)return json(req,{reads:[]});const book=url.searchParams.get('book')||'';
   const {data:ms,error}=await db.from('buddy_members').select('read').eq('user',u.id);if(error)throw error;const ids=(ms||[]).map((m:any)=>m.read);if(!ids.length)return json(req,{reads:[]});
   let q=db.from('buddy_reads').select('id,book,title,start_date,per_week,owner').in('id',ids);if(book)q=q.eq('book',book);const {data:rs,error:e2}=await q;if(e2)throw e2;
   const bids=[...new Set((rs||[]).map((r:any)=>r.book))];const {data:bs}=bids.length?await db.from('books').select('id,title,author,chapter_count,status,cover_key,mime').in('id',bids):{data:[]};const byId=new Map((bs||[]).map((b:any)=>[b.id,bookCover(req,b)]));
   return json(req,{reads:(rs||[]).filter((r:any)=>byId.has(r.book)).map((r:any)=>{const b:any=byId.get(r.book);return {id:r.id,title:r.title,book:b,schedule:scheduleNow(r.start_date,r.per_week,b.chapter_count)}})});
  }
  const {data:r,error}=await db.from('buddy_reads').select('*').eq('id',id).maybeSingle();if(error)throw error;if(!r)throw new ApiError(404,'Buddy read not found.');
  const {data:b,error:be}=await db.from('books').select('id,title,author,chapter_count,status,cover_key,mime').eq('id',r.book).maybeSingle();if(be)throw be;if(!b)throw new ApiError(404,'Book not found.');
  const {data:ms,error:me}=await db.from('buddy_members').select('user,reached,joined').eq('read',id);if(me)throw me;
  const memberIds=(ms||[]).map((m:any)=>m.user),isMember=!!u&&memberIds.includes(u.id);
  // Progress: the furthest chapter each member rated in this book, or marked as read here.
  const {data:rt,error:re}=memberIds.length?await db.from('ratings').select('user,chapter').eq('book',r.book).in('user',memberIds):{data:[],error:null};if(re)throw re;
  const rated=new Map<string,number>();for(const x of rt||[])rated.set(x.user,Math.max(rated.get(x.user)||0,x.chapter));
  const nm=await names(memberIds);const members=(ms||[]).map((m:any)=>({id:m.user,name:nm.get(m.user)||'Reader',at:Math.max(m.reached||0,rated.get(m.user)||0),owner:m.user===r.owner})).sort((a:any,b:any)=>b.at-a.at);
  const myAt=isMember?members.find((m:any)=>m.id===u!.id)!.at:0;
  const base={read:{id:r.id,title:r.title,start:r.start_date,perWeek:r.per_week,owner:r.owner,mine:!!u&&u.id===r.owner},book:bookCover(req,b),schedule:scheduleNow(r.start_date,r.per_week,b.chapter_count),members,isMember,myAt,full:memberIds.length>=MAX_MEMBERS};
  if(!isMember)return json(req,{...base,chapters:[]});
  const {data:ps,error:pe}=await db.from('buddy_posts').select('id,chapter,user,text,created').eq('read',id).order('created',{ascending:true}).limit(2000);if(pe)throw pe;
  const pids=(ps||[]).map((p:any)=>p.id);const {data:hc}=pids.length?await db.from('moderation_cases').select('target').eq('kind','buddy_post').in('target',pids).in('state',['held','removed']):{data:[]};const held=new Set((hc||[]).map((c:any)=>c.target));
  const pn=await names((ps||[]).map((p:any)=>p.user));
  const per=new Map<number,any[]>();for(const p of ps||[]){if(held.has(p.id)&&p.user!==u!.id)continue;const l=per.get(p.chapter)||[];l.push({id:p.id,user:p.user,name:pn.get(p.user)||'Reader',text:p.chapter<=myAt||p.user===u!.id?p.text:null,created:p.created,mine:p.user===u!.id,held:held.has(p.id)});per.set(p.chapter,l)}
  const chapters=[...per.entries()].sort((a,b)=>a[0]-b[0]).map(([chapter,posts])=>({chapter,count:posts.length,locked:chapter>myAt,posts:chapter>myAt?posts.filter(p=>p.mine):posts}));
  return json(req,{...base,chapters});
 }
 if(req.method!=='POST')throw new ApiError(405,'Method not allowed.');
 const u=(await who(req,false,true))!;if(u.anonymous)throw new ApiError(401,'Create a free account to read with friends. Your ratings come with you.');
 const d=await parseJson(req);await rateLimit(u.id,'buddy',200,3600);
 const getRead=async(id:string)=>{const {data,error}=await db.from('buddy_reads').select('*').eq('id',id).maybeSingle();if(error)throw error;if(!data)throw new ApiError(404,'Buddy read not found.');return data};
 const member=async(id:string)=>{const {data}=await db.from('buddy_members').select('user,reached').eq('read',id).eq('user',u.id).maybeSingle();return data};
 if(d.action==='create'){const {data:b,error:be}=await db.from('books').select('id,title,chapter_count').eq('id',String(d.book||'')).eq('status','approved').maybeSingle();if(be)throw be;if(!b)throw new ApiError(404,'Book not found.');
  const per=Number(d.perWeek);if(!Number.isInteger(per)||per<1||per>50)throw new ApiError(400,'Pick 1 to 50 chapters a week.');
  const start=String(d.start||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!Number.isFinite(Date.parse(start)))throw new ApiError(400,'Pick a start date.');const days=(Date.parse(start)-Date.now())/86400000;if(days<-7||days>90)throw new ApiError(400,'Start within the next 90 days.');
  const title=String(d.title||'').trim()||`Reading ${b.title} together`;if(title.length>80)throw new ApiError(400,'Keep the name under 80 characters.');
  await rateLimit(u.id,'buddy-create',5,86400);const id=crypto.randomUUID();await inspectContent(u.id,'buddy_read',id,title);
  const {error}=await db.from('buddy_reads').insert({id,book:b.id,owner:u.id,title,start_date:start,per_week:per,created:now()});if(error)throw error;
  const {error:me}=await db.from('buddy_members').insert({read:id,user:u.id,reached:0,joined:now()});if(me)throw me;return json(req,{ok:true,id})}
 const r=await getRead(String(d.id||''));
 if(d.action==='join'){if(await member(r.id))return json(req,{ok:true});const {count}=await db.from('buddy_members').select('user',{count:'exact',head:true}).eq('read',r.id);if((count||0)>=MAX_MEMBERS)throw new ApiError(400,'This buddy read is full (20 readers).');const {error}=await db.from('buddy_members').insert({read:r.id,user:u.id,reached:0,joined:now()});if(error)throw error;return json(req,{ok:true})}
 const m=await member(r.id);if(!m)throw new ApiError(403,'Join this buddy read first.');
 if(d.action==='leave'){if(r.owner===u.id)throw new ApiError(400,'You started this buddy read. Delete it instead.');const {error}=await db.from('buddy_members').delete().eq('read',r.id).eq('user',u.id);if(error)throw error;return json(req,{ok:true})}
 if(d.action==='delete'){if(r.owner!==u.id&&!u.admin)throw new ApiError(403,'Only the person who started it can delete it.');await db.from('buddy_posts').delete().eq('read',r.id);await db.from('buddy_members').delete().eq('read',r.id);const {error}=await db.from('buddy_reads').delete().eq('id',r.id);if(error)throw error;return json(req,{ok:true})}
 const {data:b}=await db.from('books').select('chapter_count').eq('id',r.book).maybeSingle();const chapters=b?.chapter_count||0;
 if(d.action==='reached'){const ch=Number(d.chapter);if(!Number.isInteger(ch)||ch<0||ch>chapters)throw new ApiError(400,'Pick a chapter.');const {error}=await db.from('buddy_members').update({reached:ch}).eq('read',r.id).eq('user',u.id);if(error)throw error;return json(req,{ok:true})}
 if(d.action==='post'){const ch=Number(d.chapter);if(!Number.isInteger(ch)||ch<1||ch>chapters)throw new ApiError(400,'Pick a chapter.');const text=String(d.text||'').trim();if(!text)throw new ApiError(400,'Write something first.');if(text.length>1000)throw new ApiError(400,'Keep it under 1,000 characters.');await rateLimit(u.id,'buddy-post',30,3600);
  const id=crypto.randomUUID();const held=await inspectContent(u.id,'buddy_post',id,text);const {error}=await db.from('buddy_posts').insert({id,read:r.id,chapter:ch,user:u.id,text,created:now()});if(error)throw error;
  // Writing about a chapter means you've reached it.
  if((m.reached||0)<ch)await db.from('buddy_members').update({reached:ch}).eq('read',r.id).eq('user',u.id);
  return json(req,{ok:true,held})}
 if(d.action==='delete_post'){const {data:p}=await db.from('buddy_posts').select('user').eq('id',String(d.post||'')).eq('read',r.id).maybeSingle();if(!p)throw new ApiError(404,'Comment not found.');if(p.user!==u.id&&r.owner!==u.id&&!u.admin)throw new ApiError(403,'You can delete your own comments.');const {error}=await db.from('buddy_posts').delete().eq('id',String(d.post));if(error)throw error;return json(req,{ok:true})}
 throw new ApiError(400,'Unknown action.');
}
