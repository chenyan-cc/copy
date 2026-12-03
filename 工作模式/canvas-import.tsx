'use client';
import { useEffect, useRef, useState } from 'react';
export default function WorkCanvasImport({ insert }: { insert: (image: string) => Promise<void> }) {
  const latestInsert = useRef(insert); latestInsert.current = insert;
  const started = useRef(false); const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (started.current) return;
    const id = window.location.pathname.split('/').filter(Boolean).at(-1);
    const key = `work-canvas-import:${id}`;
    const image = sessionStorage.getItem(key);
    if (!image) return;
    started.current = true;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function perform(attempt: number) {
      try { await latestInsert.current(image!); sessionStorage.removeItem(key); if (!disposed) setError(''); }
      catch (cause) {
        if (disposed) return;
        if (attempt < 20 && cause instanceof Error && cause.message.includes('正在加载')) {
          timer = setTimeout(() => void perform(attempt + 1), 300);
        } else { setError('工作图片导入失败'); started.current = false; }
      }
    }
    timer = setTimeout(() => void perform(0), 0);
    return () => { disposed = true; if (timer) clearTimeout(timer); started.current = false; };
  }, [retry]);
  return error ? <button type="button" className="portable-secondary-button" onClick={() => setRetry(value => value + 1)}>{error} · 重试</button> : null;
}
