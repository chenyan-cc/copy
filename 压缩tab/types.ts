export type CompressionMode = 'large' | 'batch';
export type OutputFormat = 'image/jpeg' | 'image/webp' | 'image/png';

export interface LocalImage {
  file: File;
  sourceUrl: string;
  resultUrl?: string;
  resultBlob?: Blob;
  width: number;
  height: number;
}

export interface BatchImage {
  id: string;
  file: File;
  previewUrl: string;
  status: 'waiting' | 'compressing' | 'done' | 'error';
  resultUrl?: string;
  resultBlob?: Blob;
  error?: string;
}
