import { NextRequest, NextResponse } from 'next/server';
import * as qiniu from 'qiniu';
import { Readable } from 'stream';

const QINIU_ACCESS_KEY = process.env.QINIU_ACCESS_KEY || '';
const QINIU_SECRET_KEY = process.env.QINIU_SECRET_KEY || '';
const QINIU_BUCKET = process.env.QINIU_BUCKET || '';
const QINIU_DOMAIN = (process.env.QINIU_DOMAIN || '').replace(/\/$/, '');

export async function POST(request: NextRequest) {
  try {
    // 每次请求时重新读取环境变量（确保热重载后生效）
    const accessKey = process.env.QINIU_ACCESS_KEY || QINIU_ACCESS_KEY;
    const secretKey = process.env.QINIU_SECRET_KEY || QINIU_SECRET_KEY;
    const bucket = process.env.QINIU_BUCKET || QINIU_BUCKET;
    const domain = (process.env.QINIU_DOMAIN || QINIU_DOMAIN).replace(/\/$/, '');

    if (!accessKey || !secretKey || !bucket || !domain) {
      return NextResponse.json({ error: '七牛云配置缺失，请检查 .env.local' }, { status: 500 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: '缺少文件参数' }, { status: 400 });
    }

    // 生成上传凭证
    const mac = new qiniu.auth.digest.Mac(accessKey, secretKey);
    const putPolicy = new qiniu.rs.PutPolicy({ scope: bucket });
    const uploadToken = putPolicy.uploadToken(mac);

    // 生成唯一文件名
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const key = `uploads/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

    // 将 File 转成 Buffer，再包成可读流
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const readableStream = Readable.from(buffer);

    // 华南区域 Zone_z2（hn-bkt.clouddn.com）
    const config = new qiniu.conf.Config();
    config.zone = qiniu.zone.Zone_z2;

    const formUploader = new qiniu.form_up.FormUploader(config);
    const putExtra = new qiniu.form_up.PutExtra();

    const uploadedKey = await new Promise<string>((resolve, reject) => {
      formUploader.putStream(uploadToken, key, readableStream, putExtra, (err: any, body: any, info: any) => {
        if (err) return reject(err);
        if (info.statusCode === 200) return resolve((body as { key: string }).key);
        reject(new Error(`七牛上传失败: ${info.statusCode} - ${JSON.stringify(body)}`));
      });
    });

    // 七牛私有空间：生成带签名的临时下载 URL（7天有效）
    const bucketManager = new qiniu.rs.BucketManager(mac, config);
    const deadline = Math.floor(Date.now() / 1000) + 7 * 24 * 3600; // 7 天
    const url = bucketManager.privateDownloadUrl(domain, uploadedKey, deadline);

    console.log('Qiniu upload success:', url.substring(0, 80) + '...');
    return NextResponse.json({ url });
  } catch (error: any) {
    console.error('Upload to Qiniu error:', error);
    return NextResponse.json({ error: `上传失败: ${error.message}` }, { status: 500 });
  }
}
