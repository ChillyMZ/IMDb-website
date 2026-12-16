'use client';
// Profile: opt in to the Sunday email. The owner can also preview this week's email.
import {useEffect,useState} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';

export default function WeeklyEmail({on,account,admin,onChange,onJoin}:{on:boolean;account:boolean;admin:boolean;onChange:(v:boolean)=>Promise<unknown>;onJoin:()=>void}){
 const [val,setVal]=useState(on);useEffect(()=>setVal(on),[on]);
 const [busy,setBusy]=useState(false),[preview,setPreview]=useState<{subject:string;html:string;configured:boolean}|null>(null),[err,setErr]=useState('');
 async function toggle(){const next=!val;setVal(next);setBusy(true);try{const ok=await onChange(next);if(ok===false)setVal(!next)}finally{setBusy(false)}}
 async function show(){setErr('');try{const r=await fetch('/api/digest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview'})}),d=await r.json();if(!r.ok)throw Error(d.error);setPreview(d)}catch(e){setErr(e instanceof Error?e.message:'Could not load the preview.')}}
 return <section className="p-panel weekly-email" aria-labelledby="we-h"><h2 id="we-h">Weekly email</h2>
  <p>One email on Sunday: your week, your reading goal and the Chapter of the Week. Nothing else, and you can stop it any time.</p>
  {account?<label className="we-toggle"><input type="checkbox" checked={val} aria-busy={busy} onChange={toggle}/><span>Send me the Sunday email</span></label>:<button type="button" onClick={onJoin}>Create a free account to get it</button>}
  {admin&&<button type="button" className="goal-change" onClick={show}>Preview this week’s email</button>}{err&&<p role="alert">{err}</p>}
  <Dialog open={!!preview} onOpenChange={v=>!v&&setPreview(null)}><DialogContent className="p-dialog we-preview"><DialogTitle>{preview?.subject}</DialogTitle><DialogDescription>{preview?.configured?'Sending is set up. This is your own copy.':'Sending isn’t set up yet: add RESEND_API_KEY and DIGEST_FROM in Supabase. This is your own copy.'}</DialogDescription>{preview&&<iframe title="Email preview" srcDoc={preview.html} sandbox=""/>}</DialogContent></Dialog>
 </section>;
}
