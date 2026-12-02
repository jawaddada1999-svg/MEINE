import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Edit3,
  Eye,
  Layers,
  LayoutGrid,
  Lock,
  Mail,
  MapPin,
  Palette,
  PauseCircle,
  Phone,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Users,
  XCircle,
} from 'lucide-react';
import { useIbonda } from '../../store/IbondaStore';
import { Agency, AgencyStatus, LocalizedField, PaymentStatus } from '../../types/ibonda';
import { addDaysToIso, formatCurrency, getLocalized } from '../../utils/formatters';
import { REFERENCE_TODAY } from '../../data/seedData';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { ContactActionMenu } from '../ui/ContactActionMenu';
import { agencyStatusTone, StatusLabel } from '../ui/StatusLabel';
import { PageHeader } from '../ui/PageHeader';
import { TablePagination } from '../ui/TablePagination';
import { AgencyBrandingPanel } from './AgencyBrandingPanel';

interface AgenciesViewProps {
  openAddOnMount?: boolean;
  onConsumeOpenAdd?: () => void;
}

const LOGO_COLORS = ['#12352B', '#EA580C', '#15803D', '#1B4335', '#D97706', '#1F2937'];
const PAGE_SIZE = 6;

const PACK_ACCENTS: Record<
  string,
  {
    cardSurface: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    dot: string;
    priceText: string;
  }
> = {
  plan_starter: {
    cardSurface: 'from-[#E8F6EE] via-[#D5F0E1] to-[#C1E7D2] border-2 border-[#2F855A]',
    badgeBg: 'bg-[#D1FAE5]',
    badgeText: 'text-[#14532D]',
    badgeBorder: 'border-[#2F855A]',
    dot: 'bg-[#14532D]',
    priceText: 'text-[#14532D]',
  },
  plan_pro: {
    cardSurface: 'from-[#FFF0E2] via-[#FFE1C6] to-[#FFD1AA] border-2 border-[#C65D21]',
    badgeBg: 'bg-[#FFE4C7]',
    badgeText: 'text-[#8A3B12]',
    badgeBorder: 'border-[#C65D21]',
    dot: 'bg-[#8A3B12]',
    priceText: 'text-[#1F2937]',
  },
  plan_enterprise: {
    cardSurface: 'from-[#E4EAFB] via-[#D4DDF6] to-[#C1D0ED] border-2 border-[#465B91]',
    badgeBg: 'bg-[#DFE7F8]',
    badgeText: 'text-[#30436D]',
    badgeBorder: 'border-[#465B91]',
    dot: 'bg-[#30436D]',
    priceText: 'text-[#1F2937]',
  },
};

function getPackAccent(planId: string) {
  return (
    PACK_ACCENTS[planId] || {
      cardSurface: 'from-[#B7DEC9] via-[#8AC9AA] to-[#5FB38C] border-2 border-[#12352B]',
      badgeBg: 'bg-[#E6F2EC]',
      badgeText: 'text-[#12352B]',
      badgeBorder: 'border-[#12352B]',
      dot: 'bg-[#12352B]',
      priceText: 'text-[#1F2937]',
    }
  );
}

function agencyStatusSelectClass(status: AgencyStatus): string {
  switch (status) {
    case 'active':
      return 'border-emerald-400 bg-[#DCFCE7] text-[#14532D]';
    case 'free_trial':
      return 'border-[#E3EAE5] bg-[#F5F7F5] text-[#12352B]';
    case 'pending_payment':
      return 'border-amber-400 bg-[#FEF2D6] text-[#92400E]';
    case 'expired':
    case 'cancelled':
      return 'border-red-400 bg-[#FECACA] text-[#991B1B]';
    case 'trial_rejected':
      return 'border-amber-400 bg-amber-50 text-amber-900';
    case 'suspended':
      return 'border-[#E3EAE5] bg-[#F5F7F5] text-[#1F2937]';
  }
}

export function AgenciesView({ openAddOnMount, onConsumeOpenAdd }: AgenciesViewProps) {
  const {
    agencies,
    plans,
    features,
    users,
    payments,
    activities,
    subscriptions,
    settings,
    lang,
    t,
    selectedAgencyId,
    setSelectedAgencyId,
    setActiveNav,
    addAgency,
    updateAgency,
    updateAgencyBranding,
    updateAgencyStatus,
    updatePaymentStatus,
    suspendAgency,
    activateAgency,
    cancelAgencySubscription,
    changeSubscriptionPlan,
    extendSubscription,
  } = useIbonda();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'pack_grid'>('table');
  const [currentPage, setCurrentPage] = useState(1);

  const [detailTab, setDetailTab] = useState<'overview' | 'branding'>('overview');

  const [showFormModal, setShowFormModal] = useState(Boolean(openAddOnMount));
  const [editingAgency, setEditingAgency] = useState<Agency | null>(null);
  const [previewAgency, setPreviewAgency] = useState<Agency | null>(null);

  const [confirmAction, setConfirmAction] = useState<{
    type: 'suspend' | 'cancel';
    agency: Agency;
  } | null>(null);

  const [changePlanAgency, setChangePlanAgency] = useState<Agency | null>(null);
  const [nextPlanId, setNextPlanId] = useState<string>(plans[0]?.id || '');

  const [extendAgency, setExtendAgency] = useState<Agency | null>(null);
  const [extendDays, setExtendDays] = useState<number>(30);

  const [followUpDateDraft, setFollowUpDateDraft] = useState('');
  const [followUpTimeDraft, setFollowUpTimeDraft] = useState('10:00');
  const [followUpNoteDraft, setFollowUpNoteDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState<string>('');
  const [notesAgencyId, setNotesAgencyId] = useState<string | null>(null);

  const [formState, setFormState] = useState({
    nameAr: '',
    nameFr: '',
    nameEn: '',
    logoColor: LOGO_COLORS[0],
    cityAr: '',
    cityFr: '',
    cityEn: '',
    addressAr: '',
    addressFr: '',
    addressEn: '',
    phone: '',
    email: '',
    managerNameAr: '',
    managerNameFr: '',
    managerNameEn: '',
    managerEmail: '',
    managerPhone: '',
    planId: plans[0]?.id || '',
    startDate: REFERENCE_TODAY,
    durationDays: 7,
    initialStatus: 'free_trial' as AgencyStatus,
    adminNotes: '',
    displayName: '',
    logoUrl: '',
    bannerUrl: '',
    primaryColor: '#053332',
    secondaryColor: '#DF4416',
    accentColor: '#0D7A72',
  });
  const [formError, setFormError] = useState<string>('');
  const logoUploadRef = React.useRef<HTMLInputElement | null>(null);
  const bannerUploadRef = React.useRef<HTMLInputElement | null>(null);

  const readBrandImage = (file: File, setter: (value: string) => void) => {
    if (!file.type.startsWith('image/')) {
      setFormError(lang === 'ar' ? 'المرجو اختيار ملف صورة.' : lang === 'fr' ? 'Veuillez choisir un fichier image.' : 'Please choose an image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFormError(lang === 'ar' ? 'حجم الصورة خاصو ما يفوتش 2MB.' : lang === 'fr' ? 'La taille de l’image ne doit pas dépasser 2 Mo.' : 'Image size must not exceed 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  React.useEffect(() => {
    if (openAddOnMount) {
      openCreateModal();
      onConsumeOpenAdd?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openAddOnMount]);

  const cities = useMemo(
    () => Array.from(new Set(agencies.map((a) => getLocalized(a.city, lang)).filter(Boolean))).sort(),
    [agencies, lang]
  );

  const filteredAgencies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agencies.filter((a) => {
      const aName = getLocalized(a.name, lang);
      const aManager = getLocalized(a.managerName, lang);
      const aCity = getLocalized(a.city, lang);
      const matchesQ =
        !q ||
        aName.toLowerCase().includes(q) ||
        aManager.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        aCity.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      const matchesPlan = planFilter === 'all' || a.currentPlanId === planFilter;
      const matchesCity = cityFilter === 'all' || aCity === cityFilter;
      return matchesQ && matchesStatus && matchesPlan && matchesCity;
    });
  }, [agencies, search, statusFilter, planFilter, cityFilter, lang]);

  const packCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of plans) map[p.id] = 0;
    for (const a of agencies) {
      map[a.currentPlanId] = (map[a.currentPlanId] || 0) + 1;
    }
    return map;
  }, [agencies, plans]);

  const paginatedAgencies = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredAgencies.slice(start, start + PAGE_SIZE);
  }, [filteredAgencies, currentPage]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, planFilter, cityFilter]);

  const selectedAgency = useMemo(
    () => agencies.find((a) => a.id === selectedAgencyId) || null,
    [agencies, selectedAgencyId]
  );

  React.useEffect(() => {
    if (selectedAgency && notesAgencyId !== selectedAgency.id) {
      setNotesDraft(getLocalized(selectedAgency.adminNotes, lang));
      setNotesAgencyId(selectedAgency.id);
    } else if (selectedAgency) {
      setNotesDraft(getLocalized(selectedAgency.adminNotes, lang));
    }
  }, [selectedAgency, notesAgencyId, lang]);

  const mergeLocalized = (existing: LocalizedField | undefined, next: string): LocalizedField => {
    if (existing && typeof existing === 'object') {
      return { ...existing, [lang]: next };
    }
    const base = typeof existing === 'string' ? existing : next;
    return {
      ar: lang === 'ar' ? next : base || next,
      fr: lang === 'fr' ? next : base || next,
      en: lang === 'en' ? next : base || next,
    };
  };

  const buildLocalizedTriple = (
    arVal: string,
    frVal: string,
    enVal: string
  ): LocalizedField => {
    const fallback =
      (lang === 'ar' ? arVal.trim() : lang === 'fr' ? frVal.trim() : enVal.trim()) ||
      arVal.trim() ||
      frVal.trim() ||
      enVal.trim();
    return {
      ar: arVal.trim() || fallback,
      fr: frVal.trim() || fallback,
      en: enVal.trim() || fallback,
    };
  };

  const readFieldLang = (field: LocalizedField | undefined, l: 'ar' | 'fr' | 'en'): string => {
    if (!field) return '';
    if (typeof field === 'string') return field;
    return field[l] || '';
  };

  const openCreateModal = () => {
    setEditingAgency(null);
    setFormError('');
    setFormState({
      nameAr: '',
      nameFr: '',
      nameEn: '',
      logoColor: LOGO_COLORS[0],
      cityAr: '',
      cityFr: '',
      cityEn: '',
      addressAr: '',
      addressFr: '',
      addressEn: '',
      phone: '',
      email: '',
      managerNameAr: '',
      managerNameFr: '',
      managerNameEn: '',
      managerEmail: '',
      managerPhone: '',
      planId: plans.find((p) => p.active)?.id || plans[0]?.id || '',
      startDate: REFERENCE_TODAY,
      durationDays: settings.trialDurationDays,
      initialStatus: 'free_trial',
      adminNotes: '',
      displayName: '',
      logoUrl: '',
      bannerUrl: '',
      primaryColor: '#053332',
      secondaryColor: '#DF4416',
      accentColor: '#0D7A72',
    });
    setShowFormModal(true);
  };

  const openEditModal = (agency: Agency) => {
    setEditingAgency(agency);
    setFormError('');
    setFormState({
      nameAr: readFieldLang(agency.name, 'ar'),
      nameFr: readFieldLang(agency.name, 'fr'),
      nameEn: readFieldLang(agency.name, 'en'),
      logoColor: agency.logoColor,
      cityAr: readFieldLang(agency.city, 'ar'),
      cityFr: readFieldLang(agency.city, 'fr'),
      cityEn: readFieldLang(agency.city, 'en'),
      addressAr: readFieldLang(agency.address, 'ar'),
      addressFr: readFieldLang(agency.address, 'fr'),
      addressEn: readFieldLang(agency.address, 'en'),
      phone: agency.phone,
      email: agency.email,
      managerNameAr: readFieldLang(agency.managerName, 'ar'),
      managerNameFr: readFieldLang(agency.managerName, 'fr'),
      managerNameEn: readFieldLang(agency.managerName, 'en'),
      managerEmail: agency.managerEmail,
      managerPhone: agency.managerPhone,
      planId: agency.currentPlanId,
      startDate: agency.subscriptionStart,
      durationDays: 30,
      initialStatus: agency.status,
      adminNotes: getLocalized(agency.adminNotes, lang),
      displayName: getLocalized(agency.branding?.displayName || agency.name, lang),
      logoUrl: agency.branding?.logoUrl || '',
      bannerUrl: agency.branding?.bannerUrl || '',
      primaryColor: agency.branding?.primaryColor || agency.logoColor || '#053332',
      secondaryColor: agency.branding?.secondaryColor || '#DF4416',
      accentColor: agency.branding?.accentColor || '#0D7A72',
    });
    setShowFormModal(true);
  };

  const computedEndDate = addDaysToIso(
    formState.startDate,
    formState.initialStatus === 'free_trial' ? settings.trialDurationDays : formState.durationDays
  );

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const anyName = formState.nameAr.trim() || formState.nameFr.trim() || formState.nameEn.trim();
    const anyCity = formState.cityAr.trim() || formState.cityFr.trim() || formState.cityEn.trim();
    const anyManager =
      formState.managerNameAr.trim() ||
      formState.managerNameFr.trim() ||
      formState.managerNameEn.trim();

    if (!anyName || !anyCity || !formState.phone.trim()) {
      setFormError(t.common.requiredField);
      return;
    }
    if (!emailRegex.test(formState.email.trim()) || !emailRegex.test(formState.managerEmail.trim())) {
      setFormError(t.common.invalidEmail);
      return;
    }
    if (!anyManager || !formState.managerPhone.trim()) {
      setFormError(t.common.requiredField);
      return;
    }

    if (editingAgency) {
      updateAgency(editingAgency.id, {
        name: buildLocalizedTriple(formState.nameAr, formState.nameFr, formState.nameEn),
        logoColor: formState.logoColor,
        city: buildLocalizedTriple(formState.cityAr, formState.cityFr, formState.cityEn),
        address: buildLocalizedTriple(formState.addressAr, formState.addressFr, formState.addressEn),
        phone: formState.phone.trim(),
        email: formState.email.trim(),
        managerName: buildLocalizedTriple(
          formState.managerNameAr,
          formState.managerNameFr,
          formState.managerNameEn
        ),
        managerEmail: formState.managerEmail.trim(),
        managerPhone: formState.managerPhone.trim(),
        adminNotes: mergeLocalized(editingAgency.adminNotes, formState.adminNotes.trim()),
      });
      updateAgencyBranding(editingAgency.id, {
        displayName: {
          ar: lang === 'ar' ? formState.displayName.trim() : getLocalized(editingAgency.branding?.displayName || editingAgency.name, 'ar'),
          fr: lang === 'fr' ? formState.displayName.trim() : getLocalized(editingAgency.branding?.displayName || editingAgency.name, 'fr'),
          en: lang === 'en' ? formState.displayName.trim() : getLocalized(editingAgency.branding?.displayName || editingAgency.name, 'en'),
        },
        logoUrl: formState.logoUrl || undefined,
        bannerUrl: formState.bannerUrl || undefined,
        primaryColor: formState.primaryColor,
        secondaryColor: formState.secondaryColor,
        accentColor: formState.accentColor,
      });
      setShowFormModal(false);
    } else {
      const res = addAgency({
        name: anyName,
        nameAr: formState.nameAr.trim(),
        nameFr: formState.nameFr.trim(),
        nameEn: formState.nameEn.trim(),
        logoColor: formState.logoColor,
        city: anyCity,
        cityAr: formState.cityAr.trim(),
        cityFr: formState.cityFr.trim(),
        cityEn: formState.cityEn.trim(),
        address:
          formState.addressAr.trim() || formState.addressFr.trim() || formState.addressEn.trim(),
        addressAr: formState.addressAr.trim(),
        addressFr: formState.addressFr.trim(),
        addressEn: formState.addressEn.trim(),
        phone: formState.phone.trim(),
        email: formState.email.trim(),
        managerName: anyManager,
        managerNameAr: formState.managerNameAr.trim(),
        managerNameFr: formState.managerNameFr.trim(),
        managerNameEn: formState.managerNameEn.trim(),
        managerEmail: formState.managerEmail.trim(),
        managerPhone: formState.managerPhone.trim(),
        planId: formState.planId,
        startDate: formState.startDate,
        durationDays: formState.durationDays,
        initialStatus: formState.initialStatus,
        adminNotes: formState.adminNotes.trim(),
        branding: {
          displayName: {
            ar: formState.displayName.trim() || formState.nameAr.trim() || anyName,
            fr: formState.displayName.trim() || formState.nameFr.trim() || anyName,
            en: formState.displayName.trim() || formState.nameEn.trim() || anyName,
          },
          logoUrl: formState.logoUrl || undefined,
          bannerUrl: formState.bannerUrl || undefined,
          primaryColor: formState.primaryColor,
          secondaryColor: formState.secondaryColor,
          accentColor: formState.accentColor,
        },
      });
      if (!res.ok) {
        setFormError(res.error || t.common.requiredField);
        return;
      }
      setShowFormModal(false);
    }
  };

  const renderAgencyAvatar = (agency: Agency, sizeClass = 'h-9 w-9 text-xs') => {
    const customLogo = agency.branding?.logoUrl;
    const bg = agency.branding?.primaryColor || agency.logoColor || '#12352B';
    const agencyName = getLocalized(agency.name, lang);
    const initials = getLocalized(agency.logoInitials, lang);
    if (customLogo) {
      return (
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E3EAE5] bg-white ${sizeClass}`}
        >
          <img src={customLogo} alt={agencyName} className="h-full w-full object-contain p-0.5" />
        </div>
      );
    }
    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-lg font-bold text-white ${sizeClass}`}
        style={{ backgroundColor: bg }}
      >
        {initials}
      </div>
    );
  };

  if (selectedAgency) {
    const plan = plans.find((p) => p.id === selectedAgency.currentPlanId);
    const agencyUsers = users.filter((u) => u.agencyId === selectedAgency.id);
    const agencyPayments = payments.filter((p) => p.agencyId === selectedAgency.id);
    const agencyActs = activities.filter((a) => a.agencyId === selectedAgency.id);
    const statusStyle = agencyStatusTone(selectedAgency.status);
    const selectedName = getLocalized(selectedAgency.name, lang);
    const selectedCity = getLocalized(selectedAgency.city, lang);

    return (
      <div className="space-y-6">
        {/* Top Back & Actions Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setDetailTab('overview');
                setSelectedAgencyId(null);
              }}
              className="ibonda-btn-secondary"
            >
              {lang === 'ar' ? (
                <ArrowRight className="h-3.5 w-3.5 text-[#EA580C]" />
              ) : (
                <ArrowLeft className="h-3.5 w-3.5 text-[#EA580C]" />
              )}
              {t.common.backToList}
            </button>
            <div className="flex items-center gap-3">
              {renderAgencyAvatar(selectedAgency, 'h-11 w-11 text-sm')}
              <div>
                <h1 className="text-lg font-extrabold text-[#1F2937]">{selectedName}</h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#374151]">
                  <span className="font-semibold text-[#12352B]">{selectedCity}</span>
                  <span aria-hidden="true">·</span>
                  <StatusLabel
                    tone={statusStyle.tone}
                    icon={statusStyle.icon}
                    label={t.agencyStatus[selectedAgency.status]}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ContactActionMenu
              phone={selectedAgency.phone}
              secondaryPhone={selectedAgency.managerPhone}
              contactName={getLocalized(selectedAgency.managerName, lang)}
            />
            <button
              type="button"
              onClick={() => setPreviewAgency(selectedAgency)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3EAE5] bg-[#F5F7F5] px-3 py-2 text-xs font-bold text-[#12352B] hover:bg-[#E3EAE5] whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5 text-[#12352B]" />
              {t.agencies.previewPortal}
            </button>
            <button
              type="button"
              onClick={() => openEditModal(selectedAgency)}
              className="ibonda-btn-secondary"
            >
              <Edit3 className="h-3.5 w-3.5 text-[#EA580C]" />
              {t.common.edit}
            </button>
            <button
              type="button"
              onClick={() => {
                setNextPlanId(selectedAgency.currentPlanId);
                setChangePlanAgency(selectedAgency);
              }}
              className="ibonda-btn-secondary"
            >
              {t.agencies.changePlan}
            </button>
            <button
              type="button"
              onClick={() => {
                setExtendDays(30);
                setExtendAgency(selectedAgency);
              }}
              className="ibonda-btn-secondary"
            >
              {t.agencies.extendSub}
            </button>
            {selectedAgency.status === 'suspended' ? (
              <button
                type="button"
                onClick={() => activateAgency(selectedAgency.id)}
                className="ibonda-btn-primary"
              >
                <PlayCircle className="h-3.5 w-3.5" />
                {t.agencies.activateAgency}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'suspend', agency: selectedAgency })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-[#FEF2D6] px-3 py-2 text-xs font-bold text-[#92400E] hover:bg-amber-200 whitespace-nowrap"
              >
                <PauseCircle className="h-3.5 w-3.5" />
                {t.agencies.suspendAgency}
              </button>
            )}
            {selectedAgency.status !== 'cancelled' && (
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'cancel', agency: selectedAgency })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-[#FDE4E4] px-3 py-2 text-xs font-bold text-[#991B1B] hover:bg-red-200 whitespace-nowrap"
              >
                <XCircle className="h-3.5 w-3.5" />
                {t.agencies.cancelSub}
              </button>
            )}
          </div>
        </div>

        {/* Agency Details Segmented Tabs: Overview vs Agency Branding */}
        <div className="ibonda-tabs-bar inline-flex">
          <button
            type="button"
            onClick={() => setDetailTab('overview')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              detailTab === 'overview'
                ? 'bg-[#12352B] text-white shadow-xs'
                : 'text-[#1F2937] hover:bg-white/80 hover:text-[#EA580C]'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            {t.agencies.overviewTab}
          </button>
          <button
            type="button"
            onClick={() => setDetailTab('branding')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
              detailTab === 'branding'
                ? 'bg-[#EA580C] text-white shadow-xs'
                : 'text-[#1F2937] hover:bg-white/80 hover:text-[#12352B]'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            {t.agencies.brandingTab}
          </button>
        </div>

        {/* Agency follow-up tasks and contact history */}
        {detailTab === 'overview' && (() => {
          const followUps = selectedAgency.followUps || [];
          const now = Date.now();
          const pendingCount = followUps.filter((item) => (item.status || 'pending') === 'pending').length;
          const overdueCount = followUps.filter((item) =>
            (item.status || 'pending') === 'pending' &&
            new Date(item.reminderAt || item.date).getTime() < now
          ).length;
          const sortedFollowUps = [...followUps].sort((a, b) =>
            new Date(b.reminderAt || b.date).getTime() - new Date(a.reminderAt || a.date).getTime()
          );
          const toggleFollowUp = (entryId: string, completed: boolean) => {
            const changedAt = new Date().toISOString();
            updateAgency(selectedAgency.id, {
              followUps: followUps.map((item) => item.id === entryId
                ? { ...item, status: completed ? 'completed' : 'pending', completedAt: completed ? changedAt : undefined }
                : item),
            });
          };
          return (
            <section className="overflow-hidden rounded-xl border-2 border-[#12352B] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#12352B] px-5 py-3">
                <div>
                  <h2 className="text-sm font-extrabold text-white">{lang === 'ar' ? 'متابعة الوكالة' : lang === 'fr' ? 'Suivi de l’agence' : 'Agency follow-up'}</h2>
                  <p className="mt-1 text-[11px] text-white/75">{lang === 'ar' ? 'المهام والتذكيرات وسجل التواصل' : lang === 'fr' ? 'Tâches, rappels et historique des contacts' : 'Tasks, reminders and contact history'}</p>
                  {selectedAgency.status === 'free_trial' && settings.trialCallBookingUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const phone = (selectedAgency.managerPhone || selectedAgency.phone).replace(/\\D/g, '');
                        const agencyName = getLocalized(selectedAgency.name, lang);
                        const message = lang === 'ar'
                          ? `مرحباً، بقا نهار واحد على نهاية الفترة التجريبية ديالكم في IBONDA. بغينا نديرو معاكم مكالمة قصيرة غداً لمناقشة التجربة والخطوة القادمة. اختارو الوقت المناسب ليكم من هنا: ${settings.trialCallBookingUrl}`
                          : lang === 'fr'
                            ? `Bonjour, votre période d’essai IBONDA se termine demain. Nous souhaitons organiser un court appel pour faire le point et discuter de la suite. Choisissez le créneau qui vous convient ici : ${settings.trialCallBookingUrl}`
                            : `Hello, your IBONDA trial ends tomorrow. We would like to have a short call to review your experience and discuss next steps. Choose a suitable time here: ${settings.trialCallBookingUrl}`;
                        if (phone) window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-[11px] font-extrabold text-white hover:bg-[#1DA851]"
                    >
                      {lang === 'ar' ? 'إرسال دعوة الحجز عبر واتساب' : lang === 'fr' ? 'Envoyer l’invitation WhatsApp' : 'Send WhatsApp booking invite'}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-white">{lang === 'ar' ? 'معلقة' : lang === 'fr' ? 'En attente' : 'Pending'}: {pendingCount}</span>
                  <span className="rounded-full bg-red-500/25 px-3 py-1 text-white">{lang === 'ar' ? 'متأخرة' : lang === 'fr' ? 'En retard' : 'Overdue'}: {overdueCount}</span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.5fr)]">
                <form className="space-y-3 rounded-lg border border-[#E3EAE5] bg-[#F5F7F5] p-4" onSubmit={(e) => {
                  e.preventDefault();
                  if (!followUpDateDraft || !followUpNoteDraft.trim()) return;
                  const reminder = new Date(`${followUpDateDraft}T${followUpTimeDraft || '10:00'}`);
                  const createdAt = new Date().toISOString();
                  const entry = {
                    id: `followup_${Date.now()}`,
                    date: followUpDateDraft,
                    note: followUpNoteDraft.trim(),
                    createdAt,
                    reminderAt: reminder.toISOString(),
                    lastContactAt: createdAt,
                    status: 'pending' as const,
                  };
                  updateAgency(selectedAgency.id, {
                    nextFollowUpDate: followUpDateDraft,
                    followUps: [...followUps, entry],
                  });
                  setFollowUpNoteDraft('');
                  setFollowUpDateDraft('');
                  setFollowUpTimeDraft('10:00');
                }}>
                  <h3 className="text-xs font-extrabold text-[#12352B]">{lang === 'ar' ? 'إضافة مهمة متابعة' : lang === 'fr' ? 'Ajouter une tâche de suivi' : 'Add follow-up task'}</h3>
                  <label className="block text-xs font-bold text-[#1F2937]">{lang === 'ar' ? 'تاريخ التذكير' : lang === 'fr' ? 'Date du rappel' : 'Reminder date'}</label>
                  <input type="date" value={followUpDateDraft} onChange={(e) => setFollowUpDateDraft(e.target.value)} className="ibonda-input bg-white" required />
                  <label className="block text-xs font-bold text-[#1F2937]">{lang === 'ar' ? 'وقت التذكير' : lang === 'fr' ? 'Heure du rappel' : 'Reminder time'}</label>
                  <input type="time" value={followUpTimeDraft} onChange={(e) => setFollowUpTimeDraft(e.target.value)} className="ibonda-input bg-white" required />
                  <label className="block text-xs font-bold text-[#1F2937]">{lang === 'ar' ? 'ملاحظة / الخطوة القادمة' : lang === 'fr' ? 'Note / prochaine étape' : 'Note / next action'}</label>
                  <textarea rows={3} value={followUpNoteDraft} onChange={(e) => setFollowUpNoteDraft(e.target.value)} className="ibonda-input bg-white" placeholder={lang === 'ar' ? 'شنو وقع فالتواصل؟ وشنو خاصك تدير من بعد؟' : lang === 'fr' ? 'Résultat du contact et prochaine action…' : 'Contact outcome and next action…'} required />
                  <button type="submit" className="ibonda-btn-primary w-full" disabled={!followUpDateDraft || !followUpNoteDraft.trim()}>{lang === 'ar' ? 'حفظ المهمة' : lang === 'fr' ? 'Enregistrer la tâche' : 'Save task'}</button>
                </form>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-extrabold text-[#1F2937]">{lang === 'ar' ? 'المهام وسجل التواصل' : lang === 'fr' ? 'Tâches et historique' : 'Tasks and contact history'}</h3>
                    <span className="text-[11px] font-semibold text-[#6B7280]">{followUps.length} {lang === 'ar' ? 'مهمة' : lang === 'fr' ? 'tâches' : 'tasks'}</span>
                  </div>
                  {sortedFollowUps.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[#C8D5CD] p-4 text-xs text-[#6B7280]">{lang === 'ar' ? 'مازال ما تسجل حتى متابعة.' : lang === 'fr' ? 'Aucun suivi enregistré pour le moment.' : 'No follow-ups recorded yet.'}</p>
                  ) : sortedFollowUps.map((entry) => {
                    const isCompleted = entry.status === 'completed';
                    const isOverdue = !isCompleted && new Date(entry.reminderAt || entry.date).getTime() < now;
                    const reminderLabel = entry.reminderAt
                      ? new Date(entry.reminderAt).toLocaleString(lang === 'ar' ? 'ar-MA' : lang === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
                      : entry.date;
                    return (
                      <article key={entry.id} className={`rounded-lg border p-3 ${isOverdue ? 'border-red-200 bg-red-50' : isCompleted ? 'border-[#D8E6DE] bg-[#F7FAF8]' : 'border-[#E3EAE5] bg-white'}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#12352B]">{reminderLabel}</span>
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${isCompleted ? 'bg-emerald-100 text-emerald-800' : isOverdue ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>
                            {isCompleted ? (lang === 'ar' ? 'مكتملة' : lang === 'fr' ? 'Terminée' : 'Completed') : isOverdue ? (lang === 'ar' ? 'متأخرة' : lang === 'fr' ? 'En retard' : 'Overdue') : (lang === 'ar' ? 'معلقة' : lang === 'fr' ? 'En attente' : 'Pending')}
                          </span>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#1F2937]">{entry.note}</p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3EAE5] pt-2">
                          <span className="text-[10px] text-[#6B7280]">
                            {lang === 'ar' ? 'آخر تواصل: ' : lang === 'fr' ? 'Dernier contact : ' : 'Last contact: '}
                            {new Date(entry.lastContactAt || entry.createdAt).toLocaleString(lang === 'ar' ? 'ar-MA' : lang === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'short', timeStyle: 'short' })}
                          </span>
                          <button type="button" onClick={() => toggleFollowUp(entry.id, !isCompleted)} className={`rounded-lg px-3 py-1.5 text-[10px] font-extrabold ${isCompleted ? 'border border-[#C8D5CD] bg-white text-[#12352B]' : 'bg-[#12352B] text-white hover:bg-[#1D4A3C]'}`}>
                            {isCompleted ? (lang === 'ar' ? 'إعادة فتح' : lang === 'fr' ? 'Rouvrir' : 'Reopen') : (lang === 'ar' ? 'تحديد كمكتملة' : lang === 'fr' ? 'Marquer terminée' : 'Mark completed')}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })()}

        {detailTab === 'branding' ? (
          <AgencyBrandingPanel agency={selectedAgency} />
        ) : (
          <>
            {/* Full-Color Info Cards */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="rounded-xl border-2 border-[#12352B] bg-gradient-to-br from-[#B7DEC9] via-[#8AC9AA] to-[#5FB38C] overflow-hidden shadow-[0_3px_12px_rgba(0,0,0,0.08)]">
                <div className="border-b border-[#12352B]/30 bg-[#12352B] px-5 py-3">
                  <h2 className="text-sm font-extrabold text-white">{t.agencies.agencyInfoSection}</h2>
                </div>
                <div className="p-5 space-y-4">
                  <dl className="space-y-2 text-xs">
                    <div className="flex justify-between gap-2 rounded-lg border border-[#12352B]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.agencies.city}</dt>
                      <dd className="font-extrabold text-[#1F2937]">{selectedCity}</dd>
                    </div>
                    <div className="flex justify-between gap-2 rounded-lg border border-[#12352B]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.agencies.address}</dt>
                      <dd className="font-extrabold text-[#1F2937] text-end">
                        {getLocalized(selectedAgency.address, lang) || '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 rounded-lg border border-[#12352B]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.agencies.phone}</dt>
                      <dd className="font-mono font-bold text-[#1F2937] tabular-nums" dir="ltr">{selectedAgency.phone}</dd>
                    </div>
                    <div className="flex justify-between gap-2 rounded-lg border border-[#12352B]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.agencies.email}</dt>
                      <dd className="font-mono font-bold text-[#12352B] truncate">{selectedAgency.email}</dd>
                    </div>
                    <div className="flex justify-between gap-2 rounded-lg border border-[#12352B]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.common.propertiesCount}</dt>
                      <dd className="font-black text-[#EA580C] tabular-nums">{selectedAgency.propertiesCount}</dd>
                    </div>
                  </dl>

                  <div className="border-t border-[#12352B]/25 pt-4">
                    <h3 className="text-xs font-black text-[#1F2937] mb-2.5">{t.agencies.managerInfoSection}</h3>
                    <dl className="space-y-2 text-xs">
                      <div className="flex justify-between gap-2 rounded-lg border border-[#12352B]/20 bg-white/90 px-3 py-2">
                        <dt className="font-bold text-[#1F2937]">{t.agencies.colManager}</dt>
                        <dd className="font-extrabold text-[#1F2937]">{getLocalized(selectedAgency.managerName, lang)}</dd>
                      </div>
                      <div className="flex justify-between gap-2 rounded-lg border border-[#12352B]/20 bg-white/90 px-3 py-2">
                        <dt className="font-bold text-[#1F2937]">{t.agencies.managerEmail}</dt>
                        <dd className="font-mono font-bold text-[#12352B] truncate">{selectedAgency.managerEmail}</dd>
                      </div>
                      <div className="flex justify-between gap-2 rounded-lg border border-[#12352B]/20 bg-white/90 px-3 py-2">
                        <dt className="font-bold text-[#1F2937]">{t.agencies.managerPhone}</dt>
                        <dd className="font-mono font-bold text-[#1F2937] tabular-nums" dir="ltr">{selectedAgency.managerPhone}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#B8320D] bg-gradient-to-br from-[#FDBA74] via-[#FB923C] to-[#F97316] overflow-hidden shadow-[0_3px_12px_rgba(0,0,0,0.08)]">
                <div className="border-b border-[#B8320D]/30 bg-[#EA580C] px-5 py-3">
                  <h2 className="text-sm font-extrabold text-white">{t.agencies.subscriptionInfoSection}</h2>
                </div>
                <div className="p-5 space-y-4">
                  <dl className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#B8320D]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.agencies.colPlan}</dt>
                      <dd
                        className={`rounded-md border px-2 py-0.5 font-bold ${getPackAccent(selectedAgency.currentPlanId).badgeBorder} ${getPackAccent(selectedAgency.currentPlanId).badgeBg} ${getPackAccent(selectedAgency.currentPlanId).badgeText}`}
                      >
                        {plan ? getLocalized(plan.name, lang) : '—'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#B8320D]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.agencies.colStatus}</dt>
                      <dd>
                        <select
                          value={selectedAgency.status}
                          onChange={(e) => updateAgencyStatus(selectedAgency.id, e.target.value as AgencyStatus)}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-bold outline-none cursor-pointer ${agencyStatusSelectClass(
                            selectedAgency.status
                          )}`}
                        >
                          {(['free_trial', 'active', 'pending_payment', 'expired', 'suspended', 'cancelled', 'trial_rejected'] as AgencyStatus[]).map(
                            (st) => (
                              <option key={st} value={st} className="bg-white text-[#1F2937]">
                                {t.agencyStatus[st]}
                              </option>
                            )
                          )}
                        </select>
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 rounded-lg border border-[#B8320D]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.agencies.startDate}</dt>
                      <dd className="font-mono font-bold text-[#1F2937] tabular-nums">{selectedAgency.subscriptionStart}</dd>
                    </div>
                    <div className="flex justify-between gap-2 rounded-lg border border-[#B8320D]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.agencies.endDate}</dt>
                      <dd className="font-mono font-bold text-[#1F2937] tabular-nums">{selectedAgency.subscriptionEnd}</dd>
                    </div>
                    <div className="flex justify-between gap-2 rounded-lg border border-[#B8320D]/20 bg-white/90 px-3 py-2">
                      <dt className="font-bold text-[#1F2937]">{t.plans.price}</dt>
                      <dd className="font-black text-[#1F2937] tabular-nums">
                        {plan ? formatCurrency(plan.price, settings.currency, lang) : '—'}
                      </dd>
                    </div>
                  </dl>

                  <div className="border-t border-[#9A2D0C]/25 pt-4">
                    <h3 className="text-xs font-black text-[#1F2937] mb-2">{t.agencies.adminNotes}</h3>
                    <textarea
                      rows={3}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      className="ibonda-input bg-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateAgency(selectedAgency.id, {
                          adminNotes: mergeLocalized(selectedAgency.adminNotes, notesDraft),
                        })
                      }
                      className="ibonda-btn-primary mt-2"
                    >
                      {t.agencies.saveNotes}
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border-2 border-[#15803D] bg-gradient-to-br from-[#86EFAC] via-[#4ADE80] to-[#22C55E] overflow-hidden shadow-[0_3px_12px_rgba(0,0,0,0.08)]">
                <div className="border-b border-[#15803D]/30 bg-[#0F5132] px-5 py-3">
                  <h2 className="text-sm font-extrabold text-white">{t.agencies.integrationsTitle}</h2>
                </div>
                <div className="p-5 space-y-3">
                  <p className="text-[11px] font-bold leading-relaxed text-[#1F2937]">{t.agencies.integrationsNote}</p>
                  <div className="divide-y divide-[#E3EAE5] rounded-lg border border-[#E3EAE5] bg-white overflow-hidden">
                    {selectedAgency.integrations.map((item) => {
                      const tone =
                        item.status === 'connected'
                          ? 'teal'
                          : item.status === 'connection_error'
                          ? 'red'
                          : item.status === 'connection_required'
                          ? 'amber'
                          : 'slate';
                      const icon =
                        item.status === 'connected'
                          ? 'check'
                          : item.status === 'connection_error'
                          ? 'alert'
                          : 'clock';
                      return (
                        <div key={item.provider} className="ibonda-table-row flex items-center justify-between px-3.5 py-2.5 text-xs">
                          <div>
                            <p className="font-bold text-[#1F2937]">{t.integrationProvider[item.provider]}</p>
                            {item.accountLabel && (
                              <p className="text-[11px] font-semibold text-[#12352B]">
                                {getLocalized(item.accountLabel, lang)}
                              </p>
                            )}
                          </div>
                          <StatusLabel tone={tone} icon={icon} label={t.integrationStatus[item.status]} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Employees & Payments */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="ibonda-table-wrap">
                <div className="ibonda-card-header flex items-center justify-between px-5 py-3.5">
                  <h2 className="text-sm font-extrabold text-[#1F2937]">
                    {t.agencies.employeesTitle} ({agencyUsers.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveNav('users')}
                    className="ibonda-btn-secondary py-1 px-2.5"
                  >
                    <Users className="h-3.5 w-3.5 text-[#EA580C]" />
                    {t.agencies.viewUsers}
                  </button>
                </div>
                <div className="divide-y divide-[#E3EAE5]">
                  {agencyUsers.length === 0 ? (
                    <p className="p-5 text-xs text-[#374151]">{t.common.noResults}</p>
                  ) : (
                    agencyUsers.map((usr) => (
                      <div key={usr.id} className="ibonda-table-row flex items-center justify-between px-5 py-3 text-xs">
                        <div>
                          <p className="font-bold text-[#1F2937]">{getLocalized(usr.fullName, lang)}</p>
                          <p className="font-mono text-[11px] text-[#374151]">{usr.email}</p>
                        </div>
                        <div className="text-end">
                          <span className="inline-block rounded-md border border-[#E3EAE5] bg-[#F5F7F5] px-2 py-0.5 text-[11px] font-bold text-[#12352B]">
                            {t.userRole[usr.role]}
                          </span>
                          <p className="mt-1 text-[11px] font-medium text-[#374151]">{t.userStatus[usr.status]}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="ibonda-table-wrap">
                <div className="ibonda-card-header flex items-center justify-between px-5 py-3.5">
                  <h2 className="text-sm font-extrabold text-[#1F2937]">
                    {t.agencies.paymentsTitle} ({agencyPayments.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveNav('payments')}
                    className="ibonda-btn-secondary py-1 px-2.5"
                  >
                    {t.nav.payments}
                  </button>
                </div>
                <div className="divide-y divide-[#E3EAE5]">
                  {agencyPayments.length === 0 ? (
                    <p className="p-5 text-xs text-[#374151]">{t.common.noResults}</p>
                  ) : (
                    agencyPayments.map((pay) => {
                      return (
                        <div key={pay.id} className="ibonda-table-row flex items-center justify-between px-5 py-3 text-xs">
                          <div>
                            <p className="font-mono font-bold text-[#1F2937]">{pay.transactionRef}</p>
                            <p className="text-[11px] font-medium text-[#374151]">
                              {t.paymentMethod[pay.method]} · {pay.paymentDate || pay.dueDate}
                            </p>
                          </div>
                          <div className="text-end">
                            <p className="font-extrabold text-[#1F2937] tabular-nums mb-1">
                              {formatCurrency(pay.amount, settings.currency, lang)}
                            </p>
                            <select
                              value={pay.status}
                              onChange={(e) => updatePaymentStatus(pay.id, e.target.value as PaymentStatus)}
                              aria-label={t.payments.colStatus}
                              className={`rounded-lg border px-2 py-1 text-[11px] font-bold outline-none cursor-pointer ${
                                pay.status === 'paid'
                                  ? 'border-[#15803D] bg-[#A9E8B8] text-black'
                                  : pay.status === 'pending'
                                    ? 'border-[#B88A08] bg-[#FFE27A] text-black'
                                    : pay.status === 'overdue'
                                      ? 'border-[#C53F4B] bg-[#FFB4B8] text-black'
                                      : 'border-[#64748B] bg-[#CBD5E1] text-black'
                              }`}
                            >
                              {(['paid', 'pending', 'overdue', 'refunded'] as PaymentStatus[]).map((status) => (
                                <option key={status} value={status} className="bg-white text-black">
                                  {t.paymentStatus[status]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Agency Activity Log */}
            <div className="ibonda-table-wrap">
              <div className="ibonda-card-header px-5 py-3.5">
                <h2 className="text-sm font-extrabold text-[#1F2937]">{t.agencies.activityTitle}</h2>
              </div>
              <div className="divide-y divide-[#E3EAE5]">
                {agencyActs.length === 0 ? (
                  <p className="p-5 text-xs text-[#374151]">{t.common.noResults}</p>
                ) : (
                  agencyActs.map((act) => (
                    <div key={act.id} className="ibonda-table-row flex items-center justify-between px-5 py-3 text-xs">
                      <span className="font-semibold text-[#1F2937]">{getLocalized(act.message, lang)}</span>
                      <span className="rounded-md border border-[#E3EAE5] bg-[#F5F7F5] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1F2937] tabular-nums">
                        {act.timestamp}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}

        {renderSharedModals()}
      </div>
    );
  }

  function renderSharedModals() {
    const previewPlan = previewAgency ? plans.find((p) => p.id === previewAgency.currentPlanId) : null;
    const previewUsersCount = previewAgency
      ? users.filter((u) => u.agencyId === previewAgency.id).length
      : 0;
    const previewBrandPrimary = previewAgency?.branding?.primaryColor || previewAgency?.logoColor || '#12352B';
    const previewBrandSecondary = previewAgency?.branding?.secondaryColor || '#EA580C';
    const previewDisplayName = previewAgency
      ? getLocalized(previewAgency.branding?.displayName || previewAgency.name, lang)
      : '';

    return (
      <>
        {/* Add / Edit Agency Modal */}
        <Modal
          open={showFormModal}
          onClose={() => setShowFormModal(false)}
          title={editingAgency ? t.agencies.editAgency : t.agencies.addAgency}
          maxWidthClass="max-w-6xl"
        >
          <form onSubmit={handleSaveForm} className="space-y-5">
            {formError && <div className="rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{formError}</div>}
            <div className="rounded-xl border border-[#C9D8D4] bg-[#F3F7F5] px-4 py-3 text-xs font-medium text-[#34534B]">
              {t.agencies.multilingualHint}
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
              <div className="space-y-5">
                <section className="rounded-2xl border-2 border-[#D5E1DD] bg-white p-4 sm:p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3 border-b border-[#E5ECE9] pb-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F1EC] text-[#12352B]"><Building2 className="h-4 w-4"/></span>
                    <div><h3 className="text-sm font-extrabold text-[#172B25]">{t.agencies.agencyInfoSection}</h3><p className="mt-0.5 text-xs text-slate-500">{lang==='ar'?'المعلومات الأساسية والتواصل مع الوكالة':lang==='fr'?'Informations générales et coordonnées':'Agency details and contact information'}</p></div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="mb-2 text-xs font-bold text-[#263B34]">{lang==='ar'?'اسم الوكالة':lang==='fr'?'Nom de l’agence':'Agency name'} *</p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <label className="block"><span className="mb-1.5 block text-[11px] font-semibold text-slate-600">{t.agencies.nameAr}</span><input required type="text" dir="rtl" value={formState.nameAr} onChange={e=>setFormState({...formState,nameAr:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0D7A72] focus:ring-2 focus:ring-[#0D7A72]/15"/></label>
                        <label className="block"><span className="mb-1.5 block text-[11px] font-semibold text-slate-600">{t.agencies.nameFr}</span><input type="text" dir="ltr" value={formState.nameFr} onChange={e=>setFormState({...formState,nameFr:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0D7A72] focus:ring-2 focus:ring-[#0D7A72]/15"/></label>
                        <label className="block"><span className="mb-1.5 block text-[11px] font-semibold text-slate-600">{t.agencies.nameEn}</span><input type="text" dir="ltr" value={formState.nameEn} onChange={e=>setFormState({...formState,nameEn:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#0D7A72] focus:ring-2 focus:ring-[#0D7A72]/15"/></label>
                      </div>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-bold text-[#263B34]">{lang==='ar'?'المدينة':lang==='fr'?'Ville':'City'} *</p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <label><span className="mb-1.5 block text-[11px] font-semibold text-slate-600">{t.agencies.cityAr}</span><input required type="text" dir="rtl" value={formState.cityAr} onChange={e=>setFormState({...formState,cityAr:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0D7A72]"/></label>
                        <label><span className="mb-1.5 block text-[11px] font-semibold text-slate-600">{t.agencies.cityFr}</span><input type="text" dir="ltr" value={formState.cityFr} onChange={e=>setFormState({...formState,cityFr:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0D7A72]"/></label>
                        <label><span className="mb-1.5 block text-[11px] font-semibold text-slate-600">{t.agencies.cityEn}</span><input type="text" dir="ltr" value={formState.cityEn} onChange={e=>setFormState({...formState,cityEn:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0D7A72]"/></label>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label><span className="mb-1.5 block text-xs font-bold text-[#263B34]">{t.agencies.email} *</span><input required type="email" value={formState.email} onChange={e=>setFormState({...formState,email:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm font-mono text-slate-900 outline-none focus:border-[#0D7A72]" dir="ltr"/></label>
                      <label><span className="mb-1.5 block text-xs font-bold text-[#263B34]">{t.agencies.phone} *</span><input required type="text" value={formState.phone} onChange={e=>setFormState({...formState,phone:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm font-mono text-slate-900 outline-none focus:border-[#0D7A72]" dir="ltr"/></label>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-bold text-[#263B34]">{lang==='ar'?'العنوان':lang==='fr'?'Adresse':'Address'}</p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <input aria-label={t.agencies.addressAr} placeholder={t.agencies.addressAr} type="text" dir="rtl" value={formState.addressAr} onChange={e=>setFormState({...formState,addressAr:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"/>
                        <input aria-label={t.agencies.addressFr} placeholder={t.agencies.addressFr} type="text" dir="ltr" value={formState.addressFr} onChange={e=>setFormState({...formState,addressFr:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"/>
                        <input aria-label={t.agencies.addressEn} placeholder={t.agencies.addressEn} type="text" dir="ltr" value={formState.addressEn} onChange={e=>setFormState({...formState,addressEn:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"/>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border-2 border-[#D5E1DD] bg-white p-4 sm:p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3 border-b border-[#E5ECE9] pb-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF0E8] text-[#C45124]"><Users className="h-4 w-4"/></span>
                    <div><h3 className="text-sm font-extrabold text-[#172B25]">{t.agencies.managerInfoSection}</h3><p className="mt-0.5 text-xs text-slate-500">{lang==='ar'?'معلومات المسؤول الرئيسي عن الوكالة':lang==='fr'?'Coordonnées du responsable principal':'Main agency manager details'}</p></div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label><span className="mb-1.5 block text-[11px] font-semibold text-slate-600">{t.agencies.managerNameAr} *</span><input required type="text" dir="rtl" value={formState.managerNameAr} onChange={e=>setFormState({...formState,managerNameAr:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"/></label>
                    <label><span className="mb-1.5 block text-[11px] font-semibold text-slate-600">{t.agencies.managerNameFr}</span><input type="text" dir="ltr" value={formState.managerNameFr} onChange={e=>setFormState({...formState,managerNameFr:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"/></label>
                    <label><span className="mb-1.5 block text-[11px] font-semibold text-slate-600">{t.agencies.managerNameEn}</span><input type="text" dir="ltr" value={formState.managerNameEn} onChange={e=>setFormState({...formState,managerNameEn:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"/></label>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label><span className="mb-1.5 block text-xs font-bold text-[#263B34]">{t.agencies.managerEmail} *</span><input required type="email" value={formState.managerEmail} onChange={e=>setFormState({...formState,managerEmail:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm font-mono outline-none focus:border-[#0D7A72]" dir="ltr"/></label>
                    <label><span className="mb-1.5 block text-xs font-bold text-[#263B34]">{t.agencies.managerPhone} *</span><input required type="text" value={formState.managerPhone} onChange={e=>setFormState({...formState,managerPhone:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm font-mono outline-none focus:border-[#0D7A72]" dir="ltr"/></label>
                  </div>
                </section>

                {!editingAgency && <section className="rounded-2xl border-2 border-[#D5E1DD] bg-white p-4 sm:p-5 shadow-sm">
                  <div className="mb-4 border-b border-[#E5ECE9] pb-3"><h3 className="text-sm font-extrabold text-[#172B25]">{t.agencies.subscriptionInfoSection}</h3><p className="mt-0.5 text-xs text-slate-500">{lang==='ar'?'اختيار الباقة وحالة البداية ومدة الاشتراك':lang==='fr'?'Forfait, statut initial et durée':'Plan, initial status and duration'}</p></div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label><span className="mb-1.5 block text-xs font-bold text-[#263B34]">{t.agencies.selectPlan}</span><select value={formState.planId} onChange={e=>{const chosen=plans.find(p=>p.id===e.target.value);setFormState({...formState,planId:e.target.value,durationDays:formState.initialStatus==='free_trial'?settings.trialDurationDays:chosen?.durationDays||30})}} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]">{plans.filter(p=>p.active).map(p=><option key={p.id} value={p.id}>{getLocalized(p.name,lang)} — {formatCurrency(p.price,settings.currency,lang)}</option>)}</select></label>
                    <label><span className="mb-1.5 block text-xs font-bold text-[#263B34]">{t.agencies.initialStatus}</span><select value={formState.initialStatus} onChange={e=>{const st=e.target.value as AgencyStatus;const plan=plans.find(p=>p.id===formState.planId);setFormState({...formState,initialStatus:st,durationDays:st==='free_trial'?settings.trialDurationDays:plan?.durationDays||30})}} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"><option value="free_trial">{t.agencyStatus.free_trial}</option><option value="pending_payment">{t.agencyStatus.pending_payment}</option><option value="active">{t.agencyStatus.active}</option></select></label>
                    <label><span className="mb-1.5 block text-xs font-bold text-[#263B34]">{t.agencies.startDate}</span><input type="date" value={formState.startDate} onChange={e=>setFormState({...formState,startDate:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"/></label>
                    <label><span className="mb-1.5 block text-xs font-bold text-[#263B34]">{t.agencies.durationDays} ({t.agencies.endDate}: {computedEndDate})</span><input type="number" min={1} disabled={formState.initialStatus==='free_trial'} value={formState.initialStatus==='free_trial'?settings.trialDurationDays:formState.durationDays} onChange={e=>setFormState({...formState,durationDays:Math.max(1,Number(e.target.value)||1)})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none disabled:bg-slate-100"/></label>
                  </div>
                </section>}

                <section className="rounded-2xl border-2 border-[#D5E1DD] bg-white p-4 sm:p-5 shadow-sm">
                  <label className="mb-2 block text-xs font-bold text-[#263B34]">{t.agencies.adminNotes}</label>
                  <textarea rows={3} value={formState.adminNotes} onChange={e=>setFormState({...formState,adminNotes:e.target.value})} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"/>
                </section>

                {/* Branding intentionally appears last in the information flow */}
                <section className="rounded-2xl border-2 border-[#C9D8D4] bg-gradient-to-br from-[#F3F8F5] to-[#E8F1EC] p-4 sm:p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-3 border-b border-[#CBDDD5] pb-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#12352B] text-white"><Palette className="h-4 w-4"/></span>
                    <div><h3 className="text-sm font-extrabold text-[#172B25]">{lang==='ar'?'الهوية البصرية للوكالة':lang==='fr'?'Identité visuelle de l’agence':'Agency visual identity'}</h3><p className="mt-0.5 text-xs text-slate-600">{lang==='ar'?'آخر مرحلة — خصّص الاسم والشعار والألوان وشاهد المعاينة مباشرة':lang==='fr'?'Dernière étape — personnalisez le nom, le logo et les couleurs avec aperçu en direct':'Final step — customize name, logo and colors with a live preview'}</p></div>
                  </div>
                  <label className="mb-3 block"><span className="mb-1.5 block text-xs font-bold text-[#263B34]">{lang==='ar'?'الاسم الظاهر داخل لوحة الوكالة':lang==='fr'?'Nom affiché dans le tableau de bord':'Name displayed inside the agency dashboard'}</span><input type="text" value={formState.displayName} onChange={e=>setFormState({...formState,displayName:e.target.value})} placeholder={formState.nameAr||formState.nameFr||formState.nameEn|| (lang==='ar'?'اسم الوكالة':'Agency name')} className="w-full rounded-xl border-2 border-[#CBD8D3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0D7A72]"/></label>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border-2 border-dashed border-[#B8CBC2] bg-white p-3">
                      <p className="mb-2 text-xs font-bold text-[#263B34]">{lang==='ar'?'شعار الوكالة':lang==='fr'?'Logo de l’agence':'Agency logo'}</p>
                      <div className="flex items-center gap-3"><div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">{formState.logoUrl?<img src={formState.logoUrl} className="h-full w-full object-contain p-1" alt="Agency logo"/>:<Building2 className="h-7 w-7 text-slate-400"/>}</div><div className="min-w-0"><input ref={logoUploadRef} type="file" accept="image/*" className="hidden" onChange={e=>{const file=e.target.files?.[0];if(file)readBrandImage(file,v=>setFormState(prev=>({...prev,logoUrl:v})));e.target.value='';}}/><button type="button" onClick={()=>logoUploadRef.current?.click()} className="rounded-lg border border-[#B8CBC2] bg-[#F7FAF8] px-3 py-2 text-xs font-bold text-[#12352B] hover:bg-[#EAF2ED]">{lang==='ar'?'رفع الشعار':lang==='fr'?'Importer le logo':'Upload logo'}</button>{formState.logoUrl&&<button type="button" onClick={()=>setFormState(prev=>({...prev,logoUrl:''}))} className="ms-2 text-xs font-semibold text-red-600">{lang==='ar'?'حذف':'Remove'}</button>}<p className="mt-1 text-[10px] text-slate-500">PNG, JPG, SVG · max 2MB</p></div></div>
                    </div>
                    <div className="rounded-xl border-2 border-dashed border-[#B8CBC2] bg-white p-3">
                      <p className="mb-2 text-xs font-bold text-[#263B34]">{lang==='ar'?'صورة الغلاف':'Cover image'}</p>
                      <div className="flex items-center gap-3"><div className="h-16 min-w-0 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">{formState.bannerUrl?<img src={formState.bannerUrl} className="h-full w-full object-cover" alt="Agency cover"/>:<div className="flex h-full items-center justify-center text-xs text-slate-400">{lang==='ar'?'معاينة الغلاف':'Cover preview'}</div>}</div><div><input ref={bannerUploadRef} type="file" accept="image/*" className="hidden" onChange={e=>{const file=e.target.files?.[0];if(file)readBrandImage(file,v=>setFormState(prev=>({...prev,bannerUrl:v})));e.target.value='';}}/><button type="button" onClick={()=>bannerUploadRef.current?.click()} className="rounded-lg border border-[#B8CBC2] bg-[#F7FAF8] px-3 py-2 text-xs font-bold text-[#12352B] hover:bg-[#EAF2ED]">{lang==='ar'?'رفع صورة':'Upload image'}</button>{formState.bannerUrl&&<button type="button" onClick={()=>setFormState(prev=>({...prev,bannerUrl:''}))} className="mt-1 block text-xs font-semibold text-red-600">{lang==='ar'?'حذف الصورة':'Remove image'}</button>}</div></div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[{key:'primaryColor',label:lang==='ar'?'اللون الأساسي':lang==='fr'?'Couleur principale':'Primary color'},{key:'secondaryColor',label:lang==='ar'?'اللون الثانوي':lang==='fr'?'Couleur secondaire':'Secondary color'},{key:'accentColor',label:lang==='ar'?'لون التميّز':lang==='fr'?'Couleur d’accent':'Accent color'}].map(item=><label key={item.key} className="rounded-xl border border-[#CBD8D3] bg-white p-3"><span className="mb-2 block text-xs font-bold text-[#263B34]">{item.label}</span><div className="flex items-center gap-2"><input type="color" value={formState[item.key as 'primaryColor'|'secondaryColor'|'accentColor']} onChange={e=>setFormState(prev=>({...prev,[item.key]:e.target.value.toUpperCase()}))} className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"/><input type="text" maxLength={7} value={formState[item.key as 'primaryColor'|'secondaryColor'|'accentColor']} onChange={e=>setFormState(prev=>({...prev,[item.key]:e.target.value}))} className="min-w-0 w-full rounded-lg border border-[#CBD8D3] px-2 py-2 font-mono text-xs uppercase text-slate-800" dir="ltr"/></div></label>)}
                  </div>
                </section>
              </div>

              <aside className="xl:sticky xl:top-2 xl:self-start">
                <div className="overflow-hidden rounded-2xl border-2 border-[#C8D8D1] bg-white shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-[#F7FAF8] px-4 py-3"><div><p className="text-xs font-extrabold text-slate-900">{lang==='ar'?'معاينة مباشرة':lang==='fr'?'Aperçu en direct':'Live preview'}</p><p className="text-[10px] text-slate-500">{lang==='ar'?'كيف ستظهر لوحة الوكالة':'How the agency dashboard will look'}</p></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">LIVE</span></div>
                  <div className="p-3">
                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      <div className="flex min-h-[330px]">
                        <div className="w-[108px] shrink-0 p-2.5 text-white" style={{backgroundColor:formState.primaryColor}}>
                          <div className="mb-4 flex items-center gap-2 border-b border-white/20 pb-3"><div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white/15 text-[9px] font-bold">{formState.logoUrl?<img src={formState.logoUrl} alt="" className="h-full w-full bg-white object-contain p-0.5"/>:(formState.nameAr||formState.nameFr||formState.nameEn||'IB').slice(0,2)}</div><span className="truncate text-[9px] font-bold">{formState.displayName||formState.nameAr||formState.nameFr||formState.nameEn||'Agency name'}</span></div>
                          <div className="space-y-2 text-[9px]"><div className="rounded-md px-2 py-1.5 font-bold" style={{backgroundColor:formState.secondaryColor,color:'#fff'}}>Overview</div><div className="px-2 py-1">Properties</div><div className="px-2 py-1">Clients</div><div className="px-2 py-1">Appointments</div></div>
                        </div>
                        <div className="min-w-0 flex-1 bg-white">
                          <div className="relative overflow-hidden border-b border-slate-200 bg-slate-50 px-3 py-4" style={formState.bannerUrl?{backgroundImage:'linear-gradient(90deg,rgba(255,255,255,.88),rgba(255,255,255,.72)),url('+formState.bannerUrl+')',backgroundSize:'cover',backgroundPosition:'center'}:{}}>
                            <p className="truncate text-[10px] font-extrabold text-slate-900">{formState.displayName||formState.nameAr||formState.nameFr||formState.nameEn||'Agency name'}</p><p className="truncate text-[9px] text-slate-500">{formState.cityAr||formState.cityFr||formState.cityEn||'City'}</p>
                            <span className="mt-2 inline-flex rounded-md px-2 py-1 text-[9px] font-bold" style={{backgroundColor:formState.secondaryColor,color:'#fff'}}>+ Add new</span>
                          </div>
                          <div className="space-y-3 p-3">
                            <div className="grid grid-cols-2 gap-2">{['Properties','Leads','Visits','Team'].map((v,i)=><div key={v} className="rounded-lg border border-slate-200 p-2"><div className="mb-1 h-1.5 w-6 rounded" style={{backgroundColor:i===1?formState.accentColor:formState.secondaryColor}}/><p className="text-[9px] font-semibold text-slate-600">{v}</p><p className="text-sm font-extrabold text-slate-900">{[24,86,12,5][i]}</p></div>)}</div>
                            <div className="rounded-lg border border-slate-200 p-2"><div className="mb-2 h-2 w-20 rounded" style={{backgroundColor:formState.primaryColor}}/><div className="space-y-2"><div className="h-1.5 w-full rounded bg-slate-100"/><div className="h-1.5 w-4/5 rounded bg-slate-100"/><div className="h-1.5 w-3/5 rounded bg-slate-100"/></div></div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">{[{l:lang==='ar'?'أساسي':'Primary',c:formState.primaryColor},{l:lang==='ar'?'ثانوي':'Secondary',c:formState.secondaryColor},{l:lang==='ar'?'تميّز':'Accent',c:formState.accentColor}].map(x=><div key={x.l} className="flex items-center gap-1.5 rounded-lg bg-slate-50 p-2"><span className="h-4 w-4 rounded-full border border-black/10" style={{backgroundColor:x.c}}/><span className="truncate text-[9px] font-semibold text-slate-600">{x.l}</span></div>)}</div>
                  </div>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-slate-500">{lang==='ar'?'المعاينة تقريبية وتُحدّث مباشرة مع كل تغيير.':'Preview is illustrative and updates as you edit.'}</p>
              </aside>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#D5E1DD] pt-4">
              <button type="button" onClick={()=>setShowFormModal(false)} className="ibonda-btn-secondary px-4">{t.common.cancel}</button>
              <button type="submit" className="ibonda-btn-primary px-5"><Check className="h-4 w-4"/>{t.common.save}</button>
            </div>
          </form>
        </Modal>

        {/* Change Plan Modal */}
        <Modal
          open={Boolean(changePlanAgency)}
          onClose={() => setChangePlanAgency(null)}
          title={t.agencies.changePlan}
          subtitle={changePlanAgency ? getLocalized(changePlanAgency.name, lang) : undefined}
          maxWidthClass="max-w-md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setChangePlanAgency(null)}
                className="ibonda-btn-secondary px-4"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (changePlanAgency) {
                    const sub = subscriptions.find((s) => s.agencyId === changePlanAgency.id);
                    if (sub) changeSubscriptionPlan(sub.id, nextPlanId);
                    else updateAgency(changePlanAgency.id, { currentPlanId: nextPlanId });
                  }
                  setChangePlanAgency(null);
                }}
                className="ibonda-btn-primary px-4"
              >
                {t.common.confirm}
              </button>
            </>
          }
        >
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[#1F2937]">{t.agencies.selectPlan}</label>
            <select
              value={nextPlanId}
              onChange={(e) => setNextPlanId(e.target.value)}
              className="ibonda-input"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {getLocalized(p.name, lang)} — {formatCurrency(p.price, settings.currency, lang)}
                </option>
              ))}
            </select>
          </div>
        </Modal>

        {/* Extend Subscription Modal */}
        <Modal
          open={Boolean(extendAgency)}
          onClose={() => setExtendAgency(null)}
          title={t.agencies.extendSub}
          subtitle={extendAgency ? getLocalized(extendAgency.name, lang) : undefined}
          maxWidthClass="max-w-md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setExtendAgency(null)}
                className="ibonda-btn-secondary px-4"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (extendAgency) {
                    const sub = subscriptions.find((s) => s.agencyId === extendAgency.id);
                    if (sub) extendSubscription(sub.id, extendDays);
                  }
                  setExtendAgency(null);
                }}
                className="ibonda-btn-primary px-4"
              >
                {t.common.confirm}
              </button>
            </>
          }
        >
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[#1F2937]">{t.subscriptions.extendDaysLabel}</label>
            <input
              type="number"
              min={1}
              max={365}
              value={extendDays}
              onChange={(e) => setExtendDays(Math.max(1, Number(e.target.value) || 1))}
              className="ibonda-input font-mono"
            />
          </div>
        </Modal>

        {/* Branded Agency Portal Preview Modal */}
        <Modal
          open={Boolean(previewAgency)}
          onClose={() => setPreviewAgency(null)}
          title={t.agencies.previewTitle}
          subtitle={previewAgency ? `${previewDisplayName} · ${previewPlan ? getLocalized(previewPlan.name, lang) : ''}` : ''}
          maxWidthClass="max-w-2xl"
          footer={
            <button
              type="button"
              onClick={() => setPreviewAgency(null)}
              className="ibonda-btn-primary px-4"
            >
              {t.common.close}
            </button>
          }
        >
          {previewAgency && previewPlan && (
            <div className="space-y-4">
              <div
                className="flex items-center justify-between rounded-xl p-4 text-white"
                style={{ backgroundColor: previewBrandPrimary }}
              >
                <div className="flex items-center gap-3">
                  {renderAgencyAvatar(previewAgency, 'h-10 w-10 text-sm')}
                  <div>
                    <p className="text-sm font-bold">{previewDisplayName}</p>
                    <p className="text-[11px] opacity-80">{getLocalized(previewAgency.city, lang)}</p>
                  </div>
                </div>
                <span
                  className="rounded-md px-2.5 py-1 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: previewBrandSecondary }}
                >
                  {getLocalized(previewPlan.name, lang)}
                </span>
              </div>

              <div className="rounded-lg border border-[#E3EAE5] bg-[#F5F7F5] px-3.5 py-2.5 text-xs font-medium text-[#1F2937]">
                {t.agencies.previewReadOnlyNotice}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[#86EFAC] bg-[#DCFCE7] p-3">
                  <p className="text-[11px] font-semibold text-[#374151]">{t.plans.maxUsers}</p>
                  <p className="mt-1 text-base font-extrabold text-[#1F2937] tabular-nums">
                    {previewUsersCount} / {previewPlan.maxUsers}
                  </p>
                </div>
                <div className="rounded-lg border-2 border-[#B8320D] bg-[#FED7AA] p-3">
                  <p className="text-[11px] font-semibold text-[#374151]">{t.plans.maxProperties}</p>
                  <p className="mt-1 text-base font-extrabold text-[#1F2937] tabular-nums">
                    {previewAgency.propertiesCount} / {previewPlan.maxProperties}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-extrabold text-[#1F2937]">{t.agencies.previewEnabledFeatures}</h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {features.map((feat) => {
                    const enabled = previewPlan.featureIds.includes(feat.id);
                    return (
                      <div
                        key={feat.id}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                          enabled
                            ? 'border-[#86EFAC] bg-[#DCFCE7] text-[#1F2937]'
                            : 'border-[#E3EAE5] bg-slate-50 text-[#4B5563]'
                        }`}
                      >
                        {enabled ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#14532D]" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-[#4B5563]" />
                        )}
                        <span className="truncate">{getLocalized(feat.name, lang)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </Modal>

        <ConfirmModal
          open={Boolean(confirmAction)}
          onClose={() => setConfirmAction(null)}
          onConfirm={() => {
            if (!confirmAction) return;
            if (confirmAction.type === 'suspend') suspendAgency(confirmAction.agency.id);
            else cancelAgencySubscription(confirmAction.agency.id);
          }}
          title={
            confirmAction?.type === 'suspend'
              ? t.agencies.confirmSuspendTitle
              : t.agencies.confirmCancelTitle
          }
          message={
            confirmAction?.type === 'suspend'
              ? t.agencies.confirmSuspendMsg
              : t.agencies.confirmCancelMsg
          }
          variant="danger"
        />
      </>
    );
  }

  const plansToDisplayInGrid = plans.filter(
    (p) => planFilter === 'all' || p.id === planFilter
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.agencies.title}
        subtitle={t.agencies.subtitle}
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="ibonda-btn-primary"
          >
            <Plus className="h-4 w-4" />
            {t.agencies.addAgency}
          </button>
        }
      />

      {/* Interactive Full-Colored Pack Summary Strip — Divide Agencies by Pack */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#12352B]" />
            <h2 className="text-xs font-extrabold text-[#1F2937]">{t.agencies.packDistributionTitle}</h2>
          </div>
          <span className="text-[11px] font-extrabold text-[#1F2937] tabular-nums">
            {filteredAgencies.length} / {agencies.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {/* All Packs Full-Color Card */}
          <button
            type="button"
            onClick={() => setPlanFilter('all')}
            className={`rounded-xl border-2 border-[#B45309] bg-gradient-to-br from-[#FDE047] via-[#FBBF24] to-[#F59E0B] p-4 text-start shadow-[0_3px_12px_rgba(0,0,0,0.08)] transition-all hover:-translate-y-0.5 ${
              planFilter === 'all' ? 'ring-2 ring-[#1F2937]' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#1F2937] truncate">{t.agencies.allPacks}</span>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#12352B]" />
            </div>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-black text-[#1F2937] tabular-nums">{agencies.length}</span>
              <span className="rounded-md bg-[#78350F] px-2 py-0.5 text-[11px] font-bold text-white">
                {t.agencies.packAgencyCount}
              </span>
            </div>
          </button>

          {plans.map((p) => {
            const accent = getPackAccent(p.id);
            const selected = planFilter === p.id;
            const count = packCounts[p.id] || 0;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlanFilter(selected ? 'all' : p.id)}
                className={`rounded-xl bg-gradient-to-br ${accent.cardSurface} p-4 text-start shadow-[0_3px_12px_rgba(0,0,0,0.08)] transition-all hover:-translate-y-0.5 ${
                  selected ? 'ring-2 ring-[#1F2937]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#1F2937] truncate">
                    {getLocalized(p.name, lang)}
                  </span>
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${accent.dot}`} />
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-[#1F2937] tabular-nums">{count}</span>
                  <span className="rounded-md bg-[#12352B] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                    {formatCurrency(p.price, settings.currency, lang)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search, Filters & View Mode Switcher Bar */}
      <div className="ibonda-filter-bar">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-[#12352B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.agencies.searchPlaceholder}
            className="ibonda-input ps-9 pe-3 bg-white"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="ibonda-select bg-white"
          aria-label={t.agencies.filterStatus}
        >
          <option value="all">{t.agencies.filterStatus}: {t.common.all}</option>
          {(['free_trial', 'active', 'pending_payment', 'expired', 'suspended', 'cancelled', 'trial_rejected'] as AgencyStatus[]).map(
            (st) => (
              <option key={st} value={st}>
                {t.agencyStatus[st]}
              </option>
            )
          )}
        </select>

        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="ibonda-select bg-white"
          aria-label={t.agencies.filterPlan}
        >
          <option value="all">{t.agencies.filterPlan}: {t.common.all}</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {getLocalized(p.name, lang)}
            </option>
          ))}
        </select>

        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="ibonda-select bg-white"
          aria-label={t.agencies.filterCity}
        >
          <option value="all">{t.agencies.filterCity}: {t.common.all}</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {(search || statusFilter !== 'all' || planFilter !== 'all' || cityFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setPlanFilter('all');
              setCityFilter('all');
            }}
            className="ibonda-btn-secondary"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#EA580C]" />
            {t.common.resetFilters}
          </button>
        )}

        {/* Table vs Pack-Grouped Grid Switcher */}
        <div className="inline-flex items-center rounded-lg border border-[#CBD5D1] bg-white p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-[#12352B] text-white'
                : 'text-[#1F2937] hover:text-[#EA580C]'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            {t.agencies.viewModeTable}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('pack_grid')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              viewMode === 'pack_grid'
                ? 'bg-[#EA580C] text-white'
                : 'text-[#1F2937] hover:text-[#12352B]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {t.agencies.viewModePackGrid}
          </button>
        </div>
      </div>

      {/* Mode 1: Pack-Grouped Grid View */}
      {viewMode === 'pack_grid' ? (
        <div className="space-y-5">
          {plansToDisplayInGrid.map((plan) => {
            const packAgencies = filteredAgencies.filter((a) => a.currentPlanId === plan.id);
            const accent = getPackAccent(plan.id);
            return (
              <section
                key={plan.id}
                className="ibonda-card overflow-hidden"
              >
                <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-black/15 bg-gradient-to-r ${accent.cardSurface} border-0 px-5 py-3.5`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${accent.dot}`} />
                    <h3 className="text-sm font-black text-[#1F2937] truncate">
                      {getLocalized(plan.name, lang)}
                    </h3>
                    <span className="text-xs font-bold text-[#1F2937]/80 hidden sm:inline">
                      · {getLocalized(plan.description, lang)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-md border border-[#CBD5D1] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#1F2937] tabular-nums">
                      {formatCurrency(plan.price, settings.currency, lang)} / {t.billingCycle[plan.billingCycle]}
                    </span>
                    <span
                      className={`rounded-md border px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${accent.badgeBorder} ${accent.badgeBg} ${accent.badgeText}`}
                    >
                      {packAgencies.length} {t.agencies.packAgencyCount}
                    </span>
                  </div>
                </div>

                {packAgencies.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#1F2937]">{t.agencies.emptyPackNote}</p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
                    {packAgencies.map((agency) => {
                      return (
                        <div
                          key={agency.id}
                          className={`flex flex-col justify-between rounded-xl border ${accent.badgeBorder} bg-gradient-to-br ${accent.cardSurface} p-4 shadow-sm transition-all hover:shadow-lg`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setDetailTab('overview');
                                  setSelectedAgencyId(agency.id);
                                }}
                                className="flex items-center gap-3 text-start min-w-0 group"
                              >
                                {renderAgencyAvatar(agency, 'h-10 w-10 text-xs')}
                                <div className="min-w-0">
                                  <p className="text-sm font-extrabold text-[#1F2937] truncate group-hover:text-[#EA580C] group-hover:underline">
                                    {getLocalized(agency.name, lang)}
                                  </p>
                                  <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#12352B]">
                                    <MapPin className="h-3 w-3 text-[#EA580C]" />
                                    {getLocalized(agency.city, lang)}
                                  </p>
                                </div>
                              </button>
                              <select
                                value={agency.status}
                                onChange={(e) =>
                                  updateAgencyStatus(agency.id, e.target.value as AgencyStatus)
                                }
                                className={`rounded-lg border px-2 py-1 text-[10px] font-bold outline-none cursor-pointer ${agencyStatusSelectClass(
                                  agency.status
                                )}`}
                              >
                                {(
                                  [
                                    'free_trial',
                                    'active',
                                    'pending_payment',
                                    'expired',
                                    'suspended',
                                    'cancelled',
                                    'trial_rejected',
                                  ] as AgencyStatus[]
                                ).map((st) => (
                                  <option key={st} value={st} className="bg-white text-[#1F2937]">
                                    {t.agencyStatus[st]}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1.5 rounded-lg border border-white/80 bg-white/90 p-3 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-[#374151]">{t.agencies.colManager}</span>
                                <span className="font-bold text-[#1F2937] truncate">
                                  {getLocalized(agency.managerName, lang)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 text-[#374151]">
                                  <Phone className="h-3 w-3 text-[#EA580C]" />
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-[#1F2937] tabular-nums" dir="ltr">
                                  {agency.phone}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 text-[#374151]">
                                  <Mail className="h-3 w-3 text-[#12352B]" />
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-[#12352B] truncate">
                                  {agency.email}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E3EAE5]">
                                <span className="text-[11px] font-medium text-[#374151]">{t.agencies.startDate}</span>
                                <span className="font-mono text-[11px] font-semibold text-[#1F2937] tabular-nums">
                                  {agency.subscriptionStart} → {agency.subscriptionEnd}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 pt-2">
                            <ContactActionMenu
                              phone={agency.phone}
                              secondaryPhone={agency.managerPhone}
                              contactName={getLocalized(agency.managerName, lang)}
                              compact
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setDetailTab('overview');
                                setSelectedAgencyId(agency.id);
                              }}
                              className="flex-1 rounded-lg bg-[#12352B] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#1B4335] whitespace-nowrap"
                            >
                              {t.common.viewDetails}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDetailTab('branding');
                                setSelectedAgencyId(agency.id);
                              }}
                              className="rounded-lg border border-[#E3EAE5] bg-white p-1.5 text-[#12352B] hover:bg-[#FFEDD5] hover:text-[#EA580C]"
                              title={t.agencies.brandingTab}
                            >
                              <Palette className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(agency)}
                              className="rounded-lg border border-[#E3EAE5] bg-white p-1.5 text-[#1F2937] hover:bg-[#FFEDD5] hover:text-[#EA580C]"
                              title={t.common.edit}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        /* Mode 2: Agencies Table */
        <div className="ibonda-table-wrap">
          {filteredAgencies.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center px-4">
              <Building2 className="h-8 w-8 text-[#9DB3B1]" />
              <p className="mt-3 text-sm font-bold text-[#1F2937]">{t.common.noResults}</p>
              <p className="mt-1 text-xs text-[#374151]">{t.common.noResultsDesc}</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-0 text-start text-xs">
                  <thead>
                    <tr className="ibonda-table-head border-b-2 border-[#CBD5E1]">
                      <th className="px-4 py-3 text-start font-bold whitespace-nowrap border-r border-[#CBD5E1]">{t.agencies.colAgency}</th>
                      <th className="px-4 py-3 text-start font-bold whitespace-nowrap border-r border-[#CBD5E1]">{t.agencies.colManager}</th>
                      <th className="px-4 py-3 text-start font-bold whitespace-nowrap border-r border-[#CBD5E1]">{t.agencies.colContact}</th>
                      <th className="px-4 py-3 text-start font-bold whitespace-nowrap border-r border-[#CBD5E1]">{t.agencies.colPlan}</th>
                      <th className="px-3 py-3 text-start font-extrabold whitespace-nowrap border-r border-[#CBD5E1]">{lang === 'ar' ? 'استلام المشروع' : lang === 'fr' ? 'Projet reçu' : 'Project received'}</th>
                      <th className="px-3 py-3 text-start font-extrabold whitespace-nowrap border-r border-[#CBD5E1]">{lang === 'ar' ? 'بداية التجربة' : lang === 'fr' ? 'Début d’essai' : 'Trial start'}</th>
                      <th className="px-3 py-3 text-start font-extrabold whitespace-nowrap border-r border-[#CBD5E1]">{lang === 'ar' ? 'نهاية التجربة' : lang === 'fr' ? 'Fin d’essai' : 'Trial end'}</th>
                      <th className="px-4 py-3 text-start font-bold whitespace-nowrap border-r border-[#CBD5E1]">{t.agencies.colStatus}</th>
                      <th className="px-4 py-3 text-end font-bold whitespace-nowrap">{t.common.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#CBD5E1]">
                    {paginatedAgencies.map((agency) => {
                      const plan = plans.find((p) => p.id === agency.currentPlanId);
                      const accent = getPackAccent(agency.currentPlanId);
                      return (
                        <tr key={agency.id} className={`ibonda-table-row border-b border-[#CBD5E1] ${accent.badgeBg}`} style={{ borderLeft: `4px solid ${agency.logoColor || "#CBD5E1"}` }}>
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() => {
                                setDetailTab('overview');
                                setSelectedAgencyId(agency.id);
                              }}
                              className="flex items-center gap-3 text-start group"
                            >
                              {renderAgencyAvatar(agency)}
                              <div>
                                <p className="font-extrabold text-[#1F2937] group-hover:text-[#EA580C] group-hover:underline">
                                  {getLocalized(agency.name, lang)}
                                </p>
                                <p className="text-[11px] text-[#12352B] font-semibold">
                                  {getLocalized(agency.city, lang)}
                                </p>
                              </div>
                            </button>
                          </td>
                          <td className={`px-4 py-3.5 font-bold text-[#1F2937] whitespace-nowrap border-r border-[#CBD5E1] ${accent.badgeBg}`}>
                            {getLocalized(agency.managerName, lang)}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <ContactActionMenu
                                phone={agency.phone}
                                secondaryPhone={agency.managerPhone}
                                contactName={getLocalized(agency.managerName, lang)}
                                compact
                              />
                              <div className="hidden xl:block">
                                <p className="font-mono text-[11px] font-semibold text-[#12352B]">{agency.email}</p>
                                <p className="font-mono text-[11px] font-medium text-[#374151] tabular-nums" dir="ltr">
                                  {agency.phone}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${accent.badgeBorder} ${accent.badgeBg} ${accent.badgeText}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
                              {plan ? getLocalized(plan.name, lang) : '—'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[11px] font-semibold text-[#1F2937] tabular-nums whitespace-nowrap">
                            {agency.subscriptionStart} → {agency.subscriptionEnd}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <select
                              value={agency.status}
                              onChange={(e) => updateAgencyStatus(agency.id, e.target.value as AgencyStatus)}
                              aria-label={t.agencies.colStatus}
                              className={`rounded-lg border px-2 py-1 text-[11px] font-bold outline-none transition-colors cursor-pointer ${agencyStatusSelectClass(
                                agency.status
                              )}`}
                            >
                              {(
                                [
                                  'free_trial',
                                  'active',
                                  'pending_payment',
                                  'expired',
                                  'suspended',
                                  'cancelled',
                                  'trial_rejected',
                                ] as AgencyStatus[]
                              ).map((st) => (
                                <option key={st} value={st} className="bg-white text-[#1F2937]">
                                  {t.agencyStatus[st]}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setDetailTab('overview');
                                  setSelectedAgencyId(agency.id);
                                }}
                                className="rounded-lg bg-[#12352B] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#1B4335] whitespace-nowrap"
                              >
                                {t.common.viewDetails}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDetailTab('branding');
                                  setSelectedAgencyId(agency.id);
                                }}
                                className="rounded-lg border border-[#E3EAE5] bg-[#F5F7F5] p-1.5 text-[#12352B] hover:bg-[#E3EAE5]"
                                title={t.agencies.brandingTab}
                              >
                                <Palette className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(agency)}
                                className="rounded-lg border border-[#E3EAE5] bg-white p-1.5 text-[#1F2937] hover:border-[#EA580C] hover:bg-[#FFEDD5] hover:text-[#EA580C]"
                                title={t.common.edit}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <TablePagination
                totalItems={filteredAgencies.length}
                pageSize={PAGE_SIZE}
                currentPage={currentPage}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </div>
      )}

      {renderSharedModals()}
    </div>
  );
}
