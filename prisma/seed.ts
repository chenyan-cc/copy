import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';

async function main() {
  const dbPath = path.join(process.cwd(), 'dev.db');
  const sqliteAdapter = new PrismaBetterSqlite3({
    url: 'file:' + dbPath,
  });

  const prisma = new PrismaClient({
    adapter: sqliteAdapter,
  });

  const adminEmail = 'admin@example.com';
  
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (existingAdmin) {
    console.log('管理员账号已存在，跳过创建');
    await prisma.$disconnect();
    return;
  }

  const hashedPassword = await bcrypt.hash('admin123', 12);

  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      email: adminEmail,
      password: hashedPassword,
      role: 'ADMIN',
    },
  });

  console.log('初始管理员创建成功!');
  console.log('邮箱:', adminEmail);
  console.log('密码: admin123');

  // Seed initial models
  const existingModels = await prisma.modelConfig.count();
  if (existingModels === 0) {
    await prisma.modelConfig.createMany({
      data: [
        { name: '豆包 Seedream 5.0', key: 'doubao-seedream-5-0-260128', description: '豆包最新图片生成模型', category: 'image', order: 1 },
        { name: 'Qwen Image 2.0', key: 'qwen-image-2.0', description: '千问图像生成模型，擅长复杂文本渲染', category: 'image', order: 2 },
        { name: 'Qwen Image 2.0 Pro', key: 'qwen-image-2.0-pro', description: '千问图像Pro版，文字渲染和真实质感更强', category: 'image', order: 3 },
      ],
    });
    console.log('初始模型数据创建成功!');
  }

  await prisma.$disconnect();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
