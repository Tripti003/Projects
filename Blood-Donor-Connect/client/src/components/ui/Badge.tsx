import type { ReactNode } from 'react';
import type { BloodGroup, RequestStatus, UrgencyLevel } from '@/types/domain';

type BadgeTone = 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'navy';

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-[#F2F4F7] text-[#475467] border-[#E4E7EC]',
  primary: 'bg-[#FFF1F3] text-[#C6283D] border-[#FECDD3]',
  accent: 'bg-[#E63950]/10 text-[#C6283D] border-[#E63950]/25',
  success: 'bg-[#ECFDF5] text-[#21966B] border-[#A7F3D0]',
  warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  navy: 'bg-[#172B4D]/8 text-[#172B4D] border-[#172B4D]/15',
};

export function Badge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function BloodGroupBadge({
  group,
  size = 'md',
}: {
  group: BloodGroup;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'lg'
      ? 'h-11 w-11 text-sm rounded-xl'
      : size === 'sm'
      ? 'h-7 w-9 text-xs rounded-lg'
      : 'h-9 w-10 text-xs rounded-xl';

  return (
    <span
      className={`inline-flex items-center justify-center border border-[#FECDD3] bg-[#FFF1F3] font-heading font-extrabold text-[#C6283D] ${sizeClass}`}
    >
      {group}
    </span>
  );
}

export function UrgencyBadge({ urgency }: { urgency: UrgencyLevel }) {
  if (urgency === 'critical') {
    return (
      <Badge tone="primary">
        <span className="h-1.5 w-1.5 rounded-full bg-[#E63950]" />
        Critical
      </Badge>
    );
  }
  if (urgency === 'urgent') {
    return <Badge tone="warning">Urgent</Badge>;
  }
  return <Badge tone="neutral">Standard</Badge>;
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  switch (status) {
    case 'fulfilled':
      return <Badge tone="success">Fulfilled</Badge>;
    case 'searching':
      return <Badge tone="warning">Searching for Donors</Badge>;
    case 'donor_responded':
      return <Badge tone="navy">Donor Responded</Badge>;
    case 'matched':
      return <Badge tone="navy">Matched</Badge>;
    case 'in_transit':
      return <Badge tone="warning">In Transit</Badge>;
    case 'cancelled':
      return <Badge tone="neutral">Cancelled</Badge>;
    default:
      return <Badge tone="accent">Pending</Badge>;
  }
}
