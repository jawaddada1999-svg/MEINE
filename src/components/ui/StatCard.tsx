import React from 'react';

export type StatTone = 'navy' | 'blue' | 'teal' | 'orange' | 'success' | 'warning' | 'danger' | 'info';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  tone?: StatTone;
  helper?: string;
}

// Mirrors the My Business KPI palette. Keep semantic warning/error tones,
// but use the same surfaces, borders, shadows and icon treatment.
const TONE_MAP: Record<StatTone, { iconBg: string; iconText: string; iconBorder: string; helperBg: string; helperText: string }> = {
  navy: { iconBg: 'bg-[#12352B]/10', iconText: 'text-[#12352B]', iconBorder: 'border-[#12352B]/20', helperBg: 'bg-[#12352B]/10', helperText: 'text-[#12352B]' },
  blue: { iconBg: 'bg-[#E0F2FE]', iconText: 'text-[#0EA5E9]', iconBorder: 'border-[#0EA5E9]/40', helperBg: 'bg-[#E0F2FE]', helperText: 'text-[#0284C7]' },
  teal: { iconBg: 'bg-[#D1FAE5]/75', iconText: 'text-[#117A57]', iconBorder: 'border-[#16966A]/35', helperBg: 'bg-[#D1FAE5]/75', helperText: 'text-[#117A57]' },
  orange: { iconBg: 'bg-[#FEF3C7]', iconText: 'text-[#F59E0B]', iconBorder: 'border-[#F59E0B]/40', helperBg: 'bg-[#FEF3C7]', helperText: 'text-[#B45309]' },
  success: { iconBg: 'bg-[#ECFDF5]', iconText: 'text-[#16966A]', iconBorder: 'border-[#10B981]/40', helperBg: 'bg-[#ECFDF5]', helperText: 'text-[#117A57]' },
  warning: { iconBg: 'bg-[#FEF3C7]', iconText: 'text-[#F59E0B]', iconBorder: 'border-[#F59E0B]/40', helperBg: 'bg-[#FEF3C7]', helperText: 'text-[#92400E]' },
  danger: { iconBg: 'bg-[#FEE2E2]', iconText: 'text-[#EF4444]', iconBorder: 'border-[#EF4444]/40', helperBg: 'bg-[#FEE2E2]', helperText: 'text-[#DC2626]' },
  info: { iconBg: 'bg-[#E0F2FE]', iconText: 'text-[#0EA5E9]', iconBorder: 'border-[#0EA5E9]/40', helperBg: 'bg-[#E0F2FE]', helperText: 'text-[#0284C7]' },
};

export function StatCard({ label, value, icon: Icon, tone = 'navy', helper }: StatCardProps) {
  const style = TONE_MAP[tone];
  return (
    <div className="card-surface kpi-card group relative overflow-hidden rounded-2xl border border-[#E3EAE5] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md min-h-[142px] flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconText} ${style.iconBorder}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
        {helper && <span className={`inline-flex items-center rounded-md border px-2 py-1 text-[11px] font-bold tabular-nums ${style.helperBg} ${style.helperText} ${style.iconBorder}`}>{helper}</span>}
      </div>
      <div>
        <div className="font-display text-[26px] sm:text-[28px] font-extrabold tabular-nums tracking-tight text-[#172B24] leading-tight">{value}</div>
        <div className="mt-1.5 text-[12px] sm:text-[13px] font-semibold text-[#66776D] leading-snug">{label}</div>
      </div>
      <span className="pointer-events-none absolute inset-x-5 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#16966A]/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );rt React from 'react';

export type StatTone = 'navy' | 'blue' | 'teal' | 'orange' | 'success' | 'warning' | 'danger' | 'info';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  tone?: StatTone;
  helper?: string;
}

// Mirrors the My Business KPI palette. Keep semantic warning/error tones,
// but use the same surfaces, borders, shadows and icon treatment.
const TONE_MAP: Record<StatTone, { iconBg: string; iconText: string; iconBorder: string; helperBg: string; helperText: string }> = {
  navy: { iconBg: 'bg-[#12352B]/10', iconText: 'text-[#12352B]', iconBorder: 'border-[#12352B]/20', helperBg: 'bg-[#12352B]/10', helperText: 'text-[#12352B]' },
  blue: { iconBg: 'bg-[#E0F2FE]', iconText: 'text-[#0EA5E9]', iconBorder: 'border-[#0EA5E9]/40', helperBg: 'bg-[#E0F2FE]', helperText: 'text-[#0284C7]' },
  teal: { iconBg: 'bg-[#D1FAE5]/75', iconText: 'text-[#117A57]', iconBorder: 'border-[#16966A]/35', helperBg: 'bg-[#D1FAE5]/75', helperText: 'text-[#117A57]' },
  orange: { iconBg: 'bg-[#FEF3C7]', iconText: 'text-[#F59E0B]', iconBorder: 'border-[#F59E0B]/40', helperBg: 'bg-[#FEF3C7]', helperText: 'text-[#B45309]' },
  success: { iconBg: 'bg-[#ECFDF5]', iconText: 'text-[#16966A]', iconBorder: 'border-[#10B981]/40', helperBg: 'bg-[#ECFDF5]', helperText: 'text-[#117A57]' },
  warning: { iconBg: 'bg-[#FEF3C7]', iconText: 'text-[#F59E0B]', iconBorder: 'border-[#F59E0B]/40', helperBg: 'bg-[#FEF3C7]', helperText: 'text-[#92400E]' },
  danger: { iconBg: 'bg-[#FEE2E2]', iconText: 'text-[#EF4444]', iconBorder: 'border-[#EF4444]/40', helperBg: 'bg-[#FEE2E2]', helperText: 'text-[#DC2626]' },
  info: { iconBg: 'bg-[#E0F2FE]', iconText: 'text-[#0EA5E9]', iconBorder: 'border-[#0EA5E9]/40', helperBg: 'bg-[#E0F2FE]', helperText: 'text-[#0284C7]' },
};

export function StatCard({ label, value, icon: Icon, tone = 'navy', helper }: StatCardProps) {
  const style = TONE_MAP[tone];
  return (
    <div className="bg-white rounded-2xl border border-[#E5ECE8] bg-white shadow-[0_8px_24px_rgba(16,40,30,0.045)] hover:border-[#B8D4C5] card-surface kpi-card p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(16,40,30,0.085)] min-h-[132px]">
      <div className="flex items-start justify-between gap-3">
        <div className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconText} ${style.iconBorder}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
        {helper && <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-bold tabular-nums ${style.helperBg} ${style.helperText} ${style.iconBorder}`}>{helper}</span>}
      </div>
      <div>
        <div className="font-display text-2xl sm:text-[26px] font-extrabold tabular-nums tracking-tight text-[#1F2937] leading-tight">{value}</div>
        <div className="mt-1.5 text-[13px] font-bold text-[#1F2937] leading-snug">{label}</div>
      </div>
    </div>
  );
}
