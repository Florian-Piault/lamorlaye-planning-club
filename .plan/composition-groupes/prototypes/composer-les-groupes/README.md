# Prototype : composer les groupes

Ticket : [Parcours de la proposition](../../issues/09-parcours-de-la-proposition.md).

## Question

À quoi ressemble « composer les groupes » pour le responsable ? Le parcours couvre le point d'entrée, la revue des groupes proposés et des élèves non placés avec leur raison, les retouches et la validation.

## Variantes

Les trois variantes sont montées dans l'onglet Groupes, derrière l'encart « N élèves sans groupe … Composer les groupes ». Les données sont fictives (règles du ticket [Règles de regroupement](../../issues/08-regles-de-regroupement.md)) et rien n'est écrit en base.

- **A. Fenêtre de revue** : fenêtre commune, un groupe par carte. Chaque carte porte une case « créer », un nom modifiable, la mention niveau · tranche · durée · créneau commun, l'effectif (« Incomplet : 3 / 4 ») et ses membres, chacun avec « Déplacer vers… ». Les non-placés et leur raison sont listés en bas.
- **B. Atelier plein écran** : une colonne par niveau, des cartes de groupe, un glisser-déposer des élèves et une colonne « Non placés » à droite.
- **C. Tableau élève par élève** : dans la page, une ligne par élève avec le groupe proposé en liste déroulante. Les non-placés sont en tête.

## Verdict

**Variante A** retenue (05/12/2026). Détail dans la réponse du ticket.

## Relancer

```bash
git apply .plan/composition-groupes/prototypes/composer-les-groupes/montage.patch
mkdir -p src/features/composition-prototype
cp .plan/composition-groupes/prototypes/composer-les-groupes/CompositionPrototype.tsx src/features/composition-prototype/
pnpm dev
```

Ouvrir http://localhost:1420/?variant=A, créer une saison (la base est en mémoire en navigateur), puis aller dans Le club › Groupes. On change de variante avec la barre rose en bas ou Alt+←/→.
