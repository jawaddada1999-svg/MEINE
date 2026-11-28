import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Layers,
  Plus,
  Sparkles,
  TrendingUp,
  Wallet,
  AlertCircle,
} from 'lucide-react';
import { useIbonda } from '../../store/IbondaStore';
import { formatCurrency, formatNumber, getLocalized } from '../../utils/formatters';
import {
  GroupedComparisonChart,
  DonutDistributionChart,
  MonthlyRevenueChart,
  SimpleBarChart,
} from '../ui/SvgCharts';
import { REFERENCE_TODAY } from '../../data/seedData';
import { PageHeader } from '../ui/PageHeader';
import { StatCard, StatTone } from '../ui/StatCard';

interface OverviewViewProps {
  onQuickAddAgency: () => void;
  onQuickAddPlan: () => void;
  onQuickSendNotification: () => void;
  onQuickViewDuePayments: () => void;
}

export function OverviewView({
  onQuickAddAgency,
  onQuickAddPlan,
  onQuickSendNotification,
  onQuickViewDuePayments,
}: OverviewViewProps) {
  const { agencies, subscriptions, payments, activities, settings, lang, t, setActiveNav, setSelectedAgencyId } =
    useIbonda();

  const stats = useMemo(() => {
    const totalAgencies = agencies.length;
    const activeAgencies = agencies.filter((a) => a.status === 'active').length;
    const trialAgencies = agencies.filter((a) => a.status === 'free_trial').length;
    const expiredAgencies = agencies.filter((a) => a.status === 'expired').length;
    const trialRejectedAgencies = agencies.filter((a) => a.status === 'trial_rejected').length;
    const pendingPaymentAgencies = agencies.filter((a) => a.status === 'pending_payment').length;

    const currentMonthPrefix = REFERENCE_TODAY.slice(0, 7);
    const paidPayments = payments.filter((p) => p.status === 'paid');
    const totalRevenue = paidPayments.reduce((sum, p) => sum + p.amount, 0);
    const monthlyRevenue = paidPayments
      .filter((p) => (p.paymentDate || p.createdAt).startsWith(currentMonthPrefix))
      .reduce((sum, p) => sum + p.amount, 0);
    const activeRate = totalAgencies > 0 ? Math.round((activeAgencies / totalAgencies) * 100) : 0;

    return {
      totalAgencies,
      activeAgencies,
      trialAgencies,
      expiredAgencies,
      trialRejectedAgencies,
      pendingPaymentAgencies,
      totalRevenue,
      monthlyRevenue,
      activeRate,
    };
  }, [agencies, payments]);

  const [periodMonths, setPeriodMonths] = useState(12);
  const year = Number(REFERENCE_TODAY.slice(0, 4));
  const currentMonth = Number(REFERENCE_TODAY.slice(5, 7));
  const monthNames = useMemo(() => {
    const locale = lang === 'ar' ? 'ar-MA' : lang === 'fr' ? 'fr-FR' : 'en-US';
    return Array.from({ length: 12 }, (_, index) =>
      new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(year, index, 1))
    );
  }, [lang, year]);
  const months = useMemo(() => Array.from({ length: 12 }, (_, index) =>
    `${year}-${String(index + 1).padStart(2, '0')}`
  ), [year]);
  const visibleMonths = useMemo(() => periodMonths === 12 ? months : months.slice(0, currentMonth).slice(-periodMonths), [months, periodMonths, currentMonth]);

  const agencyGrowthData = useMemo(
    () =>
      visibleMonths.map((ym) => ({
        label: monthNames[Number(ym.slice(5, 7)) - 1],
        value: agencies.filter((a) => a.createdAt.slice(0, 7) <= ym).length,
      })),
    [agencies, visibleMonths, monthNames]
  );

  const monthlyRevenueData = useMemo(
    () =>
      visibleMonths.map((ym) => ({
        label: monthNames[Number(ym.slice(5, 7)) - 1],
        value: payments
          .filter((p) => p.status === 'paid' && (p.paymentDate || p.createdAt).slice(0, 7) === ym)
          .reduce((sum, p) => sum + p.amount, 0),
      })),
    [payments, visibleMonths, monthNames]
  );

  const trialsVsPaidData = useMemo(
    () =>
      visibleMonths.map((ym) => {
        const inMonth = subscriptions.filter((s) => s.createdAt.slice(0, 7) <= ym);
        return {
          label: monthNames[Number(ym.slice(5, 7)) - 1],
          value: inMonth.filter((s) => s.isTrial || s.status === 'free_trial').length,
          secondaryValue: inMonth.filter((s) => !s.isTrial && s.status === 'active').length,
        };
      }),
    [subscriptions, visibleMonths, monthNames]
  );

  const statusDistribution = useMemo(
    () => [
      {
        label: t.agencyStatus.active,
        value: agencies.filter((a) => a.status === 'active').length,
        color: '#16966A',
      },
      {
        label: t.agencyStatus.free_trial,
        value: agencies.filter((a) => a.status === 'free_trial').length,
        color: '#12352B',
      },
      {
        label: t.agencyStatus.pending_payment,
        value: agencies.filter((a) => a.status === 'pending_payment').length,
        color: '#EA580C',
      },
      {
        label: t.agencyStatus.expired,
        value: agencies.filter((a) => a.status === 'expired').length,
        color: '#B91C1C',
      },
      {
        label: t.agencyStatus.suspended,
        value: agencies.filter((a) => a.status === 'suspended').length,
        color: '#4B5563',
      },
      {
        label: t.agencyStatus.cancelled,
        value: agencies.filter((a) => a.status === 'cancelled').length,
        color: '#991B1B',
      },
      {
        label: t.agencyStatus.trial_rejected,
        value: agencies.filter((a) => a.status === 'trial_rejected').length,
        color: '#0284C7',
      },
    ],
    [agencies, t]
  );

  const statCards: {
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: StatTone;
    helper?: string;
  }[] = [
    {
      label: t.overview.totalAgencies,
      value: formatNumber(stats.totalAgencies, lang),
      icon: Building2,
      tone: 'navy',
    },
    {
      label: t.overview.activeAgencies,
      value: formatNumber(stats.activeAgencies, lang),
      icon: CheckCircle2,
      tone: 'success',
      helper: `${stats.activeRate}%`,
    },
    {
      label: t.overview.trialAgencies,
      value: formatNumber(stats.trialAgencies, lang),
      icon: Sparkles,
      tone: 'orange',
    },
    {
      label: t.overview.expiredAgencies,
      value: formatNumber(stats.expiredAgencies, lang),
      icon: AlertCircle,
      tone: 'danger',
    },
    {
      label: t.agencyStatus.trial_rejected,
      value: formatNumber(stats.trialRejectedAgencies, lang),
      icon: AlertCircle,
      tone: 'warning',
    },
    {
      label: t.overview.pendingPaymentAgencies,
      value: formatNumber(stats.pendingPaymentAgencies, lang),
      icon: Clock,
      tone: 'warning',
    },
    {
      label: t.overview.totalRevenue,
      value: formatCurrency(stats.totalRevenue, settings.currency, lang),
      icon: Wallet,
      tone: 'success',
    },
    {
      label: t.overview.monthlyRevenue,
      value: formatCurrency(stats.monthlyRevenue, settings.currency, lang),
      icon: TrendingUp,
      tone: 'success',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.overview.title}
        subtitle={t.overview.subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={onQuickAddAgency}
              className="ibonda-btn-primary shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.overview.addAgency}
            </button>
            <button
              type="button"
              onClick={onQuickAddPlan}
              className="ibonda-btn-secondary shrink-0"
            >
              <Layers className="h-3.5 w-3.5 text-[#12352B]" />
              {t.overview.addPlan}
            </button>
            <button
              type="button"
              onClick={onQuickSendNotification}
              className="ibonda-btn-secondary shrink-0"
            >
              <Bell className="h-3.5 w-3.5 text-[#EA580C]" />
              {t.overview.sendNotification}
            </button>
            <button
              type="button"
              onClick={onQuickViewDuePayments}
              className="ibonda-btn-secondary shrink-0"
            >
              <CreditCard className="h-3.5 w-3.5 text-[#12352B]" />
              {t.overview.viewDuePayments}
            </button>
          </>
        }
      />

      {/* 8 Full-Color Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <StatCard
            key={card.label}
            label={card.label}
            value={card.value}
            icon={card.icon}
            tone={card.tone}
            helper={card.helper}
          />
        ))}
      </div>

      {/* Period filter */}
      <div className="overview-period-filter flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE7E1] bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#12352B]">
          <Clock className="h-4 w-4 text-[#16966A]" />
          <span>{lang === 'ar' ? 'الفترة الزمنية' : lang === 'fr' ? 'Période' : 'Time period'}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[1, 3, 6, 12].map((n) => (
            <button key={n} type="button" onClick={() => setPeriodMonths(n)} aria-pressed={periodMonths === n}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all ${periodMonths === n ? 'bg-[#12352B] text-white shadow' : 'bg-[#F1F5F2] text-[#496057] hover:bg-[#E3EBE6]'}`}>{n} {lang === 'ar' ? 'شهر' : lang === 'fr' ? 'mois' : n === 1 ? 'month' : 'months'}</button>
          ))}
        </div>
      </div>


      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="dashboard-panel">
          <div className="dashboard-panel-heading flex items-center justify-between">
            <h2 className="text-sm font-black text-[#1F2937]">{t.overview.chartAgencyGrowth}</h2>
            <span className="h-2.5 w-2.5 rounded-full bg-[#16966A]" aria-hidden="true" />
          </div>
          <div className="dashboard-panel-body">
            <SimpleBarChart data={agencyGrowthData} primaryColor="#16966A" />
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="dashboard-panel-heading flex items-center justify-between">
            <h2 className="text-sm font-black text-[#1F2937]">{t.overview.chartMonthlyRevenue}</h2>
            <span className="h-2.5 w-2.5 rounded-full bg-[#12352B]" aria-hidden="true" />
          </div>
          <div className="dashboard-panel-body">
            <SmoothAreaChart
              data={monthlyRevenueData}
              valueFormatter={(v) => formatCurrency(v, settings.currency, lang)}
              primaryColor="#16966A"
            />
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="dashboard-panel-heading flex items-center justify-between">
            <h2 className="text-sm font-black text-[#1F2937]">{t.overview.chartStatusDist}</h2>
            <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" aria-hidden="true" />
          </div>
          <div className="dashboard-panel-body">
            <DonutDistributionChart items={statusDistribution} />
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="dashboard-panel-heading flex items-center justify-between">
            <h2 className="text-sm font-black text-[#1F2937]">{t.overview.chartTrialsVsPaid}</h2>
            <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" aria-hidden="true" />
          </div>
          <div className="dashboard-panel-body">
            <GroupedComparisonChart
              data={trialsVsPaidData}
              primaryColor="#EA580C"
              secondaryColor="#16966A"
              primaryLabel={t.overview.trialsLabel}
              secondaryLabel={t.overview.paidLabel}
            />
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="ibonda-table-wrap">
        <div className="ibonda-card-header flex items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#12352B] text-[#FDBA74]">
              <Activity className="h-3.5 w-3.5" />
            </span>
            <h2 className="text-sm font-black text-[#1F2937]">{t.overview.recentActivities}</h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveNav('agencies')}
            className="ibonda-btn-secondary py-1 px-2.5"
          >
            <span>{t.nav.agencies}</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#EA580C]" />
          </button>
        </div>

        <div className="divide-y divide-[#E3EAE5]">
          {activities.slice(0, 7).map((act) => {
            const agency = act.agencyId ? agencies.find((a) => a.id === act.agencyId) : null;
            return (
              <div
                key={act.id}
                className="ibonda-table-row flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B8C5C3] bg-[#EAF0EC] text-[#1F2937]">
                    <Building2 className="h-4 w-4 text-[#12352B]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1F2937] truncate">
                      {getLocalized(act.message, lang)}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] font-semibold text-[#1F2937]">
                      <span>{getLocalized(act.actor, lang)}</span>
                      {agency && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAgencyId(agency.id);
                              setActiveNav('agencies');
                            }}
                            className="font-extrabold text-[#EA580C] hover:text-[#1F2937] hover:underline"
                          >
                            {getLocalized(agency.name, lang)}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <span className="rounded-md border border-[#E3EAE5] bg-[#F5F7F5] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1F2937] tabular-nums shrink-0">
                  {act.timestamp}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
