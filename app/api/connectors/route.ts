import { handleConnector } from '@/连接器/routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const GET = handleConnector;
export const POST = handleConnector;
export const DELETE = handleConnector;
