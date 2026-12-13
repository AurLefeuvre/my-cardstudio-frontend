---
name: nextjs-simple-best-practices
description: Bonnes pratiques Next.js (App Router, Next 15/16) avec un code simple et lisible. À utiliser pour écrire, relire ou refactorer du code Next.js.
---

# Next.js — bonnes pratiques & code simple

Objectif : du code **correct, lisible et minimal**. En cas de doute, choisir la solution la plus simple qui fonctionne. Pas d'abstraction tant qu'un besoin réel ne s'est pas répété au moins 2-3 fois.

## 1. Principes de simplicité

### Principes de conception

- **KISS** (Keep It Simple, Stupid) : entre deux solutions qui marchent, choisir celle qu'un développeur junior comprend en 30 secondes.
- **YAGNI** (You Aren't Gonna Need It) : ne pas coder pour un besoin hypothétique (« au cas où on change de base de données », « si un jour on a plusieurs langues »). Implémenter ce qui est demandé, rien de plus.
- **Règle de trois** : dupliquer une fois, c'est acceptable. Factoriser seulement à la troisième occurrence, quand le motif commun est clair.
- **Duplication plutôt que mauvaise abstraction** : un peu de code répété coûte moins cher qu'une abstraction générique avec des options et des `if` pour chaque cas.
- **Le code le plus simple qui fonctionne** : commencer par la version directe, la faire marcher, puis améliorer seulement si un problème réel apparaît (lenteur mesurée, bug, besoin nouveau).
- **Pas d'optimisation prématurée** : mesurer avant d'optimiser (cache, mémoïsation, `useMemo`/`useCallback`).
- **Explicite plutôt qu'implicite** : préférer un flux lisible de haut en bas à de la magie (décorateurs, conventions cachées, métaprogrammation).
- **Composition plutôt que configuration** : plusieurs petits composants simples plutôt qu'un composant géant piloté par des dizaines de props.
- **Moindre surprise** : le code fait ce que son nom annonce, sans effet de bord caché.

### Avant de choisir une implémentation, se demander

1. Quelle est la solution la plus directe ? Pourquoi ne suffirait-elle pas ?
2. Next.js ou React le fait-il déjà nativement ?
3. Cette abstraction, cette couche ou cette dépendance répond-elle à un besoin **actuel** ?
4. Le code sera-t-il facile à supprimer ou à modifier plus tard ?
5. Si deux approches se valent, choisir celle avec le moins de fichiers, de concepts et de dépendances.

Si une solution plus complexe est vraiment nécessaire, l'expliquer en une phrase (commentaire ou message de commit).

### Règles concrètes

- Préférer les fonctionnalités natives de Next.js et de React avant d'ajouter une librairie.
- Pas de gestionnaire d'état global (Redux, Zustand…) sauf besoin avéré. Utiliser l'URL (searchParams), le serveur et `useState` local.
- Pas de couche "services / repositories / factories" par défaut : une fonction dans `lib/` suffit.
- Un composant = un fichier, nommé clairement. Fonctions courtes, noms explicites, pas de commentaires qui répètent le code.
- TypeScript strict, mais types simples : éviter les génériques complexes et les types utilitaires imbriqués.
- Supprimer le code mort, les `console.log` et les dépendances inutilisées.

## 2. Structure de projet

```
app/
  layout.tsx          # layout racine (html, body, polices)
  page.tsx            # page d'accueil
  (marketing)/        # groupe de routes (n'apparaît pas dans l'URL)
  dashboard/
    page.tsx
    loading.tsx       # état de chargement (Suspense automatique)
    error.tsx         # erreur du segment ('use client' obligatoire)
  api/.../route.ts    # route handlers (seulement si une API HTTP est nécessaire)
components/           # composants réutilisables
lib/                  # accès données, utilitaires, server actions
```

- Fichiers spéciaux : `page`, `layout`, `loading`, `error`, `not-found`, `route`, `template`, `default`.
- Garder les composants propres à une route à côté de cette route (colocation) ; ne monter dans `components/` que ce qui est partagé.
- Alias d'import `@/` plutôt que `../../..`.

## 3. Server vs Client Components

**Par défaut : Server Component.** N'ajouter `'use client'` que si le composant a besoin de :

- état ou effets (`useState`, `useEffect`, `useReducer`…),
- gestionnaires d'événements (`onClick`, `onChange`…),
- API navigateur (`window`, `localStorage`…),
- hooks client (`useRouter`, `usePathname`, `useSearchParams`).

Règles :

- Placer `'use client'` le plus bas possible dans l'arbre : extraire uniquement le petit morceau interactif (bouton, formulaire) dans un composant client.
- Un Server Component peut être passé en `children` à un Client Component.
- Les props passées du serveur au client doivent être sérialisables : pas de fonctions (sauf Server Actions), pas de classes, pas de `Date` sans précaution.
- Ne jamais importer de code serveur (DB, secrets) dans un fichier client. Ajouter `import 'server-only'` dans les modules sensibles de `lib/`.
- Variables d'environnement : seules celles préfixées `NEXT_PUBLIC_` sont exposées au navigateur.

## 4. APIs asynchrones (Next 15+)

`params`, `searchParams`, `cookies()`, `headers()` et `draftMode()` sont asynchrones :

```tsx
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // ...
}
```

Dans un Client Component, utiliser `React.use(params)` ou les hooks (`useParams`, `useSearchParams`).

## 5. Récupération de données

- Charger les données **dans les Server Components**, directement (`await db.query(...)` ou `await fetch(...)`). Pas de `useEffect` + `fetch` pour des données initiales.
- Lancer les requêtes indépendantes en parallèle :
  ```tsx
  const [user, posts] = await Promise.all([getUser(id), getPosts(id)]);
  ```
- Éviter les cascades (waterfalls) : ne pas `await` dans une boucle si les appels sont indépendants.
- Dédupliquer une fonction appelée par plusieurs composants d'un même rendu avec `React.cache`.
- Utiliser `<Suspense>` (ou `loading.tsx`) pour afficher vite le reste de la page pendant qu'une partie lente charge.
- Pour les données côté client qui changent souvent, seulement alors envisager SWR ou TanStack Query.

## 6. Mutations : Server Actions

- Pour les formulaires et mutations internes à l'app, préférer les **Server Actions** à une route API.
  ```tsx
  // lib/actions.ts
  "use server";
  import { revalidatePath } from "next/cache";

  export async function createTodo(formData: FormData) {
    const title = String(formData.get("title") ?? "").trim();
    if (!title) return { error: "Titre requis" };
    await db.todo.create({ data: { title } });
    revalidatePath("/todos");
  }
  ```
- **Toujours** valider les entrées (zod si besoin) et vérifier l'authentification / les droits **dans l'action** : une Server Action est un endpoint public.
- Après une mutation : `revalidatePath` / `revalidateTag`, puis éventuellement `redirect()`.
- États de formulaire : `useActionState` et `useFormStatus` plutôt qu'un état maison.

## 7. Route Handlers

- Seulement pour une vraie API HTTP : webhooks, appels depuis une app mobile ou un tiers, flux de fichiers.
- Ne pas appeler ses propres route handlers depuis un Server Component : appeler directement la fonction de `lib/`.
- Fichier `app/api/<nom>/route.ts` exportant `GET`, `POST`… ; retourner `Response.json(...)`.

## 8. Cache et rendu

- Comprendre ce qui est statique ou dynamique : utiliser `cookies()`, `headers()` ou `searchParams` rend la route dynamique.
- Next 16 / Cache Components : marquer explicitement ce qui doit être mis en cache avec `'use cache'`, et régler la durée avec `cacheLife()` / invalider avec `cacheTag()`.
- Ne pas sur-optimiser le cache au départ : commencer simple, mesurer, puis ajuster.

## 9. Gestion des erreurs

- `error.tsx` par segment pour les erreurs inattendues ; `not-found.tsx` + `notFound()` pour les ressources absentes.
- `redirect()` et `notFound()` lèvent une exception interne : ne pas les envelopper dans un `try/catch` qui l'avalerait.
- Dans les Server Actions, retourner les erreurs attendues (validation) sous forme d'objet plutôt que de lever une exception.

## 10. Métadonnées et SEO

- Exporter `metadata` (statique) ou `generateMetadata` (dynamique) depuis `layout.tsx` / `page.tsx`. Pas de `<head>` manuel.
- Images OpenGraph : fichier `opengraph-image.tsx` avec `ImageResponse` de `next/og`.
- `sitemap.ts` et `robots.ts` dans `app/`.

## 11. Images, polices, scripts

- Toujours `next/image` plutôt que `<img>` ; fournir `width`/`height` ou `fill` + `sizes`. `priority` uniquement pour l'image principale au-dessus de la ligne de flottaison.
- Polices via `next/font` (Google ou locale), déclarées une fois dans le layout racine.
- Scripts tiers via `next/script` avec la stratégie adaptée (`afterInteractive`, `lazyOnload`).

## 12. Performance et bundle

- Garder les gros paquets côté serveur ; importer dynamiquement (`next/dynamic`) les composants client lourds rarement affichés.
- Importer précisément (`import { x } from 'lib'`) et éviter les fichiers "barrel" géants côté client.
- Runtime Node.js par défaut ; Edge seulement si un besoin précis le justifie.

## 13. Erreurs d'hydratation

Causes fréquentes : `Date.now()` / `Math.random()` au rendu, accès à `window` pendant le rendu, HTML invalide (`<div>` dans `<p>`), extensions navigateur. Solution : déplacer la valeur côté client dans un `useEffect`, ou la calculer côté serveur et la passer en prop.

## 14. Checklist avant de livrer

- [ ] `'use client'` seulement là où c'est nécessaire, le plus bas possible
- [ ] Données chargées côté serveur, en parallèle, avec Suspense si lent
- [ ] Server Actions validées et protégées (auth + droits)
- [ ] Pas de secret ni de code DB importé côté client
- [ ] `next/image`, `next/font`, métadonnées en place
- [ ] Aucune abstraction ou dépendance non justifiée
- [ ] `next build` et le lint passent sans erreur ni avertissement
