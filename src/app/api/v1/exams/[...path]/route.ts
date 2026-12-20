import { NextRequest, NextResponse } from 'next/server';
import { listRecords, getRecord } from '@/lib/server/json-db';

const BE_BASE_URL =
  process.env.NEXT_PUBLIC_BE_URL || process.env.BE_URL || 'http://localhost:3005';

function buildHeaders(req: NextRequest): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const cookie = req.headers.get('cookie');
  if (cookie) headers['cookie'] = cookie;
  const auth = req.headers.get('authorization');
  if (auth) headers['authorization'] = auth;
  const userId = req.headers.get('x-user-id');
  if (userId) headers['x-user-id'] = userId;
  const userRole = req.headers.get('x-user-role');
  if (userRole) headers['x-user-role'] = userRole;
  return headers;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const subPath = path.join('/');
    const search = req.nextUrl.search || '';

    const beRes = await fetch(`${BE_BASE_URL}/exams/${subPath}${search}`, {
      method: 'GET',
      headers: buildHeaders(req),
      cache: 'no-store',
    });

    const data = await beRes.json().catch(() => ({ success: beRes.ok }));
    return NextResponse.json(data, { status: beRes.status });
  } catch (error: any) {
    const { path } = await context.params;
    const subPath = path.join('/');

    // Giữ nguyên fallback đọc snapshot bài thi (Module 08) khi Backend tạm gián đoạn
    if (subPath === 'history') {
      const snaps = await listRecords('examSnapshots').catch(() => []);
      const items = snaps.map((s: any) => ({
        id: s.id,
        attemptToken: s.attemptToken || s.id,
        userId: s.userId,
        examTitle: s.examTitle,
        score: s.originalExam?.finalScore ?? 0,
        totalPoints: s.originalExam?.maxScore ?? 10,
        timeSpentSeconds: s.timeSpentSeconds ?? 600,
        submittedAt: s.createdAt,
        status: 'COMPLETED',
        snapshotData: s,
      }));
      return NextResponse.json({
        success: true,
        data: {
          items,
          pagination: { totalItems: items.length, page: 1, limit: 50, totalPages: 1 },
        },
      });
    }
    if (subPath.startsWith('snapshots/')) {
      const snapId = subPath.replace('snapshots/', '');
      const snap = await getRecord('examSnapshots', snapId).catch(() => null);
      if (snap) {
        return NextResponse.json({
          success: true,
          data: {
            id: snap.id,
            attemptToken: (snap as any).attemptToken || snap.id,
            examTitle: (snap as any).examTitle,
            score: (snap as any).originalExam?.finalScore ?? 0,
            submittedAt: (snap as any).createdAt,
            snapshotData: snap,
          },
        });
      }
    }

    return NextResponse.json(
      {
        success: false,
        message:
          error?.message ||
          'Không thể kết nối đến máy chủ Exams Backend. Vui lòng kiểm tra server Backend.',
      },
      { status: 503 }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const subPath = path.join('/');
  const body = await req.json().catch(() => ({}));

  if (subPath === 'points/admin-adjust') {
    const reqRole = (req.headers.get('x-user-role') || '').toUpperCase();
    if (reqRole && reqRole !== 'SUPER_ADMIN' && reqRole !== 'ADMIN') {
      return NextResponse.json(
        {
          success: false,
          message: 'Chỉ Quản trị viên cấp cao (SUPER_ADMIN) mới có quyền bù/hoàn điểm CSKH.',
        },
        { status: 403 }
      );
    }
    const auditNote = typeof body?.note === 'string' ? body.note.trim() : '';
    if (auditNote.length < 5) {
      return NextResponse.json(
        {
          success: false,
          message: 'Bắt buộc nhập lý do điều chỉnh điểm (tối thiểu 5 ký tự) để ghi nhật ký kiểm toán.',
        },
        { status: 400 }
      );
    }
  }

  try {
    const beRes = await fetch(`${BE_BASE_URL}/exams/${subPath}`, {
      method: 'POST',
      headers: buildHeaders(req),
      body: JSON.stringify(body),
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
          'Không thể kết nối đến máy chủ Exams Backend. Vui lòng kiểm tra server Backend.',
      },
      { status: 503 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const subPath = path.join('/');
    const body = await req.json().catch(() => ({}));

    const beRes = await fetch(`${BE_BASE_URL}/exams/${subPath}`, {
      method: 'PATCH',
      headers: buildHeaders(req),
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await beRes.json().catch(() => ({ success: beRes.ok }));
    return NextResponse.json(data, { status: beRes.status });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: error?.message || 'Không thể kết nối đến máy chủ Exams Backend.',
      },
      { status: 503 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const subPath = path.join('/');

    const beRes = await fetch(`${BE_BASE_URL}/exams/${subPath}`, {
      method: 'DELETE',
      headers: buildHeaders(req),
      cache: 'no-store',
    });

    const data = await beRes.json().catch(() => ({ success: beRes.ok }));
    return NextResponse.json(data, { status: beRes.status });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: error?.message || 'Không thể kết nối đến máy chủ Exams Backend.',
      },
      { status: 503 }
    );
  }
}
