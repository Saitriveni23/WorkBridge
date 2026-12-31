'use client';

import Link from 'next/link';
import { tutors } from '@/data/tutors';
import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Code2,
  Cpu,
  GraduationCap,
  ShieldAlert,
  Sigma,
} from 'lucide-react';
import { AcademicRequest } from '@/types/workbridge';

interface AcademicAssistDashboardProps {
  requests: AcademicRequest[];
  studentName: string;
  onCreateRequest: (req: Omit<AcademicRequest, 'id' | 'status'>) => void;
  onAcceptTutor: (id: string) => void;
}

const POPULAR_SUBJECTS = [
  { name: 'DSA', icon: Code2, color: 'bg-blue-50 text-blue-700' },
  { name: 'Operating Systems', icon: Cpu, color: 'bg-emerald-50 text-emerald-700' },
  { name: 'Maths', icon: Sigma, color: 'bg-amber-50 text-amber-700' },
  { name: 'Machine Learning', icon: GraduationCap, color: 'bg-purple-50 text-purple-700' },
];

export function AcademicAssistDashboard({
  requests,
  studentName,
  onCreateRequest,
  onAcceptTutor,
}: AcademicAssistDashboardProps) {
  const [filter,setFilter]=useState('');
  const matches=tutors.filter(t=>!filter || t.subject===filter);
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [budget, setBudget] = useState('₹500 / session');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !topic.trim()) return;
    onCreateRequest({
      requesterName: `${studentName} (Student)`,
      subject: subject.trim(),
      topic: topic.trim(),
      preferredTime: preferredTime.trim() || 'Flexible this week',
      budget: budget.trim() || '₹400 / session',
      description:
        description.trim() ||
        'Looking for conceptual explanation and exam preparation guidance.',
    });
    setSubject('');
    setTopic('');
    setPreferredTime('');
    setDescription('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6 rounded-3xl border border-[#E6E2D8] bg-[#FBF9F5] p-6 sm:p-8 shadow-sm">
      {/* Header Banner (matches bottom-right mockup) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#EBF7F0] to-[#F7F4EE] p-6 border border-[#CBE6D6]">
        <div>
          <h2 className="text-2xl font-bold text-[#18221E]">Academic Assist</h2>
          <p className="mt-1 text-sm text-[#4A5952]">
            Get help. Share knowledge. Learn together.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              onClick={() => setShowForm(!showForm)}
              className="rounded-full bg-[#0F352B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#17483B]"
            >
              {showForm ? 'Close Form' : 'Request Help'}
            </button>
            <button
              onClick={() => {setShowForm(false);document.getElementById('help-requests')?.scrollIntoView({block:'center'});}}
              className="rounded-full border border-[#E6E2D8] bg-white px-5 py-2 text-xs font-semibold text-[#18221E] hover:bg-slate-50"
            >
              Offer Help
            </button>
          </div>
        </div>
      </div>

      {/* Popular Subjects 4-Card Grid */}
      <div>
        <h3 className="mb-3 text-sm font-bold text-[#18221E]">
          Popular Subjects
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {POPULAR_SUBJECTS.map((subj) => {
            const Icon = subj.icon;
            return (
              <button
                type="button"
                aria-pressed={filter===subj.name}
                onClick={()=>setFilter(filter===subj.name?'':subj.name)}
                key={subj.name}
                className="flex cursor-pointer flex-col items-center justify-center aria-pressed:ring-2 aria-pressed:ring-[#286B56] aria-pressed:bg-emerald-50 rounded-2xl border border-[#E6E2D8] bg-white p-4 text-center shadow-xs"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${subj.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-2 text-xs font-bold text-[#18221E]">
                  {subj.name}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Academic Integrity Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <strong>Academic Integrity Protection:</strong> Supports peer
          tutoring, concept explanations, and exam prep. Plagiarism and
          outsourced assignment submissions are prohibited.
        </p>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-4 rounded-2xl border border-[#E6E2D8] bg-white p-5 sm:grid-cols-2"
        >
          <input
            type="text"
            required
            placeholder="Subject (e.g., Human Physiology)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Topic / Exam Focus"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Preferred Session Time"
            value={preferredTime}
            onChange={(e) => setPreferredTime(e.target.value)}
            className="rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            placeholder="What do you need help understanding?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-xl border border-[#E6E2D8] px-3 py-2 text-sm sm:col-span-2"
          />
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="rounded-full bg-[#0F352B] px-5 py-2 text-xs font-semibold text-white"
            >
              Post Tutoring Request
            </button>
          </div>
        </form>
      )}

      <section className="space-y-4">
        <div className="flex justify-between gap-3">
          <h3 aria-live="polite" className="font-bold">{filter || 'All'} tutors ({matches.length})</h3>
          {filter && <button className="text-sm font-semibold underline" onClick={()=>setFilter('')}>All subjects</button>}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {matches.map(t=><article key={t.id} className="rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs">
            <div className="flex justify-between text-xs font-semibold text-[#285645]"><span>{t.subject}</span><span>★ {t.rating}</span></div>
            <h4 className="mt-3 text-lg font-bold">{t.name}</h4>
            <p className="text-sm">{t.title}</p>
            <p className="mt-2 text-xs text-[#5D6B65]">{t.schedule} IST · {t.duration} min · {t.languages}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-sm font-semibold">
              ₹{t.rate} / session
              <Link href={'/tutors/'+t.id} aria-label={'More details about '+t.name}
                className="rounded-full bg-[#0F352B] px-4 py-2 text-xs text-white">More details ↗</Link>
            </div>
          </article>)}
        </div>
      </section>
      <h3 id="help-requests" className="font-bold">Student help requests</h3>
      <div className="grid gap-4 md:grid-cols-2">
        {requests.map((req) => (
          <div
            key={req.id}
            className="flex flex-col justify-between rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF2E6] px-2.5 py-0.5 text-xs font-bold text-[#0F5132]">
                  <BookOpen className="h-3 w-3" /> {req.subject}
                </span>
                <span className="rounded-full bg-[#F3F0EA] px-2.5 py-0.5 text-xs font-semibold text-[#4A5952]">
                  {req.status === 'matched' ? 'Tutor Matched' : 'Open Request'}
                </span>
              </div>
              <h3 className="mt-2 text-base font-bold text-[#18221E]">
                {req.topic}
              </h3>
              <p className="mt-0.5 text-xs text-[#6C7A73]">
                Requested by {req.requesterName}
              </p>
              <p className="mt-2 text-sm text-[#5D6B65]">{req.description}</p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1EFE9] pt-3 text-xs">
              <div className="space-y-0.5 text-[#5D6B65]">
                <p className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" /> {req.preferredTime}
                </p>
                <p className="font-bold text-[#18221E]">{req.budget}</p>
              </div>

              {req.status === 'open' && req.requesterName === studentName+' (Student)' ? <span>Your request</span> : req.status === 'open' ? (
                <button
                  onClick={() => onAcceptTutor(req.id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F352B] px-4 py-2 font-semibold text-white hover:bg-[#17483B]"
                >
                  <GraduationCap className="h-4 w-4" /> Offer Tutoring
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-[#0F5132]">
                  <CheckCircle2 className="h-4 w-4" /> Matched with{' '}
                  {req.matchedTutorName}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
