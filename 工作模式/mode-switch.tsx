'use client';
import { BriefcaseBusiness, Sparkles } from 'lucide-react';
import type { Mode } from './types';
import './workspace.css';
export default function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return <div className="mode-switch" role="tablist" aria-label="生成模式"><button className={mode === 'creation' ? 'active' : ''} role="tab" aria-selected={mode === 'creation'} onClick={() => onChange('creation')}><Sparkles size={16} />创作模式</button><button className={mode === 'work' ? 'active' : ''} role="tab" aria-selected={mode === 'work'} onClick={() => onChange('work')}><BriefcaseBusiness size={16} />工作模式</button></div>;
}
