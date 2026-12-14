import { Copy, Eye, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { useSeason } from "@/app/season";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Label } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDatabase } from "@/db/DatabaseProvider";
import { createSeason, duplicateSeason, updateSeason } from "@/db/repositories/seasons";
import type { Season } from "@/db/schema";
import { type DuplicationSummary, nextSeasonValues } from "@/domain/seasonDuplication";
import { formatDate, WEEKDAYS } from "@/domain/time";
import { DeleteSeasonSection } from "./DeleteSeason";
import { defaultSeasonValues, SeasonForm, seasonValues } from "./SeasonForm";

export function SeasonTab() {
  const { db } = useDatabase();
  const { season, activeSeason, seasons, readOnly, loading, reload, selectSeason } = useSeason();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  /** Focus après la suppression d'une saison : la liste des saisons restantes. */
  const seasonsHeading = useRef<HTMLHeadingElement>(null);

  if (loading) return <p className="text-muted-foreground text-sm">Chargement…</p>;

  if (!season) {
    return (
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Créer la saison</CardTitle>
          <CardDescription>
            La saison regroupe les courts, moniteurs, élèves, groupes et le planning habituel.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SeasonForm
            initialValues={defaultSeasonValues()}
            submitLabel="Créer la saison"
            onSubmit={async (input) => {
              // B11 : la saison est relue avant la confirmation, sans état transitoire.
              await createSeason(db, input);
              selectSeason(null);
              await reload();
              toast.success(`Saison « ${input.name} » créée`);
            }}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {readOnly ? (
        <ArchivedSeasonCard season={season} onDeleted={() => seasonsHeading.current?.focus()} />
      ) : (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle>Saison en cours</CardTitle>
            <CardDescription>
              Dates de la saison, heures et jours affichés dans le planning.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SeasonForm
              key={season.id}
              initialValues={seasonValues(season)}
              submitLabel="Enregistrer"
              onSubmit={async (input) => {
                await updateSeason(db, season.id, input);
                await reload();
                toast.success("Modifications enregistrées.");
              }}
            />
            <DeleteSeasonSection
              key={`delete-${season.id}`}
              season={season}
              onDeleted={() => seasonsHeading.current?.focus()}
            />
          </CardContent>
        </Card>
      )}

      <section className="flex max-w-3xl flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 ref={seasonsHeading} tabIndex={-1} className="font-semibold outline-none">
            Toutes les saisons
          </h2>
          {!readOnly && (
            <Button variant="outline" onClick={() => setCreating(true)}>
              <Plus aria-hidden />
              Nouvelle saison
            </Button>
          )}
        </div>
        <Table aria-label="Saisons">
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead>Début</TableHead>
              <TableHead>Fin</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="w-32">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {seasons.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell>{formatDate(s.startDate)}</TableCell>
                <TableCell>{formatDate(s.endDate)}</TableCell>
                <TableCell>
                  {s.status === "active" ? (
                    <Badge>En cours</Badge>
                  ) : (
                    <Badge variant="outline">Terminée</Badge>
                  )}
                </TableCell>
                <TableCell>
                  {s.id === season.id ? (
                    <span className="text-muted-foreground text-xs">Affichée</span>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Afficher la saison ${s.name}`}
                      onClick={() => selectSeason(s.status === "active" ? null : s.id)}
                    >
                      <Eye aria-hidden />
                      Afficher
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {!readOnly && (
        <NewSeasonDialog
          open={creating}
          onOpenChange={setCreating}
          source={activeSeason}
          onCreated={async (name, summary) => {
            setCreating(false);
            selectSeason(null);
            await reload();
            toast.success(summary ? describeSummary(name, summary) : `Saison « ${name} » créée`);
          }}
          create={async (input, sourceId) => {
            if (sourceId) return (await duplicateSeason(db, sourceId, input)).summary;
            await createSeason(db, input);
            return null;
          }}
        />
      )}
    </div>
  );
}

const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count} ${count > 1 ? pluralForm : singular}`;

function describeSummary(name: string, summary: DuplicationSummary): string {
  const parts = [
    plural(summary.courts, "court"),
    plural(summary.instructors, "moniteur"),
    plural(summary.groups, "groupe"),
    plural(summary.students, "élève"),
    plural(summary.lessons, "cours", "cours"),
  ];
  return `Saison « ${name} » créée par duplication : ${parts.join(", ")} repris.`;
}

/** Saison archivée : consultation seule de ses réglages. */
function ArchivedSeasonCard({ season, onDeleted }: { season: Season; onDeleted: () => void }) {
  const days = WEEKDAYS.filter((d) => season.displayedDays.includes(d.value))
    .map((d) => d.label.toLowerCase())
    .join(", ");
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          Saison {season.name}
          <Badge variant="outline">Terminée</Badge>
        </CardTitle>
        <CardDescription>
          Consultation seulement (saison terminée) : ses fiches, son planning et ses fermetures ne
          peuvent plus être modifiés.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Période</dt>
          <dd>
            du {formatDate(season.startDate)} au {formatDate(season.endDate)}
          </dd>
          <dt className="text-muted-foreground">Heures affichées</dt>
          <dd>
            {season.displayStartTime} – {season.displayEndTime}
          </dd>
          <dt className="text-muted-foreground">Jours affichés</dt>
          <dd>{days}</dd>
          <dt className="text-muted-foreground">Courts réservés aux cours</dt>
          <dd>{season.lessonCourtsMax ?? "pas de contrôle"}</dd>
          <dt className="text-muted-foreground">Taille des groupes</dt>
          <dd>
            enfants {season.childGroupSize}, adultes {season.adultGroupSize}
          </dd>
        </dl>
        <DeleteSeasonSection key={`delete-${season.id}`} season={season} onDeleted={onDeleted} />
      </CardContent>
    </Card>
  );
}

interface NewSeasonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Saison proposée à la duplication (la saison active). */
  source: Season | null;
  create: (
    input: Parameters<typeof createSeason>[1],
    sourceId: string | null,
  ) => Promise<DuplicationSummary | null>;
  onCreated: (name: string, summary: DuplicationSummary | null) => Promise<void>;
}

/** Nouvelle saison (§8.1) : vierge, ou par duplication de la saison active. */
function NewSeasonDialog({ open, onOpenChange, source, create, onCreated }: NewSeasonDialogProps) {
  const [mode, setMode] = useState<"duplicate" | "blank">(source ? "duplicate" : "blank");
  const initialValues = source ? nextSeasonValues(source) : { ...defaultSeasonValues(), name: "" };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Nouvelle saison"
      description={
        source
          ? `La saison « ${source.name} » sera terminée : elle restera consultable, sans modification possible. Une seule saison est en cours à la fois.`
          : undefined
      }
      className="max-w-2xl"
    >
      {open && (
        <div className="flex flex-col gap-4">
          {source && (
            <fieldset className="flex flex-col gap-2 rounded-lg border p-3">
              <legend className="px-1 font-medium text-sm">Contenu</legend>
              <Label className="items-start font-normal">
                <input
                  type="radio"
                  name="new-season-mode"
                  className="mt-1"
                  checked={mode === "duplicate"}
                  onChange={() => setMode("duplicate")}
                />
                <span>
                  <span className="flex items-center gap-1.5 font-medium">
                    <Copy className="size-3.5" aria-hidden />
                    Dupliquer la saison {source.name}
                  </span>
                  <span className="block text-muted-foreground text-xs">
                    Copie des courts, des moniteurs et de leurs disponibilités de chaque semaine,
                    des groupes et de leurs élèves, et du planning habituel (les cours tels qu'ils
                    sont en fin de saison). Les changements faits sur une semaine précise, les
                    indisponibilités datées et les fermetures ne sont pas copiés.
                  </span>
                </span>
              </Label>
              <Label className="font-normal">
                <input
                  type="radio"
                  name="new-season-mode"
                  checked={mode === "blank"}
                  onChange={() => setMode("blank")}
                />
                Saison vierge
              </Label>
            </fieldset>
          )}
          <SeasonForm
            initialValues={initialValues}
            submitLabel={mode === "duplicate" ? "Dupliquer la saison" : "Créer la saison"}
            onCancel={() => onOpenChange(false)}
            onSubmit={async (input) => {
              const summary = await create(
                input,
                mode === "duplicate" ? (source?.id ?? null) : null,
              );
              await onCreated(input.name, summary);
            }}
          />
        </div>
      )}
    </Dialog>
  );
}
