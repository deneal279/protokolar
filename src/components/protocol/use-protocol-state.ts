"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { get as idbGet, set as idbSet, del as idbDel } from "idb-keyval";
import { saveDraftAction, saveItemsAction, deleteItemAction, type ItemInput } from "@/lib/actions/protocols";
import type { FieldMeta, ProtocolItem } from "@/lib/protocol/types";

export interface DraftFields {
  data: Record<string, unknown>;
  ai_meta: Record<string, FieldMeta>;
  inspection_date: string;
  next_due_date: string | null;
  customer_absent: boolean;
  customer_absent_note: string | null;
}

export type SaveStatus = "saved" | "saving" | "offline" | "error";

interface LocalCopy {
  fields: DraftFields;
  items: ProtocolItem[];
  dirtyFields: boolean;
  dirtyItems: string[];
  deletedItems: string[];
  savedAt: number;
}

/** O kolik smí být server „novější“ než kopie v telefonu, aby se kopie ještě obnovila (nepřesné hodiny telefonu). */
const LOCAL_TOLERANCE_MS = 60 * 60_000;
const RETRY_MS = 10_000;

const isOffline = () => typeof navigator !== "undefined" && !navigator.onLine;

/**
 * Stav rozpracovaného protokolu s automatickým ukládáním:
 * - každá změna se hned zapíše do telefonu (IndexedDB),
 * - po krátké pauze se odešle na server; bez signálu se zkouší znovu, dokud se neuloží.
 * Změna přestane být „neuložená“ až ve chvíli, kdy ji server potvrdí.
 */
export function useProtocolState(protocolId: string, initialFields: DraftFields, initialItems: ProtocolItem[], serverUpdatedAt: string) {
  const [fields, setFields] = useState(initialFields);
  const [items, setItems] = useState(initialItems);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const dirtyFields = useRef(false);
  const dirtyItems = useRef(new Set<string>());
  const deletedItems = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef<Promise<boolean> | null>(null);
  const latest = useRef({ fields: initialFields, items: initialItems });
  const key = `protokol:${protocolId}`;

  const pending = () => dirtyFields.current || dirtyItems.current.size > 0 || deletedItems.current.size > 0;

  const persistLocal = useCallback(() => {
    if (!pending()) {
      idbDel(key).catch(() => {});
      return;
    }
    const copy: LocalCopy = {
      ...latest.current,
      dirtyFields: dirtyFields.current,
      dirtyItems: [...dirtyItems.current],
      deletedItems: [...deletedItems.current],
      savedAt: Date.now(),
    };
    idbSet(key, copy).catch(() => {});
  }, [key]);

  /** Jedno odeslání všech neuložených změn. Co se nepovede, zůstane označené jako neuložené. */
  const sendOnce = useCallback(async (): Promise<boolean> => {
    const { fields: f, items: its } = latest.current;
    const sendFields = dirtyFields.current;
    const sendItems = [...dirtyItems.current];
    const sendDeleted = [...deletedItems.current];
    dirtyFields.current = false;
    dirtyItems.current.clear();
    deletedItems.current.clear();

    const attempt = async (run: () => Promise<{ ok: boolean }>, restore: () => void) => {
      try {
        if ((await run()).ok) return true;
      } catch {
        // výpadek signálu – zkusí se znovu
      }
      restore();
      return false;
    };
    const rows = its.filter((i) => sendItems.includes(i.id)).map((i) => ({ ...i, protocol_id: protocolId }) as ItemInput);
    const results = await Promise.all([
      sendFields ? attempt(() => saveDraftAction({ id: protocolId, ...f }), () => { dirtyFields.current = true; }) : true,
      rows.length
        ? attempt(() => saveItemsAction(rows), () => rows.forEach((r) => { if (!deletedItems.current.has(r.id)) dirtyItems.current.add(r.id); }))
        : true,
      ...sendDeleted.map((id) => attempt(() => deleteItemAction(id), () => deletedItems.current.add(id))),
    ]);
    return results.every(Boolean);
  }, [protocolId]);

  /** Uloží vše, co ještě není na serveru. Vrací true, jen když je opravdu všechno uložené. */
  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    // Běží-li už ukládání, počkat na něj a pak dořešit zbytek
    while (saving.current) await saving.current;
    if (!pending()) {
      setStatus("saved");
      return true;
    }
    if (isOffline()) {
      setStatus("offline");
      return false;
    }
    setStatus("saving");
    const run = (async () => {
      let ok = true;
      // Změny provedené během ukládání odeslat hned další dávkou
      while (ok && pending()) ok = await sendOnce();
      return ok;
    })();
    saving.current = run;
    const ok = await run;
    saving.current = null;
    persistLocal();
    setStatus(ok ? "saved" : isOffline() ? "offline" : "error");
    return ok;
  }, [persistLocal, sendOnce]);

  const schedule = useCallback(() => {
    persistLocal();
    setStatus((s) => (s === "offline" ? s : "saving"));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 900);
  }, [flush, persistLocal]);

  const applyFields = useCallback((next: DraftFields) => {
    latest.current = { ...latest.current, fields: next };
    setFields(next);
  }, []);
  const applyItems = useCallback((next: ProtocolItem[]) => {
    latest.current = { ...latest.current, items: next };
    setItems(next);
  }, []);

  // Obnova z telefonu (např. po výpadku signálu nebo zavření prohlížeče)
  useEffect(() => {
    idbGet<LocalCopy>(key)
      .then((local) => {
        if (!local) return;
        const has = local.dirtyFields || local.dirtyItems.length || local.deletedItems.length;
        if (!has || local.savedAt + LOCAL_TOLERANCE_MS < new Date(serverUpdatedAt).getTime()) {
          idbDel(key).catch(() => {});
          return;
        }
        // Obnovit jen to, co se nestihlo uložit; zbytek platí ze serveru
        if (local.dirtyFields && !dirtyFields.current) {
          applyFields(local.fields);
          dirtyFields.current = true;
        }
        const gone = new Set(local.deletedItems);
        const mine = new Map(local.items.filter((i) => local.dirtyItems.includes(i.id) && !dirtyItems.current.has(i.id)).map((i) => [i.id, i]));
        const merged = latest.current.items.filter((i) => !gone.has(i.id)).map((i) => mine.get(i.id) ?? i);
        for (const [id, i] of mine) if (!merged.some((x) => x.id === id)) merged.push(i);
        applyItems(merged.sort((a, b) => a.position - b.position));
        mine.forEach((_, id) => dirtyItems.current.add(id));
        gone.forEach((id) => deletedItems.current.add(id));
        setTimeout(() => void flush(), 300);
      })
      .catch(() => {});
    const retryNow = () => {
      if (pending()) void flush();
    };
    const retry = setInterval(retryNow, RETRY_MS);
    const hide = () => {
      if (document.visibilityState === "hidden") retryNow();
    };
    window.addEventListener("online", retryNow);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("online", retryNow);
      document.removeEventListener("visibilitychange", hide);
      clearInterval(retry);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateFields = useCallback(
    (patch: Partial<DraftFields> | ((f: DraftFields) => Partial<DraftFields>)) => {
      const f = latest.current.fields;
      dirtyFields.current = true;
      applyFields({ ...f, ...(typeof patch === "function" ? patch(f) : patch) });
      schedule();
    },
    [applyFields, schedule],
  );

  const updateItem = useCallback(
    (id: string, patch: Partial<ProtocolItem> | ((i: ProtocolItem) => Partial<ProtocolItem>)) => {
      // Položka mezitím smazaná (např. AI odpověděla pozdě) → nic
      if (!latest.current.items.some((i) => i.id === id)) return;
      dirtyItems.current.add(id);
      applyItems(latest.current.items.map((i) => (i.id === id ? { ...i, ...(typeof patch === "function" ? patch(i) : patch) } : i)));
      schedule();
    },
    [applyItems, schedule],
  );

  const addItem = useCallback(
    (item: ProtocolItem) => {
      dirtyItems.current.add(item.id);
      applyItems([...latest.current.items, item]);
      schedule();
    },
    [applyItems, schedule],
  );

  const removeItem = useCallback(
    (id: string) => {
      const next = latest.current.items
        .filter((i) => i.id !== id)
        .map((i, idx) => {
          if (i.position === idx) return i;
          dirtyItems.current.add(i.id);
          return { ...i, position: idx };
        });
      dirtyItems.current.delete(id);
      deletedItems.current.add(id);
      applyItems(next);
      schedule();
    },
    [applyItems, schedule],
  );

  const bulkUpdateItems = useCallback(
    (fn: (i: ProtocolItem) => Partial<ProtocolItem> | null) => {
      applyItems(
        latest.current.items.map((i) => {
          const p = fn(i);
          if (!p) return i;
          dirtyItems.current.add(i.id);
          return { ...i, ...p };
        }),
      );
      schedule();
    },
    [applyItems, schedule],
  );

  return { fields, items, status, updateFields, updateItem, addItem, removeItem, bulkUpdateItems, flush };
}
