# Spec — Retours du club : groupes, fiche élève et propositions de créneaux

> Source : [retours.md](retours.md) (échange avec le club, critères CA-x, confrontation au produit et décisions du 28/11/2026).

## Problem Statement

Le club constitue ses groupes en regroupant les élèves par niveau, par disponibilités et par durée payée (1h ou 1h30), puis il place les cours de chaque groupe. Il travaille avec ses propres niveaux (Baby tennis, Mini tennis, Initiation, Perfectionnement, Entraînement) et ne réserve que 2 courts aux cours, les 2 autres restant aux adhérents.

Kairos ne connaît ni le sexe de l'élève, ni sa catégorie enfant/adulte, ni la durée qu'il a payée. Ses niveaux par défaut ne sont pas ceux du club, et il impose un effectif maximum (8 par défaut) dont le club n'a pas l'usage. La liste des groupes ne donne ni total ni décompte par niveau, et rien ne repère un élève sans groupe ou un groupe sans cours. Aucun contrôle ne vérifie le nombre de courts occupés en même temps. Enfin, pour placer un cours, le responsable n'a que l'ombrage des élèves indisponibles : il cherche lui-même le créneau commun.

## Solution

- **Fiche élève complétée** : sexe, catégorie enfant/adulte et durée souscrite (1h ou 1h30), en saisie comme à l'import.
- **Référentiels alignés sur le club** : les 5 niveaux du club par défaut ; effectif maximum facultatif, sans valeur par défaut.
- **Contrôles de groupe** : avertissement quand la durée souscrite d'un élève ne correspond pas à la durée des cours de son groupe ; répartition filles/garçons et enfants/adultes affichée dans la composition. Rien n'est bloquant.
- **Restitution** : nombre total de groupes, décompte par niveau, groupes sans cours, filtre « élèves sans groupe ».
- **Limite de courts** : un réglage de saison « Courts réservés aux cours » ; au-delà, un avertissement (jamais un blocage).
- **Propositions de créneaux** : le placement reste manuel. Un bouton « Proposer des créneaux » calcule, pour un groupe, les meilleurs créneaux à partir des disponibilités communes de ses élèves, de celles des moniteurs et des courts libres. Le responsable choisit une proposition, qui ouvre le panneau « Nouveau cours » pré-rempli ; rien n'est créé sans lui. Une variante pour tous les groupes sans cours liste aussi les groupes et les élèves qu'aucune proposition ne couvre, avec la raison.

## User Stories

### Fiche élève

1. En tant que responsable, je veux noter le sexe d'un élève, afin de connaître la répartition filles/garçons de mes groupes.
2. En tant que responsable, je veux classer un élève enfant ou adulte, afin de ne pas mélanger les publics sans le savoir.
3. En tant que responsable, je veux que la catégorie soit proposée d'après la date de naissance quand elle est connue, afin de ne pas la saisir deux fois.
4. En tant que responsable, je veux pouvoir corriger cette catégorie à la main, afin de gérer un adolescent inscrit avec les adultes.
5. En tant que responsable, je veux noter la durée payée (1h ou 1h30), afin de placer l'élève dans un groupe de la bonne durée.
6. En tant que responsable, je veux que ces trois informations restent facultatives, afin de compléter les fiches existantes progressivement.
7. En tant que responsable, je veux importer ces trois colonnes depuis un fichier ou un collage, afin de reprendre le document papier du club sans ressaisie.
8. En tant que responsable, je veux que l'import reconnaisse les écritures courantes (« F », « Fille », « M », « G », « Garçon » ; « Enfant », « Adulte » ; « 1h », « 1h30 », « 60 », « 90 »), afin de ne pas retoucher le fichier.
9. En tant que responsable, je veux voir ces informations dans la liste des élèves et pouvoir filtrer dessus, afin de retrouver par exemple les adultes en 1h30.
10. En tant que responsable, je veux que ces informations suivent l'élève à la duplication de saison, dans l'export RGPD et dans les sauvegardes, afin de ne rien perdre.

### Référentiels

11. En tant que responsable, je veux que les niveaux proposés par défaut soient ceux du club, afin de ne pas reconstruire le référentiel.
12. En tant que responsable, je veux que les niveaux déjà utilisés par mes élèves ou mes groupes ne disparaissent pas, afin de ne rien perdre en mettant à jour l'application.
13. En tant que responsable, je veux pouvoir laisser vide l'effectif maximum d'un groupe, afin de ne pas inventer une limite que le club n'a pas.
14. En tant que responsable, je veux que, quand un effectif maximum est renseigné, son dépassement reste signalé, afin de garder l'alerte pour les groupes qui en ont besoin.

### Contrôles de groupe

15. En tant que responsable, je veux être averti quand un élève a payé une durée différente de celle des cours de son groupe, afin de corriger le placement.
16. En tant que responsable, je veux pouvoir garder un tel élève dans le groupe, afin de gérer l'exception d'un élève qui part au bout d'une heure.
17. En tant que responsable, je veux voir, dans la composition d'un groupe, combien de filles, de garçons, d'enfants et d'adultes il compte, afin de juger sa mixité d'un coup d'œil.
18. En tant que responsable, je veux que les candidats à l'ajout dont la durée ne correspond pas portent un badge, comme ceux « hors disponibilités », afin de les repérer avant de les ajouter.

### Restitution

19. En tant que responsable, je veux voir le nombre total de groupes de la saison, afin de répondre au club sans compter.
20. En tant que responsable, je veux voir le nombre de groupes par niveau et filtrer la liste sur un niveau, afin de préparer la répartition des moniteurs.
21. En tant que responsable, je veux repérer les groupes qui n'ont encore aucun cours, afin de savoir ce qu'il reste à placer.
22. En tant que responsable, je veux filtrer la liste des élèves sur « sans groupe », afin de retrouver ceux qui ne sont inscrits nulle part.

### Limite de courts

23. En tant que responsable, je veux régler, pour la saison, le nombre de courts réservés aux cours, afin de laisser les autres aux adhérents.
24. En tant que responsable, je veux être averti quand plus de courts que ce nombre sont occupés en même temps, afin de le voir sans que cela m'empêche d'enregistrer.
25. En tant que responsable, je veux que ce contrôle soit absent tant que je n'ai rien réglé, afin de ne pas être dérangé si le club ne s'en sert pas.

### Propositions de créneaux

26. En tant que responsable, je veux un bouton « Proposer des créneaux » sur un groupe, afin d'obtenir les créneaux qui conviennent à ses élèves sans les chercher sur la grille.
27. En tant que responsable, je veux que les propositions tiennent compte des disponibilités des élèves, de celles des moniteurs, des courts libres et de la limite de courts, afin qu'elles soient réalistes.
28. En tant que responsable, je veux que la durée proposée soit celle payée par les élèves du groupe, afin de ne pas la saisir.
29. En tant que responsable, je veux que les propositions soient classées, d'abord celles qui conviennent à tous les élèves, puis selon le nombre d'élèves indisponibles, afin de choisir la meilleure en premier.
30. En tant que responsable, je veux qu'à qualité égale les créneaux les plus demandés passent devant (mercredi et samedi pour les enfants, le soir pour les adultes), afin de suivre les habitudes du club.
31. En tant que responsable, je veux voir pour chaque proposition le jour, l'heure, le court, le moniteur et les élèves qui ne pourraient pas venir, afin de décider en connaissance de cause.
32. En tant que responsable, je veux qu'une proposition choisie ouvre le panneau « Nouveau cours » pré-rempli, afin de vérifier et d'enregistrer moi-même.
33. En tant que responsable, je veux un message clair quand aucun créneau ne convient, avec la raison principale (aucune disponibilité commune, aucun moniteur, aucun court libre), afin de savoir quoi changer.
34. En tant que responsable, je veux lancer les propositions pour tous les groupes sans cours, afin de construire une première version du planning en une fois.
35. En tant que responsable, je veux pouvoir accepter les propositions groupe par groupe, afin de garder la main.
36. En tant que responsable, je veux la liste des groupes sans proposition et des élèves qui ne pourraient venir à aucun créneau proposé, avec la raison, afin de savoir qui rappeler.

## Implementation Decisions

- **Vocabulaire.** Le terme métier reste « Élève » (pas « adhérent »). Libellés : « Sexe » (Fille / Garçon), « Catégorie » (Enfant / Adulte), « Durée payée » (1h / 1h30), « Courts réservés aux cours », « Proposer des créneaux ». À ajouter au glossaire de `docs/SPECS.md`.
- **Schéma élève.** Trois colonnes facultatives sur `students` : `sex` (`F` | `M`), `category` (`child` | `adult`), `paid_minutes` (60 | 90, contrôle `IN (60, 90)`). Ajout par `ALTER TABLE … ADD COLUMN` : aucune table recréée, déclencheurs de lecture seule (0004) intacts. Libre aux saisons terminées de rester sans valeur. *(L23)* Migration `0009_student_sex_category_paid_minutes.sql`, écrite à la main (drizzle-kit proposait de recréer `students`, ce qui aurait vidé `group_students` et `student_availabilities` en cascade) ; les contrôles sont nommés `students_sex_check`, `students_category_check`, `students_paid_minutes_check`.
- **Catégorie proposée.** Dans la fiche, quand la date de naissance est saisie et la catégorie vide, la catégorie est pré-remplie (moins de 18 ans au début de la saison = Enfant, même calcul que l'alerte d'âge). Elle reste modifiable ; on ne la recalcule jamais une fois choisie. *(L23, précisé)* Tant que l'utilisateur ne l'a pas choisie lui-même, la proposition suit les changements de la date de naissance (vide sans date valide). Une fiche existante ouverte avec une date de naissance et sans catégorie la montre proposée, sans que cela compte comme une modification (fermer ne demande pas d'abandonner) ; elle n'est enregistrée qu'avec la fiche. Choisir « — Non renseignée — » est un choix : la fiche est enregistrée sans catégorie. L'import, lui, ne propose rien d'après la date de naissance.
- **Import.** Trois champs ajoutés à `IMPORT_FIELDS`, avec synonymes (« Sexe », « Genre », « F/G » ; « Catégorie », « Enfant/Adulte » ; « Durée », « Durée payée », « Formule »). Valeurs reconnues sans tenir compte de la casse ni des accents ; valeur non reconnue = avertissement de ligne, valeur ignorée (comme un niveau inconnu). Les disponibilités restent hors import (le format du document du club n'est pas connu). *(L23)* Synonymes ajoutés : « Durée du cours », « Durée souscrite ». Durées reconnues : « 1h », « 1h00 », « 60 », « 60 min », « 1h30 », « 1 h 30 », « 1:30 », « 90 » ; toute autre durée (« 2h », « 45 ») avertit. En mise à jour d'un doublon, une valeur reconnue remplace celle de la fiche, une cellule vide ou inconnue la laisse.
- **Liste des élèves (L23).** Colonnes « Catégorie » et « Durée payée », triables ; filtres « Catégorie » et « Durée payée » avec une entrée « Non renseignée » (pour retrouver les fiches à compléter), combinables avec la recherche et les autres filtres. Le sexe reste dans la fiche, sans colonne. L'export Excel des élèves n'est pas modifié.
- **Reprendre ses coordonnées (L23).** Le sexe, donnée stable de la personne, est repris d'une saison passée ; ni la catégorie (elle change avec l'âge, et reste proposée d'après la date de naissance reprise) ni la durée payée (elle change selon la saison).
- **Niveaux.** La liste par défaut devient Baby tennis, Mini tennis, Initiation, Perfectionnement, Entraînement (`DEFAULT_LEVELS` et une nouvelle migration, UUID fixes). Sur une base existante, la migration ajoute ces 5 niveaux en tête, supprime les anciens niveaux par défaut qui ne sont utilisés par aucun élève ni groupe, et désactive ceux qui le sont (ils restent lisibles, plus proposés). Précisions (L24) : un niveau du club dont le libellé existe déjà (sans tenir compte de la casse) n'est pas ajouté en double ; un ancien niveau par défaut est reconnu à son UUID **et** à son libellé d'origine, un niveau renommé par le club étant devenu le sien ; « utilisé » vaut pour toutes les saisons, archivées comprises.
- **Effectif maximum facultatif.** `groups.max_size` devient nullable (contrôle `max_size IS NULL OR max_size > 0`), sans valeur par défaut dans la fiche. Vide = pas de limite : ni alerte « Groupe trop plein », ni ratio ; l'affichage montre « N élèves » au lieu de « N / M ». La feuille d'appel PDF garde 2 lignes vierges quand il n'y a pas de maximum. SQLite ne sait pas retirer un NOT NULL : la table `groups` est reconstruite sur le modèle de `0005_student_phone_optional.sql`, avec ses dépendantes (`group_students` en cascade, `lessons` et `lesson_exceptions` en `restrict`) et les déclencheurs de 0004.
- **Durée d'un groupe.** La durée de référence d'un groupe est celle de ses cours au planning habituel (date de référence). Un élève est « hors durée » si sa durée payée est renseignée et diffère de la durée d'un cours du groupe. Un groupe sans cours, ou un élève sans durée payée, ne déclenche rien. L'avertissement s'affiche dans la composition (badge des candidats, alerte des membres, à côté de « hors disponibilités ») ; il n'entre pas dans les conflits de la grille (§7), qui restent lisibles. *(L25, précisé)* Un groupe dont les cours n'ont pas tous la même durée signale l'élève dès qu'un cours diffère. Bulle et nom accessible : « Durée différente : 1h30 payée, cours de 1h » ; alerte : « 2 élèves à durée différente des cours (1h) : Léa Martin (1h30), Tom Petit (1h30) ». L'ordre des candidats reste réglé par les seules disponibilités. La règle est `mismatchedDurationLessons` (`src/domain/availability.ts`).
- **Répartition.** La composition d'un groupe affiche une ligne « 3 filles, 2 garçons · 5 enfants » (seulement les valeurs renseignées ; *L25* : sous le titre « Élèves du groupe », place réservée, vide sans valeur renseignée). La mixité n'est ni imposée ni recherchée par les propositions.
- **Restitution.** Liste des groupes : compteur total (comme celui des élèves), filtre « Niveau », décompte par niveau sous le filtre, indicateur « Aucun cours » sur les groupes sans cours au planning habituel (à sa date de référence, comme la grille ; cours ponctuels non comptés). Total et décompte portent sur tous les groupes de la saison, archivés compris, quels que soient recherche et filtre. Liste des élèves : entrée « Sans groupe » dans le filtre « Groupe ». L'export Excel des groupes n'est pas modifié.
- **Limite de courts.** Réglage facultatif de la saison (`seasons.lesson_courts_max`, vide = pas de contrôle), recopié à la duplication. Nouveau contrôle de conflit « courts réservés dépassés » : pour chaque cours (ou séance active), si le nombre de courts distincts occupés au même moment dépasse le réglage, un avertissement par cours « 3 courts occupés en même temps (2 réservés aux cours) ». Jamais bloquant, comme tous les conflits (§7).
- **Moteur de propositions.** Fonction pure du domaine, sans accès à la base : en entrée le groupe (élèves et leurs plages, durée), les moniteurs et leurs plages, les cours existants de la semaine type, les courts actifs, l'amplitude et les jours affichés, la limite de courts ; en sortie une liste classée de propositions `{jour, début, durée, court, moniteur, élèves indisponibles}`. Recherche exhaustive au pas de 15 min sur la semaine type (7 jours × amplitude × courts × moniteurs : quelques dizaines de milliers de cas, sans solveur externe).
  - Durée : la durée payée majoritaire des élèves du groupe, sinon 1h ; modifiable dans la fenêtre avant calcul.
  - Exclus : moniteur hors disponibilités ou déjà en cours, court occupé, limite de courts dépassée.
  - Classement : nombre d'élèves indisponibles croissant, puis créneau prioritaire (catégorie majoritaire du groupe : Enfant → mercredi et samedi ; Adulte → début à 18h ou plus tard), puis heure la plus tôt, puis ordre des courts et des moniteurs. Une proposition par jour et heure (le meilleur court/moniteur), 10 au plus.
  - Un groupe sans élève ayant des plages rend tout créneau compatible : les propositions ne sont alors classées que par priorité, et la fenêtre le dit.
  - *(L28, précisé)* Un élève est indisponible sur un créneau hors de ses plages, ou s'il a déjà un cours qui le chevauche (avec ce groupe ou un autre). Un créneau où aucun élève du groupe ne pourrait venir n'est pas proposé. Catégorie d'un élève : renseignée, sinon proposée d'après la date de naissance ; égalité enfants/adultes ou aucune catégorie : pas de priorité. Durée : égalité entre durées payées → 1h. À priorité égale, l'heure la plus tôt puis le jour de la semaine ; le court et le moniteur retenus sont les premiers libres dans l'ordre des référentiels (moniteur d'abord). « Le soir » est la constante `EVENING_START` (18h) de `src/domain/proposals.ts`. Raison principale quand rien n'est proposé : aucun moniteur disponible sur les jours et heures du planning → « aucun moniteur » ; sinon aucun créneau où un élève peut venir → « aucune disponibilité commune » ; sinon aucun moniteur disponible quand un élève peut venir → « aucun moniteur » (compléter leurs disponibilités) ; sinon des moniteurs disponibles mais tous déjà en cours → « moniteurs déjà en cours » (déplacer un cours, ou un autre moniteur) ; sinon « aucun court libre » (courts occupés ou limite atteinte). La recherche exhaustive tient en quelques millisecondes sur `seedVolume` : le repli prévu aux risques n'a pas servi.
- **Fenêtre des propositions.** Ouverte depuis la page du groupe et depuis la grille quand un groupe est choisi dans le filtre « Groupe ». Liste des propositions avec jour, heure, court, moniteur et « Tous les élèves disponibles » ou « 2 élèves indisponibles : … ». Choisir une proposition ferme la fenêtre et ouvre « Nouveau cours » pré-rempli sur la semaine type. Aucune proposition : message avec la raison principale. *(L28, précisé)* Points d'entrée : bouton de l'en-tête de la page du groupe et bouton du menu « Filtres » de la grille (grisé avec « Choisissez d'abord un groupe » sans groupe filtré) ; absents en consultation seule. Pas de bouton « Calculer » : changer la durée recalcule aussitôt la liste. Depuis la page du groupe, le choix mène au planning ; depuis une semaine précise, le planning repasse au planning habituel avant d'ouvrir « Nouveau cours ». Focus sur « Durée » (aussi après le chargement depuis la page du groupe), rendu à « Filtres » depuis la grille ; fenêtre ancrée en haut pour que rien ne bouge quand la liste change.
- **Propositions pour tous les groupes.** Depuis le planning habituel, « Proposer pour les groupes sans cours » traite les groupes sans cours un par un, des plus contraints (moins de créneaux possibles) aux moins contraints, chaque proposition retenue occupant son court et son moniteur pour les suivants. Le résultat est un tableau : une proposition par groupe, à accepter ou écarter ligne par ligne ; « Accepter » crée le cours (une commande annulable, §5.3). En dessous, « Non placés » : groupes sans proposition (raison) et élèves indisponibles sur la proposition de leur groupe.
- **Spec produit.** `docs/SPECS.md` §1.2 : la génération automatique sort du hors périmètre, remplacée par « placement automatique sans validation » ; nouvelle section sur les propositions. *(L28)* Section §7 bis ; terme « Proposition (de créneau) » au glossaire.

## Testing Decisions

- Un bon test vérifie un comportement observable : ce qu'affiche l'écran, ce que renvoie le moteur de propositions, ce que contient la liste des conflits. Pas la forme interne des données.
- **Moteur de propositions** : fonction pure, testée en Vitest dans un nouveau `proposals.test.ts` (logique qui mérite un test, `docs/CODING_STANDARDS.md`) : intersection des disponibilités, exclusion moniteur/court/limite, classement (tous disponibles d'abord, priorité enfants/adultes), plafond de 10, groupe sans plages, aucune proposition et sa raison, ordre de traitement des groupes en mode global.
- **Conflits** : le contrôle de limite de courts s'ajoute aux tests existants de `conflicts` (sous la limite, au-dessus, réglage vide, séance annulée ignorée).
- **Composition** : « hors durée » et la répartition s'ajoutent à `composition.test.ts`.
- **Import** : les trois colonnes et leurs valeurs reconnues s'ajoutent aux tests de `studentImport`.
- **Migrations** : `migrations.test.ts` vérifie, sur une base peuplée, que la reconstruction de `groups` conserve groupes, composition, cours et exceptions, et que les niveaux utilisés sont désactivés, pas supprimés.
- **Duplication, RGPD** : les tests existants vérifient la reprise des trois champs et du réglage de courts.
- **Playwright** : fiche élève (saisie, catégorie proposée), import des trois colonnes, groupe sans maximum, filtres et compteurs, avertissement de limite de courts, fenêtre des propositions jusqu'au « Nouveau cours » pré-rempli, propositions globales avec acceptation et liste des non placés. Données par `seedPlanning`, étendu aux nouveaux champs.
- **Données réelles** : dès réception du document et du planning du club, un jeu anonymisé sert de recette aux propositions (Definition of Done de [retours.md](retours.md)).

## Out of Scope

- Composition automatique des groupes (former les groupes à partir des élèves). Le club regroupe d'abord par niveau et dispos ; ce chantier aide à placer des groupes déjà formés. À rouvrir avec le planning réel.
- Placement automatique sans validation, ou réorganisation des cours déjà placés.
- Recherche active de la mixité.
- Disponibilités dans l'import (en attente du document du club).
- Blocage d'un cours hors disponibilités (décision : avertissement, comme aujourd'hui).
- Âge minimum par niveau.

## Further Notes

- « Le soir » est fixé à 18h en attendant la réponse du club ; la valeur est une constante du moteur, à transformer en réglage si le club la précise autrement.
- Le moteur doit tenir sous la seconde sur le jeu `seedVolume` ; sinon, réduire la recherche aux jours et heures où le groupe a au moins un élève disponible.
- Les élèves existants n'ont ni sexe, ni catégorie, ni durée : aucun nouvel avertissement ne doit apparaître tant que rien n'est saisi.
