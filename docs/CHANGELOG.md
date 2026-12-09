# Journal des modifications

Toutes les évolutions notables de Kairos sont consignées ici. Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et la numérotation [SemVer](https://semver.org/lang/fr/).

## [Non publié]

## [1.4.0] - 2026-12-09

### Ajouté

- **Élèves incomplets** : dans la liste des élèves, la ligne d'un élève à qui il manque la date de naissance, la durée payée, le niveau ou les disponibilités est légèrement teintée de rouge, avec une icône. Au survol, une bulle dit ce qu'il reste à compléter. Ces données servent à composer les groupes ; leur absence n'empêche pas d'enregistrer la fiche.

### Modifié

- **Onglets du club** : les niveaux passent avant les élèves. L'ordre devient Saison, Courts, Moniteurs, Niveaux, Élèves, Groupes, Fermetures.
- **Guidage de la première utilisation** : les niveaux deviennent une étape, entre les moniteurs et les élèves. Les niveaux fournis avec Kairos la valident d'emblée.

## [1.3.0] - 2026-12-08

Chantier **Composition automatique des groupes** (spec `.plan/composition-groupes/spec.md`, lots L29 à L36 de `.plan/composition-groupes/lots.md`, traçabilité `docs/TRACABILITE-V1.4.md`). Il reprend les propositions pour tous les groupes (L29) et les finitions (L30) annoncées avec la 1.2.0.

Migrations automatiques `0010` à `0012`, précédées d'une sauvegarde « Avant mise à jour » : taille des groupes de la saison, retrait du sexe de l'élève, tranche d'âge des niveaux. Les autres données sont conservées : groupes et leurs élèves, disponibilités, cours.

### Ajouté

- **Composer les groupes** (L35, L36) : en tête de l'onglet Groupes, l'encart « N élèves sans groupe » ouvre la fenêtre « Composer les groupes ». Kairos y **propose** des groupes pour les élèves sans groupe, sans toucher aux groupes existants. Les élèves d'un groupe ont le même niveau, la même durée payée et la même catégorie, un âge dans la tranche du niveau, et un créneau commun dans leurs disponibilités et celles d'au moins un moniteur actif.
  - La taille visée est celle de la saison. Un groupe existe dès 2 élèves (« Incomplet : 2 / 4 »).
  - Les créneaux qui réunissent le plus d'élèves sont remplis d'abord, en servant d'abord les élèves les moins souples. À égalité, Kairos prend les âges les plus proches, puis les créneaux prioritaires (mercredi et samedi pour les enfants, à partir de 18h pour les adultes).
  - Les élèves sans disponibilités servent à compléter les groupes, avec la mention « disponibilités non renseignées ».
  - Chaque groupe proposé a sa carte : nom modifiable (« Mini tennis · mercredi 14:00 »), niveau, tranche, durée, créneau commun, nombre d'élèves, membres avec leur âge et « Déplacer vers… ». Une case « Créer » permet d'écarter le groupe.
  - Les « Élèves non placés » sont listés avec leur raison : « Niveau non renseigné », « Âge hors de la tranche du niveau », « Aucun créneau possible », « Aucun autre élève compatible »…
  - « Créer N groupes » crée en une fois les groupes cochés, avec leur niveau, leurs élèves, un maximum égal à la taille visée et la tranche du niveau. Si l'écriture échoue, rien n'est créé et la proposition reste dans la fenêtre.
  - Le toast « N groupes créés » propose « Placer les cours ». Les mêmes données donnent toujours la même proposition.
- **Proposer pour les groupes sans cours** (L29) : bouton de la barre du planning habituel, et action « Placer les cours » après une composition. Kairos propose un cours pour chaque groupe actif sans cours, du plus contraint au moins contraint. Chaque proposition retenue occupe son court, son moniteur et ses élèves pour les suivantes, dans la limite des courts réservés aux cours. Chaque ligne s'accepte (« Accepter » crée le cours, que « Annuler cette action » du toast ou « Annuler » de la barre d'outils retire) ou s'écarte. La section « Non placés » donne la raison des groupes sans proposition et nomme les élèves indisponibles sur la proposition de leur groupe.
- **Tranche d'âge des niveaux** (L33) : âge minimal et maximal facultatifs dans l'onglet Niveaux, affichés dans la liste des niveaux et la liste « Niveau » de la fiche élève (« Baby tennis · 3–4 ans »).
  - La tranche du niveau pré-remplit celle d'un groupe tant qu'elle n'a pas été saisie.
  - Sans groupe coché, le niveau d'un élève est proposé d'après son âge quand un seul niveau actif convient.
  - Un avertissement non bloquant s'affiche quand l'âge sort de la tranche du niveau choisi (« … aura 11 ans, Baby tennis est pour les 3–4 ans »).
  - Les niveaux existants restent sans tranche.
- **Taille des groupes** (L34) : réglage « Taille des groupes : enfants / adultes » dans la fiche de la saison (4 et 6 par défaut, de 1 à 99), utilisé par la composition et recopié à la duplication. Les saisons existantes reçoivent 4 et 6. Un groupe créé à la main garde un maximum vide.

### Modifié

- **Élèves puis Groupes** (L32) : les onglets du club et les étapes du guidage suivent l'ordre de travail du club, Saison, Courts, Moniteurs, Élèves, Groupes, puis Niveaux et Fermetures. Les pastilles, l'accueil « Avant de construire le planning » et le toast « Étape suivante » suivent cet ordre. Tant que la saison n'a aucun groupe, la fiche élève remplace la liste « Groupes » par une phrase d'attente.

### Retiré

- **Installateur macOS Intel** : aucun poste du club ne l'utilise. Seuls les Mac Apple Silicon (M1 et suivants) reçoivent un `.dmg`.
- **Champ Sexe de l'élève** (L31) : le club ne s'en sert pas. Il disparaît de la fiche élève, de l'import (une colonne « Sexe » ou « Genre » est ignorée comme toute colonne non reconnue), de l'export RGPD et de la reprise des coordonnées d'une saison passée ; la ligne de répartition « 2 filles, 1 garçon · 3 enfants » de la page du groupe est retirée avec lui. La migration automatique `0011` retire la colonne sans toucher aux groupes, aux disponibilités ni aux autres données des élèves ; les valeurs déjà saisies restent dans la sauvegarde « Avant mise à jour ».

### Limites connues

- Composition et placement sont réglés sur des jeux de test : le document de saisie et le planning réels du club ne sont pas encore reçus. Les tranches des niveaux restent à saisir par le responsable. La composition n'impose pas d'écart d'âge maximal : elle le réduit. La taille minimale d'un groupe (2 élèves) n'est pas réglable. Ces réglages attendent la réponse du club.
- Un élève ne reçoit qu'un groupe par la composition ; un deuxième cours s'ajoute à la main. Les disponibilités ne s'importent toujours pas.

## [1.2.0] - 2026-12-02

Deux chantiers :

- **Disponibilités des élèves** (spec `.plan/disponibilites-eleves/spec.md`, lots L17 à L22 de `.plan/disponibilites-eleves/lots.md`, traçabilité `docs/TRACABILITE-V1.2.md`). Ces lots figuraient déjà dans les installateurs 1.1.0 publiés le 4/11/2026, sans être annoncés.
- **Retours du club** (spec `.plan/retours-club/spec.md`, lots L23 à L28 de `.plan/retours-club/lots.md`, traçabilité `docs/TRACABILITE-V1.3.md`). Les propositions pour tous les groupes (L29) et les finitions (L30) viendront dans une version suivante.

Migrations automatiques `0006` à `0009`, précédées d'une sauvegarde « Avant mise à jour » : plages d'élève, courts réservés aux cours, niveaux du club et effectif facultatif, sexe, catégorie et durée payée de l'élève. Les données existantes sont conservées.

### Ajouté

- **Horaires de disponibilité des élèves** (L18) : section « Disponible chaque semaine » dans la fiche élève, en création comme en modification, avec la même frise et le même formulaire « Jour / De / À » que pour les moniteurs. Les horaires s'enregistrent avec la fiche, sous la garde de saisie commune ; « Effacer tous les horaires », « Défaire la modification » et « Refaire la modification » valent tant que la fiche est ouverte. **Un élève sans horaire est considéré disponible partout** (« Aucun horaire : considéré disponible partout. »), à l'inverse d'un moniteur : rien ne change sur le planning tant que rien n'est saisi.
- **Liste des élèves** (L19) : colonne « Disponibilités » (« Renseignées » / « Non renseignées »), case « Disponibilités non renseignées » et filtre « Groupe », combinables à la recherche.
- **Saisie des disponibilités en série** (L19) : depuis la liste filtrée, un élève à la fois avec son nom, ses groupes et « Élève n / N » ; « Enregistrer et suivant » (⌘ ↩ / Ctrl+Entrée), « Passer », « Terminer » ; toast de bilan à la fin ou à l'arrêt ; tout au clavier.
- **Avertissement « N élèves hors disponibilités »** (L17), 7e contrôle du planning : un seul par cours, suivi des noms (« 2 élèves hors disponibilités : Léa Martin, Tom Petit ») dans la fiche au survol, le panneau « Avertissements », le panneau du cours et l'infobulle du glisser ; planning habituel et semaines précises (séances modifiées et cours ponctuels compris, séances annulées ignorées). Jamais bloquant.
- **Composition des groupes** (L20) : parmi les élèves à ajouter, ceux qui sont disponibles pour tous les cours du groupe passent en tête ; les autres portent le badge « hors disponibilités », avec en bulle le cours qui coince (« Hors disponibilités : mercredi 14:00–15:00 »). L'ajout reste possible ; les membres concernés sont signalés dans « Élèves du groupe ».
- **Ombrage pendant le glisser** (L21) : en déplaçant un cours, ou en sélectionnant un créneau quand un groupe est choisi dans le filtre « Groupe », les moments où des élèves du groupe ne sont pas disponibles sont ombrés en aplat ambré, plus foncé selon leur nombre (1, 2, 3–4, 5 et plus), avec la pastille « Zones ombrées : élèves de … ». Distinct des zones rayées du moniteur, avec lesquelles il peut s'afficher ; il disparaît à la fin du geste.
- Duplication de saison, export RGPD (« disponibilités » de chaque saison), suppression définitive et sauvegardes couvrent les horaires des élèves (L17).
- **Sexe, catégorie et durée payée de l'élève** (L23) : trois champs facultatifs dans la fiche élève, catégorie (enfant / adulte) proposée d'après la date de naissance ; colonnes et filtres « Catégorie » et « Durée payée » dans la liste ; reconnus à l'import (« F », « fille », « Garçon », « 1h30 », « 90 »…), avec un avertissement de ligne sur valeur inconnue ; repris par la duplication de saison, l'export RGPD et les sauvegardes.
- **Contrôles en composant un groupe** (L25) : badge « durée différente » sur les élèves dont la durée payée ne correspond pas à celle des cours du groupe (durée du cours en bulle), membres concernés signalés, et ligne de répartition sous « Élèves du groupe » (« 2 filles, 1 garçon · 3 enfants »). L'ajout reste possible.
- **Restitution** (L26) : liste des groupes avec compteur total, filtre « Niveau », décompte par niveau et indicateur « Aucun cours » ; « Sans groupe » dans le filtre « Groupe » de la liste des élèves.
- **Limite de courts simultanés** (L27) : réglage « Courts réservés aux cours » dans la fiche de la saison (recopié à la duplication) ; au-delà, chaque cours concerné porte l'avertissement « N courts occupés en même temps (M réservés aux cours) ». Jamais bloquant.
- **Proposer des créneaux** (L28) : depuis la page d'un groupe ou depuis la grille (groupe choisi dans le filtre), une liste classée d'au plus 10 créneaux tenant compte des disponibilités des élèves et des moniteurs, des courts libres et de la limite de courts ; durée modifiable avant calcul ; choisir un créneau ouvre « Nouveau cours » pré-rempli (jour, heure, durée, court, moniteur, groupe).

### Modifié

- La frise des disponibilités devient un composant commun aux moniteurs et aux élèves ; la saisie côté moniteur ne change pas (L18).
- Filtre « Groupe » de la grille : la sélection d'un créneau pré-remplit ce groupe dans « Nouveau cours » et montre ses avertissements dans l'infobulle (L21).
- **Niveaux du club** (L24) : les nouvelles bases proposent Baby tennis, Mini tennis, Initiation, Perfectionnement et Entraînement ; sur une base existante, les anciens niveaux par défaut sont supprimés s'ils sont inutilisés, désactivés sinon.
- **Effectif maximum facultatif** (L24) : « Élèves au maximum » n'a plus de valeur par défaut ; sans maximum, l'effectif s'affiche « N élèves » (listes, page du groupe, panneau du cours, grille, PDF), sans alerte « Groupe trop plein », et la feuille d'appel garde 2 lignes vierges. Un groupe créé à l'import n'a plus de maximum.

### Corrigé

- Saisie en série : « Enregistrer et suivant » répond à ⌘ ↩ comme à Ctrl+Entrée, quel que soit le système annoncé par le navigateur.

### Limites connues

- Pas d'indisponibilités datées pour les élèves (vacances, stage), ni d'horaires dans l'import et les exports Excel ou CSV.
- Défaire / refaire des horaires d'un élève ne vaut que tant que sa fiche est ouverte : rien ne s'annule après « Enregistrer ».

## [1.1.0] - 2026-10-17

Corrections UX issues du test d'utilisabilité à deux personas (spec `.plan/ux-v1-1/spec.md`, lots L9 à L16 de `.plan/ux-v1-1/lots.md`). Le modèle métier ne change pas, à une exception près : le téléphone de l'élève devient facultatif (migration automatique, précédée d'une sauvegarde « Avant mise à jour »).

### Ajouté

- **Guidage de la première utilisation** (L15) : pastilles d'étape sur les onglets du club (Saison, Courts, Moniteurs, Groupes, Élèves), accueil « Avant de construire le planning » à la place des états vides, toast « Étape suivante » à chaque première étape franchie ; tout disparaît au premier cours placé.
- **Mode d'emploi du planning** (L15) : astuce d'une phrase en tête du panneau selon la situation, bouton « Tout le mode d'emploi » (« Les bases » puis « Pour aller plus vite »), touches affichées selon le système (Ctrl / ⌘, Alt / ⌥, Suppr / ⌫). Guide `docs/DEMARRAGE-RAPIDE.md` réécrit avec le guidage, le mode d'emploi et le nouveau vocabulaire.
- **Vue Jour** (L14) : barre des jours avec le nombre de cours, flèches, clic sur l'en-tête d'un jour ; navigation des semaines dans la même barre en semaine précise.
- Panneau latéral repliable (rouvert à l'ouverture ou à la création d'un cours) et menu de l'application réductible aux icônes, choix mémorisé (L14).
- Fiche du cours au survol : nom complet, horaire, court, moniteur, effectif et avertissements (L14).
- **Saisie en volume** (L13) : « Enregistrer et ajouter un autre » (groupes et niveau gardés), « Coller depuis Excel » dans l'import (avec ou sans ligne d'en-têtes), liens « Importer ou coller une liste » depuis l'onglet Élèves et la fiche groupe (groupe pré-affecté), ajout en chaîne au clavier dans la fiche groupe avec « Créer « Prénom Nom » », niveau proposé depuis le premier groupe coché.
- **Doublons et âge signalés tôt, jamais bloquants** (L12) : élève déjà inscrit (« Ouvrir sa fiche », ou « Reprendre ses coordonnées » d'une saison passée), initiales déjà prises avec proposition en un clic, nom de court déjà pris, tranche d'âge et « hors tranche » dans la fiche élève et l'aperçu d'import ; dès qu'un homonyme existe, l'élève est désigné avec sa date de naissance et ses groupes (recherche de la fiche groupe, confirmation de suppression).
- Toast commun en bas à droite (succès effacés après ~4 s, en pause au survol ou au focus ; erreurs persistantes ; action « Annuler » ou « Étape suivante »), zone de message réservée de deux lignes, raison affichée des boutons grisés, bulle d'aide commune au survol et au clavier sur tous les boutons icône (L9, L10).
- Annulation depuis le toast de chaque changement de disponibilité d'un moniteur ; un clic simple dans la frise pré-remplit le formulaire « Jour / De / À » (L11).
- Choix du thème clair, sombre ou système dans les Réglages.

### Modifié

- L'application s'appelle désormais **Kairos**, du nom du dieu grec du moment opportun : nouvelle icône (ses ailes, d'après la fresque de Salviati, sur un court en dur vert et bleu), nouveau titre de fenêtre, en-tête des PDF et noms proposés pour les sauvegardes exportées (`kairos-….db`, `kairos-….pcenc`) ; les sauvegardes automatiques gardent leur nom `planning-….db`. L'identifiant de l'application ne change pas : les données et les sauvegardes existantes restent en place.
- **Vocabulaire du club** (L10) : « Planning habituel » / « Une semaine précise » avec une phrase de portée toujours visible, « Modifié cette semaine », « Annulé cette semaine », « Revenir au cours habituel », « Le club », « En cours / Terminée / Affichée », « horaires de disponibilité » ; plus d'« exception » ni d'« occurrence » à l'écran ; pastille « N cours changent plus tard dans la saison » dans la barre de mode, détail en bulle ; détails techniques repliés dans les Réglages et l'Import/Export, « Exporter vers Excel » en bouton principal.
- Une seule barre d'outils sur le planning : sélecteur de saison dans l'en-tête, Annuler / Rétablir / PDF en icônes, menu « Filtres » avec compteur, pastilles de moniteurs réduites, total d'heures retiré ; bandeau de mode sur une ligne ; vrais noms des courts (abrégés si besoin) avec icône soleil ou maison (L14).
- Fenêtres : focus sur le premier champ, Échap en cascade, « Abandonner les modifications ? » seulement si la saisie a changé, « Continuer la saisie » par défaut ; même garde pour le panneau de cours, y compris au choix d'un autre créneau (L9).
- Moniteurs dans « Nouveau cours » rangés en trois groupes : disponibles, occupés sur ce créneau (avec le cours), indisponibles ; tous sélectionnables (L11).
- Téléphone de l'élève **ou** du responsable légal : un seul suffit, affiché « (resp.) » quand c'est celui du responsable ; les exports gardent les deux colonnes (L13).
- Prénom avant Nom dans les fiches élève et moniteur ; après la création d'un groupe, on reste sur la liste avec un toast « Ajouter des élèves » (L13).
- Accessibilité (L16) : anneaux de focus et icônes au contraste d'au moins 3:1, texte rouge et pastilles au contraste d'au moins 4,5:1 dans les deux thèmes ; focus visible des champs date et heure sous WebKit, des champs en erreur, des boutons grisés focalisés et du sélecteur de saison.

### Corrigé

- **B1** : un élève déjà inscrit est signalé dès la saisie du nom et du prénom (sans casse ni accents).
- **B2** : deux moniteurs aux mêmes initiales sont signalés, avec une proposition libre en un clic.
- **B3** : les fenêtres donnent le focus au premier champ (ou au bouton non destructif) au lieu de la croix.
- **B4** : seul Ctrl/⌘ N est annoncé pour créer un cours (le « N » seul ne fonctionnait pas).
- **B5** : un court du même nom qu'un court existant est signalé.
- **B6** : glisser de 14 h à 18 h dans les disponibilités donne 14:00–18:00 (et non 18:15) ; un simple clic ne crée plus 15 min.
- **B7** : la barre de mode du planning garde la même hauteur au survol d'un cours ; le panneau ne saute plus.
- **B8** : les hachures montrent le moniteur choisi dans le panneau, même si la souris est sur un autre cours.
- **B9** : l'assistant des fermetures ne décoche un jour férié que si une période cochée le couvre (l'Ascension n'est plus rangée « pendant les vacances ») ; le badge nomme la période.
- **B10** : l'erreur d'un champ s'efface dès qu'il est modifié, dans tous les formulaires.
- **B11** : la création d'une saison est confirmée par « Saison « X » créée ».
- **B12** : chaque case à cocher est annoncée par son libellé (et non « on ») par les lecteurs d'écran.

### Limites connues

- Les limites de la 1.0 demeurent (binaires non signés, pas de `.rpm`, calendrier scolaire embarqué jusqu'en 2027-2028).
- En thème sombre, les cases colorées de la frise des disponibilités et les cours de la grille ont, pour les couleurs de moniteur les plus foncées, un contraste inférieur à 3:1 avec le fond ; l'information est aussi donnée en texte (liste des horaires, libellés des cours).

## [1.0.0] - 2026-10-15

Première version, conforme à `docs/SPECS.md` v1.2 (lots L0 à L8 de `.plan/v1/lots.md`).

### Planning

- Grille de la semaine en jours × courts (§4.1), heures en lignes, en-têtes et axe horaire figés ; cours à la couleur du moniteur avec groupe, horaire, initiales et effectif ; infobulle détaillée.
- Semaine type et semaines datées avec bandeau de mode, navigation entre les semaines (boutons, ← / →, aujourd'hui, sélecteur de date) (§4.2).
- Création par sélection sur la grille ou par le bouton « Nouveau cours », moniteurs disponibles proposés en premier, création rapide d'un groupe (§5.1).
- Glisser-déposer (dnd-kit) : déplacer au pas de 15 min, redimensionner, dupliquer avec Alt, déposer une pastille de moniteur, aperçu fantôme avec avertissements en temps réel, Échap pour interrompre (§5.2).
- Déplacement d'un cours **au clavier** (Espace, flèches, Espace / Entrée) avec annonces en français pour les lecteurs d'écran.
- Annuler / rétablir illimités, raccourcis clavier du §11.5 (§5.3).
- Exceptions en semaine datée : modification, annulation avec motif, remplaçant, cours ponctuel et stage pendant une fermeture, duplication sur les jours suivants, rétablissement, « Appliquer à partir de cette semaine » (§5.4, §5.5).
- Six contrôles de conflits non bloquants, panneau « Avertissements » (§7) ; hachures des indisponibilités, filtres, légende avec total d'heures (§4.3, §4.4).

### Référentiels et saisons

- Saisons, courts (ordre par glisser-déposer), moniteurs (palette de 16 couleurs attribuées automatiquement, initiales, disponibilités hebdomadaires, indisponibilités datées), niveaux pré-remplis, groupes (composition par recherche ou glisser-déposer, alertes d'âge et d'effectif), élèves (§3, §6, §8).
- Suppression avec confirmation, archivage proposé pour un élément utilisé.
- Périodes de fermeture avec assistant (vacances de la zone B des années scolaires 2026-2027 et 2027-2028 et jours fériés, calendrier embarqué).
- Nouvelle saison par duplication ; saisons archivées en lecture seule, garanties jusque dans la base (§8.1).

### Import, sorties et heures

- Import d'élèves CSV (UTF-8 / Windows-1252, `;` ou `,`) et Excel, correspondance des colonnes mémorisée, aperçu des erreurs ligne par ligne, doublons ignorés ou mis à jour, import annulable (§9.1).
- PDF de la semaine (A4 / A3 paysage), planning par moniteur, feuilles d'appel ; aperçu puis ouverture dans le lecteur PDF du système (§9.2).
- Exports CSV / Excel des cours, groupes et élèves ; récapitulatif des heures par moniteur sur une période, avec détail et export CSV (§10).

### Données, sécurité et RGPD

- Base SQLite locale, enregistrement immédiat de chaque modification, migrations automatiques (§11.2, §11.3).
- Sauvegarde automatique à chaque fermeture (30 conservées), export et restauration d'une sauvegarde, chiffrement optionnel par mot de passe (AES-256-GCM, Argon2id) (§11.3, §11.6).
- Export des données d'un élève et suppression définitive, toutes saisons comprises (§11.6).
- Application strictement hors ligne : CSP restrictive, aucune permission réseau, police Inter embarquée (§11.2, §12.2).

### Finitions (lot L8)

- Écran « À propos » : version, système, emplacement des données et des sauvegardes, composants libres et licences.
- Accessibilité : focus visibles, contrastes vérifiés automatiquement en thèmes clair et sombre, raccourci « Nouveau cours » limité à Ctrl/Cmd + N (pas de raccourci d'une seule lettre).
- Performances vérifiées sur la volumétrie cible (10 courts, 20 moniteurs, 60 groupes, 500 élèves, 150 cours) ; liste des élèves allégée (lignes mémoïsées, fenêtres de confirmation créées à l'ouverture) ; écrans chargés à la demande (bundle principal ramené de 800 à 260 ko).
- Installateur Windows `.exe` sans droits administrateur en plus du `.msi` ; installateurs en français.
- Documentation : notice d'installation (binaires non signés), guide de démarrage rapide, recette manuelle, traçabilité spécifications → lots → tests.
- Release GitHub en brouillon avec les installateurs des trois OS à chaque tag `v*`.

### Limites connues

- Binaires non signés : avertissement de Gatekeeper (macOS) et SmartScreen (Windows) au premier lancement, voir `docs/INSTALLATION.md`.
- Pas de paquet `.rpm` : sous Fedora, utiliser l'AppImage.
- Le calendrier des vacances scolaires embarqué couvre les années scolaires 2026-2027 et 2027-2028 ; au-delà, saisir les fermetures à la main ou installer une version plus récente.
