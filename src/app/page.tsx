'use client';

import Link from 'next/link';
import type { Applicant, Decision } from '@/types/workbridge';
import { useRouter } from 'next/navigation';
import { demoLogin,marketRequest,api, asStudent, dashboardFor, getAccountClient, type Profile } from '@/lib/account';
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  GraduationCap,
  Play,
  Rocket,
  ShieldCheck,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  CANDIDATE_POOL,
  INITIAL_ACADEMIC_REQUESTS,
  INITIAL_HACKATHONS,
  INITIAL_OPPORTUNITIES,
  INITIAL_PASSPORT,
  INITIAL_STUDENT,
} from '@/data/mockData';
import {
  AcademicRequest,
  HackathonEvent,
  Opportunity,
  SkillPassportEntry,
  StudentProfile,
} from '@/types/workbridge';
import { StudentDashboard } from '@/components/StudentDashboard';
import { OffersProvider, Requests, ServiceDirectory } from '@/components/Offers';
import { WorkBoard,passportFor,type Job } from '@/components/WorkBoard';
import { Bookings } from '@/components/Bookings';
import { CommunityEvents } from '@/components/CommunityEvents';
import { EmployerDashboard } from '@/components/EmployerDashboard';
import { AcademicAssistDashboard } from '@/components/AcademicAssistDashboard';
import { EventsHackathonsDashboard } from '@/components/EventsHackathonsDashboard';

type AppView = 'services' | 'requests' | 'work' | 'landing' | 'student' | 'employer' | 'academic' | 'events';

type Member = { id:string; profile:Profile; email:string };

export default function HomePage() {
  const [member,setMember] = useState<Member|null>();
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    let active=true;
    let unsubscribe:(()=>void)|undefined;
    let request:AbortController|undefined;
    let lastUser:string|undefined;
    const demo=demoLogin();
    if(demo){
      marketRequest('/me').then(profile=>{
        if(active) setMember({id:demo.id,email:demo.email,profile});
      }).catch(()=>{if(active)setFailed(true);});
      return ()=>{active=false;};
    }
    getAccountClient().then(({client})=>{
      if(!active) return;
      const {data}=client.auth.onAuthStateChange((event,session)=>{
        if(!active) return;
        if(!session) {
          request?.abort();
          lastUser=undefined;
          setFailed(false);
          setMember(null);
          return;
        }
        if(session.user.id===lastUser && event!=='TOKEN_REFRESHED') return;
        if(lastUser!==session.user.id) setMember(undefined);
        lastUser=session.user.id;
        request?.abort();
        const controller=new AbortController();
        request=controller;
        fetch(api+'/me',{cache:'no-store',headers:{Authorization:'Bearer '+session.access_token},
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(25000)])})
          .then(async response=>{
            if(!response.ok) throw Error();
            const profile:Profile|null=await response.json();
            if(controller.signal.aborted) return;
            if(!profile) {window.location.replace('/account?edit=1');return;}
            setFailed(false);
            setMember({id:session.user.id,email:session.user.email || '',profile});
          }).catch(()=>{if(!controller.signal.aborted) setFailed(true);});
      });
      unsubscribe=()=>data.subscription.unsubscribe();
    }).catch(()=>{if(active) setFailed(true);});
    return ()=>{active=false;request?.abort();unsubscribe?.();};
  },[]);
  if(failed || member===undefined) return <main className="min-h-screen bg-[#F5F2EB] p-12 text-center text-[#0F352B]">
    <h1 className="mb-4 text-xl font-bold">WorkBridge</h1>
    {failed ? <><p>We couldn’t load your account.</p>
      <button className="mr-4 underline" onClick={()=>window.location.reload()}>Retry</button>
      <Link href="/account?edit=1" className="underline">Account settings</Link></> :
      <p role="status">Loading your workspace…</p>}
  </main>;
  return <OffersProvider key={member?.id || 'guest'} roles={member?.profile.roles||[]}>
    <Workspace member={member}/>
  </OffersProvider>;
}

function MemberMenu({member,home}:{member:Member;home:()=>void}) {
  const [error,setError]=useState(false);
  const name=member.profile.display_name;
  return <details className="relative" onBlur={e=>{
    if(!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false;
  }} onKeyDown={e=>{if(e.key==='Escape') e.currentTarget.open=false;}}>
    <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0F352B] text-xs text-white">
        {name.split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}
      </span>
      <span className="max-w-32 truncate">{name}</span> ▾
    </summary>
    <div className="absolute right-0 z-50 mt-3 grid w-64 gap-3 rounded-2xl border border-[#E6E2D8] bg-white p-5 text-sm shadow-lg">
      <span className="break-all text-xs text-[#5D6B65]">{member.email}</span>
      <button className="text-left font-semibold" onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');home();}}>My dashboard</button>
      {demoLogin()?<Link href="/demo">Switch demo account</Link>:<Link href="/account?edit=1">Edit profile</Link>}
      <button className="text-left text-red-800" onClick={async()=>{
        if(demoLogin()){
          try {await marketRequest('/demo/logout',{method:'POST'});}
          finally {sessionStorage.removeItem('workbridge-demo');location.replace('/demo');}
          return;
        }
        try {const {client}=await getAccountClient(); const result=await client.auth.signOut({scope:'local'});
          if(result.error) setError(true);
        } catch {setError(true);}
      }}>Sign out</button>
      {error && <p role="alert">Could not sign out. Please retry.</p>}
    </div>
  </details>;
}

function Workspace({member}:{member:Member|null}) {
  const router = useRouter();
  const [dashboardVisit, setDashboardVisit] = useState(0);
  const home = member ? dashboardFor(member.profile.roles) : 'landing';
  const canHire = !member || member.profile.roles.includes('employer');
  const canApply = !member || member.profile.roles.some(role=>role==='student'||role==='contributor');
  function fromHash():AppView{
    switch(window.location.hash){
      case '#academic':return 'academic';
      case '#briefs':case '#services':return 'services';
      case '#received':case '#requests':return member?'requests':'landing';
      case '#paid':case '#free':case '#events':return 'events';
      default:return home;
    }
  }
  const [requested,navigate]=useState<AppView>(fromHash);
  const view = requested==='employer' && !canHire ? home : requested;
  const setView = (next:AppView)=>{
    history.replaceState(null,'',next==='services'?'#services':next==='academic'?'#academic':next==='requests'?'#requests':next==='events'?'#events':'/');
    navigate(next==='employer' && !canHire ? home : next);
  };
  const [jobs,setJobs]=useState<Job[]>([]);
  const activity={jobs,showWork:()=>setView('work'),showRequests:(incoming:boolean)=>{
    setView('requests');
    if(incoming)history.replaceState(null,'','#received');
  }};
  const [inbox,setInbox]=useState<Applicant[]>([]);
  const [refreshId,reload]=useState(0);
  const [marketError,setMarketError]=useState('');
  const [loading,setLoading]=useState(!!member);
  const [student, setStudent] = useState<StudentProfile>(()=>member ? asStudent(member.profile,member.id) : INITIAL_STUDENT);
  const [opportunities, setOpportunities] =
    useState<Opportunity[]>(member ? [] : INITIAL_OPPORTUNITIES);
  const [passport, setPassport] =
    useState<SkillPassportEntry[]>(member ? [] : INITIAL_PASSPORT);
  const [academicRequests, setAcademicRequests] = useState<AcademicRequest[]>(
    INITIAL_ACADEMIC_REQUESTS
  );
  const [hackathons, setHackathons] =
    useState<HackathonEvent[]>(member ? INITIAL_HACKATHONS.map(e=>({...e,registered:false})) : INITIAL_HACKATHONS);
  useEffect(()=>{
    if(!member) return;
    let active=true;
    async function refresh(){
      try {
        const listings=await marketRequest('/opportunities');
        if(active) setOpportunities(listings);
        if(canHire) {
          const applications=await marketRequest('/employer/applications');
          if(active) setInbox(applications);
        }
        if(canApply||canHire){
          const work:Job[]=await marketRequest('/work');
          if(active){setJobs(work);setPassport(passportFor(work));}
        }
        if(active) setMarketError('');
      } catch {if(active) setMarketError('Could not refresh listings. Reload to retry.');}
      finally {if(active) setLoading(false);}
    }
    refresh();
    window.addEventListener('focus',refresh);
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible') refresh();},60000);
    return ()=>{active=false;window.clearInterval(timer);window.removeEventListener('focus',refresh);};
  },[member,canHire,canApply,refreshId]);

  async function decide(application:Applicant,status:Decision){
    if(!member || !canHire) return false;
    const {listingId,applicantId}=application;
    try {
      await marketRequest('/employer/applications/'+listingId+'/'+applicantId,{
        method:'PUT',body:JSON.stringify({status})
      });
      setInbox(prev=>prev.map(a=>a.listingId===listingId && a.applicantId===applicantId ? {...a,status} : a));
      return true;
    } catch {return false;}
    finally {reload(n=>n+1);}
  }

  const handleAcceptOpportunity = async (id: string) => {
    if(!canApply) return false;
    if(member) {
      try {
        await marketRequest('/opportunities/'+id+'/apply',{method:'POST'});
        setOpportunities(prev=>prev.map(o=>o.id===id?{...o,applied:true,applicationStatus:'pending'}:o));
        setMarketError('');
        return true;
      } catch {return false;}
    }
    setOpportunities((prev) =>
      prev.map((opp) =>
        opp.id === id
          ? {
              ...opp,
              status: 'in_progress',
              assignedStudentId: student.id,
              paymentStatus: 'escrow',
            }
          : opp
      )
    );
    const accepted = opportunities.find((o) => o.id === id);
    if (accepted) {
      setStudent((prev) => ({
        ...prev,
        currentWorkloadHours:
          prev.currentWorkloadHours + accepted.estimatedHours,
      }));
    }
    return true;
  };

  const handleToggleDeliverable = (oppId: string, deliverableId: string) => {
    setOpportunities((prev) =>
      prev.map((opp) =>
        opp.id === oppId
          ? {
              ...opp,
              deliverables: opp.deliverables.map((d) =>
                d.id === deliverableId ? { ...d, completed: !d.completed } : d
              ),
            }
          : opp
      )
    );
  };

  const handleSubmitWork = (oppId: string) => {
    setOpportunities((prev) =>
      prev.map((opp) =>
        opp.id === oppId ? { ...opp, status: 'submitted' } : opp
      )
    );
  };

  const handleConfirmCompletion = (oppId: string) => {
    if(!canHire) return;
    const target = opportunities.find((o) => o.id === oppId);
    setOpportunities((prev) =>
      prev.map((opp) =>
        opp.id === oppId
          ? { ...opp, status: 'completed', paymentStatus: 'paid' }
          : opp
      )
    );

    if (target && !member) {
      const newEntry: SkillPassportEntry = {
        id: `pass-${Date.now()}`,
        studentId: student.id,
        taskTitle: target.title,
        employerName: target.employerName,
        category: target.category,
        skillsDemonstrated: target.skills,
        completionDate: 'Today',
        feedback:
          'Verified completion! Deliverables met all agreed FairWork requirements.',
        verified: true,
        deliverableSummary: target.deliverables.map((d) => d.text).join(' • '),
      };
      setPassport((prev) => [newEntry, ...prev]);
    }
  };

  const handlePublishOpportunity = async (
    opp: Omit<Opportunity, 'id' | 'status' | 'paymentStatus'>
  ) => {
    if(!canHire) return false;
    if(member) {
      const {title,category,description,skills,compensation,duration,estimatedHours,deadline,workMode,location,availableDaysNeeded,deliverables}=opp;
      try {
        const published=await marketRequest('/opportunities',{method:'POST',body:JSON.stringify({
          title,category,description,skills,compensation,duration,estimatedHours,deadline,workMode,location,availableDaysNeeded,deliverables
        })});
        setOpportunities(prev=>[published,...prev.filter(o=>o.id!==published.id)]);
        setMarketError('');
        return true;
      } catch {return false;}
    }
    const newOpp: Opportunity = {
      ...opp,
      id: `opp-${Date.now()}`,
      status: 'open',
      paymentStatus: 'escrow',
    };
    setOpportunities((prev) => [newOpp, ...prev]);
    return true;
  };

  const handleCreateAcademicRequest = (
    req: Omit<AcademicRequest, 'id' | 'status'>
  ) => {
    setAcademicRequests((prev) => [
      { ...req, id: `acad-${Date.now()}`, status: 'open' },
      ...prev,
    ]);
  };

  const handleAcceptTutor = (id: string) => {
    setAcademicRequests((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status: 'matched', matchedTutorName: student.name }
          : r
      )
    );
  };

  const handleToggleHackathonRegister = (id: string) => {
    setHackathons((prev) =>
      prev.map((h) => (h.id === id ? { ...h, registered: !h.registered } : h))
    );
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#18221E]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6E2D8] bg-[#FBF9F5]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            onClick={() => setView('landing')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F352B] font-bold text-white">
              W
            </div>
            <span className="text-lg font-extrabold tracking-tight text-[#18221E]">
              WorkBridge {!member && <small className="text-xs font-normal">Demo</small>}
            </span>
          </button>

          {!member && <nav className="hidden items-center gap-6 text-xs font-semibold text-[#4A5952] md:flex">
            <button
              onClick={() => setView('student')}
              className="hover:text-[#0F352B]"
            >
              Explore
            </button>
            <button
              onClick={() => setView('student')}
              className="hover:text-[#0F352B]"
            >
              For Students
            </button>
            <button
              onClick={() => setView('employer')}
              className="hover:text-[#0F352B]"
            >
              For Businesses
            </button>
            <button
              onClick={() => setView('academic')}
              className="hover:text-[#0F352B]"
            >
              Academic Assist
            </button>
          </nav>}

          <div className="order-last flex max-w-full items-center gap-1.5 overflow-auto rounded-full bg-[#EFECE4] p-1 lg:order-none">
            <button
              onClick={() => setView('student')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'student'
                  ? 'bg-[#0F352B] text-white shadow-xs'
                  : 'text-[#4A5952] hover:text-[#18221E]'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" /> {member?'Opportunities':'Student'}
            </button>
            {member && <button onClick={()=>setView('services')} className={'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold '+(view==='services'?'bg-[#0F352B] text-white':'text-[#4A5952]')}>Services</button>}
            {member && <button onClick={()=>setView('requests')} className={'shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold '+(view==='requests'?'bg-[#0F352B] text-white':'text-[#4A5952]')}>Requests</button>}
            {member && (canHire || canApply) && <button onClick={()=>{setView('work');reload(n=>n+1);}}
              className={'shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold '+(view==='work'?'bg-[#0F352B] text-white':'text-[#4A5952]')}>
              Work ({jobs.length})
            </button>}
            {canHire && <button
              onClick={() => setView('employer')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'employer'
                  ? 'bg-[#0F352B] text-white shadow-xs'
                  : 'text-[#4A5952] hover:text-[#18221E]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" /> Employer
            </button>}
            <button
              onClick={() => setView('academic')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'academic'
                  ? 'bg-[#0F352B] text-white shadow-xs'
                  : 'text-[#4A5952] hover:text-[#18221E]'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" /> Academic
            </button>
            <button
              onClick={() => setView('events')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'events'
                  ? 'bg-[#0F352B] text-white shadow-xs'
                  : 'text-[#4A5952] hover:text-[#18221E]'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" /> Events
            </button>
          </div>
          {member ? <MemberMenu member={member} home={()=>{setView(home);setDashboardVisit(n=>n+1);}}/> :
            <Link href="/account" className="rounded-full bg-[#0F352B] px-4 py-2 text-xs font-semibold text-white">Sign in</Link>}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {member && demoLogin() && <div className="mb-4 flex flex-wrap items-center justify-between rounded-xl bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <strong>Local demo · {member.profile.roles.join(', ')}</strong><Link href="/demo" className="underline">Switch account</Link>
        </div>}
        {marketError && <p role="alert" className="mb-3 text-sm text-red-800">{marketError}</p>}
        {view==='services' && <ServiceDirectory/>}
        {member && view==='requests' && <Requests/>}
        {member && view==='work' && <WorkBoard jobs={jobs} refresh={()=>reload(n=>n+1)}/>}
        {member && view==='academic' && <div className="mb-4"><Bookings/></div>}
        {member && view==='events' && <CommunityEvents organizer={member.profile.roles.includes('organizer')}/>}
        {member && (view==='academic'||view==='events') && <p className="mb-3 text-xs text-[#5D6B65]">Demo listings and payments are simulated. Member posts accept real requests.</p>}
        {/* LANDING VIEW (matches top-left mockup) */}
        {view === 'landing' && (
          <div className="rounded-3xl border border-[#E6E2D8] bg-[#FBF9F5] p-8 sm:p-12 shadow-sm">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div className="space-y-6">
                <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-[#18221E] sm:text-5xl">
                  Your Skills.
                  <br />
                  Your Time.
                  <br />
                  Your <span className="text-[#0F352B]">Opportunity.</span>
                </h1>
                <p className="max-w-md text-base text-[#5D6B65]">
                  An AI-powered marketplace connecting students and businesses
                  for flexible work, projects, and skill-based opportunities.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => member ? setView(home) : router.push('/account')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0F352B] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#17483B]"
                  >
                    {member?'My dashboard':'Join Now'} <ArrowRight className="h-4 w-4" />
                  </button>
                  {!member && <button
                    onClick={() => setView('employer')}
                    className="inline-flex items-center gap-2 rounded-full border border-[#D8D3C8] bg-white px-6 py-3 text-sm font-semibold text-[#18221E] transition hover:bg-slate-50"
                  >
                    <Play className="h-4 w-4 fill-current" /> Employer Demo
                  </button>}
                </div>
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-[#EBF7F0] to-[#DDF2E6] p-8 border border-[#CBE6D6] text-center space-y-3">
                <p className="text-2xl font-bold text-[#0F352B] italic">
                  Learn • Earn • Grow
                </p>
                <p className="text-sm text-[#3B5E4F]">
                  WorkFit Intelligence matches your skills, availability, and
                  workload—then records every completed task in your verified{' '}
                  <strong>Skill Passport</strong>.
                </p>
              </div>
            </div>

            {/* 4 Opportunity Categories */}
            <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: 'Part-Time Jobs',
                  icon: Briefcase,
                  action: () => setView('student'),
                },
                {
                  title: 'One-Time Tasks',
                  icon: Zap,
                  action: () => setView('student'),
                },
                {
                  title: 'Startup Projects',
                  icon: Rocket,
                  action: () => setView('student'),
                },
                {
                  title: 'Academic Assist',
                  icon: GraduationCap,
                  action: () => setView('academic'),
                },
              ].map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.title}
                    onClick={cat.action}
                    className="flex items-center gap-3 rounded-2xl border border-[#E6E2D8] bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF7F0] text-[#0F352B]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-bold text-[#18221E]">
                      {cat.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Stats Bar */}
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#E6E2D8] pt-6 text-center">
              <div>
                <p className="text-2xl font-extrabold text-[#0F352B]">50K+</p>
                <p className="text-xs text-[#6C7A73]">Students</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#0F352B]">10K+</p>
                <p className="text-xs text-[#6C7A73]">Businesses</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#0F352B]">1M+</p>
                <p className="text-xs text-[#6C7A73]">Opportunities</p>
              </div>
            </div>
          </div>
        )}

        {view === 'student' && (
          <StudentDashboard
            key={dashboardVisit} activity={activity}
            personal={!!member}
            onRefresh={()=>reload(n=>n+1)}
            canApply={canApply}
            loading={loading}
            student={member?{...student,currentWorkloadHours:jobs.reduce((hours,job)=>
              hours+(!job.employer&&['active','revision','submitted'].includes(job.stage)?job.brief.estimatedHours:0),0)}:student}
            onUpdateStudent={setStudent}
            opportunities={opportunities}
            onAcceptOpportunity={handleAcceptOpportunity}
            onToggleDeliverable={handleToggleDeliverable}
            onSubmitWork={handleSubmitWork}
            passport={passport}
            onSwitchRole={setView}
          />
        )}

        {view === 'employer' && canHire && (
          <EmployerDashboard
            key={dashboardVisit} activity={activity}
            organization={member ? member.profile.organization || student.name : undefined}
            opportunities={member ? opportunities.filter(o=>o.mine) : opportunities}
            onDecision={decide}
            applicants={member ? inbox : undefined}
            candidates={member ? [] : CANDIDATE_POOL}
            onPublishOpportunity={handlePublishOpportunity}
            onConfirmCompletion={handleConfirmCompletion}
            onSwitchRole={setView}
          />
        )}

        {view === 'academic' && (
          <AcademicAssistDashboard
            requests={academicRequests}
            studentName={student.name}
            onCreateRequest={handleCreateAcademicRequest}
            onAcceptTutor={handleAcceptTutor}
          />
        )}

        {view === 'events' && (
          <EventsHackathonsDashboard
            hackathons={hackathons}
            onToggleHackathonRegister={handleToggleHackathonRegister}
          />
        )}
      </main>

      <footer className="mt-8 border-t border-[#E6E2D8] bg-[#FBF9F5] py-4 text-xs text-[#6C7A73]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span>WorkBridge – Inceptix 2.0 Hackathon Prototype</span>
          <span className="inline-flex items-center gap-1 font-medium text-[#0F352B]">
            <ShieldCheck className="h-3.5 w-3.5" /> FairWork Protection &
            Academic Integrity Enabled
          </span>
        </div>
      </footer>
    </div>
  );
}