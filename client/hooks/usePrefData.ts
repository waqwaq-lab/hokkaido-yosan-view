'use client';

import { useCallback, useEffect, useState } from 'react';
import { withBase } from '@/app/lib/site-url';

/** 静的に配る道のデータを1回だけ読む（札幌市版で追加し、北海道版でも使う）。path が null の間は読まない。undefined=読み込み中、null=失敗 */
const cache = new Map<string, unknown>();
export function usePrefData<T>(path: string | null): { data: T | null | undefined; retry: () => void } {
  const [data, setData] = useState<T | null | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (path === null) return;
    if (cache.has(path)) { setData(cache.get(path) as T); return; }
    const controller = new AbortController();
    setData(undefined);
    fetch(withBase(path), { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() as Promise<T>; })
      .then(json => { cache.set(path, json); if (!controller.signal.aborted) setData(json); })
      .catch(() => { if (!controller.signal.aborted) setData(null); });
    return () => controller.abort();
  }, [path, attempt]);
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  return { data, retry };
}
