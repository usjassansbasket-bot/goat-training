# GoaTraining

Application d'entraînement (course, basket, musculation), installable comme une appli sur téléphone (PWA).
Les données restent sur l'appareil (IndexedDB).

## Lancer

```bash
npm install
npm run dev      # développement
npm test         # tests (logique : stockage, séances, charge, objectifs, Garmin, moteur muscu)
npm run build    # version de production dans dist/
```

## Organisation

- `src/lib/store.js` : **seul** accès aux données (`list`, `get`, `save`, `saveMany`, `remove`, `subscribe`).
  Chaque objet reçoit `id` (UUID), `created_at`, `updated_at`.
- `src/lib/sessions.js` : séances (types, validation, résumé de la semaine, doublons du jour).
- `src/lib/load.js` : charge = durée × effort ; vues jour, semaine, mois et préparation d'une course.
- `src/lib/goals.js` : objectifs (priorités A/B/C, courses à étapes).
- `src/lib/garmin.js` : import du CSV Garmin Connect (français ou anglais).
- `src/lib/exercises.js`, `src/lib/engine.js` : catalogue muscu, modèles de départ et moteur de proposition de séance.
- `src/pages/`, `src/ui/` : interface (design system Astryx).
- `src/themes/` : couleurs d'accent (thèmes Astryx ; après modification, `npx astryx theme build <fichier>`).

## À venir

- Comptes et synchronisation (Supabase).
- Publication App Store via Capacitor.
