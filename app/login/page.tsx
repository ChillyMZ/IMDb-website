'use client';
import './login.css';
import {trackEvent} from '../analytics-client';
import {FormEvent,useEffect,useState} from 'react';
import {saveSession,supabaseBrowserConfig,currentSession,clearSession} from '../live/supabase-browser';

type Mode='login'|'signup'|'forgot'|'reset';
function returnPath(){
 const base=supabaseBrowserConfig.basePath(),raw=new URLSearchParams(location.search).get('return_to')||base;
 try{const u=new URL(raw,location.origin);return u.origin===location.origin&&u.pathname.startsWith(base)&&!u.pathname.includes('/login')?u.pathname+u.search+u.hash:base}catch{return base}
}
export default function LoginPage(){
 const [agreed,setAgreed]=useState(false),[googleOn,setGoogleOn]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState(''),[mode,setMode]=useState<Mode>('signup'),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const api=supabaseBrowserConfig.url,key=supabaseBrowserConfig.publishableKey;
 useEffect(()=>{fetch(api+'/auth/v1/settings',{headers:{apikey:key}}).then(r=>r.ok?r.json():null).then(d=>setGoogleOn(!!d?.external?.google)).catch(()=>{})},[]);
 useEffect(()=>{const m=new URLSearchParams(location.search).get('mode');if(m==='login'||m==='forgot')setMode(m)},[]);
 useEffect(()=>{
  const h=new URLSearchParams(location.hash.replace(/^#/,''));
  if(h.get('error_description')){setMessage(h.get('error_description')!);history.replaceState({},'',location.pathname+location.search);return}
  const access=h.get('access_token'),refresh=h.get('refresh_token');
  if(access){saveSession({access_token:access,refresh_token:refresh||undefined,expires_in:Number(h.get('expires_in')||3600),token_type:h.get('token_type')||'bearer'});history.replaceState({},'',location.pathname+location.search);if(['recovery','invite'].includes(h.get('type')||''))setMode('reset');else{let back='';try{back=sessionStorage.getItem('cmz-return')||'';sessionStorage.removeItem('cmz-return')}catch{}location.href=back||returnPath()}}
 },[]);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage('');try{
  const redirect=encodeURIComponent(location.origin+supabaseBrowserConfig.basePath()+'login/');
  const endpoint=mode==='login'?api+'/auth/v1/token?grant_type=password':mode==='signup'?api+'/auth/v1/signup?redirect_to='+redirect:mode==='forgot'?api+'/auth/v1/recover?redirect_to='+redirect:api+'/auth/v1/user';
  const headers:Record<string,string>={apikey:key,'Content-Type':'application/json'};
  if(mode==='reset'){const session=currentSession();if(!session?.access_token)throw Error('Open a new password reset link from your email.');headers.Authorization='Bearer '+session.access_token;}
  const body=mode==='login'?{email,password}:mode==='signup'?{email,password,data:{full_name:name.trim()||'Reader'}}:mode==='forgot'?{email}:{password};
  const r=await fetch(endpoint,{method:mode==='reset'?'PUT':'POST',headers,body:JSON.stringify(body)}),d=await r.json();
  if(!r.ok)throw Error(d.msg||d.error_description||d.message||'Could not complete this request.');
  if(mode==='forgot'){setMessage('If this account exists, check your email for a password reset link.');return}
  if(mode==='reset'){clearSession();setPassword('');setMode('login');setMessage('Password saved. Sign in with your new password.');return}
  if(d.access_token){saveSession(d);trackEvent(mode==='signup'?'signup_completed':'signin_completed');location.href=returnPath();return}
  setMessage('Check your email to confirm your account, then come back and sign in.');setMode('login');
 }catch(err){trackEvent('action_error',{code:'auth_'+mode});setMessage(err instanceof Error?err.message:'Could not sign in.')}finally{setBusy(false)}}
 const heading=mode==='login'?'Sign in':mode==='signup'?'Welcome to ChillyMZ':mode==='forgot'?'Reset your password':'Choose a password';
 const base=supabaseBrowserConfig.basePath();
 // Google sign-in: only shown once the Google provider is switched on in Supabase.
 function google(){if(mode==='signup'&&!agreed){setMessage('Please agree to the Terms of Service first.');return}try{sessionStorage.setItem('cmz-return',returnPath())}catch{}if(mode==='signup')trackEvent('signup_started');location.href=api+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(location.origin+base+'login/')}
 const googleButton=googleOn&&(mode==='login'||mode==='signup')?<><button type="button" className="auth-google" onClick={google}><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Continue with Google</button><div className="auth-or"><span>or use email</span></div></>:null;
 const legal=<div className="auth-legal"><a href={base+'terms/'} target="_blank" rel="noopener">Terms of Service</a><a href={base+'privacy/'} target="_blank" rel="noopener">Privacy Policy</a></div>;
 return <main id="main-content" className="auth-page"><a href={base} className="auth-brand">ChillyMZ<span>●</span></a><section className="auth-card"><h1>{heading}</h1>
  {mode==='signup'?<><p>By creating an account, you agree to our Terms of Service and acknowledge our Privacy Policy.</p>{legal}<label className="auth-agree"><input type="checkbox" checked={agreed} onChange={e=>{setAgreed(e.target.checked);setMessage('')}}/><span>I agree to the Terms of Service.</span></label></>:<p>Rate chapters, keep your diary, and join discussions.</p>}
  {googleButton}
  <form className="auth-form" onSubmit={e=>{if(mode==='signup'&&!agreed){e.preventDefault();setMessage('Please agree to the Terms of Service first.');return}submit(e)}}>{mode==='signup'&&<label>Display name<input maxLength={80} value={name} onChange={e=>setName(e.target.value)} required/></label>}{mode!=='reset'&&<label>Email<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>}{mode!=='forgot'&&<label>Password<input type="password" minLength={8} autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} required/></label>}{message&&<p role="status">{message}</p>}<button className={'auth-submit'+(mode==='signup'?' auth-create'+(agreed?'':' off'):'')} disabled={busy}>{busy?'Please wait…':mode==='forgot'?'Send reset link':mode==='reset'?'Save password':mode==='signup'?'Create Account':heading}</button></form>
  {mode==='login'&&<p className="auth-fine">By continuing, you agree to our <a href={base+'terms/'} target="_blank" rel="noopener">Terms of Service</a> and <a href={base+'privacy/'} target="_blank" rel="noopener">Privacy Policy</a>.</p>}
  {(mode==='login'||mode==='signup')&&<button onClick={()=>{setMessage('');setMode('forgot')}}>Forgot password?</button>}<button style={{marginTop:12}} onClick={()=>{setMessage('');setMode(mode==='login'?'signup':'login');if(mode==='login')trackEvent('signup_started')}}>{mode==='login'?'New here? Create an account':'Back to sign in'}</button><p><a href={base}>Browse books as a guest</a></p></section></main>;
}
