# Guide de démarrage rapide — Kairos

Ce guide accompagne la première prise en main : de la création de la saison jusqu'à la diffusion du planning. Comptez une à deux heures pour saisir un club complet. Chaque modification est **enregistrée immédiatement** et l'application peut être fermée à tout moment ; une confirmation brève s'affiche en bas à droite après chaque enregistrement.

Le menu de gauche donne accès aux écrans : **Planning**, **Heures**, **Le club**, **Import/Export**, **Réglages** et **À propos**. Il se réduit aux icônes avec le bouton **Réduire le menu** ; les noms restent en bulle au survol.

## Se laisser guider

À la première ouverture, l'application montre par où commencer ; rien n'est à fermer ni à régler, le guidage s'efface de lui-même.

- **Avant de construire le planning** : tant qu'il manque un court, un moniteur ou un groupe, l'écran Planning affiche cet accueil à la place de la grille. Il rappelle que le planning place des cours sur les courts du club, chacun avec un moniteur et un groupe d'élèves, liste les étapes dans l'ordre avec leur coche, et propose un seul bouton : celui de l'étape suivante.
- **Pastilles des onglets du club** : les onglets **Saison**, **Courts**, **Moniteurs**, **Élèves** et **Groupes** portent leur numéro d'étape, dans l'ordre de travail du club : d'abord les élèves, puis les groupes qu'on forme avec eux. Une coche remplace le numéro quand l'étape est faite (au moins une fiche saisie dans la saison) ; l'étape suivante est en couleur. **Niveaux** et **Fermetures** n'ont pas de pastille : ils sont facultatifs et peuvent attendre.
- **Étape suivante** : la première fois qu'une étape est franchie (saison créée, premier court, premier moniteur…), la confirmation en bas à droite propose **Étape suivante : …**, qui ouvre l'écran suivant. Après la création d'un groupe, la confirmation garde **Ajouter des élèves**, qui mène à sa fiche ; l'étape suivante est proposée juste après. Un cours ponctuel d'une semaine précise compte comme premier cours.
- **Fin du guidage** : une fois le premier cours placé, accueil et pastilles disparaissent. Quand plusieurs étapes sont faites d'un coup (sauvegarde restaurée, saison dupliquée), aucune confirmation d'étape ne s'affiche ; un import d'élèves, qui ne fait que l'étape Élèves, est confirmé comme une saisie. Rien n'est proposé pendant qu'une fenêtre est ouverte (« Enregistrer et ajouter un autre »), pour ne pas perdre la saisie.

## 1. Créer la saison

**Le club › Saison**

1. Saisissez le **nom** (ex. « 2026-2027 »), les **dates de début et de fin** (ex. 01/09/2026 → 30/06/2027).
2. Réglez les **heures affichées** dans le planning (8h00 – 22h00 par défaut) et les **jours affichés** (décochez le dimanche si le club ne donne pas cours ce jour-là).
3. Facultatif : **Courts réservés aux cours** (au-delà, chaque cours concerné est signalé) et **Taille des groupes : enfants / adultes** (4 et 6 par défaut), le nombre d'élèves visé quand Kairos compose les groupes.
4. Cliquez sur **Créer la saison** : « Saison « 2026-2027 » créée » s'affiche, avec **Étape suivante : Courts**.

Une seule saison est **en cours** à la fois. Les saisons **terminées** restent consultables, en **consultation seulement** : choisissez-les dans le sélecteur de saison (en haut de l'écran, ou dans la barre d'outils du planning) ; la saison montrée est marquée **Affichée**.

## 2. Saisir le club

Suivez les onglets de **Le club** dans l'ordre des pastilles : Courts, Moniteurs, Élèves, puis Groupes, qu'on forme avec les élèves saisis. Une exception, par choix : l'onglet **Niveaux**, facultatif et sans pastille, se règle avant de composer les groupes, d'où sa place ci-dessous entre Élèves et Groupes.

1. **Courts** : nom, couvert ou extérieur. L'ordre d'affichage dans le planning se règle en faisant glisser les courts dans la liste. Un nom déjà pris est signalé.
2. **Moniteurs** : prénom, nom, coordonnées. Une **couleur** libre de la palette est attribuée automatiquement (modifiable), ainsi que les **initiales** affichées sur chaque cours ; si elles sont déjà prises, une autre proposition s'applique en un clic.
   - Dans la fiche du moniteur, section **Disponible chaque semaine**, saisissez ses **horaires de disponibilité** : faites glisser dans la frise d'un jour, ou cliquez une case pour pré-remplir le formulaire « Jour / De / À ». Chaque changement peut être annulé depuis la confirmation. Ces horaires servent aux avertissements et aux zones rayées du planning, et Kairos s'en sert quand il compose les groupes et propose des créneaux.
   - Ajoutez ses **indisponibilités** (congé, tournoi…) au fil de la saison.
3. **Élèves** : prénom, nom, téléphone de l'élève **ou** du responsable légal (un seul suffit), date de naissance, **catégorie** (Enfant ou Adulte, proposée d'après la date de naissance), **durée payée** (1h ou 1h30), niveau, classement FFT, responsable légal pour les mineurs. Le niveau est proposé depuis le premier groupe coché ; sans groupe coché, d'après l'âge quand un seul niveau a une tranche qui convient. Si l'âge sort de la tranche du niveau choisi, un avertissement le signale sans bloquer. Tant que la saison n'a aucun groupe, la fiche le rappelle à la place de la liste des groupes ; ensuite, les groupes s'y cochent (avec leur tranche d'âge et la mention « hors tranche »). **Enregistrer et ajouter un autre** enchaîne les fiches en gardant les groupes cochés et le niveau choisi. Un élève déjà inscrit est signalé : **Ouvrir sa fiche** (cette saison) ou **Reprendre ses coordonnées** (saison passée). Rien n'est bloqué : de vrais homonymes s'enregistrent quand même.
   - Section **Disponible chaque semaine** (facultative) : notez quand l'élève peut venir, avec la même frise et le même formulaire « Jour / De / À » que pour les moniteurs. Les horaires s'enregistrent avec la fiche ; **Effacer tous les horaires** remet l'élève disponible partout, et les boutons **Défaire la modification** / **Refaire la modification** de la section corrigent une erreur tant que la fiche est ouverte. **Un élève sans horaire est considéré disponible partout** (« Aucun horaire : considéré disponible partout. ») : contrairement à un moniteur, il ne déclenche aucun avertissement. Vous pouvez donc saisir les disponibilités petit à petit.
   - **Saisir les disponibilités en série** : dans l'onglet Élèves, cochez **Disponibilités non renseignées** (et choisissez un **Groupe** pour traiter un groupe à la fois), puis lancez la série. Elle montre un élève à la fois, avec ses groupes et « Élève 4 / 23 ». **Enregistrer et suivant** (**Ctrl/⌘ Entrée**) passe au suivant, **Passer** le laisse pour plus tard, **Terminer** s'arrête en gardant ce qui est enregistré. Pratique au téléphone, sans souris.
   - Pour éviter la saisie à la main : **Importer ou coller une liste** (onglet Élèves ou fiche groupe) accepte un fichier Excel ou texte, ou un tableau **collé depuis Excel**, avec ou sans ligne d'en-têtes. L'assistant fait choisir les colonnes, montre un aperçu (lignes en erreur, doublons, élèves hors tranche) ; l'import entier peut être annulé.
4. **Niveaux** (facultatif, onglet sans pastille) : la liste est pré-remplie avec les niveaux du club (Baby tennis, Mini tennis, Initiation, Perfectionnement, Entraînement) ; ajoutez, renommez ou réordonnez si besoin. Donnez à chaque niveau sa **tranche d'âge** (« Baby tennis · 3–4 ans ») **avant de composer les groupes** : elle propose le niveau des élèves, pré-remplit la tranche des groupes et écarte de la composition un élève dont l'âge n'y tombe pas. Sans tranche, un niveau accepte tous les âges.
5. **Groupes** : formez-les à partir des élèves saisis.
   - **Composer les groupes** : en tête de l'onglet, l'encart « N élèves sans groupe » ouvre la fenêtre **Composer les groupes**. Kairos y **propose** des groupes pour les élèves qui n'en ont pas encore ; les groupes existants ne bougent pas. Les élèves d'un groupe ont le même niveau, la même durée payée et la même catégorie, un âge dans la tranche du niveau et un créneau commun, dans leurs horaires et ceux d'au moins un moniteur. Kairos vise la **taille des groupes** de la saison (4 enfants, 6 adultes) et forme un groupe dès 2 élèves (« Incomplet : 2 / 4 »). Les élèves sans horaire complètent les groupes, avec la mention « disponibilités non renseignées ».
   - **Relire et retoucher** : chaque groupe proposé a sa carte, avec un nom modifiable (« Mini tennis · mercredi 14:00 »), son niveau, sa tranche, sa durée, son créneau commun et ses élèves. **Déplacer vers…** puis **Déplacer** change un élève de groupe, ou le met en « Non placé » ; décochez **Créer** pour écarter un groupe. Les **Élèves non placés** sont listés en bas avec leur raison (« Niveau non renseigné », « Aucun créneau possible »…) : complétez leur fiche, ou placez-les vous-même dans un groupe proposé.
   - **Créer N groupes** crée en une fois les groupes cochés, avec leur niveau, leurs élèves, la tranche du niveau et un maximum égal à la taille visée. Rien n'est créé avant ce clic. La confirmation « N groupes créés » propose **Placer les cours** (§ 3). Des élèves ajoutés plus tard se composent de la même façon.
   - **À la main** : **Nouveau groupe** demande un nom, un niveau, une tranche d'âge (pré-remplie avec celle du niveau) et un nombre d'élèves au maximum, facultatif (sans maximum, le groupe n'est jamais signalé trop plein). **Ajouter des élèves** ouvre la fiche du groupe. Dans **Élèves du groupe**, tapez un nom dans « Ajouter un élève » : **Entrée** ajoute l'élève trouvé (↑ / ↓ pour choisir), le champ se vide et garde le curseur ; si l'élève n'existe pas, **Créer « Prénom Nom »** ouvre sa fiche, groupe déjà coché. Les alertes (groupe trop plein, âge hors tranche, élèves hors disponibilités, durée différente) s'affichent aussitôt. Les élèves disponibles pour tous les cours du groupe sont proposés en premier ; les autres portent le badge « hors disponibilités », qui dit en bulle quel cours coince, et peuvent quand même être ajoutés.
6. **Fermetures** (facultatif) : vacances scolaires et jours fériés. **Vacances et jours fériés…** propose les vacances de la **zone B** et les jours fériés de la saison ; cochez celles à retenir (un jour férié compris dans une période cochée n'est pas proposé à part).

Une fiche utilisée (un moniteur qui a des cours, par exemple) ne se supprime pas par erreur : l'application propose de l'**archiver**. Fermer une fenêtre dont la saisie a changé demande « Abandonner les modifications ? », avec **Continuer la saisie** par défaut.

## 3. Construire le planning habituel

**Planning**, mode **Planning habituel** (bandeau bleu, « Vos changements valent pour toutes les semaines de la saison ») : les cours créés ici se répètent toutes les semaines.

### Placer les cours des groupes

Une fois les groupes formés, Kairos propose une première version du planning :

- **Proposer pour les groupes sans cours** (bandeau bleu du planning habituel, ou **Placer les cours** après **Créer N groupes**) : une proposition par groupe sans cours (jour, heure, court, moniteur), à la durée payée par ses élèves. Les groupes les plus contraints sont servis d'abord ; chaque proposition retenue occupe son court, son moniteur et ses élèves pour les suivantes, sans dépasser les **courts réservés aux cours** de la saison.
  - **Accepter** crée le cours ; pour le retirer, **Annuler cette action** dans la confirmation, ou **Annuler** dans la barre d'outils. **Écarter** ne crée rien.
  - **Non placés** donne la raison des groupes restés sans proposition, et nomme les élèves indisponibles sur le créneau proposé à leur groupe. Placez ces groupes à la main, ou complétez les horaires et rouvrez la fenêtre.
- **Proposer des créneaux** (page d'un groupe, ou menu **Filtres** avec un groupe choisi) : les 10 meilleurs créneaux pour un seul groupe ; en choisir un ouvre **Nouveau cours** pré-rempli.

Rien n'est créé sans vous, et tout se retouche ensuite à la main, comme ci-dessous.

### Le mode d'emploi intégré

En tête du panneau de droite, une **astuce** d'une phrase change selon ce que vous faites :

- aucun cours placé : « Commencez par **+ Nouveau cours** en haut… » ;
- un cours sélectionné : comment le déplacer, changer sa durée, le supprimer et annuler ;
- sinon : cliquer un cours pour le modifier, et la portée de vos changements (Planning habituel ou Une semaine précise).

Le bouton **Tout le mode d'emploi** déplie le texte complet (**Masquer le mode d'emploi** le replie ; il est replié à chaque ouverture du planning) : **Les bases**, puis **Pour aller plus vite**. Les touches annoncées sont celles de votre clavier : **⌘**, **⌥**, **⌫** sur Mac ; **Ctrl**, **Alt**, **Suppr** sous Windows et Linux.

### Les bases

1. **+ Nouveau cours** en haut : choisissez le jour, l'heure, le court, le groupe (ou créez-le à la volée) et le moniteur, puis **Créer le cours**. Les moniteurs sont rangés en **Disponibles**, **Occupés sur ce créneau** et **Indisponibles** ; tous restent choisissables.
2. Cliquez un cours pour le **modifier** ou le **supprimer** dans le panneau.
3. Pour changer un cours une seule fois (vacances, tournoi), passez à **Une semaine précise** (§ 4).
4. Une erreur ? Le bouton **Annuler** de la barre d'outils, ou **Annuler cette action** dans la confirmation, revient en arrière, sans limite.

### Pour aller plus vite

- **Créer** : glissez verticalement dans la colonne d'un court, à l'heure voulue ; le panneau s'ouvre pré-rempli. **Ctrl/⌘ N** ouvre le panneau vide (une lettre seule ne fait rien).
- **Déplacer** : faites glisser le cours (par 15 min, vers un autre jour ou un autre court). **Alt/⌥** pendant le glisser : le cours est **dupliqué**. **Échap** annule le déplacement en cours.
- **Changer la durée** : tirez le bas du cours.
- **Changer de moniteur** : faites glisser la pastille d'un moniteur (barre d'outils) sur le cours.
- **Voir les indisponibilités** : survolez un cours, ou cliquez la pastille d'un moniteur : ses indisponibilités apparaissent en zones rayées.
- **Trouver un créneau qui convient aux élèves** : pendant que vous déplacez un cours, les moments où des élèves de son groupe ne sont pas disponibles sont ombrés, d'autant plus foncé qu'ils sont nombreux. Pour la création, choisissez d'abord le groupe dans **Filtres** : la sélection d'un créneau est alors ombrée de même, et le panneau s'ouvre avec ce groupe.
- **Au clavier** : Tab jusqu'à un cours, **Entrée** ouvre son détail ; **Espace** le saisit, les **flèches** le déplacent (↑ ↓ : 15 min, ← → : court suivant ; avec **Maj/⇧** : 1 heure ou un jour), **Espace** ou **Entrée** le déposent, **Échap** annule.
- **Supprimer** : sélectionnez le cours puis **Suppr/⌫**.
- **Annuler / rétablir** : **Ctrl/⌘ Z** et **Ctrl/⌘ Maj/⇧ Z**.

### Lire la grille

- **Semaine / Jour** : la vue Jour montre un seul jour avec des courts plus larges ; la barre des jours donne le nombre de cours de chaque jour. Un clic sur l'en-tête d'un jour l'affiche seul.
- Les en-têtes de courts portent leur nom (abrégé si la place manque) et une icône soleil (extérieur) ou maison (couvert). Au survol d'un cours, sa **fiche** donne groupe, horaire, court, moniteur, nombre d'élèves et avertissements.
- Le panneau de droite se replie (**Replier le panneau**) et se rouvre de lui-même quand vous ouvrez ou créez un cours.
- Rien n'est bloqué : un conflit (court déjà occupé, moniteur déjà pris ou indisponible, élève dans deux cours en même temps, groupe trop plein, âge hors tranche, élèves hors de leurs disponibilités) est **signalé** par une bordure rouge et ⚠ sur le cours. Le panneau **Avertissements** les liste ; un clic mène au cours concerné.
- Le menu **Filtres** estompe les cours d'autres moniteurs, courts ou groupes ; son bouton compte les filtres actifs.

## 4. Gérer une semaine précise

Choisissez **Une semaine précise** (bandeau vert, « Vos changements ne concernent que cette semaine ») : la semaine est nommée par sa date (« Semaine du 2 novembre »). Elle montre le planning habituel, moins les fermetures, avec les changements de la semaine. Naviguez avec les flèches de la barre des jours, les touches **← / →**, **Aujourd'hui** ou le sélecteur de date.

Le planning habituel et les autres semaines ne changent pas. Cliquez une séance pour :

- la **modifier pour cette semaine** (ou la faire glisser directement) : elle porte « Modifié cette semaine » ;
- **Annuler cette séance** (pluie, moniteur absent, autre) : elle apparaît grisée et barrée, « Annulé cette semaine » ;
- **Désigner un remplaçant** : la séance prend sa couleur et l'indicateur ⇄ ;
- **Revenir au cours habituel** : efface le changement de la semaine ;
- **Appliquer à partir de cette semaine** : pour un changement durable en cours de saison (nouvel horaire à partir de janvier, par exemple) ; les semaines précédentes restent inchangées. En planning habituel, une pastille signale alors « N cours changent plus tard dans la saison ».

**Nouveau cours** dans une semaine précise crée un **cours ponctuel** (rattrapage, séance d'essai, stage), « cette semaine seulement », possible pendant une fermeture. **Dupliquer sur les jours suivants** le recopie sur plusieurs jours (stage du lundi au vendredi).

## 5. Diffuser le planning

- **PDF de la semaine affichée** : bouton **PDF** ou **Ctrl/⌘ P** dans le planning ; format A4 ou A3 paysage, aperçu puis enregistrement. Les initiales des moniteurs restent lisibles en noir et blanc.
- **Import/Export › Documents PDF** : planning **par moniteur** (un fichier ou tous en lot) et **feuilles d'appel** par groupe (élèves, téléphones, responsables légaux, colonnes de présence).
- **Import/Export › Exporter vers Excel** : cours, groupes, élèves (autres formats dans **Détails techniques**).
- **Heures** : récapitulatif des heures de chaque moniteur sur une période (mois en cours, saison), détail des séances et export. Les fermetures et séances annulées ne comptent pas, le remplaçant est crédité, les cours ponctuels sont inclus.

## 6. Sauvegarder

**Réglages › Sauvegardes**

- Une **copie automatique** est faite à chaque fermeture de l'application (les 30 dernières sont conservées).
- **Exporter une sauvegarde** : copie complète dans un fichier unique, à placer sur une clé USB ou un autre support. Protégez-la par un **mot de passe** (recommandé : le fichier contient les données personnelles des élèves) et conservez-le en lieu sûr.
- **Restaurer une sauvegarde** : remplace les données actuelles par celles du fichier choisi, après une copie de l'état courant.

Prenez l'habitude d'exporter une sauvegarde chaque semaine, et avant toute mise à jour de l'application. Les informations techniques (emplacement des fichiers, chiffrement) sont dans les sections repliées **Détails techniques**.

## 7. Préparer la saison suivante

**Le club › Saison › Nouvelle saison** : choisissez **Dupliquer la saison** pour reprendre les réglages (courts réservés aux cours, taille des groupes), les courts, les moniteurs et leurs horaires de disponibilité, les groupes et leurs élèves (avec leurs horaires de disponibilité), ainsi que le planning habituel. Les changements d'une semaine précise, les indisponibilités et les fermetures ne sont pas repris : relancez **Vacances et jours fériés…** pour la nouvelle saison. L'ancienne saison devient **Terminée**, en consultation seulement.

## 8. Données personnelles (RGPD)

Depuis la liste des élèves (bouton **Données personnelles**) ou **Réglages › Données personnelles** : **export** des données d'un élève (toutes saisons) et **suppression définitive**, y compris de ses groupes et des saisons terminées.

## Raccourcis clavier

Les touches sont annoncées à l'écran selon le système : **⌘**, **⌥**, **⇧**, **⌫** sur Mac ; **Ctrl**, **Alt**, **Maj**, **Suppr** ailleurs.

| Raccourci | Action |
|---|---|
| Ctrl/⌘ N | Nouveau cours (cours ponctuel dans une semaine précise) |
| Suppr/⌫ | Supprimer le cours sélectionné |
| Ctrl/⌘ Z | Annuler |
| Ctrl/⌘ Maj/⇧ Z (ou Ctrl + Y) | Rétablir |
| ← / → | Semaine précédente / suivante (une semaine précise) |
| Ctrl/⌘ P | PDF de la semaine affichée |
| Alt/⌥ + glisser | Dupliquer un cours |
| Entrée (sur un cours) | Ouvrir le détail du cours |
| Espace, flèches, Espace (sur un cours) | Déplacer le cours au clavier |
| Échap | Annuler le déplacement en cours, fermer une bulle, le panneau ou une fenêtre |

## Vocabulaire

| À l'écran | Ce que c'est |
|---|---|
| Le club | Les fiches de la saison : saison, courts, moniteurs, élèves, groupes, niveaux, fermetures. |
| En cours / Terminée / Affichée | La saison où l'on travaille ; une saison passée, en consultation seulement ; celle que montrent les écrans. |
| Planning habituel | Les cours qui se répètent chaque semaine de la saison. |
| Une semaine précise | Une semaine du calendrier, nommée par sa date ; les changements n'y valent que pour elle. |
| Séance | Un cours à une date donnée. |
| Modifié / Annulé cette semaine, Revenir au cours habituel | Un changement d'une seule séance, et son effacement. |
| Cours ponctuel | Un cours qui n'existe qu'une semaine (rattrapage, stage, séance d'essai). |
| Horaire de disponibilité | Un horaire hebdomadaire où un moniteur peut donner cours, ou un élève venir au club (« créneau » reste réservé aux cours). Sans horaire, un moniteur n'est disponible nulle part, un élève partout. |
| Hors disponibilités | Un cours placé en dehors des horaires d'un moniteur, ou de ceux d'élèves de son groupe (un seul avertissement par cours pour les élèves, avec leurs noms). |
| Élèves du groupe, Nombre d'élèves | La liste des inscrits d'un groupe et leur nombre, comparé au maximum. |
| Taille des groupes | Le nombre d'élèves visé par groupe quand Kairos compose les groupes (4 enfants, 6 adultes par défaut), réglé dans la fiche de la saison. |
| Composer les groupes, Élèves non placés | La proposition de groupes pour les élèves sans groupe, à relire et retoucher avant **Créer N groupes** ; les élèves qu'elle n'a pas placés, avec leur raison. |
| Placer les cours, Proposer pour les groupes sans cours | Une proposition de cours pour chaque groupe qui n'en a pas, à accepter ou écarter ligne par ligne ; « Non placés » liste les groupes restés sans proposition. |
| Heures affichées | Les heures de début et de fin de la grille du planning. |
| Période de fermeture | Des dates sans cours réguliers (vacances, jours fériés). |
