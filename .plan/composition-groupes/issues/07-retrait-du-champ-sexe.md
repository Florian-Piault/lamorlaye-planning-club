# Retrait du champ Sexe

Type: grilling
Status: resolved
Blocked by: 02

## Question

Avec l'inventaire de [Inventaire du champ Sexe](02-inventaire-du-champ-sexe.md) en main : que devient la ligne de répartition du groupe (« 2 filles, 1 garçon · 3 enfants ») ; une colonne « Sexe » d'un fichier importé est-elle ignorée en silence ou signalée ; faut-il prévenir à la mise à jour que des valeurs saisies disparaissent ; les sauvegardes antérieures restaurées perdent-elles le champ par migration.

## Answer

Décidé le 05/12/2026 :

- **Base.** La nouvelle migration retire la colonne avec `ALTER TABLE students DROP COLUMN sex`. Elle est écrite à la main si drizzle-kit propose une reconstruction ; le snapshot et le journal sont alignés. Voir l'[Inventaire du champ Sexe](02-inventaire-du-champ-sexe.md).
- **Répartition du groupe.** La ligne sous « Élèves du groupe » (« 2 filles, 1 garçon · 3 enfants ») est **supprimée** en entier, place réservée comprise. On retire avec elle `compositionBreakdown` et son affichage dans `GroupPage.tsx`. La catégorie se lit dans la liste des élèves.
- **Import.** Le champ d'import « Sexe » et ses synonymes disparaissent. Une colonne « Sexe » ou « Genre » est traitée comme toute autre colonne non reconnue, sans message particulier.
- **Mise à jour.** Aucun message dans l'application : une ligne dans les notes de version suffit. La sauvegarde « Avant mise à jour » garde les valeurs déjà saisies.
- **Sauvegardes antérieures.** Une sauvegarde restaurée repasse par les migrations et perd le champ, ce qui est accepté. Le fichier de sauvegarde lui-même reste intact.
- **Ailleurs.** Le champ disparaît aussi de la fiche élève, de la validation, de l'export RGPD, de la reprise des coordonnées d'une saison passée, des tests (unitaires et e2e), de `docs/SPECS.md` et du glossaire. `CHANGELOG` 1.2.0 et `TRACABILITE-V1.3.md` restent historiques.
