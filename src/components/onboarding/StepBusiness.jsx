import { ACTIVITIES } from "@/lib/activity-config";
import { cn } from "@/lib/utils";

// Étape 2 : nom, activité, description. L'activité adapte toute la vitrine.
export default function StepBusiness({ form, update }) {
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="biz-name" className="text-[12.5px] font-bold text-[#111]">
          Nom de ton commerce
        </label>
        <input
          id="biz-name"
          value={form.name}
          onChange={(event) => update({ name: event.target.value })}
          placeholder="Ex. Chez Fatou"
          className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[14px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
        />
      </div>

      <div>
        <p className="text-[12.5px] font-bold text-[#111]">Quel est ton activité ?</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          La vitrine s'adapte automatiquement : « Menu » pour un restaurant, « Véhicules » pour une location…
        </p>
        <div className="mt-2 grid max-h-64 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
          {ACTIVITIES.map((activity) => {
            const active = form.activity_category === activity.key;
            return (
              <button
                key={activity.key}
                type="button"
                onClick={() => update({ activity_category: activity.key, category: activity.label })}
                className={cn(
                  "rounded-xl border px-2.5 py-2.5 text-left text-[11.5px] font-semibold leading-tight transition-colors",
                  active
                    ? "border-[#E5242A] bg-[#FFF1F1] text-[#E5242A]"
                    : "border-[#E5E7EB] bg-white text-[#111] hover:border-[#E5242A]/40"
                )}
              >
                {activity.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="biz-city" className="text-[12.5px] font-bold text-[#111]">
          Ville <span className="font-normal text-muted-foreground">(facultatif)</span>
        </label>
        <input
          id="biz-city"
          value={form.city}
          onChange={(event) => update({ city: event.target.value })}
          placeholder="Dakar"
          className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[14px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
        />
      </div>

      <div>
        <label htmlFor="biz-desc" className="text-[12.5px] font-bold text-[#111]">
          Courte description <span className="font-normal text-muted-foreground">(facultatif)</span>
        </label>
        <textarea
          id="biz-desc"
          value={form.description}
          onChange={(event) => update({ description: event.target.value })}
          rows={3}
          maxLength={280}
          placeholder="Ex. Vêtements modernes pour homme et femme, livraison à Dakar."
          className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-3 text-[13px] text-[#111] outline-none focus:border-[#E5242A]"
        />
      </div>
    </div>
  );
}
