import { useCallback, useEffect, useRef, useState } from 'react';
import { uid } from '../utils/fileUtils';

const signature = (f) => `${f.name}-${f.size}-${f.lastModified}`;

/**
 * Keeps a list of selected files with preview URLs and per-file status.
 * Handles de-duplication, max-file limits, re-ordering and URL cleanup.
 */
export default function useFileList({ maxFiles = Infinity } = {}) {
  const [items, setItems] = useState([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Revoke every preview URL when the tool is closed.
  useEffect(
    () => () => itemsRef.current.forEach((item) => URL.revokeObjectURL(item.preview)),
    []
  );

  const add = useCallback(
    (files) => {
      const current = itemsRef.current;
      const seen = new Set(current.map((i) => signature(i.file)));
      const fresh = [];
      let duplicates = 0;
      files.forEach((file) => {
        const sig = signature(file);
        if (seen.has(sig)) {
          duplicates += 1;
          return;
        }
        seen.add(sig);
        fresh.push(file);
      });
      const room = Math.max(0, maxFiles - current.length);
      const accepted = fresh.slice(0, room);
      const newItems = accepted.map((file) => ({
        id: uid(),
        file,
        preview: URL.createObjectURL(file),
        status: 'idle',
        progress: null,
        result: null,
        error: null,
      }));
      const next = [...current, ...newItems];
      itemsRef.current = next;
      setItems(next);
      return { added: accepted.length, duplicates, overLimit: fresh.length - accepted.length };
    },
    [maxFiles]
  );

  const remove = useCallback((id) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const clear = useCallback(() => {
    setItems((prev) => {
      prev.forEach((i) => URL.revokeObjectURL(i.preview));
      return [];
    });
  }, []);

  const update = useCallback((id, patch) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }, []);

  const updateAll = useCallback((patch) => {
    setItems((prev) => prev.map((i) => ({ ...i, ...patch })));
  }, []);

  const move = useCallback((from, to) => {
    setItems((prev) => {
      if (to < 0 || to >= prev.length || from === to) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }, []);

  return { items, add, remove, clear, update, updateAll, move };
}
