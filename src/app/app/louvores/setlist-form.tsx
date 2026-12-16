"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, Search, X } from "lucide-react";

import { DepartmentPicker, departmentValue } from "@/components/app/department-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { addSetlistItem } from "./actions";

export type SongOption = { id: string; title: string; artist: string | null };

const SOURCES = [
  { value: "song", label: "Do acervo" },
  { value: "harpa", label: "Harpa Cristã" },
  { value: "new", label: "Música nova" },
] as const;

function normalize(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border-2 px-3 py-1.5 text-xs font-semibold",
        active ? "border-primary bg-primary text-primary-foreground" : "border-input bg-white",
      )}
    >
      {children}
    </button>
  );
}

export function SetlistForm({
  serviceDate,
  scheduleId,
  serviceLabel,
  songs,
  hymns,
  myDepartments,
}: {
  serviceDate: string;
  scheduleId: string | null;
  serviceLabel: string;
  songs: SongOption[];
  hymns: Record<number, string>;
  myDepartments: string[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [department, setDepartment] = useState(myDepartments[0] ?? "");
  const [source, setSource] = useState<"song" | "harpa" | "new">("song");
  const [query, setQuery] = useState("");
  const [song, setSong] = useState<SongOption | null>(null);
  const [harpaNumber, setHarpaNumber] = useState("");
  const [harpaTitle, setHarpaTitle] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newArtist, setNewArtist] = useState("");
  const [newLyrics, setNewLyrics] = useState("");
  const [accompaniment, setAccompaniment] = useState<"orchestra" | "playback" | "">("");
  const [playbackUrl, setPlaybackUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const matches = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return songs.slice(0, 6);
    return songs.filter((s) => normalize(`${s.title} ${s.artist ?? ""}`).includes(q)).slice(0, 8);
  }, [query, songs]);

  const knownHymn = hymns[Number(harpaNumber)];

  function reset() {
    setSong(null);
    setQuery("");
    setHarpaNumber("");
    setHarpaTitle("");
    setNewTitle("");
    setNewArtist("");
    setNewLyrics("");
    setPlaybackUrl("");
    setNotes("");
    setErrors({});
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const r = await addSetlistItem({
        serviceDate,
        scheduleId: scheduleId ?? "",
        department: departmentValue(department),
        source,
        songId: song?.id ?? "",
        harpaNumber: harpaNumber ? Number(harpaNumber) : undefined,
        harpaTitle,
        newTitle,
        newArtist,
        newLyrics,
        accompaniment: accompaniment as never,
        playbackUrl,
        notes,
      });
      if (r.ok) {
        const name = source === "song" ? song?.title : source === "new" ? newTitle : `Harpa nº ${harpaNumber}`;
        reset();
        setSent(name ?? "Louvor");
        router.refresh();
      } else {
        setFormError(r.error);
        setErrors(r.fieldErrors ?? {});
      }
    });
  }

  return (
    <div className="space-y-3">
      {sent && (
        <p className="flex items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm text-primary">
          <Check className="size-4 shrink-0" /> <span>“{sent}” entrou na lista. Pode enviar o próximo.</span>
        </p>
      )}
      <Button size="lg" variant={open ? "outline" : "default"} className="w-full" onClick={() => { setOpen(!open); setSent(null); }}>
        {open ? <><X /> Fechar</> : <><Plus /> Enviar louvor</>}
      </Button>
      {open && (
        <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
          <p className="rounded-lg bg-primary/5 p-2 text-sm">
            Para: <strong>{serviceLabel}</strong>
          </p>
          <div className="space-y-1.5">
            <Label>Departamento</Label>
            <DepartmentPicker value={department} onChange={setDepartment} preferred={myDepartments} />
            {errors.department && <p className="text-sm text-destructive">{errors.department}</p>}
          </div>

          <div className="space-y-2">
            <Label>Qual louvor?</Label>
            <div className="flex flex-wrap gap-2">
              {SOURCES.map((s) => (
                <Chip key={s.value} active={source === s.value} onClick={() => { setSource(s.value); setErrors({}); }}>
                  {s.label}
                </Chip>
              ))}
            </div>

            {source === "song" && (
              <div className="space-y-2">
                {song ? (
                  <div className="flex items-center gap-2 rounded-xl border-2 border-primary bg-primary/5 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{song.title}</p>
                      {song.artist && <p className="text-xs text-muted-foreground">{song.artist}</p>}
                    </div>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setSong(null)}>Trocar</Button>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar pelo nome ou cantor" />
                    </div>
                    {matches.length > 0 ? (
                      <ul className="divide-y rounded-xl border">
                        {matches.map((s) => (
                          <li key={s.id}>
                            <button type="button" className="w-full px-3 py-2 text-left" onClick={() => setSong(s)}>
                              <span className="block text-sm font-semibold">{s.title}</span>
                              {s.artist && <span className="block text-xs text-muted-foreground">{s.artist}</span>}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Não achou?{" "}
                        <button type="button" className="font-semibold text-primary underline" onClick={() => { setSource("new"); setNewTitle(query); }}>
                          Cadastrar como música nova
                        </button>
                      </p>
                    )}
                  </>
                )}
                {errors.songId && <p className="text-sm text-destructive">{errors.songId}</p>}
              </div>
            )}

            {source === "harpa" && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={640}
                    className="w-28"
                    value={harpaNumber}
                    onChange={(e) => setHarpaNumber(e.target.value)}
                    placeholder="Nº"
                  />
                  {knownHymn ? (
                    <p className="flex flex-1 items-center text-sm font-semibold">{knownHymn}</p>
                  ) : (
                    <Input value={harpaTitle} onChange={(e) => setHarpaTitle(e.target.value)} placeholder="Nome do hino (opcional)" maxLength={120} />
                  )}
                </div>
                {errors.harpaNumber && <p className="text-sm text-destructive">{errors.harpaNumber}</p>}
              </div>
            )}

            {source === "new" && (
              <div className="space-y-2">
                <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Nome da música" maxLength={150} />
                {errors.newTitle && <p className="text-sm text-destructive">{errors.newTitle}</p>}
                <Input value={newArtist} onChange={(e) => setNewArtist(e.target.value)} placeholder="Cantor / ministério (opcional)" maxLength={120} />
                <Textarea
                  rows={6}
                  value={newLyrics}
                  onChange={(e) => setNewLyrics(e.target.value)}
                  placeholder={"Letra (opcional)\n\nDeixe uma linha em branco entre as partes: cada parte vira um slide no telão."}
                />
                <p className="text-xs text-muted-foreground">Ela fica guardada no acervo da igreja para as próximas vezes.</p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Acompanhamento</Label>
            <div className="grid grid-cols-2 gap-2">
              <Chip active={accompaniment === "orchestra"} onClick={() => setAccompaniment("orchestra")}>Orquestra da Igreja</Chip>
              <Chip active={accompaniment === "playback"} onClick={() => setAccompaniment("playback")}>Playback</Chip>
            </div>
            {errors.accompaniment && <p className="text-sm text-destructive">{errors.accompaniment}</p>}
            {accompaniment === "playback" && (
              <>
                <Input
                  type="url"
                  inputMode="url"
                  value={playbackUrl}
                  onChange={(e) => setPlaybackUrl(e.target.value)}
                  placeholder="Link do YouTube ou Google Drive"
                />
                {errors.playbackUrl && <p className="text-sm text-destructive">{errors.playbackUrl}</p>}
              </>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Observação (opcional)</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: Tom G · depois da oração" maxLength={300} />
          </div>

          {formError && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Enviando…" : "Enviar louvor"}
          </Button>
        </form>
      )}
    </div>
  );
}
