# Découpage de la composition automatique des groupes en lots

> Référence : [spec](spec.md) et [carte](map.md) — 05/12/2026

## Principes

- Chaque lot laisse une application qui démarre et apporte quelque chose d'utilisable ou de vérifiable.
- **Commande de vérification** : un lot est terminé quand `pnpm check` passe en local : lint, typecheck, `check:trace`, Vitest, Playwright.
- **Seams de test** (spec, « Testing Decisions ») :
  - Vitest pour le nouveau moteur de composition, fonction pure sans base ;
  - Vitest pour les coutures existantes : moteur de propositions, guidage, migrations, import, RGPD, duplication, reprise des coordonnées ;
  - Playwright pour ce qui se voit, avec les données posées par `seedPlanning` (`src/test/e2e.ts`) et les aides de `e2e/support/`.

  La suite e2e complète dure environ 7 min : itérer fichier par fichier, et reprendre les échecs avec `--last-failed`.
- **Données et règles avant écrans.** Les lots L31, L33 et L34 posent chacun une migration. Le moteur de composition (L35) est livré et testé avant sa fenêtre (L36). Le mode global du moteur de propositions (L29) est livré avant que la fenêtre de composition ne s'y branche.
- **Points chauds partagés** :
  - `src/db/schema.ts` et `src/db/migrations/` (L31, L33, L34) : modifications courtes. Les numéros de migration et les snapshots Drizzle sont renumérotés au moment de la fusion, dans l'ordre de fusion.
  - La fiche élève (L31, L33, L32) : ces lots s'enchaînent en série.
- **Isolation** : les tests ne touchent jamais une base réelle (sql.js en mémoire). Deux copies de travail en parallèle prennent chacune leur `E2E_PORT`.
- Chaque lot amende la section de `docs/SPECS.md` qu'il touche et la traçabilité (`docs/TRACABILITE*.md`, contrôlée par `check:trace`). Un lot qui s'écarte de la spec amende aussi `spec.md` dans le même commit.
- **Ids de lot** : ils sont uniques dans le dépôt, avec des commits `<type>: L<n> — <Titre>`.
  - L29 et L30, non livrés, viennent de `.plan/retours-club/lots.md` : ils gardent leur id, et leur contenu est repris ici.
  - Le dernier lot livré est L28 ; les nouveaux lots commencent à L31.
- **Taille relative** : **S** (quelques jours), **M** (environ 1 semaine), **L** (environ 2 semaines).

## Vue d'ensemble

```
L31 Retrait du sexe ──► L33 Tranche des niveaux ──┬──► L32 Élèves puis Groupes ─────────────┐
                                                  │                                        │
L34 Taille des groupes ───────────────────────────┤                                        ├──► L30 Finitions
L35 Moteur de composition ────────────────────────┼──► L36 Fenêtre « Composer les groupes » ┘
L29 Placer tous les groupes ──────────────────────┘
```

| Lot | Contenu | Taille | Dépend de |
|---|---|---|---|
| L31 | Retrait du champ Sexe | M | — |
| L34 | Taille des groupes dans la saison | S | — |
| L35 | Moteur de composition | M | — |
| L29 | Proposer pour les groupes sans cours | M | — |
| L33 | Tranche d'âge des niveaux | M | L31 |
| L32 | Ordre Élèves puis Groupes | S | L33 |
| L36 | Fenêtre « Composer les groupes » | M | L29, L33, L34, L35 |
| L30 | Finitions | S | tous |

Vagues possibles :

1. **L31**, **L34**, **L35** et **L29** en parallèle :
   - L31 : élève, import, RGPD, composition du groupe ;
   - L34 : saison et duplication ;
   - L35 : un nouveau module du domaine ;
   - L29 : moteur de propositions et planning.

   L31 et L34 posent chacune une migration : il faut les numéroter dans l'ordre de fusion.
2. **L33** : en série après L31, à cause de la fiche élève et du schéma.
3. **L32** et **L36** en parallèle. L32 touche les onglets du club, le guidage et la fiche élève ; L36 touche l'onglet Groupes, un nouveau dépôt et la fenêtre. L32 suit L33 à cause de la fiche élève.
4. **L30**.

---

## L31 — Retrait du champ Sexe (M)

**Objectif** : le champ Sexe disparaît de Kairos, base comprise, sans toucher aux autres données des élèves. Spec : user stories 51 à 55 ; « Implementation Decisions » : Schéma, retrait du sexe ; Retrait du sexe ailleurs. Détail dans [Inventaire du champ Sexe](issues/02-inventaire-du-champ-sexe.md) et [Retrait du champ Sexe](issues/07-retrait-du-champ-sexe.md).

- **Migration** : `ALTER TABLE students DROP COLUMN sex`, sans recréer la table. Elle est écrite à la main si drizzle-kit propose une reconstruction. Le snapshot et le journal Drizzle sont alignés.
- **Code retiré** : la colonne et sa contrainte dans le schéma ; la règle de validation ; `SEX_LABELS` ; le champ d'import et ses synonymes, `SEX_VALUES` et `parseSex` ; la propriété `sexe` de l'export RGPD ; le sexe dans la reprise des coordonnées d'une saison passée ; la liste « Sexe » de la fiche élève.
- **Fiche groupe** : la répartition du groupe est retirée en entier, avec son calcul, son affichage et sa place réservée.
- **Tests** : unitaires, utilitaires (`fixtures`, `seedPlanning`), specs e2e et fixtures CSV, à adapter. Les tests de la migration 0009 sont adaptés à la colonne retirée.
- **Documentation** : `docs/SPECS.md` (§2, §3.5, §8, §9.1, §11.6) et une ligne dans la rubrique « Non publié » de `docs/CHANGELOG.md`.

**Critères d'acceptation**
- Vitest (migrations) : sur une base peuplée en 0009, avec des élèves dans des groupes, des plages et un sexe renseigné, la migration conserve élèves, composition des groupes, disponibilités et déclencheurs de lecture seule ; la colonne `sex` n'existe plus.
- Vitest (import) : un fichier avec une colonne « Sexe » ou « Genre » s'importe ; la colonne est traitée comme non reconnue, sans avertissement de ligne.
- Vitest (RGPD, reprise des coordonnées) : ni l'export ni la reprise ne contiennent de sexe.
- Playwright : la fiche élève n'a plus de liste « Sexe » ; la page du groupe n'affiche plus de ligne de répartition.

## L34 — Taille des groupes dans la saison (S)

**Objectif** : le responsable règle la taille des groupes d'enfants et d'adultes pour sa saison. Spec : user stories 15 à 18 ; « Implementation Decisions » : Schéma, saison. Détail dans [Effectifs 4 et 6](issues/06-effectifs-4-et-6.md).

- **Migration** : deux entiers obligatoires sur `seasons`, de 1 à 99, avec 4 (enfants) et 6 (adultes) par défaut. Les saisons existantes reçoivent ces valeurs.
- **Fiche de la saison** : champs « Taille des groupes : enfants / adultes », près de « Courts réservés aux cours », avec leur validation.
- **Duplication de saison** : les deux valeurs sont recopiées.
- **Fiche groupe** : un groupe créé à la main garde un maximum vide.
- **Documentation** : `docs/SPECS.md` §3.1 et §8.1 ; « Taille des groupes » ajouté au glossaire.

**Critères d'acceptation**
- Vitest (migrations) : une saison existante reçoit 4 et 6.
- Vitest (validation) : 0, 100 et une valeur vide sont refusés.
- Vitest (duplication) : la saison dupliquée reprend les deux tailles.
- Playwright : modifier les tailles dans la fiche de la saison, enregistrer, rouvrir la fiche ; les valeurs sont conservées.

## L35 — Moteur de composition (M)

**Objectif** : une fonction pure du domaine propose des groupes à partir des élèves sans groupe, et dit pourquoi un élève n'est pas placé. Spec : user stories 21 à 30 et 45 ; « Implementation Decisions » : Moteur de composition. Détail dans [Algorithmes de composition](issues/03-algorithmes-de-composition.md) et [Règles de regroupement](issues/08-regles-de-regroupement.md).

- **Module** : un nouveau module du domaine, voisin du moteur de propositions. Il réutilise le pas de 15 min, la disponibilité d'un élève sur un intervalle, la catégorie proposée, l'âge au début de la saison et le créneau prioritaire. Ces briques sont au besoin exportées du moteur de propositions, par des modifications courtes.
- **Entrée et sortie** : celles de la spec. La tranche des niveaux et les tailles de groupe sont passées en paramètres, ce qui laisse le lot indépendant de L33 et de L34.
- **Algorithme**, dans l'ordre :
  1. former les paquets (niveau, durée, catégorie) en écartant les élèves hors tranche ;
  2. calculer les créneaux candidats, dans les plages d'au moins un moniteur actif ;
  3. appliquer le glouton par créneau le plus dense, en servant les élèves les plus contraints d'abord ;
  4. départager par l'écart d'âge, puis par le créneau prioritaire, puis par le créneau le plus tôt ;
  5. placer les élèves sans plage en dernier ;
  6. former des groupes dès 2 élèves ;
  7. trier pour un résultat stable.
- **Raisons et noms** : les six raisons de non-placement dans l'ordre de la spec ; les noms proposés sous la forme « Niveau [adultes] · jour heure ».
- **Banc de volumétrie** : un cas composition s'ajoute au banc existant.

**Critères d'acceptation**
- Vitest (composition) : niveaux, durées ou catégories différents ne sont jamais dans un même groupe ; un élève hors de la tranche de son niveau reçoit « Âge hors de la tranche du niveau » ; une tranche vide n'écarte personne.
- Vitest (composition) : le créneau commun tient dans les plages de chaque membre et d'un moniteur actif ; sans moniteur disponible, la raison est « Aucun créneau possible ».
- Vitest (composition) : 5 enfants compatibles donnent un groupe de 4 et un élève « Seul élève restant » ; 6 adultes donnent un groupe de 6 ; changer les tailles en entrée change les groupes.
- Vitest (composition) : à densité égale, le groupe d'âges les plus proches l'emporte, puis le mercredi ou samedi pour des enfants ; un élève qui n'a qu'un créneau possible est placé avant un élève souple.
- Vitest (composition) : un élève sans plage complète un groupe incomplet et porte la mention attendue ; il ne détourne pas le choix du créneau.
- Vitest (composition) : chacune des six raisons sur un cas minimal, et la priorité entre elles quand plusieurs s'appliquent.
- Vitest (composition) : la même entrée donne la même sortie, quel que soit l'ordre des élèves en entrée.
- Vitest (performance) : 500 élèves sans groupe en moins d'une seconde sur le jeu de volumétrie.

## L29 — Proposer pour les groupes sans cours (M)

**Objectif** : le responsable obtient d'un coup une proposition de cours pour chaque groupe sans cours, l'accepte ligne par ligne et voit les groupes qui restent à placer. Spec : user stories 46 à 50 ; « Implementation Decisions » : Proposer pour les groupes sans cours. Contenu repris de `.plan/retours-club/lots.md` (L29) et de `.plan/retours-club/spec.md`. Détail dans [Articulation avec L29 et L30](issues/10-articulation-avec-l29-et-l30.md).

- **Moteur** : mode global du moteur de propositions. Les groupes sont traités du plus contraint au moins contraint, et chaque proposition retenue réserve son court et son moniteur pour les suivants.
- **Fenêtre « Proposer pour les groupes sans cours »**, ouverte par un bouton du planning habituel :
  - un tableau à accepter ou écarter ligne par ligne ;
  - « Accepter » crée le cours par une commande annulable ;
  - une section « Non placés » qui donne la raison de chaque groupe.
- **Ouverture par lien** : la fenêtre peut aussi s'ouvrir par la navigation (paramètre de route ou état), ce qui servira à l'action « Placer les cours » de L36.
- **Documentation** : `docs/SPECS.md` §7 bis.

**Critères d'acceptation**
- Vitest (propositions) : deux groupes qui ne peuvent venir que le samedi à 10h, avec un seul moniteur. Le plus contraint obtient le créneau ; l'autre est listé avec sa raison.
- Vitest (propositions) : un élève indisponible sur la proposition de son groupe figure dans les non placés.
- Playwright : accepter deux lignes crée deux cours. « Annuler » (§5.3) retire le dernier. Les groupes acceptés quittent l'état « Aucun cours » de la liste des groupes.
- Playwright : la navigation vers le planning avec le paramètre d'ouverture ouvre la fenêtre.

## L33 — Tranche d'âge des niveaux (M)

**Objectif** : un niveau porte une tranche d'âge, qui pré-remplit celle des groupes, propose le niveau d'un élève et déclenche un avertissement en cas d'écart. Spec : user stories 6 à 14 ; « Implementation Decisions » : Schéma, niveaux ; Tranche proposée au groupe ; Niveau proposé à l'élève ; Alerte d'âge du niveau. Détail dans [Tranche d'âge des niveaux](issues/05-tranche-dage-des-niveaux.md).

- **Migration** : âge minimal et âge maximal facultatifs sur `levels`, avec le même contrôle que la tranche du groupe. Les 5 niveaux restent sans tranche.
- **Onglet Niveaux** : saisie et affichage de la tranche.
- **Fiche groupe** : la tranche est pré-remplie depuis le niveau tant qu'elle n'a pas été saisie, sur le modèle du niveau proposé de l'élève. Les groupes existants sont inchangés.
- **Fiche élève** :
  - la liste « Niveau » affiche la tranche (« Baby tennis · 3–4 ans ») ;
  - sans groupe coché, le niveau est proposé d'après l'âge quand un seul niveau actif convient ;
  - un avertissement non bloquant s'affiche dans la zone de messages quand l'âge sort de la tranche du niveau choisi.
- **Documentation** : `docs/SPECS.md` §3.4, §3.5, §3.5 bis et §7 (texte de l'alerte).

**Critères d'acceptation**
- Vitest (migrations) : les niveaux existants reçoivent une tranche vide ; une tranche min > max est refusée.
- Vitest (fonctions de proposition) : sans groupe coché, un seul niveau convient et il est proposé ; deux niveaux conviennent et rien n'est proposé ; un groupe coché l'emporte sur l'âge.
- Playwright : saisir « 3–4 ans » sur Baby tennis ; un nouveau groupe Baby tennis reçoit 3–4 ans pré-rempli et modifiable ; un groupe existant n'a pas changé.
- Playwright : un élève de 11 ans mis en Baby tennis affiche « … aura 11 ans, Baby tennis est pour les 3–4 ans » ; l'enregistrement reste possible.

## L32 — Ordre Élèves puis Groupes (S)

**Objectif** : Kairos suit l'ordre de travail du club, d'abord les élèves puis les groupes. Spec : user stories 1 à 5 ; « Implementation Decisions » : Ordre des onglets et du guidage. Détail dans [Ordre Élèves puis Groupes](issues/04-ordre-eleves-puis-groupes.md).

- **Onglets du club** : Saison, Courts, Moniteurs, Élèves, Groupes, puis Niveaux et Fermetures.
- **Guidage** : les étapes passent dans le même ordre, et avec elles les pastilles, l'accueil « Avant de construire le planning » et le toast « Étape suivante ». La règle « faite dès une fiche » ne change pas.
- **Fiche élève** : la phrase d'attente remplace la liste « Groupes » tant que la saison n'a aucun groupe.
- **Documentation** : `docs/SPECS.md` §2 (« Étapes du guidage ») et §4.5.

**Critères d'acceptation**
- Vitest (guidage) : l'étape suivante après Moniteurs est Élèves, puis Groupes ; un import d'élèves seul fait l'étape Élèves et annonce « Étape suivante : Groupes ».
- Playwright (guidage, navigation) : l'ordre des onglets et des pastilles est le nouveau ; la fiche élève d'une saison sans groupe affiche la phrase d'attente, et la liste revient après la création d'un groupe.

## L36 — Fenêtre « Composer les groupes » (M)

**Objectif** : le responsable compose ses groupes depuis l'onglet Groupes : il relit la proposition, la retouche et crée les groupes d'un clic, puis enchaîne sur le placement des cours. Spec : user stories 19 à 20 et 31 à 44 ; « Implementation Decisions » : Fenêtre « Composer les groupes » ; Création. Détail dans [Parcours de la proposition](issues/09-parcours-de-la-proposition.md) ; prototype retenu : variante A de [composer-les-groupes](prototypes/composer-les-groupes/README.md).

- **Encart** : « N élèves sans groupe » et le bouton « Composer les groupes », en tête de l'onglet Groupes. Il est absent sans élève sans groupe et en saison terminée.
- **Données** : lecture des élèves sans groupe, de leurs plages, des niveaux, des moniteurs actifs et de leurs plages et des tailles de la saison, puis appel du moteur (L35).
- **Fenêtre commune**, avec garde de saisie dès la première retouche :
  - description de synthèse ;
  - une carte par groupe : case « créer », nom modifiable, ligne niveau · tranche · durée · créneau, effectif, membres avec « Déplacer vers… » ;
  - la section « Élèves non placés » avec les raisons ;
  - « Créer N groupes », grisé à zéro.
- **Dépôt** : création en une transaction des groupes cochés et non vides, avec leur niveau, leurs membres, un maximum égal à la taille visée et la tranche de leur niveau. En cas d'échec, rien n'est écrit et le message s'affiche dans la fenêtre.
- **Après la création** : la liste se relit, et le toast « N groupes créés » porte l'action « Placer les cours », qui ouvre la fenêtre de L29.
- **Documentation** : `docs/SPECS.md` §1.2 (la composition propose), §2 (« Composition proposée ») et §8.

**Critères d'acceptation**
- Vitest (dépôt, base temporaire) : créer 2 groupes de 4 inscrit les 8 élèves, avec maximum et tranche ; une erreur au deuxième groupe n'écrit rien.
- Playwright : avec 9 élèves sans groupe posés par `seedPlanning`, l'encart annonce 9 élèves. La fenêtre propose les groupes attendus et liste un non placé avec sa raison.
- Playwright : déplacer un élève d'un groupe à l'autre met à jour les deux effectifs. Décocher un groupe fait passer « Créer 2 groupes » à « Créer 1 groupe ». Échap après une retouche demande « Abandonner les modifications ? ».
- Playwright : « Créer N groupes » ajoute les groupes à la liste avec « Aucun cours ». Le toast « Placer les cours » ouvre « Proposer pour les groupes sans cours ». L'encart disparaît quand plus aucun élève n'est sans groupe.
- Playwright (accessibilité) : la fenêtre passe le contrôle axe existant ; chaque « Déplacer vers… » a un nom accessible qui contient le nom de l'élève.

## L30 — Finitions (S)

**Objectif** : le chantier est documenté et prêt à livrer, avec la clôture de `retours-club`. Spec : « Further Notes », Finitions.

- **Documentation** : `docs/CHANGELOG.md` (retrait du sexe, tranche des niveaux, taille des groupes, ordre Élèves puis Groupes, composition, placement global) et `docs/DEMARRAGE-RAPIDE.md` (nouveau parcours élèves → composition → placement).
- **Traçabilité** : chaque user story reliée au test qui la prouve. `docs/RECETTE.md` : sauvegarde et restauration d'une base aux nouveaux champs.
- **Libellés** : revue avec le glossaire.
- **`.plan/retours-club/retours.md`** : verdict final par critère CA-x.
- **Données du club** : si la réponse est arrivée, ajuster tranches, taille minimale et écart d'âge par la spec ([Questions au club](issues/01-questions-au-club.md)).

**Vérification à la main**
- Sur une saison de 40 élèves sans groupe, avec niveaux, durées et plages variés : « Composer les groupes », retoucher, créer, puis « Placer les cours » et accepter. Les groupes respectent niveau, durée, catégorie et tranche, et le planning respecte les disponibilités et la limite de courts.
- Restaurer une sauvegarde 1.2.0 : la migration s'applique, la composition et les disponibilités sont intactes et le sexe a disparu.
- `pnpm check` passe.

## Risques

- **Migrations parallèles** (L31, L34, puis L33) : les numéros et snapshots Drizzle entrent en conflit. Renuméroter au moment de la fusion, dans l'ordre de fusion. Exécuter les tests de migration sur la séquence finale.
- **drizzle-kit et `DROP COLUMN`** (L31) : drizzle-kit peut proposer une reconstruction de `students`, qui viderait `group_students` et `student_availabilities` par cascade. Écrire la migration à la main. Le repli sur le modèle de 0005 est décrit dans l'inventaire.
- **Fiche élève, point chaud** (L31 → L33 → L32) : à garder en série. Si L32 doit passer avant, ses modifications de la fiche se limitent à la section « Groupes ».
- **Briques partagées avec le moteur de propositions** (L35, L29) : les deux lots touchent le module des propositions en vague 1. L35 n'y fait qu'exporter des fonctions existantes, sans les modifier ; en cas de conflit, L35 passe après L29.
- **Données du club absentes** (L35, L29, L36) : la composition et le placement sont réglés sur des jeux inventés. Ne pas figer l'écart d'âge ni la taille minimale. La recette sur données réelles se fait dès réception, en L30 ou dans un lot dédié.
- **Réécriture des e2e du sexe** (L31) : valider la réécriture sur un fichier avant de lancer la suite complète, qui dure environ 7 min.
- **Import des disponibilités** : il n'est porté par aucun lot, en attente du document du club, et fera l'objet d'un ticket ou d'un chantier quand le document sera reçu.
