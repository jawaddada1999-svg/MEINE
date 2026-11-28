import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-[#E3EAE5] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-7 rounded-full bg-[#16966A]" aria-hidden="true" />
          <h1 className="text-[23px] sm:text-[25px] font-bold tracking-tight text-[#172B24] leading-snug">
            {title}
          </h1>
        </div>
        <p className="mt-1.5 text-[13px] font-medium text-[#77867E] leading-relaxed">{subtitle}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}
