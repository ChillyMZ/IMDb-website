// Activity feed (everyone, or readers you follow) and "readers like you".
import {db,json,who,visibility,reviewKey,bookCover} from './shared.ts';

type Item={id:string;type:'rated'|'finished'|'review'|'post'|'goal';at:string;user:string;book?:string;chapter?:number;count?:number;avg?:number;text?:string;target?:string;spoiler?:boolean};

export async function feed(req:Request,ownerIds:()=>Promise<string[]>){
 const u=await who(req,true,true),url=new URL(req.url),scope=url.searchParams.get('scope')==='following'?'following':'everyone';
 const since=new Date(Date.now()-30*864e5).toISOString();
 let only:string[]|null=null;
 if(scope==='following'){if(!u)return json(req,{items:[],people:{},books:{},similar:[],scope,following:0});const {data:f,error}=await db.from('follows').select('followee').eq('follower',u.id);if(error)throw error;only=(f||[]).map((x:any)=>x.followee);if(!only.length)return json(req,{items:[],people:{},books:{},similar:await similar(u.id),scope,following:0})}
 const lim=<T,>(q:T)=>only?(q as any).in('user',only):q;
 const [{data:rs,error:e1},{data:fin,error:e2},{data:rev,error:e3},{data:posts,error:e4},{data:goals,error:e5}]=await Promise.all([
  lim(db.from('ratings').select('user,book,chapter,score,date,counted').gte('date',since).order('date',{ascending:false}).limit(3000)),
  lim(db.from('finished_books').select('user,book,finished').gte('finished',since)),
  lim(db.from('chapter_reviews').select('user,book,chapter,body,spoiler,updated').gte('updated',since).order('updated',{ascending:false}).limit(100)),
  lim(db.from('discussions').select('id,user,title,book,created').gte('created',since).order('created',{ascending:false}).limit(100)),
  lim(db.from('reading_goals').select('user,year,target,updated').gte('updated',since))]);
 const err=e1||e2||e3||e4||e5;if(err)throw err;
 const ids=[...new Set([...(rs||[]),...(fin||[]),...(rev||[]),...(posts||[]),...(goals||[])].map((r:any)=>r.user))];
 const prof:any[]=[];for(let i=0;i<ids.length;i+=200){const {data,error}=await db.from('profiles').select('id,name,activity_public,anonymous').in('id',ids.slice(i,i+200));if(error)throw error;prof.push(...(data||[]))}
 const owners=await ownerIds();
 const pm=new Map(prof.map((p:any)=>[p.id,p]));
 // Named accounts only, and only readers who haven't hidden their activity.
 const shown=(id:string)=>{const p:any=pm.get(id);return !!p&&!p.anonymous&&!!p.name&&p.name!=='Guest reader'&&p.activity_public!==false};
 const items:Item[]=[];
 const groups=new Map<string,{user:string;book:string;day:string;at:string;n:number;sum:number}>();
 for(const r of rs||[]){if(!r.counted&&!owners.includes(r.user))continue;const day=String(r.date).slice(0,10),k=r.user+'|'+r.book+'|'+day;const g=groups.get(k)||{user:r.user,book:r.book,day,at:r.date,n:0,sum:0};g.n++;g.sum+=r.score/10;if(r.date>g.at)g.at=r.date;groups.set(k,g)}
 for(const g of groups.values())items.push({id:'r:'+g.user+':'+g.book+':'+g.day,type:'rated',at:g.at,user:g.user,book:g.book,count:g.n,avg:Math.round(g.sum/g.n*10)/10});
 for(const f of fin||[])items.push({id:'f:'+f.user+':'+f.book,type:'finished',at:f.finished,user:f.user,book:f.book});
 const revOk=await visibility(u?.id||'','review',rev||[],(r:any)=>reviewKey(r.user,r.book,r.chapter));
 for(const r of revOk)items.push({id:'v:'+r.user+':'+r.book+':'+r.chapter,type:'review',at:r.updated,user:r.user,book:r.book,chapter:r.chapter,spoiler:!!r.spoiler,text:r.spoiler?'':String(r.body).slice(0,220)});
 const postOk=await visibility(u?.id||'','post',posts||[],(p:any)=>p.id);
 for(const p of postOk)items.push({id:'p:'+p.id,type:'post',at:p.created,user:p.user,book:p.book||undefined,text:p.title,target:p.id});
 for(const g of goals||[])items.push({id:'g:'+g.user+':'+g.year,type:'goal',at:g.updated,user:g.user,count:g.target,text:String(g.year)});
 const list=items.filter(i=>shown(i.user)).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,60);
 const bookIds=[...new Set(list.map(i=>i.book).filter(Boolean))] as string[];
 const {data:bk,error:be}=bookIds.length?await db.from('books').select('*').in('id',bookIds):{data:[],error:null};if(be)throw be;
 const books=Object.fromEntries((bk||[]).map((b:any)=>{const c:any=bookCover(req,b);return [b.id,{id:c.id,title:c.title,author:c.author,cover:c.cover,chapter_count:c.chapter_count,status:c.status}]}));
 const people=Object.fromEntries([...new Set(list.map(i=>i.user))].map(id=>[id,{id,name:(pm.get(id) as any)?.name||'Reader'}]));
 return json(req,{items:list.filter(i=>!i.book||books[i.book]),people,books,similar:u&&!u.anonymous?await similar(u.id):[],scope,following:only?.length??null});
}

// Readers whose book averages sit closest to yours, over books you both rated.
export async function similar(me:string){
 const {data:mine,error}=await db.from('ratings').select('book,score').eq('user',me);if(error)throw error;
 if(!mine?.length)return [];
 const avg=(rows:any[])=>{const m=new Map<string,{s:number;n:number}>();for(const r of rows){const x=m.get(r.book)||{s:0,n:0};x.s+=r.score/10;x.n++;m.set(r.book,x)}return new Map([...m].map(([k,v])=>[k,v.s/v.n]))};
 const my=avg(mine);
 const {data:others,error:e2}=await db.from('ratings').select('user,book,score').in('book',[...my.keys()]).neq('user',me).eq('counted',true).limit(20000);if(e2)throw e2;
 const by=new Map<string,any[]>();for(const r of others||[]){const a=by.get(r.user)||[];a.push(r);by.set(r.user,a)}
 const scored:{id:string;shared:number;agree:number}[]=[];
 for(const [id,rows] of by){const theirs=avg(rows);const shared=[...theirs.keys()].filter(b=>my.has(b));if(!shared.length)continue;const diff=shared.reduce((t,b)=>t+Math.abs(my.get(b)!-theirs.get(b)!),0)/shared.length;scored.push({id,shared:shared.length,agree:Math.max(0,Math.round(100-diff*25))})}
 const {data:prof}=await db.from('profiles').select('id,name,activity_public').in('id',scored.map(s=>s.id).slice(0,500));
 const pm=new Map((prof||[]).map((p:any)=>[p.id,p]));
 return scored.filter(s=>{const p:any=pm.get(s.id);return p&&p.name&&p.name!=='Guest reader'&&p.activity_public!==false}).sort((a,b)=>b.shared*b.agree-a.shared*a.agree).slice(0,6).map(s=>({...s,name:(pm.get(s.id) as any).name}));
}
