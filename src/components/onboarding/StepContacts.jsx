// Étape 5 : contacts. WhatsApp bien formaté pour ouvrir une conversation.
export default function StepContacts({ form, update }) {
  return (
    <div className="space-y-3.5 rounded-2xl border border-[#E5E7EB] bg-white p-4">
      <div>
        <label htmlFor="c-wa" className="text-[12.5px] font-bold text-[#111]">
          Numéro WhatsApp <span className="text-[#E5242A]">*</span>
        </label>
        <input
          id="c-wa"
          value={form.whatsapp}
          onChange={(event) => update({ whatsapp: event.target.value })}
          inputMode="tel"
          placeholder="+221 77 000 00 00"
          className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[14px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
        />
        <p className="mt-1 text-[10.5px] text-muted-foreground">
          Obligatoire : c'est le bouton principal de ta vitrine et le numéro où Saly Boutik peut te joindre.
        </p>
      </div>

      <div>
        <label htmlFor="c-phone" className="text-[12.5px] font-bold text-[#111]">
          Téléphone <span className="font-normal text-muted-foreground">(facultatif)</span>
        </label>
        <input
          id="c-phone"
          value={form.phone}
          onChange={(event) => update({ phone: event.target.value })}
          inputMode="tel"
          placeholder="+221 33 000 00 00"
          className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[14px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
        />
      </div>

      <div>
        <label htmlFor="c-address" className="text-[12.5px] font-bold text-[#111]">
          Adresse <span className="font-normal text-muted-foreground">(facultatif)</span>
        </label>
        <input
          id="c-address"
          value={form.address}
          onChange={(event) => update({ address: event.target.value })}
          placeholder="Ex. Rue 12, Dakar"
          className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[14px] font-medium text-[#111] outline-none focus:border-[#E5242A]"
        />
      </div>

      <div>
        <label htmlFor="c-maps" className="text-[12.5px] font-bold text-[#111]">
          Lien Google Maps <span className="font-normal text-muted-foreground">(facultatif)</span>
        </label>
        <input
          id="c-maps"
          value={form.maps_url}
          onChange={(event) => update({ maps_url: event.target.value })}
          inputMode="url"
          placeholder="https://maps.app.goo.gl/…"
          className="mt-1.5 h-12 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-[13px] text-[#111] outline-none focus:border-[#E5242A]"
        />
        <p className="mt-1 text-[10.5px] text-muted-foreground">
          Sans lien, l'adresse suffit : la vitrine ouvrira une recherche de carte.
        </p>
      </div>
    </div>
  );
}
