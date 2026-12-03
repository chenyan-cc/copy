import { optimise } from '@jsquash/oxipng';

self.onmessage = async (event: MessageEvent<{ data: ArrayBuffer; level: number }>) => {
  try {
    const result = await optimise(event.data.data, { level: event.data.level });
    self.postMessage({ result }, { transfer: [result] });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'PNG 优化失败' });
  }
};
