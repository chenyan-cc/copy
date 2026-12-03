import type { ImportedSkill } from './library';

const maxMarkdownSize = 12000;
const isSkillFile = (name: string) => /(?:^|\/)SKILL\.md$/i.test(name) && !name.startsWith('__MACOSX/');

async function zipMarkdown(file: File) {
  if (file.size > 10 * 1024 * 1024) throw new Error('ZIP 文件不能超过 10 MB。');
  const bytes = await file.arrayBuffer();
  const data = new DataView(bytes);
  try {
    let end = bytes.byteLength - 22;
    while (end >= Math.max(0, bytes.byteLength - 65557) && (data.getUint32(end, true) !== 0x06054b50 || end + 22 + data.getUint16(end + 20, true) !== bytes.byteLength)) end--;
    if (end < Math.max(0, bytes.byteLength - 65557) || data.getUint16(end + 4, true) || data.getUint16(end + 6, true)) throw new Error();
    const count = data.getUint16(end + 10, true);
    if (count > 2048) throw new Error();
    let cursor = data.getUint32(end + 16, true);
    const entries: { offset: number; size: number; expanded: number; method: number; flags: number }[] = [];
    for (let index = 0; index < count; index++) {
      if (cursor + 46 > end || data.getUint32(cursor, true) !== 0x02014b50) throw new Error();
      const length = data.getUint16(cursor + 28, true);
      const name = new TextDecoder().decode(new Uint8Array(bytes, cursor + 46, length));
      if (isSkillFile(name)) entries.push({ offset: data.getUint32(cursor + 42, true), size: data.getUint32(cursor + 20, true), expanded: data.getUint32(cursor + 24, true), method: data.getUint16(cursor + 10, true), flags: data.getUint16(cursor + 8, true) });
      cursor += 46 + length + data.getUint16(cursor + 30, true) + data.getUint16(cursor + 32, true);
    }
    if (entries.length !== 1) throw new Error('ZIP 中需包含且仅包含一个 SKILL.md。');
    const { offset, size, expanded, method, flags } = entries[0];
    if (expanded > maxMarkdownSize) throw new Error('SKILL.md 不能超过 12 KB。');
    if ((flags & 1) || ![0, 8].includes(method) || data.getUint32(offset, true) !== 0x04034b50) throw new Error();
    const start = offset + 30 + data.getUint16(offset + 26, true) + data.getUint16(offset + 28, true);
    if (start + size > end) throw new Error();
    const compressed = new Blob([bytes.slice(start, start + size)]);
    const stream = method === 8 ? compressed.stream().pipeThrough(new DecompressionStream('deflate-raw')) : compressed.stream();
    const reader = stream.getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let actual = 0;
    let output = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        actual += value.byteLength;
        if (actual > expanded || actual > maxMarkdownSize) throw new Error();
        output += decoder.decode(value, { stream: true });
      }
      if (actual !== expanded) throw new Error();
      return output + decoder.decode();
    } finally { await reader.cancel(); }
  } catch (error) {
    throw new Error(error instanceof Error && /SKILL\.md/.test(error.message) ? error.message : '无法读取 ZIP，请选择未加密的标准 ZIP 文件。');
  }
}

export async function readSkill(files: File[], fromFolder: boolean): Promise<Omit<ImportedSkill, 'id'>> {
  const matches = fromFolder ? files.filter(file => isSkillFile(file.webkitRelativePath || file.name)) : files;
  if (matches.length !== 1) throw new Error(fromFolder ? '文件夹中需包含且仅包含一个 SKILL.md。' : '请每次导入一个技能文件。');
  const file = matches[0];
  const isZip = !fromFolder && /\.zip$/i.test(file.name);
  if (!isZip && (!/\.md$/i.test(file.name) || file.size > maxMarkdownSize)) throw new Error('请选择 ZIP 或 12 KB 以内的 Markdown 技能文件。');
  const instruction = (isZip ? await zipMarkdown(file) : await file.text()).trim();
  const header = instruction.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  function field(key: string) {
    const match = header?.[1].match(new RegExp('^' + key + ':[ \\t]*([^\\r\\n]*)(?:\\r?\\n((?:[ \\t]+[^\\r\\n]*(?:\\r?\\n|$))*))?', 'm'));
    const value = match?.[1].trim() || '';
    if (/^[>|][-+]?\d?$/.test(value)) return (match?.[2] || '').trim().replace(/\s+/g, ' ');
    return value.replace(/^(['"])(.*)\1$/, '$2').trim();
  }
  const name = field('name');
  const description = field('description');
  if (!name || !description || !header || !instruction.slice(header[0].length).trim()) throw new Error('Markdown 需包含 YAML 格式的 name、description 和技能正文。');
  return { name: name.slice(0, 80), description: description.slice(0, 160), instruction };
}

export async function droppedSkills(items: DataTransferItemList, files: FileList) {
  const entries = Array.from(items).map(item => item.webkitGetAsEntry?.()).filter((entry): entry is FileSystemEntry => Boolean(entry));
  if (!entries.some(entry => entry.isDirectory)) return { files: Array.from(files), folder: false };
  if (entries.length !== 1) throw new Error('请每次拖入一个技能文件夹。');
  const found: File[] = [];
  let visited = 0;
  async function visit(entry: FileSystemEntry) {
    if (++visited > 2048) throw new Error('文件夹内容过多。');
    if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      while (true) {
        const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
        if (!batch.length) return;
        for (const child of batch) await visit(child);
      }
    }
    if (entry.isFile && isSkillFile(entry.name)) found.push(await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject)));
  }
  await visit(entries[0]);
  return { files: found, folder: true };
}
