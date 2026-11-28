import React from 'react';

export type StatTone = 'navy' | 'blue' | 'teal' | 'orange' | 'success' | 'warning' | 'danger' | 'info';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  tone?: StatTone;
  helper?: string;
}

const TONE_MAP: Record<StatTone, { accent: string; iconWrap: string; helperBadge: string }> = {
  navy: { accent: 'bg-[#12352B]', iconWrap: 'bg-[#EAF0EC] text-[#12352B]', helperBadge: 'bg-[#EAF0EC] text-[#12352B]' },
  blue: { accent: 'bg-[#0284C7]', iconWrap: 'bg-[#EAF4FA] text-[#0369A1]', helperBadge: 'bg-[#EAF4FA] text-[#0369A1]' },
  teal: { accent: 'bg-[#16966A]', iconWrap: 'bg-[#E7F4ED] text-[#147A56]', helperBadge: 'bg-[#E7F4ED] text-[#147A56]' },
  orange: { accent: 'bg-[#EA580C]', iconWrap: 'bg-[#FFF1E8] text-[#C2410C]', helperBadge: 'bg-[#FFF1E8] text-[#C2410C]' },
  success: { accent: 'bg-[#16966A]', iconWrap: 'bg-[#E7F4ED] text-[#147A56]', helperBadge: 'bg-[#E7F4ED] text-[#147A56]' },
  warning: { accent: 'bg-[#D97706]', iconWrap: 'bg-[#FFF7E6] text-[#92400E]', helperBadge: 'bg-[#FFF7E6] text-[#92400E]' },
  danger: { accent: 'bg-[#DC2626]', iconWrap: 'bg-[#FEF2F2] text-[#B91C1C]', helperBadge: 'bg-[#FEF2F2] text-[#B91C1C]' },
  info: { accent: 'bg-[#0284C7]', iconWrap: 'bg-[#EAF4FA] text-[#0369A1]', helperBadge: 'bg-[#EAF4FA] text-[#0369A1]' },
};

export function StatCard({ label, value, icon: Icon, tone = 'navy', helper }: StatCardProps) {
  const style = TONE_MAP[tone];
  return (
    <div className="group relative min-h-[132px] overflow-hidden rounded-2xl border border-[#E3EAE5] bg-white p-4 sm:p-5 shadow-[0_2px_10px_rgba(18,53,43,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(18,53,43,0.09)]">
      <div className={`absolute inset-x-4 top-0 h-[3px] rounded-b-full ${style.accent}`} />
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-semibold leading-6 text-[#64748B]">{label}</p>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconWrap}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-2">
        <p className="text-[30px] font-extrabold tracking-[-0.04em] text-[#1F2937] tabular-nums">{value}</p>
        {helper && <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold tabular-nums ${style.helperBadge}`}>{helper}</span>}
      </div>
    </div>
  );
}
