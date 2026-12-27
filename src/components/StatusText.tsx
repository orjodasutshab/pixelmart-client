import { Archive, Check, Clock, ShieldAlert, X } from 'lucide-react';

const STATUS_MAP: Record<
  string,
  { label: string; color: string; icon: 'check' | 'clock' | 'x' | 'archive' | 'alert' }
> = {
  approved: { label: 'Approved', color: 'text-[#15803D]', icon: 'check' },
  paid: { label: 'Paid', color: 'text-[#15803D]', icon: 'check' },
  verified: { label: 'Verified', color: 'text-[#15803D]', icon: 'check' },
  completed: { label: 'Completed', color: 'text-[#15803D]', icon: 'check' },
  active: { label: 'Active', color: 'text-[#15803D]', icon: 'check' },
  pending: { label: 'Pending', color: 'text-[#B45309]', icon: 'clock' },
  rejected: { label: 'Rejected', color: 'text-[#B91C1C]', icon: 'x' },
  failed: { label: 'Failed', color: 'text-[#B91C1C]', icon: 'x' },
  blocked: { label: 'Blocked', color: 'text-[#B91C1C]', icon: 'alert' },
  removed: { label: 'Removed', color: 'text-[#B91C1C]', icon: 'x' },
  archived: { label: 'Archived', color: 'text-[#52525B]', icon: 'archive' },
  cancelled: { label: 'Cancelled', color: 'text-[#52525B]', icon: 'archive' },
  inactive: { label: 'Inactive', color: 'text-[#52525B]', icon: 'archive' },
  refunded: { label: 'Refunded', color: 'text-[#1D4ED8]', icon: 'archive' },
  refund_requested: { label: 'Refund Pending', color: 'text-[#B45309]', icon: 'clock' },
};

export function StatusText({ status, label }: { status: string; label?: string }) {
  const entry = STATUS_MAP[status.toLowerCase()] || {
    label: status,
    color: 'text-[#4B5262]',
    icon: 'clock' as const,
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${entry.color}`}>
      {entry.icon === 'check' && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />}
      {entry.icon === 'clock' && <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />}
      {entry.icon === 'x' && <X className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />}
      {entry.icon === 'archive' && <Archive className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />}
      {entry.icon === 'alert' && <ShieldAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />}
      <span>{label || entry.label}</span>
    </span>
  );
}
