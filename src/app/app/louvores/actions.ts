"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { hasAnyRole, hasRole } from "@/lib/auth/roles";
import { getCurrentProfile } from "@/lib/auth/session";
import { PLAYBACK_URL_RE, parseLyrics } from "@/lib/setlist";
import { createClient } from "@/lib/supabase/server";

export type LouvorResult = { ok: true; id?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo de ${max} caracteres.`)
    .optional()
    .transform((v) => (v ? v : null));

const itemSchema = z
  .object({
    serviceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha o culto."),
    scheduleId: z.union([z.uuid(), z.literal("")]).optional().transform((v) => v || null),
    department: z.string().trim().min(2, "Informe o departamento.").max(60),
    source: z.enum(["song", "harpa", "new"]),
    songId: z.union([z.uuid(), z.literal("")]).optional(),
    harpaNumber: z.coerce.number().int().optional(),
    harpaTitle: optionalText(120),
    newTitle: optionalText(150),
    newArtist: optionalText(120),
    newLyrics: z.string().max(20000, "Letra muito longa.").optional(),
    accompaniment: z.enum(["orchestra", "playback"], { error: "Escolha Orquestra ou Playback." }),
    playbackUrl: optionalText(500),
    notes: optionalText(300),
  })
  .superRefine((v, ctx) => {
    if (v.source === "song" && !v.songId) ctx.addIssue({ code: "custom", path: ["songId"], message: "Escolha uma música do acervo." });
    if (v.source === "harpa" && !(v.harpaNumber && v.harpaNumber >= 1 && v.harpaNumber <= 640))
      ctx.addIssue({ code: "custom", path: ["harpaNumber"], message: "Número da Harpa entre 1 e 640." });
    if (v.source === "new" && (!v.newTitle || v.newTitle.length < 2))
      ctx.addIssue({ code: "custom", path: ["newTitle"], message: "Informe o nome da música." });
    if (v.accompaniment === "playback" && !(v.playbackUrl && PLAYBACK_URL_RE.test(v.playbackUrl)))
      ctx.addIssue({ code: "custom", path: ["playbackUrl"], message: "Cole o link do YouTube ou do Google Drive." });
  });

export type SetlistInput = z.input<typeof itemSchema>;

function refresh() {
  revalidatePath("/app/louvores");
  revalidatePath("/app/louvores/acervo");
}

function fieldErrorsOf(issues: z.core.$ZodIssue[]) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Procura a música no acervo (mesmo nome e artista, sem diferenciar maiúsculas) ou cadastra. */
async function findOrCreateSong(supabase: Supa, title: string, artist: string | null, lyrics: string, userId: string) {
  const { data: same } = await supabase.from("songs").select("id, title, artist").ilike("title", title.replace(/[%_\\]/g, "\\$&"));
  const norm = (s: string | null) => (s ?? "").trim().toLowerCase();
  const found = (same ?? []).find((s) => norm(s.artist) === norm(artist));
  if (found) return { id: found.id as string };
  const { data, error } = await supabase
    .from("songs")
    .insert({ title, artist, lyrics_slides: parseLyrics(lyrics), created_by: userId })
    .select("id")
    .single();
  if (error || !data) return { error: error?.code ?? "?" };
  return { id: data.id as string };
}

export async function addSetlistItem(input: SetlistInput): Promise<LouvorResult> {
  const me = await getCurrentProfile();
  if (!me || !hasAnyRole(me.roles, ["leader", "media"])) return { ok: false, error: "Somente líderes e mídia enviam louvores." };
  const p = itemSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Confira os campos destacados.", fieldErrors: fieldErrorsOf(p.error.issues) };
  const v = p.data;
  const supabase = await createClient();

  let songId: string | null = null;
  let harpaNumber: number | null = null;
  let customTitle: string | null = null;

  if (v.source === "song") {
    songId = v.songId!;
  } else if (v.source === "new") {
    const r = await findOrCreateSong(supabase, v.newTitle!, v.newArtist, v.newLyrics ?? "", me.id);
    if ("error" in r) return { ok: false, error: `Não foi possível cadastrar a música (código: ${r.error}).` };
    songId = r.id;
  } else {
    const { data: hymn } = await supabase.from("harpa_hymns").select("number").eq("number", v.harpaNumber!).maybeSingle();
    if (hymn) harpaNumber = v.harpaNumber!;
    // Harpa ainda não carregada no banco: guarda o número no título.
    else customTitle = `Harpa nº ${v.harpaNumber}${v.harpaTitle ? ` — ${v.harpaTitle}` : ""}`;
  }

  const { data: last } = await supabase
    .from("service_setlist")
    .select("order_index")
    .eq("service_date", v.serviceDate)
    .order("order_index", { ascending: false })
    .limit(1);
  const order = (last?.[0]?.order_index ?? 0) + 1;

  const { error } = await supabase.from("service_setlist").insert({
    service_date: v.serviceDate,
    service_schedule_id: v.scheduleId,
    department: v.department,
    song_id: songId,
    harpa_number: harpaNumber,
    custom_title: customTitle,
    accompaniment_type: v.accompaniment,
    playback_url: v.accompaniment === "playback" ? v.playbackUrl : null,
    notes: v.notes,
    order_index: order,
    created_by: me.id,
  });
  if (error) {
    console.error("Falha ao enviar louvor", error);
    return { ok: false, error: `Não foi possível enviar (código: ${error.code}).` };
  }
  refresh();
  return { ok: true };
}

const idSchema = z.uuid();

export async function removeSetlistItem(id: string): Promise<LouvorResult> {
  const me = await getCurrentProfile();
  if (!me || !idSchema.safeParse(id).success) return { ok: false, error: "Dados inválidos." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("service_setlist").delete().eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, error: "Só quem enviou (ou a mídia) pode tirar." };
  refresh();
  return { ok: true };
}

/** Troca a posição com o vizinho do mesmo departamento no mesmo culto. */
export async function moveSetlistItem(id: string, direction: "up" | "down"): Promise<LouvorResult> {
  const me = await getCurrentProfile();
  if (!me || !idSchema.safeParse(id).success) return { ok: false, error: "Dados inválidos." };
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("service_setlist")
    .select("id, service_date, department, service_schedule_id, order_index")
    .eq("id", id)
    .maybeSingle();
  if (!item) return { ok: false, error: "Louvor não encontrado." };
  let q = supabase
    .from("service_setlist")
    .select("id, order_index")
    .eq("service_date", item.service_date)
    .eq("department", item.department);
  q = item.service_schedule_id ? q.eq("service_schedule_id", item.service_schedule_id) : q.is("service_schedule_id", null);
  q = direction === "up"
    ? q.lt("order_index", item.order_index).order("order_index", { ascending: false })
    : q.gt("order_index", item.order_index).order("order_index", { ascending: true });
  const { data: neighbors } = await q.limit(1);
  const other = neighbors?.[0];
  if (!other) return { ok: true };
  const a = await supabase.from("service_setlist").update({ order_index: other.order_index }).eq("id", item.id).select("id");
  const b = await supabase.from("service_setlist").update({ order_index: item.order_index }).eq("id", other.id).select("id");
  if (!a.data?.length || !b.data?.length) {
    // desfaz se só um lado mudou
    if (a.data?.length) await supabase.from("service_setlist").update({ order_index: item.order_index }).eq("id", item.id);
    return { ok: false, error: "Só quem enviou (ou a mídia) pode mudar a ordem." };
  }
  refresh();
  return { ok: true };
}

const songSchema = z.object({
  title: z.string().trim().min(2, "Informe o nome da música.").max(150),
  artist: optionalText(120),
  lyrics: z.string().max(20000, "Letra muito longa."),
});

export type SongInput = z.input<typeof songSchema>;

export async function saveSong(id: string | null, input: SongInput): Promise<LouvorResult> {
  const me = await getCurrentProfile();
  if (!me || !hasAnyRole(me.roles, ["leader", "media"])) return { ok: false, error: "Somente líderes e mídia." };
  if (id && !idSchema.safeParse(id).success) return { ok: false, error: "Dados inválidos." };
  const p = songSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Confira os campos destacados.", fieldErrors: fieldErrorsOf(p.error.issues) };
  const slides = parseLyrics(p.data.lyrics);
  if (slides.length > 80) return { ok: false, error: "No máximo 80 slides.", fieldErrors: { lyrics: "No máximo 80 slides." } };
  const supabase = await createClient();
  const row = { title: p.data.title, artist: p.data.artist, lyrics_slides: slides };
  const res = id
    ? await supabase.from("songs").update(row).eq("id", id).select("id")
    : await supabase.from("songs").insert({ ...row, created_by: me.id }).select("id");
  if (res.error?.code === "23505") return { ok: false, error: "Essa música já está no acervo.", fieldErrors: { title: "Já existe no acervo." } };
  if (res.error || !res.data?.length) return { ok: false, error: "Não foi possível salvar. Só a mídia ou quem cadastrou pode editar." };
  refresh();
  return { ok: true, id: res.data[0].id as string };
}

export async function deleteSong(id: string): Promise<LouvorResult> {
  const me = await getCurrentProfile();
  if (!me || !hasRole(me.roles, "media") || !idSchema.safeParse(id).success) return { ok: false, error: "Somente a mídia exclui." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("songs").delete().eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, error: "Não foi possível excluir." };
  refresh();
  return { ok: true };
}
