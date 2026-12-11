import { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/bff-proxy';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  return proxyToBackend(req, 'admin/logs', path);
}
