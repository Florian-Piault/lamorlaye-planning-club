/**
 * PROTOTYPE jetable — ticket « Parcours de la proposition »
 * (.plan/composition-groupes/issues/09-parcours-de-la-proposition.md).
 *
 * Trois variantes du parcours « Composer les groupes », montées dans l'onglet
 * Groupes, commutables par la barre rose en bas, Alt+←/→, ou `?variant=A|B|C` :
 *   A. Fenêtre de revue : groupes en cartes, non-placés en bas, « Déplacer vers… »
 *   B. Atelier plein écran : colonnes par niveau, glisser-déposer, non-placés à droite
 *   C. Tableau élève par élève : une ligne par élève, groupe proposé modifiable
 * Données fictives (règles du ticket 08), rien n'est écrit en base.
 * À retirer de l'application une fois la variante choisie.
 */
import { ChevronLeft, ChevronRight, Sparkles, TriangleAlert, Users, X } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// --- Données fictives -------------------------------------------------------

interface Student {
  id: string;
  name: string;
  age: number;
  noAvailability?: boolean;
}
interface ProposedGroup {
  id: string;
  name: string;
  level: string;
  category: "Enfant" | "Adulte";
  minutes: 60 | 90;
  slot: string;
  ageRange: string;
  target: number;
  members: string[];
  kept: boolean;
}
interface Unplaced {
  id: string;
  reason: string;
}

const STUDENTS: Student[] = [
  { id: "s1", name: "Léa Martin", age: 6 },
  { id: "s2", name: "Tom Petit", age: 7 },
  { id: "s3", name: "Inès Roux", age: 6 },
  { id: "s4", name: "Noah Blanc", age: 7, noAvailability: true },
  { id: "s5", name: "Jade Morel", age: 9 },
  { id: "s6", name: "Lucas Faure", age: 10 },
  { id: "s7", name: "Emma Girard", age: 9 },
  { id: "s8", name: "Hugo André", age: 11 },
  { id: "s9", name: "Chloé Mercier", age: 12 },
  { id: "s10", name: "Louis Dupont", age: 13 },
  { id: "s11", name: "Sarah Lambert", age: 34 },
  { id: "s12", name: "Paul Bonnet", age: 41 },
  { id: "s13", name: "Claire Fontaine", age: 38 },
  { id: "s14", name: "Marc Rousseau", age: 52 },
  { id: "s15", name: "Julie Vincent", age: 29 },
  { id: "s16", name: "Éric Muller", age: 45, noAvailability: true },
  { id: "s17", name: "Anne Leroy", age: 47 },
  { id: "s18", name: "Zoé Garnier", age: 8 },
  { id: "s19", name: "Nina Chevalier", age: 15 },
  { id: "s20", name: "Victor Robin", age: 60 },
  { id: "s21", name: "Manon Colin", age: 5 },
];

const INITIAL_GROUPS: ProposedGroup[] = [
  {
    id: "g1",
    name: "Mini tennis · mercredi 14:00",
    level: "Mini tennis",
    category: "Enfant",
    minutes: 60,
    slot: "Mercredi 14:00–15:00",
    ageRange: "5–7 ans",
    target: 4,
    members: ["s1", "s2", "s3", "s4"],
    kept: true,
  },
  {
    id: "g2",
    name: "Initiation · samedi 10:00",
    level: "Initiation",
    category: "Enfant",
    minutes: 60,
    slot: "Samedi 10:00–11:00",
    ageRange: "8–10 ans",
    target: 4,
    members: ["s5", "s6", "s7", "s18"],
    kept: true,
  },
  {
    id: "g3",
    name: "Perfectionnement · mercredi 16:00",
    level: "Perfectionnement",
    category: "Enfant",
    minutes: 90,
    slot: "Mercredi 16:00–17:30",
    ageRange: "11–14 ans",
    target: 4,
    members: ["s8", "s9", "s10"],
    kept: true,
  },
  {
    id: "g4",
    name: "Initiation adultes · mardi 19:00",
    level: "Initiation",
    category: "Adulte",
    minutes: 90,
    slot: "Mardi 19:00–20:30",
    ageRange: "18 ans et plus",
    target: 6,
    members: ["s11", "s12", "s13", "s15", "s16", "s17"],
    kept: true,
  },
  {
    id: "g5",
    name: "Perfectionnement adultes · jeudi 18:30",
    level: "Perfectionnement",
    category: "Adulte",
    minutes: 60,
    slot: "Jeudi 18:30–19:30",
    ageRange: "18 ans et plus",
    target: 6,
    members: ["s14", "s20"],
    kept: true,
  },
];

const INITIAL_UNPLACED: Unplaced[] = [
  { id: "s19", reason: "Aucun autre élève compatible (Entraînement, 1h30, enfant)" },
  { id: "s21", reason: "Niveau non renseigné" },
];

const byId = new Map(STUDENTS.map((s) => [s.id, s]));
const student = (id: string) => byId.get(id) as Student;
const duration = (m: number) => (m === 60 ? "1h" : "1h30");

// --- État de la proposition (commun aux variantes, en mémoire) -------------

function useProposal() {
  const [groups, setGroups] = useState(INITIAL_GROUPS);
  const [unplaced, setUnplaced] = useState(INITIAL_UNPLACED);
  /** Déplace un élève vers un groupe (id) ou vers les non-placés ("none"). */
  const move = (studentId: string, to: string) => {
    setGroups((gs) =>
      gs.map((g) => {
        const members = g.members.filter((m) => m !== studentId);
        return { ...g, members: g.id === to ? [...members, studentId] : members };
      }),
    );
    setUnplaced((us) => {
      const rest = us.filter((u) => u.id !== studentId);
      return to === "none" ? [...rest, { id: studentId, reason: "Retiré à la main" }] : rest;
    });
  };
  const toggle = (groupId: string) =>
    setGroups((gs) => gs.map((g) => (g.id === groupId ? { ...g, kept: !g.kept } : g)));
  const rename = (groupId: string, name: string) =>
    setGroups((gs) => gs.map((g) => (g.id === groupId ? { ...g, name } : g)));
  const reset = () => {
    setGroups(INITIAL_GROUPS);
    setUnplaced(INITIAL_UNPLACED);
  };
  const kept = groups.filter((g) => g.kept && g.members.length > 0);
  return { groups, unplaced, move, toggle, rename, reset, kept };
}
type Proposal = ReturnType<typeof useProposal>;

function SizeLabel({ g }: { g: ProposedGroup }) {
  const n = g.members.length;
  if (n > g.target)
    return (
      <span className="inline-flex items-center gap-1 font-medium text-destructive">
        <TriangleAlert className="size-3.5" aria-hidden />
        {n} / {g.target} · trop plein
      </span>
    );
  if (n < g.target)
    return (
      <Badge variant="warning">
        Incomplet : {n} / {g.target}
      </Badge>
    );
  return (
    <span className="text-muted-foreground">
      {n} / {g.target}
    </span>
  );
}

function StudentLine({ id }: { id: string }) {
  const s = student(id);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {s.name} <span className="text-muted-foreground text-xs">{s.age} ans</span>
      {s.noAvailability && <Badge variant="outline">disponibilités non renseignées</Badge>}
    </span>
  );
}

function MoveSelect({ p, id, current }: { p: Proposal; id: string; current: string }) {
  return (
    <select
      aria-label={`Déplacer ${student(id).name}`}
      className="rounded-md border bg-background px-1.5 py-0.5 text-xs"
      value={current}
      onChange={(e) => p.move(id, e.target.value)}
    >
      <option value="none">Non placé</option>
      {p.groups.map((g) => (
        <option key={g.id} value={g.id}>
          {g.name}
        </option>
      ))}
    </select>
  );
}

function useValidate(p: Proposal, close: () => void) {
  const toast = useToast();
  return () => {
    close();
    toast.success(`${p.kept.length} groupes créés (prototype : rien n'est enregistré). Étape suivante : placer leurs cours.`);
  };
}

const SUMMARY = (p: Proposal) =>
  `${p.kept.length} groupes proposés pour ${p.kept.reduce((n, g) => n + g.members.length, 0)} élèves sans groupe · ${p.unplaced.length} non placés`;

// --- Variante A : fenêtre de revue ------------------------------------------

function VariantA({ open, close }: { open: boolean; close: () => void }) {
  const p = useProposal();
  const validate = useValidate(p, close);
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && close()}
      title="Composer les groupes"
      description={SUMMARY(p)}
      className="sm:max-w-3xl"
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Annuler
          </Button>
          <Button onClick={validate} disabled={p.kept.length === 0}>
            Créer {p.kept.length} groupes
          </Button>
        </>
      }
    >
      <div className="flex max-h-[60vh] flex-col gap-3 overflow-auto pr-1">
        <p className="text-muted-foreground text-sm">
          Élèves sans groupe, regroupés par niveau, durée et catégorie, autour d'un créneau où tous
          sont disponibles. Décochez un groupe pour ne pas le créer.
        </p>
        {p.groups.map((g) => (
          <fieldset
            key={g.id}
            className={cn("rounded-lg border p-3", !g.kept && "opacity-50")}
            aria-label={g.name}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-medium">
                <input type="checkbox" checked={g.kept} onChange={() => p.toggle(g.id)} />
                <input
                  className="rounded border-transparent bg-transparent px-1 hover:border-input focus:border-input"
                  value={g.name}
                  onChange={(e) => p.rename(g.id, e.target.value)}
                  aria-label="Nom du groupe"
                />
              </label>
              <SizeLabel g={g} />
            </div>
            <p className="mt-1 text-muted-foreground text-xs">
              {g.level} · {g.ageRange} · {duration(g.minutes)} · créneau commun {g.slot}
            </p>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {g.members.map((id) => (
                <li key={id} className="flex items-center justify-between gap-2">
                  <StudentLine id={id} />
                  <MoveSelect p={p} id={id} current={g.id} />
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
        <section className="rounded-lg border border-amber-300 bg-amber-50 p-3 dark:bg-amber-500/10">
          <h3 className="font-medium text-sm">Élèves non placés ({p.unplaced.length})</h3>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {p.unplaced.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2">
                <span>
                  <StudentLine id={u.id} />
                  <span className="block text-muted-foreground text-xs">{u.reason}</span>
                </span>
                <MoveSelect p={p} id={u.id} current="none" />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Dialog>
  );
}

// --- Variante B : atelier plein écran, glisser-déposer ----------------------

function VariantB({ close }: { close: () => void }) {
  const p = useProposal();
  const validate = useValidate(p, close);
  const [dragged, setDragged] = useState<string | null>(null);
  const levels = [...new Set(p.groups.map((g) => g.level))];
  const drop = (to: string) => () => {
    if (dragged) p.move(dragged, to);
    setDragged(null);
  };
  const chip = (id: string) => (
    <li
      key={id}
      draggable
      onDragStart={() => setDragged(id)}
      className="cursor-grab rounded-md border bg-card px-2 py-1 text-sm shadow-xs active:cursor-grabbing"
    >
      <StudentLine id={id} />
    </li>
  );
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b px-6 py-3">
        <div>
          <h2 className="font-semibold text-lg">Composition proposée</h2>
          <p className="text-muted-foreground text-sm">
            {SUMMARY(p)} · glissez un élève pour le déplacer
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={p.reset}>
            Recommencer
          </Button>
          <Button variant="outline" onClick={close}>
            Abandonner
          </Button>
          <Button onClick={validate}>Créer {p.kept.length} groupes</Button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1 gap-4 overflow-auto p-6">
        {levels.map((level) => (
          <section key={level} className="flex w-72 shrink-0 flex-col gap-3">
            <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wide">
              {level}
            </h3>
            {p.groups
              .filter((g) => g.level === level)
              .map((g) => (
                <div
                  key={g.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={drop(g.id)}
                  className={cn(
                    "rounded-lg border bg-muted/40 p-3",
                    !g.kept && "opacity-50",
                    dragged && "ring-2 ring-primary/30",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-sm">{g.slot}</p>
                    <button
                      type="button"
                      className="text-muted-foreground hover:text-foreground"
                      aria-label={g.kept ? "Écarter ce groupe" : "Reprendre ce groupe"}
                      onClick={() => p.toggle(g.id)}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <p className="mb-2 text-muted-foreground text-xs">
                    {g.category} · {g.ageRange} · {duration(g.minutes)} · <SizeLabel g={g} />
                  </p>
                  <ul className="flex min-h-10 flex-col gap-1">{g.members.map(chip)}</ul>
                </div>
              ))}
          </section>
        ))}
        <section
          onDragOver={(e) => e.preventDefault()}
          onDrop={drop("none")}
          className="flex w-80 shrink-0 flex-col gap-2 rounded-lg border-2 border-amber-300 border-dashed p-3"
        >
          <h3 className="font-medium text-sm">Non placés ({p.unplaced.length})</h3>
          <ul className="flex flex-col gap-2">
            {p.unplaced.map((u) => (
              <li key={u.id}>
                <ul>{chip(u.id)}</ul>
                <p className="mt-0.5 text-muted-foreground text-xs">{u.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

// --- Variante C : tableau élève par élève ------------------------------------

function VariantC({ close }: { close: () => void }) {
  const p = useProposal();
  const validate = useValidate(p, close);
  const groupOf = (id: string) => p.groups.find((g) => g.members.includes(id));
  return (
    <section className="flex flex-col gap-3 rounded-lg border p-4" aria-label="Composer les groupes">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Composer les groupes : proposition</h2>
          <p className="text-muted-foreground text-sm">{SUMMARY(p)}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={close}>
            Annuler
          </Button>
          <Button onClick={validate}>Créer {p.kept.length} groupes</Button>
        </div>
      </div>
      <table className="w-full text-sm">
        <thead className="text-left text-muted-foreground text-xs">
          <tr>
            <th className="py-1">Élève</th>
            <th>Âge</th>
            <th>Groupe proposé</th>
            <th>Créneau commun</th>
            <th>Effectif</th>
          </tr>
        </thead>
        <tbody>
          {p.unplaced.map((u) => (
            <tr key={u.id} className="border-t bg-amber-50 dark:bg-amber-500/10">
              <td className="py-1.5">
                <StudentLine id={u.id} />
              </td>
              <td>{student(u.id).age}</td>
              <td>
                <MoveSelect p={p} id={u.id} current="none" />
              </td>
              <td colSpan={2} className="text-amber-900 text-xs dark:text-amber-200">
                {u.reason}
              </td>
            </tr>
          ))}
          {p.groups.flatMap((g) =>
            g.members.map((id, i) => (
              <tr key={id} className={cn("border-t", i === 0 && "border-t-2", !g.kept && "opacity-50")}>
                <td className="py-1.5">
                  <StudentLine id={id} />
                </td>
                <td>{student(id).age}</td>
                <td>
                  <MoveSelect p={p} id={id} current={groupOf(id)?.id ?? "none"} />
                </td>
                <td className="text-muted-foreground">{i === 0 ? g.slot : ""}</td>
                <td>{i === 0 ? <SizeLabel g={g} /> : ""}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </section>
  );
}

// --- Point d'entrée et commutateur ------------------------------------------

type Variant = "A" | "B" | "C";
const VARIANTS: readonly Variant[] = ["A", "B", "C"];
const NAMES: Record<Variant, string> = {
  A: "Fenêtre de revue",
  B: "Atelier plein écran",
  C: "Tableau élève par élève",
};
const fromUrl = new URLSearchParams(window.location.hash.split("?")[1] ?? window.location.search)
  .get("variant")
  ?.toUpperCase();
let current: Variant = (VARIANTS as readonly string[]).includes(fromUrl ?? "")
  ? (fromUrl as Variant)
  : ((sessionStorage.getItem("proto-composition-variant") as Variant | null) ?? "A");
const listeners = new Set<() => void>();
function setVariant(v: Variant) {
  current = v;
  sessionStorage.setItem("proto-composition-variant", v);
  for (const l of listeners) l();
}
function useVariant() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

/** Bouton « Composer les groupes » et la variante ouverte (onglet Groupes). */
export function CompositionPrototype() {
  const variant = useVariant();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const cycle = (step: number) =>
    setVariant(VARIANTS[(VARIANTS.indexOf(variant) + step + VARIANTS.length) % VARIANTS.length] as Variant);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      cycle(e.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const panel = useMemo(() => {
    if (!open) return null;
    if (variant === "A") return <VariantA open close={close} />;
    if (variant === "B") return <VariantB close={close} />;
    return <VariantC close={close} />;
    // biome-ignore lint/correctness/useExhaustiveDependencies: prototype
  }, [open, variant]);
  return (
    <>
      <div className="flex items-center gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
        <Users className="size-5 text-primary" aria-hidden />
        <p className="flex-1 text-sm">
          <strong>21 élèves sans groupe</strong> (données fictives du prototype). Kairos peut
          proposer des groupes d'après leur niveau, leur âge, leur durée et leurs disponibilités.
        </p>
        <Button onClick={() => setOpen(true)}>
          <Sparkles aria-hidden />
          Composer les groupes
        </Button>
      </div>
      {variant === "C" ? panel : open && panel}
      <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-pink-600 px-3 py-1.5 text-sm text-white shadow-lg">
        <button type="button" aria-label="Variante précédente" onClick={() => cycle(-1)}>
          <ChevronLeft className="size-4" />
        </button>
        <span>
          PROTOTYPE {variant} ({NAMES[variant]})
        </span>
        <button type="button" aria-label="Variante suivante" onClick={() => cycle(1)}>
          <ChevronRight className="size-4" />
        </button>
      </div>
    </>
  );
}
