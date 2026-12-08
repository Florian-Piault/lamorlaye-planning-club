import { Plus, Sparkles, TriangleAlert, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useReadOnly, useViewedSeason } from "@/app/season";
import { EmptyRow, SearchInput, SortableHead } from "@/components/data/ListControls";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Label, Select } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDatabase } from "@/db/DatabaseProvider";
import {
  countStudentsWithoutGroup,
  createComposedGroups,
  loadCompositionInput,
} from "@/db/repositories/composition";
import {
  createGroup,
  deleteGroup,
  type GroupListItem,
  getGroupUsage,
  listGroups,
  listSeasonLessonPeriods,
  setGroupActive,
} from "@/db/repositories/groups";
import { listLevels } from "@/db/repositories/levels";
import { composeGroups } from "@/domain/composition";
import { todayInParis } from "@/domain/dates";
import { describeAgeRange, describeGroupSize } from "@/domain/groups";
import { filterAndSort } from "@/domain/search";
import { useListState } from "@/hooks/useListState";
import { errorMessage, useLoader } from "@/hooks/useLoader";
import { cn } from "@/lib/utils";
import { useOpenGroupsProposals } from "../../planning/navigation";
import { DeleteAction } from "../components/DeleteAction";
import { StatusBadge } from "../components/StatusBadge";
import { ComposeGroupsDialog } from "./ComposeGroupsDialog";
import {
  createdMessage,
  describeWithoutGroup,
  draftFromResult,
  type ProposalView,
} from "./composeDraft";
import { emptyGroupValues, GroupForm } from "./GroupForm";
import {
  countByLevel,
  currentLevelFilter,
  describeGroupCount,
  describeLevelCounts,
  groupsWithLessons,
  levelFilterOptions,
  matchesLevel,
} from "./restitution";

type SortKey = "name" | "level" | "age" | "size" | "active";

export function GroupsTab() {
  const { db } = useDatabase();
  const season = useViewedSeason();
  const readOnly = useReadOnly();
  const navigate = useNavigate();
  const toast = useToast();
  const load = useCallback(async () => {
    const [groups, levels, lessons, withoutGroup] = await Promise.all([
      listGroups(db, season.id),
      listLevels(db),
      listSeasonLessonPeriods(db, season.id),
      countStudentsWithoutGroup(db, season.id),
    ]);
    return { groups, levels, lessons, withoutGroup };
  }, [db, season.id]);
  const { data, reload } = useLoader(load);
  const { query, setQuery, sort, onSort } = useListState<SortKey>({
    key: "name",
    direction: "asc",
  });
  const [creating, setCreating] = useState(false);
  const openGroupsProposals = useOpenGroupsProposals();
  /** Proposition affichée dans « Composer les groupes » (une par ouverture). */
  const [composition, setComposition] = useState<{ id: number; view: ProposalView } | null>(null);
  const [composing, setComposing] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const newGroupRef = useRef<HTMLButtonElement>(null);
  /** Création faite : le focus est à replacer une fois la liste relue. */
  const [focusAfterCompose, setFocusAfterCompose] = useState(false);
  const withoutGroup = data?.withoutGroup ?? 0;
  useEffect(() => {
    if (!focusAfterCompose) return;
    setFocusAfterCompose(false);
    // L'encart a disparu avec le dernier élève sans groupe : le focus, que la
    // fenêtre rendait à « Composer les groupes », passe à « Nouveau groupe ».
    // Sinon, il reste sur « Composer les groupes ».
    if (withoutGroup === 0) newGroupRef.current?.focus();
  }, [focusAfterCompose, withoutGroup]);

  /** Lit les élèves sans groupe et le reste de l'entrée, appelle le moteur, ouvre la fenêtre. */
  const compose = async () => {
    setComposing(true);
    try {
      const input = await loadCompositionInput(db, season.id);
      const view = draftFromResult(
        composeGroups(input),
        input,
        (data?.groups ?? []).map((g) => g.name),
      );
      setComposition((current) => ({ id: (current?.id ?? 0) + 1, view }));
      setComposeOpen(true);
    } catch (e) {
      toast.error(`Proposition impossible : ${errorMessage(e)}`);
    } finally {
      setComposing(false);
    }
  };
  /** Filtre « Niveau » : identifiant du niveau, `NO_LEVEL`, ou "" pour tous. */
  const [levelId, setLevelId] = useState("");
  const levelOrder = useMemo(
    () => new Map((data?.levels ?? []).map((l) => [l.id, l.sortOrder])),
    [data],
  );

  const groups = data?.groups ?? [];
  const levelCounts = useMemo(() => countByLevel(data?.groups ?? [], data?.levels ?? []), [data]);
  const levelOptions = useMemo(
    () => levelFilterOptions(data?.levels ?? [], levelCounts),
    [data, levelCounts],
  );
  // Choix devenu absent (dernier groupe du niveau supprimé) : retour à tous
  // les niveaux, sinon la liste reste vide sous un select qui affiche « Tous ».
  const appliedLevel = currentLevelFilter(levelId, levelOptions);
  if (data && appliedLevel !== levelId) setLevelId(appliedLevel);
  const scheduled = useMemo(
    () => groupsWithLessons(data?.lessons ?? [], season, todayInParis()),
    [data, season],
  );

  const rows = useMemo(
    () =>
      filterAndSort(
        (data?.groups ?? []).filter((g) => matchesLevel(g, appliedLevel)),
        {
          query,
          searchFields: (g) => [g.name, g.levelLabel],
          sort,
          sortValue: (g: GroupListItem, key: SortKey) => {
            switch (key) {
              case "name":
                return g.name;
              case "level":
                return g.levelId ? (levelOrder.get(g.levelId) ?? null) : null;
              case "age":
                return g.minAge ?? g.maxAge;
              case "size":
                return g.memberCount;
              case "active":
                return g.active;
            }
          },
        },
      ),
    [data, query, sort, levelOrder, appliedLevel],
  );

  return (
    <section className="flex flex-col gap-4">
      {!readOnly && (data?.withoutGroup ?? 0) > 0 && (
        <div
          className="flex flex-wrap items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3"
          data-testid="students-without-group"
        >
          <Users className="size-5 shrink-0 text-primary" aria-hidden />
          <p className="min-w-0 flex-1 text-sm">
            <strong>{describeWithoutGroup(data?.withoutGroup ?? 0)}</strong>. Kairos peut proposer
            des groupes d'après leur niveau, leur âge, leur durée et leurs disponibilités.
          </p>
          <Button onClick={compose} disabled={composing}>
            <Sparkles aria-hidden />
            Composer les groupes
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <SearchInput value={query} onChange={setQuery} label="Rechercher un groupe" />
          <Label className="font-normal">
            Niveau
            <Select value={appliedLevel} onChange={(e) => setLevelId(e.target.value)}>
              {levelOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Label>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-muted-foreground text-sm" data-testid="group-count">
            {describeGroupCount(rows.length, groups.length)}
          </span>
          {!readOnly && (
            <Button ref={newGroupRef} onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              Nouveau groupe
            </Button>
          )}
        </div>
      </div>
      {/* Hauteur réservée même vide : le tableau ne bouge pas au premier groupe. */}
      <p className="-mt-2 min-h-5 text-muted-foreground text-sm" data-testid="level-counts">
        {describeLevelCounts(levelCounts)}
      </p>
      <Table aria-label="Groupes">
        <TableHeader>
          <TableRow>
            <SortableHead sortKey="name" sort={sort} onSort={onSort}>
              Nom
            </SortableHead>
            <SortableHead sortKey="level" sort={sort} onSort={onSort}>
              Niveau
            </SortableHead>
            <SortableHead sortKey="age" sort={sort} onSort={onSort}>
              Âge
            </SortableHead>
            <SortableHead sortKey="size" sort={sort} onSort={onSort}>
              Nombre d'élèves
            </SortableHead>
            <SortableHead sortKey="active" sort={sort} onSort={onSort}>
              Statut
            </SortableHead>
            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 && (
            <EmptyRow colSpan={6}>
              {groups.length === 0 ? "Aucun groupe pour le moment." : "Aucun résultat."}
            </EmptyRow>
          )}
          {rows.map((group) => {
            const over = group.maxSize !== null && group.memberCount > group.maxSize;
            return (
              <TableRow key={group.id}>
                <TableCell className="font-medium">
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <Link to={group.id} className="hover:underline">
                      {group.name}
                    </Link>
                    {!scheduled.has(group.id) && (
                      <Badge variant="warning" data-testid="no-lesson">
                        Aucun cours
                      </Badge>
                    )}
                  </span>
                </TableCell>
                <TableCell>{group.levelLabel ?? "—"}</TableCell>
                <TableCell>{describeAgeRange(group.minAge, group.maxAge)}</TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1",
                      over && "font-medium text-destructive",
                    )}
                  >
                    {over && <TriangleAlert className="size-3.5" aria-label="Groupe trop plein" />}
                    {describeGroupSize(group.memberCount, group.maxSize, " / ")}
                  </span>
                </TableCell>
                <TableCell>
                  <StatusBadge active={group.active} />
                </TableCell>
                <TableCell>
                  {!readOnly && (
                    <DeleteAction
                      name={group.name}
                      subject={`le groupe « ${group.name} »`}
                      archived={!group.active}
                      warning={
                        group.memberCount > 0
                          ? "Les élèves du groupe sont conservés ; seule leur inscription dans ce groupe est retirée."
                          : undefined
                      }
                      getUsage={() => getGroupUsage(db, group.id)}
                      onDelete={() => deleteGroup(db, group.id)}
                      onArchive={() => setGroupActive(db, group.id, false)}
                      onDone={reload}
                    />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {composition && (
        <ComposeGroupsDialog
          key={composition.id}
          open={composeOpen}
          onOpenChange={setComposeOpen}
          proposal={composition.view}
          onCreate={async (composed) => {
            await createComposedGroups(db, season.id, composed);
            setComposeOpen(false);
            await reload();
            setFocusAfterCompose(true);
            toast.success(createdMessage(composed.length), {
              action: { label: "Placer les cours", run: openGroupsProposals },
            });
          }}
        />
      )}

      <Dialog open={creating} onOpenChange={setCreating} title="Nouveau groupe">
        <GroupForm
          initialValues={emptyGroupValues}
          levels={data?.levels ?? []}
          submitLabel="Créer le groupe"
          onCancel={() => setCreating(false)}
          onSubmit={async (input) => {
            const id = await createGroup(db, season.id, input);
            // On reste sur la liste (création de plusieurs groupes à la suite) ;
            // le toast mène à la fiche, champ « Ajouter un élève » prêt.
            setCreating(false);
            reload();
            toast.success(`Groupe « ${input.name} » créé`, {
              action: {
                label: "Ajouter des élèves",
                run: () => navigate(id, { state: { addStudents: true } }),
              },
            });
          }}
        />
      </Dialog>
    </section>
  );
}
