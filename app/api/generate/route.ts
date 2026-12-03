import { NextRequest, NextResponse } from 'next/server';
import * as qiniu from 'qiniu';
import { Readable } from 'stream';
import { prisma } from '@/lib/prisma';

const DEFAULT_MODEL = 'doubao-seedream-5-0-260128';

// 标清 720P：最小可用尺寸（满足 API 最低 3,686,400 像素限制）
const RATIO_TO_SIZE_720P: Record<string, string> = {
  '21:9': '2940x1260',
  '16:9': '2560x1440',
  '3:2':  '2352x1568',
  '4:3':  '2220x1665',
  '1:1':  '1920x1920',
  '3:4':  '1665x2220',
  '2:3':  '1568x2352',
  '9:16': '1440x2560',
};

// 高清 1080P：中档尺寸（约 5.7MP）
const RATIO_TO_SIZE_1080P: Record<string, string> = {
  '21:9': '3675x1575',
  '16:9': '3200x1800',
  '3:2':  '2940x1960',
  '4:3':  '2772x2079',
  '1:1':  '2400x2400',
  '3:4':  '2079x2772',
  '2:3':  '1960x2940',
  '9:16': '1800x3200',
};

// 高清 2K：高质量尺寸（约 8.3MP）
const RATIO_TO_SIZE_2K: Record<string, string> = {
  '21:9': '4410x1890',
  '16:9': '3840x2160',
  '3:2':  '3528x2352',
  '4:3':  '3328x2496',
  '1:1':  '2880x2880',
  '3:4':  '2496x3328',
  '2:3':  '2352x3528',
  '9:16': '2160x3840',
};

const DEFAULT_SIZE = '1920x1920';

// ===== 千问模型推荐分辨率 =====
const QWEN_RATIO_TO_SIZE: Record<string, string> = {
  '21:9': '2688*1536',
  '16:9': '2688*1536',
  '3:2':  '2368*1728',
  '4:3':  '2368*1728',
  '1:1':  '2048*2048',
  '3:4':  '1728*2368',
  '2:3':  '1728*2368',
  '9:16': '1536*2688',
};
const QWEN_DEFAULT_SIZE = '2048*2048';

/**
 * 把一张图片从任意 URL 下载后上传到七牛，返回 1 年有效期的签名 URL
 * 失败时返回 null，由调用方展示原始 URL
 */
async function reuploadToQiniu(arkUrl: string): Promise<string | null> {
  try {
    const accessKey = process.env.QINIU_ACCESS_KEY || '';
    const secretKey = process.env.QINIU_SECRET_KEY || '';
    const bucket   = process.env.QINIU_BUCKET || '';
    const domain   = (process.env.QINIU_DOMAIN || '').replace(/\/$/, '');
    if (!accessKey || !secretKey || !bucket || !domain) return null;

    // 1. 从 ARK 下载图片
    const imgRes = await fetch(arkUrl, { signal: AbortSignal.timeout(30000) });
    if (!imgRes.ok) throw new Error(`Download ARK image failed: ${imgRes.status}`);
    const arrayBuffer = await imgRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 2. 上传到七牛
    const mac = new qiniu.auth.digest.Mac(accessKey, secretKey);
    const putPolicy = new qiniu.rs.PutPolicy({ scope: bucket });
    const uploadToken = putPolicy.uploadToken(mac);
    const key = `generated/${Date.now()}_${Math.random().toString(36).slice(2)}.png`;
    const readableStream = Readable.from(buffer);

    const config = new qiniu.conf.Config();
    config.zone = qiniu.zone.Zone_z2; // 华南区

    const formUploader = new qiniu.form_up.FormUploader(config);
    const putExtra = new qiniu.form_up.PutExtra();

    const uploadedKey = await new Promise<string>((resolve, reject) => {
      formUploader.putStream(uploadToken, key, readableStream, putExtra, (err: any, body: any, info: any) => {
        if (err) return reject(err);
        if (info.statusCode === 200) return resolve((body as { key: string }).key);
        reject(new Error(`Qiniu upload failed: ${info.statusCode} - ${JSON.stringify(body)}`));
      });
    });

    // 3. 生成 1 年有效期的签名 URL
    const bucketManager = new qiniu.rs.BucketManager(mac, config);
    const deadline = Math.floor(Date.now() / 1000) + 365 * 24 * 3600; // 1 年
    const permanentUrl = bucketManager.privateDownloadUrl(domain, uploadedKey, deadline);
    console.log('Reupload to Qiniu OK:', permanentUrl.substring(0, 80) + '...');
    return permanentUrl;
  } catch (err) {
    console.warn('reuploadToQiniu failed, will fallback to ARK URL:', err);
    return null;
  }
}

/** 调用 DashScope API（千问图像模型），返回图片 URL 数组 */
async function generateOneQwen(
  prompt: string,
  model: string,
  size: string,
  apiKey: string,
  apiUrl: string,
  n: number = 1,
  referenceImageUrl?: string,
): Promise<string[]> {
  const content = referenceImageUrl
    ? [{ image: referenceImageUrl }, { text: prompt }]
    : [{ text: prompt }];

  const requestBody = {
    model,
    input: {
      messages: [
        {
          role: 'user',
          content,
        },
      ],
    },
    parameters: {
      size,
      n,
      prompt_extend: true,
      watermark: false,
      negative_prompt: '低分辨率，低画质，肢体畸形，手指畸形',
    },
  };

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(requestBody),
    signal: AbortSignal.timeout(120000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    console.error('DashScope API error:', response.status, errorText);
    return [];
  }

  const data = await response.json();
  console.log('DashScope API response:', JSON.stringify(data).slice(0, 1000));
  const choices = data.output?.choices || [];
  const urls: string[] = [];

  for (const choice of choices) {
    const contentArr = choice.message?.content || [];
    for (const item of contentArr) {
      if (item.image) {
        const permanentUrl = await reuploadToQiniu(item.image);
        urls.push(permanentUrl || item.image);
      }
    }
  }

  return urls;
}

/** 单次调用 ARK API，返回一张图片 URL（模型每次只支持 n=1） */
async function generateOne(prompt: string, model: string, size: string, apiKey: string, apiUrl: string, referenceImageUrl?: string): Promise<string | null> {
  const requestBody: Record<string, unknown> = {
    model,
    prompt,
    n: 1,
    size,
    response_format: 'url',
    stream: false,
    watermark: true,
  };

  if (referenceImageUrl) {
    requestBody.image = [referenceImageUrl];
    requestBody.sequential_image_generation = 'disabled';
  }

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(requestBody),
    signal: AbortSignal.timeout(100000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    console.error('ARK API error:', response.status, errorText);
    return null;
  }

  const data = await response.json();
  console.log('ARK API response:', JSON.stringify(data).slice(0, 1000));
  const arkUrl: string | undefined = (data.data || [])[0]?.url;
  if (!arkUrl) return null;

  const permanentUrl = await reuploadToQiniu(arkUrl);
  return permanentUrl || arkUrl;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, count = 2, model = DEFAULT_MODEL, ratio, resolution, referenceImageUrl, conversationHistory } = body;

    if (!prompt) {
      return NextResponse.json({ error: '缺少 prompt 参数' }, { status: 400 });
    }

    // 从数据库查询模型配置（含 apiKey / apiUrl）
    const modelConfig = await prisma.modelConfig.findUnique({ where: { key: model } });
    if (!modelConfig) {
      return NextResponse.json({ error: `未找到模型 ${model}，请在后台管理中添加` }, { status: 400 });
    }
    if (!modelConfig.enabled) {
      return NextResponse.json({ error: `模型 ${model.name} 已禁用` }, { status: 400 });
    }
    if (!modelConfig.apiKey) {
      return NextResponse.json({ error: `模型 ${modelConfig.name} 未配置 API Key，请在后台管理中设置` }, { status: 500 });
    }

    const apiKey = modelConfig.apiKey;
    const apiUrl = modelConfig.apiUrl || '';

    // 构建带上下文的提示词
    let finalPrompt = prompt;
    if (conversationHistory && Array.isArray(conversationHistory) && conversationHistory.length > 1) {
      const history = conversationHistory.slice(0, -1);
      const contextParts: string[] = [];
      for (const h of history) {
        if (h.role === 'user' && h.prompt) {
          contextParts.push(`[用户]: ${h.prompt}`);
        } else if (h.role === 'assistant' && h.prompt) {
          contextParts.push(`[助手]: ${h.prompt}`);
        }
      }
      if (contextParts.length > 0) {
        finalPrompt = `以下是之前的对话历史：\n${contextParts.join('\n')}\n\n当前需求：${prompt}`;
      }
    }

    console.log('Generate API: finalPrompt:', finalPrompt.substring(0, 200) + '...');

    // 根据清晰度选择尺寸表
    let sizeMap: Record<string, string>;
    if (resolution === '高清 2K') {
      sizeMap = RATIO_TO_SIZE_2K;
    } else if (resolution === '高清 1080P') {
      sizeMap = RATIO_TO_SIZE_1080P;
    } else {
      sizeMap = RATIO_TO_SIZE_720P;
    }

    const size = (ratio && sizeMap[ratio]) ? sizeMap[ratio] : DEFAULT_SIZE;
    const requestCount = Math.min(Math.max(Number(count) || 1, 1), 4);
    console.log(`Generate API: model=${model}, ratio=${ratio}, resolution=${resolution}, size=${size}, count=${requestCount}, referenceImage=${!!referenceImageUrl}`);

    // 根据模型 key 前缀判断 API 类型
    if (model.startsWith('qwen-image')) {
      // 千问模型：使用 DashScope API
      if (!apiUrl) {
        return NextResponse.json({ error: `模型 ${modelConfig.name} 未配置 API URL，请在后台管理中设置` }, { status: 500 });
      }
      const qwenSize = (ratio && QWEN_RATIO_TO_SIZE[ratio]) ? QWEN_RATIO_TO_SIZE[ratio] : QWEN_DEFAULT_SIZE;
      console.log(`Using Qwen API: size=${qwenSize}`);
      const urls = await generateOneQwen(finalPrompt, model, qwenSize, apiKey, apiUrl, requestCount, referenceImageUrl as string | undefined);
      return NextResponse.json({ images: urls });
    }

    // ARK 模型（豆包/即梦等）
    if (!apiUrl) {
      return NextResponse.json({ error: `模型 ${modelConfig.name} 未配置 API URL，请在后台管理中设置` }, { status: 500 });
    }
    const tasks = Array.from({ length: requestCount }, () => generateOne(finalPrompt, model, size, apiKey, apiUrl, referenceImageUrl as string | undefined));
    const results = await Promise.all(tasks);
    const images = results.filter((url): url is string => url !== null);

    return NextResponse.json({ images });
  } catch (error: any) {
    if (error?.name === 'TimeoutError') {
      return NextResponse.json({ error: '图片生成超时，请重试' }, { status: 504 });
    }
    console.error('Generate image error:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
