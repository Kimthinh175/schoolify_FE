import { NextRequest, NextResponse } from 'next/server';

const BE_BASE_URL =
  process.env.NEXT_PUBLIC_BE_URL || process.env.BE_URL || 'http://localhost:3005';

type Context = { params: Promise<{ path?: string[] }> };

function buildHeaders(req: NextRequest): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const passthroughKeys = [
    'cookie',
    'authorization',
    'x-user-id',
    'x-user-role',
    'x-school-id',
    'user-agent',
    'accept-language',
  ];
  for (const key of passthroughKeys) {
    const val = req.headers.get(key);
    if (val) headers[key] = val;
  }
  return headers;
}

async function forwardNotifications(req: NextRequest, ctx: Context) {
  const pathSegments = (await ctx.params).path;
  const subPath =
    Array.isArray(pathSegments) && pathSegments.length > 0
      ? `/${pathSegments.join('/')}`
      : '';
  const search = req.nextUrl.search || '';
  const method = req.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD' && method !== 'DELETE';
  const bodyText = hasBody ? await req.text().catch(() => '') : undefined;

  try {
    const beRes = await fetch(`${BE_BASE_URL}/notifications${subPath}${search}`, {
      method,
      headers: buildHeaders(req),
      body: hasBody && bodyText ? bodyText : undefined,
      cache: 'no-store',
    });

    const data = await beRes.json().catch(() => ({
      success: beRes.ok,
      statusCode: beRes.status,
    }));

    return NextResponse.json(data, { status: beRes.status });
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: 'Không thể kết nối máy chủ thông báo.',
        data: method === 'GET' ? { items: [], total: 0 } : null,
      },
      { status: 503 }
    );
  }
}

export async function GET(req: NextRequest, ctx: Context) {
  return forwardNotifications(req, ctx);
}
export async function PATCH(req: NextRequest, ctx: Context) {
  return forwardNotifications(req, ctx);
}
export async function DELETE(req: NextRequest, ctx: Context) {
  return forwardNotifications(req, ctx);
}
export async function POST(req: NextRequest, ctx: Context) {
  return forwardNotifications(req, ctx);
}
