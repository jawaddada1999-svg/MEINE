import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Info,
  Plus,
  Printer,
  RotateCcw,
  Search,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useIbonda } from '../../store/IbondaStore';
import { Payment, PaymentMethod, PaymentStatus } from '../../types/ibonda';
import {
  addDaysToIso,
  diffDaysFromToday,
  formatCurrency,
  formatNumber,
  getLocalized,
} from '../../utils/formatters';
import { REFERENCE_TODAY } from '../../data/seedData';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ContactActionMenu } from '../ui/ContactActionMenu';
import { PageHeader } from '../ui/PageHeader';
import { StatCard } from '../ui/StatCard';
import { TablePagination } from '../ui/TablePagination';

interface PaymentsViewProps {
  initialStatusFilter?: PaymentStatus | 'all';
  onConsumeInitialFilter?: () => void;
}

const PAGE_SIZE = 6;
const BRAND_LOGO_SRC = '/assets/aistudio/IMG_8325_5ae20b19.jpeg';

function statusSelectTone(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'border-[#15803D] bg-[#BBF7D0] text-[#1F2937]';
    case 'pending':
      return 'border-[#B45309] bg-[#FDE68A] text-[#1F2937]';
    case 'overdue':
      return 'border-[#B91C1C] bg-[#FECACA] text-[#1F2937]';
    case 'refunded':
      return 'border-[#64748B] bg-[#E2E8F0] text-[#1F2937]';
  }
}

export function PaymentsView({ initialStatusFilter, onConsumeInitialFilter }: PaymentsViewProps) {
  const {
    payments,
    agencies,
    subscriptions,
    plans,
    settings,
    lang,
    t,
    recordPayment,
    confirmPayment,
    markPaymentOverdue,
    refundPayment,
    updatePaymentStatus,
    updatePayment,
  } = useIbonda();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter || 'all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('all');
  const [editPayment, setEditPayment] = useState<Payment | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<Payment>>({});
  const [page, setPage] = useState(1);

  const [showRecordModal, setShowRecordModal] = useState(false);
  const [invoicePayment, setInvoicePayment] = useState<Payment | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'confirm' | 'refund';
    payment: Payment;
  } | null>(null);

  const [form, setForm] = useState({
    agencyId: agencies[0]?.id || '',
    subscriptionId: subscriptions[0]?.id || '',
    amount: 490,
    method: 'bank_transfer' as PaymentMethod,
    transactionRef: '',
    paymentDate: '',
    dueDate: addDaysToIso(REFERENCE_TODAY, 7),
    notes: '',
  });

  React.useEffect(() => {
    if (initialStatusFilter && initialStatusFilter !== 'all') {
      setStatusFilter(initialStatusFilter);
      setPage(1);
      onConsumeInitialFilter?.();
    }
  }, [initialStatusFilter, onConsumeInitialFilter]);

  const stats = useMemo(() => {
    const monthPrefix = REFERENCE_TODAY.slice(0, 7);
    const paid = payments.filter((p) => p.status === 'paid');
    const totalRevenue = paid.reduce((s, p) => s + p.amount, 0);
    const monthRevenue = paid
      .filter((p) => (p.paymentDate || p.createdAt).startsWith(monthPrefix))
      .reduce((s, p) => s + p.amount, 0);
    const dueAmount = payments
      .filter((p) => p.status === 'pending')
      .reduce((s, p) => s + p.amount, 0);
    const overdueAmount = payments
      .filter((p) => p.status === 'overdue')
      .reduce((s, p) => s + p.amount, 0);
    return {
      totalRevenue,
      monthRevenue,
      dueAmount,
      overdueAmount,
      completedCount: paid.length,
    };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const ag = agencies.find((a) => a.id === p.agencyId);
      const matchesQ =
        !q ||
        p.transactionRef.toLowerCase().includes(q) ||
        (ag ? getLocalized(ag.name, lang) : '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchesMethod = methodFilter === 'all' || p.method === methodFilter;
      const matchesCategory = categoryFilter === 'all' || (p.category || 'monthly_maintenance') === categoryFilter;
      const payDate = p.paymentDate || p.dueDate || p.createdAt;
      const now = new Date(REFERENCE_TODAY + 'T12:00:00');
      const weekStart = new Date(now); weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 7);
      const lastWeekStart = new Date(weekStart); lastWeekStart.setDate(lastWeekStart.getDate() - 7);
      const lastWeekEnd = new Date(weekStart);
      const thisMonth = REFERENCE_TODAY.slice(0,7);
      const lastMonthDate = new Date(now.getFullYear(), now.getMonth()-1, 1);
      const lastMonth = lastMonthDate.toISOString().slice(0,7);
      const matchesDate = dateRange === 'all' || (dateRange === 'today' && payDate === REFERENCE_TODAY) ||
        (dateRange === 'thisWeek' && new Date(payDate + 'T12:00:00') >= weekStart && new Date(payDate + 'T12:00:00') < weekEnd) ||
        (dateRange === 'lastWeek' && new Date(payDate + 'T12:00:00') >= lastWeekStart && new Date(payDate + 'T12:00:00') < lastWeekEnd) ||
        (dateRange === 'thisMonth' && payDate.startsWith(thisMonth)) || (dateRange === 'lastMonth' && payDate.startsWith(lastMonth));
      return matchesQ && matchesStatus && matchesMethod && matchesCategory && matchesDate;
    });
  }, [payments, agencies, lang, search, statusFilter, methodFilter, categoryFilter, dateRange]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const openRecordModal = () => {
    const firstAgency = agencies[0];
    const sub = subscriptions.find((s) => s.agencyId === firstAgency?.id);
    const plan = plans.find((p) => p.id === (sub?.planId || firstAgency?.currentPlanId));
    setForm({
      agencyId: firstAgency?.id || '',
      subscriptionId: sub?.id || '',
      amount: plan?.price || 490,
      method: 'bank_transfer',
      transactionRef: `IBN-${new Date().getFullYear()}-${String(payments.length + 1104)}`,
      paymentDate: REFERENCE_TODAY,
      dueDate: addDaysToIso(REFERENCE_TODAY, 7),
      notes: '',
    });
    setShowRecordModal(true);
  };

  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.agencyId || !form.transactionRef.trim() || form.amount <= 0) return;
    recordPayment(form);
    setShowRecordModal(false);
  };

  const renderTimingBadge = (pay: Payment) => {
    if (pay.status === 'refunded') {
      return <span className="text-[11px] font-bold text-[#1F2937]">—</span>;
    }

    if (pay.status === 'paid') {
      const paidDate = pay.paymentDate || REFERENCE_TODAY;
      const diff = diffDaysFromToday(pay.dueDate, paidDate);
      if (diff < 0) {
        const lateDays = Math.abs(diff);
        return (
          <span className="inline-flex items-center gap-1 rounded-md border border-[#B45309] bg-[#FDE68A] px-2 py-0.5 text-[11px] font-bold text-[#1F2937] tabular-nums whitespace-nowrap">
            {formatNumber(lateDays, lang)} {t.payments.paidLateDays}
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#15803D] bg-[#BBF7D0] px-2 py-0.5 text-[11px] font-bold text-[#1F2937] whitespace-nowrap">
          {t.payments.paidOnTime}
        </span>
      );
    }

    const delta = diffDaysFromToday(pay.dueDate, REFERENCE_TODAY);
    if (delta < 0) {
      const overdueDays = Math.abs(delta);
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#B91C1C] bg-[#FECACA] px-2 py-0.5 text-[11px] font-bold text-[#1F2937] tabular-nums whitespace-nowrap">
          {formatNumber(overdueDays, lang)} {t.payments.daysOverdue}
        </span>
      );
    }
    if (delta === 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#B45309] bg-[#FDE68A] px-2 py-0.5 text-[11px] font-bold text-[#1F2937] whitespace-nowrap">
          {t.payments.dueToday}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#12352B] bg-[#D1E7DF] px-2 py-0.5 text-[11px] font-bold text-[#1F2937] tabular-nums whitespace-nowrap">
        {formatNumber(delta, lang)} {t.payments.daysRemaining}
      </span>
    );
  };

  const invoiceAgency = invoicePayment
    ? agencies.find((a) => a.id === invoicePayment.agencyId)
    : null;
  const invoicePlan = invoicePayment
    ? plans.find((p) => p.id === invoicePayment.planId)
    : null;

  const inputClass = 'ibonda-input';

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.payments.title}
        subtitle={t.payments.subtitle}
        actions={
          <button
            type="button"
            onClick={openRecordModal}
            className="ibonda-btn-primary"
          >
            <Plus className="h-4 w-4" />
            {t.payments.recordPayment}
          </button>
        }
      />

      {/* Revenue categories and payment status summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: lang === 'ar' ? 'إجمالي مداخيل التركيب' : lang === 'fr' ? 'Revenu total d’installation' : 'Total Setup Income', value: payments.filter(p => p.status === 'paid' && (p.category === 'setup')).reduce((sum,p)=>sum+p.amount,0), icon: Wallet, tone: 'success' as const },
          { label: lang === 'ar' ? 'إجمالي مداخيل الصيانة' : lang === 'fr' ? 'Revenu maintenance mensuelle' : 'Monthly Maintenance Revenue', value: payments.filter(p => p.status === 'paid' && (p.category === 'monthly_maintenance' || !p.category)).reduce((sum,p)=>sum+p.amount,0), icon: TrendingUp, tone: 'success' as const },
          { label: lang === 'ar' ? 'إجمالي مداخيل التجربة' : lang === 'fr' ? 'Revenu essais' : 'Trial Income', value: payments.filter(p => p.status === 'paid' && p.category === 'trial').reduce((sum,p)=>sum+p.amount,0), icon: CreditCard, tone: 'orange' as const },
          { label: t.payments.overduePayments, value: stats.overdueAmount, icon: AlertTriangle, tone: 'danger' as const },
          { label: t.payments.completedCount, value: stats.completedCount, icon: CheckCircle2, tone: 'success' as const },
        ].map((card,idx) => <StatCard key={idx} label={card.label} value={idx < 3 ? formatCurrency(card.value,settings.currency,lang) : idx===4 ? formatNumber(card.value,lang) : formatCurrency(card.value,settings.currency,lang)} icon={card.icon} tone={card.tone} />)}
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E3EAE5] bg-[#F5F7F5] px-4 py-3 text-xs font-bold text-[#1F2937]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#12352B]" />
        <span>{t.payments.paymentRuleNotice}</span>
      </div>

      {/* Filters */}
      <div className="ibonda-filter-bar">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-[#12352B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={`${t.common.search}...`}
            className="ibonda-input ps-9 pe-3 bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="ibonda-select bg-white"
        >
          <option value="all">{t.payments.colStatus}: {t.common.all}</option>
          {(['paid', 'pending', 'overdue', 'refunded'] as PaymentStatus[]).map((st) => (
            <option key={st} value={st}>
              {t.paymentStatus[st]}
            </option>
          ))}
        </select>
        <select value={dateRange} onChange={(e)=>{setDateRange(e.target.value);setPage(1);}} className="ibonda-select bg-white">
          <option value="all">{lang==='ar'?'الفترة: الكل':lang==='fr'?'Période : tout':'Date range: All'}</option>
          <option value="today">{lang==='ar'?'اليوم':lang==='fr'?'Aujourd’hui':'Today'}</option>
          <option value="thisWeek">{lang==='ar'?'هاد الأسبوع':lang==='fr'?'Cette semaine':'This week'}</option>
          <option value="lastWeek">{lang==='ar'?'الأسبوع الماضي':lang==='fr'?'Semaine dernière':'Last week'}</option>
          <option value="thisMonth">{lang==='ar'?'هاد الشهر':lang==='fr'?'Ce mois':'This month'}</option>
          <option value="lastMonth">{lang==='ar'?'الشهر الماضي':lang==='fr'?'Mois dernier':'Last month'}</option>
        </select>
        <select value={categoryFilter} onChange={(e)=>{setCategoryFilter(e.target.value);setPage(1);}} className="ibonda-select bg-white">
          <option value="all">{lang==='ar'?'نوع الأداء: الكل':lang==='fr'?'Type : tout':'Payment type: All'}</option>
          <option value="setup">{lang==='ar'?'رسوم التركيب':lang==='fr'?'Frais d’installation':'Setup fee'}</option>
          <option value="monthly_maintenance">{lang==='ar'?'الصيانة الشهرية':lang==='fr'?'Maintenance mensuelle':'Monthly maintenance'}</option>
          <option value="trial">{lang==='ar'?'التجربة':lang==='fr'?'Essai':'Trial'}</option>
        </select>
        <select
          value={methodFilter}
          onChange={(e) => {
            setMethodFilter(e.target.value);
            setPage(1);
          }}
          className="ibonda-select bg-white"
        >
          <option value="all">{t.payments.colMethod}: {t.common.all}</option>
          {(['bank_transfer', 'card', 'cash', 'check'] as PaymentMethod[]).map((m) => (
            <option key={m} value={m}>
              {t.paymentMethod[m]}
            </option>
          ))}
        </select>
      </div>

      {/* Payments Table */}
      <div className="ibonda-table-wrap">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start text-xs">
            <thead>
              <tr className="ibonda-table-head">
                <th className="px-3.5 py-3 text-start font-semibold whitespace-nowrap">{t.payments.colRef}</th>
                <th className="px-3.5 py-3 text-start font-semibold whitespace-nowrap">{t.payments.colAgency}</th>
                <th className="px-3.5 py-3 text-start font-semibold whitespace-nowrap">{t.payments.colPlan}</th>
                <th className="px-3.5 py-3 text-end font-semibold whitespace-nowrap">{t.payments.colAmount}</th>
                <th className="px-3.5 py-3 text-start font-semibold whitespace-nowrap">{t.payments.colPaymentDate}</th>
                <th className="px-3.5 py-3 text-start font-semibold whitespace-nowrap">{t.payments.colDueDate}</th>
                <th className="px-3.5 py-3 text-start font-semibold whitespace-nowrap">{lang==='ar'?'يوم الأداء الشهري':lang==='fr'?'Jour de paiement mensuel':'Monthly payment day'}</th>
                <th className="px-3.5 py-3 text-start font-semibold whitespace-nowrap">{t.payments.colMethod}</th>
                <th className="px-3.5 py-3 text-start font-semibold whitespace-nowrap">{t.payments.colStatus}</th>
                <th className="px-3.5 py-3 text-start font-semibold whitespace-nowrap">{t.payments.colContact}</th>
                <th className="px-3.5 py-3 text-end font-semibold whitespace-nowrap">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE5]">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-12 text-center text-[#374151]">
                    {t.common.noResults}
                  </td>
                </tr>
              ) : (
                paginated.map((pay) => {
                  const ag = agencies.find((a) => a.id === pay.agencyId);
                  const pl = plans.find((p) => p.id === pay.planId);
                  return (
                    <tr key={pay.id} className="ibonda-table-row">
                      <td className="px-3.5 py-3.5 font-mono font-bold text-[#1F2937] whitespace-nowrap">
                        {pay.transactionRef}
                      </td>
                      <td className="px-3.5 py-3.5 font-bold text-[#1F2937] whitespace-nowrap">
                        {ag ? getLocalized(ag.name, lang) : '—'}
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md border border-[#E3EAE5] bg-[#F5F7F5] px-2 py-0.5 text-[11px] font-bold text-[#12352B]">
                          {pl ? getLocalized(pl.name, lang) : '—'}
                        </span>
                      </td>
                      <td className="px-3.5 py-3.5 text-end font-extrabold text-[#1F2937] tabular-nums whitespace-nowrap">
                        {formatCurrency(pay.amount, settings.currency, lang)}
                      </td>
                      <td className="px-3.5 py-3.5 font-mono text-[11px] font-semibold text-[#1F2937] tabular-nums whitespace-nowrap">
                        {pay.paymentDate || (
                          <span className="font-sans font-medium text-[#6B7280]">{t.payments.notPaidYet}</span>
                        )}
                      </td>
                      <td className="px-3.5 py-3.5 font-mono text-[11px] font-semibold text-[#1F2937] tabular-nums whitespace-nowrap">
                        {pay.dueDate}
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">{pay.monthlyPaymentDay ? (lang==='ar' ? `يوم ${pay.monthlyPaymentDay}` : lang==='fr' ? `Le ${pay.monthlyPaymentDay}` : `Day ${pay.monthlyPaymentDay}`) : (pay.dueDate ? new Date(pay.dueDate+'T12:00:00').getDate() : '—')}</td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-md border border-[#C2410C] bg-[#FED7AA] px-2 py-0.5 text-[11px] font-bold text-[#1F2937]">
                          {t.paymentMethod[pay.method]}
                        </span>
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        <select
                          value={pay.status}
                          onChange={(e) => updatePaymentStatus(pay.id, e.target.value as PaymentStatus)}
                          aria-label={t.payments.colStatus}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-bold outline-none transition-colors cursor-pointer ${statusSelectTone(
                            pay.status
                          )}`}
                        >
                          {(['paid', 'pending', 'overdue', 'refunded'] as PaymentStatus[]).map((st) => (
                            <option key={st} value={st} className="bg-white text-[#1F2937]">
                              {t.paymentStatus[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3.5 py-3.5 whitespace-nowrap">
                        <ContactActionMenu
                          phone={ag?.phone || ''}
                          secondaryPhone={ag?.managerPhone}
                          contactName={ag ? getLocalized(ag.managerName, lang) : ''}
                          compact
                        />
                      </td>
                      <td className="px-3.5 py-3.5">
                        <div className="flex items-center justify-end">
                          <button type="button" onClick={() => { setEditPayment(pay); setEditDraft({...pay}); }} className="inline-flex items-center gap-1 rounded-md border border-[#E3EAE5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F2937] hover:bg-[#FFEDD5]">
                            {lang==='ar'?'تعديل':lang==='fr'?'Modifier':'Edit'}
                          </button>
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

      {/* Record Payment Modal */}
      <Modal
        open={showRecordModal}
        onClose={() => setShowRecordModal(false)}
        title={t.payments.recordPayment}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleRecordSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.payments.selectAgency}</label>
            <select
              value={form.agencyId}
              onChange={(e) => {
                const agId = e.target.value;
                const sub = subscriptions.find((s) => s.agencyId === agId);
                const plan = plans.find((p) => p.id === sub?.planId);
                setForm({
                  ...form,
                  agencyId: agId,
                  subscriptionId: sub?.id || '',
                  amount: plan?.price || form.amount,
                });
              }}
              className={inputClass}
            >
              {agencies.map((a) => (
                <option key={a.id} value={a.id}>
                  {getLocalized(a.name, lang)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.payments.transactionRef}</label>
              <input
                type="text"
                required
                value={form.transactionRef}
                onChange={(e) => setForm({ ...form, transactionRef: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.payments.colAmount}</label>
              <input
                type="number"
                min={1}
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) || 0 })}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.payments.method}</label>
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}
                className={inputClass}
              >
                <option value="bank_transfer">{t.paymentMethod.bank_transfer}</option>
                <option value="card">{t.paymentMethod.card}</option>
                <option value="cash">{t.paymentMethod.cash}</option>
                <option value="check">{t.paymentMethod.check}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.payments.paymentDate}</label>
              <input
                type="date"
                value={form.paymentDate}
                onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.payments.dueDate}</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.common.notes}</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E3EAE5] pt-4">
            <button
              type="button"
              onClick={() => setShowRecordModal(false)}
              className="ibonda-btn-secondary"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="ibonda-btn-primary"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editPayment)} onClose={()=>setEditPayment(null)} title={lang==='ar'?'تعديل تفاصيل الأداء والفاتورة':lang==='fr'?'Modifier paiement et facture':'Edit payment & invoice'} maxWidthClass="max-w-xl">
        {editPayment && <form onSubmit={(e)=>{e.preventDefault();updatePayment(editPayment.id,editDraft);setEditPayment(null);}} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block text-xs font-semibold">{t.payments.transactionRef}</label><input className={inputClass} value={editDraft.transactionRef||''} onChange={e=>setEditDraft({...editDraft,transactionRef:e.target.value})} /></div>
            <div><label className="mb-1 block text-xs font-semibold">{t.payments.colAmount}</label><input type="number" min="0" className={inputClass} value={editDraft.amount||0} onChange={e=>setEditDraft({...editDraft,amount:Number(e.target.value)})}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block text-xs font-semibold">{lang==='ar'?'نوع الأداء':lang==='fr'?'Type de paiement':'Payment category'}</label><select className={inputClass} value={editDraft.category||'monthly_maintenance'} onChange={e=>setEditDraft({...editDraft,category:e.target.value as Payment['category']})}><option value="setup">{lang==='ar'?'رسوم التركيب':lang==='fr'?'Installation':'Setup'}</option><option value="monthly_maintenance">{lang==='ar'?'الصيانة الشهرية':lang==='fr'?'Maintenance':'Monthly maintenance'}</option><option value="trial">{lang==='ar'?'التجربة':lang==='fr'?'Essai':'Trial'}</option></select></div>
            <div><label className="mb-1 block text-xs font-semibold">{lang==='ar'?'يوم الأداء الشهري':lang==='fr'?'Jour mensuel':'Monthly payment day'}</label><input type="number" min="1" max="31" className={inputClass} value={editDraft.monthlyPaymentDay||''} onChange={e=>setEditDraft({...editDraft,monthlyPaymentDay:Number(e.target.value)})}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block text-xs font-semibold">{t.payments.paymentDate}</label><input type="date" className={inputClass} value={editDraft.paymentDate||''} onChange={e=>setEditDraft({...editDraft,paymentDate:e.target.value})}/></div>
            <div><label className="mb-1 block text-xs font-semibold">{t.payments.dueDate}</label><input type="date" className={inputClass} value={editDraft.dueDate||''} onChange={e=>setEditDraft({...editDraft,dueDate:e.target.value})}/></div>
          </div>
          <div><label className="mb-1 block text-xs font-semibold">{t.payments.method}</label><select className={inputClass} value={editDraft.method||'bank_transfer'} onChange={e=>setEditDraft({...editDraft,method:e.target.value as PaymentMethod})}>{(['bank_transfer','card','cash','check'] as PaymentMethod[]).map(m=><option key={m} value={m}>{t.paymentMethod[m]}</option>)}</select></div>
          <div><label className="mb-1 block text-xs font-semibold">{t.payments.colStatus}</label><select className={inputClass} value={editDraft.status||'pending'} onChange={e=>setEditDraft({...editDraft,status:e.target.value as PaymentStatus})}>{(['paid','pending','overdue','refunded'] as PaymentStatus[]).map(s=><option key={s} value={s}>{t.paymentStatus[s]}</option>)}</select></div>
          <div><label className="mb-1 block text-xs font-semibold">{t.common.notes}</label><textarea rows={2} className={inputClass} value={typeof editDraft.notes==='string'?editDraft.notes:getLocalized(editDraft.notes,lang)} onChange={e=>setEditDraft({...editDraft,notes:e.target.value})}/></div>
          <div className="flex justify-end gap-2 border-t pt-3"><button type="button" className="ibonda-btn-secondary" onClick={()=>setEditPayment(null)}>{t.common.cancel}</button><button type="submit" className="ibonda-btn-primary">{t.common.save}</button></div>
        </form>}
      </Modal>

      {/* Printable Invoice Modal */}
      <Modal
        open={Boolean(invoicePayment)}
        onClose={() => setInvoicePayment(null)}
        title={t.payments.invoiceTitle}
        maxWidthClass="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setInvoicePayment(null)}
              className="ibonda-btn-secondary no-print"
            >
              {t.common.close}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="ibonda-btn-primary no-print"
            >
              <Printer className="h-3.5 w-3.5" />
              {t.common.printPdf}
            </button>
          </>
        }
      >
        {invoicePayment && (
          <div className="print-only-container space-y-5 text-xs">
            <div className="flex items-start justify-between border-b border-[#E3EAE5] pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={BRAND_LOGO_SRC}
                  alt={t.common.appTitle}
                  className="h-11 w-11 rounded-xl border border-[#E3EAE5] object-cover"
                />
                <div>
                  <h2 className="text-lg font-extrabold text-[#1F2937]">
                    {getLocalized(settings.platformName, lang) || t.common.appTitle}
                  </h2>
                  <p className="text-[#374151]">{settings.officialEmail}</p>
                  <p className="text-[#374151] font-mono" dir="ltr">{settings.officialPhone}</p>
                </div>
              </div>
              <div className="text-end">
                <p className="text-[#374151]">{t.payments.invoiceNumber}</p>
                <p className="font-mono text-sm font-black text-[#EA580C]">{invoicePayment.transactionRef}</p>
                <p className="mt-1 font-mono text-[#1F2937]">{invoicePayment.paymentDate || invoicePayment.dueDate}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[#374151]">{t.payments.billedTo}</p>
                <p className="mt-1 font-bold text-[#1F2937]">{invoiceAgency ? getLocalized(invoiceAgency.name, lang) : '—'}</p>
                <p className="text-[#374151]">{invoiceAgency ? getLocalized(invoiceAgency.city, lang) : ''}</p>
                <p className="text-[#374151] font-mono">{invoiceAgency?.email}</p>
              </div>
              <div className="text-end">
                <p className="text-[#374151]">{t.payments.colStatus}</p>
                <p className="mt-1 font-bold text-[#1F2937]">{t.paymentStatus[invoicePayment.status]}</p>
                <p className="text-[#12352B] font-semibold">{t.paymentMethod[invoicePayment.method]}</p>
              </div>
            </div>

            <div className="rounded-lg border border-[#E3EAE5] overflow-hidden">
              <table className="w-full text-start">
                <thead className="bg-[#12352B] text-white">
                  <tr>
                    <th className="px-4 py-2.5 text-start font-semibold">{t.payments.colPlan}</th>
                    <th className="px-4 py-2.5 text-end font-semibold">{t.payments.colAmount}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="px-4 py-3 font-semibold text-[#1F2937]">
                      {invoicePlan ? getLocalized(invoicePlan.name, lang) : t.nav.subscriptions}
                    </td>
                    <td className="px-4 py-3 text-end font-extrabold text-[#1F2937] tabular-nums">
                      {formatCurrency(invoicePayment.amount, settings.currency, lang)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {invoicePayment.notes && (
              <p className="text-[#374151]">
                <span className="font-semibold text-[#1F2937]">{t.common.notes}: </span>
                {getLocalized(invoicePayment.notes, lang)}
              </p>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (!confirmAction) return;
          if (confirmAction.type === 'confirm') confirmPayment(confirmAction.payment.id);
          else refundPayment(confirmAction.payment.id);
        }}
        title={
          confirmAction?.type === 'confirm'
            ? t.payments.confirmPaymentTitle
            : t.payments.confirmRefundTitle
        }
        message={
          confirmAction?.type === 'confirm'
            ? t.payments.confirmPaymentMsg
            : t.payments.confirmRefundMsg
        }
        variant={confirmAction?.type === 'confirm' ? 'primary' : 'danger'}
      />
    </div>
  );
}
