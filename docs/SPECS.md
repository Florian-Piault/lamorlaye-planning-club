# Spécifications — Planning Club de tennis

> Version 1.2 — 14/10/2026
> Statut : à valider

## 1. Objet

Application de bureau multiplateforme (macOS, Windows, Linux) permettant au responsable d'un club de tennis de construire et maintenir le planning des cours collectifs de la saison : constitution des groupes d'élèves, répartition des groupes entre moniteurs selon leurs disponibilités, affectation aux courts.

### 1.1 Périmètre V1

- Application **100 % hors ligne** : aucune requête réseau, aucun compte, aucune mise à jour automatique.
- Installée et utilisée sur **un seul poste**, par **un seul utilisateur** (le responsable). Pas d'authentification.
- Langue : français uniquement.

### 1.2 Hors périmètre V1

- Synchronisation multi-postes, version web, accès moniteurs/élèves.
- Envoi d'e-mails ou SMS.
- Facturation, gestion des adhésions, des paiements, de la réservation de courts libres.
- Saisie des présences et statistiques d'assiduité (feuille d'appel papier uniquement).
- Module de stages dédié (inscriptions, tarifs).
- Cours encadrés par plusieurs moniteurs.
- Placement automatique sans validation : le logiciel **propose** des créneaux pour un groupe (§7 bis, v1.3), mais aucun cours n'est créé sans que le responsable l'enregistre lui-même. Pas de solveur externe.
- Composition automatique sans validation : de même, le logiciel **propose** des groupes pour les élèves sans groupe (§7 ter, §8, lot L36), mais aucun groupe n'est créé sans que le responsable relise la proposition et la valide (« Créer N groupes »). Les groupes existants ne sont jamais réorganisés.

## 2. Glossaire

Les termes métier sont ceux du code et du modèle de données ; l'interface affiche le libellé de la colonne « Libellé affiché » (spec UX v1.1, Vocabulaire). Aucun lexique n'est affiché dans l'application : les libellés se suffisent, avec une bulle d'aide sur les boutons icône.

| Terme | Libellé affiché | Définition |
|---|---|---|
| Saison | Saison | Période d'activité (ex. 01/09/2026 → 30/06/2027) ayant sa propre semaine type, ses fermetures et ses groupes. |
| Saison active / archivée / consultée | En cours / Terminée / Affichée | Une seule saison est active ; les précédentes sont archivées, en lecture seule (« Consultation seulement (saison terminée) »). La saison consultée est celle que montrent les écrans. |
| Suppression d'une saison | « Supprimer la saison » ; « Supprimer définitivement » ; « Pour confirmer, tapez le nom de la saison » ; « Saison « … » supprimée » | Effacement définitif d'une saison et de tout son contenu, niveaux exceptés (§8.1, lot L38). |
| Référentiels | Le club (menu, page) ; Fiches du club (onglets) | Saison, courts, moniteurs, niveaux, élèves, groupes et fermetures de la saison, onglets dans cet ordre (L32 : les élèves avant les groupes ; L37 : les niveaux avant les élèves). |
| Court | Court | Terrain sur lequel se déroule un cours. Un cours occupe un court. |
| Moniteur | Moniteur | Enseignant qui assure les cours. Identifié par une couleur. |
| Plage (de disponibilité) | Horaire de disponibilité ; section « Disponible chaque semaine » ; « hors disponibilités » | Créneau hebdomadaire pendant lequel un moniteur peut assurer des cours, ou un élève venir au club. « Créneau » reste réservé aux cours. Sans aucune plage, un moniteur est disponible nulle part, un élève partout. |
| Groupe | Groupe | Ensemble d'élèves suivant un même cours collectif. |
| Composition | Élèves du groupe | Élèves inscrits dans un groupe. |
| Effectif | Nombre d'élèves ; « Élèves au maximum » ; « Groupe trop plein » en cas de dépassement | Nombre d'élèves d'un groupe, comparé à son maximum s'il en a un (« 3 / 8 ») ; sans maximum, « 3 élèves ». |
| Tranche d'âge | « Âge minimum » / « Âge maximum » ; « 6–8 ans », « 18 ans et plus », « jusqu'à 4 ans » ou « 4 ans et moins », « Tous âges » ; « hors tranche » ; « Âge hors de la tranche du niveau » | Âges admis dans un groupe ou dans un niveau (lot L33), comptés au début de la saison ; facultative. Une tranche sans minimum s'écrit « jusqu'à 4 ans » dans les listes (groupes, niveaux, liste « Niveau » de la fiche élève, fenêtre « Composer les groupes », PDF), et « 4 ans et moins » dans les cases des groupes de la fiche élève et dans les avertissements d'âge (« Léa aura 6 ans, Baby tennis est pour les 4 ans et moins »), où « pour les jusqu'à 4 ans » serait faux ; « Tous âges » n'apparaît que pour un groupe sans tranche. Celle du niveau pré-remplit celle du groupe, propose le niveau d'un élève et sert de critère à la composition (§3.4, §3.5 bis, §7 ter). Un âge en dehors est signalé, jamais bloqué (§7). |
| Élève | Élève | Personne inscrite dans un ou plusieurs groupes. |
| Catégorie | Catégorie : Enfant / Adulte | Public de l'élève, facultatif (v1.3) ; proposé d'après la date de naissance (moins de 18 ans au début de la saison : Enfant), modifiable. |
| Durée payée | Durée payée : 1h / 1h30 ; « durée différente » | Durée de cours souscrite par l'élève, facultative (v1.3). Un élève dont la durée payée diffère de celle des cours de son groupe est signalé « durée différente » dans la composition (§8). |
| Cours | Cours | Créneau hebdomadaire de la semaine type : jour, heure de début, durée, court, groupe, moniteur. |
| Semaine type | Planning habituel | Ensemble des cours récurrents, appliqué à toutes les semaines de la saison. Phrase de portée : « Vos changements valent pour toutes les semaines de la saison ». |
| Semaine datée | Une semaine précise, nommée par sa date (« Semaine du 2 novembre ») | Une semaine du calendrier, avec ses séances et leurs exceptions. Phrase de portée : « Vos changements ne concernent que cette semaine ». |
| Occurrence | Séance | Instance d'un cours à une date précise. |
| Exception | Non affiché : « Modifié cette semaine », « Annulé cette semaine », « Remplacement : … », « Revenir au cours habituel » | Modification d'une occurrence (déplacement, annulation, remplacement) ou cours ponctuel n'existant qu'une semaine. |
| Cours ponctuel | Cours ponctuel (« cette semaine seulement ») | Cours qui n'existe qu'une semaine (rattrapage, stage, séance d'essai), possible pendant une fermeture. |
| Version de cours hors vigueur | Pastille « N cours changent plus tard dans la saison » / « N cours ont changé » | Après « Appliquer à partir de cette semaine », version d'un cours qui ne s'applique pas à la date de référence du planning habituel. |
| Amplitude | Heures affichées ; « Le planning s'affiche à partir de / jusqu'à » | Heures de début et de fin de la grille du planning. |
| Limite de courts | Courts réservés aux cours | Nombre de courts que la saison réserve aux cours (les autres restent aux adhérents) ; au-delà, un avertissement (§7). Vide : pas de contrôle. |
| Taille des groupes | Taille des groupes : enfants / adultes | Nombre d'élèves visé par groupe quand Kairos compose les groupes : 4 quand il réunit des enfants et 6 quand il réunit des adultes par défaut (catégorie de l'élève, sinon proposée d'après sa date de naissance), réglable pour chaque saison (§3.1). Il ne s'applique pas aux groupes créés à la main, dont « Élèves au maximum » reste vide par défaut (§3.4). |
| Proposition (de créneau) | « Proposer des créneaux » ; « Tous les élèves disponibles » / « 2 élèves indisponibles : … » | Créneau de la semaine type calculé pour un groupe (jour, heure, durée, court, moniteur), classé selon les élèves qui pourraient venir (§7 bis). Pour un groupe, choisie, elle pré-remplit « Nouveau cours » ; pour les groupes sans cours (mode global), « Accepter » crée le cours. Rien n'est créé sans le responsable. |
| Propositions pour les groupes sans cours | « Proposer pour les groupes sans cours » ; « Accepter » / « Écarter » ; « Cours créé » / « Écartée » ; « Non placés » | Une proposition par groupe sans cours au planning habituel, du plus contraint au moins contraint (§7 bis, mode global). « Accepter » crée le cours (annulable), « Écarter » ne crée rien ; « Non placés » liste les groupes sans proposition et les élèves indisponibles sur la proposition de leur groupe, avec la raison. |
| Composition proposée | « N élèves sans groupe » ; « Composer les groupes » ; « Créer N groupes » ; « Déplacer vers… » et « Déplacer », « Non placé », « Élèves non placés » ; « Incomplet : 2 / 4 », « trop plein » ; « disponibilités non renseignées » ; « Retiré à la main » ; « Placer les cours » | Groupes que Kairos propose pour les élèves sans groupe de la saison, d'après leur niveau, leur durée payée, leur catégorie, leur âge et leurs disponibilités (§7 ter). Le responsable la relit et la retouche dans la fenêtre « Composer les groupes » (§8), puis crée les groupes cochés ; rien n'est créé sans lui. Le mot « composition » reste réservé au code : l'interface dit « Composer les groupes ». |
| Période de fermeture | Période de fermeture | Plage de dates sans cours réguliers (vacances scolaires, jours fériés). |
| Étapes du guidage | Pastilles des onglets du club ; « Avant de construire le planning » ; « Étape suivante : … » | Saison, Courts, Moniteurs, Niveaux, Élèves, Groupes, puis premier cours : ordre de saisie d'une première utilisation, celui du club, qui définit ses niveaux, saisit ses élèves puis compose ses groupes (§4.5, L32, L37). |
| Mode d'emploi du planning | Astuce du panneau ; « Tout le mode d'emploi » / « Masquer le mode d'emploi » ; « Les bases », « Pour aller plus vite » | Aide intégrée au planning (§4.5), à la place de l'ancien aide-mémoire. |

Les informations techniques (stockage SQLite, emplacement, migrations, chiffrement AES-256, chiffrement du disque, formats CSV, encodages, séparateur) ne figurent que dans les sections repliées « Détails techniques » de Réglages (données, sauvegardes, données personnelles) et d'Import/Export ; l'export principal est « Exporter vers Excel », le CSV passe dans les détails.

## 3. Modèle de données

Tous les enregistrements portent un **UUID** comme identifiant ainsi que les champs `created_at` / `updated_at` (horodatage), afin de préparer une future synchronisation (voir §11).

### 3.1 Saison
- Nom (ex. « 2026-2027 »), date de début, date de fin.
- Statut : active / archivée (lecture seule).
- Amplitude horaire affichée (défaut 8h00 – 22h00), jours affichés (défaut lundi → dimanche, dimanche masquable).
- **Courts réservés aux cours** (facultatif, entier de 1 à 99 ; vide par défaut = pas de contrôle) : nombre de courts que les cours peuvent occuper en même temps (contrôle §7). Réglé dans la fiche de la saison, recopié à la duplication (§8.1).
- **Taille des groupes** (obligatoire, deux entiers de 1 à 99 ; par défaut 4 pour les enfants et 6 pour les adultes) : nombre d'élèves visé par la composition des groupes. Le groupe n'a pas de catégorie : la taille suit celle des élèves qu'elle réunit (un paquet de composition ne mêle pas enfants et adultes), c'est-à-dire la catégorie renseignée sur l'élève, sinon celle proposée d'après sa date de naissance (§3.5). Réglée dans la fiche de la saison sous « Taille des groupes » (aide « Nombre d'élèves visé quand Kairos compose les groupes. »), champs « enfants » et « adultes », à côté des « Courts réservés aux cours » ; sous chaque champ, l'aide « De 1 à 99. » laisse la place au message « Entre 1 et 99 élèves. » pour une valeur vide, nulle ou au-delà de 99. Recopiée à la duplication (§8.1). Les saisons existantes reçoivent 4 et 6 à la mise à jour ; les groupes existants ne changent pas, et un groupe créé à la main garde un maximum vide (§3.4). Une saison terminée affiche « enfants 4, adultes 6 ».

### 3.2 Court
- Nom (ex. « Court 1 »), type : **couvert** / **extérieur** (informatif), ordre d'affichage, actif oui/non.

### 3.3 Moniteur
- Nom, prénom, téléphone, e-mail (optionnels hors nom/prénom).
- Couleur (voir §6), initiales (calculées, modifiables).
- Disponibilités :
  - **Plages hebdomadaires récurrentes** : jour + heure début + heure fin (plusieurs par jour possibles).
    - Saisie dans une frise : cliquer-glisser trace une plage (ou l'efface en partant d'une case disponible). Les deux extrémités (appui et relâchement) sont la limite de case (15 min) la plus proche du pointeur, dans les deux sens : glisser du repère « 14h » au repère « 18h », ou l'inverse, donne 14:00–18:00 ; la plage fait au moins une case. En deçà d'un seuil de quelques pixels, le geste est un clic simple (seul cas où la case cliquée entière compte) : il bascule le quart d'heure cliqué (ajouté sur une case vide, retiré sur une case disponible), annoncé et annulable comme un glisser. Au survol, la case de 15 min sous le pointeur est mise en évidence et son horaire affiché au-dessus de la frise. Le formulaire « Jour / De / À » reste la saisie précise et au clavier.
    - Chaque modification enregistrée est annoncée par un toast avec « Annuler », qui rétablit les plages précédentes. Le toast décrit ce qui a réellement changé (retirer 10:00–20:00 d'une plage 14:00–18:00 annonce « 14:00–18:00 retiré ») ; un geste qui ne change rien n'enregistre ni n'annonce rien, et « Ajouter » (ou « Retirer ») est grisé quand il serait sans effet. Le toast est fermé quand on quitte la fiche du moniteur.
  - **Indisponibilités datées** : date/heure début → date/heure fin + motif libre (congé, maladie, tournoi…).
- Actif oui/non.

### 3.4 Groupe
- Nom, niveau (choisi dans le **référentiel des niveaux**), tranche d'âge (min/max, optionnelle), effectif maximum (« Élèves au maximum », facultatif, sans valeur par défaut).
- **Tranche proposée** (`.plan/composition-groupes/spec.md`, lot L33) : dans la fiche groupe, tant que la tranche n'a pas été saisie, elle suit celle du niveau choisi (§3.5 bis), à la création comme au changement de niveau, sur le modèle du niveau proposé de l'élève (§3.5) ; un niveau sans tranche la vide. Dès qu'un des deux âges est saisi, un changement de niveau ne la touche plus : elle peut être plus étroite que celle du niveau (« Initiation 6–8 ans »). Une fiche ouverte avec une tranche la garde. Rien n'est rétroactif : saisir la tranche d'un niveau ne change pas les groupes existants. L'alerte « hors tranche » (§7) reste celle du groupe.
- **Sans maximum** (`.plan/retours-club/spec.md`) : pas de limite, donc ni alerte « Groupe trop plein » ni ratio. Partout où s'affiche « inscrits / max » (liste et fiche du groupe, fiche élève, panneau du cours, grille, PDF), l'effectif devient « 3 élèves ». La feuille d'appel garde 2 lignes vierges. Les groupes existants gardent leur maximum.
- Liste des élèves (relation N-N avec Élève).

### 3.5 Élève
- Prénom, nom (obligatoires ; saisis dans cet ordre, comme pour le moniteur ; les listes triées affichent « Martin Léa »).
- **Téléphone** (v1.1) : au moins un des deux, celui de l'élève **ou** celui du responsable légal, dans la fiche comme à l'import ; le téléphone de l'élève est facultatif quand le responsable en a un. Listes (élèves, fiche groupe) : téléphone de l'élève, sinon celui du responsable suivi de « (resp.) » ; les exports et la feuille d'appel gardent deux colonnes (élève, responsable).
- Date de naissance, niveau (référentiel), classement FFT (champ distinct, ex. « 30/2 »), e-mail.
- Pour les mineurs : nom et téléphone du responsable légal.
- **Niveau proposé** (v1.1) : celui du premier groupe coché, tant que l'utilisatrice n'a pas choisi le niveau (même modèle que les initiales suggérées du moniteur).
  - **D'après l'âge** (lot L33) : sans groupe coché, si l'âge au début de la saison ne tombe que dans la tranche d'un seul niveau actif (§3.5 bis), ce niveau est proposé ; s'il tombe dans plusieurs, dans aucune, si aucun niveau n'a de tranche ou sans date de naissance valide, rien n'est proposé. La proposition suit la date de naissance et les coches tant que le niveau n'a pas été choisi ; un groupe coché l'emporte sur l'âge, même s'il n'a pas de niveau. La date reprise par « Reprendre ses coordonnées » propose le niveau de la même façon, sauf si la fiche source apporte un niveau (alors repris, et tenu pour choisi). En saisie en série, la fiche suivante garde le niveau s'il a été choisi ; sinon il est reproposé depuis les groupes reportés, jamais d'après l'âge de l'élève précédent. L'import n'applique pas cette proposition (§9.1).
  - La liste « Niveau » affiche la tranche de chaque niveau qui en a une : « Baby tennis · 3–4 ans ».
  - **Alerte d'âge du niveau** : si le niveau choisi a une tranche qui ne contient pas l'âge de l'élève au début de la saison, un avertissement non bloquant s'affiche dans la zone de messages, avant ceux des groupes cochés (§7).
- Un élève peut appartenir à **plusieurs groupes**.
- **Catégorie et durée payée** (v1.3, `.plan/retours-club/spec.md`) : deux informations facultatives, à compléter progressivement ; tant qu'elles sont vides, aucun avertissement n'apparaît.
  - Catégorie : Enfant / Adulte (`child` / `adult`) ; Durée payée : 1h / 1h30 (60 / 90 minutes). La base refuse toute autre valeur.
  - **Pas de sexe** (`.plan/composition-groupes/spec.md`, lot L31) : le champ Sexe de la v1.3 est retiré, le club ne s'en sert pas. La mise à jour retire la colonne de la base (migration `0011`, `ALTER TABLE … DROP COLUMN`, sans recréer la table : groupes, plages et autres données de l'élève sont conservés) ; les valeurs saisies restent dans la sauvegarde « Avant mise à jour ». Une sauvegarde plus ancienne restaurée repasse par la migration et perd le champ.
  - **Catégorie proposée** : dans la fiche, tant qu'elle n'a pas été choisie, la catégorie suit la date de naissance (moins de 18 ans au début de la saison : Enfant ; sinon Adulte ; vide sans date valide), comme l'alerte d'âge. Une fiche ouverte avec une date de naissance et sans catégorie la montre proposée, sans que cela compte comme une modification (pas d'« Abandonner les modifications ? » à la fermeture) ; elle n'est enregistrée qu'avec la fiche. Dès qu'elle est choisie dans la liste (« — Non renseignée — » compris), elle n'est plus recalculée.
  - Elles suivent l'élève : recopiées à la duplication d'une saison (§8.1), dans l'export RGPD (§11.6) et dans les sauvegardes (copies de la base entière). L'import ne propose pas la catégorie d'après la date de naissance : il reprend la colonne telle quelle (§9.1).
- **Disponibilités** (`.plan/disponibilites-eleves/spec.md`) : plages hebdomadaires récurrentes (jour + heure de début + heure de fin, plusieurs par jour possibles), sur le modèle de celles du moniteur (§3.3), sans indisponibilités datées. Elles sont fusionnées par jour (chevauchantes ou contiguës) à l'enregistrement. Un créneau est couvert s'il tient **entièrement** dans une plage du même jour, comme pour le moniteur ; mais **un élève sans aucune plage est disponible partout**, pour que la saisie puisse être progressive sans avertissements. Les plages suivent l'élève : supprimées avec lui (y compris par l'effacement RGPD, §11.6), recopiées avec lui à la duplication d'une saison (§8.1), en lecture seule dans une saison terminée.
  - **Saisie** (L18) : section « Disponible chaque semaine » de la fiche élève, en création comme en modification, avec la frise et le formulaire « Jour / De / À » des moniteurs (§3.3 : mêmes gestes, mêmes libellés ; les horaires sont peints dans la couleur du thème, l'élève n'ayant pas de couleur). Sans plage, la section affiche « Aucun horaire : considéré disponible partout. » ; sinon, elle rappelle qu'hors de ces horaires l'élève est signalé « hors disponibilités » sur le planning. Un bouton « Effacer tous les horaires » (grisé s'il n'y en a aucun) remet l'élève disponible partout.
  - Contrairement au moniteur, rien n'est enregistré à chaque geste : les plages s'enregistrent avec la fiche (« Enregistrer », « Créer l'élève », « Enregistrer et ajouter un autre », qui repart sans plage), en une seule écriture avec l'identité et les groupes (si elle échoue, rien n'est enregistré), sous la garde de saisie commune (« Abandonner les modifications ? » à la fermeture si les plages ont changé ; des plages revenues à leur état d'ouverture ne comptent pas comme une modification). Pas de toast par geste : chaque changement est annoncé au lecteur d'écran.
  - **Défaire / refaire** : deux boutons icône de la section, « Défaire la modification » et « Refaire la modification » (bulle : « Défaire : Mercredi 14:00–18:00 ajouté »), parcourent l'historique des changements de plages faits depuis l'ouverture de la fiche, effacement compris. **Limite** : cet historique ne vaut que tant que la fiche est ouverte ; il disparaît à sa fermeture, et rien ne s'annule après « Enregistrer » (pour revenir en arrière, il faut rouvrir la fiche et ressaisir). Il est distinct de celui du planning (§5.3) et n'a pas de raccourci clavier. Les libellés « Défaire » / « Refaire » évitent la confusion avec le bouton « Annuler » de la fenêtre, qui ferme la fiche.
  - Saison terminée : plages affichées dans la frise et la liste, sans bouton ni formulaire de saisie, frise inerte.

### 3.5 bis Référentiel des niveaux
- Liste ordonnée et modifiable dans les réglages (libellé, ordre, actif, tranche d'âge).
- **Tranche d'âge** (`.plan/composition-groupes/spec.md`, lot L33) : âge minimum et âge maximum, entiers facultatifs, saisis dans la fiche du niveau comme ceux du groupe (le maximum ne précède pas le minimum, contrôle aussi posé en base). La liste des niveaux et la liste « Niveau » de la fiche élève l'affichent après le libellé, avec le texte de la tranche des groupes (« Baby tennis · 3–4 ans », « Adultes · 18 ans et plus », « Baby tennis · jusqu'à 4 ans ») ; sans tranche, le niveau n'impose aucune contrainte d'âge. Elle pré-remplit celle des groupes (§3.4), propose le niveau d'un élève et déclenche l'alerte d'âge du niveau (§3.5, §7), et sert de critère à la composition (§7 ter). Mise à jour (migration `0012`, simple ajout de colonnes) : les niveaux existants restent sans tranche ; le responsable les saisit à la réponse du club.
- Pré-remplie avec les niveaux du club (`.plan/retours-club/spec.md`) : Baby tennis, Mini tennis, Initiation, Perfectionnement, Entraînement.
- Mise à jour d'une base existante : ces 5 niveaux sont ajoutés en tête (sauf un libellé déjà présent, sans tenir compte de la casse). Les anciens niveaux par défaut (Galaxie blanc à jaune, Débutant, Intermédiaire, Confirmé, Compétition) sont supprimés s'ils ne servent à aucun élève ni groupe, de quelque saison que ce soit, et archivés sinon (lisibles, plus proposés). Un ancien niveau renommé par le club est devenu le sien : il n'est pas touché.

### 3.6 Cours (semaine type)
- Jour de la semaine, heure de début, durée (pas de 15 min).
- Court, groupe, **un seul** moniteur.
- Date d'effet début / fin (permet un changement « à partir de » une semaine donnée, voir §5.4).
- Note libre.

### 3.7 Exception (sur une occurrence datée)
- Référence au cours et à la date d'occurrence, ou cours ponctuel autonome.
- Types :
  - **Modification** : nouveaux jour/heure/durée/court/moniteur pour cette seule semaine.
  - **Annulation** : motif (pluie, moniteur absent, autre + texte).
  - **Remplacement** : moniteur remplaçant.
  - **Cours ponctuel** : cours n'existant que cette semaine (rattrapage, stage, séance d'essai), avec groupe optionnel.

### 3.8 Période de fermeture
- Libellé, date début, date fin. Les occurrences tombant dans une fermeture sont automatiquement suspendues (non affichées comme actives, non comptées dans les heures).
- Assistant de pré-remplissage avec les vacances scolaires **zone B** et jours fériés français, à partir d'un calendrier embarqué dans l'application (pas d'accès internet). Les dates proposées restent modifiables.
  - Les ponts du calendrier scolaire (ex. « Pont de l'Ascension ») comptent comme des vacances et sont proposés cochés.
  - Un jour férié n'est décoché par défaut que si une période **cochée** le couvre ; il se recoche quand on décoche cette période. Son badge nomme la période (« compris dans Pont de l'Ascension »).

## 4. Vue semaine

### 4.1 Disposition (variante A retenue)

Maquette de référence : `maquettes/vue-semaine.html`, onglet A ; lisibilité à 960 px : prototype retenu (variante G) dans `.plan/ux-v1-1/prototypes/lisibilite-grille/`.

- **Heures en lignes** (amplitude de la saison, graduations à l'heure et à la demi-heure).
- **Jours en colonnes**, chaque jour étant **subdivisé en sous-colonnes, une par court**. Séparateur marqué entre deux jours.
  - En-tête d'un jour : son nom (« Lundi », « Lundi 02/11 » en semaine datée), raccourci si la colonne est étroite (« Lun. 02/11 », « Lu »). En vue Semaine, un clic sur l'en-tête affiche ce jour seul.
  - En-tête d'un court : son **vrai nom**, abrégé si la colonne est étroite (« Terre battue 1 » → « TB1 », « Central » → « Cent. », « Court 2 » → « C2 »), précédé d'une icône **soleil** (extérieur) ou **maison** (couvert) ; nom complet et nature en bulle. La légende « couvert · extérieur » est dans la barre des jours.
- **Vue Semaine / Jour** : la vue Semaine dessine tous les jours affichés ; la vue Jour un seul, avec des courts plus larges (88 px au moins) pour que le nom d'un groupe tienne sur une carte d'une heure. La vue est retrouvée en revenant sur l'écran (par saison, le temps de la session) ; « Jour » depuis la vue Semaine rouvre le dernier jour vu, sinon aujourd'hui s'il est dans la semaine précise affichée, sinon le premier jour. Activé au clavier, l'en-tête d'un jour passe le focus à la pastille de ce jour. Un cours sélectionné qui n'est plus dessiné (autre jour) n'est plus sélectionné : Suppr ne supprime jamais un cours invisible.
- **Barre des jours**, au-dessus de la grille : en semaine datée, la navigation des semaines (§4.2) en tête, séparée par un filet ; la bascule « Semaine / Jour » ; une pastille par jour avec son nombre de cours (séances annulées exclues) — le dimanche, s'il est affiché, est toujours atteignable ; en vue Jour, les flèches jour précédent / suivant (en boucle) ; la légende des courts ; le bouton « Replier le panneau » / « Afficher le panneau ».
- Chaque cours est un bloc coloré à la **couleur du moniteur** affichant : nom du groupe, horaire, initiales/nom du moniteur, effectif (`inscrits/max`, ou « 3 élèves » pour un groupe sans maximum, §3.4). Le nom passe sur deux lignes si la carte est assez haute (une heure et demie ou plus).
- **Fiche du cours au survol**, à la place de l'infobulle native : nom complet du groupe, jour et horaire, court, moniteur, effectif, état de la séance, note et avertissements (en rouge), liseré à la couleur du moniteur. Elle apparaît après un court délai (~400 ms), à côté du cours, sans rien déplacer ; elle disparaît au clic, au défilement, à la sortie du cours ou à Échap, et ne s'affiche pas pendant un glisser. Les lecteurs d'écran ont le même détail : le nom du cours (groupe, jour et horaire, court, moniteur, état, nombre d'avertissements) et sa description (lignes de la fiche et texte des avertissements).
- Défilement horizontal si la largeur de la fenêtre ne suffit pas (vue Semaine, ou vue Jour avec beaucoup de courts) ; en-têtes et axe horaire figés.
- **Une seule barre d'outils**, sur une ligne : sur le Planning, la barre haute de l'application (fil d'Ariane, saison) est masquée ; le titre « Planning » est réservé aux lecteurs d'écran. Dans l'ordre : sélecteur de mode (§4.2), « + Nouveau cours » (avec son libellé) — ou, en saison terminée, la pastille « Consultation seulement » (raison en bulle) —, Annuler, Rétablir et PDF en icônes avec leur bulle, menu « Filtres » (§4.3), légende des moniteurs (§4.3), sélecteur de saison compact (nom seul, saison complète en bulle). Quand la barre est étroite (moins de 50rem, par exemple à 960 px avec le menu déplié), « Filtres » se réduit à son icône et à son compteur, la saison à son nom, les boutons se resserrent. Le menu « Filtres » reste dans la zone de contenu (décalé vers la gauche, rétréci si besoin).
- **Panneau latéral repliable** (bouton de la barre des jours) : replié, il disparaît entièrement, sans rail, et la grille prend sa place. Il se rouvre de lui-même, le temps d'un cours ouvert ou créé (clic, sélection sur la grille, « Nouveau cours », Ctrl/⌘ N, avertissement) ; « Replier le panneau » ferme alors ce cours (sous la garde du panneau). Le choix vaut pour la session.
- **Menu de l'application réductible aux icônes** (bouton « Réduire le menu » / « Déplier le menu » en bas du menu), pour toute l'application : libellés en bulle au survol, toujours annoncés. Choix mémorisé sur le poste (préférence locale).

### 4.2 Navigation et modes

- Sélecteur de mode « Planning habituel » / « Une semaine précise », toujours visible dans la barre d'outils.
- Bandeau de couleur distinct, sur une **seule ligne fine à hauteur fixe** : nom du mode ou de la semaine et phrase de portée (tronquée si besoin) ; les informations ponctuelles (versions de cours masquées, moniteur dont les indisponibilités sont hachurées) y sont des pastilles courtes, détail en bulle ; rien ne bouge en dessous au survol d'un cours :
  - **Semaine type** : édition des cours récurrents de la saison.
  - **Semaine du JJ/MM/AAAA** : vue d'une semaine datée (occurrences + exceptions), navigation semaine précédente / suivante / aujourd'hui / sélecteur de date, **en tête de la barre des jours** (§4.1) ; le jour affiché en vue Jour est gardé d'une semaine à l'autre.
- En semaine datée : les occurrences annulées sont affichées grisées et barrées ; les remplacements portent un indicateur (icône) et la couleur du remplaçant ; les périodes de fermeture apparaissent comme une bande grisée « Fermé — Vacances de … ».

### 4.3 Filtres

- Filtrer par moniteur(s), court(s), groupe : les cours non concernés sont estompés. Les filtres sont dans un **menu déroulant « Filtres »** de la barre d'outils, dont le bouton affiche le nombre de filtres actifs ; le menu se ferme par Échap, un clic au-dehors ou un second clic. « Effacer les filtres » y est toujours présent, grisé avec sa raison (« Aucun filtre actif ») tant qu'aucun filtre n'est actif.
- Légende des moniteurs : pastilles réduites à la couleur et au prénom (sous 60rem de barre, comme à 960 px : un rond à la couleur du moniteur portant ses initiales, pour qu'un maximum reste visible sans défiler), toujours cliquables (§4.4) et glissables (§5.2), sur une ligne qui défile si la place manque ; nom complet et heures de la semaine affichée en bulle. Le total d'heures n'est plus dans la barre : il reste dans l'écran « Heures » (§10).

### 4.4 Affichage des disponibilités

- La grille reste épurée par défaut.
- Au **survol ou au déplacement d'un cours**, ou au **clic sur un moniteur de la légende**, les créneaux où ce moniteur est **indisponible** sont hachurés.
- Un seul moniteur est hachuré à la fois, par ordre de priorité : celui du cours glissé, celui choisi dans le panneau du cours ouvert, celui du cours survolé, celui épinglé dans la légende.
- **Ombrage des élèves (v1.2)** : pendant le **déplacement d'un cours** (souris ou clavier), ou pendant la **sélection d'un créneau** quand un groupe est choisi dans le filtre « Groupe » (§4.3), les créneaux où des élèves du groupe sont **indisponibles** sont ombrés, sur toute la largeur du jour. Au déplacement, la durée du cours est connue : l'ombrage indique, pour chaque heure de début possible (pas de 15 min), combien d'élèves un cours de cette durée commençant là gênerait ; il se lit au haut du fantôme. À la création, la durée n'est pas encore connue : l'ombrage indique combien d'élèves sont indisponibles à chaque moment de la journée (découpée aux bornes de leurs plages), sans tenir compte de la durée du futur cours. Même règle que le contrôle des élèves indisponibles (§7) : un élève sans plage est disponible partout. L'ombrage est un **aplat ambré sans motif**, distinct des hachures rayées du moniteur, et les deux s'affichent ensemble. Il fonce par paliers selon le nombre d'élèves indisponibles : 1, 2, 3 ou 4, 5 et plus. Une pastille « Zones ombrées : élèves de … » l'accompagne dans la barre du mode, seulement si une bande est visible. Les jours fermés ne sont pas ombrés. L'ombrage est calculé **une fois, au début du geste** (il ne dépend pas du pointeur) et disparaît à sa fin (relâché ou Échap). Rien n'est ombré au redimensionnement, au glisser d'une pastille de moniteur, ni quand aucun élève du groupe n'est gêné.

### 4.5 Guidage et mode d'emploi (v1.1)

Prototypes retenus (variantes C) : `.plan/ux-v1-1/prototypes/guidage-premiere-utilisation/` et `.plan/ux-v1-1/prototypes/mode-emploi-planning/`.

- **État des étapes** (domaine, `src/domain/guidance.ts`) : Saison, Courts, Moniteurs, Niveaux, Élèves, Groupes, puis premier cours (L32 : les élèves avant les groupes, ordre de travail du club ; L37 : l'étape Niveaux, les niveaux étant nécessaires à la composition), calculé à partir des comptes de la **saison affichée** (courts, moniteurs, groupes, élèves, cours du planning habituel et cours ponctuels) et des niveaux actifs, communs à toutes les saisons : avec les niveaux par défaut, l'étape Niveaux est faite d'emblée. Une étape est faite dès qu'elle compte au moins une fiche (l'étape Groupes dès un groupe, créé à la main ou par une composition validée) ; l'étape suivante est la première non faite. Rien n'est mémorisé ni masquable : l'état est relu à chaque changement de saison et après chaque écriture en base. Le guidage est **complet** au premier cours placé : pastilles et accueil disparaissent. Aucun guidage sur une saison terminée.
- **Pastilles d'étape** sur les onglets Saison, Courts, Moniteurs, Niveaux, Élèves, Groupes de « Le club » (dans cet ordre, puis Fermetures) : numéro d'ordre, coche une fois l'étape faite, étape suivante en couleur ; aucune sur Fermetures (facultatif). Le nom de l'onglet ne change pas : l'état (« Étape 2, faite », « Étape 3, la suivante ») est sa description accessible.
- **Accueil « Avant de construire le planning »**, à la place des états vides « Aucune saison » (Planning, onglets du club, Heures, Import/Export) et « Aucun court » (Planning) : une phrase sur le lien cours / court / moniteur / groupe, les six étapes du club dans l'ordre avec leur coche, **un seul bouton** vers l'étape suivante (« Définir vos niveaux » pour l'étape Niveaux), et « Les fermetures sont facultatives et peuvent attendre. ». Sur le Planning, il occupe la page tant qu'un court, un moniteur ou un groupe manque (ni les niveaux ni les élèves ne sont nécessaires pour placer un cours) ; ensuite, l'astuce « aucun cours placé » prend le relais jusqu'au premier cours.
- **Toast de première fois** : quand exactement une étape vient d'être faite dans la saison (ou que la première saison vient d'être créée, l'étape Niveaux déjà faite par les niveaux par défaut ne comptant pas), la suite « Étape suivante : Courts » (écran de l'étape suivante) est proposée au toast commun, selon des règles pures (`src/components/feedback/suggestion.ts`) : la confirmation de l'écran affichée depuis moins de 1,5 s et sans action (« Saison « 2026-2027 » créée », « Léa Martin ajouté(e) »…) la reçoit ; sans toast affiché, elle attend 1,5 s la confirmation de l'écran pour y figurer dès l'affichage, puis s'affiche seule (« Premier court ajouté », « Premier moniteur ajouté »…) ; un toast qui a déjà son action (« Ajouter des élèves » après la création d'un groupe) ou une erreur la garde, et la suite s'affiche après lui, à la fin de son délai ou après son action (dans les 10 s), pas s'il est fermé exprès. Un toast portant la suite reste 8 s (en pause au survol et au focus) ; le fermer ou suivre la suite la retire. Rien n'est proposé pendant qu'une fenêtre modale est ouverte (« Enregistrer et ajouter un autre »), et la suite affichée disparaît à l'ouverture d'une fenêtre, pour ne jamais quitter une saisie. Rien n'est annoncé quand plusieurs étapes sont faites d'un coup (sauvegarde restaurée, duplication de saison), au changement de saison affichée (nouvelle saison vierge comprise), ni pour le premier cours (le guidage disparaît) ; un import d'élèves seul fait l'étape Élèves et est annoncé (« Étape suivante : Groupes » une fois courts et moniteurs saisis). Si les comptes ne peuvent être lus, l'état précédent est gardé, et sans état connu le guidage s'éteint.
- **Mode d'emploi du planning**, en tête du panneau latéral (au-dessus des Avertissements), à la place de l'ancien aide-mémoire :
  - une **astuce** d'une phrase, de hauteur réservée (les Avertissements ne bougent pas), selon la situation : aucun cours placé (ni cours du planning habituel ni cours ponctuel) (« Commencez par + Nouveau cours en haut : jour, heure, court, groupe et moniteur, puis Créer le cours. ») ; un cours sélectionné (glisser pour déplacer, tirer le bas pour la durée, Suppr/⌫ le supprime, Ctrl/⌘ Z annule) ; sinon (« Cliquez un cours pour le modifier », avec la portée du Planning habituel ou d'Une semaine précise). En saison terminée : consultation seulement ;
  - un bouton bien visible « Tout le mode d'emploi » / « Masquer le mode d'emploi » (icône livre, chevron, bordure), **replié à chaque ouverture du planning** ;
  - le texte complet : **Les bases** (numérotées : « + Nouveau cours », cliquer un cours pour le modifier ou le supprimer, Planning habituel contre Une semaine précise, bouton Annuler), puis **Pour aller plus vite** (glisser pour créer, déplacer, tirer le bas, Alt/⌥ + glisser, pastille d'un moniteur, survol et zones rayées, Ctrl/⌘ N, Suppr/⌫, Ctrl/⌘ Z et Ctrl/⌘ ⇧ Z, « Échap annule le déplacement en cours », ← → dans une semaine précise) ;
  - touches selon le système (§11.5) ; pour créer un cours, **seul Ctrl/⌘ N** est annoncé (B4).

## 5. Création et édition des cours

### 5.1 Création

Deux points d'entrée ouvrant le **même panneau latéral** d'édition :

1. **Sélection à la souris sur la grille** : cliquer-glisser verticalement dans la sous-colonne d'un court. Jour, heure de début, durée et court sont pré-remplis ; le groupe aussi quand un groupe est choisi dans le filtre « Groupe ». La sélection est alors ombrée pour ses élèves (§4.4), et l'infobulle de la sélection montre en temps réel les avertissements de ce groupe sur le créneau (§7), dont « N élève(s) hors disponibilités ».
2. **Bouton « Nouveau cours »** : panneau vide.

Le panneau contient : groupe (liste avec recherche + création rapide d'un groupe), moniteur, jour, heure de début, durée, court, note. La liste des moniteurs présente trois groupes, dans cet ordre :

1. **Disponibles** sur le créneau ;
2. **Occupés sur ce créneau** : un autre cours leur est déjà affecté sur tout ou partie du créneau, affiché sur la ligne (« Galaxie vert 17:00–18:00 ») ; le cours en cours d'édition n'est pas compté ;
3. **Indisponibles** : hors de leurs disponibilités ; s'ils ont aussi un cours sur le créneau, la ligne le mentionne.

Tous restent sélectionnables ; le conflit est signalé (§7). Les hachures (§4.4) ne couvrent que les créneaux hors disponibilités, pas les cours déjà affectés.

### 5.2 Glisser-déposer

- **Déplacer** un cours : change jour, heure et court (magnétisme au pas de 15 min).
- **Redimensionner** par le bord inférieur : change la durée.
- **Dupliquer** : glisser avec Alt/Option.
- **Changer de moniteur** : glisser la pastille d'un moniteur depuis la légende et la déposer sur un cours (ou via le panneau).
- Aperçu fantôme pendant le déplacement, avec affichage des avertissements en temps réel.

### 5.3 Annulation / rétablissement

- Annuler / rétablir **illimités** pendant la session (Ctrl/Cmd+Z, Ctrl/Cmd+Maj+Z), couvrant toutes les modifications du planning (création, déplacement, redimensionnement, suppression, changement de moniteur, exceptions).

### 5.4 Portée des modifications

- En mode **Semaine type** : la modification s'applique à toute la saison.
- En mode **Semaine datée** : la modification crée une **exception** pour cette seule semaine.
- Action **« Appliquer à partir de cette semaine »** (menu du cours en semaine datée) : clôt le cours d'origine à la veille de la semaine courante (date d'effet de fin) et crée une nouvelle version du cours avec les nouvelles valeurs, effective à partir de cette semaine.

### 5.5 Exceptions en semaine datée

Accessibles par clic droit / menu du cours :
- Modifier pour cette semaine (ou glisser-déposer directement).
- Annuler cette séance (motif obligatoire).
- Désigner un remplaçant.
- Créer un cours ponctuel (sélection sur la grille ou bouton « Nouveau cours » en mode semaine datée). C'est possible **y compris pendant une période de fermeture**, ce qui sert pour les **stages de vacances** : la bande « Fermé » reste visible en fond, et les cours ponctuels s'affichent par-dessus.
- **Dupliquer sur les jours suivants** (cours ponctuel) : copie le cours aux mêmes heure, court et moniteur sur les N jours suivants (ex. stage du lundi au vendredi), en sautant les jours non affichés.
- Rétablir l'occurrence d'origine (supprime l'exception).

## 6. Couleurs

- Palette prédéfinie d'environ **16 couleurs** nettement distinctes, toutes lisibles avec un texte blanc (contraste ≥ 4,5:1).
- À la création d'un moniteur, attribution **automatique** de la première couleur non utilisée ; modifiable ensuite dans la palette.
- Les **initiales du moniteur** sont toujours affichées sur le cours (accessibilité daltoniens, impression noir et blanc).

## 7. Conflits et avertissements

Aucun conflit n'est bloquant : tout est autorisé mais **signalé** (bordure rouge + icône ⚠ sur le cours, détail dans la fiche du cours au survol et le panneau).

| Contrôle | Message type |
|---|---|
| Court déjà occupé sur tout ou partie du créneau | « Court 2 déjà occupé par Galaxie vert (14h00–15h30) » |
| Moniteur ayant déjà un cours sur le créneau | « Karim a déjà un cours à 17h00 » |
| Moniteur hors de ses disponibilités (récurrentes ou datées) | « Hors disponibilités de Marc » |
| Élève inscrit dans deux cours simultanés | « 2 élèves ont un autre cours sur ce créneau » |
| Effectif du groupe supérieur au maximum (jamais pour un groupe sans maximum) | « 9 / 8 élèves » |
| Âge d'un élève hors tranche du groupe | « 1 élève hors tranche d'âge » |
| Plus de courts occupés en même temps que les « Courts réservés aux cours » de la saison (§3.1 ; contrôle absent si le réglage est vide). Courts distincts occupés au même instant, le cours compris : deux cours qui se suivent ne comptent pas ensemble, deux cours sur un même court comptent pour un court, séance annulée ignorée. Un avertissement sur chaque cours concerné | « 3 courts occupés en même temps (2 réservés aux cours) » |
| Élèves du groupe hors de leurs disponibilités (§3.5 ; un seul avertissement par cours, élèves sans plage jamais comptés ; cours du planning habituel et séances actives d'une semaine précise, modifiées et cours ponctuels compris, d'après leur jour de semaine ; séance annulée ignorée) | « 2 élèves hors disponibilités : Léa Martin, Tom Petit » (noms triés par nom puis prénom, partout où le message s'affiche : fiche du cours au survol, panneau « Avertissements », panneau du cours, infobulle du glisser, description accessible du cours) |
| Groupe hors tranche coché dans la fiche élève (ou date qui met hors tranche un groupe coché) | « Léa aura 11 ans, Galaxie vert est pour les 6–8 ans » |
| Niveau hors tranche choisi dans la fiche élève (ou date qui met hors tranche le niveau choisi ; §3.5 bis) | « Léa aura 11 ans, Baby tennis est pour les 3–4 ans » |
| Élève déjà inscrit dans la saison (même nom + prénom sans casse ni accents ; dates comparées si les deux sont connues) | « Un élève Martin Léa (né(e) le 03/05/2015, Galaxie vert) existe déjà » + « Ouvrir sa fiche » |
| Élève inscrit seulement dans une saison passée (information) | « Léa Martin était inscrit(e) en 2025-2026. » + « Reprendre ses coordonnées » |
| Initiales déjà prises par un moniteur de la saison | « JM est déjà utilisé par Jean Martin. Utiliser JMo ? » (proposition appliquée en un clic) |
| Nom de court déjà pris dans la saison (sans casse ni accents) | « Un court « Court 2 » existe déjà » |

Dans les fiches (élève, moniteur, court), ces messages s'affichent dans la zone de message réservée, sans déplacer les boutons. Ils ne bloquent jamais l'enregistrement : vrais homonymes, initiales ou noms volontairement identiques restent possibles.

Un panneau **« Avertissements »** liste tous les conflits de la semaine affichée, avec navigation vers le cours concerné.

## 7 bis. Propositions de créneaux (v1.3)

Pour un groupe, « Proposer des créneaux » calcule les créneaux du **planning habituel** (semaine type) qui conviennent le mieux à ses élèves. Le calcul ne crée rien : choisir une proposition ouvre « Nouveau cours » pré-rempli, que le responsable vérifie et enregistre lui-même (§5.1).

- **Points d'entrée** : bouton « Proposer des créneaux » de l'en-tête de la page du groupe (§8), et bouton du menu « Filtres » de la grille, grisé avec la raison « Choisissez d'abord un groupe » tant que le filtre « Groupe » n'en désigne pas un. Absent en consultation seule (saison terminée).
- **Données** : plages des élèves du groupe (§3.5) et des moniteurs actifs (§3.3), cours du planning habituel à sa date de référence (aujourd'hui, ramené dans la saison, comme sur la grille), courts actifs, jours affichés et amplitude de la saison, « Courts réservés aux cours » (§3.1).
- **Durée** : à l'ouverture, la durée payée par la plupart des élèves du groupe (§3.5) ; sans durée majoritaire (aucune renseignée, ou égalité), 1 h. La liste « Durée » de la fenêtre (30 min à 3 h, au pas de 15 min) la change ; les propositions sont recalculées aussitôt.
- **Recherche** : chaque jour affiché, chaque début au pas de 15 min tel que le cours tienne dans l'amplitude. Un créneau est écarté si :
  - aucun moniteur actif n'est disponible sur tout le créneau sans avoir déjà un cours qui le chevauche ;
  - aucun court actif n'est libre ;
  - le cours porterait les courts occupés en même temps au-delà des « Courts réservés aux cours » (même décompte que le contrôle du §7 : deux cours qui se suivent ne comptent pas ensemble) ;
  - aucun élève du groupe ne pourrait venir (groupe avec au moins un élève).
- **Élève indisponible** sur un créneau : hors de ses plages (un élève sans plage est disponible partout), ou déjà en cours sur ce créneau, avec ce groupe ou un autre.
- **Classement** : nombre d'élèves indisponibles croissant ; puis créneau prioritaire selon la catégorie majoritaire des élèves (catégorie renseignée, sinon proposée d'après la date de naissance, §3.5) : **Enfant** → mercredi et samedi ; **Adulte** → début à 18h ou plus tard (« le soir », constante du code) ; égalité ou aucune catégorie → pas de priorité ; puis heure de début la plus tôt, puis jour de la semaine. Une proposition par jour et heure, avec le premier moniteur puis le premier court libres dans l'ordre des référentiels ; **10 propositions au plus**.
- **Fenêtre « Proposer des créneaux »** (fenêtre commune) : description « Créneaux du planning habituel pour Mini tennis : … », liste « Durée » et son aide « À l'ouverture : la durée payée par la plupart des élèves, sinon 1 h. », ligne de priorité (« Groupe d'enfants : mercredi et samedi en priorité. », « Groupe d'adultes : le soir (à partir de 18h) en priorité. », place réservée), zone de messages, puis la liste numérotée : « 1. Mercredi 14:00–15:00 · Court 2 · Julie Test », et dessous « Tous les élèves disponibles » ou « 2 élèves indisponibles : Léa Martin, Tom Petit » (noms triés par nom puis prénom). « Fermer » (ou Échap) ne change rien.
- **Aucune proposition** : la zone de messages donne la raison principale :
  - « Aucun créneau ne convient : aucun moniteur disponible quand les élèves peuvent venir. Complétez les disponibilités des moniteurs. » ;
  - « Aucun créneau ne convient : les moniteurs disponibles quand les élèves peuvent venir ont déjà un cours. Déplacez un de ces cours, ou ajoutez des disponibilités à un autre moniteur. » ;
  - « Aucun créneau ne convient : aucune disponibilité commune, aucun élève n'est disponible sur les jours et heures du planning. » ;
  - « Aucun créneau ne convient : aucun court libre (courts occupés ou courts réservés aux cours atteints). »
- **Groupe sans plage** : si aucun élève du groupe n'a de plage, tous les créneaux leur conviennent ; la zone de messages l'indique (« Aucun élève du groupe n'a de disponibilités saisies : tous les créneaux leur conviennent, classés par priorité seulement. »).
- **Focus** : à l'ouverture, et dès la fin du chargement depuis la page du groupe, sur « Durée » ; à la fermeture, sur le bouton qui l'a ouverte (« Filtres » depuis la grille, le menu s'étant refermé). La fenêtre est ancrée en haut de l'écran : rien ne bouge quand la liste change de longueur.
- **Choix d'une proposition** : la fenêtre se ferme, le planning passe au planning habituel s'il montrait une semaine précise (depuis la page du groupe, on arrive sur le planning), et « Nouveau cours » s'ouvre pré-rempli (groupe, moniteur, jour, court, début, durée), focus sur le premier champ. Les avertissements du créneau (§7) s'y affichent comme pour toute saisie. Revenir au planning par l'historique ne rouvre pas la proposition.
- **Performance** : le calcul pour un groupe tient sous la seconde à la volumétrie cible (§11.5).

### Proposer pour les groupes sans cours (mode global, lot L29)

Pour tous les groupes sans cours à la fois, « Proposer pour les groupes sans cours » donne une première version du planning habituel, à accepter ligne par ligne.

- **Points d'entrée** : bouton « Proposer pour les groupes sans cours » de la barre de mode du planning habituel (à droite de « Vos changements valent pour toutes les semaines de la saison », comme « Périodes de fermeture » en semaine précise), absent en semaine précise et en consultation seule (saison terminée) ; et la navigation vers le planning avec le paramètre `proposer=groupes-sans-cours` (`#/planning?proposer=groupes-sans-cours`, aide `useOpenGroupsProposals` de `src/features/planning/navigation.ts`), qui servira à « Placer les cours » après la composition des groupes. Le paramètre est retiré de l'adresse une fois la fenêtre ouverte (revenir par l'historique ne la rouvre pas) ; en consultation seule, il est sans effet. Par la navigation, le planning passe au planning habituel s'il montrait une semaine précise. À l'ouverture, le panneau de cours se ferme (après « Abandonner les modifications ? » si sa saisie a changé) et le toast d'une commande antérieure aussi : depuis la fenêtre, « Annuler cette action » ne retire que les cours acceptés dans la fenêtre, dont les propositions ont été calculées sur le planning de l'ouverture.
- **Groupes traités** : les groupes actifs sans cours au planning habituel à sa date de référence, ceux qui portent « Aucun cours » dans la liste des groupes (§8), archivés exclus. Mêmes données que pour un groupe (référentiels, cours en vigueur, réglages de la saison).
- **Ordre** : du groupe le plus contraint au moins contraint. La contrainte est le nombre de créneaux possibles du groupe (toutes les propositions du calcul pour un groupe, sans le plafond de 10) sur le planning de départ ; à égalité, l'ordre alphabétique français des noms (« Élite » avant « Zumba »). Chaque groupe reçoit la meilleure proposition du calcul pour un groupe, à la durée payée par la plupart de ses élèves (sinon 1 h) ; elle occupe ensuite son court, son moniteur et ses élèves pour les groupes suivants (pas deux fois le même moniteur, le même court ni le même élève au même moment).
- **Groupe sans élève** : il n'est pas placé ; raison « Aucun élève dans le groupe : ajoutez ses élèves avant de placer son cours. ».
- **Fenêtre « Proposer pour les groupes sans cours »** (fenêtre commune, ancrée en haut) : description, zone de messages (« Tous les groupes ont un cours au planning habituel. » quand il n'y a rien à traiter ; la description rappelle que chaque proposition occupe son court, son moniteur et ses élèves pour les suivantes), puis le tableau « Propositions par groupe », dans l'ordre de traitement : Groupe, Créneau (« Mercredi 14:00–15:00 »), Court · Moniteur, Élèves (« Tous les élèves disponibles » ou « 1 élève indisponible : Noé Martin »), Décision. Le calcul est fait à l'ouverture et ne change plus tant que la fenêtre reste ouverte.
  - **« Accepter »** crée le cours au planning habituel, à partir du début de la saison, par une commande annulable (« Création du cours », §5.3) ; la ligne affiche « Cours créé » tant que le cours existe : annulé (« Annuler cette action » du toast, cliquable fenêtre ouverte, ou « Annuler ») ou non enregistré, la ligne redevient « Accepter ». **« Écarter »** ne crée rien ; la ligne affiche « Écartée ». Écarter une ligne ne libère pas son créneau pour les autres lignes : rouvrir la fenêtre recalcule les propositions des groupes restés sans cours. Les élèves d'une ligne écartée quittent les « Non placés ».
  - Noms accessibles « Accepter : Mini tennis », « Écarter : Mini tennis ». Focus à l'ouverture sur le premier « Accepter » ; après une décision, sur la ligne suivante encore à traiter, sinon sur « Fermer ».
  - **« Non placés »**, sous le tableau : les groupes sans élève (par nom), puis chaque groupe sans proposition, dans l'ordre de traitement, avec la raison principale du calcul pour un groupe (« Adultes — Aucun créneau ne convient : aucun moniteur disponible quand les élèves peuvent venir. … »), puis chaque élève indisponible sur la proposition de son groupe (« Noé Martin (Mini tennis) — indisponible sur le créneau proposé à son groupe. »).
  - « Fermer » (ou Échap) ferme la fenêtre ; les cours acceptés restent, et « Annuler » les retire un à un.
- **Performance** : le calcul pour les 60 groupes de la volumétrie cible (§11.5), tous sans cours, tient sous 200 ms (environ 50 ms mesurées) : il se fait à l'ouverture, sans état de chargement.

## 7 ter. Composition proposée des groupes (moteur)

Le moteur de composition **propose** des groupes pour les élèves sans groupe de la saison ; il ne crée rien. Fonction pure du domaine (`src/domain/composition.ts`), voisine du moteur du §7 bis, dont elle reprend le pas de 15 min, la disponibilité d'un élève sur un créneau, la catégorie proposée, l'âge au début de la saison et le créneau prioritaire. Le responsable relit et retouche la proposition dans la fenêtre « Composer les groupes » (§8), qui crée les groupes retenus.

- **Données** : les élèves sans groupe (niveau, durée payée, catégorie, date de naissance, plages), les niveaux et leur tranche d'âge, les moniteurs actifs et leurs plages, les jours affichés, l'amplitude, le début de la saison et la taille des groupes (enfants, adultes). Les cours, les courts et la limite de courts n'entrent pas en compte : ils relèvent du placement (§7 bis).
- **Critères impératifs** : un groupe proposé n'a qu'un niveau, qu'une durée payée et qu'une catégorie (renseignée, sinon proposée d'après la date de naissance) ; l'âge de chaque membre au début de la saison tombe dans la tranche du niveau quand elle est renseignée ; ses membres ont un **créneau commun** de la durée payée, au pas de 15 min, dans les jours affichés et l'amplitude, dans leurs plages et dans celles d'au moins un moniteur actif. Un élève ne reçoit qu'un groupe.
- **Taille visée** : celle de la saison pour la catégorie (4 enfants, 6 adultes par défaut), et au moins 2 : une taille de 1 vise 2 élèves. Un groupe est proposé dès 2 élèves (« Incomplet : 2 / 4 »).
- **Choix des groupes** : à chaque tour, le créneau qui réunit le plus d'élèves, plafonné à la taille visée ; à effectif égal, celui qui sert l'élève qui a le moins de créneaux possibles ; puis les âges les plus proches ; puis le créneau prioritaire (mercredi et samedi pour les enfants, début à 18h ou plus tard pour les adultes) ; puis le plus tôt dans la semaine. Sur un créneau trop demandé, les élèves les moins souples passent d'abord, puis les âges les plus proches. L'écart d'âge ne compte que les dates de naissance connues : un élève sans date (catégorie renseignée, niveau sans tranche) ne l'agrandit pas ; sur un créneau trop demandé, les élèves sans date passent donc avant ceux à date connue, puis viennent les dates connues les plus proches ; et un élève sans date compte pour le plus proche en âge.
- **Élèves sans plage** (disponibles partout) : ils ne comptent pas dans le choix des créneaux. Ils rejoignent d'abord, un chacun, les élèves restés seuls de leur niveau, durée et catégorie (le moins souple d'abord, à l'âge le plus proche, sur son créneau prioritaire le plus tôt), pour placer le plus d'élèves ; ils complètent ensuite les groupes non pleins (les moins remplis d'abord, à l'âge le plus proche), puis forment entre eux des groupes au premier créneau prioritaire. Ils portent la mention « disponibilités non renseignées ».
- **Nom proposé** : le libellé du niveau, « adultes » pour la catégorie Adulte, puis le créneau commun : « Mini tennis · mercredi 14:00 », « Initiation adultes · mardi 19:00 ». Le groupe proposé porte aussi la tranche de son niveau et sa taille visée.
- **Élèves non placés** : chacun reçoit la première raison qui s'applique, dans cet ordre :
  1. « Niveau non renseigné », « Durée payée non renseignée », « Catégorie non renseignée » (ni catégorie ni date de naissance), ou « Date de naissance non renseignée » quand le niveau a une tranche ;
  2. « Âge hors de la tranche du niveau » ;
  3. « Aucun créneau possible » : aucune plage de la durée dans les jours et l'amplitude, ou aucun moniteur disponible dans ses plages ;
  4. « Aucun autre élève compatible » : aucun autre élève de même niveau, durée et catégorie qui ait un créneau possible ;
  5. « Aucun créneau commun avec des élèves compatibles » ;
  6. « Seul élève restant » : les groupes possibles sont formés, et il reste seul.
- **Déterminisme** : les élèves sont traités et rendus triés par nom, prénom puis identifiant ; la même entrée donne la même sortie, quel que soit l'ordre reçu.
- **Performance** : la composition de 500 élèves sans groupe tient sous la seconde à la volumétrie cible (§11.5).

## 8. Gestion des référentiels

Écrans de liste + fiche (création, modification, suppression avec confirmation, recherche) pour : courts, moniteurs (dont disponibilités), groupes (dont composition), élèves, périodes de fermeture, saisons, niveaux.

Les onglets du club se suivent dans l'ordre Saison, Courts, Moniteurs, Niveaux, Élèves, Groupes, Fermetures (L32, L37). Les onglets Saison, Courts, Moniteurs, Niveaux, Élèves et Groupes portent la pastille d'étape du guidage de la première utilisation, et l'accueil « Avant de construire le planning » remplace l'état vide « Aucune saison » (§4.5).

- Composition d'un groupe : ajout d'élèves par recherche ou glisser-déposer depuis la liste des élèves ; affichage de l'effectif (« 3 / 8 », ou « 3 élèves » sans maximum, §3.4) et des alertes (âge, effectif, disponibilités, durée payée).
- **Proposer des créneaux** (v1.3) : l'en-tête de la fiche groupe porte le bouton « Proposer des créneaux » (absent en consultation seule), qui ouvre la fenêtre du §7 bis ; choisir une proposition mène au planning, sur « Nouveau cours » pré-rempli.
- Fiche groupe : « Élèves au maximum » est vide par défaut et peut le rester (§3.4). La liste des groupes affiche l'icône « Groupe trop plein » seulement quand un maximum est dépassé.
- **Composer les groupes** (lot L36, `.plan/composition-groupes/spec.md`, variante A du prototype) : la fenêtre qui présente la proposition du moteur (§7 ter) et crée les groupes retenus.
  - **Encart** : en tête de l'onglet Groupes, au-dessus de la recherche, « 9 élèves sans groupe. Kairos peut proposer des groupes d'après leur niveau, leur âge, leur durée et leurs disponibilités. » (« 1 élève sans groupe ») et le bouton « Composer les groupes ». Un élève est sans groupe s'il n'est inscrit dans aucun groupe de la saison, archivé compris. L'encart est absent quand tous les élèves ont un groupe, et en consultation seule (saison terminée). La composition peut être relancée à tout moment : elle ne prend que les élèves encore sans groupe.
  - **Données lues à l'ouverture** : les élèves sans groupe et leurs plages, les niveaux (archivés compris, ordre du référentiel) et leur tranche, les moniteurs actifs et leurs plages, les jours affichés, l'amplitude, le début de la saison et la taille des groupes, relus en base à chaque clic sur « Composer les groupes ». Le moteur n'est appelé qu'à ce moment : les retouches restent en mémoire dans la fenêtre.
  - **Fenêtre commune** « Composer les groupes » (garde de saisie, Échap, focus initial sur la première case « Créer ») ; description : « 5 groupes proposés pour 19 élèves sans groupe · 2 non placés », tenue à jour pendant les retouches (les groupes comptés sont ceux à créer, les élèves ceux qu'ils réunissent ; « · 5 élèves non retenus » compte les membres des groupes décochés, qui resteront sans groupe ; les non placés sont ceux de la section du bas ; ces deux parties sont omises à zéro, et « Aucun groupe proposé » s'affiche quand aucun groupe n'est à créer). Puis la phrase « Élèves sans groupe, regroupés par niveau, durée et catégorie, autour d'un créneau où tous sont disponibles. Décochez un groupe pour ne pas le créer. »
  - **Une carte par groupe proposé**, dans l'ordre du moteur : la case « Créer » (cochée par défaut ; nom accessible « Créer » suivi du nom du groupe) ; le nom, modifiable ; le nombre d'élèves, « 4 / 4 », « Incomplet : 3 / 4 » (badge ambre) ou « 5 / 4 · trop plein » (rouge, avec icône) ; la ligne « Mini tennis · 6–9 ans · 1h · créneau commun mercredi 14:00–15:00 » (niveau, tranche du niveau ou « Tous âges », durée, créneau indicatif), suivie de « · ne sera pas créé » pour un groupe décoché ; les membres, chacun avec son âge au début de la saison, la mention « disponibilités non renseignées » s'il n'a aucune plage, et la liste « Déplacer vers… ». Un groupe vidé de ses membres affiche « Aucun élève : le groupe ne sera pas créé. ».
  - **Noms proposés** : ceux du moteur (« Mini tennis · mercredi 14:00 », « Initiation adultes · mardi 19:00 ») ; un nom déjà porté par un groupe de la saison ou par un groupe proposé avant lui reçoit « (2) », « (3) »… (deux groupes au même créneau, ou une composition relancée). À la création, le nom d'un groupe à créer ne peut être ni vide (« Le nom du groupe est obligatoire. ») ni porté par un groupe de la saison (« Un groupe de la saison s'appelle déjà « … » : renommez celui-ci. ») ou par un autre groupe à créer (« Deux groupes portent le nom « … » : renommez l'un d'eux. »), casse et espaces de bord ignorés : le message s'affiche dans la zone de messages de la fenêtre, le champ est signalé et reçoit le focus, rien n'est écrit ; les messages suivent ensuite la saisie.
  - **« Déplacer vers… »** : une liste suivie du bouton « Déplacer ». Choisir dans la liste ne déplace rien (les flèches et les lettres d'une liste fermée en changent la valeur au clavier) : seul « Déplacer » applique le choix ; sans choix, il ramène le focus sur la liste. Le premier choix de la liste, « Déplacer vers… », n'agit pas ; viennent ensuite les autres groupes proposés, avec leur nombre d'élèves et leur taille visée (« Mini tennis · mercredi 14:00 (3 / 4) »), puis « Non placé » (pour un élève placé). Noms accessibles « Déplacer Léa Martin vers… » (liste) et « Déplacer Léa Martin » (bouton). Au clavier : Tab jusqu'à la liste, choix, Tab jusqu'à « Déplacer », Entrée. L'élève rejoint la fin de la liste choisie, les nombres d'élèves se mettent à jour, et le focus suit l'élève (sa liste « Déplacer vers… » à sa nouvelle place). Un groupe décoché reste une destination. Rien n'empêche de placer un élève d'un autre niveau, d'une autre durée ou d'une autre catégorie : c'est au responsable de juger les cas limites.
  - **« Élèves non placés (N) »** : section du bas (absente quand elle est vide), un élève par ligne avec son âge, la mention « disponibilités non renseignées » s'il y a lieu, sa raison (§7 ter, ou « Retiré à la main » pour un élève déplacé vers « Non placé ») et « Déplacer vers… » (les groupes proposés).
  - **Pied de la fenêtre** : la zone de messages réservée, « Annuler » (après « Abandonner les modifications ? » si la proposition a été retouchée, comme Échap et la croix) et « Créer N groupes » (« Créer 1 groupe »), qui compte les groupes cochés et non vides ; grisé à zéro et pendant l'écriture.
  - **Création** : « Créer N groupes » écrit en une seule transaction les groupes cochés et non vides, chacun avec son nom, son niveau, la tranche de son niveau, un maximum (« Élèves au maximum ») égal à sa taille visée, actif, sans moniteur ni cours, et l'inscription de ses membres. Un élève n'est inscrit que s'il est toujours sans groupe dans la saison : si l'un d'eux a été inscrit dans un groupe ou supprimé depuis l'ouverture (autre fenêtre, autre instance de Kairos), rien n'est écrit et le message est « Les groupes n'ont pas été créés : 1 élève a été inscrit dans un groupe ou supprimé depuis la proposition. Fermez la fenêtre et composez de nouveau. ». En cas d'échec, rien n'est écrit et le message « Les groupes n'ont pas été créés : … » s'affiche dans la zone de messages de la fenêtre, la proposition retouchée restant intacte. En cas de succès, la fenêtre se ferme, la liste et l'encart sont relus (l'encart disparaît s'il ne reste aucun élève sans groupe ; le focus passe alors à « Nouveau groupe »), et le toast « 5 groupes créés » (« 1 groupe créé ») porte l'action « Placer les cours », qui ouvre le planning habituel sur « Proposer pour les groupes sans cours » (§7 bis). Les groupes créés portent « Aucun cours » dans la liste.
- **Restitution de la liste des groupes** (L26) : à droite, le compteur « 5 groupes » (« 1 groupe »), ou « 3 sur 5 » quand la recherche ou le filtre écarte des groupes. À côté de la recherche, la liste « Niveau » (« Tous les niveaux » par défaut, puis les niveaux actifs dans l'ordre du référentiel, les niveaux archivés encore portés par un groupe, et « Sans niveau » s'il existe un groupe sans niveau) ne garde que les groupes de ce niveau ; recherche et niveau se combinent. Un choix qui n'est plus proposé (dernier groupe du niveau supprimé) revient à « Tous les niveaux ». Sous le filtre, le décompte par niveau de tous les groupes de la saison, quels que soient la recherche et le filtre : « Mini tennis 3 · Initiation 2 » (ordre du référentiel, « Sans niveau » en dernier, niveaux sans groupe omis). Un groupe sans cours au planning habituel à sa date de référence (aujourd'hui, ramené dans la saison, comme sur la grille) porte le badge « Aucun cours » à côté de son nom ; les cours ponctuels ne comptent pas. Groupes archivés compris partout. L'export Excel des groupes n'est pas modifié.
- **Disponibilités dans la composition** (§3.5) : un élève est compatible avec le groupe si chaque cours du groupe au planning habituel, à sa date de référence (aujourd'hui, ramené dans la saison, comme sur la grille), tient dans ses plages. Un élève sans plage, ou tout élève d'un groupe sans cours, est compatible.
  - Parmi les élèves trouvés par « Ajouter un élève », les compatibles passent en tête, l'ordre alphabétique étant gardé dans chaque catégorie.
  - Au plus 8 élèves sont proposés : le tri a lieu avant la coupe, un compatible loin dans l'alphabet reste donc proposé.
  - Un élève incompatible porte le badge « hors disponibilités ». Sa bulle d'aide nomme le ou les cours qui coincent (« Hors disponibilités : mercredi 14:00–15:00 »), repris dans le nom accessible de l'option. Sous son nom, une ligne toujours visible les répète (« Cours en cause : mercredi 14:00–15:00 »), pour qu'on les lise aussi en parcourant la liste au clavier. L'ajout reste possible, par clic, Entrée ou glisser.
  - Dans « Élèves du groupe », les membres incompatibles sont signalés dans la zone de messages réservée, à côté des alertes d'âge et d'effectif, sous la forme de l'avertissement du §7 : « 2 élèves hors disponibilités : Léa Martin, Tom Petit », noms triés par nom puis prénom.
- **Durée payée dans la composition** (v1.3, §3.5) : la durée de référence d'un groupe est celle de ses cours au planning habituel, à la même date de référence que les disponibilités. Un élève est « hors durée » si sa durée payée est renseignée et diffère de la durée d'au moins un cours du groupe. Un élève sans durée payée, ou tout élève d'un groupe sans cours, ne déclenche rien. Ce contrôle reste propre à la composition : il n'entre pas dans les conflits de la grille (§7).
  - Parmi les élèves trouvés par « Ajouter un élève », un élève hors durée porte le badge « durée différente », à côté de « hors disponibilités » s'il y a lieu. Sa bulle d'aide donne les deux durées (« Durée différente : 1h30 payée, cours de 1h »), reprise dans le nom accessible de l'option. Sous son nom, une ligne toujours visible les répète (« Durée payée : 1h30, cours de 1h »), pour qu'on les lise aussi en parcourant la liste au clavier. L'ordre des élèves proposés ne change pas (seules les disponibilités le règlent) ; l'ajout reste possible, par clic, Entrée ou glisser.
  - Dans « Élèves du groupe », les membres hors durée sont signalés dans la zone de messages réservée, après les membres hors disponibilités : « 2 élèves à durée différente des cours (1h) : Léa Martin (1h30), Tom Petit (1h30) », noms triés par nom puis prénom, chacun suivi de sa durée payée. Le membre peut rester dans le groupe (exception d'un élève qui part au bout d'une heure).
- **Pas de ligne de répartition** (lot L31) : la ligne « 2 filles, 1 garçon · 3 enfants » de la v1.3, sous « Élèves du groupe », est retirée avec le champ Sexe, place réservée comprise. La catégorie de chaque membre se lit dans la liste des élèves.
- **Fiche élève** (fenêtre commune à l'onglet Élèves et à la fiche groupe) : identité (dont les listes « Catégorie », sous laquelle on lit « Proposée d'après la date de naissance. », et « Durée payée », §3.5), responsable légal, groupes (tant que la saison n'a aucun groupe, la liste à cocher laisse place à la phrase « Aucun groupe pour l'instant : ils se composent depuis l'onglet Groupes, une fois les élèves saisis. », L32), puis la zone de messages (doublon, alerte d'âge, responsable légal : visible sans faire défiler la fiche), la section « Disponible chaque semaine » (§3.5) et les boutons. Les plages sont lues à l'ouverture de la fiche et enregistrées avec elle.
- **Liste des élèves et disponibilités** (L19) : une colonne « Disponibilités » indique « Renseignées » (au moins une plage) ou « Non renseignées ». À côté de la recherche, la liste « Groupe » (« Tous les groupes » par défaut) ne garde que les élèves d'un groupe, ou, avec « Sans groupe » (L26), ceux qui ne sont inscrits dans aucun groupe de la saison, et la case « Disponibilités non renseignées » que les élèves sans plage. Recherche, groupe et case se combinent (par exemple « Galaxie vert » et « non renseignées » pour traiter un groupe à la fois) ; le compteur indique alors « 2 sur 8 ».
- **Élèves incomplets** (L37, `.plan/eleves-incomplets/spec.md`) : la ligne d'un élève à qui manque une donnée nécessaire à la composition (date de naissance, durée payée, niveau, disponibilités) est teintée d'un rouge léger, son nom précédé d'une icône d'alerte ; au survol, la bulle d'aide dit ce qui manque, dans cet ordre (« À compléter : durée payée, niveau, disponibilités »), et le même texte est la description accessible du nom de l'élève. Rien n'est bloquant, et la composition garde ses règles (§7 ter).
- **Liste des élèves : catégorie et durée payée** (v1.3) : colonnes « Catégorie » et « Durée payée » (triables, « — » si non renseignée) ; à côté du filtre « Groupe », les listes « Catégorie » (Toutes, Enfant, Adulte, Non renseignée) et « Durée payée » (Toutes, 1h, 1h30, Non renseignée). Elles se combinent avec la recherche, le groupe et « Disponibilités non renseignées » : « Adulte » + « 1h30 » ne garde que les adultes en 1h30, avec le compteur « 2 sur 5 ».
- **Saisie des disponibilités en série** (L19) : le bouton « Saisir les disponibilités en série » de l'onglet Élèves (grisé si la liste est vide et pendant la lecture des plages qui précède l'ouverture, absent dans une saison terminée) ouvre la fenêtre « Saisie des disponibilités en série » sur la liste **telle qu'elle est filtrée et triée au lancement** ; la série ne change plus ensuite, même si la liste se met à jour.
  - Un élève à la fois : son nom, ses groupes (« Aucun groupe » sinon), la progression « Élève 4 / 23 », puis la section « Disponible chaque semaine » de la fiche (§3.5 : frise, « Effacer tous les horaires », défaire / refaire propres à l'élève affiché), pré-remplie avec les plages qu'il a déjà.
  - « Enregistrer et suivant » (raccourci ⌘ ↩ / Ctrl+Entrée) enregistre aussitôt les plages de l'élève, puis affiche le suivant ; si elles n'ont pas changé, rien n'est écrit et l'élève compte comme passé ; « Passer » n'enregistre rien ; « Terminer » (ou Échap, ou la croix) arrête la série. Ce qui a déjà été enregistré est gardé. Si les plages de l'élève affiché ont changé, « Passer » et « Terminer » demandent d'abord « Abandonner les modifications ? ». Pendant une écriture, les trois boutons sont grisés (avec la raison « Enregistrement en cours », le focus restant dans la fenêtre) et la fenêtre ne se ferme pas (Échap et la croix sont sans effet) : le bilan compte toujours l'élève en cours.
  - Après le dernier élève, la fenêtre se ferme sur le toast « Saisie en série terminée : 3 élèves enregistrés, 2 passés. » ; un arrêt en cours de route affiche « Saisie en série arrêtée : 1 élève enregistré. » (rien si aucun élève n'a été enregistré ni passé). La liste est relue après chaque enregistrement : les élèves saisis quittent le filtre « non renseignées ».
  - Clavier : le focus est sur le champ « Jour » de la saisie d'un horaire à l'ouverture et à chaque élève ; Tab mène aux trois actions ; à la fermeture, il revient au bouton qui a lancé la série. Le nom et la progression de chaque élève, le premier compris, sont annoncés au lecteur d'écran.
  - Une erreur d'écriture s'affiche dans la zone de messages de la fenêtre ; l'élève reste affiché avec sa saisie.
- **Saisie en volume** (v1.1) :
  - fiche élève : « Enregistrer et ajouter un autre » (en création) enregistre, confirme par un toast « Léa Martin ajouté(e) » et rouvre une fiche vide qui **garde les groupes cochés et le niveau** ; Entrée enregistre comme « Créer l'élève » ;
  - fiche groupe, champ « Ajouter un élève » : vidé après chaque ajout, focus conservé ; Entrée ajoute le résultat unique ou celui en surbrillance (↑/↓) ; sans résultat, « Créer « Léa Martin » » (ou Entrée) ouvre la fiche élève pré-remplie (premier mot : prénom, reste : nom), groupe coché et niveau proposé, puis revient à la fiche du groupe ;
  - liens « Importer ou coller une liste » sur l'onglet Élèves et sur la fiche groupe (§9.1) ;
  - création d'un groupe : on reste sur la liste ; toast « Groupe « Galaxie vert » créé » avec « Ajouter des élèves », qui ouvre la fiche, curseur dans le champ d'ajout ;
  - les contrôles de doublon et d'âge ci-dessous s'appliquent à tous ces chemins, champs pré-remplis compris.
- **Alerte d'âge dans la fiche élève** : l'âge est calculé au début de la saison (comme la fiche groupe et les conflits). La liste à cocher des groupes affiche la tranche de chacun (« Galaxie vert · 6–8 ans ») et une mention discrète « hors tranche » pour l'élève saisi ; l'ordre est inchangé et tous restent cochables. Sans date de naissance : tranches affichées, aucune mention. Cocher un groupe hors tranche, ou saisir une date qui met hors tranche un groupe coché, affiche l'avertissement du §7.
- **Doublons d'élève** : vérifiés dès que nom et prénom sont saisis, en création comme en modification, contre les élèves de toutes les saisons (fiche modifiée exclue). Doublon dans la saison : avertissement et lien « Ouvrir sa fiche », qui remplace la saisie par la fiche existante (après « Abandonner les modifications ? » si la saisie a changé). Doublon seulement dans une saison passée (en création) : « Reprendre ses coordonnées » pré-remplit téléphone, e-mail, naissance, responsable légal, niveau et classement depuis la saison la plus récente où l'élève figure, **jamais ses groupes**, ni sa catégorie (elle change avec l'âge : elle est de nouveau proposée d'après la date de naissance reprise) ni sa durée payée (elle change selon la saison).
- **Homonymes** : un élève désigné seul (résultats de recherche et ajout dans la fiche groupe) porte sa date de naissance et ses groupes dès qu'un homonyme existe dans la saison ; la confirmation de suppression d'un élève les donne toujours.
- Suppression d'un moniteur, d'un court ou d'un groupe utilisé par des cours : proposer l'archivage (inactif) plutôt que la suppression.

### 8.1 Saisons

- Création d'une saison vierge ou **par duplication** de la précédente (la fiche proposée reprend l'amplitude, les jours affichés, les courts réservés aux cours et la taille des groupes) : copie des courts, moniteurs (avec disponibilités récurrentes), groupes, élèves (avec leurs disponibilités, leur catégorie et leur durée payée) et semaine type ; **les exceptions, indisponibilités datées et fermetures ne sont pas copiées**.
- Les saisons passées restent consultables en **lecture seule**.
- **Suppression d'une saison** (lot L38), pour une saison créée par erreur : toute saison, en cours ou terminée, y compris la seule du club. Une saison terminée reste en lecture seule pour tout le reste ; avec l'effacement définitif d'un élève (§11.6), c'est l'une des deux exceptions au verrou.
  - Bouton « Supprimer la saison » (destructif) en bas de la fiche de la saison affichée, dans Le club > Saison, à l'écart des autres boutons ; présent aussi en consultation seule. Pour supprimer une saison terminée, on l'affiche d'abord depuis la liste des saisons.
  - Fenêtre « Supprimer la saison « 2026-2027 » ? » : récapitulatif chiffré de ce qui part, sans les lignes à zéro (« Seront supprimés : 4 courts, 6 moniteurs, 18 groupes, 112 élèves, 54 cours, 3 fermetures » ; les cours sont ceux du planning habituel, les changements d'une semaine précise ne sont pas comptés à part) ; « dont 9 inscrits dans aucune autre saison : leurs fiches seront perdues » (règle des doublons, §7 ; ligne absente si aucun) ; conséquence sur la saison en cours (« La saison « 2025-2026 » redeviendra la saison en cours, et modifiable. » si une saison terminée existe, « Le club n'aura plus de saison : il faudra en créer une. » pour la seule saison, rien pour une saison terminée) ; « Les niveaux du club sont conservés. Cette suppression est définitive. ».
  - Champ « Pour confirmer, tapez le nom de la saison » : « Supprimer définitivement » reste grisé tant que la saisie ne correspond pas au nom (espaces de début et de fin ignorés, casse respectée). « Annuler » ferme sans rien faire. Ni sauvegarde automatique, ni « Annuler cette action ».
  - Partent avec la saison : courts, moniteurs (disponibilités et indisponibilités datées comprises), groupes et leur composition, élèves (disponibilités comprises), planning habituel, changements d'une semaine précise et fermetures. Restent : les niveaux, les autres saisons et leurs fiches (un élève recopié garde sa fiche dans les autres saisons), les sauvegardes déjà faites.
  - Après : toast « Saison « 2026-2027 » supprimée ». Si c'était la saison en cours, la saison terminée la plus récente (date de début la plus tardive) repasse en cours, telle qu'elle était, dans la même transaction ; s'il n'y en a pas, l'accueil « Avant de construire le planning ». Une saison terminée supprimée ramène à la saison en cours ; après la seule saison, le focus va sur le titre de l'accueil. La pile Annuler / Rétablir des imports est vidée si la saison supprimée était la saison en cours (les imports ne visent qu'elle) ; celle du planning est recréée à chaque affichage du planning.

## 9. Import / export

### 9.1 Import d'élèves
- Formats : CSV (séparateur `;` ou `,`, encodage UTF-8 ou Windows-1252 détecté) et Excel (.xlsx).
- **Collage depuis un tableur** (v1.1) : l'étape 1 propose « Coller depuis Excel » à côté du choix du fichier. Le texte collé suit la lecture des fichiers texte (tabulations d'Excel, fins de ligne Windows / macOS / Linux, cellules multilignes entre guillemets, dont les lignes deviennent « , ») ; correspondance, aperçu et import annulable sont inchangés (libellé « Import de 3 élèves (tableau collé) »). **Sans ligne d'en-têtes** — aucune cellule de la première ligne ne ressemble à un en-tête connu —, la case « La première ligne contient des élèves » est cochée (modifiable) et les colonnes sont nommées « Colonne A », « Colonne B »…, avec une valeur d'exemple, à associer à l'étape suivante.
- Lancé depuis la fiche d'un groupe, l'import y inscrit les élèves si la liste n'a pas de colonne Groupe(s).
- Validation de la fiche élève (§3.5) : nom, prénom, et téléphone de l'élève **ou** du responsable légal (au moins une des deux colonnes associée) ; colonne Niveau vide : niveau du premier groupe affecté qui en a un.
- Assistant : choix du fichier (ou collage) → **correspondance colonnes / champs** → aperçu avec erreurs ligne par ligne → import.
- Détection des doublons (nom + prénom + date de naissance) : ignorer ou mettre à jour.
- **Catégorie, durée payée** (v1.3) : deux champs facultatifs de la correspondance, reconnus d'après l'en-tête (« Catégorie », « Enfant/Adulte » ; « Durée », « Durée payée », « Formule », « Durée du cours »). Une colonne « Sexe » ou « Genre » n'est plus reconnue (lot L31) : comme toute colonne inconnue, elle n'est associée à aucun champ, sans avertissement. Valeurs comparées sans casse, accents ni espaces : « Enfant », « Adulte » ; « 1h », « 1h00 », « 60 », « 60 min » → 1h ; « 1h30 », « 1 h 30 », « 1:30 », « 90 » → 1h30. Une autre valeur (« 2h ») donne un avertissement de ligne (« Durée payée inconnue « 2h » : laissée vide. »), comme un niveau inconnu : la ligne est importée, le champ reste vide. En mise à jour d'un doublon, une valeur reconnue remplace celle de la fiche ; une cellule vide ou inconnue la laisse.
- Tranche d'âge (§8) : l'aperçu marque « Hors tranche » les lignes dont un groupe affecté est hors de la tranche d'âge (âge au début de la saison), avec l'avertissement du §7, et les compte en tête ; l'import n'est pas bloqué.

### 9.2 Exports et impressions
- **PDF / impression de la vue semaine** (semaine type ou datée), A4 ou A3 paysage, couleurs + initiales.
- **PDF par moniteur** : planning personnel de la semaine (ou de la semaine type) avec cours, courts, groupes, effectifs.
- **Feuille d'appel par groupe** (PDF) : liste des élèves, téléphones, contact du responsable légal, colonnes de présence vierges. Lignes vierges jusqu'au maximum du groupe, au moins 2 ; sans maximum, 2 lignes et « 3 élèves » au lieu de « 3 élèves / 8 places ».
- **Export CSV / Excel** : cours, groupes, élèves, heures moniteurs.

## 10. Récapitulatif des heures

- Total des heures **par moniteur** pour la semaine affichée (dans la légende) et pour une **période choisie** (date début → date fin, raccourcis « mois en cours », « saison »).
- Calcul basé sur les occurrences réelles : périodes de fermeture et annulations exclues, remplacements attribués au remplaçant, cours ponctuels inclus.
- Détail consultable par moniteur ; export CSV.

## 11. Exigences non fonctionnelles

### 11.1 Plateformes et installation
- macOS (versions récentes, Apple Silicon), Windows 10/11, Linux (distributions courantes de type Ubuntu/Debian, Fedora).
- Installateurs natifs : `.dmg` (macOS), `.msi` ou `.exe` (Windows), `.AppImage` et `.deb` (Linux). Installation sans droits administrateur si possible.
- Binaires non signés en V1, avec une notice d'installation ; signature prévue en cas de diffusion plus large (voir §12.2).

### 11.2 Hors ligne
- Aucune connexion réseau, ni au démarrage ni en fonctionnement (pas de télémétrie, de polices ou de ressources distantes, ni de vérification de mise à jour).
- Mises à jour : par installation manuelle d'une nouvelle version, avec **migration automatique** du schéma de données.

### 11.3 Stockage et sauvegarde
- Données stockées dans une base locale unique (SQLite, voir §12) dans le dossier de données utilisateur de l'OS.
- **Sauvegarde automatique horodatée à chaque fermeture** ; conservation des 30 dernières.
- **Sauvegarde automatique avant migration** (v1.1) : au démarrage d'une nouvelle version, une base existante dont le schéma doit évoluer est d'abord copiée (motif « Avant mise à jour ») ; une base neuve ou déjà à jour ne l'est pas. Si la copie échoue, **rien n'est migré** : la base reste intacte, l'écran d'ouverture affiche « Impossible de sauvegarder avant la mise à jour : » suivi de la cause, avec « Réessayer » (nouvel essai complet, aussi au prochain démarrage).
- Bouton **« Exporter une sauvegarde »** (fichier unique, ex. vers une clé USB) et **« Restaurer une sauvegarde »** (avec confirmation et sauvegarde préalable de l'état courant).
- Enregistrement immédiat de chaque modification (pas de bouton « Enregistrer »).

### 11.4 Évolutivité
- UUID et horodatages sur tous les enregistrements (§3) pour permettre en V2 une synchronisation ou une consultation web par les moniteurs, sans refonte du modèle.

### 11.5 Performances et ergonomie
- Volumétrie cible : 10 courts, 20 moniteurs, 60 groupes, 500 élèves, 150 cours dans la semaine type.
- Affichage d'une semaine et retour visuel du glisser-déposer instantanés (< 100 ms perçus).
- Résolution minimale : 1366 × 768. Sur un écran plus petit en points (mise à l'échelle Windows, ex. 150 % sur 1920 × 1200), la fenêtre s'ouvre agrandie dans la zone utile, sans passer sous la barre des tâches. Thèmes clair et sombre suivant le réglage du système.
- Raccourcis clavier : Suppr (supprimer le cours sélectionné), Ctrl/Cmd+Z / Maj+Z, Ctrl/Cmd+N (nouveau cours), ← / → (semaine précédente / suivante), Ctrl/Cmd+P (imprimer). Les touches annoncées à l'écran suivent le système : ⌘, ⌥, ⇧, ⌫ sur macOS ; Ctrl, Alt, Maj, Suppr ailleurs. Aucun raccourci d'une seule lettre : pour créer un cours, seul Ctrl/⌘ N existe et est annoncé (bulle de « + Nouveau cours », mode d'emploi du §4.5 ; B4).
- **Rien ne bouge sous le curseur** (v1.1) :
  - les avertissements et l'erreur générale d'un formulaire s'affichent dans une **zone de message réservée** de deux lignes, toujours présente au-dessus des boutons (vide = blanc) ; l'erreur passe en tête, en rouge ; au-delà de deux messages, la dernière ligne devient « + N autres avertissements », dépliable au clic. Elle accueille aussi « Élève mineur… », les avertissements du créneau du panneau de cours et les alertes de la fiche groupe ;
  - une erreur sous un champ apparaît après validation et s'efface dès que le champ est modifié ;
  - les confirmations sont un **toast** commun en bas à droite : un seul à la fois, succès effacé après ~4 s (en pause au survol), erreur affichée jusqu'à sa fermeture, action facultative (« Annuler cette action ») ; région `aria-live`. Plus de message de succès en ligne ; la création d'une saison est confirmée par « Saison « 2026-2027 » créée », une fois la saison relue ;
  - les résultats de recherche de la fiche groupe s'affichent en liste superposée ;
  - un bouton grisé dit pourquoi : raison en petit texte à côté (place réservée) et en bulle, bouton toujours focalisable (« Ajouter la plage », enregistrement de l'aperçu PDF, semaines précédente / suivante, « Effacer les filtres ») ;
  - bulle d'aide commune : au survol après ~300 ms et au focus clavier, fermée par Échap.
- **Fenêtres (modales) et panneau de cours** (v1.1) :
  - à l'ouverture, le curseur est dans le premier champ ; sans champ, sur le bouton non destructif (« Annuler » d'une suppression). Le panneau de cours le fait à la création d'un cours ;
  - Échap en cascade : le premier Échap dans un champ date ou heure reste au sélecteur, le suivant s'adresse à la fenêtre ; dans le panneau de cours, Échap tapé dans un champ ne ferme pas le panneau ;
  - si la saisie diffère de son état à l'ouverture, toute fermeture (Échap, croix, Annuler ; pour le panneau de cours, aussi le choix d'un autre cours ou d'un autre créneau, ou le changement de semaine) demande « Abandonner les modifications ? » avec « Continuer la saisie » (par défaut) et « Abandonner » ; une saisie intacte se ferme sans question ;
  - chaque case à cocher est reliée explicitement à son libellé (annoncée par son libellé).

### 11.6 Données personnelles (RGPD)
- Données d'élèves (dont mineurs) stockées uniquement en local sur le poste du responsable.
- Fonctions de suppression définitive d'un élève et d'export de ses données. L'export contient, pour chaque saison, la catégorie et la durée payée de la fiche (« catégorie », « duréePayée » : libellés affichés, ou `null` ; plus de sexe depuis le lot L31), ses plages de disponibilité (« disponibilités » : jour, début, fin) ; la suppression définitive les efface avec lui. Les sauvegardes, copies de la base entière, les contiennent aussi.
- Recommandation : chiffrement du disque du poste (FileVault / BitLocker / LUKS) ; option de chiffrement des fichiers de sauvegarde exportés par mot de passe.

## 12. Choix technique

Développement : un développeur assisté par Claude Code, principalement en TypeScript.

### 12.1 Pile retenue

| Couche | Choix | Justification |
|---|---|---|
| Conteneur desktop | **Tauri 2** | Installateur d'environ 10 Mo, peu de mémoire, permissions fines (accès réseau interdit). Rust limité à la configuration et aux plugins officiels. |
| Interface | **React + Vite**, TypeScript strict | Écosystème le plus riche ; modèle Tauri par défaut. |
| Composants / style | **shadcn/ui** (Radix) + **Tailwind CSS** | Composants accessibles dont le code est intégré au projet ; thèmes clair et sombre. |
| Grille de planning | **Composant sur mesure** + **dnd-kit** | Maîtrise totale des gestes (sous-colonnes par court, Alt pour dupliquer, dépôt d'une pastille, hachures) ; dnd-kit apporte l'accessibilité clavier et le défilement automatique. Référence : `maquettes/drag-and-drop.html`. |
| État / annulation | **Zustand** + **commandes inversibles** | Saison ouverte chargée en mémoire ; chaque action = commande `apply` / `revert`, écrite en base dans une transaction ; pile d'annulation illimitée en mémoire. |
| Base de données | **SQLite** via `tauri-plugin-sql` | Fichier unique local, dans le dossier de données de l'application. |
| Accès aux données | **Drizzle ORM** (pilote `sqlite-proxy`) + **drizzle-kit** | Requêtes typées, migrations versionnées appliquées au démarrage (§11.2). |
| Règles métier | TypeScript pur (`src/domain/`) | Conflits, récurrences et exceptions, fermetures, calcul des heures : sans dépendance à React ni à Tauri, testables isolément. |
| Dates | **date-fns** (+ `@date-fns/tz`) | Fuseau Europe/Paris, semaines ISO, changements d'heure. |
| Formulaires / validation | **React Hook Form** + **Zod** | Schémas partagés entre formulaires, import et base. |
| PDF | **@react-pdf/renderer** | Rendu identique sur les trois OS, A4 ou A3 paysage, polices embarquées ; enregistrement via `tauri-plugin-dialog` et `tauri-plugin-fs`, ouverture dans le lecteur PDF du système pour imprimer. |
| Excel / CSV | **SheetJS CE** (installé depuis `cdn.sheetjs.com`, pas npm) + **PapaParse** | Lecture .xlsx/.xls/.ods et CSV (détection du séparateur et de l'encodage) ; exports. |
| Tests | **Vitest** (domaine, composants avec Testing Library) + **Playwright** | Tests de bout en bout sur le front servi par Vite, la base étant remplacée par **sql.js** (SQLite en mémoire). Les tests de bout en bout dans Tauri même ne sont pas disponibles sur macOS. |
| Outillage | **pnpm**, **Biome** (vérification et formatage) | Un seul projet, pas de monorepo. |
| Build / CI | **GitHub Actions** + `tauri-action` | Matrice macOS (Apple Silicon), Windows, Linux → `.dmg`, `.msi`, `.AppImage`, `.deb`. |

### 12.2 Contraintes d'implémentation

- **Hors ligne garanti** :
  - CSP Tauri restrictive (`default-src 'self'`, pas de `connect-src` externe) ;
  - aucune permission HTTP ;
  - pas de `tauri-plugin-updater` ;
  - polices et ressources embarquées dans l'application.
- **Sauvegardes** : copie cohérente de la base par `VACUUM INTO` vers un fichier horodaté à la fermeture et avant toute migration d'une base existante (§11.3, commande `backup_before_migration`, appelée par le front avant `migrate`). La restauration remplace le fichier après avoir sauvegardé l'état courant.
- **Abstraction de la base** : l'accès SQLite passe par une interface unique, avec une implémentation Tauri (`tauri-plugin-sql`) et une implémentation sql.js pour les tests. Cela prépare aussi une future version web.
- **Moteurs web** : WebKit (macOS), WebView2 (Windows) et WebKitGTK (Linux). Le glisser-déposer, les polices et l'impression sont à valider sur les trois en CI ou à la main avant chaque version.
- **Signature** : pas de signature en V1. La notice d'installation documente le contournement des alertes (macOS : clic droit puis « Ouvrir » ; Windows : « Informations complémentaires » puis « Exécuter quand même »). La signature (Apple Developer + Azure Trusted Signing) sera ajoutée en cas de diffusion plus large.

### 12.3 Organisation du code (indicative)

```
src/
  domain/        règles métier pures (conflits, occurrences, heures) + tests Vitest
  db/            schéma Drizzle, migrations, interface d'accès (Tauri / sql.js)
  store/         stores Zustand, commandes inversibles, pile d'annulation
  features/
    planning/    grille semaine, glisser-déposer, panneau cours
    referentiels/ courts, moniteurs, groupes, élèves, niveaux, saisons, fermetures
    import-export/ assistant d'import, exports CSV/Excel
    pdf/         documents @react-pdf
  components/ui/ composants shadcn
src-tauri/       configuration Tauri, capacités, icônes
e2e/             scénarios Playwright
```

## 13. Décisions complémentaires

- **Niveaux** : référentiel paramétrable (voir §3.4).
- **Un seul moniteur par cours** : pas de co-animation. Pour un groupe encadré par deux moniteurs, on crée deux cours sur deux courts.
- **Stages pendant les vacances** : gérés comme des cours ponctuels pendant une période de fermeture (voir §5.5). Pas de module de stage dédié.
- **Présences** : sur la feuille d'appel papier uniquement, sans saisie dans l'application en V1.
