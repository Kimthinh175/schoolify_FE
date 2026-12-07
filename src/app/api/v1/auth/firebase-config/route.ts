import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Trả về cấu hình công khai của Google Firebase Web App tại runtime.
 * Đọc cả NEXT_PUBLIC_FIREBASE_* lẫn FIREBASE_* để khi cập nhật runtime /opt/apps/schoolify/fe/.env
 * và reload PM2 thì hoạt động ngay mà không bắt buộc build lại image.
 */
export async function GET() {
  const apiKey = (
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    process.env.FIREBASE_API_KEY ||
    ''
  ).trim();
  const authDomain = (
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    process.env.FIREBASE_AUTH_DOMAIN ||
    ''
  ).trim();
  const projectId = (
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_PROJECT_ID ||
    ''
  ).trim();
  const appId = (
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    process.env.FIREBASE_APP_ID ||
    ''
  ).trim();
  const messagingSenderId = (
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    process.env.FIREBASE_MESSAGING_SENDER_ID ||
    ''
  ).trim();
  const googleClientId = (
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
    process.env.GOOGLE_CLIENT_ID ||
    ''
  ).trim();

  const configured = Boolean(apiKey && authDomain && projectId && appId);

  return NextResponse.json(
    {
      configured,
      googleClientId: googleClientId || null,
      config: configured
        ? {
            apiKey,
            authDomain,
            projectId,
            appId,
            ...(messagingSenderId ? { messagingSenderId } : {}),
          }
        : null,
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
