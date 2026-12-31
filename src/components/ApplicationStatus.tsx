import type { ApplicationStatus } from '@/types/workbridge';

const styles = {
  pending:'bg-amber-50 text-amber-900',
  approved:'bg-emerald-50 text-emerald-900',
  rejected:'bg-rose-50 text-rose-900',
};

export function StatusBadge({status='pending'}:{status?:ApplicationStatus|null}) {
  const value=status ?? 'pending';
  return <span className={'rounded-full px-3 py-1 text-xs font-semibold '+styles[value]}>
    {{pending:'Pending review',approved:'Approved',rejected:'Rejected'}[value]}
  </span>;
}
