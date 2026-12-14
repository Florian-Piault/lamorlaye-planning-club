# Traçabilité suppression d'une saison → lots → tests

> Référence : [spec de la suppression d'une saison](../.plan/suppression-saison/spec.md), [`.plan/suppression-saison/lots.md`](../.plan/suppression-saison/lots.md) (lot L38). Les versions précédentes restent dans [`TRACABILITE.md`](TRACABILITE.md) (v1.0), [`TRACABILITE-V1.1.md`](TRACABILITE-V1.1.md) à [`TRACABILITE-V1.4.md`](TRACABILITE-V1.4.md).
>
> Chaque critère est rattaché au lot qui l'implémente et aux tests qui le vérifient.

**Légende** (comme pour la v1.4)

- `E:` Playwright (`e2e/*.spec.ts`), sous Chromium et WebKit — `pnpm test:e2e`. Nom du test entre guillemets, `›` sépare le `describe` du test.
- `V:` Vitest (`src/**/*.test.ts`) — `pnpm test`.
- `M:` recette manuelle (`docs/RECETTE.md`, numéro de ligne).

## Critères d'acceptation (L38)

| Critère | Lot | Tests |
|---|---|---|
| Migration : table `season_deletions`, exception dans les déclencheurs de suppression et dans celui de modification des saisons (passage « terminée » → « en cours » seulement), sans toucher aux données | L38 | V: `src/db/migrations.test.ts` « migration 0013 : suppression d'une saison › ajoute la table vide sans toucher aux données ni aux déclencheurs d'insertion » (base 1.4.0 remplie, saison terminée avec cours en deux versions, changement d'une semaine précise, fermeture, indisponibilité datée, plage d'élève), « … › autorise la suppression d'une saison inscrite et la remise en cours de la précédente » |
| Une saison terminée reste protégée hors suppression (suppression de la saison ou de ses lignes, remise en cours, autre changement pendant la suppression d'une autre saison ; pendant sa propre suppression, un cours n'admet que sa version précédente vidée) | L38 | V: `src/db/migrations.test.ts` « migration 0013 : suppression d'une saison › une saison terminée reste protégée hors suppression » ; `src/db/readOnly.test.ts` « saison archivée en lecture seule : repositories › refuse toute modification de la saison elle-même », « … › seule la suppression de la saison entière est permise (§8.1) » |
| Dépôt : saison en cours avec une saison terminée, la plus récente repasse en cours telle qu'elle était, modifiable ; autres saisons et niveaux intacts ; tout le contenu de la saison supprimé (cours, changements d'une semaine précise, fermetures, indisponibilités datées comprises) | L38 | V: `src/db/repositories/seasonDeletion.test.ts` « suppression d'une saison › saison en cours : la saison terminée la plus récente repasse en cours, telle quelle » |
| Une seule transaction : un échec en cours de suppression (sur la remise en cours) ne change rien | L38 | V: `src/db/repositories/seasonDeletion.test.ts` « suppression d'une saison › une seule transaction : un échec sur la remise en cours ne change rien » (déclencheur de test qui refuse la remise en cours, après toutes les suppressions) |
| Dépôt : saison terminée supprimée, la saison en cours reste en cours ; version précédente des cours vidée en chemin | L38 | V: `src/db/repositories/seasonDeletion.test.ts` « suppression d'une saison › saison terminée : la saison en cours reste en cours, rien d'autre ne change » |
| Dépôt : seule saison supprimée, plus aucune saison, niveaux conservés | L38 | V: `src/db/repositories/seasonDeletion.test.ts` « suppression d'une saison › seule saison : le club n'a plus de saison, les niveaux restent » |
| Dépôt : un élève recopié garde sa fiche (et ses groupes) dans l'autre saison | L38 | V: `src/db/repositories/seasonDeletion.test.ts` « suppression d'une saison › un élève recopié garde sa fiche dans les autres saisons » |
| Récapitulatif chiffré sans les lignes à zéro ; « cours » = planning habituel (changements d'une semaine précise non comptés) | L38 | V: `src/domain/seasonDeletion.test.ts` « suppression d'une saison : récapitulatif › donne les comptes dans l'ordre, sans les lignes à zéro » ; `src/db/repositories/seasonDeletion.test.ts` « récapitulatif de la suppression › compte les fiches, les cours du planning habituel et les fermetures de la saison » |
| Élèves inscrits dans aucune autre saison (règle des doublons), ligne absente si aucun | L38 | V: `src/domain/seasonDeletion.test.ts` « suppression d'une saison : élèves inscrits dans aucune autre saison › suit la règle des doublons : nom et prénom sans casse ni accents, date si connue des deux », « suppression d'une saison : récapitulatif › distingue les élèves inscrits dans aucune autre saison, ligne absente si aucun » ; `src/db/repositories/seasonDeletion.test.ts` « récapitulatif de la suppression › distingue les élèves inscrits dans aucune autre saison (règle des doublons) » |
| Conséquence sur la saison en cours selon le cas | L38 | V: `src/domain/seasonDeletion.test.ts` « suppression d'une saison : conséquence sur la saison en cours › saison en cours : la saison terminée la plus récente redevient la saison en cours », « … › seule saison : le club n'aura plus de saison », « … › saison terminée : rien » |
| Nom à retaper : casse respectée, espaces de début et de fin ignorés | L38 | V: `src/domain/seasonDeletion.test.ts` « suppression d'une saison : nom à retaper › respecte la casse et ignore les espaces de début et de fin » ; E: `saisons.spec.ts` « suppression d'une saison › supprime la saison en cours après une duplication : la précédente redevient modifiable » (bouton grisé sur une saisie partielle, actif sur « 2027-2028 » entouré d'espaces) |
| Fiche de la saison : bouton « Supprimer la saison », fenêtre (récapitulatif, conséquence et avertissement en description, nom à retaper, « Annuler »), toast, retour à la saison en cours, focus sur la liste des saisons ; focus rendu au bouton après « Annuler » et Échap ; fenêtre ouverte une fois les comptes lus (description déjà le récapitulatif quand le champ prend le focus) ; message d'erreur sous les boutons sans les déplacer | L38 | E: `saisons.spec.ts` « suppression d'une saison › supprime la saison en cours après une duplication : la précédente redevient modifiable » (description et focus relevés à l'instant de l'ouverture ; échec simulé en base, position du bouton comparée) |
| Pile Annuler / Rétablir des imports vidée si la saison en cours est supprimée, gardée sinon | L38 | V: `src/features/referentiels/saison/removeSeason.test.ts` « suppression d'une saison depuis sa fiche : pile d'annulation des imports › vide la pile des imports quand la saison en cours est supprimée », « … › garde la pile des imports quand une saison terminée est supprimée », « … › ne vide rien si la suppression échoue ». La pile du planning est recréée à chaque affichage du planning : aucun test ne peut la voir survivre à la suppression |
| Saison terminée supprimée depuis l'interface : retour à la saison en cours, saison absente de la liste et du sélecteur | L38 | E: `saisons.spec.ts` « suppression d'une saison › supprime une saison terminée depuis sa fiche : retour à la saison en cours » |
| Bouton présent en consultation seule (saison terminée) | L38 | E: `saisons.spec.ts` « saisons › une saison archivée n'est modifiable par aucun écran » |
| Seule saison supprimée : accueil « Avant de construire le planning », titre de l'accueil au focus, demande de focus non rejouée après un rechargement | L38 | E: `saisons.spec.ts` « suppression d'une saison › supprime la seule saison : retour à l'accueil » |

## Correctifs

| Critère | Tests |
|---|---|
| Mise à jour d'une base d'avant la 1.3 dont une saison terminée a un cours en deux versions : la migration des groupes (effectif maximum facultatif) aboutit, cours et lien vers la version précédente intacts, lecture seule gardée | V: `src/db/migrations.test.ts` « migration 0008 : niveaux du club et effectif maximum facultatif › migre une saison archivée qui a un cours en deux versions » |
| Demande de suppression (court, moniteur, élève…) fermée sans supprimer (Échap, « Annuler ») : focus rendu au bouton « Supprimer » | E: `socle.spec.ts` « garde des modales › focus sur le premier champ, ou sur « Annuler » pour une suppression » |

## Non prouvé ou hors d'atteinte des tests

- **Base de l'application installée** (SQLite 3.46, écritures groupées par `db_batch`) : migration et suppression vérifiées sous sql.js seulement ; dans l'application installée, M: 7.3.
