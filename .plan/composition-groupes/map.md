# Composition automatique des groupes

## Destination

Une spec UX (`spec.md`, par `/to-spec`) puis des lots (`lots.md`, par `/to-lots`) pour le retour client du 05/12/2026 : la composition des groupes proposée par le logiciel à partir des élèves (âge, niveau, durée, disponibilités), avec ses compléments (ordre Élèves puis Groupes, tranche d'âge par niveau, effectifs 4 / 6, retrait du champ Sexe).

## Notes

- **Retour client** (05/12/2026), en substance : inverser Élèves et Groupes ; composer automatiquement les groupes (adultes et enfants) d'après l'âge, les disponibilités et le niveau, sans le genre ; groupes de 4 pour les moins de 18 ans, de 6 pour les 18 ans et plus ; durée 1h / 1h30 sur l'élève ; niveaux Baby tennis, Mini tennis, Initiation, Perfectionnement, Entraînement (sans Galaxie) ; une tranche d'âge par niveau.
- **Déjà livré en v1.2.0** (02/12/2026) : les 5 niveaux (Galaxie archivés ou supprimés), la durée payée, la catégorie Enfant / Adulte, « Proposer des créneaux » pour un groupe (L28). Le club a testé une version antérieure à la 1.2 : ces points se règlent en lui faisant installer la 1.2.0.
- **Décidé au cadrage** (05/12/2026) :
  - la composition **propose** une répartition que le responsable retouche et enregistre ; rien n'est créé sans lui (même règle que `docs/SPECS.md` §1.2 et §7 bis) ;
  - effectifs : 4 élèves pour les moins de 18 ans, 6 pour les 18 ans et plus (le dernier message du club fait foi, contre sa réponse inverse du 28/11) ;
  - le champ Sexe est **supprimé** (base comprise) ;
  - l'inversion des onglets et la tranche d'âge par niveau font partie du chantier.
- **Données réelles du club** (document de saisie, planning) toujours pas reçues : on conçoit sur un jeu de test.
- Antécédents : `.plan/retours-club/` (retours.md, spec.md, lots.md ; L29 et L30 non livrés), `docs/SPECS.md` (§3.4, §3.5, §3.5 bis, §4.5, §7 bis, §8). Une migration qui recrée une table suit `0005_student_phone_optional.sql` (voir `CLAUDE.md`).
- Skills : `brainstorm` pour les tickets de discussion, `prototype` pour le parcours.

## Decisions so far

- [Inventaire du champ Sexe](issues/02-inventaire-du-champ-sexe.md) : `DROP COLUMN sex` possible (SQLite 3.46 / 3.49, aucun index ni déclencheur), sans recréer `students` ; environ 100 endroits dans 31 fichiers.
- [Ordre Élèves puis Groupes](issues/04-ordre-eleves-puis-groupes.md) : onglets et guidage Saison, Courts, Moniteurs, Élèves, Groupes ; phrase d'attente dans la fiche élève tant qu'aucun groupe n'existe ; étape Groupes faite dès un groupe.
- [Tranche d'âge des niveaux](issues/05-tranche-dage-des-niveaux.md) : âge min / max facultatifs sur le niveau, vides à la mise à jour ; pré-remplit la tranche du groupe ; niveau proposé d'après l'âge si un seul convient ; avertissement non bloquant dans la fiche élève.
- [Effectifs 4 et 6](issues/06-effectifs-4-et-6.md) : réglage de la saison (enfants 4, adultes 6) ; taille visée par la composition et maximum des groupes qu'elle crée, selon la catégorie ; groupes manuels et existants inchangés.
- [Retrait du champ Sexe](issues/07-retrait-du-champ-sexe.md) : `DROP COLUMN`, ligne de répartition du groupe supprimée, colonne importée ignorée comme une inconnue, notes de version seulement.
- [Règles de regroupement](issues/08-regles-de-regroupement.md) : élèves sans groupe, un groupe chacun ; niveau, durée, catégorie et tranche impératifs ; créneau commun avec au moins un moniteur, indicatif, sans cours créé ; groupes dès 2 élèves ; sans plage en dernier ; six raisons de non-placement.
- [Parcours de la proposition](issues/09-parcours-de-la-proposition.md) : encart « N élèves sans groupe » dans l'onglet Groupes, fenêtre de revue (un groupe par carte, « Déplacer vers… », non-placés en bas), noms « Niveau · jour heure », toast « Placer les cours » ; prototype archivé.
- [Articulation avec L29 et L30](issues/10-articulation-avec-l29-et-l30.md) : L29 repris comme lot suivant la composition (« Placer les cours » ouvre « Proposer pour les groupes sans cours ») ; L30 fusionné dans les finitions.

- [Algorithmes de composition](issues/03-algorithmes-de-composition.md) : paquets (niveau × durée × catégorie) puis glouton par créneau le plus dense, raisons de non-placement dans un ordre fixe ; `proposeSlots` en aval pour le moniteur et le court.

## Not yet specified

- **Import des disponibilités** depuis le document du club (CA-2.2, non importables aujourd'hui) : forme inconnue tant que le document n'est pas reçu.

## Out of scope

- Création des groupes sans validation du responsable (décidé au cadrage).
- Reconduction d'une composition d'une saison à l'autre : la duplication de saison existe, une nouvelle saison se recompose depuis ses élèves sans groupe (05/12/2026).
- Impression ou export de la composition proposée avant validation : les groupes créés s'exportent déjà avec la liste des groupes (05/12/2026).
