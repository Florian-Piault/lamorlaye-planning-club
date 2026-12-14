# Suppression d'une saison

Demande du club (décembre 2026) : pouvoir effacer une saison entière, surtout une saison **créée par erreur** (mauvaises dates, duplication ratée, saison d'essai). Décisions prises en atelier, questions et réponses en §6.

## 1. Ce qui est supprimé

- **Avec la saison** : ses courts, ses moniteurs (disponibilités et indisponibilités datées comprises), ses groupes et leur composition, ses élèves (disponibilités comprises), son planning habituel, les changements d'une semaine précise et ses fermetures.
- **Gardé** : les niveaux, qui sont communs au club ; les autres saisons et leurs propres fiches (un élève recopié d'une saison à l'autre garde sa fiche dans les autres saisons) ; les sauvegardes déjà faites.
- La suppression est **définitive** : pas d'« Annuler cette action », pas de sauvegarde automatique avant (choix du club). La fenêtre le dit.

## 2. Quelles saisons

- **Toutes** : la saison en cours comme une saison terminée, y compris la seule saison du club.
- Une saison terminée reste en lecture seule pour tout le reste : seule la suppression lui est permise.

## 3. Point d'entrée

- Bouton « Supprimer la saison » (style destructif) en bas de la fiche de la **saison affichée**, dans Le club > Saison, à l'écart des autres boutons. Pour supprimer une saison terminée, on l'affiche d'abord depuis la liste des saisons.
- Présent aussi en consultation seule : c'est la seule action proposée sur une saison terminée.

## 4. Fenêtre de confirmation

- Titre : « Supprimer la saison « 2026-2027 » ? »
- **Récapitulatif chiffré** de ce qui part, sans les lignes à zéro : « 4 courts, 6 moniteurs, 18 groupes, 112 élèves, 54 cours, 3 fermetures ». (« Cours » = cours du planning habituel ; les changements d'une semaine précise ne sont pas comptés à part.)
- **Élèves distingués** : « dont 9 inscrits dans aucune autre saison : leurs fiches seront perdues ». Même nom + prénom sans casse ni accents et même date de naissance si les deux sont connues, comme la détection des doublons (§7). Ligne absente si aucun.
- **Conséquence sur la saison en cours**, selon le cas :
  - saison en cours, une saison terminée existe : « La saison « 2025-2026 » redeviendra la saison en cours, et modifiable. » ;
  - saison en cours, seule saison : « Le club n'aura plus de saison : il faudra en créer une. » ;
  - saison terminée : rien.
- « Les niveaux du club sont conservés. Cette suppression est définitive. »
- **Nom à retaper** : champ « Pour confirmer, tapez le nom de la saison » ; le bouton « Supprimer définitivement » reste grisé tant que la saisie ne correspond pas au nom (espaces en début et fin ignorés, casse respectée). « Annuler » ferme sans rien faire.

## 5. Après la suppression

- Toast : « Saison « 2026-2027 » supprimée ».
- **Saison en cours supprimée** : la saison terminée la plus récente (date de début la plus tardive) **repasse en cours**, telle qu'elle était au moment où elle s'est terminée, dans la même transaction. S'il n'y en a pas, l'application affiche l'accueil « Avant de construire le planning ».
- **Saison terminée supprimée** : l'application revient à la saison en cours (ou à l'accueil s'il n'y en a plus).
- La pile Annuler / Rétablir de la saison supprimée est vidée.

## 6. Questions tranchées

| Question | Réponse |
|---|---|
| Pourquoi supprimer ? | Saison créée par erreur. |
| Quelles saisons ? | Toutes, en cours comme terminées. |
| Saison en cours supprimée, une saison terminée existe ? | La plus récente repasse en cours. |
| Filet de sécurité ? | Nom à retaper + récapitulatif chiffré. Ni sauvegarde automatique, ni annulation (définitive, confirmé). |
| Où ? | Fiche de la saison affichée. |
| Seule saison ? | Supprimable, retour à l'accueil. |
| Élèves ? | Distinguer ceux qui n'existent dans aucune autre saison. |

## 7. Notes techniques

- **Verrou des saisons terminées** (`0004_archived_seasons_read_only.sql`) : les déclencheurs refusent la suppression d'une saison terminée et de ses lignes, et le passage d'une saison terminée à « en cours ». Exception à ouvrir sur le modèle de `student_erasures` : une table `season_deletions` (identifiant de saison), remplie et vidée dans la transaction de suppression, consultée par chaque déclencheur `*_archived_delete` et par `seasons_archived_update` (passage `archived` → `active` seulement). Migration qui recrée ces déclencheurs, sans recréer de table.
- **Ordre de suppression** : les cours (`lessons`) et les changements d'une semaine précise (`lesson_exceptions`) pointent vers `courts`, `groups` et `instructors` en `ON DELETE RESTRICT`. Supprimer d'abord les changements d'une semaine précise, puis les cours de la saison, puis la saison (le reste part en cascade).
- **Une transaction** (`db.batch`) : marque `season_deletions`, suppressions, réactivation éventuelle de la précédente (après la suppression, pour respecter l'index « une seule saison en cours »), purge de `season_deletions`.
- **Comptes** : étendre `countSeasonContents` (fermetures, élèves propres à la saison).
