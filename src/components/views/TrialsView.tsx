import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock3, FlaskConical, XCircle, Save, CalendarClock, Search, AlertTriangle, ChevronLeft, ChevronRight, Eye, Users, GripHorizontal } from 'lucide-react';
import { useIbonda } from '../../store/IbondaStore';
import { diffDaysFromToday, formatCurrency, getLocalized } from '../../utils/formatters';
import { PageHeader } from '../ui/PageHeader';


type TrialDraft = {
  callOutcome: string; callNotes: string; bookedCallDate: string; bookedCallTime: string;
  decision: 'pending' | 'accepted' | 'rejected' | 'extension'; rejectionReason: string;
  depositAmount: string; refundStatus: 'not_applicable' | 'pending' | 'refunded';
  refundDate: string; refundReference: string; trialDays: string; extensionDays: string; extensionReason: string;
};
const emptyDraft = (): TrialDraft => ({
  callOutcome: '', callNotes: '', bookedCallDate: '', bookedCallTime: '', decision: 'pending',
  rejectionReason: '', depositAmount: '', refundStatus: 'not_applicable', refundDate: '', refundReference: '', trialDays: '7', extensionDays: '0', extensionReason: '',
});

export function TrialsView() {
  const { subscriptions, agencies, plans, settings, lang, convertTrialToPaid, updateAgency, updateAgencyStatus, setTrialPeriod, setSelectedAgencyId, setActiveNav, notifyToast } = useIbonda();
  const [filter, setFilter] = useState<'all' | 'active' | 'ended' | 'accepted' | 'rejected' | 'extension'>('all');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, TrialDraft>>({});
  const [selectedAgencyId, setSelectedAgencyIdLocal] = useState<string | null>(null);
  const [openCalendarFor, setOpenCalendarFor] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [previewMode, setPreviewMode] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpNote, setFollowUpNote] = useState('');
  const [draggedAgencyId, setDraggedAgencyId] = useState<string | null>(null);
  const locale = lang === 'ar' ? 'ar' : lang === 'fr' ? 'fr-FR' : 'en-US';
  const weekStart = lang === 'ar' ? 6 : lang === 'fr' ? 1 : 0;
  const weekdayLabels = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 7 + ((weekStart + i) % 7))));
  const labels = {
    ar: {
      subtitle: 'تتبع التجارب وقرارات الوكالات من جدول واحد', extensionCount: 'ممددة', trialDays: 'مدة التجربة بالأيام', extensionReason: 'سبب التمديد', reasonPlaceholder: 'اكتب السبب هنا...', dragHint: 'اسحب البطاقة إلى الحالة المناسبة', all: 'الكل', active: 'تجارب جارية', ended: 'منتهية', acceptedCount: 'مقبولة', rejectedCount: 'مرفوضة',
      agency: 'الوكالة', manager: 'المسؤول', decisionLabel: 'القرار', actions: 'الإجراءات', details: 'التفاصيل', page: 'صفحة', of: 'من', perPage: 'لكل صفحة', noDecision: 'في الانتظار', start: 'بداية التجربة', end: 'نهاية التجربة', remaining: 'الوقت المتبقي', plan: 'الباقة',
      days: 'يوم', endedSince: 'انتهت منذ', empty: 'لا توجد تجارب في هذا التصنيف', open: 'فتح الوكالة',
      callSection: 'المكالمة مع الوكالة', outcome: 'نتيجة المكالمة', outcomePlaceholder: 'مثلاً: مهتمة، تحتاج توضيحات، لم تجب...', notes: 'ملاحظات المكالمة',
      booked: 'موعد المكالمة المحجوزة', bookedDate: 'اختيار التاريخ', bookedTime: 'اختيار الساعة بالضبط', decision: 'قرار الوكالة', pending: 'لم يتم الحسم بعد', accepted: 'قبول', rejected: 'رفض', extension: 'طلب تمديد',
      rejectionReason: 'سبب الرفض', deposit: 'مبلغ العربون (درهم)', refund: 'حالة استرجاع العربون', noRefund: 'لا ينطبق', refundPending: 'في انتظار الاسترجاع', refunded: 'تم الاسترجاع',
      refundDate: 'تاريخ الاسترجاع', refundRef: 'مرجع / ملاحظة الاسترجاع', extensionDays: 'عدد أيام التمديد', save: 'حفظ المعلومات',
      convert: 'إنشاء الاشتراك والفاتورة', rejectAction: 'تأكيد الرفض', extendAction: 'تأكيد التمديد', saved: 'تم حفظ معلومات التجربة',
      acceptedSaved: 'تم تسجيل قبول الوكالة. أنشئ الاشتراك بعد ذلك.', rejectedSaved: 'تم تسجيل الرفض وإغلاق التجربة', extended: 'تم تمديد التجربة وتحديث تاريخ النهاية',
      convertConfirm: 'سيتم إنشاء اشتراك بانتظار الأداء ولن يتم تفعيل الولوج حتى تأكيد الأداء. متابعة؟',
      callBookedHint: 'سجّل التاريخ والساعة بعد الاتفاق مع الوكالة', status: 'حالة الملف', search: 'ابحث باسم الوكالة أو المسؤول أو الهاتف...', expiring: 'قربات تسالي', preview: 'معاينة 20 وكالة', previewOn: 'إخفاء المعاينة', previewTag: 'بيانات تجريبية', tableView: 'جدول', kanbanView: 'Kanban', followUp: 'متابعة بعد الرفض', addFollowUp: 'إضافة متابعة', followUpDate: 'تاريخ المتابعة القادمة', followUpNote: 'ملاحظة المتابعة', pendingFollowUps: 'متابعات معلقة', done: 'تمت', markDone: 'تحديد كمنجزة', noFollowUps: 'لا توجد متابعات مسجلة'
    },
    fr: {
      subtitle: 'Suivez les essais et les décisions dans un tableau centralisé', extensionCount: 'Prolongées', trialDays: 'Durée de l’essai (jours)', extensionReason: 'Motif de prolongation', reasonPlaceholder: 'Saisissez le motif…', dragHint: 'Glissez la carte vers le statut souhaité', all: 'Tout', active: 'Essai en cours', ended: 'Terminé', acceptedCount: 'Acceptées', rejectedCount: 'Refusées',
      agency: 'Agence', manager: 'Responsable', decisionLabel: 'Décision', actions: 'Actions', details: 'Détails', page: 'Page', of: 'sur', perPage: 'par page', noDecision: 'En attente', start: 'Début', end: 'Fin', remaining: 'Temps restant', plan: 'Offre',
      days: 'j', endedSince: 'Terminé depuis', empty: 'Aucun essai dans cette catégorie', open: 'Ouvrir l’agence',
      callSection: 'Appel avec l’agence', outcome: 'Résultat de l’appel', outcomePlaceholder: 'Ex. intéressée, demande des précisions, sans réponse…', notes: 'Notes de l’appel',
      booked: 'Date et heure de l’appel réservé', bookedDate: 'Choisir la date', bookedTime: 'Choisir l’heure exacte', decision: 'Décision de l’agence', pending: 'En attente', accepted: 'Acceptation', rejected: 'Refus', extension: 'Demande de prolongation',
      rejectionReason: 'Motif du refus', deposit: 'Montant de l’acompte (MAD)', refund: 'Statut du remboursement', noRefund: 'Non applicable', refundPending: 'En attente', refunded: 'Remboursé',
      refundDate: 'Date du remboursement', refundRef: 'Référence / note du remboursement', extensionDays: 'Jours supplémentaires', save: 'Enregistrer',
      convert: 'Créer l’abonnement et la facture', rejectAction: 'Confirmer le refus', extendAction: 'Confirmer la prolongation', saved: 'Informations de l’essai enregistrées',
      acceptedSaved: 'Acceptation enregistrée. Vous pouvez maintenant créer l’abonnement.', rejectedSaved: 'Refus enregistré et essai clôturé', extended: 'Essai prolongé et date de fin mise à jour',
      convertConfirm: 'Un abonnement en attente de paiement sera créé. L’accès ne sera activé qu’après confirmation du paiement. Continuer ?',
      callBookedHint: 'Saisissez la date et l’heure convenues avec l’agence', status: 'État du dossier', search: 'Rechercher une agence, un responsable ou un téléphone…', expiring: 'Bientôt terminés', preview: 'Aperçu de 20 agences', previewOn: 'Masquer l’aperçu', previewTag: 'Données de démonstration', tableView: 'Tableau', kanbanView: 'Kanban', followUp: 'Relance après refus', addFollowUp: 'Ajouter une relance', followUpDate: 'Date de la prochaine relance', followUpNote: 'Note de relance', pendingFollowUps: 'Relances en attente', done: 'Terminée', markDone: 'Marquer comme terminée', noFollowUps: 'Aucune relance enregistrée'
    },
    en: {
      subtitle: 'Manage agency trials and decisions from one central table', extensionCount: 'Extended', trialDays: 'Trial duration (days)', extensionReason: 'Extension reason', reasonPlaceholder: 'Enter the reason…', dragHint: 'Drag a card to the appropriate status', all: 'All', active: 'In trial', ended: 'Ended', acceptedCount: 'Accepted', rejectedCount: 'Rejected',
      agency: 'Agency', manager: 'Manager', decisionLabel: 'Decision', actions: 'Actions', details: 'Details', page: 'Page', of: 'of', perPage: 'per page', noDecision: 'Pending', start: 'Trial start', end: 'Trial end', remaining: 'Time remaining', plan: 'Plan',
      days: 'days', endedSince: 'Ended', empty: 'No trials in this category', open: 'Open agency',
      callSection: 'Agency call', outcome: 'Call outcome', outcomePlaceholder: 'e.g. interested, needs clarification, no answer…', notes: 'Call notes',
      booked: 'Booked call date and time', bookedDate: 'Choose date', bookedTime: 'Choose exact time', decision: 'Agency decision', pending: 'Pending', accepted: 'Accepted', rejected: 'Rejected', extension: 'Extension requested',
      rejectionReason: 'Reason for rejection', deposit: 'Deposit amount (MAD)', refund: 'Deposit refund status', noRefund: 'Not applicable', refundPending: 'Pending refund', refunded: 'Refunded',
      refundDate: 'Refund date', refundRef: 'Refund reference / note', extensionDays: 'Additional days', save: 'Save details',
      convert: 'Create subscription and invoice', rejectAction: 'Confirm rejection', extendAction: 'Confirm extension', saved: 'Trial details saved',
      acceptedSaved: 'Acceptance recorded. You can now create the subscription.', rejectedSaved: 'Rejection recorded and trial closed', extended: 'Trial extended and end date updated',
      convertConfirm: 'A pending-payment subscription will be created. Access stays inactive until payment is confirmed. Continue?',
      callBookedHint: 'Enter the date and time agreed with the agency', status: 'File status', search: 'Search agency, manager or phone…', expiring: 'Ending soon', preview: 'Preview 20 agencies', previewOn: 'Hide preview', previewTag: 'Demo data', tableView: 'Table', kanbanView: 'Kanban', followUp: 'Follow-up after rejection', addFollowUp: 'Add follow-up', followUpDate: 'Next follow-up date', followUpNote: 'Follow-up note', pendingFollowUps: 'Pending follow-ups', done: 'Completed', markDone: 'Mark as completed', noFollowUps: 'No follow-ups recorded'
    }
  }[lang];

  const trials = useMemo(() => agencies.map(agency => {
    const related = subscriptions.filter(s => s.agencyId === agency.id);
    const sub = related.find(s => s.isTrial || s.trialConverted || s.history?.some(h => h.status === 'free_trial'));
    if (!sub && agency.status !== 'trial_rejected' && !agency.trialDecision) return null;
    const trialHistory = sub?.history?.find(h => h.status === 'free_trial');
    const endDate = trialHistory?.endDate || sub?.endDate || agency.subscriptionEnd;
    const days = diffDaysFromToday(endDate);
    const decision = agency.trialDecision || (agency.status === 'trial_rejected' ? 'rejected' : 'pending');
    // Keep the board state stable when an admin manually moves a trial.
    const state = decision === 'accepted' ? 'accepted'
      : decision === 'rejected' || agency.status === 'trial_rejected' ? 'rejected'
      : decision === 'extension' ? 'extension'
      : agency.status === 'expired' ? 'ended'
      : agency.status === 'free_trial' ? 'active'
      : days >= 0 ? 'active' : 'ended';
    return { sub, agency, days, state, plan: plans.find(p => p.id === (trialHistory?.planId || sub?.planId)), endDate };
  }).filter((item): item is NonNullable<typeof item> => Boolean(item?.sub)), [agencies, subscriptions, plans, settings.trialGracePeriodDays]);

  const demoTrials = useMemo(() => Array.from({ length: 20 }, (_, index) => {
    const state = index < 12 ? 'active' : index < 15 ? 'ended' : index < 17 ? 'accepted' : index < 19 ? 'rejected' : 'extension';
    const days = state === 'active' ? 1 + (index % 7) : state === 'ended' ? -(10 + (index % 8)) : 0;
    const end = new Date();
    end.setDate(end.getDate() + days);
    const endDate = end.toISOString().slice(0, 10);
    const start = new Date(end);
    start.setDate(start.getDate() - 7);
    const id = `demo-trial-${index + 1}`;
    return {
      agency: { id, name: `وكالة تجريبية ${String(index + 1).padStart(2, '0')}`, managerName: ['محمد العلوي','سارة بناني','يوسف أمين','نادية كريم'][index % 4], phone: `06 1${String(index).padStart(2,'0')} 22 33 44`, followUps: [] as any[], trialDecision: state === 'accepted' ? 'accepted' : state === 'rejected' ? 'rejected' : state === 'extension' ? 'extension' : 'pending' },
      sub: { id, startDate: start.toISOString().slice(0,10), endDate, planId: plans[0]?.id || '' },
      days, state, plan: plans[0], endDate, demo: true
    };
  }), [plans]);
  const displayTrials = previewMode ? demoTrials : trials;

  const counts = {
    all: displayTrials.length,
    active: displayTrials.filter(x => x.state === 'active').length,
    ended: displayTrials.filter(x => x.state === 'ended').length,
    accepted: displayTrials.filter(x => x.state === 'accepted').length,
    extension: displayTrials.filter(x => x.state === 'extension').length,
    rejected: displayTrials.filter(x => x.state === 'rejected').length,
  };
  const expiringSoon = displayTrials.filter(x => x.state === 'active' && x.days <= 2 && x.days >= 0).length;
  const query = search.trim().toLocaleLowerCase();
  const visible = displayTrials.filter(x => {
    const agencyName = getLocalized(x.agency.name, lang).toLocaleLowerCase();
    const managerName = getLocalized(x.agency.managerName, lang).toLocaleLowerCase();
    const matchesSearch = !query || agencyName.includes(query) || managerName.includes(query) || (x.agency.phone || '').toLowerCase().includes(query);
    return matchesSearch && (filter === 'all' || x.state === filter);
  }).sort((a,b) => {
    const rank = (x: typeof trials[number]) => x.state === 'active' ? 0 : x.state === 'ended' ? 1 : x.state === 'extension' ? 2 : x.state === 'accepted' ? 3 : 4;
    return rank(a)-rank(b) || a.days-b.days;
  });
  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = visible.slice((safePage-1)*pageSize, safePage*pageSize);
  const selected = previewMode ? null : trials.find(x => x.agency.id === selectedAgencyId) || null;
  const money = (amount: number) => formatCurrency(amount, settings.currency, lang);
  const draftFor = (agencyId: string, agency: typeof agencies[number]): TrialDraft => drafts[agencyId] || ({
    ...emptyDraft(),
    callOutcome: agency.trialCallOutcome || '', callNotes: agency.trialCallNotes || '',
    bookedCallDate: agency.trialBookedCallAt?.split('T')[0] || '',
    bookedCallTime: agency.trialBookedCallAt?.split('T')[1]?.slice(0,5) || '',
    decision: agency.trialDecision || 'pending', rejectionReason: agency.trialRejectionReason || '',
    trialDays: String(agency.trialDurationDays ?? Math.max(0, Math.round((new Date(agency.subscriptionEnd + 'T12:00:00').getTime() - new Date((agency.subscriptionStart || agency.subscriptionEnd) + 'T12:00:00').getTime()) / 86400000))),
    extensionDays: String(agency.trialExtensionDays ?? 0), extensionReason: agency.trialExtensionReason || '',
    depositAmount: agency.trialDepositAmount != null ? String(agency.trialDepositAmount) : '',
    refundStatus: agency.trialDepositRefundStatus || 'not_applicable',
    refundDate: agency.trialDepositRefundDate || '', refundReference: agency.trialDepositRefundReference || '',
  });
  const setDraft = (agencyId: string, agency: typeof agencies[number], patch: Partial<TrialDraft>) =>
    setDrafts(prev => ({ ...prev, [agencyId]: { ...draftFor(agencyId, agency), ...patch } }));
  const saveDetails = (agency: typeof agencies[number], draft: TrialDraft) => {
    const trialDays = Math.max(0, Math.min(365, Number(draft.trialDays) || 0));
    const extensionDays = Math.max(0, Math.min(365, Number(draft.extensionDays) || 0));
    const sub = subscriptions.find(item => item.agencyId === agency.id && (item.isTrial || item.trialConverted || item.history?.some(h => h.status === 'free_trial')));
    if (sub) setTrialPeriod(sub.id, trialDays + extensionDays);
    updateAgency(agency.id, {
      trialCallOutcome: draft.callOutcome.trim(), trialCallNotes: draft.callNotes.trim(),
      trialBookedCallAt: draft.bookedCallDate && draft.bookedCallTime ? `${draft.bookedCallDate}T${draft.bookedCallTime}` : '',
      trialDecision: draft.decision, trialDecisionAt: new Date().toISOString(),
      trialRejectionReason: draft.rejectionReason.trim(), trialDurationDays: Number(draft.trialDays), trialExtensionDays: Number(draft.extensionDays), trialExtensionReason: draft.extensionReason.trim(),
      trialDepositAmount: draft.depositAmount === '' ? undefined : Number(draft.depositAmount),
      trialDepositRefundStatus: draft.refundStatus, trialDepositRefundDate: draft.refundDate,
      trialDepositRefundReference: draft.refundReference.trim(),
    });
  };
  const fieldClass = 'mt-1 w-full rounded-lg border border-[#D7E0DA] bg-white px-3 py-2 text-sm text-[#1F2937] outline-none focus:border-[#12352B]';
  const labelClass = 'block text-xs font-bold text-[#475569]';
  const stateStyle = (state: string) => state === 'active' ? 'bg-cyan-100 text-cyan-900 border border-cyan-200' : state === 'ended' ? 'bg-slate-200 text-slate-800 border border-slate-300' : state === 'extension' ? 'bg-orange-100 text-orange-900 border border-orange-300' : state === 'accepted' ? 'bg-violet-100 text-violet-900 border border-violet-200' : 'bg-rose-100 text-rose-900 border border-rose-200';
  const stateText = (state: string) => state === 'active' ? labels.active : state === 'ended' ? labels.ended : state === 'extension' ? labels.extensionCount : state === 'accepted' ? labels.accepted : labels.rejected;
  const dateText = (value: string) => value ? new Intl.DateTimeFormat(locale, {day:'2-digit',month:'short',year:'numeric'}).format(new Date(value + 'T12:00:00')) : '—';

  const moveTrial = (agencyId: string, target: 'active' | 'ended' | 'extension' | 'accepted' | 'rejected') => {
    if (previewMode) return;
    const agency = agencies.find(item => item.id === agencyId);
    if (!agency) return;
    const decision = target === 'active' || target === 'ended' ? 'pending' : target;
    updateAgency(agencyId, { trialDecision: decision, trialDecisionAt: new Date().toISOString() });
    if (target === 'active' || target === 'extension') updateAgencyStatus(agencyId, 'free_trial');
    if (target === 'ended') updateAgencyStatus(agencyId, 'expired');
    if (target === 'rejected') updateAgencyStatus(agencyId, 'trial_rejected');
    notifyToast('success', lang === 'ar' ? 'تم نقل الوكالة إلى الحالة الجديدة' : lang === 'fr' ? 'Agence déplacée vers le nouveau statut' : 'Agency moved to the new status');
  };

  return <div className="space-y-5">
    <PageHeader title={lang === 'ar' ? 'إدارة التجارب المجانية' : lang === 'fr' ? 'Gestion des essais gratuits' : 'Trial Management'} subtitle={labels.subtitle} />
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
      {[
        {label:labels.all,value:counts.all,Icon:FlaskConical,style:'border-indigo-200 bg-indigo-50 text-indigo-950',icon:'bg-indigo-100 text-indigo-700'},
        {label:labels.active,value:counts.active,Icon:Clock3,style:'border-cyan-200 bg-cyan-50 text-cyan-950',icon:'bg-cyan-100 text-cyan-700'},
        {label:labels.ended,value:counts.ended,Icon:XCircle,style:'border-slate-300 bg-slate-100 text-slate-900',icon:'bg-slate-200 text-slate-700'},
        {label:labels.extensionCount,value:counts.extension,Icon:Clock3,style:'border-orange-300 bg-orange-50 text-orange-950',icon:'bg-orange-100 text-orange-700'},
        {label:labels.acceptedCount,value:counts.accepted,Icon:CheckCircle2,style:'border-violet-200 bg-violet-50 text-violet-950',icon:'bg-violet-100 text-violet-700'},
        {label:labels.rejectedCount,value:counts.rejected,Icon:XCircle,style:'border-rose-200 bg-rose-50 text-rose-950',icon:'bg-rose-100 text-rose-700'},
        {label:labels.expiring,value:expiringSoon,Icon:AlertTriangle,style:'border-amber-200 bg-amber-50 text-amber-950',icon:'bg-amber-100 text-amber-700'},
      ].map(({label,value,Icon,style,icon})=><div key={label} className={`min-h-[126px] rounded-2xl border-2 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${style}`}>
        <div className="flex items-center justify-between gap-2"><span className="text-sm font-extrabold leading-snug">{label}</span><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${icon}`}><Icon className="h-5 w-5"/></span></div>
        <div className="mt-5 text-3xl font-black tabular-nums">{value}</div>
      </div>)}
    </div>
    <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8E4] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
      <button onClick={() => {setPreviewMode(v => !v);setFilter('all');setSearch('');setCurrentPage(1);}} className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold shadow-sm transition-colors ${previewMode ? 'bg-slate-700 text-white hover:bg-slate-800' : 'bg-orange-500 text-white hover:bg-orange-600'}`}>
        <Users className="h-4 w-4" />{previewMode ? labels.previewOn : labels.preview}
      </button>
      <div className="relative w-full sm:max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input value={search} onChange={e => {setSearch(e.target.value);setCurrentPage(1);}} placeholder={labels.search} className="w-full rounded-xl border border-[#D7E0DA] bg-white py-2.5 pe-3 ps-9 text-sm text-[#1F2937] outline-none focus:border-[#16966A] focus:ring-2 focus:ring-[#16966A]/15" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(['all','active','ended','extension','accepted','rejected'] as const).map(key => <button key={key} onClick={() => {setFilter(key);setCurrentPage(1);}} className={`rounded-lg border px-3 py-2 text-xs font-extrabold transition-colors ${filter === key ? 'border-orange-600 bg-orange-500 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800'}`}>{labels[key === 'accepted' ? 'acceptedCount' : key === 'rejected' ? 'rejectedCount' : key === 'extension' ? 'extensionCount' : key]} <span className="ms-1 opacity-75">{counts[key]}</span></button>)}
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700"><GripHorizontal className="h-4 w-4 text-violet-600"/><p>{lang === 'ar' ? 'طريقة عرض الوكالات' : lang === 'fr' ? 'Affichage des agences' : 'Agency view'}</p><span className="text-[11px] font-semibold text-orange-700">{labels.dragHint}</span></div>
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <button onClick={() => setViewMode('table')} className={`rounded-lg px-4 py-2 text-xs font-extrabold transition ${viewMode === 'table' ? 'bg-orange-500 text-white shadow' : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'}`}>{labels.tableView}</button>
        <button onClick={() => setViewMode('kanban')} className={`rounded-lg px-4 py-2 text-xs font-extrabold transition ${viewMode === 'kanban' ? 'bg-orange-600 text-white shadow' : 'text-slate-600 hover:bg-violet-50 hover:text-violet-700'}`}>{labels.kanbanView}</button>
      </div>
    </div>
    {viewMode === 'table' ? <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {previewMode && <div className="border-b border-sky-100 bg-sky-50 px-4 py-2.5 text-xs font-bold text-sky-800">{labels.previewTag} — 20</div>}
      {paginated.length === 0 ? <div className="p-12 text-center text-sm font-semibold text-slate-500">{labels.empty}</div> : <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-start text-xs">
          <thead className="border-b border-slate-200 bg-slate-50"><tr>
            {[labels.agency,labels.manager,labels.end,labels.remaining,labels.decisionLabel,labels.actions].map(h=><th key={h} className="px-5 py-4 text-start text-[10px] font-extrabold uppercase tracking-wider text-slate-500">{h}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {paginated.map(({sub,agency,days,state,endDate,plan}) => <tr key={agency.id} className="group bg-white transition-colors hover:bg-slate-50/90">
              <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-black text-slate-700 ring-1 ring-slate-200">{String(getLocalized(agency.name,lang) || 'A').trim().charAt(0)}</span><div className="min-w-0"><div className="truncate font-extrabold text-slate-900">{getLocalized(agency.name,lang)}</div><div className="mt-1 text-[11px] font-medium text-slate-500" dir="ltr">{agency.phone}</div></div></div></td>
              <td className="px-5 py-4"><div className="font-semibold text-slate-700">{getLocalized(agency.managerName,lang)}</div><div className="mt-1 text-[10px] text-slate-400">{plan ? getLocalized(plan.name,lang) : '—'}</div></td>
              <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-600">{dateText(endDate)}</td>
              <td className="whitespace-nowrap px-5 py-4"><span className="font-bold tabular-nums text-slate-800">{state === 'accepted' || state === 'rejected' ? '—' : days >= 0 ? `${days} ${labels.days}` : `${Math.abs(days)} ${labels.endedSince}`}</span></td>
              <td className="px-5 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-extrabold ${stateStyle(state)}`}><span className="h-1.5 w-1.5 rounded-full bg-current opacity-70"/>{stateText(state)}</span></td>
              <td className="px-5 py-4">{previewMode ? <span className="inline-flex rounded-lg bg-slate-100 px-3 py-2 font-bold text-slate-500">{labels.previewTag}</span> : <button onClick={() => setSelectedAgencyIdLocal(agency.id)} className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 font-extrabold text-orange-800 transition hover:border-orange-300 hover:bg-orange-100"><Eye className="h-3.5 w-3.5"/>{labels.details}</button>}</td>
            </tr>)}
          </tbody>
        </table>
      </div>}
      <div className="flex flex-col gap-3 border-t border-[#E8EEEA] px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          <span>{labels.perPage}</span><select value={pageSize} onChange={e=>{setPageSize(Number(e.target.value));setCurrentPage(1);}} className="rounded-lg border border-[#D7E0DA] bg-white px-2 py-1.5 font-bold text-[#334155]"><option value={10}>10</option><option value={20}>20</option><option value={50}>50</option></select>
          <span>{visible.length ? (safePage-1)*pageSize+1 : 0}–{Math.min(safePage*pageSize,visible.length)} / {visible.length}</span>
        </div>
        <div className="flex items-center justify-end gap-2 text-xs font-bold text-[#334155]">
          <button disabled={safePage<=1} onClick={()=>setCurrentPage(p=>Math.max(1,p-1))} className="rounded-lg border border-[#D7E0DA] p-2 disabled:opacity-30"><ChevronLeft className="h-4 w-4"/></button>
          <span>{labels.page} {safePage} {labels.of} {totalPages}</span>
          <button disabled={safePage>=totalPages} onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))} className="rounded-lg border border-[#D7E0DA] p-2 disabled:opacity-30"><ChevronRight className="h-4 w-4"/></button>
        </div>
      </div>
    </div> : <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4 cursor-grab active:cursor-grabbing touch-pan-x">
      {(['active','ended','extension','accepted','rejected'] as const).map(column => {
        const items = visible.filter(item => item.state === column);
        return <section key={column} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(draggedAgencyId)moveTrial(draggedAgencyId,column);setDraggedAgencyId(null);}} className={`w-[min(86vw,320px)] min-w-[280px] flex-none snap-start overflow-hidden rounded-2xl border bg-white shadow-md transition ${draggedAgencyId ? 'border-dashed border-orange-400' : 'border-slate-200'}`}>
          <div className={`flex items-center justify-between border-b-2 px-4 py-4 ${column === 'active' ? 'border-cyan-300 bg-cyan-100' : column === 'rejected' ? 'border-rose-300 bg-rose-100' : column === 'accepted' ? 'border-violet-300 bg-violet-100' : column === 'extension' ? 'border-orange-300 bg-orange-100' : 'border-slate-300 bg-slate-200'}`}>
            <h3 className="text-sm font-black tracking-wide text-slate-900">{stateText(column)}</h3>
            <span className="rounded-full border border-white bg-white px-3 py-1 text-sm font-black text-slate-900 shadow-sm">{items.length}</span>
          </div>
          <div className="max-h-[680px] space-y-3 overflow-y-auto bg-slate-50/70 p-3">
            {items.length === 0 ? <p className="px-2 py-6 text-center text-[11px] text-[#94A3B8]">{labels.empty}</p> : items.map(({agency,sub,plan,days,state,endDate}) => {
              const pendingCount = (agency.followUps || []).filter(f => f.status !== 'completed').length;
              const nextFollow = (agency.followUps || []).filter(f => f.status !== 'completed').sort((a,b) => a.date.localeCompare(b.date))[0];
              return <button key={agency.id} draggable={!previewMode} onDragStart={()=>setDraggedAgencyId(agency.id)} onDragEnd={()=>setDraggedAgencyId(null)} disabled={previewMode} onClick={() => {setSelectedAgencyIdLocal(agency.id);setFollowUpDate('');setFollowUpNote('');}} className="block w-full cursor-grab rounded-xl border border-slate-200 bg-white p-4 text-start shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-lg active:cursor-grabbing disabled:cursor-default">
                <div className="flex items-start justify-between gap-2"><span className="text-sm font-black leading-snug text-slate-950">{getLocalized(agency.name,lang)}</span><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${stateStyle(state)}`}>{stateText(state)}</span></div>
                <p className="mt-2 text-xs font-medium text-slate-700">{getLocalized(agency.managerName,lang)} · <span dir="ltr">{agency.phone}</span></p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]"><div className="rounded-lg border border-sky-200 bg-sky-50 p-2"><p className="font-bold text-sky-800">{labels.start}</p><p className="mt-1 font-extrabold text-slate-900">{dateText(sub.startDate)}</p></div><div className="rounded-lg border border-indigo-200 bg-indigo-50 p-2"><p className="font-bold text-indigo-800">{labels.end}</p><p className="mt-1 font-extrabold text-slate-900">{dateText(endDate)}</p></div><div className="rounded-lg border border-violet-200 bg-violet-50 p-2"><p className="font-bold text-violet-800">{labels.plan}</p><p className="mt-1 font-extrabold text-slate-900">{plan ? getLocalized(plan.name,lang) : '—'}</p></div><div className="rounded-lg border border-amber-200 bg-amber-50 p-2"><p className="font-bold text-amber-800">{labels.remaining}</p><p className="mt-1 font-extrabold text-slate-900">{state === 'accepted' || state === 'rejected' ? '—' : days >= 0 ? `${days} ${labels.days}` : `${Math.abs(days)} ${labels.endedSince}`}</p></div></div>
                {state === 'extension' && <div className="mt-3 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-extrabold text-orange-900">{labels.extensionReason}: {agency.trialExtensionReason || '—'}</div>}{state === 'rejected' && <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-900">{labels.pendingFollowUps}: {pendingCount}{nextFollow ? ` · ${dateText(nextFollow.date)}` : ''}</div>}
                {!previewMode && <p className="mt-3 inline-flex rounded-lg bg-orange-50 px-3 py-2 text-xs font-extrabold text-orange-800">{labels.details} ←</p>}
              </button>;
            })}
          </div>
        </section>;
      })}
    </div>}

    {selected && (() => {
      const {sub,agency,days,state,plan,endDate} = selected;
      const draft = draftFor(agency.id,agency);
      const name = getLocalized(agency.name,lang);
      return <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedAgencyIdLocal(null);}}>
        <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-[#F8FAF9] shadow-2xl sm:rounded-2xl">
          <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#E2E8E4] bg-white px-4 py-4 sm:px-6">
            <div className="min-w-0"><h3 className="truncate text-base font-black text-[#1F2937]">{name}</h3><p className="mt-1 text-xs text-[#64748B]">{getLocalized(agency.managerName,lang)} · {agency.phone}</p></div>
            <button onClick={()=>setSelectedAgencyIdLocal(null)} className="rounded-lg border border-[#D7E0DA] bg-white px-3 py-2 text-xs font-bold text-[#334155] hover:bg-slate-100">{lang==='ar'?'إغلاق':lang==='fr'?'Fermer':'Close'}</button>
          </div>
          <div className="space-y-4 p-4 sm:p-6">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-lg border border-[#DCE5DF] bg-white p-3"><p className="text-[11px] text-[#64748B]">{labels.start}</p><p className="mt-1 text-xs font-bold text-[#1F2937]">{dateText(sub.startDate)}</p></div>
              <div className="rounded-lg border border-[#DCE5DF] bg-white p-3"><p className="text-[11px] text-[#64748B]">{labels.end}</p><p className="mt-1 text-xs font-bold text-[#1F2937]">{dateText(endDate)}</p></div>
              <div className="rounded-lg border border-[#DCE5DF] bg-white p-3"><p className="text-[11px] text-[#64748B]">{labels.plan}</p><p className="mt-1 text-xs font-bold text-[#1F2937]">{plan?getLocalized(plan.name,lang):'—'} · {plan?money(plan.price):'—'}</p></div>
              <div className="rounded-lg border border-[#DCE5DF] bg-white p-3"><p className="text-[11px] text-[#64748B]">{labels.remaining}</p><p className="mt-1 text-xs font-bold text-[#1F2937]">{state==='accepted'||state==='rejected'?'—':days>=0?`${days} ${labels.days}`:`${Math.abs(days)} ${labels.endedSince}`}</p></div>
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
              <label className={labelClass}>{labels.trialDays}<input type="number" min="0" max="365" className={fieldClass} value={draft.trialDays} onChange={e => setDraft(agency!.id, agency!, {trialDays:e.target.value})} /></label>
              <label className={labelClass}>{labels.decision}
                <select className={fieldClass} value={draft.decision} onChange={e => setDraft(agency!.id, agency!, {decision:e.target.value as TrialDraft['decision']})}>
                  <option value="pending">{labels.pending}</option><option value="accepted">{labels.accepted}</option><option value="rejected">{labels.rejected}</option><option value="extension">{labels.extension}</option>
                </select>
              </label>
              {draft.decision === 'extension' && <><label className={labelClass}>{labels.extensionDays}<input type="number" min="0" max="365" className={fieldClass} value={draft.extensionDays} onChange={e => setDraft(agency!.id, agency!, {extensionDays:e.target.value})} /></label><label className={`${labelClass} sm:col-span-2`}>{labels.extensionReason}<textarea rows={2} className={fieldClass} placeholder={labels.reasonPlaceholder} value={draft.extensionReason} onChange={e => setDraft(agency!.id, agency!, {extensionReason:e.target.value})} /></label></>}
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
              {draft.decision === 'extension' && <button onClick={() => { const n = Number(draft.extensionDays); if (!Number.isFinite(n) || n < 0 || n > 365 || !draft.extensionReason.trim()) { notifyToast('error', labels.extensionDays); return; } saveDetails(agency!, draft);  notifyToast('success', labels.extended); }} className="ibonda-btn-primary"><Clock3 className="h-4 w-4" />{labels.extendAction}</button>}
            </div>
          </section>
          {agency.trialDecision === 'rejected' && <section className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/60 p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-black text-rose-900">{labels.followUp}</h4><span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-rose-800">{labels.pendingFollowUps}: {(agency.followUps || []).filter(f => f.status !== 'completed').length}</span></div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className={labelClass}>{labels.followUpDate}<input type="date" className={fieldClass} value={followUpDate} onChange={e=>setFollowUpDate(e.target.value)} /></label>
              <label className={labelClass}>{labels.followUpNote}<input className={fieldClass} value={followUpNote} onChange={e=>setFollowUpNote(e.target.value)} placeholder={lang === 'ar' ? 'مثلاً: نعاود نتاصل بها الأسبوع القادم' : 'Add a short reminder note'} /></label>
            </div>
            <button disabled={!followUpDate || !followUpNote.trim()} onClick={() => { const followUps = [...(agency.followUps || []), {id:`trial_fu_${Date.now()}`,date:followUpDate,note:followUpNote.trim(),createdAt:new Date().toISOString(),status:'pending' as const}]; updateAgency(agency.id,{followUps,nextFollowUpDate:followUpDate}); setFollowUpDate('');setFollowUpNote('');notifyToast('success',labels.addFollowUp); }} className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-bold text-white hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-40">{labels.addFollowUp}</button>
            <div className="space-y-2">
              {(agency.followUps || []).length === 0 ? <p className="text-xs text-[#64748B]">{labels.noFollowUps}</p> : [...(agency.followUps || [])].sort((a,b)=>a.date.localeCompare(b.date)).map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-100 bg-white p-2"><div className="min-w-0"><p className="text-xs font-bold text-[#1F2937]">{dateText(item.date)} · {item.note}</p><p className="mt-1 text-[10px] text-[#64748B]">{item.status === 'completed' ? labels.done : labels.pendingFollowUps}</p></div>{item.status !== 'completed' && <button onClick={()=>{const followUps=(agency.followUps||[]).map(f=>f.id===item.id?{...f,status:'completed' as const,completedAt:new Date().toISOString()}:f);updateAgency(agency.id,{followUps,nextFollowUpDate:followUps.filter(f=>f.status!=='completed').sort((a,b)=>a.date.localeCompare(b.date))[0]?.date || ''});}} className="rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[10px] font-bold text-emerald-800">{labels.markDone}</button>}</div>)}
            </div>
          </section>}
            {agency.trialDecision && agency.trialDecision !== 'pending' && <p className="text-[11px] text-[#64748B]">{labels.status}: {agency.trialDecision === 'accepted' ? labels.accepted : agency.trialDecision === 'rejected' ? labels.rejected : labels.extension}{agency.trialBookedCallAt ? ` · ${agency.trialBookedCallAt.replace('T',' ')}` : ''}</p>}
            <div className="flex flex-wrap gap-2">
              <button onClick={()=>{setSelectedAgencyId(agency.id);setActiveNav('agencies');}} className="rounded-lg border border-[#D7E0DA] bg-white px-3 py-2 text-xs font-bold text-[#334155]">{labels.open}</button>
              <button onClick={()=>setSelectedAgencyIdLocal(null)} className="rounded-lg bg-[#12352B] px-4 py-2 text-xs font-bold text-white">{lang==='ar'?'إغلاق التفاصيل':lang==='fr'?'Fermer les détails':'Close details'}</button>
            </div>
          </div>
        </div>
      </div>;
    })()}

    <p className="text-[11px] text-[#64748B]">{lang === 'ar' ? 'ملاحظة: التسجيل والحالات محفوظة حالياً في بيانات المتصفح. تحويل التجربة ينشئ اشتراكاً وفاتورة في انتظار الأداء؛ تفعيل الحساب لا يتم إلا بعد تأكيد الأداء. الربط البنكي والإشعارات الآلية يحتاجان الباك اند.' : lang === 'fr' ? 'Note : les données sont actuellement conservées dans le navigateur. La conversion crée un abonnement et une facture en attente ; l’accès est activé uniquement après confirmation du paiement. Les notifications automatiques nécessitent le backend.' : 'Note: records are currently stored in browser data. Conversion creates a pending subscription and invoice; account access activates only after payment confirmation. Automated notifications require the backend.'}</p>
  </div>;
}
