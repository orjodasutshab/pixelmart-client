import { Archive, Check, Clock, ShieldAlert, X } from 'lucide-react';

const STATUS_MAP: Record<
  string,
  { label: string; color: string; icon: 'check' | 'clock' | 'x' | 'archive' | 'alert' }
> = {
  approved: { label: 'Approved', color: 'badge-success', icon: 'check' },
  paid: { label: 'Paid', color: 'badge-success', icon: 'check' },
  verified: { label: 'Verified', color: 'badge-success', icon: 'check' },
  completed: { label: 'Completed', color: 'badge-success', icon: 'check' },
  active: { label: 'Active', color: 'badge-success', icon: 'check' },
  pending: { label: 'Pending', color: 'badge-warning', icon: 'clock' },
  rejected: { label: 'Rejected', color: 'badge-error', icon: 'x' },
  failed: { label: 'Failed', color: 'badge-error', icon: 'x' },
  blocked: { label: 'Blocked', color: 'badge-error', icon: 'alert' },
  removed: { label: 'Removed', color: 'badge-error', icon: 'x' },
  archived: { label: 'Archived', color: 'badge-neutral', icon: 'archive' },
  cancelled: { label: 'Cancelled', color: 'badge-neutral', icon: 'archive' },
  inactive: { label: 'Inactive', color: 'badge-neutral', icon: 'archive' },
  refunded: { label: 'Refunded', color: 'badge-info', icon: 'archive' },
  refund_requested: { label: 'Refund Pending', color: 'badge-warning', icon: 'clock' },
};

export function StatusText({ status, label }: { status: string; label?: string }) {
  const entry = STATUS_MAP[status.toLowerCase()] || {
    label: status,
    color: 'badge-neutral',
    icon: 'clock' as const,
  };
  return (
    <span className={`badge badge-soft gap-1.5 font-medium whitespace-nowrap ${entry.color}`}>
      {entry.icon === 'check' && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />}
      {entry.icon === 'clock' && <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />}
      {entry.icon === 'x' && <X className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />}
      {entry.icon === 'archive' && <Archive className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />}
      {entry.icon === 'alert' && <ShieldAlert className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />}
      <span>{label || entry.label}</span>
    </span>
  );
}
