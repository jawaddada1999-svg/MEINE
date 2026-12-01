import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock3, FlaskConical, MessageCircle, XCircle } from 'lucide-react';
import { useIbonda } from '../../store/IbondaStore';
import { PaymentMethod } from '../../types/ibonda';
import { diffDaysFromToday, formatCurrency, getLocalized } from '../../utils/formatters';
import { PageHeader } from '../ui/PageHeader';
import { StatCard } from '../ui/StatCard';
import { StatusLabel } from '../ui/StatusLabel';

export function TrialsView() {
  const { subscriptions, agencies, plans, settings, lang, t, convertTrialToPaid, updateAgencyStatus, setSelectedAgencyId, setActiveNav, notifyToast } = useIbonda();
  const [filter, setFilter] = useState<'all' | 'active' | 'grace' | 'ended'>('all');
  const labels = {
    ar: { subtitle: 'تتبع التجارب المجانية، فترة السماح، وقرار كل وكالة', all: 'الكل', active: 'داخل التجربة', grace: 'فترة السماح', ended: 'منتهية', agency: 'الوكالة', manager: 'المسؤول', start: 'بداية التجربة', end: 'نهاية التجربة', remaining: 'الوقت المتبقي', plan: 'الباقة', decision: 'القرار', convert: 'تحويل إلى اشتراك', reject: 'رفض التجربة', open: 'فتح الوكالة', days: 'يوم', hours: 'انتهت منذ', empty: 'لا توجد تجارب في هذا التصنيف', confirm: 'تم تحويل التجربة إلى فاتورة في انتظار الأداء', rejected: 'تم تسجيل رفض التجربة' },
    fr: { subtitle: 'Suivez les essais gratuits, le délai de grâce et la décision de chaque agence', all: 'Tout', active: 'Essai en cours', grace: 'Délai de grâce', ended: 'Terminé', agency: 'Agence', manager: 'Responsable', start: 'Début', end: 'Fin', remaining: 'Temps restant', plan: 'Offre', decision: 'Décision', convert: 'Convertir en abonnement', reject: 'Refuser l’essai', open: 'Ouvrir l’agence', days: 'j', hours: 'Terminé depuis', empty: 'Aucun essai dans cette catégorie', confirm: 'Essai converti en facture en attente', rejected: 'Essai refusé' },
    en: { subtitle: 'Track free trials, the grace period and each agency decision', all: 'All', active: 'In trial', grace: 'Grace period', ended: 'Ended', agency: 'Agency', manager: 'Manager', start: 'Trial start', end: 'Trial end', remaining: 'Time remaining', plan: 'Plan', decision: 'Decision', convert: 'Convert to subscription', reject: 'Reject trial', open: 'Open agency', days: 'days', hours: 'Ended', empty: 'No trials in this category', confirm: 'Trial converted to pending invoice', rejected: 'Trial marked as rejected' }
  }[lang];
  const trials = useMemo(() => subscriptions.filter(s => s.isTrial && !s.trialConverted).map(sub => {
    const agency = agencies.find(a => a.id === sub.agencyId);
    const days = diffDaysFromToday(sub.endDate);
    const state = days >= 0 ? 'active' : days >= -settings.trialGracePeriodDays ? 'grace' : 'ended';
    return { sub, agency, days, state, plan: plans.find(p => p.id === sub.planId) };
  }).filter(x => x.agency), [subscriptions, agencies, settings.trialGracePeriodDays, plans]);
  const counts = { all: trials.length, active: trials.filter(x => x.state === 'active').length, grace: trials.filter(x => x.state === 'grace').length, ended: trials.filter(x => x.state === 'ended').length };
  const visible = trials.filter(x => filter === 'all' || x.state === filter);
  const money = (amount: number) => formatCurrency(amount, settings.currency, lang);
  const dateText = (date: string) => date || '—';

  return <div className="space-y-5">
    <PageHeader title={lang === 'ar' ? 'إدارة التجارب المجانية' : lang === 'fr' ? 'Gestion des essais gratuits' : 'Trial Management'} subtitle={labels.subtitle} />
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <StatCard title={labels.all} value={counts.all} icon={FlaskConical} tone="default" />
      <StatCard title={labels.active} value={counts.active} icon={Clock3} tone="success" />
      <StatCard title={labels.grace} value={counts.grace} icon={Clock3} tone="warning" />
      <StatCard title={labels.ended} value={counts.ended} icon={XCircle} tone="danger" />
    </div>
    <div className="flex flex-wrap gap-2">
      {(['all','active','grace','ended'] as const).map(key => <button key={key} onClick={() => setFilter(key)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${filter === key ? 'border-[#12352B] bg-[#12352B] text-white' : 'border-[#D7E0DA] bg-white text-[#374151]'}`}>{labels[key]} <span className="ms-1 opacity-75">{counts[key]}</span></button>)}
    </div>
    <div className="space-y-3">
      {visible.length === 0 ? <div className="ibonda-card p-10 text-center text-sm font-semibold text-[#64748B]">{labels.empty}</div> : visible.map(({sub, agency, days, state, plan}) => {
        const name = getLocalized(agency!.name, lang);
        const manager = getLocalized(agency!.managerName, lang);
        const stateLabel = state === 'active' ? labels.active : state === 'grace' ? labels.grace : labels.ended;
        const tone = state === 'active' ? 'success' : state === 'grace' ? 'warning' : 'danger';
        return <article key={sub.id} className="ibonda-card space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-black text-[#1F2937]">{name}</h3>
              <p className="mt-1 text-xs text-[#64748B]">{labels.manager}: {manager} · {agency!.phone}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${state === 'active' ? 'bg-emerald-50 text-emerald-700' : state === 'grace' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>{stateLabel}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div><p className="text-[#64748B]">{labels.start}</p><p className="mt-1 font-bold text-[#1F2937]">{dateText(sub.startDate)}</p></div>
            <div><p className="text-[#64748B]">{labels.end}</p><p className="mt-1 font-bold text-[#1F2937]">{dateText(sub.endDate)}</p></div>
            <div><p className="text-[#64748B]">{labels.remaining}</p><p className="mt-1 font-bold text-[#1F2937]">{days >= 0 ? `${days} ${labels.days}` : `${Math.abs(days)} ${labels.hours}`}</p></div>
            <div><p className="text-[#64748B]">{labels.plan}</p><p className="mt-1 font-bold text-[#1F2937]">{plan ? getLocalized(plan.name, lang) : '—'} · {plan ? money(plan.price) : '—'}</p></div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
            <button onClick={() => { setSelectedAgencyId(agency!.id); setActiveNav('agencies'); }} className="ibonda-btn-secondary">{labels.open}</button>
            <button onClick={() => { convertTrialToPaid(sub.id, sub.planId, 'bank_transfer' as PaymentMethod, false); notifyToast('success', labels.confirm); }} className="ibonda-btn-primary"><CheckCircle2 className="h-4 w-4" />{labels.convert}</button>
            <button onClick={() => { if (window.confirm(lang === 'ar' ? 'واش متأكد بغيتي ترفض هاد التجربة؟' : lang === 'fr' ? 'Confirmer le refus de cet essai ?' : 'Reject this trial?')) { updateAgencyStatus(agency!.id, 'trial_rejected'); notifyToast('success', labels.rejected); } }} className="ibonda-btn-secondary text-rose-700"><XCircle className="h-4 w-4" />{labels.reject}</button>
          </div>
        </article>;
      })}
    </div>
    <p className="text-[11px] text-[#64748B]">{lang === 'ar' ? 'ملاحظة: هذه الواجهة تعتمد حالياً على بيانات المتصفح التجريبية. الإشعارات التلقائية وتطبيق إيقاف الولوج بعد فترة السماح سيتم ربطهما بالباكاند.' : lang === 'fr' ? 'Note : cette interface utilise actuellement les données de démonstration du navigateur. Les notifications automatiques et la suspension après le délai de grâce seront reliées au backend.' : 'Note: this screen currently uses browser demo data. Automatic reminders and access suspension after grace period will be connected to the backend.'}</p>
  </div>;
}
