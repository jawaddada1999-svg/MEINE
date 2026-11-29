import React, { useState } from 'react';
import { Check, Edit3, Info, Minus, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useIbonda } from '../../store/IbondaStore';
import { BillingCycle, Plan, PlanFeature } from '../../types/ibonda';
import { formatCurrency, getLocalized } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { StatusLabel } from '../ui/StatusLabel';
import { PageHeader } from '../ui/PageHeader';

interface PlansViewProps {
  openAddOnMount?: boolean;
  onConsumeOpenAdd?: () => void;
}

export function PlansView({ openAddOnMount, onConsumeOpenAdd }: PlansViewProps) {
  const {
    plans,
    features,
    agencies,
    settings,
    lang,
    t,
    savePlan,
    togglePlanActive,
    saveFeature,
    deleteFeature,
  } = useIbonda();

  const [showPlanModal, setShowPlanModal] = useState(Boolean(openAddOnMount));
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);

  const [showFeaturesModal, setShowFeaturesModal] = useState(false);
  const [editingFeature, setEditingFeature] = useState<PlanFeature | null>(null);
  const [confirmDeleteFeat, setConfirmDeleteFeat] = useState<PlanFeature | null>(null);

  const [planForm, setPlanForm] = useState({
    nameAr: '',
    nameFr: '',
    nameEn: '',
    descAr: '',
    descFr: '',
    descEn: '',
    setupPrice: 0,
    price: 490,
    quarterlyPrice: 1470,
    semiannualPrice: 2940,
    billingCycle: 'monthly' as BillingCycle,
    durationDays: 30,
    maxUsers: 5,
    maxProperties: 100,
    featureIds: [] as string[],
    active: true,
  });

  const [featForm, setFeatForm] = useState({
    key: '',
    nameAr: '',
    nameFr: '',
    nameEn: '',
    descAr: '',
    descFr: '',
    descEn: '',
    category: 'core' as PlanFeature['category'],
  });

  React.useEffect(() => {
    if (openAddOnMount) {
      openNewPlanModal();
      onConsumeOpenAdd?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openAddOnMount]);

  const openNewPlanModal = () => {
    setEditingPlan(null);
    setPlanForm({
      nameAr: '',
      nameFr: '',
      nameEn: '',
      descAr: '',
      descFr: '',
      descEn: '',
      setupPrice: 0,
      price: 590,
      quarterlyPrice: 1770,
      semiannualPrice: 3540,
      billingCycle: 'monthly',
      durationDays: 30,
      maxUsers: 8,
      maxProperties: 200,
      featureIds: features.slice(0, 4).map((f) => f.id),
      active: true,
    });
    setShowPlanModal(true);
  };

  const openEditPlanModal = (plan: Plan) => {
    setEditingPlan(plan);
    setPlanForm({
      nameAr: plan.name.ar,
      nameFr: plan.name.fr,
      nameEn: plan.name.en,
      descAr: plan.description.ar,
      descFr: plan.description.fr,
      descEn: plan.description.en,
      setupPrice: plan.setupPrice ?? 0,
      price: plan.price,
      quarterlyPrice: plan.quarterlyPrice ?? plan.price * 3,
      semiannualPrice: plan.semiannualPrice ?? plan.price * 6,
      billingCycle: plan.billingCycle,
      durationDays: plan.durationDays,
      maxUsers: plan.maxUsers,
      maxProperties: plan.maxProperties,
      featureIds: [...plan.featureIds],
      active: plan.active,
    });
    setShowPlanModal(true);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planForm.nameAr.trim() && !planForm.nameEn.trim() && !planForm.nameFr.trim()) return;
    const fallbackName = planForm.nameEn || planForm.nameAr || planForm.nameFr;
    const fallbackDesc = planForm.descEn || planForm.descAr || planForm.descFr;

    savePlan({
      id: editingPlan?.id,
      name: {
        ar: planForm.nameAr.trim() || fallbackName,
        fr: planForm.nameFr.trim() || fallbackName,
        en: planForm.nameEn.trim() || fallbackName,
      },
      description: {
        ar: planForm.descAr.trim() || fallbackDesc,
        fr: planForm.descFr.trim() || fallbackDesc,
        en: planForm.descEn.trim() || fallbackDesc,
      },
      setupPrice: Number(planForm.setupPrice) || 0,
      price: Number(planForm.price) || 0,
      quarterlyPrice: Number(planForm.quarterlyPrice) || 0,
      semiannualPrice: Number(planForm.semiannualPrice) || 0,
      billingCycle: planForm.billingCycle,
      durationDays: Math.max(1, Number(planForm.durationDays) || 30),
      maxUsers: Math.max(1, Number(planForm.maxUsers) || 1),
      maxProperties: Math.max(1, Number(planForm.maxProperties) || 1),
      featureIds: planForm.featureIds,
      active: planForm.active,
    });
    setShowPlanModal(false);
  };

  const resetFeatForm = () => {
    setEditingFeature(null);
    setFeatForm({
      key: '',
      nameAr: '',
      nameFr: '',
      nameEn: '',
      descAr: '',
      descFr: '',
      descEn: '',
      category: 'core',
    });
  };

  const handleSaveFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!featForm.nameAr.trim() && !featForm.nameEn.trim() && !featForm.nameFr.trim()) return;
    const fallback = featForm.nameEn || featForm.nameAr || featForm.nameFr;
    saveFeature({
      id: editingFeature?.id,
      key: featForm.key.trim() || fallback.toLowerCase().replace(/\s+/g, '_'),
      name: {
        ar: featForm.nameAr.trim() || fallback,
        fr: featForm.nameFr.trim() || fallback,
        en: featForm.nameEn.trim() || fallback,
      },
      description: {
        ar: featForm.descAr.trim() || fallback,
        fr: featForm.descFr.trim() || fallback,
        en: featForm.descEn.trim() || fallback,
      },
      category: featForm.category,
    });
    resetFeatForm();
  };

  const inputClass = 'ibonda-input';

  const planThemes = [
    {
      card: 'border-2 border-[#15803D] bg-gradient-to-br from-[#86EFAC] via-[#4ADE80] to-[#22C55E]',
      priceBox: 'bg-white/95 border-[#15803D]/40',
      pill: 'bg-[#0F5132] text-white',
      checkBg: 'bg-[#0F5132] text-white',
    },
    {
      card: 'border-2 border-[#B8320D] bg-gradient-to-br from-[#FDBA74] via-[#FB923C] to-[#F97316]',
      priceBox: 'bg-white/95 border-[#B8320D]/40',
      pill: 'bg-[#9A2D0C] text-white',
      checkBg: 'bg-[#9A2D0C] text-white',
    },
    {
      card: 'border-2 border-[#12352B] bg-gradient-to-br from-[#B7DEC9] via-[#8AC9AA] to-[#5FB38C]',
      priceBox: 'bg-white/95 border-[#12352B]/40',
      pill: 'bg-[#12352B] text-white',
      checkBg: 'bg-[#12352B] text-[#FF6B42]',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.plans.title}
        subtitle={t.plans.subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                resetFeatForm();
                setShowFeaturesModal(true);
              }}
              className="ibonda-btn-secondary"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#12352B]" />
              {t.plans.manageFeatures}
            </button>
            <button
              type="button"
              onClick={openNewPlanModal}
              className="ibonda-btn-primary"
            >
              <Plus className="h-4 w-4" />
              {t.plans.addPlan}
            </button>
          </>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-[#CBD5D1] bg-[#F5F7F5] px-4 py-3 text-xs font-bold text-[#1F2937]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#12352B]" />
        <span>{t.plans.planChangeRuleNote}</span>
      </div>

      {/* Full-Color 3-Pack Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {plans.map((plan, idx) => {
          const enrolledCount = agencies.filter((a) => a.currentPlanId === plan.id).length;
          const theme = planThemes[idx % planThemes.length];
          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-xl p-5 shadow-[0_4px_16px_rgba(0,0,0,0.09)] transition-all hover:-translate-y-0.5 hover:shadow-xl ${theme.card} ${
                plan.active ? '' : 'opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-black text-[#1F2937]">{getLocalized(plan.name, lang)}</h2>
                  <p className="mt-1 text-xs font-bold text-[#1F2937] leading-relaxed">
                    {getLocalized(plan.description, lang)}
                  </p>
                </div>
                <StatusLabel
                  tone={plan.active ? 'green' : 'slate'}
                  icon={plan.active ? 'check' : 'pause'}
                  label={plan.active ? t.plans.activeLabel : t.plans.inactiveLabel}
                />
              </div>

              <div className={`mt-4 rounded-xl border p-3.5 ${theme.priceBox}`}>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5"><p className="text-[10px] font-extrabold text-amber-900">{t.plans.setupPrice}</p><p className="mt-1 text-base font-black text-amber-950 tabular-nums">{formatCurrency(plan.setupPrice ?? 0, settings.currency, lang)}</p><p className="text-[9px] font-bold text-amber-800">{t.plans.oneTime}</p></div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5"><p className="text-[10px] font-extrabold text-emerald-900">{t.plans.monthlyMaintenance}</p><p className="mt-1 text-base font-black text-emerald-950 tabular-nums">{formatCurrency(plan.price, settings.currency, lang)}</p><p className="text-[9px] font-bold text-emerald-800">{t.billingCycle.monthly}</p></div>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-sky-200 bg-sky-50 p-2.5"><p className="text-[10px] font-extrabold text-sky-900">{t.plans.quarterlyMaintenance}</p><p className="mt-1 text-sm font-black text-sky-950 tabular-nums">{formatCurrency(plan.quarterlyPrice ?? plan.price * 3, settings.currency, lang)}</p><p className="text-[9px] font-bold text-sky-800">{t.plans.threeMonths}</p></div>
                  <div className="rounded-lg border border-violet-200 bg-violet-50 p-2.5"><p className="text-[10px] font-extrabold text-violet-900">{t.plans.semiannualMaintenance}</p><p className="mt-1 text-sm font-black text-violet-950 tabular-nums">{formatCurrency(plan.semiannualPrice ?? plan.price * 6, settings.currency, lang)}</p><p className="text-[9px] font-bold text-violet-800">{t.plans.sixMonths}</p></div>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                  <span className={`rounded-md px-2 py-0.5 ${theme.pill}`}>
                    {plan.maxUsers} {t.common.usersCount}
                  </span>
                  <span className={`rounded-md px-2 py-0.5 ${theme.pill}`}>
                    {plan.maxProperties} {t.common.propertiesCount}
                  </span>
                  <span className="rounded-md border border-[#CBD5D1] bg-white px-2 py-0.5 text-[#1F2937]">
                    {enrolledCount} {t.nav.agencies}
                  </span>
                </div>
              </div>

              <ul className="mt-4 flex-1 space-y-2 rounded-xl bg-white/90 p-3.5 text-xs font-bold text-[#1F2937]">
                {features
                  .filter((f) => plan.featureIds.includes(f.id))
                  .map((feat) => (
                    <li key={feat.id} className="flex items-center gap-2">
                      <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${theme.checkBg}`}>
                        <Check className="h-2.5 w-2.5" />
                      </span>
                      <span>{getLocalized(feat.name, lang)}</span>
                    </li>
                  ))}
              </ul>

              <div className="mt-5 flex items-center gap-2 border-t border-black/15 pt-3.5">
                <button
                  type="button"
                  onClick={() => openEditPlanModal(plan)}
                  className="ibonda-btn-secondary flex-1 justify-center py-2"
                >
                  <Edit3 className="h-3.5 w-3.5 text-[#EA580C]" />
                  {t.common.edit}
                </button>
                <button
                  type="button"
                  onClick={() => togglePlanActive(plan.id)}
                  className="rounded-lg bg-[#12352B] px-3 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#1B4335] whitespace-nowrap"
                >
                  {plan.active ? t.plans.inactiveLabel : t.plans.activeLabel}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparison Matrix */}
      <div className="ibonda-table-wrap">
        <div className="ibonda-card-header px-5 py-3.5">
          <h2 className="text-sm font-black text-[#1F2937]">{t.plans.comparisonMatrix}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-start text-xs">
            <thead>
              <tr className="ibonda-table-head">
                <th className="px-4 py-3 text-start font-bold">{t.plans.featureName}</th>
                {plans.map((p) => (
                  <th key={p.id} className="px-4 py-3 text-center font-extrabold text-white whitespace-nowrap">
                    {getLocalized(p.name, lang)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3EAE5]">
              <tr className="ibonda-table-row">
                <td className="px-4 py-3 font-extrabold text-[#1F2937]">{t.plans.maxUsers}</td>
                {plans.map((p) => (
                  <td key={p.id} className="px-4 py-3 text-center font-mono font-black text-[#12352B] tabular-nums">
                    {p.maxUsers}
                  </td>
                ))}
              </tr>
              <tr className="ibonda-table-row">
                <td className="px-4 py-3 font-extrabold text-[#1F2937]">{t.plans.maxProperties}</td>
                {plans.map((p) => (
                  <td key={p.id} className="px-4 py-3 text-center font-mono font-black text-[#EA580C] tabular-nums">
                    {p.maxProperties}
                  </td>
                ))}
              </tr>
              {features.map((feat) => (
                <tr key={feat.id} className="ibonda-table-row">
                  <td className="px-4 py-3 font-bold text-[#1F2937]">{getLocalized(feat.name, lang)}</td>
                  {plans.map((p) => {
                    const has = p.featureIds.includes(feat.id);
                    return (
                      <td key={p.id} className="px-4 py-3 text-center">
                        {has ? (
                          <span className="mx-auto inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#BBF7D0] text-[#14532D]">
                            <Check className="h-3 w-3" />
                          </span>
                        ) : (
                          <Minus className="mx-auto h-4 w-4 text-slate-300" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Plan Form Modal */}
      <Modal
        open={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        title={editingPlan ? t.plans.editPlan : t.plans.addPlan}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.planNameAr}</label>
              <input
                type="text"
                value={planForm.nameAr}
                onChange={(e) => setPlanForm({ ...planForm, nameAr: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.planNameFr}</label>
              <input
                type="text"
                value={planForm.nameFr}
                onChange={(e) => setPlanForm({ ...planForm, nameFr: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.planNameEn}</label>
              <input
                type="text"
                value={planForm.nameEn}
                onChange={(e) => setPlanForm({ ...planForm, nameEn: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.descAr}</label>
              <input
                type="text"
                value={planForm.descAr}
                onChange={(e) => setPlanForm({ ...planForm, descAr: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.descFr}</label>
              <input
                type="text"
                value={planForm.descFr}
                onChange={(e) => setPlanForm({ ...planForm, descFr: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.descEn}</label>
              <input
                type="text"
                value={planForm.descEn}
                onChange={(e) => setPlanForm({ ...planForm, descEn: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <section className="rounded-2xl border border-[#D9E8DF] bg-gradient-to-br from-[#F3F8F5] to-[#E8F2EC] p-4">
            <div className="mb-3 border-b border-[#C8DCCF] pb-2"><h3 className="text-sm font-black text-[#163D2D]">{t.plans.pricingSectionTitle}</h3><p className="mt-1 text-[11px] font-semibold text-[#557064]">{t.plans.pricingSectionHint}</p></div>
            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3"><h4 className="mb-2 text-xs font-black text-amber-950">{t.plans.setupSectionTitle}</h4><div className="max-w-xs"><label className="mb-1 block text-xs font-bold text-amber-950">{t.plans.setupPrice}</label><input type="number" min={0} value={planForm.setupPrice} onChange={(e) => setPlanForm({ ...planForm, setupPrice: Number(e.target.value) || 0 })} className={`${inputClass} border-amber-200 bg-white font-mono`} /><p className="mt-1 text-[10px] font-semibold text-amber-800">{t.plans.oneTimeHint}</p></div></div>
            <div className="rounded-xl border border-emerald-200 bg-white p-3"><h4 className="mb-3 text-xs font-black text-emerald-950">{t.plans.maintenanceSectionTitle}</h4><div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div><label className="mb-1 block text-xs font-bold text-emerald-950">{t.plans.monthlyMaintenance}</label><input type="number" min={0} value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: Number(e.target.value) || 0 })} className={`${inputClass} border-emerald-200 font-mono`} /><p className="mt-1 text-[10px] font-semibold text-slate-500">{t.billingCycle.monthly}</p></div>
              <div><label className="mb-1 block text-xs font-bold text-sky-950">{t.plans.quarterlyMaintenance}</label><input type="number" min={0} value={planForm.quarterlyPrice} onChange={(e) => setPlanForm({ ...planForm, quarterlyPrice: Number(e.target.value) || 0 })} className={`${inputClass} border-sky-200 font-mono`} /><p className="mt-1 text-[10px] font-semibold text-slate-500">{t.plans.threeMonths}</p></div>
              <div><label className="mb-1 block text-xs font-bold text-violet-950">{t.plans.semiannualMaintenance}</label><input type="number" min={0} value={planForm.semiannualPrice} onChange={(e) => setPlanForm({ ...planForm, semiannualPrice: Number(e.target.value) || 0 })} className={`${inputClass} border-violet-200 font-mono`} /><p className="mt-1 text-[10px] font-semibold text-slate-500">{t.plans.sixMonths}</p></div>
            </div></div>
          </section>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div><label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.billingCycle}</label><select value={planForm.billingCycle} onChange={(e) => { const cycle = e.target.value as BillingCycle; setPlanForm({ ...planForm, billingCycle: cycle, durationDays: cycle === 'annual' ? 365 : cycle === 'semiannual' ? 180 : cycle === 'quarterly' ? 90 : 30 }); }} className={inputClass}><option value="monthly">{t.billingCycle.monthly}</option><option value="quarterly">{t.billingCycle.quarterly}</option><option value="semiannual">{t.billingCycle.semiannual}</option><option value="annual">{t.billingCycle.annual}</option></select></div>
            <div><label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.durationDays}</label><input type="number" min={1} value={planForm.durationDays} onChange={(e) => setPlanForm({ ...planForm, durationDays: Number(e.target.value) || 30 })} className={`${inputClass} font-mono`} /></div>
            <div><label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.maxUsers}</label>
              <input
                type="number"
                min={1}
                value={planForm.maxUsers}
                onChange={(e) => setPlanForm({ ...planForm, maxUsers: Number(e.target.value) || 1 })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">{t.plans.maxProperties}</label>
              <input
                type="number"
                min={1}
                value={planForm.maxProperties}
                onChange={(e) => setPlanForm({ ...planForm, maxProperties: Number(e.target.value) || 1 })}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#1F2937]">{t.plans.includedFeatures}</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-48 overflow-y-auto rounded-lg border border-[#E3EAE5] bg-[#F5F7F5] p-3">
              {features.map((feat) => {
                const checked = planForm.featureIds.includes(feat.id);
                return (
                  <label key={feat.id} className="flex items-center gap-2 rounded-md px-2 py-1 text-xs font-medium text-[#1F2937] hover:bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setPlanForm({
                          ...planForm,
                          featureIds: checked
                            ? planForm.featureIds.filter((id) => id !== feat.id)
                            : [...planForm.featureIds, feat.id],
                        });
                      }}
                      className="accent-[#EA580C]"
                    />
                    <span>{getLocalized(feat.name, lang)}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#1F2937] cursor-pointer">
            <input
              type="checkbox"
              checked={planForm.active}
              onChange={(e) => setPlanForm({ ...planForm, active: e.target.checked })}
              className="accent-[#EA580C]"
            />
            <span>{t.plans.planStatus}: {planForm.active ? t.plans.activeLabel : t.plans.inactiveLabel}</span>
          </label>

          <div className="flex justify-end gap-2 border-t border-[#E3EAE5] pt-4">
            <button
              type="button"
              onClick={() => setShowPlanModal(false)}
              className="ibonda-btn-secondary px-4"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="ibonda-btn-primary px-5"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </Modal>

      {/* Feature Management Modal */}
      <Modal
        open={showFeaturesModal}
        onClose={() => setShowFeaturesModal(false)}
        title={t.plans.manageFeatures}
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-5">
          <form onSubmit={handleSaveFeature} className="rounded-xl border border-[#E3EAE5] bg-[#F5F7F5] p-4 space-y-3">
            <h4 className="text-xs font-extrabold text-[#1F2937]">
              {editingFeature ? t.plans.editFeature : t.plans.addFeature}
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder={t.plans.planNameAr}
                value={featForm.nameAr}
                onChange={(e) => setFeatForm({ ...featForm, nameAr: e.target.value })}
                className={inputClass}
              />
              <input
                type="text"
                placeholder={t.plans.planNameFr}
                value={featForm.nameFr}
                onChange={(e) => setFeatForm({ ...featForm, nameFr: e.target.value })}
                className={inputClass}
              />
              <input
                type="text"
                placeholder={t.plans.planNameEn}
                value={featForm.nameEn}
                onChange={(e) => setFeatForm({ ...featForm, nameEn: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2">
              {editingFeature && (
                <button
                  type="button"
                  onClick={resetFeatForm}
                  className="ibonda-btn-secondary py-1.5 px-3"
                >
                  {t.common.cancel}
                </button>
              )}
              <button
                type="submit"
                className="ibonda-btn-primary py-1.5 px-4"
              >
                {editingFeature ? t.common.save : t.common.add}
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#E3EAE5] rounded-xl border border-[#E3EAE5] overflow-hidden">
            {features.map((feat) => (
              <div key={feat.id} className="flex items-center justify-between px-4 py-3 text-xs">
                <div>
                  <p className="font-bold text-[#1F2937]">{getLocalized(feat.name, lang)}</p>
                  <p className="text-[11px] font-semibold text-[#1F2937]">{getLocalized(feat.description, lang)}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFeature(feat);
                      setFeatForm({
                        key: feat.key,
                        nameAr: feat.name.ar,
                        nameFr: feat.name.fr,
                        nameEn: feat.name.en,
                        descAr: feat.description.ar,
                        descFr: feat.description.fr,
                        descEn: feat.description.en,
                        category: feat.category,
                      });
                    }}
                    className="rounded border border-[#E3EAE5] p-1.5 text-[#1F2937] hover:bg-[#EAF0EC]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteFeat(feat)}
                    className="rounded border border-red-200 p-1.5 text-[#DC4545] hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteFeat)}
        onClose={() => setConfirmDeleteFeat(null)}
        onConfirm={() => {
          if (confirmDeleteFeat) deleteFeature(confirmDeleteFeat.id);
        }}
        title={t.common.delete}
        message={t.plans.confirmDeleteFeature}
        variant="danger"
      />
    </div>
  );
}
