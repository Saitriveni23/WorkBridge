'use client';
import {useEffect,useState} from 'react';
import {demoLogin,marketRequest} from '@/lib/account';

type EventRow={id:string;title:string;day:string;venue:string;organizer:string;mine:boolean;registered:boolean;attendees:string[]};
const button='rounded-full bg-[#0F352B] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50';
export function CommunityEvents({organizer}:{organizer:boolean}){
  const demo=Boolean(demoLogin());
  const [loading,setLoading]=useState(true);
  const [failed,setFailed]=useState(false);
  const [rows,setRows]=useState<EventRow[]>([]);
  const [version,reload]=useState(0);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  useEffect(()=>{
    let active=true;
    let sequence=0;
    async function load(){
      const current=++sequence;
      try {
        const events=await marketRequest('/events');
        if(active&&current===sequence){setRows(events);setFailed(false);}
      } catch {
        if(active&&current===sequence)setFailed(true);
      } finally {
        if(active&&current===sequence)setLoading(false);
      }
    }
    load();
    window.addEventListener('focus',load);
    const timer=setInterval(()=>{if(!document.hidden)load();},30000);
    return ()=>{active=false;window.removeEventListener('focus',load);clearInterval(timer);};
  },[version]);
  async function save(id?:string,form?:HTMLFormElement){
    setBusy(true);
    try{
      await marketRequest('/events'+(id?'/'+id:''),form?{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(form)))}:{method:'PUT'});
      form?.reset();
      setNotice(form?(demo?'Published to all local demo accounts.':'Published to all WorkBridge members.'):'Registration updated.');
      reload(n=>n+1);
    }catch(e){setNotice(e instanceof Error?e.message:'Try again.');}
    finally{setBusy(false);}
  }
  return <section className="mb-5 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 text-sm">
    <div className="flex justify-between"><h3 className="font-bold">Community events</h3><button onClick={()=>reload(n=>n+1)}>Refresh</button></div>
    <p className="text-xs text-stone-600">{demo?'Local demo · Shared across demo accounts only.':'Member workspace · Events from regular accounts.'}
      {!demo&&location.hostname==='localhost'&&<a className="ml-2 font-semibold underline" href="/demo#events" target="_blank" rel="noopener noreferrer">Open demo events in a new tab ↗</a>}
    </p>
    {organizer && <form className="flex flex-wrap gap-2 [&_input]:rounded-xl [&_input]:border [&_input]:border-stone-200 [&_input]:p-2" onSubmit={e=>{e.preventDefault();save(undefined,e.currentTarget);}}>
      <input required maxLength={100} name="title" aria-label="Event name" placeholder="Event name"/>
      <input required type="date" name="day" aria-label="Date"/>
      <input required name="venue" aria-label="Venue" maxLength={100} placeholder="Venue or online"/>
      <button disabled={busy} className={button}>Publish event</button>
    </form>}
    {notice && <p role="status">{notice}</p>}
    {loading?<p role="status">Loading events…</p>:failed?<p role="alert">Couldn’t refresh events. Try Refresh.</p>:
      !rows.length&&<p>No upcoming events in this workspace.</p>}
    {rows.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
      <div><strong>{row.title}</strong><p>{row.organizer} · {row.day} · {row.venue}</p></div>
      {row.mine?<p>{row.attendees.length} registered · {row.attendees.join(', ')}</p>:
        <button disabled={busy} className={button} onClick={()=>save(row.id)}>{row.registered?'Cancel registration':'Register'}</button>}
    </div>)}
  </section>;
}
