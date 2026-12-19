'use client';
// Create account / sign in as a popup over the current page, so new readers never leave what they were doing.
// signIn() opens it; the /login page stays for email links and password resets.
import {FormEvent,useEffect,useState} from 'react';
import {trackEvent} from '../analytics-client';
import {saveSession,supabaseBrowserConfig} from './supabase-browser';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
export const AUTH_EVENT='cmz-auth';
export default function AuthModal(){
 const [open,setOpen]=useState(false),[mode,setMode]=useState<'signup'|'login'>('signup'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[pitch,setPitch]=useState<{title?:string;lead?:string;cta?:string}>({}),[show,setShow]=useState(false),[typed,setTyped]=useState(false),[src,setSrc]=useState('button');
 useEffect(()=>{const on=(e:Event)=>{const d=(e as CustomEvent).detail||{},m=d.mode;setMode(m==='login'?'login':'signup');const from=String(d.source||'button');setSrc(from);setTyped(false);setPitch({title:d.title,lead:d.lead,cta:d.cta});setShow(false);setMessage('');setOpen(true);trackEvent('click',{code:'signup_open_'+from})};(window as any).__cmzAuth=true;window.addEventListener(AUTH_EVENT,on);return()=>{(window as any).__cmzAuth=false;window.removeEventListener(AUTH_EVENT,on)}},[]);
 const api=supabaseBrowserConfig.url,key=supabaseBrowserConfig.publishableKey,base=supabaseBrowserConfig.basePath();
 async function submit(e:FormEvent){e.preventDefault();trackEvent('click',{code:'signup_submit_'+mode});setBusy(true);setMessage('');try{
  const redirect=encodeURIComponent(location.origin+base+'login/');
  const r=await fetch(mode==='login'?api+'/auth/v1/token?grant_type=password':api+'/auth/v1/signup?redirect_to='+redirect,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(mode==='login'?{email,password}:{email,password,data:{full_name:'Reader '+(1000+Math.floor(Math.random()*9000))}})}),d=await r.json();
  if(!r.ok)throw Error(d.msg||d.error_description||d.message||'Could not complete this request.');
  if(d.access_token){saveSession(d);trackEvent(mode==='signup'?'signup_completed':'signin_completed',{code:src});try{sessionStorage.setItem('cmz-welcome',mode)}catch{}location.reload();return}
  trackEvent('click',{code:'signup_email_confirm'});setMessage('Almost there: check your email to confirm your account, then sign in here.');setMode('login');
 }catch(err){trackEvent('action_error',{code:'auth_modal_'+mode});setMessage(err instanceof Error?err.message:'Could not sign in.')}finally{setBusy(false)}}
 const signup=mode==='signup';
 return <Dialog open={open} onOpenChange={v=>{if(busy)return;if(!v)trackEvent('click',{code:(typed?'signup_closed_typed_':'signup_closed_empty_')+src});setOpen(v)}}><DialogContent className="p-dialog auth-modal">
  <DialogTitle>{signup?pitch.title||'Create your free account':'Welcome back'}</DialogTitle>
  <DialogDescription>{signup?pitch.lead||'Your ratings so far come with you. Takes 20 seconds.':'Sign in to pick up where you left off.'}</DialogDescription>
  <div className="am-switch" role="tablist"><button type="button" role="tab" aria-selected={signup} onClick={()=>{setMode('signup');setMessage('')}}>Create account</button><button type="button" role="tab" aria-selected={!signup} onClick={()=>{setMode('login');setMessage('')}}>Sign in</button></div>
  <form className="am-form" onSubmit={submit} onInput={()=>{if(!typed){setTyped(true);trackEvent('click',{code:'signup_typed_'+mode});if(mode==='signup')trackEvent('signup_started',{code:src})}}}>
   
   <label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
   <label>Password<span className="am-pass"><input type={show?'text':'password'} minLength={8} autoComplete={signup?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} required/><button type="button" className="am-show" aria-pressed={show} onClick={()=>setShow(v=>!v)}>{show?'Hide':'Show'}</button></span>{signup&&<small>At least 8 characters.</small>}</label>
   
   {message&&<p role="status" className="am-msg">{message}</p>}
   <button className="p-primary am-submit" disabled={busy}>{busy?'Please wait…':signup?pitch.cta||'Create free account':'Sign in'}</button>{signup&&pitch.cta&&<button type="button" className="am-later" onClick={()=>{trackEvent('click',{code:(typed?'signup_closed_typed_':'signup_closed_empty_')+src});setOpen(false)}}>Not now</button>}
   {signup&&<p className="am-legal">By creating an account you agree to the <a href={base+'terms/'} target="_blank" rel="noopener">Terms of Service</a> and <a href={base+'privacy/'} target="_blank" rel="noopener">Privacy Policy</a>. You can pick your display name on your profile.</p>}
  </form>
  {!signup&&<a className="am-forgot" href={base+'login/?mode=forgot'}>Forgot password?</a>}
 </DialogContent></Dialog>;
}
