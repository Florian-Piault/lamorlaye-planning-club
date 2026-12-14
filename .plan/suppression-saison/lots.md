# Lots

## L38 — Suppression d'une saison

- Migration : table `season_deletions` et exception dans les déclencheurs de lecture seule (suppression, réactivation de la précédente) ; tests de migration (une saison terminée reste protégée hors suppression).
- Dépôt `deleteSeason` (`src/db/repositories/seasons.ts`) : ordre des suppressions, réactivation de la saison terminée la plus récente, une transaction ; tests (saison en cours avec et sans précédente, saison terminée, seule saison, niveaux et autres saisons intacts, élève recopié gardé dans l'autre saison).
- Comptes du récapitulatif, élèves inscrits dans aucune autre saison (domaine, avec la règle de doublon) ; tests.
- Fiche de la saison : bouton, fenêtre de confirmation (récapitulatif, conséquence, nom à retaper), toast, retour à la saison en cours ou à l'accueil, pile d'annulation vidée.
- e2e : suppression de la saison en cours après une duplication (la précédente redevient modifiable) ; suppression de la seule saison (accueil).
- `docs/SPECS.md` (§8.1, glossaire) et `docs/CHANGELOG.md`.

**Fin** : `pnpm check` au vert.
