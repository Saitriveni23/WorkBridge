'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Job } from "./WorkBoard";
import { Bell, ArrowRight, Calendar, MapPin, Search, Wallet, HeartHandshake } from 'lucide-react';
import { demoLogin, marketRequest } from '@/lib/account';
import { tutors } from '@/data/tutors';
import samples from '../../backend/app/catalog.json';

type Kind='volunteer'|'service'|'gig';
type Offer={
  id:string;kind:Kind;title:string;host:string;price:string;schedule:string;description:string;
  requirements:string;skills:string[];category?:string;paid?:boolean;duration?:string;venue?:string;
  rating?:number;role?:string;sample?:boolean;mine?:boolean;
};
type Activity={id:string;offer:string;incoming:boolean;name:string;message:string;preferred:string;status:string};
type Catalog={items:Offer[];activity:Activity[]};
const initial:Catalog={items:samples.map(s=>({...s,sample:true})) as Offer[],activity:[]};
const pill='inline-flex items-center justify-center gap-2 rounded-full bg-[#0F352B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#205541] disabled:opacity-50';
const field='block w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal';
const categories=['Part-Time & Flexible Jobs','One-Time Tasks & Freelance Work','Startup & Company Projects','Academic Assist'];
const labels={volunteer:'Volunteering',service:'Service',gig:'Service request'};
const errorMessage=(e:unknown)=>e instanceof Error?e.message:'Please retry.';
const active=(row:Activity)=>['pending','accepted'].includes(row.status);
const action=(o:Offer)=>o.kind==='service'?'Book service':'Apply now';
const back=(o:Offer)=>o.kind==='volunteer'?(o.paid?'#paid':'#free'):o.kind==='gig'?'#briefs':'#services';

function useCatalog(enabled:boolean,detail=false){
  const [canApply,setCanApply]=useState(false);
  const [data,setData]=useState(initial);
  const [loading,setLoading]=useState(enabled);
  const [error,setError]=useState('');
  const [version,setVersion]=useState(0);
  useEffect(()=>{
    if(!enabled) return;
    let current=true;
    let sequence=0;
    async function load(){
      const id=++sequence;
      try{
        const [response,profile]=await Promise.all([marketRequest('/offers'),detail?marketRequest('/me'):null]);
        if(current&&id===sequence&&profile)setCanApply(profile.roles.some((r:string)=>r==='student'||r==='contributor'));
        if(current && id===sequence){setData(response);setError('');}
      }catch(e){if(current)setError(errorMessage(e));}
      finally{if(current)setLoading(false);}
    }
    load();
    window.addEventListener('focus',load);
    return ()=>{current=false;window.removeEventListener('focus',load);};
  },[enabled,version,detail]);
  return {...data,canApply,loading,error,refresh:()=>setVersion(n=>n+1)};
}

const Context=createContext<ReturnType<typeof useCatalog> & {roles:string[]}|null>(null);
function useOffers(){
  const ctx=useContext(Context);
  if(!ctx) throw Error('Missing catalog');
  return ctx;
}
export function OffersProvider({roles,children}:{roles:string[];children:ReactNode}){
  const catalog=useCatalog(roles.length>0);
  return <Context.Provider value={{...catalog,roles}}>{children}</Context.Provider>;
}

function Switch({options,value,choose}:{options:string[];value:string;choose:(v:string)=>void}){
  return <div role="group" aria-label={options.join(' or ')} className="inline-flex max-w-full gap-1 rounded-full bg-[#EDEBE5] p-1 text-sm font-semibold">
    {options.map(v=><button key={v} aria-pressed={v===value} onClick={()=>choose(v)}
      className={'rounded-full px-5 py-2 transition-colors '+(v===value?'bg-white text-[#10372B] shadow-sm':'text-stone-600 hover:text-black')}>{v}</button>)}
  </div>;
}

function Publish({kind,category,paid=true}:{kind:Kind;category?:string;paid?:boolean}){
  const {refresh}=useOffers();
  const [open,setOpen]=useState(false);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const event=kind==='volunteer';
  const title=event?'Post '+(paid?'paid':'free')+' role':kind==='service'?'Offer a service':'Request a service';
  return <div className="my-3">
    <button className={pill} onClick={()=>{setOpen(!open);setNotice('');}}>{open?'Close form':'+ '+title}</button>
    {open && <form className="mt-4 grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 text-sm sm:grid-cols-2" onSubmit={async e=>{
      e.preventDefault();
      const fields=Object.fromEntries(new FormData(e.currentTarget));
      const body={...fields,kind,skills:String(fields.skills).split(',').map(s=>s.trim()).filter(Boolean),
        ...(event?{paid,...(!paid?{price:'Unpaid'}:{})}:{})};
      setBusy(true);
      try{await marketRequest('/offers',{method:'POST',body:JSON.stringify(body)});setOpen(false);setNotice('Published. Incoming requests will appear in Requests.');refresh();}
      catch(error){setNotice(errorMessage(error));}
      finally{setBusy(false);}
    }}>
      <label>{event?'Event name':'Title'}<input required className={field} name="title" maxLength={100}/></label>
      {event?<><label>Volunteer role<input required className={field} name="role" maxLength={100}/></label>
        <label>Location<input required className={field} name="venue" maxLength={100}/></label>
        <label>Shift length<input required className={field} name="duration" placeholder="4 hours" maxLength={100}/></label></>:
        <label>Category<select name="category" className={field} defaultValue={category==='All'?'One-Time Tasks & Freelance Work':category}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>}
      {(!event||paid)&&<label>{event?'Stipend':'Price or budget'}<input name="price" className={field} required placeholder="₹1,000" maxLength={100}/></label>}
      <label>{event?'Shift date and time':'Delivery time or deadline'}<input className={field} name="schedule" required maxLength={100}/></label>
      <label className="sm:col-span-2">Skills, separated by commas<input name="skills" className={field} required/></label>
      <label>{event?'Responsibilities':'Scope and deliverables'}<textarea name="description" className={field} required maxLength={2500}/></label>
      <label>{kind==='service'?'What the customer should provide':'Applicant requirements'}<textarea name="requirements" className={field} required maxLength={800}/></label>
      <button className={pill} disabled={busy}>{busy?'Publishing…':'Publish'}</button>
    </form>}
    {notice && <p role="status" className="mt-2 text-sm">{notice}</p>}
  </div>;
}

function Badge({status}:{status:string}){
  return <span className={'rounded-full px-3 py-1 text-xs font-semibold capitalize '+(status==='pending'?'bg-amber-50 text-amber-900':status==='declined'||status==='cancelled'?'bg-stone-100 text-stone-600':'bg-emerald-50 text-emerald-900')}>{status}</span>;
}

function Cards({items}:{items:Offer[]}){
  const {activity,loading,error,refresh,roles}=useOffers();
  return <>
    {error&&<p className="text-sm" role="alert">{error} <button className="underline" onClick={refresh}>Retry</button></p>}
    {!items.length&&<p className="py-5 text-sm text-stone-600">{loading?'Loading…':'No listings match these filters.'}</p>}
    <div className="grid gap-4 md:grid-cols-2">
      {items.map(o=>{
        const request=activity.find(a=>a.offer===o.id&&!a.incoming&&active(a));
        const url='/offers/'+o.id;
        const allowed=!roles.length||o.kind==='service'||roles.some(r=>r==='student'||r==='contributor');
        return <article key={o.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F1E9] px-3 py-1 text-[#164735]">
              {o.paid===false?<HeartHandshake size={14}/>:<Wallet size={14}/>}{o.price}
            </span>
            <span className="text-stone-500">{o.sample?'Demo · ':''}{o.duration||o.schedule}</span>
          </div>
          <div className="break-words">
            <h3 className="text-lg font-bold leading-snug"><Link href={url}>{o.title}</Link></h3>
            {o.role&&<p className="mt-1 text-sm font-semibold text-[#154332]">{o.role}</p>}
            <p className="mt-1 text-xs text-stone-600">{o.host}{o.rating?' · ★ '+o.rating:''}</p>
          </div>
          {o.venue?<div className="grid gap-1 text-xs text-stone-600">
            <p className="flex items-center gap-2"><Calendar size={14}/>{o.schedule}</p>
            <p className="flex items-center gap-2"><MapPin size={14}/>{o.venue}</p>
          </div>:<p className="line-clamp-2 text-sm text-stone-600">{o.description}</p>}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
            <Link href={url} className="text-sm font-semibold text-[#0F352B] hover:underline">More details</Link>
            {o.mine?<Link href="/#received" className="text-sm font-semibold">Manage requests</Link>:request?
              <Link href={url}><Badge status={request.status}/></Link>:allowed&&
              <Link className={pill} href={url+'#request'}>{action(o)} <ArrowRight size={14}/></Link>}
          </div>
        </article>;
      })}
    </div>
  </>;
}

const match=(o:Offer,q:string)=>[o.title,o.role,o.host,o.description,o.venue,...o.skills].join(' ').toLowerCase().includes(q.trim().toLowerCase());

export function Volunteers(){
  const {items,roles}=useOffers();
  const [choice,setChoice]=useState(()=>location.hash==='#free'?'Free':'Paid');
  const [search,setSearch]=useState('');
  const paid=choice==='Paid';
  const shown=items.filter(o=>o.kind==='volunteer'&&o.paid===paid&&match(o,search));
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <Switch options={['Paid','Free']} value={choice} choose={v=>{setChoice(v);history.replaceState(null,'',v==='Paid'?'#paid':'#free');}}/>
      <label className="flex w-full items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 sm:w-72">
        <Search size={16}/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} className="min-w-0 flex-1 text-sm" placeholder="Search roles, skills or city"/>
      </label>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-bold">{paid?'Paid volunteering':'Free volunteering · unpaid'} ({shown.length})</h3>
      {roles.includes('organizer')&&<Publish key={choice} kind="volunteer" paid={paid}/>}
    </div>
    <Cards items={shown}/>
  </section>;
}

export function ServiceDirectory(){
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('All');
  return <div className="space-y-5 rounded-3xl border border-stone-200 bg-[#FBF9F5] p-5 sm:p-8">
    <div className="flex flex-wrap items-center gap-3">
      <input type="search" aria-label="Search services" placeholder="Search services, skills or providers" value={query} onChange={e=>setQuery(e.target.value)} className={field+' min-w-48 flex-1'}/>
      <select className={field+' max-w-full sm:w-auto'} aria-label="Service category" value={category} onChange={e=>setCategory(e.target.value)}>
        {['All',...categories].map(c=><option key={c}>{c}</option>)}
      </select>
    </div>
    <Services category={category} search={query}/>
  </div>;
}

export function Services({category,search}:{category:string;search:string}){
  const {items,roles}=useOffers();
  const [tab,setTab]=useState(()=>location.hash==='#briefs'?'Find work':'Book a service');
  const kind=tab==='Book a service'?'service':'gig';
  const shown=items.filter(o=>o.kind===kind&&(category==='All'||o.category===category)&&match(o,search));
  const matchedTutors=kind==='service'&&(category==='All'||category==='Academic Assist')?tutors.filter(t=>[t.name,t.subject,t.title,...t.topics].join(' ').toLowerCase().includes(search.trim().toLowerCase())):[];
  const create=roles.some(r=>['student','contributor','tutor'].includes(r));
  const hire=roles.some(r=>['employer','organizer'].includes(r));
  return <section className="space-y-4 border-t border-[#E6E2D8] pt-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-lg font-bold">Services</h3>
      <Switch options={['Book a service','Find work']} value={tab} choose={v=>{setTab(v);history.replaceState(null,'',v==='Find work'?'#briefs':'#services');}}/>
    </div>
    <p className="text-sm text-stone-600">{kind==='service'?'Choose a provider and send a booking request.':'Apply to a brief posted by a business or organizer.'}</p>
    <div className="flex flex-wrap gap-2">
      {create&&<Publish kind="service" category={category}/>}
      {hire&&<Publish kind="gig" category={category}/>}
    </div>
    {(shown.length>0||!matchedTutors.length)&&<Cards items={shown}/>}
    {matchedTutors.length>0 && <div className="grid gap-4 md:grid-cols-2">
      {matchedTutors.map(t=>
        <Link key={t.id} href={'/tutors/'+t.id} className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs text-stone-600">{t.name} · {t.subject} · Demo</p>
          <h4 className="my-2 font-bold">{t.title}</h4>
          <p className="text-sm">₹{t.rate} / {t.duration} min</p>
          <p className="mt-3 text-sm font-semibold text-emerald-900">More details & book tutor →</p>
        </Link>)}
    </div>}
  </section>;
}

function RequestCard({row,offer,refresh}:{row:Activity;offer:Offer;refresh:()=>void}){
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const choices=row.incoming ? (row.status==='pending'?['accepted','declined']:row.status==='accepted'?['completed']:[]) :
    active(row)?['cancelled']:[];
  async function respond(status:string){
    setBusy(true);
    try{
      await marketRequest('/offer-requests/'+row.id,{method:'PUT',body:JSON.stringify({status})});
      setNotice('');refresh();
    }catch(e){setNotice(errorMessage(e));refresh();}
    finally{setBusy(false);}
  }
  return <article className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 text-sm">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div><p className="text-xs text-stone-500">{labels[offer.kind]} · {row.incoming?'From '+row.name:'To '+offer.host}</p>
        <Link href={'/offers/'+offer.id} className="text-base font-bold hover:underline">{offer.title}</Link></div>
      <Badge status={row.status}/>
    </div>
    <p className="break-words">{row.message}</p>
    <p className="text-xs text-stone-600">{offer.price} · {row.preferred}</p>
    <div className="flex gap-2">{choices.map(v=><button key={v} disabled={busy} className={pill} onClick={()=>respond(v)}>
      {v==='accepted'?'Accept':v==='declined'?'Decline':v==='completed'?'Mark complete':offer.kind==='service'?'Cancel booking':'Withdraw application'}
    </button>)}</div>
    {notice&&<p role="alert">{notice}</p>}
  </article>;
}

export function Requests(){
  const {activity,items,refresh,error,loading}=useOffers();
  const [tab,setTab]=useState(()=>location.hash==='#received'?'Received':'Sent');
  const rows=activity.filter(a=>a.incoming===(tab==='Received')).sort((a,b)=>Number(active(b))-Number(active(a)));
  return <section className="mx-auto max-w-3xl space-y-4">
    <h2 className="text-2xl font-bold">Bookings & applications</h2>
    <p className="text-sm">Service bookings, briefs and volunteer applications. Tutor sessions are under Academic. Employer jobs are under My applications.</p>
    <div className="flex justify-between"><Switch options={['Sent','Received']} value={tab} choose={v=>{setTab(v);history.replaceState(null,'',v==='Received'?'#received':'#requests');}}/>
      <button className="text-sm font-semibold underline" onClick={refresh}>Refresh</button></div>
    {error||loading||!rows.length?<p>{error||(loading?'Loading…':'No requests here yet.')}</p>:rows.map(row=>{
      const offer=items.find(o=>o.id===row.offer);
      return offer&&<RequestCard key={row.id} row={row} offer={offer} refresh={refresh}/>;
    })}
  </section>;
}

export function OfferPage({id}:{id:string}){
  const {items,activity,error,refresh,loading,canApply}=useCatalog(true,true);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const o=items.find(item=>item.id===id);
  if(!o) return <main className="min-h-screen bg-[#F5F2EB] p-10 text-[#0F352B]">
    <Link href="/">← WorkBridge</Link><p>{loading?'Loading listing…':error||'Listing unavailable.'}</p>
    {error&&<Link href="/account">Sign in</Link>}
  </main>;
  const event=o.kind==='volunteer';
  const service=o.kind==='service';
  const rows=activity.filter(a=>a.offer===id);
  const existing=rows.find(a=>!a.incoming&&active(a));
  return <main className="min-h-screen bg-[#F5F2EB] px-4 py-8 text-[#18221E]">
    <div className="mx-auto max-w-3xl">
      <Link href={'/'+back(o)} className="text-sm font-semibold">← {event?'Volunteering':'Services'}</Link>
      <header className="mt-5 space-y-3 rounded-t-3xl bg-[#0F352B] p-7 text-white sm:p-9">
        <p className="text-xs font-semibold text-emerald-100">{event?(o.paid?'Paid volunteering':'Free volunteering · unpaid'):o.category}{o.sample?' · Demo':''}</p>
        <h1 className="break-words text-3xl font-bold">{o.title}</h1>
        <p>{o.host}{o.rating?' · ★ '+o.rating:''}</p>
      </header>
      <article className="space-y-6 rounded-b-3xl border border-stone-200 bg-white p-6 sm:p-9">
        <div className="flex flex-wrap justify-between gap-3 rounded-xl bg-[#EAF4EF] p-4 text-sm font-semibold">
          <span>{o.price}</span><span>{o.schedule}</span>{event&&<span>{o.duration} · {o.venue}</span>}
        </div>
        <section><h2 className="mb-2 text-lg font-bold">{o.role|| (service?'What’s included':'What the client needs')}</h2>
          <p className="whitespace-pre-wrap break-words leading-relaxed">{o.description}</p></section>
        <div className="flex flex-wrap gap-2">{o.skills.map((s,i)=><span className="rounded-full bg-stone-100 px-3 py-1 text-sm" key={i}>{s}</span>)}</div>
        <section><h2 className="mb-2 font-bold">{service?'What to provide':'Before you apply'}</h2><p>{o.requirements}</p></section>
        <section id="request" className="space-y-4 border-t border-stone-200 pt-5 text-sm">
          <p className="text-stone-600">{o.sample?(!loading&&demoLogin()?'Demo request · The corresponding demo account can respond.':'Sample listing · Simulated requests are automatically accepted. No real provider is contacted.'):'The listing owner will review your request.'} No payment will be taken.</p>
          {loading?<p>Checking availability…</p>:error?<p>{error} <Link className="underline" href="/account">Sign in</Link></p>:
            o.mine?<><h3 className="font-bold">Received requests ({rows.length})</h3>{rows.map(r=><RequestCard key={r.id} row={r} offer={o} refresh={refresh}/>)}</>:
            existing?<RequestCard row={existing} offer={o} refresh={refresh}/>:
            !service&&!canApply?<p>Students and contributors can apply for this role.</p>:
            sent?<p role="status">Saved. Open Requests to track your status.</p>:
            <form className="grid gap-4" onSubmit={async e=>{

              e.preventDefault();
              const data=Object.fromEntries(new FormData(e.currentTarget));
              setBusy(true);
              try{
                await marketRequest('/offers/'+id+'/requests',{method:'POST',body:JSON.stringify(data)});
                setSent(true);setNotice('');refresh();
              }catch(e){setNotice(errorMessage(e));refresh();}
              finally{setBusy(false);}
            }}>
              {rows.filter(r=>!r.incoming&&!active(r)).map(r=><div key={r.id} className="flex items-center gap-3">Previous request <Badge status={r.status}/></div>)}
              <label className="font-semibold">{service?'What would you like delivered?':'Relevant experience and motivation'}
                <textarea name="message" required maxLength={1500} rows={3} className={field} placeholder={service?'Describe your project and deliverables':'Share your skills and why you’re interested'}/></label>
              {rows.filter(r=>!r.incoming&&!active(r)).map(r=><div key={r.id} className="flex items-center gap-3">Previous request <Badge status={r.status}/></div>)}
              <label className="font-semibold">{service?'Preferred date or deadline':'Availability'}
                <input name="preferred" required maxLength={100} className={field} placeholder={event?'Confirm the shift you can attend':'e.g. Next Friday, 3 pm IST'}/></label>
              <button disabled={busy} className={pill+' py-3'}>{busy?'Sending…':service?'Request booking':'Submit application'}</button>
            </form>}
          {notice&&<p role="alert">{notice}</p>}
          <Link href="/#requests" className="inline-block font-semibold underline">View all requests</Link>
        </section>
      </article>
    </div>
  </main>;
}

export function ActivityBell({jobs,updates,showApplications,showWork,showRequests}:{
  jobs:Job[];updates:string[];showApplications:()=>void;showWork:()=>void;showRequests:(incoming:boolean)=>void;
}){
  const {activity,roles}=useOffers();
  if(!roles.length)return null;
  const pending=activity.filter(a=>a.incoming&&a.status==='pending').length;
  const decisions=activity.filter(a=>!a.incoming&&['accepted','declined','completed'].includes(a.status)).length;
  return <details className="relative">
    <summary aria-label="Account updates" className="cursor-pointer list-none rounded-full border border-stone-200 bg-white p-2">
      <Bell className="h-4 w-4"/>
      {pending>0&&<span className="absolute right-0 top-0 size-2 rounded-full bg-amber-500"/>}
    </summary>
    <div className="absolute right-0 z-30 mt-2 grid max-h-72 w-60 max-w-[70vw] gap-3 overflow-auto rounded-xl border border-stone-200 bg-white p-4 text-xs shadow-md [&_button]:text-left">
      <strong>Account updates</strong>
      {pending>0&&<button onClick={()=>showRequests(true)}>{pending} requests awaiting review</button>}
      {decisions>0&&<button onClick={()=>showRequests(false)}>{decisions} requests with decisions</button>}
      {updates.map((label,i)=><button key={i} onClick={showApplications}>{label}</button>)}
      {jobs.map(j=><button key={j.listingId+j.applicantId} onClick={showWork}>{j.brief.title} · {j.history.at(-1)?.action||'Agreement ready'}</button>)}
      {!pending&&!decisions&&!updates.length&&!jobs.length&&<p>No updates yet.</p>}
    </div>
  </details>;
}
