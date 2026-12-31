'use client';

import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  MapPin,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import { HackathonEvent, TechEventVolunteer } from '@/types/workbridge';

interface EventsHackathonsDashboardProps {
  hackathons: HackathonEvent[];
  volunteerEvents: TechEventVolunteer[];
  onToggleHackathonRegister: (id: string) => void;
  onToggleVolunteerApply: (id: string) => void;
}

export function EventsHackathonsDashboard({
  hackathons,
  volunteerEvents,
  onToggleHackathonRegister,
  onToggleVolunteerApply,
}: EventsHackathonsDashboardProps) {
  const [tab, setTab] = useState<'hackathons' | 'volunteering'>('hackathons');
  const [teamMatched, setTeamMatched] = useState(false);

  return (
    <div className="space-y-6 rounded-3xl border border-[#E6E2D8] bg-[#FBF9F5] p-6 sm:p-8 shadow-sm">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#0F352B] to-[#1D5444] p-6 text-white">
        <div>
          <h2 className="text-2xl font-bold">Hackathons & Paid Tech Events</h2>
          <p className="mt-1 text-sm text-emerald-100/85">
            Register for hackathons to build & win, or volunteer at tech events
            and get paid.
          </p>
        </div>

        <div className="flex gap-2 rounded-full bg-[#18473A] p-1">
          <button
            onClick={() => setTab('hackathons')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === 'hackathons'
                ? 'bg-white text-[#0F352B]'
                : 'text-emerald-100 hover:text-white'
            }`}
          >
            Hackathons ({hackathons.length})
          </button>
          <button
            onClick={() => setTab('volunteering')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === 'volunteering'
                ? 'bg-white text-[#0F352B]'
                : 'text-emerald-100 hover:text-white'
            }`}
          >
            Paid Volunteering ({volunteerEvents.length})
          </button>
        </div>
      </div>

      {/* HACKATHONS TAB */}
      {tab === 'hackathons' && (
        <div className="space-y-4">
          {/* Team-Builder Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CBE6D6] bg-[#EBF7F0] p-4">
            <div>
              <p className="text-sm font-bold text-[#0F352B]">
                🤝 Hackathon Team-Builder
              </p>
              <p className="text-xs text-[#3B5E4F]">
                {teamMatched
                  ? 'Matched! Team: Triveni (Frontend) + Aarav (Backend/AI) + Rohan (UI/UX)'
                  : 'Auto-match with complementary skills (Frontend + Backend + UI/UX).'}
              </p>
            </div>
            <button
              onClick={() => setTeamMatched(!teamMatched)}
              className="rounded-full bg-[#0F352B] px-4 py-1.5 text-xs font-semibold text-white"
            >
              {teamMatched ? '✓ Team Ready' : 'Find Teammates'}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
          {hackathons.map((hack) => (
            <div
              key={hack.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF2E6] px-2.5 py-0.5 text-xs font-bold text-[#0F5132]">
                    <Trophy className="h-3 w-3" /> {hack.prizePool} Prize Pool
                  </span>
                  <span className="rounded-full bg-[#F3F0EA] px-2.5 py-0.5 text-xs font-semibold text-[#4A5952]">
                    {hack.mode}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-bold text-[#18221E]">
                  {hack.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#6C7A73]">
                  Organized by {hack.organizer}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {hack.tracks.map((track) => (
                    <span
                      key={track}
                      className="rounded-md bg-[#F3F0EA] px-2 py-0.5 text-xs font-medium text-[#3B4742]"
                    >
                      {track}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1EFE9] pt-3 text-xs">
                <div className="space-y-0.5 text-[#5D6B65]">
                  <p className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> {hack.date}
                  </p>
                  <p className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> Team: {hack.teamSize}
                  </p>
                </div>

                <button
                  onClick={() => onToggleHackathonRegister(hack.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-semibold transition ${
                    hack.registered
                      ? 'bg-[#DDF2E6] text-[#0F5132]'
                      : 'bg-[#0F352B] text-white hover:bg-[#17483B]'
                  }`}
                >
                  {hack.registered ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" /> Registered
                    </>
                  ) : (
                    'Register Now'
                  )}
                </button>
              </div>
            </div>
          ))}
          </div>
        </div>
      )}

      {/* PAID TECH EVENT VOLUNTEERING TAB */}
      {tab === 'volunteering' && (
        <div className="grid gap-4 md:grid-cols-2">
          {volunteerEvents.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E6E2D8] bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF2E6] px-2.5 py-0.5 text-xs font-bold text-[#0F5132]">
                    <Wallet className="h-3 w-3" /> {ev.stipend}
                  </span>
                  <span className="rounded-full bg-[#F3F0EA] px-2.5 py-0.5 text-xs font-semibold text-[#4A5952]">
                    {ev.hours}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-bold text-[#18221E]">
                  {ev.eventName}
                </h3>
                <p className="mt-0.5 text-xs font-semibold text-[#0F352B]">
                  Role: {ev.role}
                </p>
                <p className="mt-0.5 text-xs text-[#6C7A73]">
                  Organized by {ev.organizer}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1EFE9] pt-3 text-xs">
                <div className="space-y-0.5 text-[#5D6B65]">
                  <p className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> {ev.date}
                  </p>
                  <p className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {ev.location}
                  </p>
                </div>

                <button
                  onClick={() => onToggleVolunteerApply(ev.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-semibold transition ${
                    ev.applied
                      ? 'bg-[#DDF2E6] text-[#0F5132]'
                      : 'bg-[#0F352B] text-white hover:bg-[#17483B]'
                  }`}
                >
                  {ev.applied ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" /> Applied (Paid)
                    </>
                  ) : (
                    'Apply as Paid Volunteer'
                  )}
                </button>
              </div>
            </div>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}
