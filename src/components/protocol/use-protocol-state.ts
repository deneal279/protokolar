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

/**
 * Stav rozpracovaného protokolu s automatickým ukládáním:
 * - každá změna se hned zapíše do telefonu (IndexedDB),
 * - po krátké pauze se odešle na server; bez signálu se zkusí znovu.
 */
export function useProtocolState(protocolId: string, initialFields: DraftFields, initialItems: ProtocolItem[], serverUpdatedAt: string) {
  const [fields, setFields] = useState(initialFields);
  const [items, setItems] = useState(initialItems);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const dirtyFields = useRef(false);
  const dirtyItems = useRef(new Set<string>());
  const deletedItems = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef(false);
  // Poslední stav pro ukládání (aktualizuje se přímo v update funkcích)
  const latest = useRef({ fields: initialFields, items: initialItems });
  const key = `protokol:${protocolId}`;

  const persistLocal = useCallback(() => {
    const copy: LocalCopy = {
      fields: latest.current.fields,
      items: latest.current.items,
      dirtyFields: dirtyFields.current,
      dirtyItems: [...dirtyItems.current],
      deletedItems: [...deletedItems.current],
      savedAt: Date.now(),
    };
    idbSet(key, copy).catch(() => {});
  }, [key]);

  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    if (saving.current) return false;
    if (!dirtyFields.current && !dirtyItems.current.size && !deletedItems.current.size) {
      setStatus("saved");
      return true;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setStatus("offline");
      return false;
    }
    saving.current = true;
    setStatus("saving");
    try {
      const { fields: f, items: its } = latest.current;
      const sendFields = dirtyFields.current;
      const sendItems = [...dirtyItems.current];
      const sendDeleted = [...deletedItems.current];
      dirtyFields.current = false;
      dirtyItems.current.clear();
      deletedItems.current.clear();

      const results = await Promise.all([
        sendFields ? saveDraftAction({ id: protocolId, ...f }) : Promise.resolve({ ok: true }),
        sendItems.length
          ? saveItemsAction(
              its
                .filter((i) => sendItems.includes(i.id))
                .map((i) => ({ ...i, protocol_id: protocolId }) as ItemInput),
            )
          : Promise.resolve({ ok: true }),
        ...sendDeleted.map((id) => deleteItemAction(id)),
      ]);
      const ok = results.every((r) => r.ok);
      if (!ok) {
        if (sendFields) dirtyFields.current = true;
        sendItems.forEach((id) => dirtyItems.current.add(id));
        sendDeleted.forEach((id) => deletedItems.current.add(id));
        setStatus("error");
      } else if (!dirtyFields.current && !dirtyItems.current.size && !deletedItems.current.size) {
        setStatus("saved");
        idbDel(key).catch(() => {});
      }
      return ok;
    } catch {
      setStatus(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error");
      return false;
    } finally {
      saving.current = false;
      persistLocal();
    }
  }, [key, persistLocal, protocolId]);

  const schedule = useCallback(() => {
    persistLocal();
    setStatus((s) => (s === "offline" ? s : "saving"));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 900);
  }, [flush, persistLocal]);

  // Obnova z telefonu (např. po výpadku signálu nebo zavření prohlížeče)
  useEffect(() => {
    idbGet<LocalCopy>(key)
      .then((local) => {
        if (!local) return;
        const pending = local.dirtyFields || local.dirtyItems.length || local.deletedItems.length;
        if (pending && local.savedAt > new Date(serverUpdatedAt).getTime()) {
          setFields(local.fields);
          setItems(local.items);
          latest.current = { fields: local.fields, items: local.items };
          dirtyFields.current = local.dirtyFields;
          local.dirtyItems.forEach((i) => dirtyItems.current.add(i));
          local.deletedItems.forEach((i) => deletedItems.current.add(i));
          setTimeout(() => void flush(), 300);
        } else {
          idbDel(key).catch(() => {});
        }
      })
      .catch(() => {});
    const online = () => void flush();
    const retry = setInterval(() => {
      if (dirtyFields.current || dirtyItems.current.size || deletedItems.current.size) void flush();
    }, 20_000);
    window.addEventListener("online", online);
    const hide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", hide);
      clearInterval(retry);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateFields = useCallback(
    (patch: Partial<DraftFields> | ((f: DraftFields) => Partial<DraftFields>)) => {
      setFields((f) => {
        const p = typeof patch === "function" ? patch(f) : patch;
        const next = { ...f, ...p };
        latest.current.fields = next;
        return next;
      });
      dirtyFields.current = true;
      schedule();
    },
    [schedule],
  );

  const updateItem = useCallback(
    (id: string, patch: Partial<ProtocolItem> | ((i: ProtocolItem) => Partial<ProtocolItem>)) => {
      setItems((list) => {
        const next = list.map((i) => (i.id === id ? { ...i, ...(typeof patch === "function" ? patch(i) : patch) } : i));
        latest.current.items = next;
        return next;
      });
      dirtyItems.current.add(id);
      schedule();
    },
    [schedule],
  );

  const addItem = useCallback(
    (item: ProtocolItem) => {
      setItems((list) => {
        const next = [...list, item];
        latest.current.items = next;
        return next;
      });
      dirtyItems.current.add(item.id);
      schedule();
    },
    [schedule],
  );

  const removeItem = useCallback(
    (id: string) => {
      setItems((list) => {
        const next = list.filter((i) => i.id !== id).map((i, idx) => ({ ...i, position: idx }));
        latest.current.items = next;
        next.forEach((i) => dirtyItems.current.add(i.id));
        return next;
      });
      dirtyItems.current.delete(id);
      deletedItems.current.add(id);
      schedule();
    },
    [schedule],
  );

  const bulkUpdateItems = useCallback(
    (fn: (i: ProtocolItem) => Partial<ProtocolItem> | null) => {
      setItems((list) => {
        const next = list.map((i) => {
          const p = fn(i);
          if (!p) return i;
          dirtyItems.current.add(i.id);
          return { ...i, ...p };
        });
        latest.current.items = next;
        return next;
      });
      schedule();
    },
    [schedule],
  );

  return { fields, items, status, updateFields, updateItem, addItem, removeItem, bulkUpdateItems, flush };
}
