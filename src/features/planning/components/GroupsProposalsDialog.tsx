import { Check, X } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { MessageZone } from "@/components/feedback/MessageZone";
import type { Message } from "@/components/feedback/messages";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { GroupProposal } from "@/domain/globalProposals";
import { cn } from "@/lib/utils";
import {
  type ProposalChoice,
  type ProposalSource,
  proposalSlotLabel,
  proposalsForGroups,
  UNPLACED_GROUP_MESSAGES,
  unavailableSummary,
} from "../proposals";

/** Sort d'une ligne : en attente, acceptée (cours créé) ou écartée. */
type RowStatus = "pending" | "accepted" | "dismissed";

interface GroupsProposalsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: ProposalSource;
  groups: readonly { id: string; name: string; active: boolean }[];
  /** Crée le cours de la proposition (commande annulable) ; `false` en cas d'échec. */
  onAccept: (choice: ProposalChoice) => boolean;
}

export const GROUPS_PROPOSALS_TITLE = "Proposer pour les groupes sans cours";

/**
 * Fenêtre « Proposer pour les groupes sans cours » (§7 bis, mode global) : une
 * proposition par groupe sans cours du planning habituel, à accepter (le cours
 * est créé) ou écarter ligne par ligne, puis les non placés et leur raison.
 */
export function GroupsProposalsDialog({
  open,
  onOpenChange,
  source,
  groups,
  onAccept,
}: GroupsProposalsDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={GROUPS_PROPOSALS_TITLE}
      description="Une proposition par groupe sans cours au planning habituel, du groupe le plus contraint au moins contraint : chaque proposition occupe son court, son moniteur et ses élèves pour les suivantes. Rien n'est créé sans « Accepter »."
      // Ancrée en haut : la fenêtre ne bouge pas quand une ligne change.
      className="mt-[8vh] mb-auto max-w-4xl"
      footer={
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Fermer
        </Button>
      }
    >
      {/* Montée à chaque ouverture : le calcul est figé, accepter ne le relance pas. */}
      <GroupsProposals source={source} groups={groups} onAccept={onAccept} />
    </Dialog>
  );
}

function GroupsProposals({
  source,
  groups,
  onAccept,
}: Omit<GroupsProposalsDialogProps, "open" | "onOpenChange">) {
  const [result] = useState(() => proposalsForGroups(source, groups));
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set());
  // « Accepté » se lit dans le planning, pas dans la fenêtre : un cours retiré par
  // « Annuler cette action » (ou une écriture échouée) rend la ligne acceptable.
  const withLesson = useMemo(() => new Set(source.lessons.map((l) => l.groupId)), [source.lessons]);
  const tableRef = useRef<HTMLDivElement>(null);
  const unplacedId = useId();
  const names = useMemo(() => new Map(groups.map((g) => [g.id, g.name])), [groups]);
  const courtNames = useMemo(
    () => new Map(source.refs.courts.map((c) => [c.id, c.name])),
    [source.refs.courts],
  );
  const instructorNames = useMemo(
    () => new Map(source.refs.instructors.map((i) => [i.id, `${i.firstName} ${i.lastName}`])),
    [source.refs.instructors],
  );
  const nameOf = (groupId: string) => names.get(groupId) ?? "Groupe";
  const statusOf = (groupId: string): RowStatus =>
    withLesson.has(groupId) ? "accepted" : dismissed.has(groupId) ? "dismissed" : "pending";

  /** Le focus passe à la ligne suivante encore à traiter, sinon à « Fermer ». */
  const focusNext = (after: string) => {
    const index = result.placed.findIndex((p) => p.groupId === after);
    const next = [...result.placed.slice(index + 1), ...result.placed.slice(0, index)].find(
      (p) => p.groupId !== after && statusOf(p.groupId) === "pending",
    );
    requestAnimationFrame(() => {
      const dialog = tableRef.current?.closest("dialog");
      const target = next
        ? tableRef.current?.querySelector<HTMLElement>(
            `[data-accept="${CSS.escape(next.groupId)}"]`,
          )
        : dialog?.querySelector<HTMLElement>("[data-dialog-footer] button");
      target?.focus();
    });
  };

  const dismiss = (groupId: string) => {
    setDismissed((current) => new Set(current).add(groupId));
    focusNext(groupId);
  };

  const accept = ({ groupId, proposal }: GroupProposal) => {
    const created = onAccept({
      groupId,
      weekday: proposal.weekday,
      start: proposal.start,
      durationMinutes: proposal.end - proposal.start,
      courtId: proposal.courtId,
      instructorId: proposal.instructorId,
    });
    if (created) focusNext(groupId);
  };

  const nothingToDo =
    result.placed.length === 0 &&
    result.unplacedGroups.length === 0 &&
    result.unplacedStudents.length === 0;
  const messages: Message[] = nothingToDo
    ? [{ kind: "info", text: "Tous les groupes ont un cours au planning habituel." }]
    : [];
  // Une ligne écartée ne propose plus de créneau : ses élèves n'y sont plus « indisponibles ».
  const unplacedStudents = result.unplacedStudents.filter(
    (u) => statusOf(u.groupId) !== "dismissed",
  );
  const hasUnplaced = result.unplacedGroups.length > 0 || unplacedStudents.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <MessageZone label="Message des propositions" messages={messages} />
      {result.placed.length > 0 && (
        <div ref={tableRef}>
          <Table aria-label="Propositions par groupe">
            <TableHeader>
              <TableRow>
                <TableHead>Groupe</TableHead>
                <TableHead>Créneau</TableHead>
                <TableHead>Court · Moniteur</TableHead>
                <TableHead>Élèves</TableHead>
                <TableHead className="text-right">Décision</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.placed.map((row, index) => {
                const { groupId, proposal } = row;
                const name = nameOf(groupId);
                const status = statusOf(groupId);
                return (
                  <TableRow
                    key={groupId}
                    data-testid="group-proposal"
                    data-status={status}
                    className={cn(status === "dismissed" && "text-muted-foreground")}
                  >
                    <TableCell className="font-medium">{name}</TableCell>
                    <TableCell className="tabular-nums">{proposalSlotLabel(proposal)}</TableCell>
                    <TableCell>
                      {courtNames.get(proposal.courtId) ?? "Court"} ·{" "}
                      {instructorNames.get(proposal.instructorId) ?? "Moniteur"}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "whitespace-normal text-xs",
                        proposal.unavailable.length === 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-amber-800 dark:text-amber-300",
                      )}
                    >
                      {unavailableSummary(proposal.unavailable)}
                    </TableCell>
                    <TableCell className="text-right">
                      {status === "pending" ? (
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            data-accept={groupId}
                            data-autofocus={index === 0 || undefined}
                            aria-label={`Accepter : ${name}`}
                            onClick={() => accept(row)}
                          >
                            <Check aria-hidden />
                            Accepter
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label={`Écarter : ${name}`}
                            onClick={() => dismiss(groupId)}
                          >
                            <X aria-hidden />
                            Écarter
                          </Button>
                        </div>
                      ) : (
                        <span
                          className={cn(
                            // Hauteur des boutons (h-8) réservée : la ligne ne rapetisse pas après la décision.
                            "inline-flex h-8 items-center text-xs",
                            status === "accepted" && "text-emerald-700 dark:text-emerald-400",
                          )}
                        >
                          {status === "accepted" ? "Cours créé" : "Écartée"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {hasUnplaced && (
        <section aria-labelledby={unplacedId} className="flex flex-col gap-1">
          <h3 id={unplacedId} className="font-medium text-sm">
            Non placés
          </h3>
          <ul aria-label="Non placés" className="flex flex-col gap-1 text-sm">
            {result.unplacedGroups.map(({ groupId, reason }) => (
              <li key={`groupe:${groupId}`}>
                <span className="font-medium">{nameOf(groupId)}</span> —{" "}
                {UNPLACED_GROUP_MESSAGES[reason]}
              </li>
            ))}
            {unplacedStudents.map(({ groupId, student }) => (
              <li key={`élève:${groupId}:${student.id}`}>
                <span className="font-medium">
                  {student.firstName} {student.lastName}
                </span>{" "}
                ({nameOf(groupId)}) — indisponible sur le créneau proposé à son groupe.
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
