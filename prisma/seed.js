const { PrismaClient } = require('@prisma/client');
const { PrismaBetterSqlite3 } = require('@prisma/adapter-better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

async function main() {
  const dbPath = path.join(__dirname, '..', 'dev.db');
  const sqliteAdapter = new PrismaBetterSqlite3({ url: `file:${dbPath}` });
  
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

  await prisma.$disconnect();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
