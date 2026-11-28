import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-[#E5ECE8] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span
            className="h-8 w-1 rounded-full bg-[#16966A]"
            aria-hidden="true"
          />
          <h1 className="text-[26px] font-extrabold tracking-tight text-[#172B24] leading-snug">
            {title}
          </h1>
        </div>
        <p className="mt-1.5 text-sm font-medium text-[#718078] leading-relaxed">{subtitle}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}
