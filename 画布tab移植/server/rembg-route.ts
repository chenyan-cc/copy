import { spawn } from 'node:child_process';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 300;

const REMOVE_BG_MODEL = 'remove-bg';
const LOCAL_MODELS = ['birefnet-general-lite'];
const ALLOWED_MODELS = new Set([...LOCAL_MODELS, REMOVE_BG_MODEL]);

function decodeDataUrl(source: string) {
  if (!source.startsWith('data:image/')) return null;
  const commaIndex = source.indexOf(',');
  if (commaIndex < 0 || !source.slice(0, commaIndex).includes(';base64')) return null;
  return Buffer.from(source.slice(commaIndex + 1), 'base64');
}

async function readSource(source: string) {
  const data = decodeDataUrl(source);
  if (data) return data;
  if (!/^https?:\/\//i.test(source)) {
    throw new Error('图片来源无法读取，请重新上传图片后再试');
  }
  const response = await fetch(source, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`图片下载失败（${response.status}）`);
  return Buffer.from(await response.arrayBuffer());
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function isRemoveBgConfigError(error: unknown) {
  return error instanceof Error && error.message.includes('REMOVE_BG_API_KEY');
}

function removeBackground(input: Buffer, model: string) {
  return new Promise<Buffer>((resolve, reject) => {
    const root = process.cwd();
    const python = path.join(root, '画布tab', '.venv', 'bin', 'python3');
    const script = path.join(root, '画布tab', 'rembg_remove.py');
    const child = spawn(python, [script, model], { cwd: root, stdio: ['pipe', 'pipe', 'pipe'] });
    const output: Buffer[] = [];
    const errors: Buffer[] = [];
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error('rembg 处理超时，请重试'));
    }, 240000);

    child.stdout.on('data', (chunk: Buffer) => output.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => errors.push(chunk));
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(new Error(`无法启动 rembg：${error.message}`));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0 && output.length) resolve(Buffer.concat(output));
      else reject(new Error(Buffer.concat(errors).toString('utf8').trim() || `rembg 处理失败（${code}）`));
    });
    child.stdin.end(input);
  });
}

async function removeBackgroundWithRetry(input: Buffer, model: string) {
  try {
    return await removeBackground(input, model);
  } catch (firstError) {
    await wait(500);
    try {
      return await removeBackground(input, model);
    } catch (secondError) {
      throw secondError instanceof Error ? secondError : firstError;
    }
  }
}

async function removeBackgroundWithFallback(input: Buffer, preferredModel: string) {
  const models = [
    ...(LOCAL_MODELS.includes(preferredModel) ? [preferredModel] : []),
    ...LOCAL_MODELS.filter((model) => model !== preferredModel),
  ];
  let lastError: unknown;

  for (const model of models) {
    try {
      return await removeBackgroundWithRetry(input, model);
    } catch (error) {
      lastError = error;
      console.warn(`[rembg] ${model} failed`, error);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('一键抠图失败');
}

async function removeBackgroundWithRemoveBg(input: Buffer, size: 'preview' = 'preview') {
  const apiKey = process.env.REMOVE_BG_API_KEY;
  if (!apiKey) {
    throw new Error('高质量体验未配置 REMOVE_BG_API_KEY');
  }

  const formData = new FormData();
  formData.append('image_file', new Blob([new Uint8Array(input)], { type: 'image/png' }), 'canvas-image.png');
  formData.append('size', size);
  formData.append('format', 'png');

  const response = await fetch('https://api.remove.bg/v1.0/removebg', {
    method: 'POST',
    headers: { 'X-Api-Key': apiKey },
    body: formData,
    signal: AbortSignal.timeout(120000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(errorText || `remove.bg 处理失败（${response.status}）`);
  }

  return Buffer.from(await response.arrayBuffer());
}

async function removeBackgroundWithRemoveBgSmart(input: Buffer) {
  return { output: await removeBackgroundWithRemoveBg(input, 'preview'), provider: 'remove-bg-preview' };
}

export async function POST(request: NextRequest) {
  try {
    const { image, model } = await request.json();
    if (!image || typeof image !== 'string') {
      return NextResponse.json({ error: '缺少图片参数' }, { status: 400 });
    }
    const rembgModel = typeof model === 'string' && ALLOWED_MODELS.has(model) ? model : 'birefnet-general-lite';
    const input = await readSource(image);
    const isHighQuality = rembgModel === REMOVE_BG_MODEL;
    let provider = 'local';
    let output: Buffer;

    if (isHighQuality) {
      try {
        const highQualityResult = await removeBackgroundWithRemoveBgSmart(input);
        output = highQualityResult.output;
        provider = highQualityResult.provider;
      } catch (error) {
        if (isRemoveBgConfigError(error)) throw error;
        console.warn('[rembg] remove.bg failed, fallback to local models', error);
        output = await removeBackgroundWithFallback(input, 'birefnet-general-lite');
        provider = 'local-fallback';
      }
    } else {
      output = await removeBackgroundWithFallback(input, rembgModel);
    }

    return new NextResponse(new Uint8Array(output), {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'no-store',
        'X-Rembg-Provider': provider,
      },
    });
  } catch (error) {
    console.error('[rembg]', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '一键抠图失败' },
      { status: 500 },
    );
  }
}
