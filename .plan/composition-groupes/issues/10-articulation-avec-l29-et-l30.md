# Articulation avec L29 et L30

Type: grilling
Status: resolved
Blocked by: 09

## Question

Les lots non livrés de `.plan/retours-club/lots.md` (L29 « Propositions pour tous les groupes et non placés », L30 « Finitions ») sont-ils livrés avant ce chantier, fusionnés dans ses lots, ou remplacés par lui ? La composition liste déjà des élèves non placés (CA-4.2), ce que L29 visait aussi.

## Answer

Décidé le 05/12/2026 :

- **L29 est repris dans ce chantier.** Il devient le lot qui suit la composition. L'action « Placer les cours » du toast, après « Créer N groupes » ([Parcours de la proposition](09-parcours-de-la-proposition.md)), ouvre la fenêtre « Proposer pour les groupes sans cours » sur le planning habituel :
  - le moteur passe en mode global, du groupe le plus contraint au moins contraint, et réserve les courts et moniteurs retenus ;
  - chaque ligne s'accepte (« Accepter » crée le cours, commande annulable) ou s'écarte ;
  - une section « Non placés » donne la raison de chaque groupe.
- **Deux sortes de non-placés, qui coexistent** : ceux de la composition sont des **élèves** sans groupe, ceux de L29 des **groupes** sans créneau.
- Le contenu et les critères de L29 sont ceux de `.plan/retours-club/lots.md`. Le risque « pas sans le jeu réel du club » reste valable.
- **L30 est fusionné** dans le lot de finitions de ce chantier : `CHANGELOG`, `DEMARRAGE-RAPIDE`, traçabilité, recette, et verdict final par critère dans `.plan/retours-club/retours.md`.
- `.plan/retours-club/lots.md` renvoie désormais à ce chantier pour L29 et L30.
