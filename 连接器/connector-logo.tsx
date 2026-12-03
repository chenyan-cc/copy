import { Github, Link2 } from 'lucide-react';

export default function ConnectorLogo({ name }: { name: string }) {
  if (name === 'GitHub') return <Github strokeWidth={1.8} />;
  if (name === 'Figma') return <svg viewBox="0 0 32 48" aria-hidden="true"><path fill="#f24e1e" d="M8 0h8v16H8a8 8 0 010-16Z"/><path fill="#ff7262" d="M16 0h8a8 8 0 010 16h-8Z"/><path fill="#a259ff" d="M8 16h8v16H8a8 8 0 010-16Z"/><circle cx="24" cy="24" r="8" fill="#1abcfe"/><path fill="#0acf83" d="M8 32h8v8a8 8 0 11-8-8Z"/></svg>;
  if (name === 'Google Drive') return <svg viewBox="0 0 40 36" aria-hidden="true"><path fill="#00ac47" d="M13 1h13L13 24H0Z"/><path fill="#ffba00" d="M26 1l14 23H27L13 1Z"/><path fill="#2684fc" d="M0 24h40l-7 11H7Z"/></svg>;
  if (name === 'Notion') return <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="4" width="32" height="32" rx="4" fill="white"/><path d="M12 29V11h4l11 17V11m-3 0h6M9 11h7M9 29h7" stroke="#222" strokeWidth="2.4" fill="none"/></svg>;
  if (name === '飞书') return <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M3 8h14l12 13-9 8Z" fill="#00d1b2"/><path d="M3 13l17 16 15-13c6 12-10 25-21 17Z" fill="white"/></svg>;
  return <Link2 strokeWidth={2.4} />;
}
