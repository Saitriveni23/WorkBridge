import {BookTutor} from '@/components/Bookings';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { tutors } from '@/data/tutors';

export function generateStaticParams() {
  return tutors.map(({id})=>({id}));
}

export default async function TutorProfile({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const tutor=tutors.find(t=>t.id===id);
  if(!tutor) notFound();
  return <main className="min-h-screen bg-[#F5F2EB] px-4 py-10 text-[#18221E]">
    <article className="mx-auto max-w-3xl">
      <Link href="/#academic" className="text-sm font-semibold">← Academic Assist</Link>
      <header className="mt-6 rounded-t-3xl bg-[#0F352B] p-7 text-white sm:p-10">
        <p className="text-xs font-semibold text-emerald-200">{tutor.subject} · Demo tutor</p>
        <h1 className="mt-4 text-3xl font-bold">{tutor.name}</h1>
        <p className="mt-2 text-sm">{tutor.background}</p>
        <p className="mt-2 text-sm">★ {tutor.rating} · {tutor.languages}</p>
      </header>
      <div className="space-y-6 rounded-b-3xl border border-stone-200 bg-white p-7 sm:p-10">
        <h2 className="text-2xl font-bold">{tutor.title}</h2>
        <p className="leading-relaxed">{tutor.bio}</p>
        <div className="flex flex-wrap justify-between gap-3 rounded-xl bg-[#EEF5F1] p-4 text-sm font-semibold">
          <span>₹{tutor.rate} per session</span><span>{tutor.duration} min · Online</span><span>{tutor.schedule} IST</span>
        </div>
        <BookTutor tutor={id}/>
        <h3 className="font-bold">What you’ll practise</h3>
        <ol className="list-decimal space-y-2 pl-5">{tutor.topics.map(topic=><li key={topic}>{topic}</li>)}</ol>
        <h3 className="font-bold">Before the session</h3><p>{tutor.prep}</p>
      </div>
    </article>
  </main>;
}
