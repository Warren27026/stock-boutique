# Réserve — gestion de stock boutique

Application web de gestion de stock pour une boutique de vêtements et de chaussures, prix en franc CFA.
Stack : React 19 + Vite + TypeScript strict, Tailwind CSS v4, composants maison au format shadcn/ui,
Framer Motion, Recharts, Supabase (Postgres, Auth, Storage, Realtime).

## 1. Supabase

1. Créez un projet sur supabase.com.
2. **SQL Editor** : collez et exécutez `supabase/schema.sql` (relancez-le en entier après chaque mise à jour, il est rejouable).
   Il crée la table `articles`, la vente atomique, les profils, l'équipe (`membres`), les règles d'accès,
   le bucket photos et le temps réel.
3. **Authentication > Sign In / Providers** : laissez **Allow new users to sign up** activé.
4. Le **premier compte créé** devient gérant automatiquement. Les comptes suivants arrivent sur un écran
   « Compte créé » jusqu'à ce que le gérant les valide dans **Réglages > Équipe**.

## Connexion

Connexion par **email et mot de passe** uniquement, avec création de compte et « mot de passe oublié ».
Dans Supabase > Authentication > Sign In / Providers > Email, désactivez « Confirm email » si vous voulez
que les comptes soient utilisables sans cliquer sur le lien de confirmation.

**Authentication > URL Configuration** : mettez l'adresse du site en *Site URL* et ajoutez dans *Redirect URLs* :
`http://localhost:5173/**` et `https://votre-site.netlify.app/**`. Sans cela, les liens de confirmation et
« mot de passe oublié » renvoient vers la mauvaise adresse.

**Session permanente** : la session est gardée dans le navigateur et renouvelée automatiquement. La personne
reste connectée jusqu'à ce qu'elle clique sur « Se déconnecter ». Ne configurez pas de « Time-box » ni
d'« Inactivity timeout » dans Authentication > Sessions.

## 2. Variables d'environnement

Copiez `.env.example` en `.env.local` et remplissez avec **Project Settings > API** :

| Variable | Valeur |
|---|---|
| `VITE_SUPABASE_URL` | Project URL (`https://xxxx.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | clé `anon` / publishable (jamais la `service_role`) |
| `VITE_SHOP_NAME` | optionnel, nom affiché |
| `VITE_DEVISE` | optionnel, `XAF` (défaut, franc CFA Afrique centrale) ou `XOF` (Afrique de l'Ouest) |

La clé anon est publique par conception : la sécurité repose sur les politiques RLS du script SQL.

## 3. Lancer en local

```bash
npm install
npm run dev
```

## 4. Déployer

**Vercel** : importez le dépôt GitHub, preset « Vite », ajoutez les variables de la section 2 dans
Settings > Environment Variables, déployez. `vercel.json` gère les routes de l'application.

**Netlify** : importez le dépôt, `netlify.toml` fixe la commande (`npm run build`) et le dossier (`dist`).
Ajoutez les mêmes variables dans Site configuration > Environment variables.

Pensez à ajouter l'URL de production dans Supabase > Authentication > URL Configuration.

## Catégories

Les catégories sont dans la table `categories`. Cinq sont créées au départ (Vêtement Homme, Vêtement Femme,
Chaussures Homme, Chaussures Femme, Accessoires). Tout membre peut en ajouter, depuis le formulaire
d'article (« + Nouvelle ») ou dans Réglages > Catégories. Chacune a une couleur et un type de tailles
(vêtement, pointures, taille unique ou saisie libre). Seul le gérant peut renommer ou supprimer, et une
catégorie encore utilisée par des articles ne peut pas être supprimée. Renommer met à jour les articles.

## Mise à jour : réservations, inventaire et sauvegardes

Avant de déployer cette version, ouvrez le SQL Editor du projet Supabase existant et exécutez
`supabase/migrations/20261218_reservations_inventaire_sauvegarde.sql` en entier. La migration ajoute
les champs de réservation et le journal ; elle ne supprime pas les articles existants. L'application
mise à jour dépend de ces nouvelles colonnes pour enregistrer les articles.

- **Réservations** : dans Modifier, choisissez « Réservé », puis renseignez si nécessaire le client,
  son téléphone et une date limite. L'accueil signale les échéances arrivées ou dépassées.
- **Inventaire** : dans Stock > Inventaire, saisissez la quantité comptée et corrigez chaque écart.
  Une quantité modifiée entre-temps doit être recomptée avant correction. Zéro est accepté.
- **Sauvegarde** : dans Réglages, un gérant peut télécharger un fichier contenant les articles,
  catégories et photos. Ce fichier contient des coordonnées clients : conservez-le en lieu sûr.
  Faites la sauvegarde quand personne ne modifie le stock. Les comptes, réglages et l'historique ne
  sont pas inclus. La restauration peut ajouter les articles manquants ou rétablir les valeurs des
  articles présents dans le fichier après confirmation ; elle ne supprime pas les autres articles et
  ne modifie pas les catégories existantes.
- **Historique** : accessible aux gérants dans Réglages, il enregistre les changements d'articles à
  partir de l'installation de la migration et affiche les 100 opérations les plus récentes.

## Accueil et WhatsApp

- **Accueil** : encaissé du jour (comparé à hier), objectif du jour avec anneau de progression
  (enregistré sur l'appareil), record de la meilleure journée, actions rapides, meilleures ventes,
  réservations en cours avec leur ancienneté, articles en stock depuis plus de 45 jours à mettre en avant.
- **WhatsApp** (menu Exporter, accueil et fiche article) :
  - rapport chiffré du jour et de la période ;
  - fichier Excel : feuille de partage sur téléphone, téléchargement + WhatsApp Web sur ordinateur ;
  - catalogue des articles en stock à envoyer aux clients ;
  - fiche d'un article avec sa photo ;
  - message « Promo −20 % » pour un article qui dort.
- **Dupliquer** un article (même photo et mêmes infos) pour saisir vite une autre taille ou couleur.

## Règles de calcul

- Les prix sont en franc CFA, arrondis au franc. Les remises rapides de la caisse sont arrondies à 50 F.

- `prix_vendu_reel` est un prix **unitaire**. Le CA d'une ligne vendue vaut `prix_vendu_reel × quantite`.
- Vendre une partie d'un lot (quantité > 1) décrémente la ligne en stock et crée une ligne « Vendu » avec la quantité vendue.
- Chiffre d'affaires : somme des ventes de la période choisie.
- Valeur du stock : `prix_affiche × quantite` des articles « En stock ».
- Bénéfice net estimé : `(prix_vendu_reel − prix_achat) × quantite`, uniquement sur les ventes dont le prix d'achat est connu (le tableau de bord signale les autres).
- Annuler une vente (badge > « Annuler la vente ») remet l'article en stock et efface prix réel et date.

## Raccourcis clavier (ordinateur)

`N` nouvel article · `/` recherche · `V` grille/liste · `1` à `4` navigation · `Ctrl+Entrée` enregistrer · `Échap` fermer.

## Arborescence

```
supabase/schema.sql          Script d'initialisation complet
src/
  App.tsx, main.tsx          Routes, garde d'authentification
  index.css                  Thème (clair/sombre), jetons de couleur
  types/                     Types base de données et domaine
  lib/                       Client Supabase, photos, stats, export, utilitaires
  context/                   Auth, articles (données + temps réel), UI, toasts
  hooks/                     Filtres, raccourcis, thème, media queries
  components/ui/             Primitives (bouton, champ, overlay, menu, onglets…)
  components/layout/         Barre latérale, barre d'onglets mobile, en-têtes
  components/articles/       Carte, ligne, formulaire, vente, détail, filtres
  components/dashboard/      Cartes de stats, graphiques, export
  pages/                     Tableau de bord, Stock, Ventes, Réglages, Connexion
```
