# Retours du club — constitution des groupes

> Source : questionnaire rempli par le club (réponses en italique dans le document d'origine) et critères d'acceptation qui en ont été tirés.
> Reçu le 28/11/2026. Statut : à analyser — aucune décision prise.

## 1. Échange avec le club

### Groupes

| Question | Réponse du club |
|---|---|
| Les groupes sont-ils mixtes (oui, non, qu'en dessous d'un certain niveau) ? | Les groupes sont mixtes quand c'est possible, et pour tous les niveaux. |
| Les enfants sont-ils séparés en niveaux ? | Oui, les enfants sont regroupés par niveau. |
| À partir de quel âge ? | Pour tous les âges. |
| Combien de personnes par groupe ? Même chose enfant ou adulte ? | En général 6 enfants par groupe, et 4 adultes par groupe. |
| Le nombre de courts utilisés pour les cours est-il limité ? | Oui, sauf exception : 2 courts pour les entraînements, 2 à la disposition des adhérents. |
| Les créneaux sont-ils imposés aux enfants (ex. 2 au choix, mercredi ou samedi de 10h à 11h/11h30) ? | Non, les créneaux sont établis en fonction des disponibilités des adhérents. |
| Les créneaux sont-ils fixés à l'avance, puis les élèves placés selon leurs dispos et niveau ? Ou regroupe-t-on par niveau et dispos, puis place-t-on les cours de chaque groupe ? | Pas fixés à l'avance : on regroupe par niveau et dispos, puis on place les cours (« c'est ça »). |
| Peut-on avoir le document de passage du papier au numérique (dont dispos et niveau) ? | Oui, transmis plus tard (à demander au responsable du planning). Idéalement rempli ; à défaut, la structure vierge. |
| Les gens sont-ils répartis selon la durée payée (1h ne cours pas avec 1h30, ou part au bout d'une heure) ? | Oui, répartis selon leur demande ; il arrive qu'ils partent au bout d'une heure, mais c'est très rare. |

### Questions complémentaires

| Question | Réponse du club |
|---|---|
| Créneaux les plus demandés ? | Mercredi et samedi pour les enfants, le soir pour les adultes. |
| Combien de niveaux ? | Baby tennis, Mini tennis, Initiation, Perfectionnement, Entraînement. |
| Liste des groupes (nombre, nombre par niveau, effectif) ? | Le planning sera transmis plus tard. |

## 2. Critères d'acceptation proposés

### 2.1 Constitution des groupes

- **CA-1.1** Un groupe peut être mixte, quel que soit le niveau. La mixité est une préférence, pas une obligation.
- **CA-1.2** Les élèves sont regroupés par niveau. Le logiciel gère 5 niveaux : Baby tennis, Mini tennis, Initiation, Perfectionnement, Entraînement.
- **CA-1.3** Pas d'âge minimum imposé, mais chaque élève est classé enfant ou adulte.
- **CA-1.4** Capacité par défaut : 6 élèves (groupe enfants), 4 (groupe adultes). Modifiable ; alerte en cas de dépassement.
- **CA-1.5** Élèves regroupés selon la durée payée (1h ou 1h30). Un groupe mixte en durée reste possible à titre d'exception, avec un avertissement.

### 2.2 Fiche adhérent

- **CA-2.1** La fiche contient : niveau, catégorie (enfant ou adulte), sexe, disponibilités et durée souscrite.
- **CA-2.2** On peut importer ou saisir les données du document papier actuel. Format exact selon le document que le club doit transmettre.

### 2.3 Génération des créneaux

- **CA-3.1** Les créneaux ne sont pas fixés à l'avance : le logiciel les crée à partir des disponibilités communes des membres d'un groupe.
- **CA-3.2** Aucun élève n'est placé sur un créneau hors de ses disponibilités.
- **CA-3.3** Au plus 2 courts utilisés en même temps pour les cours ; nombre paramétrable, dérogation possible, pour que 2 courts restent libres aux adhérents.
- **CA-3.4** Les créneaux les plus demandés sont traités en priorité : mercredi et samedi pour les enfants, le soir pour les adultes.

### 2.4 Restitution

- **CA-4.1** Liste des groupes : nombre total, nombre par niveau, effectif de chaque groupe.
- **CA-4.2** Élèves non placés listés, avec la raison (pas de créneau compatible, groupe complet…).

### Definition of Done (par tâche)

- Critère vérifié avec un jeu de test, idéalement le planning réel quand le club l'aura envoyé.
- Cas limites testés : groupe plein, élève sans disponibilité commune, plus de 2 courts nécessaires.
- Aucune régression sur les autres critères.

### Points à éclaircir avec le club

- Qu'est-ce que « le soir » en horaires précis ?
- Quelle est la durée standard d'un créneau ?
- Y a-t-il un âge minimum pour le Baby tennis ?
- Faut-il chercher activement la mixité, ou seulement l'autoriser ?
- Il manque le document de saisie et le planning, que le club doit transmettre.

## 3. Confrontation avec le produit existant

> Vérifié le 28/11/2026 sur `main` (fbd02ff), spec v1.2. Partout, le code applique la spec telle qu'elle est écrite : les écarts viennent de la spec, pas d'un défaut d'implémentation.

### 3.1 Synthèse

| Critère | Verdict | En bref |
|---|---|---|
| CA-1.1 Mixité | Absent | Aucun champ sexe ; un groupe n'est « mixte » que parce que rien ne le distingue. |
| CA-1.2 Cinq niveaux | Partiel | Référentiel éditable, niveau sur l'élève et le groupe ; mais les niveaux par défaut sont 6 Galaxie et 4 adultes, pas ceux du club. |
| CA-1.3 Enfant / adulte | Partiel | Pas d'âge minimum ; catégorie seulement déduite de la date de naissance (facultative), aucune catégorie explicite. |
| CA-1.4 Capacité 6 / 4 | Partiel | Effectif max modifiable et dépassement signalé ; défaut unique de 8. |
| CA-1.5 Durée payée | Absent | Seul le cours a une durée ; rien sur l'élève ni le groupe. |
| CA-2.1 Fiche élève | Partiel | Niveau et disponibilités présents ; catégorie, sexe et durée souscrite absents. |
| CA-2.2 Import / saisie | Partiel | Import CSV/TSV/TXT/xlsx/xls et collage, appariement souple ; disponibilités non importables, 10 colonnes seulement. |
| CA-3.1 Créneaux depuis les dispos communes | Partiel | Ombrage des élèves indisponibles sur la grille ; aucun calcul de créneau candidat. Solveur hors périmètre V1 (§1.2). |
| CA-3.2 Jamais hors disponibilités | Partiel | Alerte non bloquante (grille, panneau, composition), voulue par la spec (§7 « Aucun conflit n'est bloquant »). |
| CA-3.3 Max 2 courts simultanés | Absent | Seul le conflit sur un même court existe ; ni limite, ni paramètre, ni dérogation. |
| CA-3.4 Créneaux prioritaires | Absent | Aucune notion de demande ou de priorité. |
| CA-4.1 Liste des groupes | Partiel | Effectif par groupe affiché ; ni total, ni décompte ou regroupement par niveau. |
| CA-4.2 Élèves non placés + raison | Absent | Pas de filtre « sans groupe », pas de raison ; suppose un placement automatique. |

### 3.2 Détail

**Constitution des groupes (CA-1)**
- Élève : `students` (`src/db/schema.ts:230-255`) — prénom, nom, téléphone, date de naissance, niveau, classement FFT, e-mail, responsable légal. Pas de sexe, catégorie ni durée.
- Niveaux : table `levels` (`schema.ts:189`), éditable dans `src/features/referentiels/niveaux/LevelsTab.tsx` ; valeurs par défaut dans `src/db/migrations/0002_seed_levels.sql` et `src/domain/levels.ts:6-17`. Rien ne signale un élève dont le niveau diffère de celui de son groupe.
- Âge : `isMinor` (< 18 ans, `src/domain/groups.ts:13`) ne sert qu'à exiger le responsable légal ; tranche d'âge optionnelle sur le groupe avec avertissement « hors tranche ».
- Capacité : `maxSize` 1–99 (`validation.ts:121`), défaut 8 (`GroupForm.tsx:19`) ; dépassement « Groupe trop plein » (`GroupsTab.tsx:126-143`).

**Fiche élève et import (CA-2)**
- Disponibilités : `student_availabilities` (`schema.ts:261-278`), écran `StudentAvailabilitySection.tsx`.
- Import : `src/domain/importFile.ts`, `src/domain/studentImport.ts`, `src/features/import-export/StudentImport.tsx`. Colonnes : Nom, Prénom (obligatoires), Téléphone, Date de naissance, Niveau, Classement FFT, E-mail, Responsable légal, Téléphone du responsable, Groupe(s). Aperçu ligne à ligne, doublons, annulation. Pas d'ODS ni de PDF/scan : le document papier devra être retranscrit en tableau.
- Écart spec/code mineur : la spec §9.1 ne cite que CSV et .xlsx ; le code accepte aussi .xls, .txt, .tsv.

**Créneaux (CA-3)**
- Ombrage : `src/features/planning/grid/view.ts:321` (`studentShadeBands`), 4 paliers (`shadeTier`, `view.ts:393`), visible seulement avec un groupe filtré ou pendant un déplacement. Un élève sans plage compte disponible partout (§3.5) : des dispos non saisies faussent l'aide.
- Alerte hors disponibilités : `src/domain/conflicts.ts:262-279`, `availability.ts:209`.
- Courts : conflit de court `conflicts.ts:203-212` ; ne garder que 2 courts actifs approche la limite mais ne la garantit pas.

**Restitution (CA-4)**
- Liste des groupes : `GroupsTab.tsx:96-111` (Nom, Niveau, Âge, Nombre d'élèves, Statut), tri et recherche par niveau. Export `src/domain/exports.ts:174-212`, sans totaux.
- Élèves : `StudentsTab.tsx` a un compteur total et une colonne Groupes triable, mais aucun filtre « sans groupe ».
- Panneau « Avertissements » (`WarningsPanel.tsx`, `conflicts.ts:209-287`) : seulement les cours de la semaine affichée. Lui échappent les groupes sans cours, les élèves sans groupe et toute vue d'ensemble de la saison.

### 3.3 Ce qui se dégage

1. **Trois données manquent sur l'élève** : sexe, catégorie enfant/adulte, durée souscrite. Elles conditionnent CA-1.1, 1.3, 1.4 (défaut 6/4), 1.5 et 2.1, et l'import (CA-2.2).
2. **Des réglages par défaut à aligner sur le club** : les 5 niveaux, la capacité 6/4. Faible coût, mais le référentiel des niveaux est global et déjà amorcé (migration).
3. **Le cœur de la demande est un placement automatique** (CA-3.1, 3.4, 4.2, et en partie 3.2), explicitement hors périmètre V1 (§1.2). C'est un changement de périmètre, pas un correctif.
4. **Des compléments de restitution et de contrôle accessibles sans solveur** : total et décompte par niveau des groupes, filtre « élèves sans groupe », groupes sans cours, limite de courts simultanés en avertissement (cohérent avec « aucun conflit n'est bloquant »).
5. **Dépendances externes** : document de saisie et planning réel du club, et les points à éclaircir ci-dessus (« le soir », durée standard, mixité active ou permise).

## 4. Décisions

### Prises le 28/11/2026

- **Placement** : le placement manuel reste la règle. On ajoute un bouton de placement automatique qui **propose** des créneaux ; l'utilisateur choisit et valide. Le solveur entre donc dans le périmètre, en mode proposition (à reporter dans `docs/SPECS.md` §1.2).
- **Fiche élève** : on ajoute sexe, catégorie enfant/adulte et durée souscrite (1h / 1h30), à la saisie comme à l'import.
- **Cours hors disponibilités (CA-3.2)** : inchangé — avertissement non bloquant, comme aujourd'hui.

- **Niveaux par défaut** : les 5 niveaux du club (Baby tennis, Mini tennis, Initiation, Perfectionnement, Entraînement) remplacent les niveaux Galaxie et adultes.
- **Taille des groupes** : pas de taille maximale par défaut (on abandonne le 6 / 4 de CA-1.4). L'effectif maximum devient facultatif ; quand il est renseigné, le dépassement reste signalé.
- **Ordre** : d'abord les compléments sans solveur (fiche élève, niveaux, restitution, limite de courts), puis le placement automatique, une fois le document et le planning réels du club reçus.
- **Limite de courts simultanés (CA-3.3)** : avertissement seulement, dans la logique « aucun conflit n'est bloquant ».
- **Composition automatique des groupes** (29/11/2026) : hors périmètre. Le chantier aide à placer des groupes déjà formés ; à rouvrir avec le planning réel du club.

Suite : [spec.md](spec.md) et [lots.md](lots.md) (L23 à L30).
