import "server-only";

import type { RequestView } from "@/components/briefing/request-card";
import type { createClient } from "@/lib/supabase/server";

/** Gera links temporários (1h) para as prévias privadas. */
export async function withSignedPreviews(supabase: Awaited<ReturnType<typeof createClient>>, rows: RequestView[]) {
  const paths = rows.map((r) => r.preview_url).filter((p): p is string => !!p);
  if (paths.length === 0) return rows;
  const { data } = await supabase.storage.from("media-previews").createSignedUrls(paths, 3600);
  const map = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return rows.map((r) => ({ ...r, previewSignedUrl: r.preview_url ? (map.get(r.preview_url) ?? null) : null }));
}
