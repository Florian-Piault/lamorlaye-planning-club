# Parcours de la proposition

Type: prototype
Status: resolved
Blocked by: 04, 08

## Question

À quoi ressemble « composer les groupes » pour le responsable ? À montrer : point d'entrée, choix du périmètre, écran de revue des groupes proposés (niveau, tranche, durée, créneau commun, effectif) et des élèves non placés avec leur raison, retouches (déplacer un élève, scinder, écarter un groupe), validation qui crée les groupes (nom donné aux groupes, tranche d'âge héritée du niveau, libellés des six raisons de non-placement), et l'enchaînement vers « Proposer des créneaux ».

## Answer

Décidé le 05/12/2026 sur prototype : [composer-les-groupes](../prototypes/composer-les-groupes/README.md), dont la **variante A** est retenue.

- **Point d'entrée** : un encart en tête de l'onglet Groupes, « 21 élèves sans groupe. Kairos peut proposer des groupes d'après leur niveau, leur âge, leur durée et leurs disponibilités. », avec le bouton « Composer les groupes ». L'encart est absent quand tous les élèves ont un groupe, et en saison terminée.
- **Fenêtre de revue** (fenêtre commune : garde de saisie, Échap, focus) :
  - titre « Composer les groupes » ;
  - description « 5 groupes proposés pour 19 élèves sans groupe · 2 non placés » ;
  - une phrase sur la règle : « Élèves sans groupe, regroupés par niveau, durée et catégorie, autour d'un créneau où tous sont disponibles. Décochez un groupe pour ne pas le créer. »
- **Un groupe par carte** :
  - une case « créer », cochée par défaut ;
  - un nom modifiable ;
  - la ligne « niveau · tranche · durée · créneau commun » ;
  - l'effectif, « 4 / 4 » ou « Incomplet : 3 / 4 » ;
  - les membres, avec leur âge et la mention « disponibilités non renseignées » s'il y a lieu ;
  - pour chaque membre, une liste « Déplacer vers… » qui propose les autres groupes et « Non placé ». Un dépassement est signalé « trop plein ».
- **Non placés** : une section en bas de la fenêtre, qui donne pour chaque élève sa raison ([Règles de regroupement](08-regles-de-regroupement.md)) et le même « Déplacer vers… ».
- **Nom proposé** : « Niveau · jour heure » (« Mini tennis · mercredi 14:00 »). Pour une catégorie Adulte, le niveau est suivi de « adultes » (« Initiation adultes · mardi 19:00 »). Le nom reste modifiable avant création, et le créneau n'est qu'indicatif.
- **Validation** : le bouton « Créer N groupes » crée les groupes cochés et non vides en une seule écriture. Chaque groupe reçoit :
  - son niveau et ses membres ;
  - son maximum, égal à la taille visée ([Effectifs 4 et 6](06-effectifs-4-et-6.md)) ;
  - la tranche d'âge de son niveau ([Tranche d'âge des niveaux](05-tranche-dage-des-niveaux.md)).
- **Après la validation** : on reste sur la liste. Un toast annonce « 5 groupes créés » et propose l'action « Placer les cours ». Les groupes créés portent « Aucun cours ». La cible de « Placer les cours » est fixée par [Articulation avec L29 et L30](10-articulation-avec-l29-et-l30.md).
- **Écarté** : l'atelier plein écran (B), un nouveau type d'écran dont le glisser serait à rendre accessible au clavier, et le tableau élève par élève (C), où la forme des groupes se lit mal.
