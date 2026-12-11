import { NextRequest, NextResponse } from 'next/server';

const BE_BASE_URL =
  process.env.NEXT_PUBLIC_BE_URL || process.env.BE_URL || 'http://localhost:3005';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const subPath = path.join('/');
  const body = await req.json().catch(() => ({}));

  try {
    const beRes = await fetch(`${BE_BASE_URL}/auth/${subPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie: req.headers.get('cookie') || '',
        authorization: req.headers.get('authorization') || '',
        ...(req.headers.get('cf-connecting-ip')
          ? { 'cf-connecting-ip': req.headers.get('cf-connecting-ip')! }
          : {}),
        ...(req.headers.get('x-forwarded-for')
          ? { 'x-forwarded-for': req.headers.get('x-forwarded-for')! }
          : {}),
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await beRes.json().catch(() => ({ success: beRes.ok }));
    const res = NextResponse.json(data, { status: beRes.status });

    const setCookie = beRes.headers.get('set-cookie');
    if (setCookie) {
      res.headers.set('set-cookie', setCookie);
    }

    return res;
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message:
          error?.message ||
          'Không thể kết nối đến máy chủ xác thực Schoolify. Vui lòng thử lại sau.',
      },
      { status: 503 }
    );
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const subPath = path.join('/');

  try {
    const beRes = await fetch(`${BE_BASE_URL}/auth/${subPath}`, {
      method: 'GET',
      headers: {
        cookie: req.headers.get('cookie') || '',
        authorization: req.headers.get('authorization') || '',
      },
      cache: 'no-store',
    });

    const data = await beRes.json().catch(() => ({ success: beRes.ok }));
    return NextResponse.json(data, { status: beRes.status });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message:
          error?.message ||
          'Không thể kết nối đến máy chủ xác thực Schoolify. Vui lòng thử lại sau.',
      },
      { status: 503 }
    );
  }
}
