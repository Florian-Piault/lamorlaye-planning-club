# Journal des modifications

Toutes les évolutions notables de Kairos sont consignées ici. Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et la numérotation [SemVer](https://semver.org/lang/fr/).

## [Non publié]

## [1.5.0] - 2026-12-16

### Ajouté

- **Supprimer une saison** : une saison créée par erreur (mauvaises dates, duplication ratée, saison d'essai) peut être supprimée, qu'elle soit en cours ou terminée. Le bouton « Supprimer la saison » se trouve en bas de la fiche de la saison affichée, dans Le club > Saison.
  - La fenêtre de confirmation récapitule ce qui sera supprimé (courts, moniteurs, groupes, élèves, cours, fermetures) et signale les élèves inscrits dans aucune autre saison, dont les fiches seront perdues.
  - Pour confirmer, il faut retaper le nom de la saison. La suppression est définitive : pensez à faire une sauvegarde avant si besoin.
  - Les niveaux du club et les autres saisons ne changent pas ; un élève recopié d'une saison à l'autre garde sa fiche dans les autres saisons.
  - Si la saison supprimée était la saison en cours, la saison terminée la plus récente redevient la saison en cours, et modifiable. Si c'était la seule saison, Kairos revient à l'accueil « Avant de construire le planning ».

### Modifié

- **Systèmes** : Kairos est désormais proposé pour macOS (Mac à puce Apple) et Windows (installateur `.exe`, sans droits administrateur). Les installateurs Linux et `.msi` ne sont plus fournis.

### Corrigé

- **Mise à jour depuis une version 1.2 ou plus ancienne** : elle échouait au démarrage si une saison terminée contenait un cours modifié « à partir d'une date » (cours en deux versions). Elle passe désormais, sans rien changer aux saisons ni aux cours.
- **Clavier** : après « Annuler » ou Échap dans une demande de suppression (court, moniteur, élève, groupe…), le curseur revient sur le bouton « Supprimer » au lieu de se perdre en haut de la page.

## [1.4.0] - 2026-12-09

### Ajouté

- **Élèves incomplets** : dans la liste des élèves, la ligne d'un élève à qui il manque la date de naissance, la durée payée, le niveau ou les disponibilités est légèrement teintée de rouge, avec une icône. Au survol, une bulle dit ce qu'il reste à compléter. Ces données servent à composer les groupes ; leur absence n'empêche pas d'enregistrer la fiche.

### Modifié

- **Onglets du club** : les niveaux passent avant les élèves. L'ordre devient Saison, Courts, Moniteurs, Niveaux, Élèves, Groupes, Fermetures.
- **Guidage de la première utilisation** : les niveaux deviennent une étape, entre les moniteurs et les élèves. Les niveaux fournis avec Kairos la valident d'emblée.

## [1.3.0] - 2026-12-08

Kairos peut désormais composer les groupes à votre place : il propose des groupes pour les élèves qui n'en ont pas, puis des cours pour les groupes qui n'en ont pas. Vos données sont conservées à la mise à jour, après une sauvegarde automatique « Avant mise à jour ».

### Ajouté

- **Composer les groupes** : en tête de l'onglet Groupes, l'encart « N élèves sans groupe » ouvre la fenêtre « Composer les groupes ». Kairos y **propose** des groupes pour les élèves sans groupe, sans toucher aux groupes existants. Les élèves d'un groupe ont le même niveau, la même durée payée et la même catégorie, un âge dans la tranche du niveau, et un créneau commun dans leurs disponibilités et celles d'au moins un moniteur actif.
  - La taille visée est celle de la saison. Un groupe existe dès 2 élèves (« Incomplet : 2 / 4 »).
  - Les créneaux qui réunissent le plus d'élèves sont remplis d'abord, en servant d'abord les élèves les moins souples. À égalité, Kairos prend les âges les plus proches, puis les créneaux prioritaires (mercredi et samedi pour les enfants, à partir de 18h pour les adultes).
  - Les élèves sans disponibilités servent à compléter les groupes, avec la mention « disponibilités non renseignées ».
  - Chaque groupe proposé a sa carte : nom modifiable (« Mini tennis · mercredi 14:00 »), niveau, tranche d'âge, durée, créneau commun, nombre d'élèves, membres avec leur âge et « Déplacer vers… ». Une case « Créer » permet d'écarter le groupe.
  - Les « Élèves non placés » sont listés avec leur raison : « Niveau non renseigné », « Âge hors de la tranche du niveau », « Aucun créneau possible », « Aucun autre élève compatible »…
  - « Créer N groupes » crée en une fois les groupes cochés, avec leur niveau, leurs élèves, un maximum égal à la taille visée et la tranche du niveau. En cas d'erreur, rien n'est créé et la proposition reste dans la fenêtre.
  - Le message « N groupes créés » propose « Placer les cours ». Les mêmes données donnent toujours la même proposition.
- **Proposer pour les groupes sans cours** : bouton de la barre du planning habituel, et action « Placer les cours » après une composition. Kairos propose un cours pour chaque groupe actif qui n'en a pas, en commençant par les groupes les plus difficiles à placer, sans dépasser le nombre de courts réservés aux cours. Chaque proposition s'accepte (« Accepter » crée le cours, et « Annuler » le retire) ou s'écarte. La section « Non placés » explique pourquoi un groupe n'a pas de proposition et nomme les élèves indisponibles sur le créneau proposé.
- **Tranche d'âge des niveaux** : âge minimal et maximal facultatifs dans l'onglet Niveaux, affichés dans la liste des niveaux et dans la fiche élève (« Baby tennis · 3–4 ans »).
  - La tranche du niveau pré-remplit celle d'un groupe tant qu'elle n'a pas été saisie.
  - Quand l'élève n'a pas encore de groupe, son niveau est proposé d'après son âge si un seul niveau convient.
  - Un avertissement s'affiche, sans bloquer, quand l'âge sort de la tranche du niveau choisi (« … aura 11 ans, Baby tennis est pour les 3–4 ans »).
  - Les niveaux existants restent sans tranche.
- **Taille des groupes** : réglage « Taille des groupes : enfants / adultes » dans la fiche de la saison (4 et 6 par défaut), utilisé par la composition et repris quand on duplique la saison. Les saisons existantes reçoivent 4 et 6. Un groupe créé à la main n'a pas de maximum.

### Modifié

- **Élèves puis Groupes** : les onglets du club et les étapes du guidage suivent l'ordre de travail du club : Saison, Courts, Moniteurs, Élèves, Groupes, puis Niveaux et Fermetures. Tant que la saison n'a aucun groupe, la fiche élève affiche une phrase d'attente à la place de la liste « Groupes ».

### Retiré

- **Installateur pour Mac Intel** : aucun poste du club ne l'utilise. Seuls les Mac Apple Silicon (M1 et suivants) ont un installateur.
- **Sexe de l'élève** : le club ne s'en sert pas. Le champ disparaît de la fiche élève, de l'import (une colonne « Sexe » ou « Genre » est ignorée), de l'export des données personnelles et de la page du groupe. Les valeurs déjà saisies restent dans la sauvegarde « Avant mise à jour ».

### Limites connues

- La composition et le placement ont été réglés sur des exemples : le document d'inscription et le planning réels du club ne sont pas encore reçus. Les tranches d'âge des niveaux restent à saisir. La composition réduit l'écart d'âge sans lui fixer de limite, et la taille minimale d'un groupe (2 élèves) n'est pas réglable : ces réglages attendent l'avis du club.
- La composition ne met un élève que dans un seul groupe ; un deuxième cours s'ajoute à la main. Les disponibilités ne s'importent pas encore.

## [1.2.0] - 2026-12-02

Les disponibilités des élèves entrent dans Kairos, avec les premiers retours du club : catégorie et durée payée des élèves, nouveaux niveaux, limite de courts et propositions de créneaux. Vos données sont conservées à la mise à jour, après une sauvegarde automatique « Avant mise à jour ».

### Ajouté

- **Horaires de disponibilité des élèves** : section « Disponible chaque semaine » dans la fiche élève, avec la même frise et le même formulaire « Jour / De / À » que pour les moniteurs. « Effacer tous les horaires », « Défaire » et « Refaire » valent tant que la fiche est ouverte. **Un élève sans horaire est considéré disponible partout** (« Aucun horaire : considéré disponible partout. »), à l'inverse d'un moniteur : rien ne change sur le planning tant que rien n'est saisi.
- **Liste des élèves** : colonne « Disponibilités » (« Renseignées » / « Non renseignées »), case « Disponibilités non renseignées » et filtre « Groupe », combinables à la recherche.
- **Saisie des disponibilités à la suite** : depuis la liste filtrée, un élève à la fois avec son nom, ses groupes et « Élève n / N » ; « Enregistrer et suivant » (⌘ ↩ / Ctrl+Entrée), « Passer », « Terminer », et un bilan à la fin ; tout se fait au clavier.
- **Avertissement « N élèves hors disponibilités »** : un cours placé hors des disponibilités de certains élèves le signale, avec leurs noms (« 2 élèves hors disponibilités : Léa Martin, Tom Petit »), au survol, dans le panneau « Avertissements », dans le panneau du cours et pendant le glisser. Sur le planning habituel comme sur une semaine précise ; jamais bloquant.
- **Ajout d'élèves à un groupe** : ceux qui sont disponibles pour tous les cours du groupe passent en tête ; les autres portent le badge « hors disponibilités », avec le cours qui pose problème au survol (« Hors disponibilités : mercredi 14:00–15:00 »). L'ajout reste possible ; les membres concernés sont signalés dans « Élèves du groupe ».
- **Zones ombrées pendant le glisser** : en déplaçant un cours, ou en sélectionnant un créneau quand un groupe est choisi dans le filtre « Groupe », les moments où des élèves du groupe ne sont pas disponibles sont ombrés en orange, plus foncé selon leur nombre. Elles se distinguent des zones rayées du moniteur et disparaissent quand on lâche le cours.
- La duplication de saison, l'export des données personnelles, la suppression définitive et les sauvegardes comprennent les horaires des élèves.
- **Catégorie et durée payée de l'élève** : champs facultatifs dans la fiche élève, la catégorie (enfant / adulte) étant proposée d'après la date de naissance ; colonnes et filtres « Catégorie » et « Durée payée » dans la liste ; reconnus à l'import (« 1h30 », « 90 »…), avec un avertissement sur une valeur inconnue ; repris par la duplication de saison.
- **Contrôles en composant un groupe** : badge « durée différente » sur les élèves dont la durée payée ne correspond pas à celle des cours du groupe, et membres concernés signalés. L'ajout reste possible.
- **Vue d'ensemble des groupes** : nombre total de groupes, filtre « Niveau », décompte par niveau et mention « Aucun cours » ; choix « Sans groupe » dans le filtre « Groupe » de la liste des élèves.
- **Limite de courts en même temps** : réglage « Courts réservés aux cours » dans la fiche de la saison ; au-delà, chaque cours concerné porte l'avertissement « N courts occupés en même temps (M réservés aux cours) ». Jamais bloquant.
- **Proposer des créneaux** : depuis la page d'un groupe ou depuis la grille (groupe choisi dans le filtre), jusqu'à 10 créneaux classés selon les disponibilités des élèves et des moniteurs, les courts libres et la limite de courts ; la durée se modifie avant la recherche. Choisir un créneau ouvre « Nouveau cours » déjà rempli (jour, heure, durée, court, moniteur, groupe).

### Modifié

- Filtre « Groupe » de la grille : sélectionner un créneau pré-remplit ce groupe dans « Nouveau cours » et montre ses avertissements.
- **Niveaux du club** : les nouvelles installations proposent Baby tennis, Mini tennis, Initiation, Perfectionnement et Entraînement ; sur une installation existante, les anciens niveaux par défaut sont supprimés s'ils ne servent pas, désactivés sinon.
- **Effectif maximum facultatif** : « Élèves au maximum » n'a plus de valeur par défaut. Sans maximum, l'effectif s'affiche « N élèves » partout (listes, page du groupe, grille, PDF), sans alerte « Groupe trop plein », et la feuille d'appel garde 2 lignes vierges. Un groupe créé par l'import n'a pas de maximum.

### Corrigé

- Saisie à la suite : « Enregistrer et suivant » répond à ⌘ ↩ comme à Ctrl+Entrée, sur Mac comme sur Windows.

### Limites connues

- Pas encore d'absences datées pour les élèves (vacances, stage), ni d'horaires dans l'import et les exports Excel ou CSV.
- « Défaire » et « Refaire » sur les horaires d'un élève ne valent que tant que sa fiche est ouverte : rien ne s'annule après « Enregistrer ».

## [1.1.0] - 2026-10-17

L'application devient **Kairos** et se laisse prendre en main plus facilement, après un test avec de futurs utilisateurs. Vos données sont conservées à la mise à jour, après une sauvegarde automatique « Avant mise à jour ».

### Ajouté

- **Guidage de la première utilisation** : pastilles d'étape sur les onglets du club (Saison, Courts, Moniteurs, Groupes, Élèves), accueil « Avant de construire le planning » sur les pages encore vides, et message « Étape suivante » à chaque étape franchie ; tout disparaît au premier cours placé.
- **Mode d'emploi du planning** : une astuce adaptée à la situation en tête du panneau, et un bouton « Tout le mode d'emploi » (« Les bases » puis « Pour aller plus vite »), avec les touches de votre système (Ctrl / ⌘, Alt / ⌥, Suppr / ⌫). Le guide de démarrage rapide est réécrit en conséquence.
- **Vue Jour** : barre des jours avec le nombre de cours, flèches, clic sur l'en-tête d'un jour ; sur une semaine précise, la même barre change de semaine.
- Panneau latéral repliable (il se rouvre à l'ouverture ou à la création d'un cours) et menu de l'application réductible aux icônes ; le choix est mémorisé.
- Fiche du cours au survol : nom complet, horaire, court, moniteur, effectif et avertissements.
- **Saisie de nombreux élèves** : « Enregistrer et ajouter un autre » (groupes et niveau gardés), « Coller depuis Excel » dans l'import, liens « Importer ou coller une liste » depuis l'onglet Élèves et la fiche groupe (groupe déjà choisi), ajout à la suite au clavier dans la fiche groupe avec « Créer « Prénom Nom » », niveau proposé d'après le premier groupe coché.
- **Doublons et âge signalés tôt, sans bloquer** : élève déjà inscrit (« Ouvrir sa fiche », ou « Reprendre ses coordonnées » d'une saison passée), initiales déjà prises avec une proposition en un clic, nom de court déjà pris, tranche d'âge et « hors tranche » dans la fiche élève et l'aperçu d'import. Deux élèves du même nom se distinguent par leur date de naissance et leurs groupes.
- Messages de confirmation en bas à droite (ils s'effacent après quelques secondes, restent tant que la souris est dessus ; les erreurs restent affichées ; bouton « Annuler » ou « Étape suivante »). Les boutons grisés disent pourquoi, et tous les boutons icône ont une bulle d'aide, à la souris comme au clavier.
- Chaque changement de disponibilité d'un moniteur peut être annulé depuis son message ; un clic dans la frise pré-remplit le formulaire « Jour / De / À ».
- Choix du thème clair, sombre ou celui du système dans les Réglages.

### Modifié

- L'application s'appelle désormais **Kairos**, du nom du dieu grec du moment opportun : nouvelle icône (ses ailes, d'après la fresque de Salviati, sur un court en dur vert et bleu), nouveau titre de fenêtre, nouvel en-tête des PDF et nouveaux noms proposés pour les sauvegardes exportées. Les données et les sauvegardes existantes restent en place.
- **Vocabulaire du club** : « Planning habituel » / « Une semaine précise », avec une phrase qui rappelle toujours ce que touche une modification ; « Modifié cette semaine », « Annulé cette semaine », « Revenir au cours habituel », « Le club », « En cours / Terminée / Affichée », « horaires de disponibilité ». Une pastille « N cours changent plus tard dans la saison » prévient des changements à venir. Les détails techniques sont repliés dans les Réglages et l'Import/Export, et « Exporter vers Excel » devient le bouton principal.
- Une seule barre d'outils sur le planning : saison choisie dans l'en-tête, Annuler / Rétablir / PDF en icônes, menu « Filtres » avec le nombre de filtres actifs, pastilles de moniteurs plus petites, total d'heures retiré. Les courts portent leur vrai nom (abrégé si besoin), avec une icône soleil ou maison.
- Fenêtres : le curseur se place dans le premier champ, Échap ferme une chose à la fois, « Abandonner les modifications ? » n'apparaît que si quelque chose a changé, et « Continuer la saisie » est le choix par défaut. Le panneau du cours se comporte de même, y compris quand on clique sur un autre créneau.
- Moniteurs dans « Nouveau cours » rangés en trois groupes : disponibles, occupés sur ce créneau (avec le cours), indisponibles ; tous restent sélectionnables.
- Téléphone de l'élève **ou** du responsable légal : un seul suffit, suivi de « (resp.) » quand c'est celui du responsable ; les exports gardent les deux colonnes.
- Prénom avant Nom dans les fiches élève et moniteur ; après la création d'un groupe, on reste sur la liste avec un message « Ajouter des élèves ».
- Lisibilité : contours, icônes, textes rouges et pastilles plus contrastés dans les deux thèmes ; le champ actif est toujours visible, y compris les champs date et heure, les champs en erreur, les boutons grisés et le choix de la saison.

### Corrigé

- Un élève déjà inscrit est signalé dès la saisie du nom et du prénom, sans tenir compte des majuscules ni des accents.
- Deux moniteurs aux mêmes initiales sont signalés, avec une proposition libre en un clic.
- À l'ouverture d'une fenêtre, le curseur va dans le premier champ (ou sur le bouton le plus sûr) au lieu de la croix.
- Seul Ctrl/⌘ N est annoncé pour créer un cours (la touche « N » seule ne fonctionnait pas).
- Un court du même nom qu'un court existant est signalé.
- Glisser de 14 h à 18 h dans les disponibilités donne 14:00–18:00 (et non 18:15) ; un simple clic ne crée plus 15 minutes.
- La barre du planning garde la même hauteur au survol d'un cours : le panneau ne saute plus.
- Les hachures montrent le moniteur choisi dans le panneau, même quand la souris passe sur un autre cours.
- L'assistant des fermetures ne décoche un jour férié que si une période cochée le couvre (l'Ascension n'est plus rangée « pendant les vacances ») ; il nomme la période.
- Le message d'erreur d'un champ s'efface dès qu'on le modifie, dans tous les formulaires.
- La création d'une saison est confirmée par « Saison « X » créée ».
- Chaque case à cocher est lue par son libellé par les lecteurs d'écran.

### Limites connues

- Les limites de la 1.0 demeurent : alerte de sécurité au premier lancement, pas de paquet pour Fedora, vacances scolaires connues jusqu'en 2027-2028.
- En thème sombre, avec les couleurs de moniteur les plus foncées, la frise des disponibilités et les cours de la grille se détachent peu du fond ; l'information reste donnée en texte (liste des horaires, libellés des cours).

## [1.0.0] - 2026-10-15

Première version de l'application.

### Planning

- Grille de la semaine, jours et courts en colonnes, heures en lignes, en-têtes toujours visibles ; chaque cours à la couleur de son moniteur, avec le groupe, l'horaire, les initiales et l'effectif, et le détail au survol.
- Semaine type et semaines datées, avec un bandeau qui rappelle laquelle est affichée ; passage d'une semaine à l'autre par les boutons, les flèches ← / →, « Aujourd'hui » ou le calendrier.
- Création d'un cours en sélectionnant un créneau sur la grille ou par le bouton « Nouveau cours » ; moniteurs disponibles proposés en premier ; création rapide d'un groupe.
- Glisser-déposer : déplacer un cours au quart d'heure, changer sa durée, le dupliquer avec Alt, lui donner un moniteur en déposant sa pastille ; aperçu avec les avertissements pendant le geste, Échap pour l'interrompre.
- Déplacement d'un cours **au clavier** (Espace, flèches, Espace / Entrée), annoncé en français par les lecteurs d'écran.
- Annuler / rétablir sans limite, raccourcis clavier.
- Changements sur une semaine datée : modifier ou annuler un cours avec un motif, nommer un remplaçant, ajouter un cours ponctuel ou un stage pendant une fermeture, dupliquer sur les jours suivants, revenir au cours habituel, « Appliquer à partir de cette semaine ».
- Six contrôles signalent les conflits sans jamais bloquer, regroupés dans le panneau « Avertissements » ; indisponibilités des moniteurs hachurées, filtres, légende avec le total d'heures.

### Club et saisons

- Saisons, courts (rangés par glisser-déposer), moniteurs (16 couleurs attribuées automatiquement, initiales, disponibilités de la semaine, absences datées), niveaux déjà remplis, groupes (élèves ajoutés par recherche ou glisser-déposer, alertes d'âge et d'effectif), élèves.
- Suppression avec confirmation ; archivage proposé pour un élément déjà utilisé.
- Périodes de fermeture avec un assistant (vacances de la zone B pour 2026-2027 et 2027-2028, et jours fériés, déjà dans l'application).
- Nouvelle saison par duplication de la précédente ; les saisons archivées ne se modifient plus.

### Import, impressions et heures

- Import d'élèves depuis un fichier CSV ou Excel : colonnes reconnues et mémorisées, aperçu des erreurs ligne par ligne, doublons ignorés ou mis à jour, import annulable.
- PDF de la semaine (A4 ou A3 paysage), planning par moniteur et feuilles d'appel, avec un aperçu puis ouverture dans votre lecteur PDF.
- Exports CSV et Excel des cours, des groupes et des élèves ; récapitulatif des heures par moniteur sur une période, avec le détail et un export CSV.

### Données, sécurité et vie privée

- Données enregistrées sur l'ordinateur, à chaque modification, sans bouton « Enregistrer ».
- Sauvegarde automatique à chaque fermeture (les 30 dernières sont gardées), export et restauration d'une sauvegarde, protection possible par mot de passe.
- Export des données d'un élève et suppression définitive, toutes saisons comprises.
- Application entièrement hors ligne : elle n'utilise jamais Internet.

### Finitions

- Écran « À propos » : version, système, emplacement des données et des sauvegardes, composants libres et licences.
- Accessibilité : élément actif toujours visible, contrastes vérifiés en thèmes clair et sombre, raccourci « Nouveau cours » sur Ctrl/⌘ + N uniquement.
- Application rapide même avec un club important (10 courts, 20 moniteurs, 60 groupes, 500 élèves, 150 cours).
- Windows : installateur `.exe` sans droits administrateur en plus du `.msi` ; installateurs en français.
- Documentation : notice d'installation, guide de démarrage rapide.

### Limites connues

- Les installateurs ne sont pas signés : macOS et Windows affichent une alerte au premier lancement. La notice d'installation explique comment la passer.
- Pas de paquet pour Fedora : utiliser l'AppImage.
- Les vacances scolaires connues par l'application couvrent 2026-2027 et 2027-2028 ; au-delà, saisir les fermetures à la main ou installer une version plus récente.
