import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { publishMyShopFree } from "@/lib/publish-fns";
import {
  deleteOnboardingItem,
  getOnboarding,
  saveOnboarding,
  saveOnboardingItem,
} from "@/lib/onboarding-fns";
import { EMPTY_FORM, businessForm } from "@/lib/onboarding";
import { pageDataFromBusiness } from "@/lib/business-page";
import WizardShell from "./WizardShell";
import StepBusiness from "./StepBusiness";
import StepImages from "./StepImages";
import StepColors from "./StepColors";
import StepContacts from "./StepContacts";
import StepSocials from "./StepSocials";
import StepItems from "./StepItems";
import StepPreview from "./StepPreview";
import { isValidPhone } from "@/lib/format";

const META = {
  2: { title: "Ton commerce", hint: "Ces informations apparaîtront en haut de ta vitrine." },
  3: { title: "Tes images", hint: "Un logo et une belle photo rendent ta vitrine plus crédible." },
  4: { title: "Tes couleurs", hint: "Nous analysons ton logo et ta couverture pour te proposer des palettes adaptées." },
  5: { title: "Tes contacts", hint: "Comment tes clients te joignent et te trouvent." },
  6: { title: "Tes réseaux", hint: "Où te suivre. Seuls les réseaux remplis apparaissent." },
  7: { title: "Tes contenus", hint: "Commence avec un seul contenu, tu pourras en ajouter plus tard." },
  8: { title: "Aperçu et publication", hint: "Vérifie ta vitrine, puis publie-la gratuitement en un clic." },
};

const OPTIONAL = [3, 6, 7];

export default function OnboardingWizard({ preselect }) {
  const fetchState = useServerFn(getOnboarding);
  const save = useServerFn(saveOnboarding);
  const saveItem = useServerFn(saveOnboardingItem);
  const removeItemFn = useServerFn(deleteOnboardingItem);
  const publishFree = useServerFn(publishMyShopFree);
  const navigate = useNavigate();
  const [publishing, setPublishing] = useState(false);

  const [business, setBusiness] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [items, setItems] = useState([]);
  const [step, setStep] = useState(2);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    fetchState()
      .then((data) => {
        if (!alive) return;
        setBusiness(data.business);
        setForm(businessForm(data.business));
        setItems(data.products || []);
        setStep(data.step || 2);
        setLoading(false);
      })
      .catch((err) => {
        if (!alive) return;
        setError(err?.message || "Chargement impossible.");
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const update = (patch) => setForm((current) => ({ ...current, ...patch }));

  const goTo = async (next, { skip = false } = {}) => {
    setError("");
    if (step === 2 && !skip && String(form.name || "").trim().length < 2) {
      setError("Indique le nom de ton commerce pour continuer.");
      return;
    }
    if (step === 2 && !skip && !form.activity_category) {
      setError("Choisis ton activité pour adapter la vitrine.");
      return;
    }
    // Le numéro WhatsApp est obligatoire : c'est le contact des clients et de Saly Boutik.
    if (step === 5 && next > step && !isValidPhone(form.whatsapp) && !isValidPhone(form.phone)) {
      setError("Indique ton numéro WhatsApp (au moins 8 chiffres) pour continuer.");
      return;
    }
    setSaving(true);
    try {
      const result = await save({ data: { step: next, patch: form } });
      setBusiness(result.business);
      setSavedAt(Date.now());
      setStep(next);
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err?.message || "L'enregistrement a échoué. Vérifie ta connexion et réessaie.");
    } finally {
      setSaving(false);
    }
  };

  const addItem = async (item) => {
    setError("");
    try {
      const result = await saveItem({ data: { item } });
      setItems((list) => [...list, result.item]);
      setSavedAt(Date.now());
      return true;
    } catch (err) {
      setError(err?.message || "Ce contenu n'a pas pu être enregistré.");
      return false;
    }
  };

  const removeItem = async (id) => {
    setError("");
    try {
      await removeItemFn({ data: { id } });
      setItems((list) => list.filter((entry) => entry.id !== id));
      setSavedAt(Date.now());
    } catch (err) {
      setError(err?.message || "Suppression impossible.");
    }
  };

  const publishShop = async () => {
    setPublishing(true);
    try {
      await publishFree();
      toast.success("Ta boutique est en ligne 🎉");
      navigate({ to: "/espace", search: { bienvenue: "1" } });
    } catch (err) {
      toast.error(err?.message || "Publication impossible pour le moment.");
      setPublishing(false);
    }
  };

  const previewData = useMemo(() => {
    if (!business) return null;
    return pageDataFromBusiness({ ...business, ...form }, { products: items });
  }, [business, form, items]);

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#FAFBFC]">
        <Loader2 className="h-6 w-6 animate-spin text-[#E5242A]" />
      </div>
    );
  }

  const meta = META[step] || META[2];

  return (
    <WizardShell
      step={step}
      title={meta.title}
      hint={meta.hint}
      saving={saving}
      savedAt={savedAt}
      error={error}
      onBack={() => goTo(Math.max(2, step - 1), { skip: true })}
      backDisabled={step === 2}
      onNext={step === 8 ? publishShop : () => goTo(Math.min(8, step + 1))}
      onSkip={OPTIONAL.includes(step) ? () => goTo(step + 1, { skip: true }) : null}
      nextLabel={step === 8 ? (publishing ? "Publication…" : "Publier ma boutique") : "Continuer"}
      nextDisabled={step === 8 ? publishing : false}
    >
      {step === 2 ? <StepBusiness form={form} update={update} /> : null}
      {step === 3 ? <StepImages form={form} update={update} /> : null}
      {step === 4 ? <StepColors form={form} update={update} /> : null}
      {step === 5 ? <StepContacts form={form} update={update} /> : null}
      {step === 6 ? <StepSocials form={form} update={update} /> : null}
      {step === 7 ? (
        <StepItems
          activityKey={form.activity_category}
          items={items}
          onAdd={addItem}
          onRemove={removeItem}
        />
      ) : null}
      {step === 8 && previewData ? <StepPreview data={previewData} /> : null}
    </WizardShell>
  );
}
