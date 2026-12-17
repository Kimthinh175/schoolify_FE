import { NextResponse } from 'next/server';

export const maxDuration = 180;

const BE_BASE_URL =
  process.env.NEXT_PUBLIC_BE_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005';

export async function POST(request: Request) {
  try {
    const cookie = request.headers.get('cookie') || '';
    const authorization = request.headers.get('authorization') || '';
    const formData = await request.formData();

    const headers: Record<string, string> = {};
    if (cookie) headers['cookie'] = cookie;
    if (authorization) headers['authorization'] = authorization;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 175_000);

    const res = await fetch(`${BE_BASE_URL}/agent/pdf-import`, {
      method: 'POST',
      headers,
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timer);

    const text = await res.text();
    let data: any;
    try {
      data = JSON.parse(text);
    } catch {
      data = {
        success: false,
        message: text.slice(0, 240) || `Lỗi máy chủ (${res.status})`,
      };
    }

    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    console.error('[API Proxy pdf-import Error]:', error);
    const isTimeout = error?.name === 'AbortError';
    return NextResponse.json(
      {
        success: false,
        message: isTimeout
          ? 'Quá thời gian xử lý đề PDF (180s). Vui lòng thử tách nhỏ file PDF thành ít trang hơn.'
          : 'Lỗi kết nối Backend khi import đề PDF: ' + (error?.message || 'Unknown error'),
      },
      { status: isTimeout ? 504 : 500 },
    );
  }
}
