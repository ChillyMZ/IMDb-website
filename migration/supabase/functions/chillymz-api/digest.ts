// Weekly email (opt-in). Sent on Sundays by pg_cron, which calls POST /digest {action:'send'} with the
// x-cron-token stored in site_settings. Needs the RESEND_API_KEY and DIGEST_FROM function secrets.
const SITE='https://chillymz.github.io/IMDb-website/';
const esc=(s:string)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'} as any)[c]);
export type DigestData={name:string;token:string;week:{chapters:number;books:number;best?:{title:string;chapter:number;score:number}};goal?:{year:number;target:number;done:number};cotw?:{title:string;book:string;chapter:number;count:number;average:number|null;rated:boolean}};
export function subjectOf(d:DigestData){return d.week.chapters?`Your week on ChillyMZ: ${d.week.chapters} ${d.week.chapters===1?'chapter':'chapters'} rated`:d.cotw?`This week’s chapter: ${d.cotw.title}, chapter ${d.cotw.chapter}`:'Your week on ChillyMZ'}
export function unsubscribeUrl(token:string){return SITE+'unsubscribe/?t='+encodeURIComponent(token)}
export function digestHtml(d:DigestData){
 const p=(s:string,style='')=>`<p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:#2a2723;${style}">${s}</p>`;
 const card=(inner:string)=>`<div style="background:#fffdf8;border:1px solid #e4ddd0;border-radius:4px;padding:16px 18px;margin:0 0 16px">${inner}</div>`;
 const kicker=(s:string)=>`<div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;color:#6e675d;margin:0 0 6px">${s}</div>`;
 const btn=(href:string,label:string)=>`<a href="${href}" style="display:inline-block;background:#2f6f78;color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:12px 20px;border-radius:3px">${esc(label)}</a>`;
 let body=p(`Hi ${esc(d.name||'there')},`);
 body+=card(kicker('Your week')+(d.week.chapters?p(`You rated <b>${d.week.chapters}</b> ${d.week.chapters===1?'chapter':'chapters'} across ${d.week.books} ${d.week.books===1?'book':'books'}.`,'margin:0')+(d.week.best?p(`Best of the week: ${esc(d.week.best.title)}, chapter ${d.week.best.chapter} (${d.week.best.score.toFixed(1)}).`,'margin:8px 0 0;color:#6e675d'):''):p('No ratings this week. One chapter keeps your streak going.','margin:0')));
 if(d.goal)body+=card(kicker(`${d.goal.year} reading goal`)+p(`<b>${d.goal.done}</b> of ${d.goal.target} books finished.`,'margin:0'));
 if(d.cotw){const link=`${SITE}?book=${encodeURIComponent(d.cotw.book)}&chapter=${d.cotw.chapter}`;body+=card(kicker('Chapter of the Week')+p(`<b>${esc(d.cotw.title)}</b>, chapter ${d.cotw.chapter}`,'margin:0 0 6px;font-family:Georgia,serif;font-size:20px')+p(d.cotw.count?`${d.cotw.count} ${d.cotw.count===1?'reader has':'readers have'} rated it so far${d.cotw.average!==null?`, averaging ${d.cotw.average.toFixed(2)}`:''}.`:'Nobody has rated it yet this week.','color:#6e675d')+btn(link,d.cotw.rated?'See how it’s scoring':`Rate chapter ${d.cotw.chapter}`))}
 else body+=`<div style="margin:0 0 16px">${btn(SITE,'Open ChillyMZ')}</div>`;
 const foot=`<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#6e675d">You get this because you turned on the weekly email on ChillyMZ. <a href="${unsubscribeUrl(d.token)}" style="color:#2f6f78">Unsubscribe</a>. No ads, ever.</p>`;
 return `<!doctype html><html><body style="margin:0;background:#f6f2ea"><div style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif"><div style="font-family:Georgia,serif;font-size:26px;color:#1c1a17;margin:0 0 18px">ChillyMZ</div>${body}${foot}</div></body></html>`;
}
export function digestText(d:DigestData){
 const l=[`Hi ${d.name||'there'},`,'',d.week.chapters?`This week you rated ${d.week.chapters} chapters across ${d.week.books} books.`:'No ratings this week. One chapter keeps your streak going.'];
 if(d.goal)l.push(`${d.goal.year} reading goal: ${d.goal.done} of ${d.goal.target} books.`);
 if(d.cotw)l.push('',`Chapter of the Week: ${d.cotw.title}, chapter ${d.cotw.chapter}`,`${SITE}?book=${encodeURIComponent(d.cotw.book)}&chapter=${d.cotw.chapter}`);
 l.push('',`Unsubscribe: ${unsubscribeUrl(d.token)}`);return l.join('\n');
}
