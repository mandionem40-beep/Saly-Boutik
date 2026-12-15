# Agent WhatsApp IA — Bio Nora

L'agent répond 24 h/24 aux clients WhatsApp (pubs Facebook / Instagram), en texte ou en vocal (wolof ou français) :
conseil produit, photos avec prix, prise de commande, total exact, envoi de la commande à l'équipe Bio Nora,
lien de paiement Wave / Orange Money (SasPay) ou paiement à la livraison.

Il tourne sur Vercel (code sur GitHub, dans Saly Boutik) : rien à laisser allumé sur un ordinateur.

## Comment ça marche

1. Un client écrit (ou envoie un vocal) → WhatsApp appelle `https://salyboutik.vercel.app/api/whatsapp/webhook`.
2. Vocal → transcription ElevenLabs Scribe (wolof compris).
3. Claude répond avec le catalogue Bio Nora de la base Saly Boutik (prix, descriptions, règle de livraison).
4. Le total est toujours calculé par le serveur : livraison 2 000 F, **offerte dès 2 produits** (réglage `delivery_offer` de la boutique). Aucune autre remise.
5. Le client confirme → la commande part sur le WhatsApp de l'équipe Bio Nora (paiement à la livraison),
   ou le client reçoit un lien SasPay ; dès que SasPay confirme le paiement, la commande part à l'équipe.
6. Si le client a parlé en vocal, l'agent répond en vocal avec ta voix ElevenLabs (+ le texte quand il y a des prix ou un lien).
7. Si **tu** réponds toi-même depuis l'appli WhatsApp Business, l'agent se tait 8 h pour ce client.
8. Cas délicats (réclamation, allergie, hors Dakar…) → l'agent te prévient sur ton WhatsApp et se met en pause pour ce client.

Données : tables Supabase `wa_contact`, `wa_message`, `wa_order`.

## Variables Vercel (Settings → Environment Variables), à coller toi-même

| Variable | Valeur |
|---|---|
| `WA_PROVIDER` | `360dialog` (pour garder ton numéro actuel dans l'appli) ou `meta` |
| `WA_TOKEN` | 360dialog : la clé API (D360-API-KEY). Meta : jeton permanent d'utilisateur système |
| `WA_PHONE_NUMBER_ID` | Meta uniquement : identifiant du numéro |
| `WA_APP_SECRET` | Meta uniquement : clé secrète de l'app (signature des webhooks) |
| `WA_VERIFY_TOKEN` | le jeton de vérification donné par Claude |
| `ANTHROPIC_API_KEY` | clé API Anthropic (console.anthropic.com, avec du crédit) |
| `ELEVENLABS_API_KEY` | clé API ElevenLabs |
| `ELEVENLABS_VOICE_ID` | optionnel : voix Noa (OFUMrP8Wu80tRpkijy78) par défaut |
| `BIONORA_TEAM_WHATSAPP` | numéro(s) de l'équipe Bio Nora, format 2217XXXXXXXX (plusieurs : séparés par des virgules) |
| `WA_OWNER_WHATSAPP` | ton numéro perso pour les alertes, format 2217XXXXXXXX |
| `WAVE_MERCHANT_LINK` | lien de paiement de ton compte Wave marchand (sans API) : le client paie puis envoie la capture, transmise à l'équipe et à toi |
| `WAVE_API_KEY` | (si un jour tu as l'API) clé API Wave Business (business.wave.com → Développeurs) : les liens de paiement passent par ton Wave marchand |
| `WAVE_WEBHOOK_SECRET` | secret du webhook Wave (URL : https://salyboutik.vercel.app/api/wave/webhook, événements checkout) |
| `WA_PAYMENT_EMAIL` | seulement si Wave n'est pas configuré (repli SasPay) |

Optionnel : `WA_AGENT_ENABLED=false` (coupe l'agent), `WA_HUMAN_PAUSE_HOURS` (8 par défaut),
`WA_AGENT_MODEL` (claude-sonnet-5-5 par défaut), `ELEVENLABS_TTS_MODEL` (eleven_v3), `WA_TEAM_TEMPLATE` (nouvelle_commande).

Après avoir ajouté les variables : **Redeploy** dans Vercel.

## Option sans Meta : Evolution API + n8n (WA_PROVIDER=evolution)

Serveur gratuit (Oracle Cloud Always Free) installé automatiquement par un script cloud-init :
Evolution API (WhatsApp relié par QR code), n8n (flux « Bio Nora — WhatsApp vers agent IA ») et HTTPS (Caddy + sslip.io).
Evolution → n8n → `https://salyboutik.vercel.app/api/whatsapp/webhook?token=<WA_VERIFY_TOKEN>` → l'agent répond via Evolution.

Variables Vercel : `WA_PROVIDER=evolution`, `WA_EVO_URL=https://evo.<IP>.sslip.io`, `WA_TOKEN=<clé Evolution>`,
`WA_EVO_INSTANCE=bionora` (par défaut). Attention : connexion non officielle (risque de blocage du numéro par WhatsApp).

## Option gratuite : API Meta directe (WA_PROVIDER=meta)

Le numéro Bio Nora (+221 75 576 70 63) est en coexistence dans le compte WhatsApp Business « Bio Nora »
(ID 1089732683835826, portefeuille bionora_officiel). L'agent retrouve seul l'identifiant du numéro.

1. developers.facebook.com/apps → Créer une app (cas d'usage WhatsApp), portefeuille bionora_officiel.
2. business.facebook.com → Paramètres → Utilisateurs système → ajouter un admin, lui attribuer l'app et le
   compte WhatsApp « Bio Nora » (contrôle total), générer un jeton sans expiration avec
   whatsapp_business_messaging + whatsapp_business_management → Vercel `WA_TOKEN`.
3. App → Paramètres → Général → Clé secrète → Vercel `WA_APP_SECRET`.
4. App → WhatsApp → Configuration → Webhook : URL ci-dessous + `WA_VERIFY_TOKEN`, cocher `messages`
   et `smb_message_echoes`. Passer l'app en mode « Live » (politique : https://salyboutik.vercel.app/confidentialite).
5. Ouvrir `https://salyboutik.vercel.app/api/whatsapp/setup?token=<WA_VERIFY_TOKEN>` : abonne l'app au compte
   et affiche ce qui manque.

## Adresse du webhook

- 360dialog : `https://salyboutik.vercel.app/api/whatsapp/webhook?token=<WA_VERIFY_TOKEN>`
- Meta : URL `https://salyboutik.vercel.app/api/whatsapp/webhook`, jeton de vérification = `WA_VERIFY_TOKEN`,
  champs à cocher : `messages` (et `smb_message_echoes` en coexistence).

## Modèle de message pour l'équipe

WhatsApp n'autorise un message libre que dans les 24 h qui suivent le dernier message reçu de ce numéro.
Pour que les commandes arrivent toujours à l'équipe, crée dans WhatsApp Manager un modèle :

- Nom : `nouvelle_commande` — Catégorie : **Utilité** — Langue : **Français**
- Corps : `Nouvelle commande Bio Nora : {{1}}`

## Tester

1. Écris « Salam » au numéro depuis un autre téléphone.
2. Demande les produits, commande 2 produits (livraison offerte), confirme par « oui ».
3. L'équipe doit recevoir la commande ; la ligne apparaît dans la table `wa_order`.
4. Envoie un vocal en wolof : la réponse doit revenir en vocal.
