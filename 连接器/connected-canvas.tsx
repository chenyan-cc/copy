'use client';

import { useState, type ComponentType } from 'react';
import { Link2 } from 'lucide-react';
import type { PortableCanvasEditorProps } from '@/画布tab/canvas-editor';
import CanvasImport from './canvas-import';
import WorkCanvasImport from '@/工作模式/canvas-import';
import './connectors.css';

function ImportControl({ insertReferenceImage }: { insertReferenceImage: (image: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <WorkCanvasImport insert={insertReferenceImage} />
      <button type="button" className="portable-secondary-button" onClick={() => setOpen(true)}>
        <Link2 size={15} className="mr-1 inline-block" aria-hidden /> 导入设计稿
      </button>
      {open && <CanvasImport onClose={() => setOpen(false)} onInsert={insertReferenceImage} />}
    </>
  );
}

export default function ConnectedCanvas({ Editor }: { Editor: ComponentType<PortableCanvasEditorProps> }) {
  return <Editor renderHeaderAction={insertReferenceImage => <ImportControl insertReferenceImage={insertReferenceImage} />} />;
}
