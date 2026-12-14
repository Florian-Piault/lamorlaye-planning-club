import type { Db } from "@/db";
import { deleteSeason } from "@/db/repositories/seasons";
import type { Season } from "@/db/schema";
import { importHistory as sessionImports } from "@/features/import-export/importHistory";

/**
 * Suppression d'une saison depuis sa fiche (§8.1) : la saison et tout son
 * contenu, puis la pile Annuler / Rétablir des imports si la saison supprimée
 * était la saison en cours (les imports ne visent qu'elle ; rétablir un import
 * écrirait dans une saison disparue). Celle du planning est recréée à chaque
 * affichage du planning.
 *
 * @returns la saison remise en cours, ou `null`.
 */
export async function removeSeason(
  db: Db,
  season: Pick<Season, "id" | "status">,
  imports: { reset: () => void } = sessionImports,
): Promise<Season | null> {
  const reactivated = await deleteSeason(db, season.id);
  if (season.status === "active") imports.reset();
  return reactivated;
}
