import { TriangleAlert } from "lucide-react";
import { useId, useRef, useState } from "react";
import { MessageZone } from "@/components/feedback/MessageZone";
import { errorMessages, type Message } from "@/components/feedback/messages";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, useDirtyGuard, useGuardedCancel } from "@/components/ui/dialog";
import { Checkbox, Input, Select } from "@/components/ui/input";
import type { ComposedGroupInput } from "@/db/repositories/composition";
import { errorMessage } from "@/hooks/useLoader";
import { cn } from "@/lib/utils";
import {
  type CompositionDraft,
  composedGroupInputs,
  createLabel,
  DRAFT_REASON_LABELS,
  type DraftGroup,
  type DraftStudent,
  describeGroupLine,
  describeProposal,
  describeSize,
  groupsToCreate,
  moveStudent,
  moveTargets,
  NOT_PLACED,
  nameErrors,
  type ProposalView,
  renameGroup,
  toggleGroup,
} from "./composeDraft";

export const COMPOSE_TITLE = "Composer les groupes";

interface ComposeGroupsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Proposition du moteur : la fenêtre est remontée (clé) à chaque composition. */
  proposal: ProposalView;
  /** Écrit les groupes (une transaction) ; une erreur reste dans la fenêtre. */
  onCreate: (groups: ComposedGroupInput[]) => Promise<void>;
}

/**
 * Fenêtre « Composer les groupes » (§8, variante A du prototype) : un groupe
 * proposé par carte (case « créer », nom, niveau · tranche · durée · créneau
 * commun, nombre d'élèves, membres et « Déplacer vers… »), puis les élèves non
 * placés et leur raison. Les retouches restent en mémoire ; la garde de saisie
 * de la fenêtre commune s'arme dès la première.
 */
export function ComposeGroupsDialog({
  open,
  onOpenChange,
  proposal,
  onCreate,
}: ComposeGroupsDialogProps) {
  const [draft, setDraft] = useState(proposal.draft);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const toCreate = groupsToCreate(draft);
  const invalid = submitted ? nameErrors(draft, proposal.existingNames) : new Map<string, string>();
  const messages: Message[] = [
    ...errorMessages(error),
    ...[...new Set(invalid.values())].map((text) => ({ kind: "error" as const, text })),
  ];

  /** Après un nouveau rendu, le focus va à l'élément désigné de la fenêtre. */
  const focusLater = (selector: string) =>
    requestAnimationFrame(() => bodyRef.current?.querySelector<HTMLElement>(selector)?.focus());

  const update = (next: CompositionDraft) => {
    setDraft(next);
    setError(null);
  };

  const move = (studentId: string, to: string) => {
    update(moveStudent(draft, studentId, to));
    // Le focus suit l'élève à sa nouvelle place.
    focusLater(`[data-move="${CSS.escape(studentId)}"]`);
  };

  const create = async () => {
    setSubmitted(true);
    const errors = nameErrors(draft, proposal.existingNames);
    const [firstInvalid] = errors.keys();
    if (firstInvalid !== undefined) {
      focusLater(`[data-name="${CSS.escape(firstInvalid)}"]`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onCreate(composedGroupInputs(draft));
    } catch (e) {
      setError(`Les groupes n'ont pas été créés : ${errorMessage(e)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={COMPOSE_TITLE}
      description={describeProposal(draft)}
      // Ancrée en haut : la fenêtre ne bouge pas quand une carte change de hauteur.
      className="mt-[6vh] mb-auto max-w-3xl"
      footer={
        <>
          <MessageZone
            label="Messages"
            messages={messages}
            className="mr-auto min-w-0 basis-72 flex-1"
          />
          <CancelButton onCancel={() => onOpenChange(false)} />
          <Button onClick={create} disabled={toCreate.length === 0 || saving}>
            {createLabel(draft)}
          </Button>
        </>
      }
    >
      <DirtyGuard dirty={draft !== proposal.draft} />
      <div ref={bodyRef} className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">
          Élèves sans groupe, regroupés par niveau, durée et catégorie, autour d'un créneau où tous
          sont disponibles. Décochez un groupe pour ne pas le créer.
        </p>
        {draft.groups.map((group) => (
          <GroupCard
            key={group.key}
            group={group}
            draft={draft}
            students={proposal.students}
            invalid={invalid.has(group.key)}
            onToggle={() => update(toggleGroup(draft, group.key))}
            onRename={(name) => update(renameGroup(draft, group.key, name))}
            onMove={move}
          />
        ))}
        {draft.unplaced.length > 0 && (
          <UnplacedSection draft={draft} students={proposal.students} onMove={move} />
        )}
      </div>
    </Dialog>
  );
}

/** Arme la garde de saisie de la fenêtre (rendu dans son contenu). */
function DirtyGuard({ dirty }: { dirty: boolean }) {
  useDirtyGuard(dirty);
  return null;
}

/** « Annuler » : « Abandonner les modifications ? » après une retouche. */
function CancelButton({ onCancel }: { onCancel: () => void }) {
  const cancel = useGuardedCancel(onCancel);
  return (
    <Button type="button" variant="outline" onClick={cancel}>
      Annuler
    </Button>
  );
}

const groupLabel = (group: DraftGroup) => group.name.trim() || "Groupe sans nom";

function GroupCard({
  group,
  draft,
  students,
  invalid,
  onToggle,
  onRename,
  onMove,
}: {
  group: DraftGroup;
  draft: CompositionDraft;
  students: ReadonlyMap<string, DraftStudent>;
  invalid: boolean;
  onToggle: () => void;
  onRename: (name: string) => void;
  onMove: (studentId: string, to: string) => void;
}) {
  const label = groupLabel(group);
  const lineId = useId();
  return (
    <fieldset
      aria-label={label}
      aria-describedby={lineId}
      data-testid="proposed-group"
      data-kept={group.kept}
      className={cn("rounded-lg border p-3", !group.kept && "border-dashed bg-muted/40")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Checkbox
            label="Créer"
            aria-label={`Créer ${label}`}
            checked={group.kept}
            onChange={onToggle}
          />
          <Input
            aria-label="Nom du groupe"
            aria-invalid={invalid || undefined}
            data-name={group.key}
            value={group.name}
            onChange={(e) => onRename(e.target.value)}
            className="h-8 max-w-sm font-medium"
          />
        </div>
        <SizeLabel group={group} />
      </div>
      <p id={lineId} className="mt-1 text-muted-foreground text-xs">
        {describeGroupLine(group)}
        {!group.kept && " · ne sera pas créé"}
      </p>
      {group.members.length === 0 ? (
        <p className="mt-2 text-muted-foreground text-sm">
          Aucun élève : le groupe ne sera pas créé.
        </p>
      ) : (
        <ul aria-label={`Élèves de ${label}`} className="mt-2 flex flex-col gap-1 text-sm">
          {group.members.map((id) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-2">
              <StudentLine student={students.get(id)} />
              <MoveSelect
                draft={draft}
                student={students.get(id)}
                id={id}
                current={group.key}
                onMove={onMove}
              />
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

function SizeLabel({ group }: { group: DraftGroup }) {
  const { state, text } = describeSize(group);
  if (state === "over")
    return (
      <span
        className="inline-flex items-center gap-1 font-medium text-destructive text-sm"
        data-testid="group-size"
      >
        <TriangleAlert className="size-3.5" aria-hidden />
        {text}
      </span>
    );
  if (state === "incomplete")
    return (
      <Badge variant="warning" data-testid="group-size">
        {text}
      </Badge>
    );
  return (
    <span className="text-muted-foreground text-sm tabular-nums" data-testid="group-size">
      {text}
    </span>
  );
}

function StudentLine({ student }: { student: DraftStudent | undefined }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {student?.name ?? "Élève"}
      {student?.age !== null && student?.age !== undefined && (
        <span className="text-muted-foreground text-xs">{student.age} ans</span>
      )}
      {student?.noAvailabilities && <Badge variant="outline">disponibilités non renseignées</Badge>}
    </span>
  );
}

/** « Déplacer vers… » : les autres groupes proposés, et « Non placé ». */
function MoveSelect({
  draft,
  student,
  id,
  current,
  onMove,
}: {
  draft: CompositionDraft;
  student: DraftStudent | undefined;
  id: string;
  current: string;
  onMove: (studentId: string, to: string) => void;
}) {
  const targets = moveTargets(draft, current);
  const [target, setTarget] = useState("");
  const name = student?.name ?? "l'élève";
  const selectRef = useRef<HTMLSelectElement>(null);
  // Choisir ne déplace rien (WCAG 3.2.2 : les flèches et les lettres d'une
  // liste fermée en changent la valeur) : seul « Déplacer » applique le choix.
  const apply = () => {
    if (targets.some((t) => t.value === target)) onMove(id, target);
    else selectRef.current?.focus();
  };
  return (
    <span className="inline-flex items-center gap-1">
      <Select
        ref={selectRef}
        aria-label={`Déplacer ${name} vers…`}
        data-move={id}
        value={target}
        disabled={targets.length === 0}
        onChange={(e) => setTarget(e.target.value)}
        className="h-7 w-auto max-w-64 py-0 text-xs"
      >
        <option value="">Déplacer vers…</option>
        {targets.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </Select>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-7 px-2 text-xs"
        aria-label={`Déplacer ${name}`}
        disabled={targets.length === 0}
        onClick={apply}
      >
        Déplacer
      </Button>
    </span>
  );
}

function UnplacedSection({
  draft,
  students,
  onMove,
}: {
  draft: CompositionDraft;
  students: ReadonlyMap<string, DraftStudent>;
  onMove: (studentId: string, to: string) => void;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-500/40 dark:bg-amber-500/10"
    >
      <h3 id={headingId} className="font-medium text-sm">
        Élèves non placés ({draft.unplaced.length})
      </h3>
      <ul aria-label="Élèves non placés" className="mt-2 flex flex-col gap-2 text-sm">
        {draft.unplaced.map(({ studentId, reason }) => (
          <li key={studentId} className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex flex-col">
              <StudentLine student={students.get(studentId)} />
              <span className="text-muted-foreground text-xs" data-testid="unplaced-reason">
                {DRAFT_REASON_LABELS[reason]}
              </span>
            </span>
            <MoveSelect
              draft={draft}
              student={students.get(studentId)}
              id={studentId}
              current={NOT_PLACED}
              onMove={onMove}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
