import type { ReactNode } from 'react';
import { Card } from './Card';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  tone?: 'primary' | 'success' | 'navy';
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  tone = 'navy',
}: StatCardProps) {
  const iconWrap =
    tone === 'primary'
      ? 'bg-[#FFF1F3] text-[#C6283D]'
      : tone === 'success'
      ? 'bg-[#ECFDF5] text-[#21966B]'
      : 'bg-[#172B4D]/6 text-[#172B4D]';

  return (
    <Card hoverable className="animate-fade-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
            {label}
          </p>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#172B4D]">
            {value}
          </p>
          {trend && (
            <p className="mt-2 text-xs font-medium text-[#667085]">{trend}</p>
          )}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconWrap}`}>
          {icon}
        </div>
      </div>
    </Card>
  );
}
