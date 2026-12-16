'use client';
import {useEffect,useState} from 'react';
import {supabaseBrowserConfig} from '../live/supabase-browser';
export default function Unsubscribe(){
 const [state,setState]=useState<'working'|'done'|'error'>('working'),[msg,setMsg]=useState('');
 useEffect(()=>{const t=new URLSearchParams(location.search).get('t')||'';fetch(supabaseBrowserConfig.url+'/functions/v1/chillymz-api/digest',{method:'POST',headers:{apikey:supabaseBrowserConfig.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({action:'unsubscribe',token:t})}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);setState('done')}).catch(e=>{setMsg(e instanceof Error?e.message:'Something went wrong.');setState('error')})},[]);
 const home=supabaseBrowserConfig.basePath();
 if(state==='working')return <p role="status">Unsubscribing…</p>;
 if(state==='error')return <><p role="alert">{msg} Turn the weekly email off under Profile instead.</p><p><a href={home}>Back to ChillyMZ</a></p></>;
 return <><p role="status">You’re unsubscribed. No more weekly emails.</p><p>Changed your mind? Turn it back on under Profile.</p><p><a href={home}>Back to ChillyMZ</a></p></>;
}
