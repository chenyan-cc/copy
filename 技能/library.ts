'use client';

import { useEffect, useState } from 'react';
import { skills } from './catalog';

export interface ImportedSkill {
  id: string;
  name: string;
  description: string;
  instruction: string;
}
interface Library {
  installed: string[];
  disabled: string[];
  imported: ImportedSkill[];
}
const initial: Library = { installed: skills.map(skill => skill.id), disabled: [], imported: [] };
export const createSkillDraft = '请先问我想把哪项重复任务做成技能，再帮我写成可导入的 SKILL.md，包含名称、用途、操作步骤和输出要求。';

export function useSkillLibrary(account: string) {
  const key = `pocket-skills:${account}`;
  const [stored, setStored] = useState({ key: '', library: initial });
  const library = stored.key === key ? stored.library : initial;
  useEffect(() => {
    let saved = initial;
    try {
      const value = JSON.parse(localStorage.getItem(key) || 'null');
      if (Array.isArray(value?.installed) && Array.isArray(value?.disabled) && Array.isArray(value?.imported)) saved = value;
    } catch {}
    setStored({ key, library: saved });
  }, [key]);

  function update(next: Library) {
    localStorage.setItem(key, JSON.stringify(next));
    setStored({ key, library: next });
  }

  function install(id: string) {
    update({ ...library, installed: [...new Set([...library.installed, id])], disabled: library.disabled.filter(item => item !== id) });
  }

  function setEnabled(ids: string[], enabled: boolean) {
    update({ ...library, disabled: enabled ? library.disabled.filter(id => !ids.includes(id)) : [...new Set([...library.disabled, ...ids])] });
  }

  function importSkill(skill: Omit<ImportedSkill, 'id'>) {
    update({ ...library, imported: [...library.imported, { ...skill, id: crypto.randomUUID() }] });
  }

  return { ...library, install, setEnabled, importSkill };
}

export type SkillLibrary = ReturnType<typeof useSkillLibrary>;
