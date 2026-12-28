// Reader-made book lists: a title, a short description and up to 100 books in order, each with an optional note.
// Lists are public. Text goes through the same automatic check as other posts, and a held or removed
// moderation case hides the list from everyone but its owner.
import {db,ApiError,json,who,rateLimit,inspectContent,parseJson,bookCover} from './shared.ts';

const now=()=>new Date().toISOString();
const MAX_ITEMS=100;

async function hiddenIds(ids:string[]){if(!ids.length)return new Set<string>();const {data,error}=await db.from('moderation_cases').select('target').eq('kind','list').in('target',ids).in('state',['held','removed']);if(error)throw error;return new Set((data||[]).map((c:any)=>c.target))}
async function names(ids:string[]){if(!ids.length)return new Map<string,string>();const {data}=await db.from('profiles').select('id,name').in('id',[...new Set(ids)]);return new Map((data||[]).map((p:any)=>[p.id,p.name||'Reader']))}

export async function lists(req:Request){
 const url=new URL(req.url);
 if(req.method==='GET'){
  const u=await who(req,true,true),id=url.searchParams.get('id')||'',book=url.searchParams.get('book')||'';
  if(id){
   const {data:l,error}=await db.from('reading_lists').select('*').eq('id',id).maybeSingle();if(error)throw error;if(!l)throw new ApiError(404,'List not found.');
   const mine=!!u&&u.id===l.owner;if(!mine&&!u?.admin&&(await hiddenIds([id])).has(id))throw new ApiError(404,'List not found.');
   const {data:items,error:e2}=await db.from('reading_list_items').select('book,position,note').eq('list',id).order('position',{ascending:true});if(e2)throw e2;
   const ids=(items||[]).map((x:any)=>x.book);const {data:bs,error:e3}=ids.length?await db.from('books').select('id,title,author,chapter_count,status,cover_key,mime').eq('status','approved').in('id',ids):{data:[],error:null};if(e3)throw e3;
   const byId=new Map((bs||[]).map((b:any)=>[b.id,bookCover(req,b)]));const owner=(await names([l.owner])).get(l.owner)||'Reader';
   return json(req,{list:{id:l.id,title:l.title,description:l.description,owner:l.owner,ownerName:owner,updated:l.updated,mine},items:(items||[]).filter((x:any)=>byId.has(x.book)).map((x:any)=>({book:byId.get(x.book),note:x.note||''}))});
  }
  // Browse: recent lists with at least one book, the reader's own lists, and (with ?book=) lists that include a book.
  const {data:all,error}=await db.from('reading_lists').select('id,title,description,owner,updated').order('updated',{ascending:false}).limit(200);if(error)throw error;
  const listIds=(all||[]).map((l:any)=>l.id);const {data:its,error:e2}=listIds.length?await db.from('reading_list_items').select('list,book,position').in('list',listIds).order('position',{ascending:true}):{data:[],error:null};if(e2)throw e2;
  const per=new Map<string,string[]>();for(const it of its||[]){const l=per.get(it.list)||[];l.push(it.book);per.set(it.list,l)}
  const hidden=await hiddenIds(listIds),who2=await names((all||[]).map((l:any)=>l.owner));
  const coverIds=[...new Set([...per.values()].flatMap(l=>l.slice(0,4)))];const {data:cb}=coverIds.length?await db.from('books').select('id,title,author,chapter_count,status,cover_key,mime').eq('status','approved').in('id',coverIds):{data:[]};const covers=new Map((cb||[]).map((b:any)=>[b.id,bookCover(req,b)]));
  const shape=(l:any)=>({id:l.id,title:l.title,description:l.description,owner:l.owner,ownerName:who2.get(l.owner)||'Reader',updated:l.updated,count:(per.get(l.id)||[]).length,covers:(per.get(l.id)||[]).slice(0,4).map(b=>covers.get(b)).filter(Boolean)});
  const visible=(all||[]).filter((l:any)=>!hidden.has(l.id)||(u&&l.owner===u.id));
  return json(req,{
   recent:visible.filter((l:any)=>(per.get(l.id)||[]).length>0&&!hidden.has(l.id)).slice(0,30).map(shape),
   mine:u?visible.filter((l:any)=>l.owner===u.id).map(shape):[],
   withBook:book?visible.filter((l:any)=>!hidden.has(l.id)&&(per.get(l.id)||[]).includes(book)).slice(0,10).map(shape):[]});
 }
 if(req.method!=='POST')throw new ApiError(405,'Method not allowed.');
 const u=(await who(req,false,true))!;if(u.anonymous)throw new ApiError(401,'Create a free account to make lists. Your ratings come with you.');
 const d=await parseJson(req);await rateLimit(u.id,'lists',120,3600);
 const own=async(id:string)=>{const {data,error}=await db.from('reading_lists').select('*').eq('id',id).maybeSingle();if(error)throw error;if(!data)throw new ApiError(404,'List not found.');if(data.owner!==u.id&&!u.admin)throw new ApiError(403,'Only the person who made this list can change it.');return data};
 const text=(v:any,max:number,label:string,req=false)=>{const s=String(v??'').trim().replace(/\s+\n/g,'\n');if(req&&!s)throw new ApiError(400,`Give the list a ${label}.`);if(s.length>max)throw new ApiError(400,`Keep the ${label} under ${max} characters.`);return s};
 const touch=(id:string)=>db.from('reading_lists').update({updated:now()}).eq('id',id);
 if(d.action==='create'||d.action==='update'){const title=text(d.title,80,'title',true),description=text(d.description,500,'description');
  if(d.action==='create'){const {count}=await db.from('reading_lists').select('id',{count:'exact',head:true}).eq('owner',u.id);if((count||0)>=50)throw new ApiError(400,'You can have up to 50 lists.');await rateLimit(u.id,'list-create',10,86400);const id=crypto.randomUUID();await inspectContent(u.id,'list',id,`${title}\n${description}`);const {error}=await db.from('reading_lists').insert({id,owner:u.id,title,description,created:now(),updated:now()});if(error)throw error;
   if(d.book){const {data:b}=await db.from('books').select('id').eq('id',String(d.book)).eq('status','approved').maybeSingle();if(b){const {error:ie}=await db.from('reading_list_items').insert({list:id,book:b.id,position:1,note:''});if(ie)throw ie}}
   return json(req,{ok:true,id})}
  const l=await own(String(d.id||''));await inspectContent(u.id,'list',l.id,`${title}\n${description}`);const {error}=await db.from('reading_lists').update({title,description,updated:now()}).eq('id',l.id);if(error)throw error;return json(req,{ok:true,id:l.id})}
 if(d.action==='delete'){const l=await own(String(d.id||''));await db.from('reading_list_items').delete().eq('list',l.id);const {error}=await db.from('reading_lists').delete().eq('id',l.id);if(error)throw error;return json(req,{ok:true})}
 const l=await own(String(d.id||''));const book=String(d.book||'');
 if(d.action==='add'){const {data:b,error:be}=await db.from('books').select('id').eq('id',book).eq('status','approved').maybeSingle();if(be)throw be;if(!b)throw new ApiError(404,'Book not found.');
  const {data:its}=await db.from('reading_list_items').select('book,position').eq('list',l.id);if((its||[]).some((x:any)=>x.book===book))return json(req,{ok:true,already:true});if((its||[]).length>=MAX_ITEMS)throw new ApiError(400,`A list holds up to ${MAX_ITEMS} books.`);
  const note=text(d.note,280,'note');if(note)await inspectContent(u.id,'list',l.id,note);
  const pos=Math.max(0,...(its||[]).map((x:any)=>x.position))+1;const {error}=await db.from('reading_list_items').insert({list:l.id,book,position:pos,note});if(error)throw error;await touch(l.id);return json(req,{ok:true})}
 if(d.action==='note'){const note=text(d.note,280,'note');if(note)await inspectContent(u.id,'list',l.id,note);const {error}=await db.from('reading_list_items').update({note}).eq('list',l.id).eq('book',book);if(error)throw error;await touch(l.id);return json(req,{ok:true})}
 if(d.action==='remove'){const {error}=await db.from('reading_list_items').delete().eq('list',l.id).eq('book',book);if(error)throw error;await touch(l.id);return json(req,{ok:true})}
 if(d.action==='move'){const {data:its,error:e}=await db.from('reading_list_items').select('book,position').eq('list',l.id).order('position',{ascending:true});if(e)throw e;const arr=(its||[]).map((x:any)=>x.book),i=arr.indexOf(book),j=i+(d.dir==='up'?-1:1);if(i<0||j<0||j>=arr.length)return json(req,{ok:true});[arr[i],arr[j]]=[arr[j],arr[i]];for(let k=0;k<arr.length;k++){const {error}=await db.from('reading_list_items').update({position:k+1}).eq('list',l.id).eq('book',arr[k]);if(error)throw error}await touch(l.id);return json(req,{ok:true})}
 throw new ApiError(400,'Unknown action.');
}
