import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase-admin.server";
import { isValidPhone } from "@/lib/format";
import { rateLimit } from "@/lib/security.server";

// Inscription par email : le compte est créé déjà confirmé, la personne est
// connectée tout de suite (aucun email à attendre). Une adresse qui possède
// déjà une boutique ne peut pas être reprise ainsi : elle doit passer par
// Google ou Apple (adresse vérifiée par le fournisseur) ou par la connexion.
export const registerAccount = createServerFn({ method: "POST" })
  .validator(
    z.object({
      email: z.string().trim().toLowerCase().email().max(200),
      password: z.string().min(6).max(200),
      fullName: z.string().trim().max(120).optional(),
      phone: z.string().trim().max(30),
    })
  )
  .handler(async ({ data }) => {
    rateLimit("register", { limit: 5, windowMs: 600_000 });
    if (!isValidPhone(data.phone)) {
      throw Object.assign(new Error("Indique un numéro de téléphone valide (WhatsApp de préférence)."), { status: 400 });
    }
    const admin = supabaseAdmin();

    const { data: shops } = await admin.from("business").select("id").ilike("owner_email", data.email).limit(1);
    if (shops?.length) {
      throw Object.assign(
        new Error(
          "Cette adresse a déjà une boutique. Connecte-toi avec Google (même adresse) ou utilise « Mot de passe oublié »."
        ),
        { status: 409 }
      );
    }

    const { error } = await admin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.fullName || "", phone: data.phone },
    });
    if (error) {
      const exists = /already (been )?registered|already exists/i.test(error.message || "");
      throw Object.assign(
        new Error(exists ? "Cette adresse a déjà un compte : connecte-toi." : "Inscription impossible. Réessaie."),
        { status: exists ? 409 : 400 }
      );
    }

    // La fiche utilisateur (app_users) est créée par le déclencheur Supabase ;
    // on y garde le numéro pour le suivi depuis l'admin.
    await admin.from("app_users").update({ phone: data.phone }).eq("email", data.email).then(
      () => null,
      () => null
    );
    return { ok: true };
  });
