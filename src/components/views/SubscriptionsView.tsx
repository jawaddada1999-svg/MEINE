import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  CalendarDays,
  CreditCard,
  AlertCircle,
  Edit3,
  History,
  PauseCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useIbonda } from '../../store/IbondaStore';
import { AgencyStatus, PaymentMethod, Subscription } from '../../types/ibonda';
import { diffDaysFromToday, formatCurrency, getLocalized } from '../../utils/formatters';
import { REFERENCE_TODAY } from '../../data/seedData';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { agencyStatusTone, paymentStatusTone, StatusLabel } from '../ui/StatusLabel';
import { PageHeader } from '../ui/PageHeader';
import { TablePagination } from '../ui/TablePagination';
import { StatCard, StatTone } from '../ui/StatCard';

type SubTab = 'all' | AgencyStatus;
const PAGE_SIZE = 8;

export function SubscriptionsView() {
  const {
    subscriptions,
    agencies,
    plans,
    settings,
    lang,
    t,
    setSelectedAgencyId,
    setActiveNav,
    updateAgencyStatus,
    createSubscription,
    changeSubscriptionPlan,
    extendSubscription,
    renewSubscription,
    convertTrialToPaid,
    suspendSubscription,
    cancelSubscription,
    activateSubscriptionAfterPayment,
    runExpiryCheck,
  } = useIbonda();

  const [tab, setTab] = useState<SubTab>('all');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [period, setPeriod] = useState<'this_month' | 'last_month' | 'this_week' | 'last_3_months' | 'all'>('this_month');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editTarget, setEditTarget] = useState<Subscription | null>(null);
  const [createForm, setCreateForm] = useState({
    agencyId: agencies[0]?.id || '',
    planId: plans[0]?.id || '',
    startDate: REFERENCE_TODAY,
    isTrial: true,
    status: 'free_trial' as AgencyStatus,
  });

  const [extendTarget, setExtendTarget] = useState<Subscription | null>(null);
  const [extraDays, setExtraDays] = useState(14);

  const [changePlanTarget, setChangePlanTarget] = useState<Subscription | null>(null);
  const [newPlanId, setNewPlanId] = useState(plans[0]?.id || '');

  const [convertTarget, setConvertTarget] = useState<Subscription | null>(null);
  const [convertPlanId, setConvertPlanId] = useState(plans[0]?.id || '');
  const [convertMethod, setConvertMethod] = useState<PaymentMethod>('bank_transfer');
  const [confirmNow, setConfirmNow] = useState(false);

  const [activateTarget, setActivateTarget] = useState<Subscription | null>(null);
  const [activateMethod, setActivateMethod] = useState<PaymentMethod>('bank_transfer');

  const [historyTarget, setHistoryTarget] = useState<Subscription | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'suspend' | 'cancel';
    sub: Subscription;
  } | null>(null);

  const tabItems: { key: SubTab; label: string; count: number }[] = useMemo(
    () => [
      { key: 'all', label: t.subscriptions.tabAll, count: subscriptions.length },
      {
        key: 'free_trial',
        label: t.subscriptions.tabTrial,
        count: subscriptions.filter((s) => s.status === 'free_trial').length,
      },
      {
        key: 'active',
        label: t.subscriptions.tabActive,
        count: subscriptions.filter((s) => s.status === 'active').length,
      },
      {
        key: 'pending_payment',
        label: t.subscriptions.tabPending,
        count: subscriptions.filter((s) => s.status === 'pending_payment').length,
      },
      {
        key: 'expired',
        label: t.subscriptions.tabExpired,
        count: subscriptions.filter((s) => s.status === 'expired').length,
      },
      {
        key: 'suspended',
        label: t.subscriptions.tabSuspended,
        count: subscriptions.filter((s) => s.status === 'suspended').length,
      },
      {
        key: 'cancelled',
        label: t.subscriptions.tabCancelled,
        count: subscriptions.filter((s) => s.status === 'cancelled').length,
      },
    ],
    [subscriptions, t]
  );

  const periodRange = useMemo(() => {
    const today = new Date(REFERENCE_TODAY + 'T12:00:00');
    const start = new Date(today); const end = new Date(today);
    if (period === 'this_month') start.setDate(1);
    if (period === 'last_month') { start.setDate(1); start.setMonth(start.getMonth() - 1); end.setDate(0); }
    if (period === 'this_week') { const day = (start.getDay() + 6) % 7; start.setDate(start.getDate() - day); }
    if (period === 'last_3_months') { start.setMonth(start.getMonth() - 3); start.setDate(start.getDate() + 1); }
    const fmt = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return period === 'all' ? null : { from: fmt(start), to: fmt(end) };
  }, [period]);
  const periodOptions = [
    { value: 'this_month', label: t.subscriptions.periodThisMonth },
    { value: 'last_month', label: t.subscriptions.periodLastMonth },
    { value: 'this_week', label: t.subscriptions.periodThisWeek },
    { value: 'last_3_months', label: t.subscriptions.periodLast3Months },
    { value: 'all', label: t.subscriptions.periodAllTime },
  ] as const;
  const filteredByPeriod = useMemo(() => subscriptions.filter((sub) => !periodRange || (sub.startDate >= periodRange.from && sub.startDate <= periodRange.to)), [subscriptions, periodRange]);
  const filtered = useMemo(() => filteredByPeriod.filter((sub) => tab === 'all' || sub.status === tab), [filteredByPeriod, tab]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const expiringTrials = useMemo(
    () =>
      subscriptions.filter(
        (s) =>
          s.status === 'free_trial' &&
          diffDaysFromToday(s.endDate) >= 0 &&
          diffDaysFromToday(s.endDate) <= settings.trialWarningDays
      ),
    [subscriptions, settings.trialWarningDays]
  );

  const inputClass = 'ibonda-input';

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.subscriptions.title}
        subtitle={t.subscriptions.subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={() => runExpiryCheck()}
              className="ibonda-btn-secondary"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#12352B]" />
              {t.subscriptions.runExpiryCheck}
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateForm({
                  agencyId: agencies[0]?.id || '',
                  planId: plans.find((p) => p.active)?.id || plans[0]?.id || '',
                  startDate: REFERENCE_TODAY,
                  isTrial: true,
                  status: 'free_trial',
                });
                setShowCreateModal(true);
              }}
              className="ibonda-btn-primary"
            >
              <Plus className="h-4 w-4" />
              {t.subscriptions.createSub}
            </button>
          </>
        }
      />

      {/* Expiring 7-Day Trial Alert */}
      {expiringTrials.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-gradient-to-r from-[#FEF2D6] to-[#FDE7B6] px-4 py-3 text-xs text-[#1F2937] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" />
            <span className="font-bold">
              {t.subscriptions.trialAlertExpiring}:{' '}
              {expiringTrials
                .map((s) => {
                  const ag = agencies.find((a) => a.id === s.agencyId);
                  const d = diffDaysFromToday(s.endDate);
                  return `${ag ? getLocalized(ag.name, lang) : ''} (${d} ${t.common.days})`;
                })
                .join(' · ')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setTab('free_trial');
              setPage(1);
            }}
            className="font-bold text-[#12352B] underline whitespace-nowrap self-start sm:self-auto"
          >
            {t.subscriptions.tabTrial}
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-[#DCE7E1] bg-white px-4 py-3 shadow-sm">
        <div className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[#12352B]"><Clock3 className="h-4 w-4 text-[#16966A]" /><span>{t.subscriptions.periodLabel}</span></div>
        <div className="flex flex-wrap gap-2">
          {periodOptions.map((option) => <button key={option.value} type="button" onClick={() => { setPeriod(option.value); setPage(1); }} aria-pressed={period === option.value} className={"rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all " + (period === option.value ? "bg-[#12352B] text-white shadow" : "bg-[#F1F5F2] text-[#496057] hover:bg-[#E3EBE6]")}>{option.label}</button>)}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {tabItems.slice(1).map((item, index) => {
          const styles: { tone: StatTone; icon: React.ComponentType<{ className?: string }> }[] = [
            { tone: 'orange', icon: CalendarDays }, { tone: 'success', icon: CheckCircle2 }, { tone: 'warning', icon: CreditCard },
            { tone: 'danger', icon: AlertCircle }, { tone: 'blue', icon: PauseCircle }, { tone: 'navy', icon: XCircle },
          ];
          const selected = tab === item.key; const style = styles[index];
          return <button key={item.key} type="button" onClick={() => { setTab(selected ? "all" : item.key); setPage(1); }} aria-pressed={selected} className={"min-w-0 rounded-2xl text-start transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16966A] focus-visible:ring-offset-2 " + (selected ? "ring-2 ring-[#16966A] ring-offset-2" : "hover:-translate-y-0.5")}>
            <StatCard label={item.label} value={filteredByPeriod.filter((sub) => sub.status === item.key).length} icon={style.icon} tone={style.tone} helper={selected ? t.common.filter : undefined} />
          </button>;
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-semibold text-[#66776D]">{tab === "all" ? t.subscriptions.tabAll : tabItems.find((item) => item.key === tab)?.label} · {filtered.length}</div>
        <div className="inline-flex rounded-xl border border-[#DCE7E1] bg-[#F1F5F2] p-1">
          <button type="button" onClick={() => setViewMode("table")} aria-pressed={viewMode === "table"} className={"rounded-lg px-4 py-2 text-xs font-extrabold transition " + (viewMode === "table" ? "bg-white text-[#12352B] shadow-sm" : "text-[#66776D] hover:text-[#12352B]")}>{t.subscriptions.viewTable}</button>
          <button type="button" onClick={() => setViewMode("kanban")} aria-pressed={viewMode === "kanban"} className={"rounded-lg px-4 py-2 text-xs font-extrabold transition " + (viewMode === "kanban" ? "bg-white text-[#12352B] shadow-sm" : "text-[#66776D] hover:text-[#12352B]")}>{t.subscriptions.viewKanban}</button>
        </div>
      </div>
      {viewMode === 'table' && (<>
      {/* Subscriptions Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-start text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-700">
                <th className="border-b border-r border-slate-200 px-4 py-4 text-start text-[11px] font-black tracking-wide">{t.subscriptions.colAgency}</th>
                <th className="border-b border-r border-slate-200 px-4 py-4 text-start text-[11px] font-black tracking-wide">{t.subscriptions.colPlan}</th>
                <th className="border-b border-r border-slate-200 px-4 py-4 text-start text-[11px] font-black tracking-wide">{t.subscriptions.colStart}</th>
                <th className="border-b border-r border-slate-200 px-4 py-4 text-start text-[11px] font-black tracking-wide">{t.subscriptions.colBillingDay}</th>
                
                <th className="border-b border-r border-slate-200 px-4 py-4 text-end text-[11px] font-black tracking-wide">{t.subscriptions.colPrice}</th>
                <th className="border-b border-r border-slate-200 px-4 py-4 text-start text-[11px] font-black tracking-wide">{t.subscriptions.colPaymentStatus}</th>
                <th className="border-b border-r border-slate-200 px-4 py-4 text-start text-[11px] font-black tracking-wide">{t.subscriptions.colSubStatus}</th>
                <th className="border-b border-slate-200 px-4 py-4 text-end text-[11px] font-black tracking-wide">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-[#374151]">
                    {t.common.noResults}
                  </td>
                </tr>
              ) : (
                paginated.map((sub) => {
                  const agency = agencies.find((a) => a.id === sub.agencyId);
                  const plan = plans.find((p) => p.id === sub.planId);
                  const st = agencyStatusTone(sub.status);
                  const pst = paymentStatusTone(sub.paymentStatus);

                  return (
                    <tr key={sub.id} className="bg-white transition-colors hover:bg-emerald-50/40">
                      <td className="border-b border-r border-slate-100 px-4 py-4">
                        <button
                          type="button"
                          onClick={() => {
                            if (agency) {
                              setSelectedAgencyId(agency.id);
                              setActiveNav('agencies');
                            }
                          }}
                          className="font-black text-[#1F2937] hover:text-[#EA580C] hover:underline text-start"
                        >
                          {agency ? getLocalized(agency.name, lang) : '—'}
                        </button>
                        {sub.isTrial && (
                          <p className="text-[11px] font-bold text-[#16966A]">{t.subscriptions.trialBadge}</p>
                        )}
                      </td>
                      <td className="border-b border-r border-slate-100 px-4 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md border border-[#E3EAE5] bg-[#F5F7F5] px-2.5 py-0.5 text-[11px] font-bold text-[#12352B]">
                          {plan ? getLocalized(plan.name, lang) : '—'}
                        </span>
                      </td>
                      <td className="border-b border-r border-slate-100 px-4 py-4 font-mono text-xs font-bold text-slate-700 tabular-nums whitespace-nowrap">
                        {sub.startDate}
                      </td>
                      <td className="border-b border-r border-slate-100 px-4 py-4 whitespace-nowrap"><span className="inline-flex items-center rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-sm font-black text-indigo-800">{lang === "ar" ? "يوم " + (Number(sub.startDate.slice(8,10)) || "—") + " من كل شهر" : lang === "fr" ? "Le " + (Number(sub.startDate.slice(8,10)) || "—") + " de chaque mois" : "Day " + (Number(sub.startDate.slice(8,10)) || "—") + " of each month"}</span></td>
                      <td className="border-b border-r border-slate-100 px-4 py-4 text-end font-extrabold text-slate-800 tabular-nums whitespace-nowrap">
                        {formatCurrency(sub.price, settings.currency, lang)}
                      </td>
                      <td className="border-b border-r border-slate-100 px-4 py-4">
                        <StatusLabel
                          tone={pst.tone}
                          icon={pst.icon}
                          label={t.paymentStatus[sub.paymentStatus]}
                        />
                      </td>
                      <td className="border-b border-r border-slate-100 px-4 py-4">
                        <StatusLabel
                          tone={st.tone}
                          icon={st.icon}
                          label={t.agencyStatus[sub.status]}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-end">
                        <button
                          type="button"
                          onClick={() => setEditTarget(sub)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#B9D8C8] bg-gradient-to-r from-[#EAF7EF] to-[#DDF1E6] px-3 py-2 text-[11px] font-extrabold text-[#14532D] shadow-sm transition hover:border-[#16966A] hover:from-[#DDF1E6] hover:to-[#CDEBDD]"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-[#EA580C]" />
                          {t.common.edit}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          currentPage={page}
          onPageChange={setPage}
        />
      </div>

      </>)}
      {viewMode === 'kanban' && (
        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[1260px] grid-cols-6 items-start gap-2.5">
            {tabItems.slice(1).map((item, index) => {
              const lane = [
                ['border-amber-200','bg-amber-50','bg-amber-500','bg-amber-100 text-amber-800'],
                ['border-emerald-200','bg-emerald-50','bg-emerald-500','bg-emerald-100 text-emerald-800'],
                ['border-sky-200','bg-sky-50','bg-sky-500','bg-sky-100 text-sky-800'],
                ['border-rose-200','bg-rose-50','bg-rose-500','bg-rose-100 text-rose-800'],
                ['border-violet-200','bg-violet-50','bg-violet-500','bg-violet-100 text-violet-800'],
                ['border-slate-300','bg-slate-100','bg-slate-500','bg-slate-200 text-slate-700'],
              ][index];
              const rows = filteredByPeriod.filter((sub) => sub.status === item.key);
              return <section key={item.key} className={"overflow-hidden rounded-xl border " + lane[0] + " bg-[#F8FAF9] shadow-sm"}>
                <header className={"border-b " + lane[0] + " " + lane[1] + " px-2.5 py-2.5"}>
                  <div className="flex items-center justify-between gap-1.5"><div className="flex min-w-0 items-center gap-1.5"><span className={"h-2 w-2 shrink-0 rounded-full " + lane[2]} /><h3 className="truncate text-[11px] font-black text-[#1F2937]">{item.label}</h3></div><span className={"rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums " + lane[3]}>{rows.length}</span></div>
                </header>
                <div className="max-h-[620px] min-h-[150px] space-y-2 overflow-y-auto p-2">
                  {rows.length === 0 ? <div className="rounded-lg border border-dashed border-slate-300 bg-white/70 px-2 py-6 text-center text-[10px] font-semibold text-slate-400">{t.subscriptions.boardEmpty}</div> : rows.map((sub) => {
                    const agency = agencies.find((a) => a.id === sub.agencyId); const plan = plans.find((p) => p.id === sub.planId); const paymentTone = paymentStatusTone(sub.paymentStatus);
                    return <article key={sub.id} className="rounded-lg border border-[#E3EAE5] border-s-4 border-s-[#16966A] bg-white p-2.5 shadow-sm transition hover:shadow-md">
                      <div className="flex items-start justify-between gap-1.5"><button type="button" onClick={() => { if (agency) { setSelectedAgencyId(agency.id); setActiveNav("agencies"); } }} className="min-w-0 text-start text-[11px] font-black leading-4 text-[#1F2937] hover:text-[#EA580C] hover:underline">{agency ? getLocalized(agency.name, lang) : "—"}</button>{sub.isTrial && <span className="shrink-0 rounded bg-amber-50 px-1 py-0.5 text-[8px] font-extrabold text-amber-800">{t.subscriptions.trialBadge}</span>}</div>
                      <div className="mt-1.5 flex items-center justify-between gap-1.5"><span className="truncate rounded bg-[#F1F5F2] px-1.5 py-1 text-[9px] font-bold text-[#496057]">{plan ? getLocalized(plan.name, lang) : "—"}</span><span className="shrink-0 text-[10px] font-black tabular-nums text-[#EA580C]">{formatCurrency(sub.price, settings.currency, lang)}</span></div>
                      <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-dashed border-slate-200 pt-1.5"><span className="text-[9px] font-semibold text-slate-400">{t.subscriptions.colStart}</span><span className="text-[9px] font-bold tabular-nums text-slate-700">{sub.startDate}</span></div>
                      <div className="mt-1 flex items-center justify-between gap-1.5"><span className="text-[9px] font-semibold text-slate-400">{t.subscriptions.colPaymentStatus}</span><StatusLabel tone={paymentTone.tone} icon={paymentTone.icon} label={t.paymentStatus[sub.paymentStatus]} /></div>
                      <div className="mt-2 flex items-center gap-1.5">
                        <button type="button" onClick={() => setEditTarget(sub)} className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-[#B9D8C8] bg-[#EAF7EF] px-2 py-1.5 text-[9px] font-extrabold text-[#14532D] shadow-sm hover:bg-[#DDF1E6]"><Edit3 className="h-3 w-3 text-[#168653]" />{t.common.edit}</button>
                        <select aria-label={t.subscriptions.colSubStatus} value={sub.status} onChange={(e) => updateAgencyStatus(sub.agencyId, e.target.value as AgencyStatus)} className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-1.5 py-1.5 text-[9px] font-bold text-slate-700 focus:border-[#16966A] focus:outline-none">
                          {tabItems.slice(1).map((status) => <option key={status.key} value={status.key}>{status.label}</option>)}
                        </select>
                      </div>
                    </article>;
                  })}
                </div>
              </section>;
            })}
          </div>
        </div>
      )}
      {/* Subscription-only edit panel */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={editTarget ? `${t.common.edit} — ${getLocalized(agencies.find((a) => a.id === editTarget.agencyId)?.name || '', lang)}` : t.common.edit}
        maxWidthClass="max-w-2xl"
        footer={
          <button type="button" onClick={() => setEditTarget(null)} className="ibonda-btn-secondary">
            {t.common.close}
          </button>
        }
      >
        {editTarget && (() => {
          const agency = agencies.find((a) => a.id === editTarget.agencyId);
          const plan = plans.find((p) => p.id === editTarget.planId);
          const statusTone = agencyStatusTone(editTarget.status);
          const openAction = (fn: () => void) => { setEditTarget(null); fn(); };
          const actionButton = (label: string, tone: 'green' | 'blue' | 'amber' | 'red', onClick: () => void) => {
            const tones = {
              green: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
              blue: 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100',
              amber: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
              red: 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100',
            };
            return <button type="button" onClick={onClick} className={`flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${tones[tone]}`}>{label}</button>;
          };
          return (
            <div className="space-y-4">
              <section className="rounded-2xl border border-[#D7E6DD] bg-gradient-to-br from-[#F1F8F4] via-white to-[#E7F3EC] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#648071]">{t.subscriptions.title}</p>
                    <h3 className="mt-1 text-lg font-black leading-tight text-[#163D2D]">{agency ? getLocalized(agency.name, lang) : '—'}</h3>
                    <p className="mt-1 text-xs font-semibold text-[#607568]">{plan ? getLocalized(plan.name, lang) : '—'}</p>
                  </div>
                  <span className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-black ${statusTone.tone}`}>{t.agencyStatus[editTarget.status]}</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl border border-white bg-white/90 p-2.5"><p className="text-[10px] font-bold text-slate-500">{t.subscriptions.colPrice}</p><p className="mt-1 text-sm font-black text-[#163D2D]">{formatCurrency(editTarget.price, settings.currency, lang)}</p></div>
                  <div className="rounded-xl border border-white bg-white/90 p-2.5"><p className="text-[10px] font-bold text-slate-500">{t.subscriptions.colStart}</p><p className="mt-1 text-xs font-black text-slate-800">{editTarget.startDate}</p></div>
                  <div className="rounded-xl border border-white bg-white/90 p-2.5"><p className="text-[10px] font-bold text-slate-500">{t.subscriptions.colEnd}</p><p className="mt-1 text-xs font-black text-slate-800">{editTarget.endDate}</p></div>
                  <div className="rounded-xl border border-white bg-white/90 p-2.5"><p className="text-[10px] font-bold text-slate-500">{t.subscriptions.colPaymentStatus}</p><p className="mt-1 text-xs font-black text-slate-800">{t.paymentStatus[editTarget.paymentStatus]}</p></div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="mb-3 flex items-center gap-2"><span className="h-5 w-1 rounded-full bg-[#168653]" /><h4 className="text-sm font-black text-slate-900">{t.subscriptions.title}</h4></div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {editTarget.status === 'free_trial' && <>
                    {actionButton(t.subscriptions.convertTrialModalTitle, 'green', () => openAction(() => { setConvertPlanId(editTarget.planId); setConvertTarget(editTarget); }))}
                    {actionButton(t.subscriptions.extendAction, 'blue', () => openAction(() => { setExtraDays(14); setExtendTarget(editTarget); }))}
                    {actionButton(t.subscriptions.changePlanAction, 'amber', () => openAction(() => { setNewPlanId(editTarget.planId); setChangePlanTarget(editTarget); }))}
                  </>}
                  {editTarget.status === 'pending_payment' && <>
                    {actionButton(t.subscriptions.activateAfterPayment, 'green', () => openAction(() => { setActivateTarget(editTarget); }))}
                    {actionButton(t.subscriptions.changePlanAction, 'blue', () => openAction(() => { setNewPlanId(editTarget.planId); setChangePlanTarget(editTarget); }))}
                    {actionButton(t.subscriptions.extendAction, 'amber', () => openAction(() => { setExtraDays(14); setExtendTarget(editTarget); }))}
                  </>}
                  {editTarget.status === 'active' && <>
                    {actionButton(t.subscriptions.changePlanAction, 'blue', () => openAction(() => { setNewPlanId(editTarget.planId); setChangePlanTarget(editTarget); }))}
                    {actionButton(t.subscriptions.extendAction, 'green', () => openAction(() => { setExtraDays(30); setExtendTarget(editTarget); }))}
                    {actionButton(t.subscriptions.suspendAction, 'amber', () => openAction(() => setConfirmAction({ type: 'suspend', sub: editTarget })))}
                    {actionButton(t.subscriptions.cancelAction, 'red', () => openAction(() => setConfirmAction({ type: 'cancel', sub: editTarget })))}
                  </>}
                  {editTarget.status === 'expired' && <>
                    {actionButton(t.subscriptions.extendAction, 'green', () => openAction(() => { setExtraDays(30); setExtendTarget(editTarget); }))}
                    {actionButton(t.subscriptions.changePlanAction, 'blue', () => openAction(() => { setNewPlanId(editTarget.planId); setChangePlanTarget(editTarget); }))}
                    {actionButton(t.subscriptions.renewAction, 'amber', () => openAction(() => renewSubscription(editTarget.id)))}
                  </>}
                  {editTarget.status === 'suspended' && actionButton(t.subscriptions.activateAfterPayment, 'green', () => openAction(() => updateAgencyStatus(editTarget.agencyId, 'active')))}
                  {editTarget.status === 'cancelled' && actionButton(t.subscriptions.activateAfterPayment, 'green', () => openAction(() => updateAgencyStatus(editTarget.agencyId, 'active')))}
                  {actionButton(t.subscriptions.historyTitle, 'blue', () => openAction(() => setHistoryTarget(editTarget)))}
                </div>
              </section>
              <p className="rounded-xl border border-sky-100 bg-sky-50 px-3 py-2.5 text-[11px] font-semibold leading-5 text-sky-900">{t.subscriptions.convertTrialRuleNote}</p>
            </div>
          );
        })()}
      </Modal>

      {/* Create Subscription Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title={t.subscriptions.createSub}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="ibonda-btn-secondary"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                createSubscription(createForm);
                setShowCreateModal(false);
              }}
              className="ibonda-btn-primary"
            >
              {t.common.create}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.subscriptions.colAgency}</label>
            <select
              value={createForm.agencyId}
              onChange={(e) => setCreateForm({ ...createForm, agencyId: e.target.value })}
              className={inputClass}
            >
              {agencies.map((a) => (
                <option key={a.id} value={a.id}>
                  {getLocalized(a.name, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.subscriptions.colPlan}</label>
            <select
              value={createForm.planId}
              onChange={(e) => setCreateForm({ ...createForm, planId: e.target.value })}
              className={inputClass}
            >
              {plans
                .filter((p) => p.active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {getLocalized(p.name, lang)} — {formatCurrency(p.price, settings.currency, lang)}
                  </option>
                ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.subscriptions.colStart}</label>
              <input
                type="date"
                value={createForm.startDate}
                onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.subscriptions.colSubStatus}</label>
              <select
                value={createForm.isTrial ? 'free_trial' : createForm.status}
                onChange={(e) => {
                  const val = e.target.value as AgencyStatus;
                  setCreateForm({
                    ...createForm,
                    isTrial: val === 'free_trial',
                    status: val,
                  });
                }}
                className={inputClass}
              >
                <option value="free_trial">{t.agencyStatus.free_trial} ({settings.trialDurationDays} {t.common.days})</option>
                <option value="pending_payment">{t.agencyStatus.pending_payment}</option>
                <option value="active">{t.agencyStatus.active}</option>
              </select>
            </div>
          </div>
        </div>
      </Modal>

      {/* Extend Modal */}
      <Modal
        open={Boolean(extendTarget)}
        onClose={() => setExtendTarget(null)}
        title={t.subscriptions.extendAction}
        maxWidthClass="max-w-sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setExtendTarget(null)}
              className="ibonda-btn-secondary"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                if (extendTarget) extendSubscription(extendTarget.id, extraDays);
                setExtendTarget(null);
              }}
              className="ibonda-btn-primary"
            >
              {t.common.confirm}
            </button>
          </>
        }
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.subscriptions.extendDaysLabel}</label>
          <input
            type="number"
            min={1}
            max={365}
            value={extraDays}
            onChange={(e) => setExtraDays(Math.max(1, Number(e.target.value) || 1))}
            className={`${inputClass} font-mono`}
          />
        </div>
      </Modal>

      {/* Change Plan Modal */}
      <Modal
        open={Boolean(changePlanTarget)}
        onClose={() => setChangePlanTarget(null)}
        title={t.subscriptions.changePlanAction}
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setChangePlanTarget(null)}
              className="ibonda-btn-secondary"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                if (changePlanTarget) changeSubscriptionPlan(changePlanTarget.id, newPlanId);
                setChangePlanTarget(null);
              }}
              className="ibonda-btn-primary"
            >
              {t.common.confirm}
            </button>
          </>
        }
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.agencies.selectPlan}</label>
          <select
            value={newPlanId}
            onChange={(e) => setNewPlanId(e.target.value)}
            className={inputClass}
          >
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {getLocalized(p.name, lang)} — {formatCurrency(p.price, settings.currency, lang)}
              </option>
            ))}
          </select>
        </div>
      </Modal>

      {/* Convert Trial Modal */}
      <Modal
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        title={t.subscriptions.convertTrialModalTitle}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConvertTarget(null)}
              className="ibonda-btn-secondary"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                if (convertTarget) {
                  convertTrialToPaid(convertTarget.id, convertPlanId, convertMethod, confirmNow);
                }
                setConvertTarget(null);
              }}
              className="ibonda-btn-primary"
            >
              {t.common.confirm}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-[#E3EAE5] bg-[#F5F7F5] px-3.5 py-2.5 text-xs font-semibold text-[#12352B]">
            {t.subscriptions.convertTrialRuleNote}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.agencies.selectPlan}</label>
            <select
              value={convertPlanId}
              onChange={(e) => setConvertPlanId(e.target.value)}
              className={inputClass}
            >
              {plans
                .filter((p) => p.active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {getLocalized(p.name, lang)} — {formatCurrency(p.price, settings.currency, lang)}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.payments.method}</label>
            <select
              value={convertMethod}
              onChange={(e) => setConvertMethod(e.target.value as PaymentMethod)}
              className={inputClass}
            >
              <option value="bank_transfer">{t.paymentMethod.bank_transfer}</option>
              <option value="card">{t.paymentMethod.card}</option>
              <option value="cash">{t.paymentMethod.cash}</option>
              <option value="check">{t.paymentMethod.check}</option>
            </select>
          </div>
          <div className="space-y-2 rounded-lg border border-[#E3EAE5] p-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#1F2937] cursor-pointer">
              <input
                type="radio"
                checked={!confirmNow}
                onChange={() => setConfirmNow(false)}
                className="accent-[#EA580C]"
              />
              <span>{t.subscriptions.createPendingPayment}</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#1F2937] cursor-pointer">
              <input
                type="radio"
                checked={confirmNow}
                onChange={() => setConfirmNow(true)}
                className="accent-[#EA580C]"
              />
              <span>{t.subscriptions.confirmPaymentNow}</span>
            </label>
          </div>
        </div>
      </Modal>

      {/* Activate After Payment Confirmation Modal */}
      <Modal
        open={Boolean(activateTarget)}
        onClose={() => setActivateTarget(null)}
        title={t.subscriptions.activateAfterPayment}
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setActivateTarget(null)}
              className="ibonda-btn-secondary"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                if (activateTarget) activateSubscriptionAfterPayment(activateTarget.id, activateMethod);
                setActivateTarget(null);
              }}
              className="ibonda-btn-primary"
            >
              {t.payments.confirmPaymentAction}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs font-medium text-[#374151]">{t.payments.confirmPaymentMsg}</p>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.payments.method}</label>
            <select
              value={activateMethod}
              onChange={(e) => setActivateMethod(e.target.value as PaymentMethod)}
              className={inputClass}
            >
              <option value="bank_transfer">{t.paymentMethod.bank_transfer}</option>
              <option value="card">{t.paymentMethod.card}</option>
              <option value="cash">{t.paymentMethod.cash}</option>
              <option value="check">{t.paymentMethod.check}</option>
            </select>
          </div>
        </div>
      </Modal>

      {/* Past History Modal */}
      <Modal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={t.subscriptions.historyTitle}
        maxWidthClass="max-w-lg"
        footer={
          <button
            type="button"
            onClick={() => setHistoryTarget(null)}
            className="ibonda-btn-primary"
          >
            {t.common.close}
          </button>
        }
      >
        {historyTarget && (
          <div className="space-y-3">
            {historyTarget.history.length === 0 ? (
              <p className="text-xs text-[#374151]">{t.common.noResults}</p>
            ) : (
              historyTarget.history.map((entry) => (
                <div key={entry.id} className="rounded-lg border border-[#E3EAE5] bg-[#F5F7F5] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1F2937]">{getLocalized(entry.planName, lang)}</span>
                    <span className="font-mono text-[11px] font-semibold text-[#374151]">
                      {entry.startDate} → {entry.endDate}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-[#1F2937]">{getLocalized(entry.note, lang)}</p>
                  <p className="mt-1 font-black text-[#EA580C] tabular-nums">
                    {formatCurrency(entry.price, settings.currency, lang)}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (!confirmAction) return;
          if (confirmAction.type === 'suspend') suspendSubscription(confirmAction.sub.id);
          else cancelSubscription(confirmAction.sub.id);
        }}
        title={
          confirmAction?.type === 'suspend'
            ? t.subscriptions.suspendAction
            : t.subscriptions.cancelAction
        }
        message={
          confirmAction?.type === 'suspend'
            ? t.subscriptions.confirmSuspendMsg
            : t.subscriptions.confirmCancelMsg
        }
      />
    </div>
  );
}
