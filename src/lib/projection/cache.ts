"use client";

import Dexie, { type Table } from "dexie";

/**
 * Cache local da projeção (IndexedDB): o roteiro do dia, o acervo e os fundos
 * ficam guardados para o culto seguir mesmo se a internet cair.
 */
class ProjectionDB extends Dexie {
  kv!: Table<{ key: string; value: unknown; savedAt: number }, string>;
  backgrounds!: Table<{ id: string; url: string; blob: Blob }, string>;

  constructor() {
    super("projecao");
    this.version(1).stores({ kv: "key", backgrounds: "id" });
  }
}

let db: ProjectionDB | null = null;
function getDb() {
  db ??= new ProjectionDB();
  return db;
}

export async function saveCache<T>(key: string, value: T) {
  try {
    await getDb().kv.put({ key, value, savedAt: Date.now() });
  } catch {
    /* navegador sem IndexedDB: segue sem cache */
  }
}

export async function readCache<T>(key: string): Promise<{ value: T; savedAt: number } | null> {
  try {
    const row = await getDb().kv.get(key);
    return row ? { value: row.value as T, savedAt: row.savedAt } : null;
  } catch {
    return null;
  }
}

/** Baixa o fundo uma vez e guarda o arquivo; devolve um endereço local (blob:). */
export async function cachedBackgroundUrl(id: string, url: string): Promise<string> {
  try {
    const d = getDb();
    const row = await d.backgrounds.get(id);
    if (row && row.url === url) return URL.createObjectURL(row.blob);
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    await d.backgrounds.put({ id, url, blob });
    return URL.createObjectURL(blob);
  } catch {
    return url;
  }
}
