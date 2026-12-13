'use client';
import {supabaseBrowserConfig,signOut} from './supabase-browser';

export async function browseAsGuest(){await signOut();window.location.href=supabaseBrowserConfig.basePath()}

export function signIn(mode:'signup'|'login'='signup',source='button',pitch:{title?:string;lead?:string}={}){
 // The popup when the page has it; the full login page otherwise.
 if((window as any).__cmzAuth){window.dispatchEvent(new CustomEvent('cmz-auth',{detail:{mode,source,...pitch}}));return}
 const returnTo=window.location.pathname+window.location.search+window.location.hash;
 const base=supabaseBrowserConfig.basePath();
 window.location.href=base+'login/?return_to='+encodeURIComponent(returnTo)+(mode==='signup'?'&mode=signup':'');
}
export function SignInLink({children='Sign in',source='signin_link'}:{children?:React.ReactNode;source?:string}){
 return <button type="button" className="live-sign-in" onClick={()=>signIn('signup',source)}>{children}</button>
}
