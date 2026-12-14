import { Trash2 } from "lucide-react";
import { type KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useSeason } from "@/app/season";
import { useToast } from "@/components/feedback/Toast";
import { ErrorAlert, Field } from "@/components/form/Field";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDatabase } from "@/db/DatabaseProvider";
import { countSeasonDeletion } from "@/db/repositories/seasons";
import type { Season } from "@/db/schema";
import {
  confirmsSeasonName,
  deletionConsequence,
  deletionSummary,
  ownStudentsLine,
} from "@/domain/seasonDeletion";
import { WELCOME_FOCUS } from "@/features/guidance/GuidanceWelcome";
import { errorMessage, useLoader } from "@/hooks/useLoader";
import { removeSeason } from "./removeSeason";

/**
 * « Supprimer la saison » (§8.1) : en bas de la fiche de la saison affichée,
 * en cours comme terminée (seule action proposée sur la fiche d'une saison
 * terminée).
 * `onDeleted` reçoit la main une fois les saisons relues, s'il en reste.
 */
export function DeleteSeasonSection({
  season,
  onDeleted,
}: {
  season: Season;
  onDeleted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  // La fenêtre est démontée en se fermant (sans `close()` natif, qui rendrait le focus) :
  // le focus revient au bouton.
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <p className="text-muted-foreground text-sm">
        Supprime la saison et tout son contenu ; les niveaux du club sont conservés.
      </p>
      <Button
        ref={trigger}
        variant="outline"
        className="text-destructive"
        onClick={() => setOpen(true)}
      >
        <Trash2 aria-hidden />
        Supprimer la saison
      </Button>
      {open && (
        <DeleteSeasonDialog
          season={season}
          onClose={close}
          onHide={() => setOpen(false)}
          onDeleted={onDeleted}
        />
      )}
    </div>
  );
}

interface DeleteSeasonDialogProps {
  season: Season;
  /** Fermeture sans suppression (Annuler, Échap, croix) : focus rendu au bouton. */
  onClose: () => void;
  /** Fermeture après la suppression : le focus va où `onDeleted` ou l'accueil le placent. */
  onHide: () => void;
  onDeleted: () => void;
}

/**
 * Fenêtre de confirmation, montée à l'ouverture (saisie et comptes remis à
 * zéro). Récapitulatif, conséquence et avertissement forment la description
 * de la fenêtre ; les boutons sont dans son pied.
 */
function DeleteSeasonDialog({ season, onClose, onHide, onDeleted }: DeleteSeasonDialogProps) {
  const { db } = useDatabase();
  const { seasons, reload, selectSeason } = useSeason();
  const toast = useToast();
  const navigate = useNavigate();
  const load = useCallback(() => countSeasonDeletion(db, season.id), [db, season.id]);
  const { data: counts, error: loadError } = useLoader(load);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Garde synchrone : deux Entrée avant le rendu de `busy` ne suppriment qu'une fois. */
  const running = useRef(false);
  /** Fenêtre encore montée (Échap pendant la suppression la démonte). */
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const confirmed = confirmsSeasonName(typed, season.name);
  const consequence = deletionConsequence(season, seasons);
  const summary = counts ? deletionSummary(counts) : null;
  const own = counts ? ownStudentsLine(counts.ownStudents) : null;

  // La fenêtre s'ouvre une fois les comptes lus : la description annoncée avec le focus
  // initial (le champ) est déjà le récapitulatif.
  if (!counts && !loadError) return null;

  const remove = async () => {
    if (!confirmed || !counts || running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await removeSeason(db, season);
    } catch (e) {
      running.current = false;
      if (mounted.current) {
        setError(errorMessage(e));
        setBusy(false);
      }
      return;
    }
    const remaining = seasons.filter((s) => s.id !== season.id).length;
    onHide();
    selectSeason(null);
    await reload();
    toast.success(`Saison « ${season.name} » supprimée`);
    // Plus aucune saison : l'accueil « Avant de construire le planning », son titre au focus.
    if (remaining === 0) navigate("/planning", { state: { focus: WELCOME_FOCUS } });
    else onDeleted();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    void remove();
  };

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => !isOpen && onClose()}
      title={`Supprimer la saison « ${season.name} » ?`}
      className="max-w-xl"
      description={
        <div className="flex flex-col gap-3 text-foreground">
          <div data-testid="season-deletion-summary" className="flex flex-col gap-1">
            {!counts ? (
              <ErrorAlert>{errorMessage(loadError)}</ErrorAlert>
            ) : summary ? (
              <>
                <p>
                  Seront supprimés : <strong className="font-medium">{summary}</strong>
                </p>
                {own && <p>{own}</p>}
              </>
            ) : (
              <p>La saison ne contient aucune fiche.</p>
            )}
          </div>
          {consequence && <p>{consequence}</p>}
          <p className="font-medium">
            Les niveaux du club sont conservés. Cette suppression est définitive.
          </p>
        </div>
      }
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!confirmed || busy || !counts}
            onClick={() => void remove()}
          >
            <Trash2 aria-hidden />
            Supprimer définitivement
          </Button>
          {/*
            Place réservée sous les boutons, de hauteur fixe (deux lignes) : la fenêtre est
            centrée, un pied qui grandirait la ferait remonter et déplacerait les boutons.
          */}
          <div data-testid="season-deletion-error" className="h-16 basis-full overflow-y-auto">
            <ErrorAlert>{error}</ErrorAlert>
          </div>
        </>
      }
    >
      <Field label="Pour confirmer, tapez le nom de la saison">
        {(props) => (
          <Input
            {...props}
            value={typed}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={onKeyDown}
          />
        )}
      </Field>
    </Dialog>
  );
}
