'use client';

import {useState,useEffect} from 'react';
import Link from 'next/link';
import {api,demoApi,demoLogin,marketRequest} from '@/lib/account';
import {tutors} from '@/data/tutors';

const when=(s:string)=>new Date(s).toLocaleString('en-IN',{
  timeZone:'Asia/Kolkata',weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'
})+' IST';
const button='rounded-full bg-[#0F352B] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';
const errorText=(err:unknown)=>err instanceof Error?err.message:'Please retry.';

export function BookTutor({tutor}:{tutor:string}){
  const [slots,setSlots]=useState<string[]>();
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [booked,setBooked]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const abort=new AbortController();
    fetch((demoLogin()?demoApi:api)+'/tutors/'+tutor+'/slots',{signal:abort.signal,cache:'no-store'})
      .then(r=>{if(!r.ok) throw Error();return r.json();})
      .then(setSlots).catch(()=>{if(!abort.signal.aborted)setMessage('Could not load times.');});
    return ()=>abort.abort();
  },[tutor,retry]);
  return <section className="space-y-3 rounded-2xl border border-emerald-100 p-4">
    <h3 className="font-bold">Book a session</h3>
    <p className="text-xs text-stone-600">Practice booking with a sample tutor. No charge or actual meeting.</p>
    {!booked && slots?.length ? <form className="flex flex-wrap gap-3" onSubmit={async e=>{
      e.preventDefault();
      const slot=String(new FormData(e.currentTarget).get('slot'));
      setBusy(true);
      try{
        const result=await marketRequest('/tutors/'+tutor+'/book',{method:'POST',body:JSON.stringify({slot})});
        setMessage((result.status==='requested'?'Request sent for ':'Demo booking confirmed for ')+when(slot));
        setBooked(true);
      }catch(error){setMessage(errorText(error));setRetry(n=>n+1);}
      finally{setBusy(false);}
    }}>
      <select name="slot" aria-label="Session time" className="rounded-xl border border-stone-200 bg-white p-2 text-sm">
        {slots.map(s=><option value={s} key={s}>{when(s)}</option>)}
      </select>
      <button className={button} disabled={busy}>{busy?'Booking…':'Book tutor'}</button>
    </form>:!booked && !message && <p>{slots?'No upcoming slots available.':'Loading times…'}</p>}
    <p role="status" className="text-sm">{message}</p>
    {message==='Sign in to continue.' && <Link href="/account" className="underline">Sign in</Link>}
    {booked && <Link href="/#academic" className="font-semibold underline">View bookings</Link>}
    {!slots && message && <button onClick={()=>setRetry(n=>n+1)}>Retry</button>}
  </section>;
}

type SessionBooking={id:string;learner:string;tutor:string;slot:string;reviewing:boolean;status:string};
export function Bookings(){
  const [rows,setRows]=useState<SessionBooking[]>([]);
  const [notice,setNotice]=useState('');
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;
    const load=()=>marketRequest('/bookings').then(data=>{if(active)setRows(data);})
      .catch(()=>{if(active)setNotice('Could not load bookings.');});
    load();
    window.addEventListener('focus',load);
    return ()=>{active=false;window.removeEventListener('focus',load);};
  },[refresh]);
  async function reply(id:string,status:string){
    try{
      await marketRequest('/bookings/'+id,{method:'PUT',body:JSON.stringify({status})});
      setNotice('');
    }catch(error){setNotice(errorText(error));}
    setRefresh(n=>n+1);
  }
  return <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 text-sm">
    <div className="flex justify-between"><h3 className="font-bold">Session bookings</h3>
      <button className="underline" onClick={()=>{setNotice('');setRefresh(n=>n+1);}}>Refresh</button></div>
    {notice && <p role="alert">{notice}</p>}
    {!rows.length && !notice && <p>Choose a tutor below to book a session.</p>}
    {rows.map(b=><div key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
      <div><strong>{tutors.find(t=>t.id===b.tutor)?.name}</strong> · {b.learner}<p>{when(b.slot)}</p></div>
      <span className="capitalize">{b.status}</span>
      {b.reviewing && b.status==='requested' && <div className="flex gap-3">
        <button className={button} onClick={()=>reply(b.id,'confirmed')}>Accept</button>
        <button onClick={()=>reply(b.id,'declined')}>Decline</button>
      </div>}
      {!b.reviewing && ['confirmed','requested'].includes(b.status) && <button className="underline" onClick={()=>reply(b.id,'cancelled')}>Cancel booking</button>}
    </div>)}
  </section>;
}
