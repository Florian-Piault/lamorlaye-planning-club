# Découpage des retours du club en lots

> Référence : [spec](spec.md) — 29/11/2026

## Principes

- Chaque lot laisse une application qui démarre et apporte quelque chose d'utilisable ou de vérifiable.
- **Commande de vérification** : un lot est terminé quand `pnpm check` passe en local (lint, typecheck, Vitest, Playwright).
- **Points de test** (spec, « Testing Decisions ») : Vitest pour le moteur de propositions, les conflits, la composition, l'import et les migrations ; Playwright pour ce qui se voit, données posées par `seedPlanning` (`src/test/e2e.ts`), aides dans `e2e/support/`.
- **Données avant écrans.** L23 et L24 posent les migrations ; les lots suivants ne touchent plus au schéma, sauf L27 (une colonne de saison).
- **Ordre décidé** : d'abord les compléments sans moteur (L23 à L27), puis les propositions (L28, L29), une fois reçus le document et le planning réels du club.
- Chaque lot amende la section de `docs/SPECS.md` qu'il touche et la traçabilité (`docs/TRACABILITE*.md`). Un lot qui s'écarte de la spec amende aussi `spec.md` dans le même commit.
- Ids uniques dans le dépôt : commits `feat: L<n> — <Titre>`. Le dernier lot livré est L22 ; ce découpage commence à L23.
- Taille relative : **S** (quelques jours), **M** (environ 1 semaine), **L** (environ 2 semaines).

## Vue d'ensemble

```
L23 Fiche élève ──────────┬──► L25 Contrôles de groupe ──┐
L24 Niveaux et effectif ──┤                               │
                          └──► L26 Restitution ───────────┼──► L28 Propositions ──► L29 Propositions ──► L30 Finitions
L27 Limite de courts ─────────────────────────────────────┘     pour un groupe        pour tous
```

| Lot | Contenu | Taille | Dépend de | Critères |
|---|---|---|---|---|
| L23 | Sexe, catégorie et durée payée de l'élève | M | — | CA-1.3, CA-2.1, CA-2.2 |
| L24 | Niveaux du club et effectif facultatif | M | — | CA-1.2, CA-1.4 |
| L25 | Contrôles de durée et répartition des groupes | S | L23 | CA-1.1, CA-1.5 |
| L26 | Restitution : compteurs et filtres | S | L24 | CA-4.1 |
| L27 | Limite de courts simultanés | S | — | CA-3.3 |
| L28 | Propositions de créneaux pour un groupe | L | L23, L27 | CA-3.1, CA-3.2, CA-3.4 |
| L29 | Propositions pour tous les groupes et non placés | M | L28 | CA-4.2 |
| L30 | Finitions | S | tous | — |

Vagues possibles :

1. **L23**, **L24** et **L27** en parallèle : fiche élève et import ; référentiel des niveaux et table des groupes ; saison et conflits. Deux migrations distinctes : numéroter dans l'ordre de fusion.
2. **L25** et **L26** en parallèle : page du groupe ; listes des groupes et des élèves.
3. L28 puis L29, après réception des données du club.
4. L30.

---

## L23 — Sexe, catégorie et durée payée de l'élève (M)

**Objectif** : la fiche élève porte les trois informations demandées par le club, saisies ou importées. Spec : user stories 1 à 10 ; « Implementation Decisions » : Schéma élève, Catégorie proposée, Import.

- **Migration** : `sex`, `category`, `paid_minutes` sur `students` par `ALTER TABLE … ADD COLUMN`, avec contrôles de valeurs. Schéma Drizzle et snapshot.
- **Validation et dépôt** : les trois champs facultatifs, lecture et écriture.
- **Fiche élève** : trois listes (Sexe, Catégorie, Durée payée) ; catégorie pré-remplie d'après la date de naissance si elle est vide.
- **Liste des élèves** : colonnes et filtres Catégorie et Durée payée, combinables avec les filtres existants.
- **Import** : trois champs, synonymes de colonnes, valeurs reconnues, avertissement de ligne sur valeur inconnue.
- **Duplication, RGPD, sauvegarde** : les champs suivent l'élève.
- `seedPlanning` accepte les trois champs.
- `docs/SPECS.md` : glossaire, §3.5, §8 (fiche et liste), §9.1 (import).

**Critères d'acceptation**
- Vitest (`studentImport`) : « F », « fille », « G », « Garçon », « M » ; « enfant », « Adulte » ; « 1h », « 1h30 », « 60 », « 90 », « 1 h 30 » sont reconnus ; « 2h » donne un avertissement et laisse la valeur vide.
- Vitest (`seasonDuplication`, `rgpd`) : les trois champs sont recopiés et figurent dans l'export.
- Playwright : saisir une date de naissance de 9 ans propose « Enfant » ; changer pour « Adulte » puis enregistrer : la fiche rouverte montre « Adulte ».
- Playwright : importer un fichier avec les colonnes « Sexe », « Catégorie » et « Durée » renseigne les trois champs ; le filtre « Adulte » + « 1h30 » ne montre que les élèves attendus.
- Playwright : le jeu de démonstration, sans ces champs, n'affiche aucun nouvel avertissement.

## L24 — Niveaux du club et effectif facultatif (M)

**Objectif** : le référentiel par défaut est celui du club et un groupe peut n'avoir aucun effectif maximum. Spec : user stories 11 à 14 ; « Implementation Decisions » : Niveaux, Effectif maximum facultatif.

- **Niveaux** : `DEFAULT_LEVELS` et nouvelle migration : les 5 niveaux du club (UUID fixes) ; anciens niveaux par défaut supprimés s'ils sont inutilisés, désactivés sinon.
- **Effectif** : migration qui reconstruit `groups` avec `max_size` nullable, sur le modèle de `0005_student_phone_optional.sql` (dépendantes `group_students`, `lessons`, `lesson_exceptions`, déclencheurs de 0004 recréés). Schéma et snapshot.
- **Écrans** : champ « Élèves au maximum » facultatif sans valeur par défaut ; « N élèves » sans maximum partout où s'affiche « N / M » (liste et page du groupe, fiche élève, panneau du cours, grille, PDF) ; pas d'alerte « Groupe trop plein » sans maximum. Feuille d'appel : 2 lignes vierges sans maximum.
- **Import** : un groupe créé à l'import n'a plus de maximum par défaut (vérifier le chemin existant).
- `docs/SPECS.md` : §3.4, §3.5 bis, §7 (effectif dépassé), §8.

**Critères d'acceptation**
- Vitest (`migrations`) : sur une base peuplée avec groupes, composition, cours et exceptions, la migration conserve tout ; un niveau Galaxie utilisé par un élève est désactivé, un niveau inutilisé est supprimé ; les 5 niveaux du club sont présents, dans l'ordre.
- Vitest (`groups`) : sans maximum, aucune alerte d'effectif ; avec maximum, l'alerte reste.
- Playwright : créer un groupe sans maximum, y ajouter 10 élèves : la liste affiche « 10 élèves » sans icône « Groupe trop plein ».
- Playwright : sur une base neuve, le choix du niveau propose exactement les 5 niveaux du club.

## L25 — Contrôles de durée et répartition des groupes (S)

**Objectif** : en composant un groupe, le responsable voit les élèves qui n'ont pas payé la durée des cours et la répartition du groupe. Spec : user stories 15 à 18 ; « Implementation Decisions » : Durée d'un groupe, Répartition.

- Fonction de compatibilité de durée (domaine, à côté de `incompatibleLessons`).
- Composition : badge « durée différente » sur les candidats (avec la durée du cours en bulle), alerte des membres concernés, à côté de « hors disponibilités » ; ajout toujours possible.
- Ligne de répartition sous « Élèves du groupe ».
- `docs/SPECS.md` §8 : composition d'un groupe.

**Critères d'acceptation**
- Vitest (`composition`) : élève 1h30 dans un groupe dont le cours dure 1h → hors durée ; élève sans durée ou groupe sans cours → rien ; répartition « 2 filles, 1 garçon · 3 enfants » avec accords.
- Playwright : sur un groupe au cours d'1h, le candidat payé 1h30 porte le badge ; une fois ajouté, il est signalé dans « Élèves du groupe ».

## L26 — Restitution : compteurs et filtres (S)

**Objectif** : le responsable répond au club sur le nombre de groupes, par niveau, et repère ce qui reste à placer. Spec : user stories 19 à 22 ; « Implementation Decisions » : Restitution.

- Liste des groupes : compteur total, filtre « Niveau », décompte par niveau, indicateur « Aucun cours ».
- Liste des élèves : « Sans groupe » dans le filtre « Groupe ».
- `docs/SPECS.md` §8.

**Critères d'acceptation**
- Playwright (`seedPlanning` : 3 groupes Mini tennis dont un sans cours, 2 Initiation) : « 5 groupes » ; filtre « Mini tennis » → 3 lignes ; décompte « Mini tennis 3 · Initiation 2 » ; un seul « Aucun cours ».
- Playwright : « Sans groupe » ne montre que les élèves inscrits nulle part, et se combine avec la recherche.

## L27 — Limite de courts simultanés (S)

**Objectif** : le planning signale quand les cours occupent plus de courts que ceux réservés. Spec : user stories 23 à 25 ; « Implementation Decisions » : Limite de courts.

- Migration : `seasons.lesson_courts_max` (nullable). Réglage « Courts réservés aux cours » dans la fiche de la saison ; recopié à la duplication.
- Nouveau contrôle dans `conflicts` : un avertissement par cours concerné, dans la grille et le panneau « Avertissements ».
- `docs/SPECS.md` : §3.1, §7 (nouvelle ligne).

**Critères d'acceptation**
- Vitest (`conflicts`) : 2 cours simultanés avec limite 2 → rien ; 3 → un avertissement sur chacun des 3 ; réglage vide → rien ; séance annulée non comptée ; deux cours qui se suivent sans se chevaucher ne comptent pas ensemble.
- Vitest (`seasonDuplication`) : le réglage est recopié.
- Playwright : avec la limite à 2, placer un 3e cours en même temps fait apparaître « 3 courts occupés en même temps (2 réservés aux cours) » dans le panneau ; l'enregistrement reste possible.

## L28 — Propositions de créneaux pour un groupe (L)

**Objectif** : le responsable obtient, pour un groupe, une liste classée de créneaux possibles et en fait un cours en un geste. Spec : user stories 26 à 33 ; « Implementation Decisions » : Moteur de propositions, Fenêtre des propositions, Spec produit.

- Moteur pur dans `src/domain/proposals.ts` et son test `proposals.test.ts`.
- Fenêtre « Proposer des créneaux » depuis la page du groupe et depuis la grille (groupe choisi dans le filtre) ; durée modifiable avant calcul ; liste classée ; choix → « Nouveau cours » pré-rempli.
- `docs/SPECS.md` : §1.2 (la proposition sort du hors périmètre), nouvelle section sur les propositions, §8.
- Recette sur le jeu réel du club, s'il est reçu.

**Critères d'acceptation**
- Vitest (`proposals`) :
  - trois élèves disponibles le mercredi 14h–17h et un moniteur disponible le mercredi → la 1re proposition est le mercredi, tous disponibles ;
  - court déjà occupé ou moniteur déjà en cours → créneau exclu ;
  - limite de courts atteinte → créneau exclu ;
  - à disponibilités égales, un groupe d'enfants voit le mercredi et le samedi avant le mardi ; un groupe d'adultes voit 18h avant 14h ;
  - au plus 10 propositions, une par jour et heure ;
  - aucun moniteur disponible → aucune proposition, raison « aucun moniteur disponible ».
- Vitest : sur `seedVolume`, le calcul pour un groupe tient sous la seconde.
- Playwright : depuis la page d'un groupe, « Proposer des créneaux » liste en tête un créneau « Tous les élèves disponibles » ; le choisir ouvre « Nouveau cours » avec le jour, l'heure, la durée, le court, le moniteur et le groupe ; enregistrer place le cours sans avertissement.

## L29 — Propositions pour tous les groupes et non placés (M)

> Repris par le chantier `.plan/composition-groupes/` (05/12/2026), voir son ticket « Articulation avec L29 et L30 ».

**Objectif** : le responsable obtient une première version du planning pour les groupes sans cours, l'accepte ligne par ligne et voit ce qui reste à traiter. Spec : user stories 34 à 36 ; « Implementation Decisions » : Propositions pour tous les groupes.

- Mode global du moteur : groupes du plus contraint au moins contraint, réservation des courts et moniteurs retenus.
- Fenêtre « Proposer pour les groupes sans cours » sur le planning habituel : tableau à accepter ou écarter par ligne ; « Accepter » crée le cours (commande annulable) ; section « Non placés » avec les raisons.
- `docs/SPECS.md` : section des propositions.

**Critères d'acceptation**
- Vitest (`proposals`) : deux groupes qui ne peuvent venir que le samedi 10h, un seul moniteur → le plus contraint obtient le créneau, l'autre est listé avec sa raison ; un élève indisponible sur la proposition de son groupe figure dans les non placés.
- Playwright : accepter deux lignes crée deux cours ; « Annuler » (§5.3) retire le dernier ; les groupes acceptés disparaissent des « Aucun cours » de la liste des groupes.

## L30 — Finitions (S)

> Fusionné dans les finitions du chantier `.plan/composition-groupes/` (05/12/2026).

**Objectif** : le chantier est documenté et prêt à livrer.

- `docs/CHANGELOG.md`, `docs/DEMARRAGE-RAPIDE.md` (fiche complétée, propositions), `docs/TRACABILITE*.md` (chaque user story et CA-x avec le test qui la prouve), `docs/RECETTE.md` (sauvegarde et restauration d'une base aux nouveaux champs).
- Revue des libellés avec le glossaire.
- Mise à jour de [retours.md](retours.md) : verdict final par critère.

**Vérification à la main**
- Importer le document du club (ou sa transcription), lancer les propositions pour tous les groupes, accepter : le planning obtenu respecte les disponibilités et la limite de 2 courts.
- `pnpm check` passe.

## Risques

- **Reconstruction de `groups`** (L24) : `lessons` et `lesson_exceptions` la désignent en `restrict` ; supprimer l'ancienne table échouerait ou viderait la composition. Suivre `0005_student_phone_optional.sql` et prouver la conservation dans `migrations.test.ts` avant tout écran.
- **Deux migrations en parallèle** (L23, L24, L27) : numéros et snapshots Drizzle en conflit. Renuméroter au moment de la fusion, dans l'ordre de fusion.
- **Données du club absentes** (L28, L29) : sans jeu réel, le classement est réglé sur des données inventées. Ne pas commencer L29 sans le jeu réel ; L28 peut avancer sur `seedVolume`.
- **« Le soir »** non précisé par le club : constante à 18h, isolée pour être changée sans toucher au reste.
- **Performance du moteur** : recherche exhaustive ; repli prévu dans la spec (restreindre aux créneaux où un élève au moins est disponible).
