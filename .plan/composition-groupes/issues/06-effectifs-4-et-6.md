# Effectifs 4 et 6

Type: grilling
Status: resolved

## Question

Comment appliquer les effectifs 4 (moins de 18 ans) et 6 (18 ans et plus) ? À trancher : taille cible de la composition seulement, ou aussi « Élèves au maximum » pré-rempli à la création d'un groupe (alors que le maximum est facultatif et vide par défaut depuis v1.3, `docs/SPECS.md` §3.4) ; critère de l'âge (catégorie Enfant / Adulte de l'élève, ou âge au début de la saison) ; constante du code ou réglage de la saison ; sort des groupes existants.

## Answer

Décidé le 05/12/2026 :

- **Portée.** La composition vise une taille de 4 ou de 6 élèves. Elle donne aussi ce nombre comme « Élèves au maximum » aux groupes qu'elle crée : en ajouter un de plus déclenche donc l'alerte « Groupe trop plein ». Un groupe créé à la main garde un maximum vide par défaut, comme depuis la v1.2.
- **Critère.** La taille dépend de la catégorie du paquet de composition : Enfant → 4, Adulte → 6. La catégorie est celle renseignée sur l'élève, sinon celle proposée d'après la date de naissance (moins de 18 ans au début de la saison = Enfant). C'est la même règle que pour la priorité des créneaux (`docs/SPECS.md` §7 bis).
- **Réglage.** Deux champs dans la fiche de la saison, « Taille des groupes : enfants 4, adultes 6 », recopiés à la duplication comme « Courts réservés aux cours ». Les saisons existantes reçoivent 4 et 6 à la mise à jour ; les champs restent modifiables (entiers de 1 à 99, obligatoires).
- **Groupes existants.** Ils ne changent pas.
