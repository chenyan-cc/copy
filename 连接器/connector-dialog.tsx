'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export default function ConnectorDialog({ title, subtitle, action, children, onClose }: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={title} onCancel={event => { event.preventDefault(); onClose(); }}
      className="connector-dialog">
      <header className="connector-dialog-header">
        <div className="connector-dialog-heading"><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        {action}
        <button type="button" className="connector-dialog-close" onClick={onClose} aria-label="关闭"><X size={20} /></button>
      </header>
      <div className="connector-dialog-body">{children}</div>
    </dialog>
  );
}
