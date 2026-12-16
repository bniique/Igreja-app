import "server-only";

import { postersPublicPrefix } from "@/app/app/mural/schema";
import type { createClient } from "@/lib/supabase/server";

type Server = Awaited<ReturnType<typeof createClient>>;

/** Caminho do arquivo dentro do bucket, ou null se a URL não é um cartaz nosso. */
export function posterPath(url: string | null | undefined) {
  const prefix = postersPublicPrefix();
  if (!url || !url.startsWith(prefix)) return null;
  return decodeURIComponent(url.slice(prefix.length).split("?")[0]);
}

/** Apaga a imagem do Storage se nenhum aviso ou banner de culto ainda usa ela. */
export async function removePosterIfUnused(supabase: Server, url: string | null | undefined) {
  const path = posterPath(url);
  if (!path || !url) return;
  const [a, b, c, d] = await Promise.all([
    supabase.from("announcements").select("id", { count: "exact", head: true }).eq("poster_url", url),
    supabase.from("service_banner_changes").select("id", { count: "exact", head: true }).eq("banner_url", url),
    supabase.from("service_schedules").select("id", { count: "exact", head: true }).eq("banner_url", url),
    supabase.from("mural_requests").select("id", { count: "exact", head: true }).eq("image_url", url),
  ]);
  if ((a.count ?? 0) > 0 || (b.count ?? 0) > 0 || (c.count ?? 0) > 0 || (d.count ?? 0) > 0) return;
  const { error } = await supabase.storage.from("posters").remove([path]);
  if (error) console.error("Falha ao apagar imagem", error);
}
