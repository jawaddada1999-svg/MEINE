import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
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
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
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

  const filtered = useMemo(() => subscriptions.filter((s) => (tab === 'all' || s.status === tab) && (!dateFrom || s.startDate >= dateFrom) && (!dateTo || s.startDate <= dateTo)), [subscriptions, tab, dateFrom, dateTo]);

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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {tabItems.slice(1).map((item, i) => {const colors=['border-amber-200 bg-amber-50 text-amber-900','border-emerald-200 bg-emerald-50 text-emerald-900','border-sky-200 bg-sky-50 text-sky-900','border-slate-200 bg-slate-50 text-slate-800','border-violet-200 bg-violet-50 text-violet-900','border-rose-200 bg-rose-50 text-rose-900'];return <button key={item.key} onClick={()=>{setTab(item.key);setPage(1);}} className={'group rounded-2xl border p-4 text-start shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md '+colors[i]}><div className="flex items-center justify-between gap-2"><div className="text-xs font-extrabold tracking-wide">{item.label}</div><span className="rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-bold">عرض</span></div><div className="mt-2 text-3xl font-black tabular-nums">{item.count}</div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/70"><div className="h-full w-2/3 rounded-full bg-current opacity-35" /></div></button>;})}
      </div>
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end sm:justify-between">
        <div className="grid grid-cols-2 gap-3 sm:max-w-md">
          <div><label className="mb-1.5 block text-xs font-extrabold text-slate-700">من تاريخ</label><input type="date" value={dateFrom} onChange={e=>{setDateFrom(e.target.value);setPage(1);}} className={inputClass}/></div>
          <div><label className="mb-1.5 block text-xs font-extrabold text-slate-700">إلى تاريخ</label><input type="date" value={dateTo} onChange={e=>{setDateTo(e.target.value);setPage(1);}} className={inputClass}/></div>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1"><button type="button" onClick={()=>setViewMode('table')} className={'rounded-lg px-4 py-2 text-xs font-extrabold transition '+(viewMode==='table'?'bg-white text-emerald-900 shadow-sm':'text-slate-500 hover:text-slate-800')}>جدول</button><button type="button" onClick={()=>setViewMode('kanban')} className={'rounded-lg px-4 py-2 text-xs font-extrabold transition '+(viewMode==='kanban'?'bg-white text-emerald-900 shadow-sm':'text-slate-500 hover:text-slate-800')}>Kanban</button></div>
      </div>
      {/* Segmented Category Tabs */}
      <div className="ibonda-tabs-bar">
        {tabItems.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#12352B] text-white shadow-xs'
                  : 'text-[#1F2937] hover:bg-white/80 hover:text-[#EA580C]'
              }`}
            >
              {item.label} <span className="tabular-nums opacity-85">({item.count})</span>
            </button>
          );
        })}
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
                <th className="border-b border-r border-slate-200 px-4 py-4 text-start text-[11px] font-black tracking-wide">يوم الأداء الشهري</th>
                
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
                      <td className="border-b border-r border-slate-100 px-4 py-4 whitespace-nowrap"><span className="inline-flex items-center rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-sm font-black text-indigo-800">يوم {Number(sub.startDate.slice(8,10)) || '—'} من كل شهر</span></td>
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
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {sub.status === 'free_trial' && (
                            <button
                              type="button"
                              onClick={() => {
                                setConvertTarget(sub);
                                setConvertPlanId(sub.planId);
                                setConfirmNow(false);
                              }}
                              className="rounded-md bg-[#EA580C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#C2410C] whitespace-nowrap"
                            >
                              {t.subscriptions.convertTrialAction}
                            </button>
                          )}
                          {sub.status === 'pending_payment' && (
                            <button
                              type="button"
                              onClick={() => setActivateTarget(sub)}
                              className="inline-flex items-center gap-1 rounded-md bg-[#12352B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#1B4335] whitespace-nowrap"
                            >
                              <CheckCircle2 className="h-3 w-3 text-[#FB923C]" />
                              {t.subscriptions.activateAfterPayment}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setExtendTarget(sub);
                              setExtraDays(14);
                            }}
                            className="rounded-md border border-[#E3EAE5] bg-white p-1.5 text-[#1F2937] hover:bg-[#EAF0EC]"
                            title={t.subscriptions.extendAction}
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => renewSubscription(sub.id)}
                            className="rounded-md border border-[#E3EAE5] bg-white p-1.5 text-[#1F2937] hover:bg-[#EAF0EC]"
                            title={t.subscriptions.renewAction}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setChangePlanTarget(sub);
                              setNewPlanId(sub.planId);
                            }}
                            className="rounded-md border border-[#E3EAE5] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1F2937] hover:bg-[#EAF0EC] whitespace-nowrap"
                          >
                            {t.subscriptions.changePlanAction}
                          </button>
                          <button
                            type="button"
                            onClick={() => setHistoryTarget(sub)}
                            className="rounded-md border border-[#E3EAE5] bg-white p-1.5 text-[#1F2937] hover:bg-[#EAF0EC]"
                            title={t.subscriptions.historyAction}
                          >
                            <History className="h-3.5 w-3.5" />
                          </button>
                          {sub.status !== 'suspended' && sub.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'suspend', sub })}
                              className="rounded-md border border-amber-300 bg-[#FEF2D6] p-1.5 text-[#92400E] hover:bg-amber-200"
                              title={t.subscriptions.suspendAction}
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {sub.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'cancel', sub })}
                              className="rounded-md border border-red-300 bg-[#FDE4E4] p-1.5 text-[#991B1B] hover:bg-red-200"
                              title={t.subscriptions.cancelAction}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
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
      {viewMode === 'kanban' && <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">{tabItems.slice(1).map(item=>{const rows=filtered.filter(sub=>sub.status===item.key);return <section key={item.key} className="rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-3.5 shadow-sm"><header className="mb-3 flex items-center justify-between border-b border-slate-200 pb-3"><h3 className="text-sm font-black">{item.label}</h3><span className="rounded-full bg-white px-2 py-1 text-xs font-black">{rows.length}</span></header><div className="space-y-2">{rows.map(sub=>{const ag=agencies.find(a=>a.id===sub.agencyId);const plan=plans.find(p=>p.id===sub.planId);return <article key={sub.id} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><div className="font-extrabold">{ag?getLocalized(ag.name,lang):'—'}</div><div className="mt-1 flex justify-between gap-2"><span className="text-xs font-semibold">{plan?getLocalized(plan.name,lang):'—'}</span><span className="text-sm font-black text-orange-600">{formatCurrency(sub.price,settings.currency,lang)}</span></div><div className="mt-2 text-xs font-bold">{sub.startDate} · يوم الأداء: {Number(sub.startDate.slice(8,10))||'—'} من كل شهر</div></article>})}</div></section>})}</div>}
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
