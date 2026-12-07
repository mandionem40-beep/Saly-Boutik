# Saly Boutik

Ta boutique en une page : vitrine publique, QR Code, espace commerçant et panel administrateur.

Stack : TanStack Start (React 19) · Tailwind · Supabase (base de données, authentification, stockage) · déploiement Vercel.

## Lancer en local

```bash
npm install
cp .env.example .env   # puis remplir les valeurs
npm run dev            # http://localhost:3000
```

## Déployer sur Vercel

1. Vercel → **Add New… → Project** → importer ce dépôt GitHub.
2. Framework : laisser la détection automatique (Build Command `npm run build`).
3. **Environment Variables** : copier toutes les variables de `.env.example` avec leurs vraies valeurs.
4. **Deploy**.

## Réglages Supabase (Authentication)

- **URL Configuration** : *Site URL* = l'adresse du site (ex. `https://salyboutik.com` ou l'URL `.vercel.app`) ;
  *Redirect URLs* : ajouter `https://VOTRE-DOMAINE/**` et `http://localhost:3000/**`.
- **Providers → Google** : activer et coller l'ID client / secret Google si la connexion Google est souhaitée.
- **Emails** : pour la confirmation par code, ajouter `{{ .Token }}` dans le modèle « Confirm signup »,
  ou désactiver « Confirm email » pour une inscription immédiate.

## Paiements

Les notifications (IPN) arrivent sur :

- PayTech : `https://VOTRE-DOMAINE/api/paytech/ipn`
- PayDunya : `https://VOTRE-DOMAINE/api/paydunya/ipn`
- Chariow (Pulse « Vente réussie ») : `https://VOTRE-DOMAINE/api/chariow/pulse`

Les clés de chaque fournisseur se saisissent dans **Admin → Paramètres** (chiffrées en base).
Pour Chariow, créer dans Chariow un produit par forfait au même prix, puis coller son ID
dans **Admin → Offres → Produit Chariow**.

Mettre à jour ces URL dans les tableaux de bord PayTech / PayDunya après le premier déploiement.

## Structure

- `src/routes` : pages (site public, `/b/:slug` vitrines, `/espace` commerçant, `/admin` panel).
- `src/components` : interface.
- `src/lib` : logique métier et fonctions serveur.
- `src/shim` : couche de compatibilité qui fournit l'ancienne API Base44 au-dessus de Supabase.
