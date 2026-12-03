'use client';

import { useState } from 'react';
import ConnectorDialog from './connector-dialog';
import { connectorRequest, field, primaryButton, secondaryButton } from './client';

export default function CanvasImport({ onClose, onInsert }: {
  onClose: () => void;
  onInsert: (image: string) => Promise<void>;
}) {
  const [link, setLink] = useState('');
  const [image, setImage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function perform(mode: 'preview' | 'insert') {
    setBusy(true);
    setError('');
    try {
      if (mode === 'preview') {
        setImage('');
        const result = await connectorRequest<{ image: string }>('POST', { action: 'preview', link });
        setImage(result.image);
      } else {
        await onInsert(image);
        onClose();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '导入失败');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConnectorDialog title="导入 MasterGo 设计稿" onClose={() => { if (!busy) onClose(); }}>
      <form className="p-5" onSubmit={event => { event.preventDefault(); void perform('preview'); }}>
        <label className="block text-sm">
          设计稿链接
          <input autoFocus type="url" required disabled={busy} value={link} maxLength={2048}
            placeholder="https://mastergo.com/goto/…"
            onChange={event => { setLink(event.target.value); setImage(''); setError(''); }} className={field} />
        </label>
        <p className="mt-2 text-sm text-zinc-400">粘贴选中画板的分享链接，导入为 PNG 参考图。</p>
        {image && <img src={image} alt="MasterGo 画板预览" className="mt-4 max-h-[45vh] w-full rounded-lg bg-[#141416] object-contain" />}
        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
        <div className="mt-5 flex gap-2">
          <button className={image ? secondaryButton : primaryButton} disabled={busy || !link.trim()}>
            {busy ? '处理中…' : '预览设计稿'}
          </button>
          {image && <button type="button" className={primaryButton} disabled={busy} onClick={() => void perform('insert')}>加入画布</button>}
        </div>
      </form>
    </ConnectorDialog>
  );
}
