export interface MasterGoConnection {
  enabled: boolean;
  checkedAt: string;
}

export async function connectorRequest<T>(method = 'GET', body?: object, signal?: AbortSignal): Promise<T> {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('请先登录口袋画匠');
  const response = await fetch('/api/connectors', {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '连接器请求失败');
  return data;
}

export const primaryButton = 'rounded-lg bg-[#00c8d4] px-4 py-2 text-sm font-medium text-[#111113] hover:bg-[#39d8e0] disabled:opacity-45';
export const secondaryButton = 'rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-200 hover:bg-white/5 disabled:opacity-45';
export const field = 'mt-2 w-full rounded-lg border border-white/10 bg-[#141416] px-3 py-2.5 text-sm text-white outline-none focus:border-[#00c8d4]';
