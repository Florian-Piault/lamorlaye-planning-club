# Spec — Composition automatique des groupes

> Source : retour du club du 05/12/2026 et décisions de la [carte](map.md) (tickets 02 à 10, résolus le 05/12/2026). Les réponses du club encore attendues sont dans [Questions au club](issues/01-questions-au-club.md).

## Problem Statement

Le club forme ses groupes **à partir de ses élèves** : il les rassemble par niveau, par âge, par durée de cours payée (1h ou 1h30) et par disponibilités, avec 4 élèves par groupe pour les moins de 18 ans et 6 pour les adultes. Il place ensuite les cours de chaque groupe.

Kairos suppose l'ordre inverse. Son guidage fait créer les groupes avant les élèves, et l'onglet Groupes précède l'onglet Élèves. Rien n'aide à former les groupes : le responsable doit lui-même croiser niveaux, âges, durées et disponibilités de dizaines d'élèves. Les niveaux n'ont pas de tranche d'âge, alors que le club les classe aussi par âge. L'effectif maximum d'un groupe est vide par défaut. Enfin, la fiche élève porte un champ Sexe dont le club dit n'avoir pas besoin.

Une fois les groupes formés, il faut encore placer leurs cours un par un : « Proposer des créneaux » ne traite qu'un groupe à la fois.

## Solution

- **Élèves puis Groupes** : les onglets du club et les étapes du guidage passent dans l'ordre Saison, Courts, Moniteurs, Élèves, Groupes.
- **Tranche d'âge des niveaux** : chaque niveau peut porter un âge minimal et un âge maximal. La tranche pré-remplit celle d'un groupe, sert à proposer le niveau d'un élève et déclenche un avertissement quand l'âge de l'élève n'y tombe pas.
- **Taille des groupes** : un réglage de la saison (enfants 4, adultes 6), utilisé par la composition.
- **Composer les groupes** : depuis l'onglet Groupes, Kairos **propose** une répartition des élèves sans groupe. Les élèves d'un groupe ont le même niveau, la même durée et la même catégorie, un âge dans la tranche du niveau, et un créneau commun où tous, ainsi qu'au moins un moniteur, sont disponibles. Le responsable relit la proposition dans une fenêtre, la retouche (déplacer un élève, renommer ou écarter un groupe), puis crée les groupes d'un clic. Les élèves non placés sont listés avec leur raison. Rien n'est créé sans lui.
- **Placer les cours** : après la création, « Placer les cours » ouvre la fenêtre « Proposer pour les groupes sans cours » (ancien lot L29 de `retours-club`). Elle propose un créneau, un court et un moniteur pour chaque groupe sans cours, à accepter ligne par ligne.
- **Champ Sexe supprimé** de la fiche, de l'import, des exports et de la base.

## User Stories

### Ordre Élèves puis Groupes

1. En tant que responsable, je veux trouver l'onglet Élèves avant l'onglet Groupes, pour suivre l'ordre dans lequel le club travaille.
2. En tant que responsable qui démarre une saison, je veux que les pastilles d'étape et l'accueil « Avant de construire le planning » m'indiquent Élèves avant Groupes, pour saisir mes élèves d'abord.
3. En tant que responsable, je veux que le toast « Étape suivante » m'envoie vers Groupes une fois les premiers élèves saisis, pour enchaîner sur la composition.
4. En tant que responsable qui saisit un élève alors qu'aucun groupe n'existe, je veux lire « Aucun groupe pour l'instant : ils se composent depuis l'onglet Groupes, une fois les élèves saisis. », pour comprendre pourquoi la liste des groupes est vide.
5. En tant que responsable, je veux que l'étape Groupes soit faite dès qu'un groupe existe, qu'il ait été créé à la main ou par la composition, pour que le guidage avance dans les deux cas.

### Tranche d'âge des niveaux

6. En tant que responsable, je veux saisir un âge minimal et un âge maximal pour chaque niveau dans l'onglet Niveaux, pour noter que Baby tennis est pour les 3–4 ans, par exemple.
7. En tant que responsable, je veux pouvoir laisser la tranche d'un niveau vide, pour ne rien imposer tant que le club ne l'a pas précisée.
8. En tant que responsable, je veux voir la tranche de chaque niveau dans la liste des niveaux et dans la liste « Niveau » de la fiche élève (« Baby tennis · 3–4 ans »), pour choisir le bon niveau.
9. En tant que responsable qui crée un groupe ou change son niveau, je veux que sa tranche d'âge soit pré-remplie avec celle du niveau tant que je ne l'ai pas saisie, pour ne pas la recopier.
10. En tant que responsable, je veux pouvoir resserrer la tranche d'un groupe (par exemple Initiation 6–8 ans), pour faire plusieurs groupes d'âge dans un même niveau.
11. En tant que responsable, je veux que mes groupes existants gardent leur tranche quand je saisis celle d'un niveau, pour que rien ne change sans moi.
12. En tant que responsable qui saisit un élève sans cocher de groupe, je veux que le niveau soit proposé d'après son âge quand un seul niveau convient, pour gagner du temps sur les petits.
13. En tant que responsable, je veux que rien ne soit proposé quand plusieurs niveaux conviennent à l'âge, parce que le niveau dépend du jeu de l'élève.
14. En tant que responsable, je veux un avertissement non bloquant (« Léa aura 11 ans, Baby tennis est pour les 3–4 ans ») quand l'âge de l'élève sort de la tranche de son niveau, pour repérer une erreur de saisie.

### Taille des groupes

15. En tant que responsable, je veux régler dans la fiche de la saison la taille des groupes d'enfants (4) et d'adultes (6), pour l'ajuster si le club change d'avis.
16. En tant que responsable, je veux que ce réglage soit recopié quand je duplique une saison, pour ne pas le ressaisir.
17. En tant que responsable qui met Kairos à jour, je veux que mes saisons existantes reçoivent 4 et 6, pour composer sans rien régler d'abord.
18. En tant que responsable, je veux qu'un groupe créé à la main garde un maximum vide par défaut, comme aujourd'hui.

### Composer les groupes

19. En tant que responsable, je veux voir en tête de l'onglet Groupes combien d'élèves n'ont pas de groupe, avec le bouton « Composer les groupes », pour savoir qu'il reste à les répartir.
20. En tant que responsable, je ne veux plus voir cet encart quand tous les élèves ont un groupe, ou dans une saison terminée.
21. En tant que responsable, je veux que la composition ne prenne que les élèves sans groupe, pour que les groupes existants ne bougent pas.
22. En tant que responsable, je veux que chaque groupe proposé n'ait qu'un niveau, qu'une durée payée et qu'une catégorie Enfant / Adulte, pour respecter l'organisation du club.
23. En tant que responsable, je veux que l'âge de chaque élève tombe dans la tranche de son niveau, quand elle est renseignée.
24. En tant que responsable, je veux que les membres d'un groupe proposé aient un créneau commun d'au moins la durée du cours, dans leurs disponibilités et dans celles d'au moins un moniteur, pour que le groupe puisse ensuite être placé.
25. En tant que responsable, je veux que la composition vise 4 élèves par groupe d'enfants et 6 par groupe d'adultes, selon le réglage de la saison.
26. En tant que responsable, je veux que les créneaux qui réunissent le plus d'élèves soient remplis d'abord, en servant en premier les élèves qui ont le moins de possibilités, pour placer le plus d'élèves.
27. En tant que responsable, je veux qu'à égalité la composition préfère les âges les plus proches, puis les créneaux prioritaires (mercredi et samedi pour les enfants, à partir de 18h pour les adultes), pour des groupes homogènes aux heures demandées.
28. En tant que responsable, je veux que les élèves sans disponibilités saisies servent à compléter les groupes en dernier, avec la mention « disponibilités non renseignées », pour qu'ils ne prennent pas la place des élèves contraints.
29. En tant que responsable, je veux qu'un groupe soit proposé dès 2 élèves compatibles et signalé « Incomplet : 2 / 4 », pour ne pas laisser des élèves de côté faute d'en trouver assez.
30. En tant que responsable, je veux qu'un élève ne reçoive qu'un groupe, pour que la composition reste simple. Un deuxième cours s'ajoute à la main.
31. En tant que responsable, je veux relire la proposition dans une fenêtre qui annonce « 5 groupes proposés pour 19 élèves sans groupe · 2 non placés ».
32. En tant que responsable, je veux voir chaque groupe proposé sur une carte avec son nom, son niveau, sa tranche, sa durée, son créneau commun, son effectif et ses membres (avec leur âge), pour juger s'il tient.
33. En tant que responsable, je veux que les groupes proposés s'appellent « Mini tennis · mercredi 14:00 » ou « Initiation adultes · mardi 19:00 », et pouvoir les renommer avant création.
34. En tant que responsable, je veux déplacer un élève vers un autre groupe proposé ou vers les non-placés grâce à « Déplacer vers… », pour corriger la proposition.
35. En tant que responsable, je veux que l'effectif se mette à jour pendant mes retouches, avec « trop plein » quand je dépasse la taille visée.
36. En tant que responsable, je veux décocher un groupe pour ne pas le créer, sans perdre le reste de la proposition.
37. En tant que responsable, je veux voir les élèves non placés en bas de la fenêtre avec leur raison (« Niveau non renseigné », « Âge hors de la tranche du niveau », « Aucun créneau possible », « Aucun autre élève compatible », « Aucun créneau commun avec des élèves compatibles », « Seul élève restant »), pour savoir quoi compléter.
38. En tant que responsable, je veux pouvoir placer un élève non placé dans un groupe proposé, pour décider moi-même des cas limites.
39. En tant que responsable, je veux que « Annuler », Échap ou la croix me demandent « Abandonner les modifications ? » si j'ai retouché la proposition, pour ne pas perdre mes retouches par erreur.
40. En tant que responsable, je veux que « Créer N groupes » crée en une fois les groupes cochés et non vides, avec leur niveau, leurs membres, un maximum égal à la taille visée et la tranche de leur niveau.
41. En tant que responsable, je veux que rien ne soit créé si l'écriture échoue, et que le message reste dans la fenêtre avec ma proposition intacte.
42. En tant que responsable, je veux après la création rester sur la liste des groupes, avec un toast « 5 groupes créés » et l'action « Placer les cours ».
43. En tant que responsable, je veux pouvoir relancer la composition plus tard pour les élèves ajoutés entre-temps.
44. En tant que responsable qui utilise le clavier, je veux parcourir la fenêtre, cocher, renommer et déplacer sans souris, avec des noms accessibles explicites (« Déplacer Léa Martin »).
45. En tant que responsable, je veux le même résultat chaque fois que je compose avec les mêmes données, pour pouvoir comparer.

### Placer les cours (ancien L29)

46. En tant que responsable qui vient de créer des groupes, je veux que « Placer les cours » ouvre « Proposer pour les groupes sans cours » sur le planning habituel, pour obtenir une première version du planning.
47. En tant que responsable, je veux que les groupes soient traités du plus contraint au moins contraint, chaque proposition retenue occupant son court et son moniteur pour les suivants, pour ne pas proposer deux fois le même moniteur.
48. En tant que responsable, je veux accepter ou écarter chaque ligne. « Accepter » crée le cours, et « Annuler » (§5.3) le retire.
49. En tant que responsable, je veux voir les groupes qu'aucune proposition ne couvre, avec leur raison, pour les placer à la main.
50. En tant que responsable, je veux que les groupes acceptés quittent l'état « Aucun cours » de la liste des groupes.

### Retrait du champ Sexe

51. En tant que responsable, je ne veux plus voir le champ Sexe dans la fiche élève, puisque le club ne s'en sert pas.
52. En tant que responsable, je ne veux plus voir la ligne « 2 filles, 1 garçon · 3 enfants » sous « Élèves du groupe ».
53. En tant que responsable qui importe un fichier avec une colonne « Sexe » ou « Genre », je veux qu'elle soit ignorée comme toute colonne non reconnue.
54. En tant que responsable, je veux que l'export RGPD et la reprise des coordonnées d'une saison passée ne parlent plus du sexe.
55. En tant que responsable, je veux que la mise à jour retire le champ sans toucher aux groupes, aux disponibilités ni aux autres données des élèves, avec une sauvegarde « Avant mise à jour » préalable.

## Implementation Decisions

- **Vocabulaire.** Nouveaux libellés :
  - « Composer les groupes » (bouton et titre de la fenêtre) ;
  - « N élèves sans groupe » (encart) ;
  - « Créer N groupes », « Déplacer vers… », « Non placé », « Incomplet : 2 / 4 », « trop plein », « disponibilités non renseignées » ;
  - « Taille des groupes : enfants / adultes » (fiche de la saison) ;
  - « Placer les cours » (action du toast) ;
  - le texte de la tranche d'un niveau reprend celui du groupe (« 6–8 ans », « 18 ans et plus »).

  Le glossaire de `docs/SPECS.md` reçoit « Composition proposée » et « Taille des groupes », et perd « Sexe ». Le §1.2 précise que la composition, comme le placement, **propose** sans rien créer.
- **Ordre des onglets et du guidage.** Les onglets à pastille passent à Saison, Courts, Moniteurs, Élèves, Groupes ; Niveaux et Fermetures restent sans pastille. Le guidage suit le même ordre : pastilles, accueil, toast « Étape suivante ». Les règles d'une étape (faite dès une fiche) et l'accueil du Planning (il attend court, moniteur et groupe) ne changent pas. Dans la fiche élève, la liste « Groupes » laisse place à la phrase d'attente tant que la saison n'a aucun groupe.
- **Schéma : niveaux.** Ajout de deux entiers facultatifs à `levels`, âge minimal et âge maximal, avec le même contrôle que la tranche du groupe. Ajout par `ADD COLUMN`, sans recréer la table. Les 5 niveaux restent sans tranche à la mise à jour.
- **Tranche proposée au groupe.** Dans la fiche groupe, choisir un niveau pré-remplit la tranche tant qu'elle n'a pas été saisie, à la création comme au changement de niveau, sur le modèle du niveau proposé de l'élève. Les groupes existants ne sont pas modifiés. L'alerte « hors tranche » reste celle du groupe. *(Précisé en L33 : la tranche compte comme saisie dès qu'un des deux âges est tapé, même effacé ensuite, et dès l'ouverture d'une fiche qui en a une ; un niveau sans tranche vide la tranche proposée.)*
- **Niveau proposé à l'élève.** Le premier groupe coché reste prioritaire. Sans groupe coché, si l'âge au début de la saison ne tombe que dans la tranche d'un seul niveau actif, ce niveau est proposé ; sinon rien n'est proposé. *(Précisé en L33 : un groupe coché sans niveau empêche aussi la proposition d'après l'âge ; un niveau sans tranche ne compte pas ; la proposition suit la date de naissance, saisie ou reprise par « Reprendre ses coordonnées », tant que le niveau n'a pas été choisi ; en saisie en série, un niveau proposé n'est pas reporté sur la fiche suivante ; la tranche d'un niveau s'affiche avec le texte de celle des groupes (« jusqu'à 4 ans ») ; l'import n'applique pas la proposition d'après l'âge.)*
- **Alerte d'âge du niveau.** Elle s'affiche dans la zone de messages de la fiche élève, à côté des autres alertes d'âge : « Léa aura 11 ans, Baby tennis est pour les 3–4 ans ». Elle ne bloque pas. L'âge est calculé au début de la saison, comme ailleurs.
- **Schéma : saison.** Ajout de deux entiers obligatoires à `seasons`, taille des groupes d'enfants (défaut 4) et d'adultes (défaut 6), de 1 à 99. Les saisons existantes reçoivent 4 et 6, et la duplication de saison les recopie. On les saisit dans la fiche de la saison, près de « Courts réservés aux cours ».
- **Schéma : retrait du sexe.** Une nouvelle migration retire la colonne avec `ALTER TABLE students DROP COLUMN sex`. SQLite 3.46 dans l'application et 3.49 dans les tests l'acceptent : la colonne ne porte que sa propre contrainte, et aucun index, clé ni déclencheur ne la cite. La table n'est pas recréée : aucune cascade sur la composition des groupes ni sur les disponibilités. La migration est écrite à la main si drizzle-kit propose une reconstruction, puis le snapshot et le journal sont alignés. Le détail des endroits à toucher est dans l'[Inventaire du champ Sexe](issues/02-inventaire-du-champ-sexe.md).
- **Retrait du sexe ailleurs.** Fiche élève, validation, import (champ et synonymes retirés : la colonne devient une colonne inconnue), export RGPD, reprise des coordonnées d'une saison passée. La répartition du groupe disparaît en entier, place réservée comprise. Les notes de version mentionnent le retrait ; aucun message n'apparaît dans l'application.
- **Moteur de composition.** C'est une fonction pure du domaine, sans accès à la base, voisine du moteur de propositions et qui en réutilise les briques : pas de 15 min, disponibilité d'un élève sur un intervalle, catégorie proposée d'après la date de naissance, âge au début de la saison, créneau prioritaire.
  - **Entrée** :
    - les élèves sans groupe de la saison, chacun avec son identifiant, son nom, son niveau, sa durée payée, sa catégorie, sa date de naissance et ses plages ;
    - les niveaux et leur tranche ;
    - les moniteurs actifs et leurs plages ;
    - les jours affichés, l'amplitude, le début de la saison et les deux tailles de groupe.

    La catégorie retenue est celle renseignée, sinon celle proposée d'après la date de naissance : le moteur la calcule lui-même. Les niveaux passés sont ceux de la saison, archivés compris ; un niveau absent de la liste compte comme « Niveau non renseigné » *(précisé en L35)*.
  - **Sortie** :
    - des groupes proposés, chacun avec son nom proposé, son niveau, sa catégorie, sa durée, sa tranche (celle du niveau), sa taille visée, son créneau commun (jour, début, fin) et ses membres ;
    - des non-placés, chacun avec sa raison.
  - **Algorithme** (approche A de [Algorithmes de composition](issues/03-algorithmes-de-composition.md)) :
    - **Paquets.** Les élèves sont répartis en paquets selon le niveau, la durée et la catégorie, en écartant ceux hors de la tranche de leur niveau.
    - **Créneaux candidats.** Ce sont les créneaux de la durée au pas de 15 min, dans les jours affichés et l'amplitude, et dans les plages d'au moins un moniteur actif. Pour chaque paquet, on calcule l'ensemble des élèves disponibles sur chacun.
    - **Choix d'un groupe.** À chaque tour, on prend le créneau qui réunit le plus d'élèves, plafonné à la taille visée. On sert d'abord les élèves les plus contraints, ceux qui ont le moins de créneaux : à effectif égal, le créneau qui sert l'élève le moins souple l'emporte (comparaison des nombres de créneaux de ses membres, du plus petit au plus grand), et sur un créneau trop demandé les moins souples sont retenus d'abord. À égalité, on prend les âges les plus proches, puis le créneau prioritaire, puis le plus tôt dans la semaine. L'écart d'âge ne compte que les dates de naissance connues : un élève sans date ne l'agrandit pas ; sur un créneau trop demandé, les élèves sans date passent avant ceux à date connue, puis viennent les dates connues les plus proches, et un élève sans date compte pour le plus proche en âge. *(Précisé en L35 : la spec ne disait pas où la contrainte entre dans l'ordre, ni comment compter un âge inconnu.)*
    - **Élèves sans plage.** Ils ne comptent pas dans le choix des créneaux. Ils rejoignent d'abord, un chacun, les élèves avec plages restés seuls de leur paquet (le moins souple d'abord, à l'âge le plus proche, sur son créneau prioritaire le plus tôt), pour placer le plus d'élèves ; ils complètent ensuite les groupes non pleins de leur paquet (les moins remplis d'abord, à l'âge le plus proche), puis forment entre eux des groupes au créneau prioritaire le plus tôt. *(Ajout de L35 : l'élève resté seul n'était pas prévu ; sans cela, il restait non placé alors qu'un élève sans plage pouvait le rejoindre.)*
    - **Groupes incomplets.** Un groupe existe dès 2 élèves. La taille visée vaut au moins 2 : une taille de saison de 1 (permise par L34) vise 2 élèves *(arbitré en L35)*.
    - **Créneaux candidats.** *(Écart de L35)* `candidateSlots` recopie l'énumération jour × début de `proposeSlots` pour ne pas toucher `proposals.ts` pendant L29 ; à factoriser après la fusion de L29.
    - **Ordre stable.** Le résultat est trié sur le nom, le prénom puis l'identifiant, pour que la même entrée donne toujours la même sortie.
  - **Raisons**, dans cet ordre ; la première qui s'applique l'emporte :
    1. Donnée manquante : « Niveau non renseigné », « Durée payée non renseignée », « Catégorie non renseignée » (ni catégorie ni date de naissance), ou « Date de naissance non renseignée » quand le niveau a une tranche.
    2. « Âge hors de la tranche du niveau ».
    3. « Aucun créneau possible » : aucune plage de la durée, ou aucun moniteur disponible dans ses plages.
    4. « Aucun autre élève compatible » : parmi les élèves de même niveau, durée et catégorie qui ont un créneau possible *(précisé en L35)*.
    5. « Aucun créneau commun avec des élèves compatibles ».
    6. « Seul élève restant ».
  - **Nom proposé** : le libellé du niveau, suivi de « adultes » pour la catégorie Adulte, puis « · jour heure » du créneau commun.
- **Fenêtre « Composer les groupes ».** Elle reprend la fenêtre commune : garde de saisie, Échap, focus. Elle est ouverte depuis l'encart de l'onglet Groupes, présent hors saison terminée et quand au moins un élève est sans groupe. Prototype retenu : variante A de [composer-les-groupes](prototypes/composer-les-groupes/README.md).
  - **En-tête** : la description résume la proposition, suivie d'une phrase sur la règle.
  - **Une carte par groupe** : une case « créer », cochée par défaut ; le nom modifiable ; la ligne niveau · tranche · durée · créneau commun ; l'effectif ; les membres, chacun avec « Déplacer vers… » (autres groupes et « Non placé »).
  - **En bas** : la section « Élèves non placés (N) », chacun avec sa raison et « Déplacer vers… ». Un élève déplacé à la main vers les non-placés porte la raison « Retiré à la main ».
  - **Bouton** : « Créer N groupes » compte les groupes cochés et non vides ; il est grisé à zéro.
  - **Retouches** : elles restent en mémoire dans la fenêtre ; le moteur n'est pas relancé.
  - *(Précisé en L36)* **Noms** : deux groupes proposés peuvent recevoir le même nom (même niveau et même créneau, ou composition relancée) ; un nom déjà porté par un groupe de la saison ou par un groupe proposé avant lui reçoit « (2) », « (3) »… À la création, le nom d'un groupe à créer ne peut être ni vide, ni porté par un groupe de la saison, ni par un autre groupe à créer : message dans la zone de messages de la fenêtre, focus sur le champ, rien n'est écrit. **« Déplacer vers… »** : une liste suivie d'un bouton « Déplacer » (nom accessible « Déplacer Léa Martin ») ; choisir ne déplace rien, seul le bouton applique le choix (WCAG 3.2.2 : au clavier, les flèches et les lettres changent la valeur d'une liste fermée ; aucun menu commun n'existe dans `src/components/ui/`) ; le premier choix de la liste, « Déplacer vers… », n'agit pas ; chaque groupe y porte son nombre d'élèves et sa taille visée (« (3 / 4) ») ; le focus suit l'élève déplacé ; rien n'interdit d'y placer un élève d'un autre niveau, d'une autre durée ou d'une autre catégorie. **Description** : tenue à jour pendant les retouches, elle compte les groupes à créer, leurs élèves, les élèves des groupes décochés (« · 5 élèves non retenus ») et la section des non-placés (« Aucun groupe proposé » quand aucun groupe n'est à créer). Un non-placé sans plage porte aussi « disponibilités non renseignées ». La section des non-placés disparaît quand elle est vide. Détail dans `docs/SPECS.md` §8.
- **Création.** « Créer N groupes » écrit en une seule transaction les groupes et leur composition, dans un nouveau dépôt qui réutilise la création d'un groupe et l'inscription d'un élève. En cas d'échec, rien n'est écrit et le message s'affiche dans la zone de messages de la fenêtre. En cas de succès, la fenêtre se ferme et la liste se relit. Le toast « N groupes créés » porte l'action « Placer les cours », qui ouvre le planning habituel sur « Proposer pour les groupes sans cours ». Les groupes créés ne portent ni moniteur ni cours. *(Précisé en L36 : la saison, les élèves sans groupe, les niveaux et les moniteurs sont relus en base à chaque « Composer les groupes » ; le message d'échec est « Les groupes n'ont pas été créés : … » ; un élève inscrit dans un groupe ou supprimé depuis l'ouverture fait échouer toute la création ; après une création qui place le dernier élève sans groupe, l'encart disparaît et le focus passe à « Nouveau groupe ».)*
- **Proposer pour les groupes sans cours (ancien L29).** Le contenu et les critères sont ceux de `.plan/retours-club/lots.md` (L29) et de sa spec :
  - mode global du moteur de propositions, du groupe le plus contraint au moins contraint, avec réservation des courts et moniteurs retenus ;
  - tableau à accepter ou écarter ligne par ligne ; « Accepter » crée le cours, par une commande annulable ;
  - section « Non placés » qui donne la raison de chaque **groupe**.

  Deux points d'entrée : le toast après la composition, et un bouton du planning habituel. Le risque « pas sans le jeu réel du club » reste valable.

  *(L29, précisé)* Le bouton est dans la barre de mode du planning habituel (la barre d'outils, sur une ligne à 960 px, n'a plus de place) ; par la navigation, l'ouverture repasse au planning habituel si une semaine précise était affichée. Le toast y mène par la navigation vers `#/planning?proposer=groupes-sans-cours` (aide `useOpenGroupsProposals`). La contrainte d'un groupe est son nombre de créneaux possibles sur le planning de départ, l'ordre alphabétique français des noms départage. Un groupe sans élève n'est pas placé (raison « Aucun élève dans le groupe »). Le calcul est figé pendant que la fenêtre est ouverte : écarter une ligne ne libère pas son créneau pour les autres (ses élèves quittent les non placés), la réouverture recalcule ; « Cours créé » se lit dans le planning, une annulation rend la ligne acceptable. Détail dans `docs/SPECS.md` §7 bis.
- **Spec produit.** `docs/SPECS.md` évolue dans ces sections : §2 (glossaire), §3.1 (tailles des groupes), §3.4 (tranche proposée), §3.5 (sexe retiré), §3.5 bis (tranche du niveau), §4.5 (ordre des étapes), §7 bis (mode global), §8 (encart et fenêtre de composition, répartition retirée), §9.1 (import) et §11.6 (RGPD). Les lots L29 et L30 de `retours-club` y renvoient à ce chantier.

## Testing Decisions

- Un bon test vérifie un comportement observable : ce que renvoie le moteur pour une entrée donnée, ce qu'affiche l'écran, ce que contient la base après une action. Il ne vérifie ni la forme interne des données ni l'ordre des appels.
- **Coutures retenues** : le moteur de composition (nouvelle couture, la seule), le parcours Playwright de l'onglet Groupes, et les coutures existantes pour le reste.
- **Moteur de composition (Vitest)**, sur le modèle des tests du moteur de propositions :
  - **paquets** : niveau, durée et catégorie jamais mêlés ;
  - **tranche du niveau** : appliquée quand elle est renseignée, ignorée sinon ;
  - **créneau commun** : dans les plages de tous les membres et d'au moins un moniteur ; aucun moniteur disponible donne la raison « Aucun créneau possible » ;
  - **taille visée** : 4 ou 6 selon la catégorie, et suit le réglage ;
  - **ordre de choix** : le créneau le plus dense d'abord, l'élève contraint servi avant un élève souple ;
  - **départages** : âges proches, puis créneau prioritaire ;
  - **élèves sans plage** : placés en dernier et signalés ;
  - **groupe incomplet** : formé dès 2 élèves ; un élève seul n'est pas placé ;
  - **raisons** : chacune des six, et la priorité entre elles ;
  - **noms proposés** ;
  - **déterminisme** : même entrée, même sortie, quel que soit l'ordre des élèves en entrée ;
  - **performance** : un cas s'ajoute au banc de volumétrie existant (500 élèves sans groupe) et doit tenir sous la seconde.
- **Moteur de propositions (Vitest)** : le mode global de L29 s'ajoute aux tests existants, avec les critères de L29.
- **Guidage (Vitest)** : les tests existants passent à l'ordre Élèves puis Groupes.
- **Migrations (Vitest)** : sur une base peuplée, le retrait du sexe conserve élèves, composition des groupes et disponibilités ; les niveaux reçoivent une tranche vide ; les saisons reçoivent 4 et 6. Les tests de la migration 0009 sont adaptés.
- **Duplication, RGPD, import, reprise des coordonnées (Vitest)** : les tests existants perdent le sexe et vérifient la recopie des deux tailles. L'import vérifie qu'une colonne « Sexe » est ignorée.
- **Playwright** :
  - ordre des onglets et des pastilles ;
  - phrase d'attente de la fiche élève ;
  - tranche d'un niveau, puis pré-remplissage d'un groupe ;
  - niveau proposé et avertissement d'âge dans la fiche élève ;
  - tailles dans la fiche de la saison ;
  - parcours complet : encart, fenêtre, déplacement d'un élève, décochage d'un groupe, « Créer N groupes », toast, « Placer les cours », acceptation de deux lignes ;
  - retrait de la répartition et du champ Sexe.

  Les données sont posées par `seedPlanning`, étendu aux tranches des niveaux et aux tailles de la saison, et privé du sexe. Les specs e2e qui portaient sur le sexe sont réécrites ; une réécriture de masse est validée d'abord sur un seul fichier.
- **Données réelles** : dès réception du document du club, un jeu anonymisé sert de recette à la composition et au placement.

## Out of Scope

- Création de groupes sans validation du responsable, et réorganisation des groupes existants (la composition ne touche qu'aux élèves sans groupe).
- Plusieurs groupes par élève dans la composition (à revoir selon la réponse du club).
- Écart d'âge maximal dans un groupe, et taille minimale réglable : en attente de la réponse du club, la composition minimise l'écart et forme des groupes dès 2 élèves.
- Reconduction d'une composition d'une saison à l'autre.
- Impression ou export de la composition proposée avant validation.
- Import des disponibilités, en attente du document du club : il sera traité quand le document sera reçu.
- Mixité, avec ou sans le champ Sexe.

## Further Notes

- **Réponses attendues du club** ([Questions au club](issues/01-questions-au-club.md)) : la tranche de chaque niveau, un éventuel écart d'âge maximal, la taille minimale d'un groupe incomplet, la possibilité de deux cours par semaine, le document de saisie et le planning réel. Elles ajustent des réglages ou des constantes déjà prévus, sans changer la forme du chantier.
- **Version testée** : le club a testé une version antérieure à la 1.2.0. Les 5 niveaux, la durée payée et la catégorie y sont déjà : il faut lui faire installer la 1.2.0.
- **Contradiction** : le club avait répondu 6 enfants et 4 adultes le 28/11, puis 4 et 6 le 05/12. Le dernier message fait foi, et le réglage de saison permet de corriger sans nouvelle version.
- **Finitions** (ancien L30 fusionné) : `CHANGELOG`, `DEMARRAGE-RAPIDE`, traçabilité de chaque user story, recette (sauvegarde et restauration d'une base aux nouveaux champs), et verdict final par critère dans `.plan/retours-club/retours.md`.
