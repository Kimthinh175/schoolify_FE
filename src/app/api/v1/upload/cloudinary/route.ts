import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const BE_BASE_URL =
  process.env.NEXT_PUBLIC_BE_URL || process.env.BE_URL || 'http://localhost:3005';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const ALLOWED_FOLDERS = new Set([
  'schoolify/forum_comments',
  'schoolify_forum/reports',
  'schoolify_forum',
]);

function resolveSafeFolder(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (ALLOWED_FOLDERS.has(s)) return s;
  return 'schoolify/forum_comments';
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const folder = resolveSafeFolder(
      formData.get('folder') || req.nextUrl.searchParams.get('folder')
    );

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'Vui lòng chọn hình ảnh để tải lên' },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Dung lượng ảnh tối đa 5MB' },
        { status: 400 }
      );
    }

    if (file.type && !ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      return NextResponse.json(
        { success: false, message: 'Chỉ hỗ trợ ảnh JPG, PNG, WEBP hoặc GIF' },
        { status: 400 }
      );
    }

    const cloudName = (
      process.env.CLOUDINARY_CLOUD_NAME ||
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
      ''
    ).trim();

    const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
    const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
    const uploadPreset = (
      process.env.CLOUDINARY_UPLOAD_PRESET ||
      process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
      ''
    ).trim();

    // Nếu FE có cấu hình Cloudinary đầy đủ qua biến môi trường -> upload trực tiếp
    if (cloudName && ((apiKey && apiSecret) || uploadPreset)) {
      const timestamp = Math.floor(Date.now() / 1000);

      const cloudinaryFormData = new FormData();
      cloudinaryFormData.append('file', file);

      if (apiKey && apiSecret) {
        const strToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
        const signature = crypto.createHash('sha1').update(strToSign).digest('hex');

        cloudinaryFormData.append('api_key', apiKey);
        cloudinaryFormData.append('timestamp', timestamp.toString());
        cloudinaryFormData.append('folder', folder);
        cloudinaryFormData.append('signature', signature);
      } else if (uploadPreset) {
        cloudinaryFormData.append('upload_preset', uploadPreset);
        cloudinaryFormData.append('folder', folder);
      }

      const cloudinaryRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: 'POST',
          body: cloudinaryFormData,
        }
      );

      const data = await cloudinaryRes.json().catch(() => null);

      if (cloudinaryRes.ok && data?.secure_url) {
        return NextResponse.json({
          success: true,
          url: data.secure_url,
          publicId: data.public_id,
          format: data.format,
          width: data.width,
          height: data.height,
          source: 'cloudinary_signed',
        });
      }
    }

    // Fallback an toàn sang BE upload endpoint (hỗ trợ Cloudinary BE hoặc /uploads static)
    const beFormData = new FormData();
    beFormData.append('file', file);

    const forwardHeaders: Record<string, string> = {};
    const authHeader = req.headers.get('authorization');
    const cookieHeader = req.headers.get('cookie');
    if (authHeader) forwardHeaders.authorization = authHeader;
    if (cookieHeader) forwardHeaders.cookie = cookieHeader;

    const beRes = await fetch(
      `${BE_BASE_URL}/api/v1/forum/upload?folder=${encodeURIComponent(folder)}`,
      {
        method: 'POST',
        headers: forwardHeaders,
        body: beFormData,
        cache: 'no-store',
      }
    );

    const beJson = await beRes.json().catch(() => null);
    const uploadedUrl =
      beJson?.data?.secure_url || beJson?.data?.url || beJson?.url || null;

    if (beRes.ok && uploadedUrl) {
      return NextResponse.json({
        success: true,
        url: uploadedUrl,
        publicId: beJson?.data?.public_id || null,
        source: 'backend_upload',
      });
    }

    return NextResponse.json(
      {
        success: false,
        message:
          beJson?.message ||
          'Chưa cấu hình Cloudinary và không thể tải ảnh lên máy chủ',
      },
      { status: beRes.status || 503 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Lỗi khi gửi hình ảnh lên máy chủ';
    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: 500 }
    );
  }
}
