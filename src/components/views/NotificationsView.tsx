import React, { useMemo, useState } from 'react';
import {
  Bell, Search, Send, Megaphone, Plus, X, CalendarClock, Archive,
  ArchiveRestore, FileText, AlertTriangle, ShieldAlert, CalendarCheck,
  Users, ExternalLink, Info, Layers3, Mail, Smartphone, Eye, BellRing,
  MessageCircle, CheckCheck, Inbox, ArrowUpRight
} from 'lucide-react';
import { useIbonda } from '../../store/IbondaStore';
import { NotificationType, NotificationPriority } from '../../types/ibonda';
import { getLocalized } from '../../utils/formatters';
import { REFERENCE_TODAY } from '../../data/seedData';

type ViewTab = 'all' | 'incoming' | 'outgoing' | 'system' | 'drafts' | 'scheduled' | 'archive';
type BroadcastForm = {
  title: string;
  content: string;
  type: NotificationType;
  recipientScope: 'all' | 'specific';
  agencyId: string;
  priority: NotificationPriority;
  scheduledDate: string;
  actionLabel: string;
  actionUrl: string;
  expiresAt: string;
  targetPlanId: string;
  reminderDaysBefore: number;
};

export function NotificationsView({ openCreateOnMount, onConsumeOpenCreate }: {
  openCreateOnMount?: boolean;
  onConsumeOpenCreate?: () => void;
}) {
  const { agencies, plans, payments, notifications, conversationMessages, lang, t, saveNotification, archiveNotification, sendConversationMessage, markConversationRead } = useIbonda();
  const ar = lang === 'ar';
  const fr = lang === 'fr';
  const [tab, setTab] = useState<ViewTab>('all');
  const [selectedConversationAgencyId, setSelectedConversationAgencyId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showComposer, setShowComposer] = useState(Boolean(openCreateOnMount));
  const [scheduleMode, setScheduleMode] = useState<'fixed' | 'subscription_due'>('fixed');
  const [form, setForm] = useState<BroadcastForm>({
    title: '', content: '', type: 'general', recipientScope: 'all',
    agencyId: agencies[0]?.id || '', priority: 'normal',
    scheduledDate: '', actionLabel: '', actionUrl: '', expiresAt: '', targetPlanId: agencies[0]?.currentPlanId || plans[0]?.id || '', reminderDaysBefore: 3
  });

  const labels = {
    subtitle: ar ? 'إدارة الإعلانات والتنبيهات الموجهة إلى وكالات IBONDA.' : fr ? 'Gérez les annonces et alertes destinées aux agences IBONDA.' : 'Manage announcements and alerts sent to IBONDA agencies.',
    create: ar ? 'إنشاء إشعار' : fr ? 'Créer une notification' : 'Create notification',
    all: ar ? 'الكل' : fr ? 'Toutes' : 'All',
    outgoing: ar ? 'الصادرة' : fr ? 'Envoyées' : 'Outgoing',
    system: ar ? 'تنبيهات النظام' : fr ? 'Alertes système' : 'System alerts',
    systemHeading: ar ? 'تنبيهات النظام والأداء' : fr ? 'Alertes système et paiements' : 'System & payment alerts',
    systemHint: ar ? 'تنبيهات تلقائية مرتبطة بمواعيد الأداء والاشتراكات وحالاتها.' : fr ? 'Alertes générées à partir des échéances et statuts de paiement.' : 'Automatic alerts based on payment due dates and subscription status.',
    allHeading: ar ? 'جميع الإشعارات والرسائل' : fr ? 'Toutes les notifications et messages' : 'All notifications and messages',
    incoming: ar ? 'الواردة' : fr ? 'Reçues' : 'Incoming',
    outgoingHeading: ar ? 'الإشعارات الصادرة من IBONDA' : fr ? 'Notifications envoyées par IBONDA' : 'Notifications sent by IBONDA',
    incomingHeading: ar ? 'رسائل الوكالات الواردة' : fr ? 'Messages reçus des agences' : 'Messages received from agencies',
    outgoingHint: ar ? 'الإعلانات والتنبيهات التي ترسلها الإدارة إلى الوكالات.' : fr ? 'Annonces et alertes envoyées par l’administration aux agences.' : 'Announcements and alerts sent by the admin team to agencies.',
    incomingHint: ar ? 'رسائل الوكالات وردودها الإدارية. طلبات الدعم التقني تبقى في قسم الدعم الفني.' : fr ? 'Messages administratifs des agences. Les demandes techniques restent dans le Support.' : 'Administrative messages and replies from agencies. Technical help requests stay in Support.',
    noIncoming: ar ? 'لا توجد رسائل واردة حالياً' : fr ? 'Aucun message reçu pour le moment' : 'No incoming messages yet',
    noIncomingHint: ar ? 'ستظهر هنا الرسائل التي ترسلها الوكالات إلى إدارة IBONDA.' : fr ? 'Les messages envoyés par les agences apparaîtront ici.' : 'Messages sent by agencies will appear here.',
    reply: ar ? 'إرسال الرد' : fr ? 'Envoyer la réponse' : 'Send reply',
    replyPlaceholder: ar ? 'اكتب ردك للوكالة...' : fr ? 'Écrivez votre réponse à l’agence...' : 'Write a reply to the agency...',
    unread: ar ? 'غير مقروءة' : fr ? 'Non lus' : 'Unread',
    agency: ar ? 'الوكالة' : fr ? 'Agence' : 'Agency',
    you: ar ? 'أنت' : fr ? 'Vous' : 'You',
    incomingDemoNote: ar ? 'تنبيه: هذا الصندوق حالياً تجريبي ومحفوظ محلياً في لوحة الإدارة. الرسائل الحقيقية من حسابات الوكالات والردود المشتركة تحتاج ربطاً بقاعدة بيانات Supabase ولوحة الوكالة.' : fr ? 'Info : cette boîte est actuellement une démonstration locale. Les messages réels entre agences et administration nécessitent Supabase et l’intégration du tableau de bord agence.' : 'Note: this inbox is currently a local demo. Real messages between agency accounts and admin require Supabase and agency-dashboard integration.',
    drafts: ar ? 'المسودات' : fr ? 'Brouillons' : 'Drafts',
    scheduled: ar ? 'مجدولة' : fr ? 'Programmées' : 'Scheduled',
    archive: ar ? 'الأرشيف' : fr ? 'Archives' : 'Archive',
    search: ar ? 'ابحث بعنوان الإشعار...' : fr ? 'Rechercher une notification...' : 'Search notifications...',
    allTypes: ar ? 'جميع الأنواع' : fr ? 'Tous les types' : 'All types',
    allPriorities: ar ? 'كل مستويات الأهمية' : fr ? 'Toutes les priorités' : 'All priorities',
    total: ar ? 'إجمالي الإشعارات' : fr ? 'Total notifications' : 'Total notifications',
    sent: ar ? 'إشعارات صادرة' : fr ? 'Notifications envoyées' : 'Outgoing notifications',
    unreadIncoming: ar ? 'رسائل واردة غير مقروءة' : fr ? 'Messages reçus non lus' : 'Unread incoming messages',
    scheduledCount: ar ? 'الإشعارات المجدولة' : fr ? 'Notifications programmées' : 'Scheduled',
    draftCount: ar ? 'المسودات' : fr ? 'Brouillons' : 'Drafts',
    empty: ar ? 'لا توجد إشعارات في هذا القسم' : fr ? 'Aucune notification dans cette section' : 'No notifications in this section',
    emptyHint: ar ? 'أنشئ إشعارك الأول لإبلاغ الوكالات بالتحديثات والتنبيهات.' : fr ? 'Créez votre première notification pour informer les agences.' : 'Create your first notification to keep agencies informed.',
    composeTitle: ar ? 'إنشاء إشعار جديد' : fr ? 'Nouvelle notification' : 'Create a notification',
    title: ar ? 'عنوان الإشعار' : fr ? 'Titre de la notification' : 'Notification title',
    content: ar ? 'محتوى الإشعار' : fr ? 'Contenu' : 'Message content',
    recipients: ar ? 'المستلمون' : fr ? 'Destinataires' : 'Recipients',
    allAgencies: ar ? 'جميع الوكالات' : fr ? 'Toutes les agences' : 'All agencies',
    oneAgency: ar ? 'وكالة محددة' : fr ? 'Une agence' : 'Specific agency',
    type: ar ? 'نوع الإشعار' : fr ? 'Type' : 'Notification type',
    priority: ar ? 'مستوى الأهمية' : fr ? 'Priorité' : 'Priority',
    normal: ar ? 'عادي' : fr ? 'Normale' : 'Normal',
    important: ar ? 'مهم' : fr ? 'Important' : 'Important',
    urgent: ar ? 'عاجل' : fr ? 'Urgent' : 'Urgent',
    schedule: ar ? 'موعد الإرسال' : fr ? 'Date et heure d’envoi' : 'Send schedule',
    scheduleFixed: ar ? 'تاريخ محدد' : fr ? 'Date précise' : 'Specific date',
    scheduleDue: ar ? 'حسب موعد انتهاء الاشتراك' : fr ? 'Selon la date de fin d’abonnement' : 'Based on subscription end date',
    plan: ar ? 'الباقة المرتبطة' : fr ? 'Forfait concerné' : 'Subscription plan',
    daysBefore: ar ? 'الإرسال قبل موعد الأداء' : fr ? 'Envoyer avant l’échéance' : 'Send before due date',
    days: ar ? 'أيام' : fr ? 'jours' : 'days',
    dueDate: ar ? 'تاريخ انتهاء الاشتراك' : fr ? 'Fin de l’abonnement' : 'Subscription end date',
    calculatedSend: ar ? 'موعد الإرسال المحسوب' : fr ? 'Date d’envoi calculée' : 'Calculated send date',
    scheduleRule: ar ? 'سيتم ربط الإشعار بالوكالة والباقة وتاريخ انتهاء الاشتراك.' : fr ? 'La notification sera liée à l’agence, au forfait et à la date de fin.' : 'This reminder is linked to the agency, plan and subscription end date.',
    filtersTitle: ar ? 'البحث والتصفية' : fr ? 'Recherche et filtres' : 'Search & filters',
    tabsTitle: ar ? 'أقسام مركز الإشعارات' : fr ? 'Sections du centre' : 'Notification sections',
    actionLabel: ar ? 'نص زر الإجراء (اختياري)' : fr ? 'Libellé du bouton (facultatif)' : 'Action button label (optional)',
    actionUrl: ar ? 'رابط الإجراء (اختياري)' : fr ? 'Lien de l’action (facultatif)' : 'Action URL (optional)',
    expires: ar ? 'تاريخ انتهاء ظهور الإشعار (اختياري)' : fr ? 'Date d’expiration (facultatif)' : 'Expiry date (optional)',
    saveDraft: ar ? 'حفظ كمسودة' : fr ? 'Enregistrer comme brouillon' : 'Save draft',
    sendNow: ar ? 'إرسال الآن' : fr ? 'Envoyer maintenant' : 'Queue now',
    scheduleSend: ar ? 'جدولة الإرسال' : fr ? 'Programmer' : 'Schedule',
    cancel: ar ? 'إلغاء' : fr ? 'Annuler' : 'Cancel',
    edit: ar ? 'تعديل' : fr ? 'Modifier' : 'Edit',
    restore: ar ? 'استعادة' : fr ? 'Restaurer' : 'Restore',
    archiveAction: ar ? 'أرشفة' : fr ? 'Archiver' : 'Archive',
    queued: ar ? 'في قائمة الإرسال' : fr ? 'Dans la file' : 'Queued',
    draft: ar ? 'مسودة' : fr ? 'Brouillon' : 'Draft',
    scheduledStatus: ar ? 'مجدول' : fr ? 'Programmé' : 'Scheduled',
    normalType: ar ? 'إعلان عام' : fr ? 'Annonce générale' : 'General announcement',
    agencyType: ar ? 'إشعار لوكالة' : fr ? 'Notification agence' : 'Agency notice',
    subscription: ar ? 'الاشتراك' : fr ? 'Abonnement' : 'Subscription',
    payment: ar ? 'الأداء والفوترة' : fr ? 'Paiement et facturation' : 'Payment & billing',
    maintenance: ar ? 'الصيانة' : fr ? 'Maintenance' : 'Maintenance',
    update: ar ? 'تحديث وميزة جديدة' : fr ? 'Mise à jour' : 'Product update',
    admin: ar ? 'إجراء إداري' : fr ? 'Action administrative' : 'Admin action',
    inApp: ar ? 'داخل المنصة' : fr ? 'Dans la plateforme' : 'In-app',
    emailSoon: ar ? 'البريد الإلكتروني — قريباً' : fr ? 'E-mail — bientôt' : 'Email — coming soon',
    pushSoon: ar ? 'إشعارات الهاتف — قريباً' : fr ? 'Push — bientôt' : 'Push — coming soon',
    channel: ar ? 'قناة الإرسال' : fr ? 'Canal de diffusion' : 'Delivery channel',
    demoNote: ar ? 'وضع تجريبي: يتم حفظ الإشعار في لوحة الإدارة فقط. الإرسال الفعلي للوكالات وتتبع القراءة يتطلبان ربط قاعدة بيانات مشتركة وخدمة إشعارات.' : fr ? 'Mode démo : les notifications sont enregistrées dans la console. La livraison réelle et le suivi de lecture nécessitent un backend partagé.' : 'Demo mode: notifications are stored in this admin dashboard only. Real agency delivery and read receipts require a shared backend and notification provider.',
    noReadTracking: ar ? 'تتبع القراءة بعد ربط النظام' : fr ? 'Suivi de lecture après intégration' : 'Read tracking after integration',
    created: ar ? 'تاريخ الإنشاء' : fr ? 'Créée le' : 'Created',
    audience: ar ? 'الجمهور' : fr ? 'Audience' : 'Audience',
    action: ar ? 'إجراء مرفق' : fr ? 'Action associée' : 'Attached action',
    platform: ar ? 'مركز إشعارات IBONDA' : fr ? 'Centre de notifications IBONDA' : 'IBONDA notification center',
  };

  React.useEffect(() => {
    if (openCreateOnMount) {
      setShowComposer(true);
      onConsumeOpenCreate?.();
    }
  }, [openCreateOnMount, onConsumeOpenCreate]);

  const typeLabel = (type: NotificationType) => ({
    general: labels.normalType, agency_specific: labels.agencyType,
    subscription: labels.subscription, payment: labels.payment,
    maintenance: labels.maintenance, update: labels.update, admin: labels.admin
  }[type]);
  const priorityLabel = (priority?: NotificationPriority) => priority === 'urgent' ? labels.urgent : priority === 'important' ? labels.important : labels.normal;
  const formatDate = (value?: string) => value ? new Date(value).toLocaleString(ar ? 'ar-MA' : fr ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  const visibleNotifications = useMemo(() => notifications.filter(item => {
    const archived = Boolean(item.archivedAt);
    if (tab === 'system' || tab === 'incoming') return false;
    if (tab === 'archive' && !archived) return false;
    if (tab !== 'archive' && archived) return false;
    if (tab === 'drafts' && item.status !== 'draft') return false;
    if (tab === 'scheduled' && item.status !== 'scheduled_demo') return false;
    if (typeFilter !== 'all' && item.type !== typeFilter) return false;
    if (priorityFilter !== 'all' && (item.priority || 'normal') !== priorityFilter) return false;
    const title = getLocalized(item.title, lang).toLowerCase();
    return title.includes(search.toLowerCase());
  }).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [notifications, tab, typeFilter, priorityFilter, search, lang]);

  const queuedCount = notifications.filter(n => n.status === 'queued_demo' && !n.archivedAt).length;
  const now = new Date();
  const systemEvents = payments.filter(payment => payment.status === 'pending' || payment.status === 'overdue' || (payment.status !== 'paid' && payment.dueDate && new Date(`${payment.dueDate}T23:59:59`) <= new Date(now.getTime() + 7 * 86400000))).map(payment => ({ payment, agency: agencies.find(a => a.id === payment.agencyId), daysLeft: Math.ceil((new Date(`${payment.dueDate}T23:59:59`).getTime() - now.getTime()) / 86400000) })).sort((a,b) => a.daysLeft - b.daysLeft);
  const systemCount = systemEvents.length;
  const incomingMessages = conversationMessages.filter(message => message.sender === 'agency').sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const unreadIncomingCount = incomingMessages.filter(message => !message.read).length;
  const conversationAgencies = agencies.map(agency => ({ agency, messages: conversationMessages.filter(message => message.agencyId === agency.id).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) })).filter(item => item.messages.length > 0).sort((a, b) => new Date(b.messages[b.messages.length - 1].createdAt).getTime() - new Date(a.messages[a.messages.length - 1].createdAt).getTime());
  const activeConversation = conversationAgencies.find(item => item.agency.id === selectedConversationAgencyId) || conversationAgencies[0];
  const activeConversationMessages = activeConversation?.messages || [];
  const selectConversation = (agencyId: string) => { setSelectedConversationAgencyId(agencyId); markConversationRead(agencyId); };
  const scheduledCount = notifications.filter(n => n.status === 'scheduled_demo' && !n.archivedAt).length;
  const draftCount = notifications.filter(n => n.status === 'draft' && !n.archivedAt).length;

  const resetForm = () => {
    setForm({ title: '', content: '', type: 'general', recipientScope: 'all', agencyId: agencies[0]?.id || '', priority: 'normal', scheduledDate: '', actionLabel: '', actionUrl: '', expiresAt: '', targetPlanId: agencies[0]?.currentPlanId || plans[0]?.id || '', reminderDaysBefore: 3 });
    setScheduleMode('fixed');
  };
  const closeComposer = () => { setShowComposer(false); resetForm(); };
  const save = (mode: 'draft' | 'queue' | 'schedule') => {
    if (!form.title.trim() || !form.content.trim()) return;
    if (form.recipientScope === 'specific' && !form.agencyId) return;
    const selectedAgency = agencies.find(agency => agency.id === form.agencyId);
    if (mode === 'schedule' && scheduleMode === 'subscription_due' && (!selectedAgency || !form.targetPlanId)) return;
    if (mode === 'schedule' && scheduleMode === 'fixed' && !form.scheduledDate) return;
    const calculatedDueDate = selectedAgency?.subscriptionEnd ? new Date(`${selectedAgency.subscriptionEnd}T12:00:00`) : null;
    if (calculatedDueDate && scheduleMode === 'subscription_due') calculatedDueDate.setDate(calculatedDueDate.getDate() - form.reminderDaysBefore);
    const sendAt = mode === 'schedule' ? (scheduleMode === 'subscription_due' && calculatedDueDate ? calculatedDueDate.toISOString() : new Date(form.scheduledDate).toISOString()) : mode === 'queue' ? new Date().toISOString() : form.scheduledDate ? new Date(form.scheduledDate).toISOString() : REFERENCE_TODAY;
    saveNotification({
      title: form.title.trim(), content: form.content.trim(), type: form.type,
      recipientScope: form.recipientScope, agencyId: form.recipientScope === 'specific' ? form.agencyId : undefined,
      scheduledDate: sendAt, priority: form.priority, channel: 'in_app',
      actionLabel: form.actionLabel.trim() || undefined, actionUrl: form.actionUrl.trim() || undefined,
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : undefined,
      scheduleTrigger: mode === 'schedule' ? (scheduleMode === 'subscription_due' ? 'subscription_due' : 'fixed_date') : undefined,
      targetPlanId: mode === 'schedule' && scheduleMode === 'subscription_due' ? form.targetPlanId : undefined,
      reminderDaysBefore: mode === 'schedule' && scheduleMode === 'subscription_due' ? form.reminderDaysBefore : undefined
    }, mode === 'queue', mode === 'schedule');
    closeComposer();
  };

  const tabButton = (key: ViewTab, label: string, count?: number) => (
    <button key={key} onClick={() => setTab(key)} className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${tab === key ? 'bg-[#173B30] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}>
      {label}{typeof count === 'number' && <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === key ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'}`}>{count}</span>}
    </button>
  );

  return <div className="space-y-5 pb-8">
    <section className="rounded-[26px] border border-[#DCEBE2] bg-gradient-to-br from-[#EFF8F2] via-white to-[#F2F6FF] p-5 shadow-[0_12px_35px_rgba(25,70,49,0.06)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#1D684D] shadow-sm ring-1 ring-[#D8E9DE]"><BellRing className="h-5 w-5"/></div>
          <div><p className="text-xs font-bold uppercase tracking-wider text-[#2B7657]">{labels.platform}</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">{t.notifications.title}</h1><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{labels.subtitle}</p></div>
        </div>
        <button onClick={() => setShowComposer(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#174B38] to-[#237451] px-4 text-sm font-bold text-white shadow-md shadow-[#174B38]/15 transition hover:-translate-y-0.5 hover:shadow-lg"><Plus className="h-4 w-4"/>{labels.create}</button>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-5">
        {[
          { label: labels.total, value: notifications.filter(n => !n.archivedAt).length, icon: Layers3, tint: 'bg-[#E8E2FF] text-[#7056C8]', surface: 'border-[#E5DDFD] bg-gradient-to-br from-[#F7F4FF] to-[#EEE9FF]' },
          { label: labels.sent, value: queuedCount, icon: Send, tint: 'bg-[#D9F3E5] text-[#168253]', surface: 'border-[#D3EBDD] bg-gradient-to-br from-[#F0FBF4] to-[#E2F6E9]' },
          { label: labels.unreadIncoming, value: unreadIncomingCount, icon: Inbox, tint: 'bg-[#DCEBFF] text-[#3476C5]', surface: 'border-[#D9E8FC] bg-gradient-to-br from-[#F1F7FF] to-[#E5F0FF]' },
          { label: labels.scheduledCount, value: scheduledCount, icon: CalendarClock, tint: 'bg-[#DCEBFF] text-[#3476C5]', surface: 'border-[#D9E8FC] bg-gradient-to-br from-[#F1F7FF] to-[#E5F0FF]' },
          { label: labels.draftCount, value: draftCount, icon: FileText, tint: 'bg-[#FFE8D5] text-[#C36B2C]', surface: 'border-[#F8E2CF] bg-gradient-to-br from-[#FFF8F1] to-[#FCEBDD]' }
        ].map((stat) => <div key={stat.label} className={`rounded-2xl border p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${stat.surface}`}><div className="flex items-center justify-between gap-2"><p className="text-xs font-extrabold leading-5 text-slate-800">{stat.label}</p><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.tint}`}><stat.icon className="h-4 w-4"/></span></div><p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900">{stat.value}</p></div>)}
      </div>
    </section>

    <div className="rounded-2xl border border-[#E3ECE7] bg-white/90 p-3 shadow-[0_8px_24px_rgba(20,55,39,0.04)] sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1"><div><h2 className="text-base font-extrabold text-slate-900">{tab === 'incoming' ? labels.incomingHeading : tab === 'system' ? labels.systemHeading : tab === 'all' ? labels.allHeading : labels.outgoingHeading}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{tab === 'incoming' ? labels.incomingHint : tab === 'system' ? labels.systemHint : tab === 'all' ? labels.subtitle : labels.outgoingHint}</p></div><span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">{tab === 'incoming' ? `${incomingMessages.length} ${ar ? 'رسالة' : fr ? 'messages' : 'messages'}` : tab === 'system' ? `${systemCount} ${ar ? 'تنبيه' : fr ? 'alertes' : 'alerts'}` : `${notifications.filter(n => !n.archivedAt).length} ${ar ? 'إشعار' : fr ? 'notifications' : 'notifications'}`}</span></div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full"><p className="mb-2 px-1 text-[11px] font-extrabold text-slate-700">{labels.tabsTitle}</p><div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-50 p-1">{tabButton('all', labels.all, notifications.filter(n => !n.archivedAt).length + incomingMessages.length + systemCount)}{tabButton('incoming', labels.incoming, unreadIncomingCount)}{tabButton('outgoing', labels.outgoing, queuedCount)}{tabButton('system', labels.system, systemCount)}{tabButton('drafts', labels.drafts, draftCount)}{tabButton('scheduled', labels.scheduled, scheduledCount)}{tabButton('archive', labels.archive)}</div></div>
        {tab !== 'incoming' && tab !== 'system' && tab !== 'all' && <div className="w-full sm:w-auto"><p className="mb-2 px-1 text-[11px] font-extrabold text-slate-700">{labels.filtersTitle}</p><div className="flex w-full flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 sm:w-56"><Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input value={search} onChange={e => setSearch(e.target.value)} placeholder={labels.search} className="h-10 w-full rounded-xl border border-slate-200 bg-white ps-9 pe-3 text-xs outline-none transition focus:border-[#76A88D] focus:ring-2 focus:ring-[#76A88D]/15"/></div>
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none"><option value="all">{labels.allTypes}</option>{(['general','agency_specific','subscription','payment','maintenance','update','admin'] as NotificationType[]).map(type => <option key={type} value={type}>{typeLabel(type)}</option>)}</select>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none"><option value="all">{labels.allPriorities}</option><option value="normal">{labels.normal}</option><option value="important">{labels.important}</option><option value="urgent">{labels.urgent}</option></select>
        </div></div>}
      </div>
    </div>

    {tab === 'all' && <div className="space-y-3">
      {incomingMessages.length > 0 && <section className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4"><div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-extrabold text-slate-900">{labels.incomingHeading}</h3><span className="rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-bold text-blue-700">{unreadIncomingCount} {labels.unread}</span></div><div className="space-y-2">{incomingMessages.slice(0,3).map(message => { const agency = agencies.find(a => a.id === message.agencyId); return <button key={message.id} onClick={() => { selectConversation(message.agencyId); setTab('incoming'); }} className="flex w-full items-center justify-between gap-3 rounded-xl border border-blue-100 bg-white px-3 py-3 text-start hover:bg-blue-50"><span className="min-w-0"><span className="block truncate text-xs font-extrabold text-slate-800">{agency ? getLocalized(agency.name,lang) : labels.agency}</span><span className="mt-1 block truncate text-xs text-slate-500">{message.content}</span></span><span className="shrink-0 text-[10px] text-slate-400">{formatDate(message.createdAt)}</span></button>; })}</div></section>}
      {systemEvents.length > 0 && <section className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4"><div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-extrabold text-slate-900">{labels.systemHeading}</h3><span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800">{systemCount}</span></div><div className="space-y-2">{systemEvents.slice(0,3).map(({payment,agency,daysLeft}) => <div key={payment.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-100 bg-white px-3 py-3"><span className="min-w-0"><span className="block truncate text-xs font-extrabold text-slate-800">{agency ? getLocalized(agency.name,lang) : labels.agency} · {payment.transactionRef}</span><span className="mt-1 block text-xs text-slate-500">{payment.status === 'overdue' || daysLeft < 0 ? (ar ? 'أداء متأخر' : fr ? 'Paiement en retard' : 'Overdue payment') : (ar ? 'موعد أداء قريب' : fr ? 'Échéance proche' : 'Payment due soon')}</span></span><span className="shrink-0 text-[10px] font-bold text-amber-800">{formatDate(payment.dueDate)}</span></div>)}</div></section>}
    </div>}
    {tab === 'system' ? <div className="space-y-3">{systemEvents.length === 0 ? <div className="rounded-2xl border border-dashed border-[#C9DDD0] bg-white px-5 py-14 text-center"><Bell className="mx-auto h-8 w-8 text-slate-300"/><p className="mt-3 text-sm font-bold text-slate-700">{labels.empty}</p><p className="mt-1 text-xs text-slate-500">{labels.systemHint}</p></div> : systemEvents.map(({payment,agency,daysLeft}) => <article key={payment.id} className={`rounded-2xl border border-slate-200 border-s-4 p-4 shadow-sm ${payment.status === 'overdue' || daysLeft < 0 ? 'border-s-rose-400 bg-rose-50/50' : 'border-s-amber-400 bg-amber-50/50'}`}><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-start gap-3"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${payment.status === 'overdue' || daysLeft < 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}><AlertTriangle className="h-5 w-5"/></span><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-extrabold text-slate-900">{payment.status === 'overdue' || daysLeft < 0 ? (ar ? 'أداء متأخر' : fr ? 'Paiement en retard' : 'Overdue payment') : (ar ? 'موعد أداء قريب' : fr ? 'Échéance proche' : 'Payment due soon')}</h3><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${payment.status === 'overdue' || daysLeft < 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>{payment.status === 'overdue' || daysLeft < 0 ? (ar ? 'متأخر' : fr ? 'En retard' : 'Overdue') : (ar ? 'قريب' : fr ? 'Bientôt' : 'Upcoming')}</span></div><p className="mt-1 text-xs text-slate-600">{agency ? getLocalized(agency.name,lang) : '—'} · {payment.transactionRef}</p><p className="mt-1 text-xs text-slate-500">{ar ? 'تاريخ الاستحقاق:' : fr ? 'Échéance :' : 'Due date:'} {formatDate(payment.dueDate)}</p></div></div><div className="text-end"><p className="text-lg font-extrabold tabular-nums text-slate-900">{payment.amount.toLocaleString(ar ? 'ar-MA' : 'fr-FR')} {lang === 'ar' || lang === 'fr' ? 'د.م.' : 'MAD'}</p><p className="text-[10px] font-semibold text-slate-500">{daysLeft < 0 ? `${Math.abs(daysLeft)} ${ar ? 'يوم تأخير' : fr ? 'jours de retard' : 'days overdue'}` : `${daysLeft} ${ar ? 'أيام متبقية' : fr ? 'jours restants' : 'days left'}`}</p></div></div></article>)}</div> : tab === 'incoming' ? <section className="grid min-h-[430px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-[minmax(220px,0.85fr)_minmax(0,1.6fr)]">
      <div className="border-b border-slate-100 md:border-b-0 md:border-e"><div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3"><h3 className="text-sm font-extrabold text-slate-900">{ar ? 'قائمة الوكالات' : fr ? 'Liste des agences' : 'Agency inbox'}</h3><p className="mt-1 text-[11px] font-medium text-slate-500">{ar ? 'اختر وكالة لعرض المحادثة' : fr ? 'Choisissez une agence' : 'Select an agency to view messages'}</p></div>
        {conversationAgencies.length === 0 ? <div className="px-4 py-12 text-center"><Inbox className="mx-auto h-8 w-8 text-slate-300"/><p className="mt-3 text-sm font-bold text-slate-700">{labels.noIncoming}</p><p className="mt-1 text-xs leading-5 text-slate-500">{labels.noIncomingHint}</p></div> : <div className="max-h-[480px] divide-y divide-slate-100 overflow-y-auto">{conversationAgencies.map(({agency,messages}) => { const last = messages[messages.length - 1]; const unread = messages.filter(message => message.sender === 'agency' && !message.read).length; return <button key={agency.id} onClick={() => selectConversation(agency.id)} className={`w-full px-4 py-3 text-start transition hover:bg-emerald-50/60 ${activeConversation?.agency.id === agency.id ? 'bg-emerald-50 ring-inset ring-2 ring-emerald-100' : 'bg-white'}`}><div className="flex items-start justify-between gap-2"><span className="truncate text-sm font-extrabold text-slate-900">{getLocalized(agency.name,lang)}</span>{unread > 0 && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">{unread}</span>}</div><p className="mt-1 truncate text-xs text-slate-600">{last.sender === 'admin' ? `${labels.you}: ` : ''}{last.content}</p><p className="mt-1 text-[10px] font-medium text-slate-400">{formatDate(last.createdAt)}</p></button>;})}</div>}
      </div>
      <div className="flex min-h-[430px] min-w-0 flex-col"><div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3"><div className="flex min-w-0 items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><MessageCircle className="h-5 w-5"/></div><div className="min-w-0"><h3 className="truncate text-sm font-extrabold text-slate-900">{activeConversation ? getLocalized(activeConversation.agency.name,lang) : labels.incomingHeading}</h3><p className="mt-0.5 text-[11px] font-medium text-slate-500">{activeConversation ? labels.agency : labels.noIncoming}</p></div></div>{activeConversation && <span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700">{activeConversationMessages.length} {ar ? 'رسائل' : fr ? 'messages' : 'messages'}</span>}</div>
        <div className="flex-1 space-y-3 overflow-y-auto bg-[#F7FAF8] p-4">{activeConversationMessages.length === 0 ? <div className="flex h-full min-h-48 flex-col items-center justify-center text-center"><MessageCircle className="h-8 w-8 text-slate-300"/><p className="mt-3 text-sm font-bold text-slate-700">{labels.noIncoming}</p></div> : activeConversationMessages.map(message => <div key={message.id} className={`flex ${message.sender === 'admin' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-sm ${message.sender === 'admin' ? 'rounded-ee-md bg-[#DDF5E5] text-slate-800' : 'rounded-es-md border border-slate-200 bg-white text-slate-800'}`}><p className="mb-1 text-[10px] font-extrabold text-slate-500">{message.sender === 'admin' ? labels.you : getLocalized(activeConversation?.agency.name || {ar:'',fr:'',en:''},lang)}</p><p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p><p className="mt-1 text-end text-[10px] text-slate-400">{formatDate(message.createdAt)}</p></div></div>)}</div>
        <form onSubmit={event => { event.preventDefault(); if (activeConversation && replyDraft.trim()) { sendConversationMessage(activeConversation.agency.id, replyDraft); setReplyDraft(''); } }} className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"><input value={replyDraft} onChange={event => setReplyDraft(event.target.value)} disabled={!activeConversation} placeholder={labels.replyPlaceholder} className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-emerald-400 disabled:bg-slate-50"/><button type="submit" disabled={!activeConversation || !replyDraft.trim()} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#173B30] px-4 text-xs font-bold text-white transition hover:bg-[#245642] disabled:cursor-not-allowed disabled:opacity-40"><Send className="h-4 w-4"/><span className="hidden sm:inline">{labels.reply}</span></button></form>
      </div>
    </section> : <div className="space-y-3">
      {visibleNotifications.length === 0 ? <div className="rounded-2xl border border-dashed border-[#C9DDD0] bg-gradient-to-br from-[#F5FAF6] to-white px-5 py-16 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Bell className="h-5 w-5"/></div><p className="mt-3 text-sm font-bold text-slate-700">{labels.empty}</p><p className="mt-1 text-xs text-slate-500">{labels.emptyHint}</p></div> : visibleNotifications.map(item => {
        const agency = agencies.find(a => a.id === item.agencyId);
        const isArchived = Boolean(item.archivedAt);
        const status = item.status === 'draft' ? labels.draft : item.status === 'scheduled_demo' ? labels.scheduledStatus : labels.queued;
        const priority = item.priority || 'normal';
        const accent = item.type === 'maintenance' ? 'border-s-rose-400 from-[#FFF8F8] to-white' : item.type === 'payment' || item.type === 'subscription' ? 'border-s-amber-400 from-[#FFFBF4] to-white' : item.type === 'update' ? 'border-sky-400 from-[#F5FAFF] to-white' : 'border-emerald-400 from-[#F4FBF6] to-white';
        return <article key={item.id} className={`rounded-2xl border border-slate-200 border-s-4 bg-gradient-to-r p-4 shadow-[0_6px_22px_rgba(24,55,39,0.045)] transition duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-5 ${accent}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.type === 'maintenance' ? 'bg-rose-50 text-rose-600' : item.type === 'payment' || item.type === 'subscription' ? 'bg-amber-50 text-amber-700' : item.type === 'update' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>
                {item.type === 'maintenance' ? <ShieldAlert className="h-5 w-5"/> : item.type === 'payment' || item.type === 'subscription' ? <AlertTriangle className="h-5 w-5"/> : item.type === 'update' ? <Megaphone className="h-5 w-5"/> : <Info className="h-5 w-5"/>}
              </div>
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-extrabold text-slate-900">{getLocalized(item.title,lang)}</h2><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${item.status === 'draft' ? 'bg-amber-50 text-amber-700' : item.status === 'scheduled_demo' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>{status}</span><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${priority === 'urgent' ? 'bg-rose-50 text-rose-700' : priority === 'important' ? 'bg-orange-50 text-orange-700' : 'bg-slate-100 text-slate-600'}`}>{priorityLabel(priority)}</span></div><div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500"><span>{typeLabel(item.type)}</span><span>•</span><span className="inline-flex items-center gap-1"><Users className="h-3 w-3"/>{item.recipientScope === 'all' ? labels.allAgencies : agency ? getLocalized(agency.name,lang) : labels.oneAgency}</span><span>•</span><span>{formatDate(item.dispatchedAt || item.scheduledDate || item.createdAt)}</span></div></div>
            </div>
            <div className="flex items-center gap-1 self-start">
              {isArchived ? <button onClick={() => archiveNotification(item.id,false)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"><ArchiveRestore className="h-3.5 w-3.5"/>{labels.restore}</button> : <button onClick={() => archiveNotification(item.id,true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Archive className="h-3.5 w-3.5"/>{labels.archiveAction}</button>}
            </div>
          </div>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{getLocalized(item.content,lang)}</p>
          {item.scheduleTrigger === 'subscription_due' && <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-violet-100 bg-violet-50/70 px-3 py-2 text-[11px] font-semibold text-violet-800"><CalendarClock className="h-3.5 w-3.5"/><span>{ar ? 'تذكير مرتبط بالاشتراك' : fr ? 'Rappel lié à l’abonnement' : 'Subscription-based reminder'}</span><span>•</span><span>{getLocalized(plans.find(p => p.id === item.targetPlanId)?.name || {ar:'',fr:'',en:''},lang)}</span><span>•</span><span>{item.reminderDaysBefore ?? 0} {labels.days} {ar ? 'قبل الانتهاء' : fr ? 'avant échéance' : 'before expiry'}</span></div>}
          {(item.actionLabel || item.expiresAt) && <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-[11px] text-slate-500">{item.actionLabel && <span className="inline-flex items-center gap-1.5 font-semibold text-[#24664B]">{item.actionLabel}{item.actionUrl && <ExternalLink className="h-3 w-3"/>}</span>}{item.expiresAt && <span>{ar ? 'ينتهي:' : fr ? 'Expire :' : 'Expires:'} {formatDate(item.expiresAt)}</span>}</div>}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3"><span className="inline-flex items-center gap-1.5 text-[10px] text-slate-400"><Eye className="h-3.5 w-3.5"/>{labels.noReadTracking}</span><span className="inline-flex items-center gap-1.5 text-[10px] text-slate-400"><CalendarCheck className="h-3.5 w-3.5"/>{labels.created}: {formatDate(item.createdAt)}</span></div>
        </article>;
      })}
    </div>}

    <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs leading-5 text-blue-800"><Info className="mt-0.5 h-4 w-4 shrink-0"/><p>{tab === 'incoming' ? labels.incomingDemoNote : labels.demoNote}</p></div>

    {showComposer && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/45 p-3 backdrop-blur-[2px] sm:p-6">
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><p className="text-[10px] font-bold uppercase tracking-widest text-[#327557]">{labels.platform}</p><h2 className="mt-1 text-lg font-extrabold text-slate-900">{labels.composeTitle}</h2></div><button onClick={closeComposer} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5"/></button></div>
        <div className="max-h-[72vh] space-y-4 overflow-y-auto p-5 sm:p-6">
          <div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.title} *</label><input value={form.title} onChange={e => setForm({...form,title:e.target.value})} placeholder={labels.title} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#76A88D] focus:ring-2 focus:ring-[#76A88D]/15"/></div>
          <div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.content} *</label><textarea rows={4} value={form.content} onChange={e => setForm({...form,content:e.target.value})} placeholder={labels.content} className="w-full rounded-xl border border-slate-200 p-3 text-sm leading-6 outline-none focus:border-[#76A88D] focus:ring-2 focus:ring-[#76A88D]/15"/></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.type}</label><select value={form.type} onChange={e => setForm({...form,type:e.target.value as NotificationType})} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none">{(['general','agency_specific','subscription','payment','maintenance','update','admin'] as NotificationType[]).map(type => <option key={type} value={type}>{typeLabel(type)}</option>)}</select></div>
            <div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.priority}</label><select value={form.priority} onChange={e => setForm({...form,priority:e.target.value as NotificationPriority})} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none"><option value="normal">{labels.normal}</option><option value="important">{labels.important}</option><option value="urgent">{labels.urgent}</option></select></div>
          </div>
          <div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.recipients}</label><div className="grid gap-2 sm:grid-cols-2"><button type="button" onClick={() => setForm({...form,recipientScope:'all'})} className={`flex h-11 items-center gap-2 rounded-xl border px-3 text-xs font-semibold ${form.recipientScope === 'all' ? 'border-[#4D9270] bg-[#F0F7F2] text-[#245C42]' : 'border-slate-200 text-slate-600'}`}><Users className="h-4 w-4"/>{labels.allAgencies}</button><button type="button" onClick={() => setForm({...form,recipientScope:'specific'})} className={`flex h-11 items-center gap-2 rounded-xl border px-3 text-xs font-semibold ${form.recipientScope === 'specific' ? 'border-[#4D9270] bg-[#F0F7F2] text-[#245C42]' : 'border-slate-200 text-slate-600'}`}><Bell className="h-4 w-4"/>{labels.oneAgency}</button></div></div>
          {form.recipientScope === 'specific' && <div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.oneAgency}</label><select value={form.agencyId} onChange={e => setForm({...form,agencyId:e.target.value})} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none">{agencies.map(agency => <option key={agency.id} value={agency.id}>{getLocalized(agency.name,lang)}</option>)}</select></div>}
          <div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.channel}</label><div className="flex flex-wrap gap-2"><span className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#B8D7C3] bg-[#F0F7F2] px-3 text-xs font-bold text-[#286347]"><Bell className="h-3.5 w-3.5"/>{labels.inApp}</span><span className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400"><Mail className="h-3.5 w-3.5"/>{labels.emailSoon}</span><span className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400"><Smartphone className="h-3.5 w-3.5"/>{labels.pushSoon}</span></div></div>
          <div className="rounded-xl border border-slate-200 p-4"><div className="mb-3 flex items-center justify-between gap-3"><p className="text-xs font-bold text-slate-800">{labels.action}</p><button type="button" onClick={() => setForm({...form,actionLabel:'',actionUrl:''})} className="text-[10px] font-semibold text-slate-400 hover:text-slate-700">{ar ? 'مسح' : fr ? 'Effacer' : 'Clear'}</button></div><div className="grid gap-3 sm:grid-cols-2"><input value={form.actionLabel} onChange={e => setForm({...form,actionLabel:e.target.value})} placeholder={labels.actionLabel} className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#76A88D]"/><input value={form.actionUrl} onChange={e => setForm({...form,actionUrl:e.target.value})} placeholder={labels.actionUrl} className="h-10 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#76A88D]"/></div></div>
          <section className="rounded-2xl border border-[#DCEBE2] bg-gradient-to-br from-[#F1F8F3] to-white p-4"><div className="mb-3 flex items-center gap-2"><CalendarClock className="h-4 w-4 text-[#26734F]"/><div><h3 className="text-sm font-extrabold text-slate-900">{labels.schedule}</h3><p className="mt-0.5 text-[11px] text-slate-500">{ar ? 'اختر كيفاش وفاش بغيتي الإشعار يتبرمج.' : fr ? 'Choisissez comment programmer cette notification.' : 'Choose when and how this notification should be scheduled.'}</p></div></div><div className="grid gap-2 sm:grid-cols-2"><button type="button" onClick={() => setScheduleMode('fixed')} className={`rounded-xl border px-3 py-3 text-start text-xs font-bold transition ${scheduleMode === 'fixed' ? 'border-[#4D9270] bg-white text-[#245C42] shadow-sm' : 'border-slate-200 bg-white/70 text-slate-600'}`}>{labels.scheduleFixed}<span className="mt-1 block text-[10px] font-medium opacity-70">{ar ? 'إرسال مرة واحدة في وقت تختاره' : fr ? 'Envoi unique à la date choisie' : 'One-time delivery at a chosen time'}</span></button><button type="button" onClick={() => { setScheduleMode('subscription_due'); setForm(prev => ({...prev,recipientScope:'specific',type:'subscription'})); }} className={`rounded-xl border px-3 py-3 text-start text-xs font-bold transition ${scheduleMode === 'subscription_due' ? 'border-[#4D9270] bg-white text-[#245C42] shadow-sm' : 'border-slate-200 bg-white/70 text-slate-600'}`}>{labels.scheduleDue}<span className="mt-1 block text-[10px] font-medium opacity-70">{labels.scheduleRule}</span></button></div>
            {scheduleMode === 'subscription_due' ? <div className="mt-4 space-y-3"><div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.oneAgency} *</label><select value={form.agencyId} onChange={e => { const agency = agencies.find(a => a.id === e.target.value); setForm({...form,agencyId:e.target.value,targetPlanId:agency?.currentPlanId || form.targetPlanId}); }} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none">{agencies.map(agency => <option key={agency.id} value={agency.id}>{getLocalized(agency.name,lang)}</option>)}</select></div><div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.plan} *</label><select value={form.targetPlanId} onChange={e => setForm({...form,targetPlanId:e.target.value})} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none">{plans.map(plan => <option key={plan.id} value={plan.id}>{getLocalized(plan.name,lang)}</option>)}</select></div></div><div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.daysBefore}</label><select value={form.reminderDaysBefore} onChange={e => setForm({...form,reminderDaysBefore:Number(e.target.value)})} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none">{[0,1,3,5,7,14].map(days => <option key={days} value={days}>{days} {labels.days}</option>)}</select></div><div className="rounded-xl border border-[#DCEBE2] bg-white px-3 py-2"><p className="text-[10px] font-bold text-slate-500">{labels.dueDate}</p><p className="mt-1 text-sm font-extrabold text-slate-900">{formatDate(agencies.find(a => a.id === form.agencyId)?.subscriptionEnd)}</p><p className="mt-2 text-[10px] font-bold text-[#28734E]">{labels.calculatedSend}: {(() => { const a = agencies.find(x => x.id === form.agencyId); if (!a?.subscriptionEnd) return '—'; const d = new Date(`${a.subscriptionEnd}T12:00:00`); d.setDate(d.getDate()-form.reminderDaysBefore); return formatDate(d.toISOString()); })()}</p></div></div></div> : <div className="mt-4 grid gap-3 sm:grid-cols-2"><div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.schedule}</label><input type="datetime-local" value={form.scheduledDate} onChange={e => setForm({...form,scheduledDate:e.target.value})} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-[#76A88D]"/></div><div><label className="mb-1.5 block text-xs font-bold text-slate-700">{labels.expires}</label><input type="datetime-local" value={form.expiresAt} onChange={e => setForm({...form,expiresAt:e.target.value})} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-[#76A88D]"/></div></div>}
          </section>
          <p className="text-[10px] leading-5 text-slate-400">{labels.demoNote}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-6"><button onClick={closeComposer} className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100">{labels.cancel}</button><div className="flex flex-wrap justify-end gap-2"><button onClick={() => save('draft')} disabled={!form.title.trim() || !form.content.trim()} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40">{labels.saveDraft}</button><button onClick={() => save('schedule')} disabled={!form.title.trim() || !form.content.trim() || (scheduleMode === 'fixed' && !form.scheduledDate) || (scheduleMode === 'subscription_due' && (!form.agencyId || !form.targetPlanId || !agencies.find(a => a.id === form.agencyId)?.subscriptionEnd))} className="inline-flex items-center gap-1.5 rounded-xl border border-[#B9D4C3] bg-[#EFF7F1] px-3.5 py-2.5 text-xs font-bold text-[#245E43] hover:bg-[#E5F1E8] disabled:opacity-40"><CalendarClock className="h-3.5 w-3.5"/>{labels.scheduleSend}</button><button onClick={() => save('queue')} disabled={!form.title.trim() || !form.content.trim()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#173B30] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-[#245642] disabled:opacity-40"><Send className="h-3.5 w-3.5"/>{labels.sendNow}</button></div></div>
      </div>
    </div>}
  </div>;
}
