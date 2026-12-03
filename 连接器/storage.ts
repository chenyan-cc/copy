import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { prisma } from '@/lib/prisma';

interface Connection {
  credential: string;
  enabled: number;
  checkedAt: string;
}

let table: Promise<unknown> | undefined;

function ensureTable() {
  table ??= prisma.$executeRaw`
    CREATE TABLE IF NOT EXISTS mastergo_connections (
      userId TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      credential TEXT NOT NULL,
      enabled INTEGER NOT NULL,
      checkedAt TEXT NOT NULL
    )
  `.catch(error => {
    table = undefined;
    throw error;
  });
  return table;
}

function key() {
  const secret = process.env.CONNECTOR_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (!secret || secret.length < 24) throw new Error('Connector encryption key is missing');
  return createHash('sha256').update('pocket-painter/mastergo/').update(secret).digest();
}

export async function getConnection(userId: string) {
  await ensureTable();
  const rows = await prisma.$queryRaw<Connection[]>`
    SELECT credential, enabled, checkedAt FROM mastergo_connections WHERE userId = ${userId}
  `;
  return rows[0];
}

export function readCredential(userId: string, value: string) {
  const [iv, tag, body] = value.split('.').map(part => Buffer.from(part, 'base64'));
  const cipher = createDecipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(userId));
  cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(body), cipher.final()]).toString('utf8');
}

export async function saveConnection(userId: string, token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(userId));
  const body = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const credential = [iv, cipher.getAuthTag(), body].map(part => part.toString('base64')).join('.');
  const checkedAt = new Date().toISOString();
  await ensureTable();
  await prisma.$executeRaw`
    INSERT INTO mastergo_connections (userId, credential, enabled, checkedAt)
    VALUES (${userId}, ${credential}, 1, ${checkedAt})
    ON CONFLICT(userId) DO UPDATE SET credential = excluded.credential, enabled = 1, checkedAt = excluded.checkedAt
  `;
}

export async function setEnabled(userId: string, enabled: boolean) {
  await ensureTable();
  return prisma.$executeRaw`
    UPDATE mastergo_connections SET enabled = ${Number(enabled)} WHERE userId = ${userId}
  `;
}

export async function markChecked(userId: string, credential: string) {
  await prisma.$executeRaw`
    UPDATE mastergo_connections SET checkedAt = ${new Date().toISOString()}
    WHERE userId = ${userId} AND credential = ${credential}
  `;
}

export async function removeConnection(userId: string) {
  await ensureTable();
  await prisma.$executeRaw`DELETE FROM mastergo_connections WHERE userId = ${userId}`;
}

// Custom MCP configurations are encrypted at rest; saving never executes a command.
export async function getMcpConfig(userId: string): Promise<Record<string, unknown>> {
  await prisma.$executeRaw`CREATE TABLE IF NOT EXISTS connector_configs (userId TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, credential TEXT NOT NULL)`;
  const rows = await prisma.$queryRaw<{ credential: string }[]>`SELECT credential FROM connector_configs WHERE userId = ${userId}`;
  return rows[0] ? JSON.parse(readCredential(userId, rows[0].credential)) : {};
}

export async function saveMcpConfig(userId: string, config: Record<string, unknown>) {
  await getMcpConfig(userId);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(userId));
  const body = Buffer.concat([cipher.update(JSON.stringify(config), 'utf8'), cipher.final()]);
  const credential = [iv, cipher.getAuthTag(), body].map(part => part.toString('base64')).join('.');
  await prisma.$executeRaw`INSERT INTO connector_configs (userId, credential) VALUES (${userId}, ${credential}) ON CONFLICT(userId) DO UPDATE SET credential = excluded.credential`;
}
