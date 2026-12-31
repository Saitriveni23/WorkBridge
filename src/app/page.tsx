'use client';

import React, { useState } from 'react';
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
  INITIAL_SERVICES,
  INITIAL_STUDENT,
  INITIAL_VOLUNTEER_EVENTS,
} from '@/data/mockData';
import {
  AcademicRequest,
  HackathonEvent,
  Opportunity,
  SkillPassportEntry,
  StudentProfile,
  StudentService,
  TechEventVolunteer,
} from '@/types/workbridge';
import { StudentDashboard } from '@/components/StudentDashboard';
import { EmployerDashboard } from '@/components/EmployerDashboard';
import { AcademicAssistDashboard } from '@/components/AcademicAssistDashboard';
import { EventsHackathonsDashboard } from '@/components/EventsHackathonsDashboard';

type AppView = 'landing' | 'student' | 'employer' | 'academic' | 'events';

export default function HomePage() {
  const [view, setView] = useState<AppView>('landing');
  const [student, setStudent] = useState<StudentProfile>({
    ...INITIAL_STUDENT,
    name: 'Triveni',
  });
  const [opportunities, setOpportunities] =
    useState<Opportunity[]>(INITIAL_OPPORTUNITIES);
  const [passport, setPassport] =
    useState<SkillPassportEntry[]>(INITIAL_PASSPORT);
  const [services, setServices] = useState<StudentService[]>(INITIAL_SERVICES);
  const [academicRequests, setAcademicRequests] = useState<AcademicRequest[]>(
    INITIAL_ACADEMIC_REQUESTS
  );
  const [hackathons, setHackathons] =
    useState<HackathonEvent[]>(INITIAL_HACKATHONS);
  const [volunteerEvents, setVolunteerEvents] = useState<TechEventVolunteer[]>(
    INITIAL_VOLUNTEER_EVENTS
  );

  const handleAcceptOpportunity = (id: string) => {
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
    const target = opportunities.find((o) => o.id === oppId);
    setOpportunities((prev) =>
      prev.map((opp) =>
        opp.id === oppId
          ? { ...opp, status: 'completed', paymentStatus: 'paid' }
          : opp
      )
    );

    if (target) {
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

  const handlePublishOpportunity = (
    opp: Omit<Opportunity, 'id' | 'status' | 'paymentStatus'>
  ) => {
    const newOpp: Opportunity = {
      ...opp,
      id: `opp-${Date.now()}`,
      status: 'open',
      paymentStatus: 'escrow',
    };
    setOpportunities((prev) => [newOpp, ...prev]);
  };

  const handleAddService = (srv: Omit<StudentService, 'id' | 'rating'>) => {
    setServices((prev) => [
      { ...srv, id: `srv-${Date.now()}`, rating: 5.0 },
      ...prev,
    ]);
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

  const handleToggleVolunteerApply = (id: string) => {
    setVolunteerEvents((prev) =>
      prev.map((v) => (v.id === id ? { ...v, applied: !v.applied } : v))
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
              WorkBridge
            </span>
          </button>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-[#4A5952] md:flex">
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
          </nav>

          {/* Role Switcher */}
          <div className="flex items-center gap-1.5 rounded-full bg-[#EFECE4] p-1">
            <button
              onClick={() => setView('student')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'student'
                  ? 'bg-[#0F352B] text-white shadow-xs'
                  : 'text-[#4A5952] hover:text-[#18221E]'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" /> Student
            </button>
            <button
              onClick={() => setView('employer')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                view === 'employer'
                  ? 'bg-[#0F352B] text-white shadow-xs'
                  : 'text-[#4A5952] hover:text-[#18221E]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" /> Employer
            </button>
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
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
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
                    onClick={() => setView('student')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0F352B] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#17483B]"
                  >
                    Join Now <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setView('employer')}
                    className="inline-flex items-center gap-2 rounded-full border border-[#D8D3C8] bg-white px-6 py-3 text-sm font-semibold text-[#18221E] transition hover:bg-slate-50"
                  >
                    <Play className="h-4 w-4 fill-current" /> Employer Demo
                  </button>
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
                  action: () => setView('employer'),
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
            student={student}
            onUpdateStudent={setStudent}
            opportunities={opportunities}
            onAcceptOpportunity={handleAcceptOpportunity}
            onToggleDeliverable={handleToggleDeliverable}
            onSubmitWork={handleSubmitWork}
            passport={passport}
            services={services}
            onAddService={handleAddService}
            onSwitchRole={setView}
          />
        )}

        {view === 'employer' && (
          <EmployerDashboard
            opportunities={opportunities}
            candidates={CANDIDATE_POOL}
            services={services}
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
            volunteerEvents={volunteerEvents}
            onToggleHackathonRegister={handleToggleHackathonRegister}
            onToggleVolunteerApply={handleToggleVolunteerApply}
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
