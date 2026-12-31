'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, getAccountClient } from '@/lib/account';
import type { SupabaseClient, Session } from '@supabase/supabase-js';
import ProfileEditor from './profile-editor';


let client: SupabaseClient | undefined;

function authMessage(error: {code?:string; message:string}) {
  if (error.code === 'over_email_send_rate_limit' || /email rate limit/i.test(error.message)) {
    return 'WorkBridge has reached its email limit. Check your inbox and spam folder for an earlier link, or try again in about an hour. You can still sign in.';
  }
  return error.message;
}

export default function Account() {
  const [session,setSession] = useState<Session|null>(null);
  const [enter,setEnter] = useState(false);
  const [ready,setReady] = useState(false);
  const [googleEnabled,setGoogleEnabled] = useState(false);
  const [signup,setSignup] = useState(false);
  const [forgot,setForgot] = useState(false);
  const [changing,setChanging] = useState(false);
  const [sent,setSent] = useState(false);
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);

  useEffect(()=>{
    let active=true;
    let unsubscribe: (()=>void) | undefined;
    async function init(){
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const connection = await getAccountClient();
      if (!active) return;
      const {url,key}=connection;
      client=connection.client;
      const recovery=hash.get('type')==='recovery';
      setChanging(recovery);
      setEnter(!recovery && !new URLSearchParams(window.location.search).has('edit'));
      if (hash.has('error')) setNotice('This link is invalid or expired. Request a new link from the sign-in page.');

      fetch(url+'/auth/v1/settings',{headers:{apikey:key}})
        .then(res=>res.ok ? res.json() : null)
        .then(settings=>{if(active) setGoogleEnabled(settings?.external?.google===true);})
        .catch(()=>{ /* Email sign-in remains available. */ });
      const {data}=client.auth.onAuthStateChange((event,current)=>{
        if (!active) return;
        setSession(current);
        setReady(true);
        if (event==='PASSWORD_RECOVERY') {
          setChanging(true);
          setEnter(false);
          setNotice('');
        }
        if (current) {setForgot(false); setSignup(false); setSent(false);}
        if (event==='SIGNED_OUT') setChanging(false);
        if (event==='SIGNED_IN' || event==='SIGNED_OUT') setNotice('');
      });
      unsubscribe=()=>data.subscription.unsubscribe();
    }
    init().catch(()=>{if(active) setNotice('Account service unavailable. Please reload in a moment.');});
    return ()=>{ active=false; unsubscribe?.(); };
  },[]);

  async function authenticate(form?:FormData){
    if (!client || busy) return;
    setBusy(true);
    setNotice('');
    const redirectTo=window.location.origin+'/account';
    try {
      if (!form) {
        const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo}});
        if(error) setNotice(error.message);
        return;
      }
      const email=String(form.get('email')).trim();
      if (forgot) {
        const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo});
        if(error) setNotice(authMessage(error));
        else {
          setSent(true);
          setNotice('If this email is registered, check your inbox and spam folder. Open the reset link on this computer.');
        }
        return;
      }
      const credentials={email,password:String(form.get('password'))};
      const {data,error}=signup
        ? await client.auth.signUp({...credentials,options:{emailRedirectTo:redirectTo}})
        : await client.auth.signInWithPassword(credentials);
      if(error) setNotice(authMessage(error));
      else if(!data.session) {
        setSignup(false);
        setNotice('Check your email to confirm your account, then sign in.');
      }
    } catch { setNotice('Could not reach Supabase. Please retry.'); }
    finally { setBusy(false); }
  }

  async function changePassword(form: FormData) {
    if (!client || busy) return;
    const password=String(form.get('password'));
    if(password!==form.get('confirm')) return setNotice('The passwords do not match.');
    setBusy(true);
    try {
      const {error}=await client.auth.updateUser({password});
      if(error) return setNotice(authMessage(error));
      sessionStorage.removeItem('workbridge-demo');
      setNotice('Password updated. Opening your dashboard…');
      window.location.replace('/');
    } catch { setNotice('Could not update your password. Please try again.'); }
    finally { setBusy(false); }
  }

  return <main className="min-h-screen bg-[#F5F2EB] px-4 py-8 text-[#18221E]">
    <div className={session?'mx-auto max-w-2xl':'mx-auto max-w-md'}>
      <Link href="/" className="text-sm font-semibold">{session?'← Go to dashboard':'← WorkBridge'}</Link>
      <section className="mt-6 rounded-3xl border border-[#E6E2D8] bg-[#FBF9F5] p-6 shadow-sm sm:p-8 [&_input:not([type=checkbox]),&_textarea,&_select]:rounded-xl">
        <h1 className="text-2xl font-bold tracking-tight">{session?(changing?'Set a new password':'Your profile'):forgot?'Reset your password':signup?'Create your account':'Sign in to WorkBridge'}</h1>
        {notice && <p role="status" className="mt-4 text-sm">{notice}</p>}
        {ready && !session && window.location.hostname==="localhost" && <Link className="mt-3 block text-sm underline" href="/demo">Use a local demo account</Link>}
        {!ready && !notice && <p className="mt-4">Connecting…</p>}
        {session ? <>
          <div className="mb-6 mt-2 flex flex-wrap justify-between gap-2 text-sm text-[#4A5952]">
            <span>{session.user.email}</span>
            <button onClick={async()=>{const result=await client?.auth.signOut({scope:'local'}); if(result?.error) setNotice(result.error.message);}}>Sign out</button>
          </div>
          {changing ? <form className="grid gap-4 text-sm font-semibold" onSubmit={e=>{e.preventDefault();changePassword(new FormData(e.currentTarget));}}>
            <label>New password<input className="mt-1 block w-full border border-stone-300 bg-white p-3" name="password" type="password" autoComplete="new-password" required minLength={8}/></label>
            <label>Confirm password<input className="mt-1 block w-full border border-stone-300 bg-white p-3" name="confirm" type="password" autoComplete="new-password" required minLength={8}/></label>
            <button disabled={busy} className="rounded-full bg-[#0F352B] p-3 text-white">Update password</button>
            <button type="button" disabled={busy} onClick={()=>{setChanging(false);setNotice('');}}>Cancel</button>
          </form> : <>
            <button className="mb-5 text-sm font-semibold underline" onClick={()=>{setChanging(true);setNotice('');}}>Change password</button>
            <ProfileEditor key={session.user.id} token={session.access_token} api={api} enter={enter}
              defaultName={String(session.user.user_metadata.full_name || session.user.user_metadata.name || '')}/>
          </>}
        </> : ready && <form className="mt-6 grid gap-4 text-sm font-semibold" onSubmit={e=>{e.preventDefault(); authenticate(new FormData(e.currentTarget));}}>
          <label>Email<input className="mt-1 block w-full border border-stone-300 bg-white p-3" type="email" name="email" autoComplete="email" required/></label>
          {forgot ? <>
            <button disabled={busy || sent} className="rounded-full bg-[#0F352B] p-3 text-white disabled:opacity-60">{sent?'Link requested':'Send reset link'}</button>
            <button type="button" disabled={busy} onClick={()=>{setForgot(false);setSent(false);setNotice('');}}>Back to sign in</button>
          </> : <>
          <label>Password<input className="mt-1 block w-full border border-stone-300 bg-white p-3" type="password" name="password" autoComplete={signup?'new-password':'current-password'} required minLength={6}/></label>
          {!signup && <button type="button" disabled={busy} className="justify-self-end text-[#0F5744]" onClick={()=>{setForgot(true);setNotice('');}}>Forgot password?</button>}
          <button disabled={busy} className="rounded-full bg-[#0F352B] p-3 text-white">{signup?'Create account':'Sign in'}</button>
          {googleEnabled && <button disabled={busy} type="button" className="rounded-full border border-[#dedbd2] bg-white py-3" onClick={()=>authenticate()}>Continue with Google</button>}
          <button type="button" onClick={()=>{setSignup(!signup);setNotice('');}}>{signup?'Already registered? Sign in':'New here? Create an account'}</button>
          </>}
        </form>}
      </section>
    </div>
  </main>;
}
