import { useEffect, useId, useMemo, useRef, useState } from "react";
import { MessageZone } from "@/components/feedback/MessageZone";
import type { Message } from "@/components/feedback/messages";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Label, Select } from "@/components/ui/input";
import { formatDuration } from "@/domain/time";
import { cn } from "@/lib/utils";
import { SNAP_MINUTES } from "../grid/geometry";
import {
  initialProposalDuration,
  NO_PROPOSAL_MESSAGES,
  type ProposalChoice,
  type ProposalSource,
  priorityText,
  proposalSlotLabel,
  proposalsFor,
  UNCONSTRAINED_MESSAGE,
  unavailableSummary,
} from "../proposals";

/** Durées proposées dans la fenêtre : de 30 min à 3 h, au pas des cours. */
const DURATIONS = Array.from(
  { length: (180 - 30) / SNAP_MINUTES + 1 },
  (_, i) => 30 + i * SNAP_MINUTES,
);

interface ProposalsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  groupName: string;
  /** Données du calcul ; `null` pendant leur chargement. */
  source: ProposalSource | null;
  /** Proposition choisie : la fenêtre se ferme et « Nouveau cours » s'ouvre pré-rempli. */
  onChoose: (choice: ProposalChoice) => void;
}

/**
 * Fenêtre « Proposer des créneaux » (§7 bis) : durée modifiable (la durée payée
 * majoritaire du groupe à l'ouverture) et liste classée des créneaux du
 * planning habituel. Rien n'est créé ici : choisir une proposition ouvre « Nouveau
 * cours » pré-rempli.
 */
export function ProposalsDialog({
  open,
  onOpenChange,
  groupId,
  groupName,
  source,
  onChoose,
}: ProposalsDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Proposer des créneaux"
      description={`Créneaux du planning habituel pour ${groupName} : disponibilités des élèves et des moniteurs, courts libres et courts réservés aux cours.`}
      // Ancrée en haut : la fenêtre ne bouge pas quand la liste change de longueur.
      className="mt-[8vh] mb-auto max-w-xl"
      footer={
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Fermer
        </Button>
      }
    >
      {source ? (
        <ProposalList key={groupId} groupId={groupId} source={source} onChoose={onChoose} />
      ) : (
        <p className="text-muted-foreground text-sm">Chargement des disponibilités…</p>
      )}
    </Dialog>
  );
}

function ProposalList({
  groupId,
  source,
  onChoose,
}: {
  groupId: string;
  source: ProposalSource;
  onChoose: (choice: ProposalChoice) => void;
}) {
  const id = useId();
  // Focus sur « Durée » dès que la liste est prête, même ouverte pendant le
  // chargement (le focus initial de la fenêtre a alors pris « Fermer »).
  const durationRef = useRef<HTMLSelectElement>(null);
  useEffect(() => durationRef.current?.focus(), []);
  const [duration, setDuration] = useState(() => initialProposalDuration(source, groupId));
  const result = useMemo(
    () => proposalsFor(source, groupId, duration),
    [source, groupId, duration],
  );
  const courtNames = useMemo(
    () => new Map(source.refs.courts.map((c) => [c.id, c.name])),
    [source.refs.courts],
  );
  const instructorNames = useMemo(
    () => new Map(source.refs.instructors.map((i) => [i.id, `${i.firstName} ${i.lastName}`])),
    [source.refs.instructors],
  );
  const priority = priorityText(result.priority);
  const messages: Message[] = [
    ...(result.reason
      ? [{ kind: "warning" as const, text: NO_PROPOSAL_MESSAGES[result.reason] }]
      : []),
    ...(result.unconstrained ? [{ kind: "info" as const, text: UNCONSTRAINED_MESSAGE }] : []),
  ];
  const options = DURATIONS.includes(duration)
    ? DURATIONS
    : [...DURATIONS, duration].sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${id}-duration`}>Durée</Label>
          <Select
            ref={durationRef}
            id={`${id}-duration`}
            className="w-32"
            value={duration}
            aria-describedby={`${id}-duration-hint`}
            onChange={(e) => setDuration(Number(e.target.value))}
          >
            {options.map((m) => (
              <option key={m} value={m}>
                {formatDuration(m)}
              </option>
            ))}
          </Select>
        </div>
        <p id={`${id}-duration-hint`} className="pb-2 text-muted-foreground text-xs">
          À l'ouverture : la durée payée par la plupart des élèves, sinon 1 h.
        </p>
      </div>
      {/* Place réservée : la ligne de priorité ne décale pas la liste. */}
      <p data-testid="proposals-priority" className="min-h-5 text-sm">
        {priority}
      </p>
      <MessageZone label="Message des propositions" messages={messages} />
      {result.proposals.length > 0 && (
        <ol aria-label="Propositions" className="flex flex-col gap-1.5">
          {result.proposals.map((proposal, rank) => {
            const slot = proposalSlotLabel(proposal);
            const court = courtNames.get(proposal.courtId) ?? "Court";
            const instructor = instructorNames.get(proposal.instructorId) ?? "Moniteur";
            const summary = unavailableSummary(proposal.unavailable);
            return (
              <li key={`${proposal.weekday}-${proposal.start}`}>
                <button
                  type="button"
                  data-testid="proposal"
                  onClick={() =>
                    onChoose({
                      groupId,
                      weekday: proposal.weekday,
                      start: proposal.start,
                      durationMinutes: proposal.end - proposal.start,
                      courtId: proposal.courtId,
                      instructorId: proposal.instructorId,
                    })
                  }
                  className="flex w-full flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>
                    <span className="text-muted-foreground tabular-nums">{rank + 1}.</span>{" "}
                    <span className="font-medium">{slot}</span> · {court} · {instructor}
                  </span>
                  <span
                    className={cn(
                      "text-xs",
                      proposal.unavailable.length === 0
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-amber-800 dark:text-amber-300",
                    )}
                  >
                    {summary}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
