import React, { useState } from 'react';

export interface SeriesPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

interface ChartProps {
  data: SeriesPoint[];
  valueFormatter?: (v: number) => string;
  primaryColor?: string;
  secondaryColor?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
}

export function SimpleBarChart({
  data,
  valueFormatter = (v) => String(v),
  primaryColor = '#0D7A72',
}: ChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="relative w-full" dir="ltr">
      <div className="absolute inset-x-0 top-2 bottom-8 flex flex-col justify-between pointer-events-none">
        {[100, 75, 50, 25, 0].map((tick) => <div key={tick} className="border-t border-dashed border-[#E4ECE7] w-full" />)}
      </div>
      <div className="relative flex h-56 items-end gap-1.5 sm:gap-2.5 px-1">
        {data.map((point, idx) => {
          const pct = Math.max(3, (point.value / maxVal) * 100);
          const isHovered = hoveredIdx === idx;
          return (
            <div key={point.label} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end"
              onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(null)}>
              <span className="mb-1 text-[9px] sm:text-[10px] font-extrabold text-[#31483D] tabular-nums">{point.value}</span>
              <div className="flex h-[78%] w-full items-end justify-center">
                <div className="w-full max-w-[34px] rounded-t-lg transition-all duration-300"
                  style={{height: `${pct}%`, background: isHovered ? 'linear-gradient(180deg,#FB923C,#EA580C)' : `linear-gradient(180deg,${primaryColor}B8,${primaryColor})`, boxShadow:isHovered?'0 5px 14px rgba(234,88,12,.2)':'0 3px 10px rgba(13,122,114,.10)'}} />
              </div>
              {isHovered && <div className="absolute top-1 z-10 rounded-lg bg-[#17372C] px-2 py-1 text-[10px] font-bold text-white shadow-lg whitespace-nowrap">{valueFormatter(point.value)}</div>}
              <span className="mt-2 h-5 text-[9px] sm:text-[10px] font-bold text-[#596C61] whitespace-nowrap">{point.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SmoothAreaChart({
  data,
  valueFormatter = (v) => String(v),
  primaryColor = '#053332',
}: ChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 520;
  const height = 180;
  const padX = 24;
  const padY = 20;
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  const coords = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - (d.value / maxVal) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = coords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`
      : '';

  return (
    <div className="relative w-full" dir="ltr">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full overflow-visible">
        <defs>
          <linearGradient id="ibondaAreaGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#15803D" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#DF4416" stopOpacity="0.10" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((step) => {
          const y = height - padY - step * (height - padY * 2);
          return (
            <line
              key={step}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#D5E2E1"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#ibondaAreaGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={primaryColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map((pt, idx) => (
          <g
            key={pt.label}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIdx === idx ? 5.5 : 3.5}
              fill="#FFFFFF"
              stroke={hoveredIdx === idx ? '#DF4416' : '#15803D'}
              strokeWidth="2.2"
            />
            {hoveredIdx === idx && (
              <g transform={`translate(${Math.min(Math.max(pt.x, 55), width - 55)}, ${Math.max(pt.y - 26, 12)})`}>
                <rect x="-48" y="-12" width="96" height="22" rx="4" fill="#053332" />
                <text
                  x="0"
                  y="3"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10"
                  fontWeight="600"
                >
                  {valueFormatter(pt.value)}
                </text>
              </g>
            )}
          </g>
        ))}
      </svg>
      <div className="mt-1 flex items-center justify-between px-4 text-[11px] font-bold text-[#000000] tabular-nums" dir="ltr">
        {data.map((d) => (
          <span key={d.label}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}

export function GroupedComparisonChart({
  data,
  primaryColor = '#EA580C',
  secondaryColor = '#15803D',
  primaryLabel = 'Trials',
  secondaryLabel = 'Paid',
}: ChartProps) {
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.value, d.secondaryValue || 0]));
  const totalPrimary = data.reduce((sum, d) => sum + d.value, 0);
  const totalSecondary = data.reduce((sum, d) => sum + (d.secondaryValue || 0), 0);
  return (
    <div className="w-full space-y-3" dir="ltr">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-[#E8EFEB] bg-white p-2.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#64746B]"><span className="h-2 w-2 rounded-full" style={{backgroundColor:primaryColor}}/>{primaryLabel}</div>
          <div className="mt-1 text-lg font-black tabular-nums" style={{color:primaryColor}}>{totalPrimary.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border border-[#E8EFEB] bg-white p-2.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#64746B]"><span className="h-2 w-2 rounded-full" style={{backgroundColor:secondaryColor}}/>{secondaryLabel}</div>
          <div className="mt-1 text-lg font-black tabular-nums" style={{color:secondaryColor}}>{totalSecondary.toLocaleString()}</div>
        </div>
      </div>
      <div className="relative flex h-56 items-end gap-1 rounded-2xl border border-[#E7EFEB] bg-gradient-to-b from-[#F7FAF9] to-white px-1.5 pt-6 pb-2 sm:gap-2 sm:px-2">
        <div className="pointer-events-none absolute inset-x-2 top-6 bottom-8 flex flex-col justify-between">
          {[100,75,50,25,0].map(t=><div key={t} className="border-t border-dashed border-[#DFE9E4]"/>)}
        </div>
        {data.map((d) => {
          const a=(d.value/maxVal)*100;
          const b=((d.secondaryValue||0)/maxVal)*100;
          return (
            <div key={d.label} className="relative z-[1] flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              <div className="mb-1 flex h-4 w-full items-center justify-center gap-0.5 whitespace-nowrap">
                <span className="text-[8px] font-black tabular-nums sm:text-[9px]" style={{color:primaryColor}}>{d.value}</span>
                <span className="text-[8px] text-slate-400">·</span>
                <span className="text-[8px] font-black tabular-nums sm:text-[9px]" style={{color:secondaryColor}}>{d.secondaryValue||0}</span>
              </div>
              <div className="flex h-[78%] w-full items-end justify-center gap-0.5 sm:gap-1">
                <div className="w-full max-w-[22px] rounded-t-md transition-all duration-300" style={{height:`${Math.max(d.value>0?3:0,a)}%`,background:`linear-gradient(180deg,${primaryColor}B8,${primaryColor})`,boxShadow:`0 3px 8px ${primaryColor}20`}} title={`${primaryLabel}: ${d.value}`}/>
                <div className="w-full max-w-[22px] rounded-t-md transition-all duration-300" style={{height:`${Math.max((d.secondaryValue||0)>0?3:0,b)}%`,background:`linear-gradient(180deg,${secondaryColor}B8,${secondaryColor})`,boxShadow:`0 3px 8px ${secondaryColor}20`}} title={`${secondaryLabel}: ${d.secondaryValue||0}`}/>
              </div>
              <span className="mt-2 whitespace-nowrap text-[8px] font-extrabold text-[#52675C] sm:text-[10px]">{d.label}</span>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-4 text-[10px] font-bold text-[#52675C]">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{backgroundColor:primaryColor}}/>{primaryLabel}</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{backgroundColor:secondaryColor}}/>{secondaryLabel}</span>
      </div>
    </div>
  );
}

export function ExpiredSubscriptionsChart({
  data,
  expiredLabel = 'Expired',
  renewedLabel = 'Renewed',
}: {
  data: SeriesPoint[];
  expiredLabel?: string;
  renewedLabel?: string;
}) {
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.value, d.secondaryValue || 0]));
  const expiredTotal = data.reduce((sum, d) => sum + d.value, 0);
  const renewedTotal = data.reduce((sum, d) => sum + (d.secondaryValue || 0), 0);
  const expiredColor = '#E5485D';
  const renewedColor = '#16A36A';
  return (
    <div className="w-full space-y-3" dir="ltr">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-rose-100 bg-white p-2.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-rose-500"><span className="h-2 w-2 rounded-full bg-rose-500"/>{expiredLabel}</div>
          <div className="mt-1 text-lg font-black text-rose-700 tabular-nums">{expiredTotal.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-white p-2.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600"><span className="h-2 w-2 rounded-full bg-emerald-500"/>{renewedLabel}</div>
          <div className="mt-1 text-lg font-black text-emerald-700 tabular-nums">{renewedTotal.toLocaleString()}</div>
        </div>
      </div>
      <div className="relative flex h-56 items-end gap-1 rounded-2xl border border-[#E7EFEB] bg-gradient-to-b from-[#F7FAF9] to-white px-1.5 pt-6 pb-2 sm:gap-2 sm:px-2">
        <div className="pointer-events-none absolute inset-x-2 top-6 bottom-8 flex flex-col justify-between">
          {[100,75,50,25,0].map(t=><div key={t} className="border-t border-dashed border-[#DFE9E4]"/>)}
        </div>
        {data.map((d) => {
          const a=(d.value/maxVal)*100;
          const b=((d.secondaryValue||0)/maxVal)*100;
          return (
            <div key={d.label} className="relative z-[1] flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              <div className="mb-1 flex h-4 w-full items-center justify-center gap-0.5 whitespace-nowrap">
                <span className="text-[8px] font-black tabular-nums sm:text-[9px]" style={{color:expiredColor}}>{d.value}</span>
                <span className="text-[8px] text-slate-400">·</span>
                <span className="text-[8px] font-black tabular-nums sm:text-[9px]" style={{color:renewedColor}}>{d.secondaryValue||0}</span>
              </div>
              <div className="flex h-[78%] w-full items-end justify-center gap-0.5 sm:gap-1">
                <div className="w-full max-w-[22px] rounded-t-md transition-all duration-300" style={{height:`${Math.max(d.value>0?3:0,a)}%`,background:`linear-gradient(180deg,${expiredColor}B8,${expiredColor})`,boxShadow:`0 3px 8px ${expiredColor}20`}} title={`${expiredLabel}: ${d.value}`}/>
                <div className="w-full max-w-[22px] rounded-t-md transition-all duration-300" style={{height:`${Math.max((d.secondaryValue||0)>0?3:0,b)}%`,background:`linear-gradient(180deg,${renewedColor}B8,${renewedColor})`,boxShadow:`0 3px 8px ${renewedColor}20`}} title={`${renewedLabel}: ${d.secondaryValue||0}`}/>
              </div>
              <span className="mt-2 whitespace-nowrap text-[8px] font-extrabold text-[#52675C] sm:text-[10px]">{d.label}</span>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-4 text-[10px] font-bold text-[#52675C]">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-500"/>{expiredLabel}</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500"/>{renewedLabel}</span>
      </div>
    </div>
  );
}

export function HorizontalDistributionList({ items }: { items: SegmentItem[] }) {
  const total = Math.max(1, items.reduce((acc, item) => acc + item.value, 0));

  return (
    <div className="space-y-3">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#EAF1EF]">
        {items.map((item) =>
          item.value > 0 ? (
            <div
              key={item.label}
              style={{
                width: `${(item.value / total) * 100}%`,
                backgroundColor: item.color,
              }}
              title={`${item.label}: ${item.value}`}
            />
          ) : null
        )}
      </div>
      <div className="space-y-2">
        {items.map((item) => {
          const pct = Math.round((item.value / total) * 100);
          return (
            <div key={item.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-bold text-[#000000]">
                <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color }} />
                <span>{item.label}</span>
              </div>
              <div className="flex items-center gap-2 tabular-nums">
                <span className="font-black text-[#000000]">{item.value}</span>
                <span className="font-bold text-[#053332]">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


export function MonthlyRevenueChart({
  data,
  valueFormatter = (v) => String(v),
}: ChartProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const palette = ['#10B981','#06B6D4','#6366F1','#8B5CF6','#D946EF','#F43F5E','#F97316','#EAB308','#14B8A6','#0EA5E9','#4F46E5','#22C55E'];
  return (
    <div className="w-full" dir="ltr">
      <div className="relative flex h-56 items-end gap-1 sm:gap-2 rounded-2xl border border-[#E7EFEB] bg-gradient-to-b from-[#F7FAF9] to-white px-2 pt-6 pb-2">
        <div className="pointer-events-none absolute inset-x-2 top-6 bottom-9 flex flex-col justify-between">
          {[100,75,50,25,0].map(t=><div key={t} className="border-t border-dashed border-[#E1EAE5]"/>)}
        </div>
        {data.map((d, idx) => {
          const heightPct = Math.max(3, (d.value / maxVal) * 100);
          const isActive = hovered === idx;
          const barColor = palette[idx % palette.length];
          return (
            <div key={d.label} className="relative z-[1] flex h-full min-w-0 flex-1 flex-col items-center justify-end"
              onMouseEnter={() => setHovered(idx)} onMouseLeave={() => setHovered(null)}>
              <div className="absolute -top-1 z-10 rounded-md bg-white/95 px-1 py-0.5 text-[8px] font-black text-[#263B31] shadow-sm tabular-nums sm:text-[9px]">{d.value >= 1000000 ? `${(d.value/1000000).toFixed(1)}M` : d.value >= 1000 ? `${Math.round(d.value/1000)}k` : d.value}</div>
              <div className="flex h-full w-full items-end justify-center">
                <div className="w-full max-w-[28px] rounded-t-lg transition-all duration-300"
                  style={{height:`${heightPct}%`,background:isActive?barColor:`linear-gradient(180deg,${barColor}CC,${barColor})`,opacity:isActive?1:.82,boxShadow:isActive?`0 5px 14px ${barColor}40`:'none'}}/>
              </div>
              <span className="mt-2 text-[9px] sm:text-[10px] font-extrabold text-[#4F6358] whitespace-nowrap">{d.label}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#F4F8F6] px-3 py-2 text-xs">
        <span className="font-bold text-[#5A6E62]">Monthly revenue · total</span>
        <span className="font-black text-[#12352B] tabular-nums">{valueFormatter(data.reduce((sum, d) => sum + d.value, 0))}</span>
      </div>
    </div>
  );
}

export function DonutDistributionChart({ items }: { items: SegmentItem[] }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  let cursor = 0;
  const slices = items.filter((item) => item.value > 0).map((item) => {
    const start = cursor;
    cursor += total > 0 ? (item.value / total) * 100 : 0;
    return `${item.color} ${start}% ${cursor}%`;
  });
  return (
    <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-[minmax(150px,1fr)_minmax(0,1.2fr)]">
      <div className="relative mx-auto h-40 w-40">
        <div className="h-full w-full rounded-full" style={{ background: total > 0 ? `conic-gradient(${slices.join(', ')})` : '#E7EEE9' }} />
        <div className="absolute inset-[22%] flex flex-col items-center justify-center rounded-full bg-white shadow-inner">
          <span className="text-2xl font-black text-[#12352B]">{total}</span>
          <span className="text-[10px] font-bold text-[#64776D]">Agencies</span>
        </div>
      </div>
      <div className="space-y-2.5">
        {items.map((item) => {
          const percent = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <div key={item.label} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="truncate font-bold text-[#34483F]">{item.label}</span>
              </div>
              <div className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
                <span className="font-black text-[#18382B]">{item.value}</span>
                <span className="text-[10px] font-bold text-[#728279]">{percent}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
