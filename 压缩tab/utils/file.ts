export function formatBytes(bytes: number) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

export function getOutputFileName(fileName: string, mimeType?: string) {
  const sourceExtension = fileName.split('.').pop() || 'png';
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType?.split('/')[1] || sourceExtension;
  return `${fileName.replace(/\.[^.]+$/, '')}-compressed.${extension}`;
}
