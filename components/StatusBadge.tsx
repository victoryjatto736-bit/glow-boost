import { STATUS_LABEL } from '@/lib/format';

const styles: Record<string, string> = {
  completed: 'bg-[#E7F6EE] text-[#1E6B45]',
  success: 'bg-[#E7F6EE] text-[#1E6B45]',
  active: 'bg-[#E7F6EE] text-[#1E6B45]',
  answered: 'bg-[#E7F6EE] text-[#1E6B45]',
  in_progress: 'bg-[#E6EEFC] text-[#1F4FA8]',
  processing: 'bg-[#E6EEFC] text-[#1F4FA8]',
  open: 'bg-[#E6EEFC] text-[#1F4FA8]',
  pending: 'bg-[#FFF2DB] text-[#8A5300]',
  partial: 'bg-petal text-rose-deep',
  canceled: 'bg-[#F1ECEE] text-[#5A3848]',
  closed: 'bg-[#F1ECEE] text-[#5A3848]',
  failed: 'bg-[#FFE1E8] text-[#A3123F]',
  suspended: 'bg-[#FFE1E8] text-[#A3123F]',
};

export default function StatusBadge({ status }: { status: string }) {
  const label = STATUS_LABEL[status] || status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${styles[status] || 'bg-petal text-rose-deep'}`}>
      {label}
    </span>
  );
}
