import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock3, FlaskConical, XCircle, Save, CalendarClock, Search, AlertTriangle } from 'lucide-react';
import { useIbonda } from '../../store/IbondaStore';
import { diffDaysFromToday, formatCurrency, getLocalized } from '../../utils/formatters';
import { PageHeader } from '../ui/PageHeader';
import { StatCard } from '../ui/StatCard';

type TrialDraft = {
  callOutcome: string;
  callNotes: string;
  bookedCallDate: string;
  bookedCallTime: string;
  decision: 'pending' | 'accepted' | 'rejected' | 'extension';
  rejectionReason: string;
  depositAmount: string;
  refundStatus: 'not_applicable' | 'pending' | 'refunded';
  refundDate: string;
  refundReference: string;
  extensionDays: string;
};

const emptyDraft = (): TrialDraft => ({
  callOutcome: '', callNotes: '', bookedCallDate: '', bookedCallTime: '', decision: 'pending',
  rejectionReason: '', depositAmount: '', refundStatus: 'not_applicable',
  refundDate: '', refundReference: '', extensionDays: '3',
});

export function TrialsView() {
  const { subscriptions, agencies, plans, settings, lang, convertTrialToPaid, updateAgency, updateAgencyStatus, extendSubscription, setSelectedAgencyId, setActiveNav, notifyToast } = useIbonda();
  const [filter, setFilter] = useState<'all' | 'active' | 'grace' | 'ended'>('all');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, TrialDraft>>({});
  const [openCalendarFor, setOpenCalendarFor] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<Record<string, string>>({});
  const locale = lang === 'ar' ? 'ar' : lang === 'fr' ? 'fr-FR' : 'en-US';
  const weekStart = lang === 'ar' ? 6 : lang === 'fr' ? 1 : 0;
  const weekdayLabels = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 7 + ((weekStart + i) % 7))));
  const labels = {
    ar: {
      subtitle: 'تتبع التجارب المجانية، المكالمات، وقرار كل وكالة', all: 'الكل', active: 'داخل التجربة', grace: 'فترة السماح', ended: 'منتهية',
      agency: 'الوكالة', manager: 'المسؤول', start: 'بداية التجربة', end: 'نهاية التجربة', remaining: 'الوقت المتبقي', plan: 'الباقة',
      days: 'يوم', endedSince: 'انتهت منذ', empty: 'لا توجد تجارب في هذا التصنيف', open: 'فتح الوكالة',
      callSection: 'المكالمة مع الوكالة', outcome: 'نتيجة المكالمة', outcomePlaceholder: 'مثلاً: مهتمة، تحتاج توضيحات، لم تجب...', notes: 'ملاحظات المكالمة',
      booked: 'موعد المكالمة المحجوزة', bookedDate: 'اختيار التاريخ', bookedTime: 'اختيار الساعة بالضبط', decision: 'قرار الوكالة', pending: 'لم يتم الحسم بعد', accepted: 'قبول', rejected: 'رفض', extension: 'طلب تمديد',
      rejectionReason: 'سبب الرفض', deposit: 'مبلغ العربون (درهم)', refund: 'حالة استرجاع العربون', noRefund: 'لا ينطبق', refundPending: 'في انتظار الاسترجاع', refunded: 'تم الاسترجاع',
      refundDate: 'تاريخ الاسترجاع', refundRef: 'مرجع / ملاحظة الاسترجاع', extensionDays: 'عدد أيام التمديد', save: 'حفظ المعلومات',
      convert: 'إنشاء الاشتراك والفاتورة', rejectAction: 'تأكيد الرفض', extendAction: 'تأكيد التمديد', saved: 'تم حفظ معلومات التجربة',
      acceptedSaved: 'تم تسجيل قبول الوكالة. أنشئ الاشتراك بعد ذلك.', rejectedSaved: 'تم تسجيل الرفض وإغلاق التجربة', extended: 'تم تمديد التجربة وتحديث تاريخ النهاية',
      convertConfirm: 'سيتم إنشاء اشتراك بانتظار الأداء ولن يتم تفعيل الولوج حتى تأكيد الأداء. متابعة؟',
      callBookedHint: 'سجّل التاريخ والساعة بعد الاتفاق مع الوكالة', status: 'حالة الملف', search: 'ابحث باسم الوكالة أو المسؤول أو الهاتف...', expiring: 'قربات تسالي'
    },
    fr: {
      subtitle: 'Suivez les essais, les appels et la décision de chaque agence', all: 'Tout', active: 'Essai en cours', grace: 'Délai de grâce', ended: 'Terminé',
      agency: 'Agence', manager: 'Responsable', start: 'Début', end: 'Fin', remaining: 'Temps restant', plan: 'Offre',
      days: 'j', endedSince: 'Terminé depuis', empty: 'Aucun essai dans cette catégorie', open: 'Ouvrir l’agence',
      callSection: 'Appel avec l’agence', outcome: 'Résultat de l’appel', outcomePlaceholder: 'Ex. intéressée, demande des précisions, sans réponse…', notes: 'Notes de l’appel',
      booked: 'Date et heure de l’appel réservé', bookedDate: 'Choisir la date', bookedTime: 'Choisir l’heure exacte', decision: 'Décision de l’agence', pending: 'En attente', accepted: 'Acceptation', rejected: 'Refus', extension: 'Demande de prolongation',
      rejectionReason: 'Motif du refus', deposit: 'Montant de l’acompte (MAD)', refund: 'Statut du remboursement', noRefund: 'Non applicable', refundPending: 'En attente', refunded: 'Remboursé',
      refundDate: 'Date du remboursement', refundRef: 'Référence / note du remboursement', extensionDays: 'Jours supplémentaires', save: 'Enregistrer',
      convert: 'Créer l’abonnement et la facture', rejectAction: 'Confirmer le refus', extendAction: 'Confirmer la prolongation', saved: 'Informations de l’essai enregistrées',
      acceptedSaved: 'Acceptation enregistrée. Vous pouvez maintenant créer l’abonnement.', rejectedSaved: 'Refus enregistré et essai clôturé', extended: 'Essai prolongé et date de fin mise à jour',
      convertConfirm: 'Un abonnement en attente de paiement sera créé. L’accès ne sera activé qu’après confirmation du paiement. Continuer ?',
      callBookedHint: 'Saisissez la date et l’heure convenues avec l’agence', status: 'État du dossier', search: 'Rechercher une agence, un responsable ou un téléphone…', expiring: 'Bientôt terminés'
    },
    en: {
      subtitle: 'Track trials, agency calls and each agency decision', all: 'All', active: 'In trial', grace: 'Grace period', ended: 'Ended',
      agency: 'Agency', manager: 'Manager', start: 'Trial start', end: 'Trial end', remaining: 'Time remaining', plan: 'Plan',
      days: 'days', endedSince: 'Ended', empty: 'No trials in this category', open: 'Open agency',
      callSection: 'Agency call', outcome: 'Call outcome', outcomePlaceholder: 'e.g. interested, needs clarification, no answer…', notes: 'Call notes',
      booked: 'Booked call date and time', bookedDate: 'Choose date', bookedTime: 'Choose exact time', decision: 'Agency decision', pending: 'Pending', accepted: 'Accepted', rejected: 'Rejected', extension: 'Extension requested',
      rejectionReason: 'Reason for rejection', deposit: 'Deposit amount (MAD)', refund: 'Deposit refund status', noRefund: 'Not applicable', refundPending: 'Pending refund', refunded: 'Refunded',
      refundDate: 'Refund date', refundRef: 'Refund reference / note', extensionDays: 'Additional days', save: 'Save details',
      convert: 'Create subscription and invoice', rejectAction: 'Confirm rejection', extendAction: 'Confirm extension', saved: 'Trial details saved',
      acceptedSaved: 'Acceptance recorded. You can now create the subscription.', rejectedSaved: 'Rejection recorded and trial closed', extended: 'Trial extended and end date updated',
      convertConfirm: 'A pending-payment subscription will be created. Access stays inactive until payment is confirmed. Continue?',
      callBookedHint: 'Enter the date and time agreed with the agency', status: 'File status', search: 'Search agency, manager or phone…', expiring: 'Ending soon'
    }
  }[lang];

  const trials = useMemo(() => subscriptions.filter(s => s.isTrial && !s.trialConverted).map(sub => {
    const agency = agencies.find(a => a.id === sub.agencyId);
    const days = diffDaysFromToday(sub.endDate);
    const state = days >= 0 ? 'active' : days >= -settings.trialGracePeriodDays ? 'grace' : 'ended';
    return { sub, agency, days, state, plan: plans.find(p => p.id === sub.planId) };
  }).filter(x => x.agency), [subscriptions, agencies, settings.trialGracePeriodDays, plans]);
  const counts = { all: trials.length, active: trials.filter(x => x.state === 'active').length, grace: trials.filter(x => x.state === 'grace').length, ended: trials.filter(x => x.state === 'ended').length };
  const expiringSoon = trials.filter(x => x.state === 'active' && x.days <= 2).length;
  const query = search.trim().toLocaleLowerCase();
  const visible = trials.filter(x => {
    const matchesFilter = filter === 'all' || x.state === filter;
    const agencyName = getLocalized(x.agency!.name, lang).toLocaleLowerCase();
    const managerName = getLocalized(x.agency!.managerName, lang).toLocaleLowerCase();
    const matchesSearch = !query || agencyName.includes(query) || managerName.includes(query) || (x.agency!.phone || '').toLowerCase().includes(query);
    return matchesFilter && matchesSearch;
  });
  const money = (amount: number) => formatCurrency(amount, settings.currency, lang);
  const draftFor = (agencyId: string, agency: typeof agencies[number]): TrialDraft => drafts[agencyId] || ({
    ...emptyDraft(),
    callOutcome: agency.trialCallOutcome || '',
    callNotes: agency.trialCallNotes || '',
    bookedCallDate: agency.trialBookedCallAt?.split('T')[0] || '',
    bookedCallTime: agency.trialBookedCallAt?.split('T')[1]?.slice(0,5) || '',
    decision: agency.trialDecision || 'pending',
    rejectionReason: agency.trialRejectionReason || '',
    depositAmount: agency.trialDepositAmount != null ? String(agency.trialDepositAmount) : '',
    refundStatus: agency.trialDepositRefundStatus || 'not_applicable',
    refundDate: agency.trialDepositRefundDate || '',
    refundReference: agency.trialDepositRefundReference || '',
  });
  const setDraft = (agencyId: string, agency: typeof agencies[number], patch: Partial<TrialDraft>) =>
    setDrafts(prev => ({ ...prev, [agencyId]: { ...draftFor(agencyId, agency), ...patch } }));

  const saveDetails = (agency: typeof agencies[number], draft: TrialDraft) => {
    updateAgency(agency.id, {
      trialCallOutcome: draft.callOutcome.trim(),
      trialCallNotes: draft.callNotes.trim(),
      trialBookedCallAt: draft.bookedCallDate && draft.bookedCallTime ? `${draft.bookedCallDate}T${draft.bookedCallTime}` : '',
      trialDecision: draft.decision,
      trialDecisionAt: new Date().toISOString(),
      trialRejectionReason: draft.rejectionReason.trim(),
      trialDepositAmount: draft.depositAmount === '' ? undefined : Number(draft.depositAmount),
      trialDepositRefundStatus: draft.refundStatus,
      trialDepositRefundDate: draft.refundDate,
      trialDepositRefundReference: draft.refundReference.trim(),
    });
  };

  const fieldClass = 'mt-1 w-full rounded-lg border border-[#D7E0DA] bg-white px-3 py-2 text-sm text-[#1F2937] outline-none focus:border-[#12352B]';
  const labelClass = 'block text-xs font-bold text-[#475569]';

  return <div className="space-y-5">
    <PageHeader title={lang === 'ar' ? 'إدارة التجارب المجانية' : lang === 'fr' ? 'Gestion des essais gratuits' : 'Trial Management'} subtitle={labels.subtitle} />
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
      <StatCard label={labels.all} value={counts.all} icon={FlaskConical} tone="navy" />
      <StatCard label={labels.active} value={counts.active} icon={Clock3} tone="success" />
      <StatCard label={labels.grace} value={counts.grace} icon={Clock3} tone="warning" />
      <StatCard label={labels.ended} value={counts.ended} icon={XCircle} tone="danger" />
      <StatCard label={labels.expiring} value={expiringSoon} icon={AlertTriangle} tone="orange" />
    </div>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={labels.search} className="w-full rounded-xl border border-[#D7E0DA] bg-white py-2.5 pe-3 ps-9 text-sm text-[#1F2937] outline-none transition focus:border-[#16966A] focus:ring-2 focus:ring-[#16966A]/15" />
      </div>
      <div className="flex flex-wrap gap-2">
      {(['all','active','grace','ended'] as const).map(key => <button key={key} onClick={() => setFilter(key)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${filter === key ? 'border-[#12352B] bg-[#12352B] text-white' : 'border-[#D7E0DA] bg-white text-[#374151]'}`}>{labels[key]} <span className="ms-1 opacity-75">{counts[key]}</span></button>)}
      </div>
    </div>
    <div className="space-y-3">
      {visible.length === 0 ? <div className="ibonda-card p-10 text-center text-sm font-semibold text-[#64748B]">{labels.empty}</div> : visible.map(({sub, agency, days, state, plan}) => {
        const draft = draftFor(agency!.id, agency!);
        const name = getLocalized(agency!.name, lang);
        const manager = getLocalized(agency!.managerName, lang);
        const stateLabel = state === 'active' ? labels.active : state === 'grace' ? labels.grace : labels.ended;
        return <article key={sub.id} className={`ibonda-card relative space-y-4 overflow-hidden border p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5 ${state === 'active' ? 'border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-white' : state === 'grace' ? 'border-amber-200 bg-gradient-to-br from-amber-50/90 via-white to-white' : 'border-rose-200 bg-gradient-to-br from-rose-50/80 via-white to-white'}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/5 pb-3">
            <div className="min-w-0"><h3 className="text-sm font-black text-[#1F2937]">{name}</h3><p className="mt-1 text-xs text-[#64748B]">{labels.manager}: {manager} · {agency!.phone}</p></div>
            <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${state === 'active' ? 'bg-emerald-50 text-emerald-700' : state === 'grace' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>{stateLabel}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-lg border border-emerald-100 bg-white/80 p-2.5"><p className="text-[#64748B]">{labels.start}</p><p className="mt-1 font-bold text-[#1F2937]">{sub.startDate}</p></div>
            <div className="rounded-lg border border-orange-100 bg-white/80 p-2.5"><p className="text-[#64748B]">{labels.end}</p><p className="mt-1 font-bold text-[#1F2937]">{sub.endDate}</p></div>
            <div className={`rounded-lg border p-2.5 ${days <= 2 && days >= 0 ? 'border-amber-200 bg-amber-50' : days < 0 ? 'border-rose-100 bg-rose-50/70' : 'border-sky-100 bg-sky-50/70'}`}><p className="text-[#64748B]">{labels.remaining}</p><p className="mt-1 font-extrabold text-[#1F2937]">{days >= 0 ? `${days} ${labels.days}` : `${Math.abs(days)} ${labels.endedSince}`}</p></div>
            <div className="rounded-lg border border-violet-100 bg-violet-50/70 p-2.5"><p className="text-[#64748B]">{labels.plan}</p><p className="mt-1 font-bold text-[#1F2937]">{plan ? getLocalized(plan.name, lang) : '—'} · {plan ? money(plan.price) : '—'}</p></div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-[#E5E7EB] pt-3">
            <button onClick={() => { setSelectedAgencyId(agency!.id); setActiveNav('agencies'); }} className="ibonda-btn-secondary">{labels.open}</button>
          </div>
          <section className="space-y-3 rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50/80 to-white p-3 sm:p-4">
            <h4 className="flex items-center gap-2 text-sm font-black text-[#1F2937]"><CalendarClock className="h-4 w-4" />{labels.callSection}</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>{labels.outcome}<input className={fieldClass} value={draft.callOutcome} placeholder={labels.outcomePlaceholder} onChange={e => setDraft(agency!.id, agency!, {callOutcome:e.target.value})} /></label>
              <div className="space-y-2">
                <p className={labelClass}>{labels.booked}</p>
                <div className="relative">
                  <label className={labelClass}>{labels.bookedDate}
                    <button type="button" className={fieldClass + ' cursor-pointer text-start'} onClick={() => { const base = draft.bookedCallDate ? new Date(draft.bookedCallDate + 'T12:00:00') : new Date(); setCalendarMonth(prev => ({...prev, [agency!.id]: `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,'0')}`})); setOpenCalendarFor(openCalendarFor === agency!.id ? null : agency!.id); }}>{draft.bookedCallDate ? new Intl.DateTimeFormat(locale, {day:'numeric', month:'long', year:'numeric'}).format(new Date(draft.bookedCallDate + 'T12:00:00')) : labels.bookedDate}</button>
                  </label>
                  {openCalendarFor === agency!.id && (() => {
                    const monthKey = calendarMonth[agency!.id] || new Date().toISOString().slice(0,7);
                    const [year, month] = monthKey.split('-').map(Number);
                    const firstDay = (new Date(year, month - 1, 1).getDay() - weekStart + 7) % 7;
                    const daysInMonth = new Date(year, month, 0).getDate();
                    const monthTitle = new Intl.DateTimeFormat(locale, {month:'long', year:'numeric'}).format(new Date(year, month - 1, 1));
                    return <div className="absolute z-30 mt-1 w-[min(19rem,calc(100vw-3rem))] rounded-xl border border-[#D7E0DA] bg-white p-3 shadow-xl" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                      <div className="mb-3 flex items-center justify-between gap-2"><button type="button" className="rounded-md px-2 py-1 text-lg hover:bg-slate-100" onClick={() => { const d = new Date(year, month - 2, 1); setCalendarMonth(prev => ({...prev, [agency!.id]: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`})); }}>‹</button><strong className="text-sm text-[#1F2937]">{monthTitle}</strong><button type="button" className="rounded-md px-2 py-1 text-lg hover:bg-slate-100" onClick={() => { const d = new Date(year, month, 1); setCalendarMonth(prev => ({...prev, [agency!.id]: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`})); }}>›</button></div>
                      <div className="grid grid-cols-7 gap-1 text-center">{weekdayLabels.map((day, i) => <span key={i} className="py-1 text-[10px] font-bold text-[#64748B]">{day}</span>)}
                        {Array.from({length:firstDay}, (_,i) => <span key={'blank'+i} />)}
                        {Array.from({length:daysInMonth}, (_,i) => { const day = i+1; const value = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`; const selected = draft.bookedCallDate === value; return <button type="button" key={value} onClick={() => { setDraft(agency!.id, agency!, {bookedCallDate:value}); setOpenCalendarFor(null); }} className={`rounded-lg py-2 text-xs ${selected ? 'bg-[#12352B] text-white' : 'text-[#1F2937] hover:bg-[#E8F0EC]'}`}>{day}</button>; })}
                      </div>
                    </div>;
                  })()}
                </div>
                <div>
                  <p className={labelClass}>{labels.bookedTime}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <select aria-label="Hour" className={fieldClass + ' mt-0'} value={draft.bookedCallTime.split(':')[0] || ''} onChange={e => setDraft(agency!.id, agency!, {bookedCallTime:`${e.target.value}:${draft.bookedCallTime.split(':')[1] || '00'}`})}>
                      <option value="">--</option>{Array.from({length:24}, (_,i) => <option key={i} value={String(i).padStart(2,'0')}>{String(i).padStart(2,'0')}</option>)}
                    </select><span className="font-bold">:</span>
                    <select aria-label="Minute" className={fieldClass + ' mt-0'} value={draft.bookedCallTime.split(':')[1] || ''} onChange={e => setDraft(agency!.id, agency!, {bookedCallTime:`${draft.bookedCallTime.split(':')[0] || '00'}:${e.target.value}`})}>
                      <option value="">--</option>{Array.from({length:60}, (_,i) => <option key={i} value={String(i).padStart(2,'0')}>{String(i).padStart(2,'0')}</option>)}
                    </select>
                  </div>
                </div>
                <span className="block font-normal text-[#94A3B8]">{labels.callBookedHint}</span>
              </div>
            </div>
            <label className={labelClass}>{labels.notes}<textarea rows={2} className={fieldClass} value={draft.callNotes} onChange={e => setDraft(agency!.id, agency!, {callNotes:e.target.value})} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>{labels.decision}
                <select className={fieldClass} value={draft.decision} onChange={e => setDraft(agency!.id, agency!, {decision:e.target.value as TrialDraft['decision']})}>
                  <option value="pending">{labels.pending}</option><option value="accepted">{labels.accepted}</option><option value="rejected">{labels.rejected}</option><option value="extension">{labels.extension}</option>
                </select>
              </label>
              {draft.decision === 'extension' && <label className={labelClass}>{labels.extensionDays}<input type="number" min="1" max="90" className={fieldClass} value={draft.extensionDays} onChange={e => setDraft(agency!.id, agency!, {extensionDays:e.target.value})} /></label>}
            </div>
            {draft.decision === 'rejected' && <div className="space-y-3 rounded-lg border border-rose-200 bg-gradient-to-br from-rose-50 to-white p-3">
              <label className={labelClass}>{labels.rejectionReason}<textarea rows={2} className={fieldClass} value={draft.rejectionReason} onChange={e => setDraft(agency!.id, agency!, {rejectionReason:e.target.value})} /></label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={labelClass}>{labels.deposit}<input type="number" min="0" className={fieldClass} value={draft.depositAmount} onChange={e => setDraft(agency!.id, agency!, {depositAmount:e.target.value})} /></label>
                <label className={labelClass}>{labels.refund}<select className={fieldClass} value={draft.refundStatus} onChange={e => setDraft(agency!.id, agency!, {refundStatus:e.target.value as TrialDraft['refundStatus']})}><option value="not_applicable">{labels.noRefund}</option><option value="pending">{labels.refundPending}</option><option value="refunded">{labels.refunded}</option></select></label>
                {draft.refundStatus === 'refunded' && <label className={labelClass}>{labels.refundDate}<input type="date" className={fieldClass} value={draft.refundDate} onChange={e => setDraft(agency!.id, agency!, {refundDate:e.target.value})} /></label>}
                <label className={labelClass}>{labels.refundRef}<input className={fieldClass} value={draft.refundReference} onChange={e => setDraft(agency!.id, agency!, {refundReference:e.target.value})} /></label>
              </div>
            </div>}
            <div className="flex flex-wrap gap-2">
              <button onClick={() => { saveDetails(agency!, draft); notifyToast('success', labels.saved); }} className="ibonda-btn-secondary"><Save className="h-4 w-4" />{labels.save}</button>
              {draft.decision === 'accepted' && <button onClick={() => { saveDetails(agency!, draft); if (window.confirm(labels.convertConfirm)) convertTrialToPaid(sub.id, sub.planId, 'bank_transfer', false); }} className="ibonda-btn-primary"><CheckCircle2 className="h-4 w-4" />{labels.convert}</button>}
              {draft.decision === 'rejected' && <button onClick={() => { if (!draft.rejectionReason.trim()) { notifyToast('error', labels.rejectionReason); return; } saveDetails(agency!, draft); updateAgencyStatus(agency!.id, 'trial_rejected'); notifyToast('success', labels.rejectedSaved); }} className="ibonda-btn-secondary text-rose-700"><XCircle className="h-4 w-4" />{labels.rejectAction}</button>}
              {draft.decision === 'extension' && <button onClick={() => { const n = Number(draft.extensionDays); if (!Number.isFinite(n) || n < 1 || n > 90) { notifyToast('error', labels.extensionDays); return; } saveDetails(agency!, draft); extendSubscription(sub.id, n); notifyToast('success', labels.extended); }} className="ibonda-btn-primary"><Clock3 className="h-4 w-4" />{labels.extendAction}</button>}
            </div>
          </section>
          {agency!.trialDecision && agency!.trialDecision !== 'pending' && <p className="text-[11px] text-[#64748B]">{labels.status}: {agency!.trialDecision === 'accepted' ? labels.accepted : agency!.trialDecision === 'rejected' ? labels.rejected : labels.extension}{agency!.trialBookedCallAt ? ` · ${agency!.trialBookedCallAt.replace('T',' ')}` : ''}</p>}
        </article>;
      })}
    </div>
    <p className="text-[11px] text-[#64748B]">{lang === 'ar' ? 'ملاحظة: التسجيل والحالات محفوظة حالياً في بيانات المتصفح. تحويل التجربة ينشئ اشتراكاً وفاتورة في انتظار الأداء؛ تفعيل الحساب لا يتم إلا بعد تأكيد الأداء. الربط البنكي والإشعارات الآلية يحتاجان الباك اند.' : lang === 'fr' ? 'Note : les données sont actuellement conservées dans le navigateur. La conversion crée un abonnement et une facture en attente ; l’accès est activé uniquement après confirmation du paiement. Les notifications automatiques nécessitent le backend.' : 'Note: records are currently stored in browser data. Conversion creates a pending subscription and invoice; account access activates only after payment confirmation. Automated notifications require the backend.'}</p>
  </div>;
}
