# Ordre Élèves puis Groupes

Type: grilling
Status: resolved

## Question

Que change le passage d'un flux « groupes puis élèves » à « élèves puis groupes » ? À trancher : l'ordre des onglets du club, les étapes du guidage (`docs/SPECS.md` §4.5 : Saison, Courts, Moniteurs, Groupes, Élèves), le toast « Étape suivante », l'étape Groupes faite par une composition validée, et la place de la case « groupes » dans la fiche élève quand les groupes n'existent pas encore.

## Answer

Décidé le 05/12/2026 :

- **Ordre** : Saison, Courts, Moniteurs, **Élèves, Groupes**, puis Niveaux et Fermetures, qui restent sans pastille. Seuls les deux derniers onglets à pastille sont échangés. L'ordre des étapes du guidage (`src/domain/guidance.ts`) suit le même, et les éléments qui en dérivent avec lui : pastilles numérotées, accueil « Avant de construire le planning » et toast « Étape suivante ». L'accueil du Planning ne change pas : il occupe la page tant qu'un court, un moniteur ou un groupe manque.
- **Fiche élève sans groupe dans la saison** : à la place de la liste à cocher « Groupes », une phrase d'attente : « Aucun groupe pour l'instant : ils se composent depuis l'onglet Groupes, une fois les élèves saisis. » La liste revient dès qu'un groupe existe.
- **Étape Groupes** : faite dès qu'un groupe existe, comme aujourd'hui (au moins une fiche), qu'il ait été créé à la main ou par une composition validée.
- Le toast « Étape suivante : Groupes » mène à l'onglet Groupes. C'est le [Parcours de la proposition](09-parcours-de-la-proposition.md) qui y place l'entrée de la composition.
