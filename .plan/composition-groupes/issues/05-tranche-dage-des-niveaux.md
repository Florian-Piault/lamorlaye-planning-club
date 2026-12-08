# Tranche d'âge des niveaux

Type: grilling
Status: resolved

## Question

Comment porter une tranche d'âge sur un niveau ? À trancher : âge minimal et maximal sur le référentiel (`docs/SPECS.md` §3.5 bis) et leur saisie ; valeurs par défaut des 5 niveaux (réponse du club attendue, [Questions au club](01-questions-au-club.md)) ; lien avec la tranche d'âge du groupe (§3.4 : héritée, proposée, supprimée) et l'alerte « hors tranche » ; niveau proposé d'après l'âge dans la fiche élève ; âge calculé au début de la saison comme ailleurs.

## Answer

Décidé le 05/12/2026 :

- **Modèle.** Le niveau reçoit un âge minimal et un âge maximal, tous deux entiers et facultatifs. Ils se saisissent dans l'onglet Niveaux, sur le modèle de la tranche du groupe : « 6–8 ans », « 18 ans et plus ». Le référentiel reste commun à toutes les saisons. Sans tranche, un niveau n'impose aucune contrainte d'âge.
- **Valeurs à la mise à jour.** Les 5 niveaux restent sans tranche : le responsable les saisit à la réponse du club ([Questions au club](01-questions-au-club.md)). Rien n'est inventé.
- **Groupe.** Choisir un niveau pré-remplit la tranche du groupe tant qu'elle n'a pas été saisie, comme pour le niveau proposé. Cela vaut à la création comme au changement de niveau. La tranche du groupe reste modifiable et peut être plus étroite, par exemple « Initiation 6–8 ans ». L'alerte « hors tranche » reste celle du groupe.
- **Groupes existants.** Rien de rétroactif : ils gardent leur tranche, ou son absence.
- **Niveau proposé dans la fiche élève.** Le premier groupe coché reste prioritaire, comme aujourd'hui. Sans groupe coché, si l'âge au début de la saison ne tombe que dans la tranche d'un seul niveau actif, ce niveau est proposé. S'il en tombe dans plusieurs, ou si aucun niveau n'a de tranche, rien n'est proposé.
- **Alerte dans la fiche élève.** Si le niveau choisi a une tranche qui ne contient pas l'âge de l'élève au début de la saison, un avertissement non bloquant s'affiche dans la zone de messages : « Léa aura 11 ans, Baby tennis est pour les 3–4 ans ». La liste « Niveau » affiche la tranche de chaque niveau.
- **Composition.** Une tranche de niveau renseignée est un critère, au même titre que la catégorie et l'écart d'âge. Son poids reste à fixer dans les [Règles de regroupement](08-regles-de-regroupement.md).
