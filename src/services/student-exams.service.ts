import { toast } from 'sonner';
import { demoDb } from '@/lib/demo-db';
import { useNotificationsStore } from '@/store/notifications.store';
import {
  PracticeExamPackage,
  ExamQuestion,
  getPracticeExam,
  getSystemQuestionBank,
  getChaptersBySubject,
  MATH_GRADE_12_CHAPTERS,
  ExamFormat,
  stripExamPackageAnswers,
} from '@/services/mock/practice-flow-data';
import { ExamTrackType, PracticeLevel } from '@/types/subject';
import { permuteQuestionChoicesGuaranteedShift } from '@/services/mock/question-matrix-engine';

export interface GenerateExamOptions {
  subjectSlug: string;
  grade: number;
  chapterId?: number;
  totalQuestions?: number;
  durationMinutes?: number;
  practiceMode?: 'TOPIC' | 'MOCK_EXAM' | 'ASSESSMENT';
  examTrack?: ExamTrackType;
  questionFormatFilter?: 'ALL' | 'SINGLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  targetDifficulty?: string;
  topicTagFilter?: string;
  level?: PracticeLevel | 'ASSESSMENT';
  format?: ExamFormat;
  useDiamonds?: boolean;
  isRetake?: boolean;
  shuffleAnswers?: boolean;
  clientSeed?: string;
}

const SUBJECT_NAME_MAP: Record<string, string> = {
  'toan-hoc': 'Toán Học',
  'vat-ly': 'Vật Lý',
  'hoa-hoc': 'Hóa Học',
  'sinh-hoc': 'Sinh Học',
  'tieng-anh': 'Tiếng Anh',
  'lich-su': 'Lịch Sử',
  'dia-ly': 'Địa Lý',
  'gdcd': 'GDKT & Pháp Luật',
  'gdkt': 'GDKT & Pháp Luật',
  'gdkt-phap-luat': 'GDKT & Pháp Luật',
  'giao-duc-kinh-te-va-phap-luat': 'GDKT & Pháp Luật',
  'tin-hoc': 'Tin Học',
  'cong-nghe': 'Công Nghệ',
  'ngu-van': 'Ngữ Văn',
  'khoa-hoc-tu-nhien': 'Khoa Học Tự Nhiên',
};

/** Lượt luyện đề tóm tắt (không có snapshot chi tiết) - kết nối PostgreSQL GET /api/v1/exams/history */
export interface PracticeHistoryItem {
  id: string;
  attemptToken?: string;
  title: string;
  subject: string;
  subjectSlug: string;
  level: string;
  score: number;
  totalQuestions: number;
  correctQuestions: number;
  breakdown: { nhanBiet: string; thongHieu: string; vanDung: string; vanDungCao: string };
  createdAt: string;
  timeSpentMinutes: number;
  status: string;
}

/** Bài kiểm tra thầy cô giao - collection `assignments` */
export interface StudentAssignment {
  id: string;
  title: string;
  description: string;
  teacherName: string;
  courseTitle: string;
  durationMinutes: number;
  totalQuestions: number;
  maxScore: number;
  deadline: string;
  status: 'PENDING' | 'SUBMITTED';
}

/** Bài đã được thầy cô chấm - collection `gradedSubmissions` */
export interface GradedSubmission {
  id: string;
  examId: string;
  examTitle: string;
  courseTitle: string;
  score: number;
  maxScore: number;
  submittedAt: string;
  gradedAt: string;
  teacherNotes: string;
}

const byDateDesc = <T,>(key: keyof T) => (a: T, b: T) =>
  String(b[key]).localeCompare(String(a[key]));

function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem('schoolify-auth-storage');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const state = parsed?.state || {};
    const token = state.token || '';
    const userId = state.user?.id || '';
    const role = state.currentRole || state.user?.role || 'STUDENT';
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(userId ? { 'x-user-id': String(userId) } : {}),
      ...(role ? { 'x-user-role': String(role) } : {}),
    };
  } catch {
    return {};
  }
}

function getOrInitClientSeed(): string {
  if (typeof window === 'undefined') return 'ssr-seed';
  try {
    const existing = window.localStorage.getItem('schoolify_client_seed');
    if (existing) return existing;
    const generated = `seed-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    window.localStorage.setItem('schoolify_client_seed', generated);
    return generated;
  } catch {
    return `seed-${Date.now().toString(36)}`;
  }
}

/** Dữ liệu trang "Lịch sử luyện thi & điểm số" - ưu tiên đọc từ PostgreSQL GET /api/v1/exams/history */
export const studentExamsService = {
  async getPracticeHistory(): Promise<PracticeHistoryItem[]> {
    const backendItems: PracticeHistoryItem[] = [];
    try {
      const headers = getAuthHeaders();
      const userIdQuery = headers['x-user-id']
        ? `&userId=${encodeURIComponent(headers['x-user-id'])}`
        : '';
      const res = await fetch(`/api/v1/exams/history?page=1&limit=50${userIdQuery}`, {
        method: 'GET',
        headers,
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        const rawList: any[] = json?.data?.items || [];
        for (const item of rawList) {
          // Nếu bản ghi đã có snapshotData.originalExam thì nó sẽ được hiển thị ở phần Snapshot chi tiết phía trên
          if (item.snapshotData && item.snapshotData.originalExam) {
            continue;
          }
          const score = Number(item.score || 0);
          const totalQ = 10;
          const correctQ = Math.min(totalQ, Math.max(0, Math.round(score)));
          backendItems.push({
            id: item.id,
            attemptToken: item.attemptToken,
            title: item.examTitle || 'Đề luyện thi THPT',
            subject: item.snapshotData?.subjectName || 'Toán Học',
            subjectSlug: item.snapshotData?.subjectSlug || 'toan-hoc',
            level: item.snapshotData?.level || 'Tiêu chuẩn',
            score,
            totalQuestions: totalQ,
            correctQuestions: correctQ,
            breakdown: {
              nhanBiet: `${Math.min(4, Math.round(correctQ * 0.4))}/4`,
              thongHieu: `${Math.min(3, Math.round(correctQ * 0.3))}/3`,
              vanDung: `${Math.min(2, Math.round(correctQ * 0.2))}/2`,
              vanDungCao: `${score >= 9 ? 1 : 0}/1`,
            },
            createdAt: item.submittedAt || new Date().toISOString(),
            timeSpentMinutes: Math.max(1, Math.round(Number(item.timeSpentSeconds || 600) / 60)),
            status: item.status || 'COMPLETED',
          });
        }
      }
    } catch (err) {
      console.warn('[studentExamsService.getPracticeHistory] Backend fetch failed:', err);
    }

    try {
      const localList = await demoDb.list<PracticeHistoryItem>('practiceHistory');
      const existingIds = new Set(backendItems.map((i) => i.id));
      const merged = [
        ...backendItems,
        ...localList.filter((i) => !existingIds.has(i.id)),
      ];
      return merged.sort(byDateDesc<PracticeHistoryItem>('createdAt'));
    } catch {
      return backendItems.sort(byDateDesc<PracticeHistoryItem>('createdAt'));
    }
  },
  async getAssignments(): Promise<StudentAssignment[]> {
    const list = await demoDb.list<StudentAssignment>('assignments');
    return list.sort((a, b) => a.deadline.localeCompare(b.deadline));
  },
  async getGradedSubmissions(): Promise<GradedSubmission[]> {
    const list = await demoDb.list<GradedSubmission>('gradedSubmissions');
    return list.sort(byDateDesc<GradedSubmission>('gradedAt'));
  },

  /**
   * Sinh đề thi ma trận trực tiếp từ Backend NestJS API (POST /api/v1/exams/matrix-generate)
   * Tự động fallback xuống generator local client nếu mất mạng hoặc offline
   */
  async generateMatrixExam(options: GenerateExamOptions): Promise<PracticeExamPackage> {
    const {
      subjectSlug = 'toan-hoc',
      grade = 12,
      chapterId = 1,
      totalQuestions = 10,
      durationMinutes = 45,
      practiceMode = 'TOPIC',
      examTrack = 'STANDARD',
      questionFormatFilter = 'ALL',
      targetDifficulty,
      topicTagFilter,
      level = 'BASIC',
      format = 'QUIZ',
      useDiamonds,
      isRetake,
      shuffleAnswers,
      clientSeed,
    } = options;

    try {
      const headers = getAuthHeaders();
      const resolvedSeed = clientSeed || headers['x-user-id'] || getOrInitClientSeed();
      const res = await fetch('/api/v1/exams/matrix-generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({
          subject: subjectSlug,
          grade: Number(grade),
          chapterId: Number(chapterId),
          totalQuestions: Number(totalQuestions),
          durationMinutes: Number(durationMinutes),
          practiceMode,
          examTrack,
          questionFormatFilter,
          targetDifficulty: targetDifficulty === 'ALL' ? undefined : targetDifficulty,
          topicTag: topicTagFilter === 'ALL' ? undefined : topicTagFilter,
          level: examTrack !== 'STANDARD' ? examTrack : level,
          useDiamonds,
          isRetake,
          shuffleAnswers,
          clientSeed: resolvedSeed,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        if (errJson?.errorCode === 'INSUFFICIENT_EXAM_POINTS' || res.status === 400) {
          const err: any = new Error(errJson?.message || 'Không đủ điểm làm đề thi');
          err.isInsufficientPoints = true;
          err.errorCode = errJson?.errorCode || 'INSUFFICIENT_EXAM_POINTS';
          err.data = errJson?.data;
          throw err;
        }
      }

      if (res.ok) {
        const json = await res.json().catch(() => null);
        const data = json?.data;
        if (data && Array.isArray(data.questions) && data.questions.length > 0) {
          const chapters = getChaptersBySubject(subjectSlug, grade);
          const chapter =
            chapters.find((c) => c.id === chapterId) || chapters[0] || MATH_GRADE_12_CHAPTERS[0];

          const mappedQuestions: ExamQuestion[] = data.questions
            .filter((q: any) => String(q.questionFormat || '').toUpperCase() !== 'ESSAY')
            .map((q: any, idx: number) => {
            const rawFormat = String(q.questionFormat || 'SINGLE_CHOICE').toUpperCase();
            let type: ExamQuestion['type'] = 'MULTIPLE_CHOICE';
            if (rawFormat === 'TRUE_FALSE') type = 'TRUE_FALSE';
            else if (rawFormat === 'SHORT_ANSWER') type = 'SHORT_ANSWER';

            const bloom = String(q.bloomLevel || 'THONG_HIEU').toUpperCase();
            let difficulty: ExamQuestion['difficulty'] = 'MEDIUM';
            if (bloom === 'NHAN_BIET') difficulty = 'EASY';
            else if (bloom === 'VAN_DUNG') difficulty = 'HARD';
            else if (bloom === 'VAN_DUNG_CAO') difficulty = 'VERY_HARD';

            const choices =
              Array.isArray(q.answers) && q.answers.length > 0
                ? q.answers.map((a: any, aIdx: number) => ({
                    id: a.id,
                    key: (a.label || String.fromCharCode(65 + aIdx)) as 'A' | 'B' | 'C' | 'D',
                    content: a.content || '',
                  }))
                : [
                    { key: 'A', content: 'Phương án A' },
                    { key: 'B', content: 'Phương án B' },
                    { key: 'C', content: 'Phương án C' },
                    { key: 'D', content: 'Phương án D' },
                  ];

            // Tuyệt đối không gắn đáp án / lời giải vào đề đang làm trước khi nộp bài
            const statements =
              type === 'TRUE_FALSE'
                ? Array.isArray(q.statements) && q.statements.length > 0
                  ? q.statements.map((st: any, sIdx: number) => ({
                      subId: (st.subId || ['a', 'b', 'c', 'd'][sIdx] || 'a') as
                        | 'a'
                        | 'b'
                        | 'c'
                        | 'd',
                      statement: st.statement || '',
                    }))
                  : Array.isArray(q.answers) && q.answers.length > 0
                  ? q.answers.map((a: any, aIdx: number) => ({
                      subId: ((a.label || ['a', 'b', 'c', 'd'][aIdx] || 'a').toLowerCase() as
                        | 'a'
                        | 'b'
                        | 'c'
                        | 'd'),
                      statement: a.content || '',
                    }))
                  : undefined
                : undefined;

            const subjectLabel = SUBJECT_NAME_MAP[subjectSlug] || 'Môn Học K-12';
            return {
              id: q.id || `q-matrix-${idx + 1}`,
              type,
              difficulty,
              grade: Number(grade),
              chapterId: Number(q.chapterId || chapterId || 1),
              subjectSlug,
              subjectName: subjectLabel,
              topic: q.topicTag || chapter.name,
              topicTag: q.topicTag || chapter.name,
              cognitiveTag:
                q.cognitiveTag ||
                (difficulty === 'EASY'
                  ? 'Nhận biết'
                  : difficulty === 'MEDIUM'
                  ? 'Thông hiểu'
                  : difficulty === 'HARD'
                  ? 'Vận dụng'
                  : 'Vận dụng cao'),
              trapTag: q.trapTag || 'Nhầm lẫn giả thiết hoặc tính toán',
              title: q.title || `Câu ${idx + 1} (${q.cognitiveTag || difficulty})`,
              content: q.content || '',
              score: Number(q.points || 0.25),
              partIndex: q.partIndex,
              partTitle: q.partTitle,
              choices,
              statements,
            };
          });

          const totalPoints = mappedQuestions.reduce((acc, q) => acc + q.score, 0);
          const subjectLabel = SUBJECT_NAME_MAP[subjectSlug] || 'Môn Học K-12';

          return {
            id: `pkg-${subjectSlug}-g${grade}-ch${chapterId}-${Date.now().toString(36)}`,
            subjectSlug,
            subjectName: subjectLabel,
            level: level as PracticeLevel,
            grade: Number(grade),
            chapterId: Number(chapterId),
            chapterName: chapter.name,
            format,
            practiceMode: practiceMode === 'MOCK_EXAM' ? 'MOCK_EXAM' : 'TOPIC',
            examTrack: (data.examTrack || examTrack) as ExamTrackType,
            targetDifficulty: targetDifficulty as any,
            topicTagFilter,
            title: data.examTitle || `Đề Luyện Thi Ma Trận ${subjectLabel} - Khối ${grade}`,
            durationMinutes: Number(data.durationMinutes ?? durationMinutes),
            totalPoints: Math.round(totalPoints * 100) / 100,
            sections: data.sections,
            questions: mappedQuestions,
          };
        }
      }
    } catch (err: any) {
      if (err?.isInsufficientPoints || err?.errorCode === 'INSUFFICIENT_EXAM_POINTS') {
        throw err;
      }
      console.warn('[studentExamsService.generateMatrixExam] Fallback to local practice generator:', err);
    }

    // Graceful fallback to client generator (hỗ trợ cả đa phần Bộ GD&ĐT 2025 & ĐGNL 12)
    if (examTrack === 'GRADUATION_EXAM' || examTrack === 'DGNL_TEST') {
      const bank = getSystemQuestionBank().filter(
        (q) =>
          (q.subjectSlug === subjectSlug || (!q.subjectSlug && subjectSlug === 'toan-hoc')) &&
          Number(q.grade || 12) === 12
      );
      const specs =
        examTrack === 'GRADUATION_EXAM'
          ? subjectSlug === 'tin-hoc'
            ? [
                { type: 'MULTIPLE_CHOICE', count: 24, score: 0.25, partIndex: 1, partTitle: 'Phần I. Trắc nghiệm nhiều phương án lựa chọn (24 câu)' },
                { type: 'TRUE_FALSE', count: 4, score: 1.0, partIndex: 2, partTitle: 'Phần II. Trắc nghiệm Đúng / Sai (4 câu)' },
              ]
            : [
                { type: 'MULTIPLE_CHOICE', count: 12, score: 0.25, partIndex: 1, partTitle: 'Phần I. Trắc nghiệm nhiều phương án lựa chọn (12 câu)' },
                { type: 'TRUE_FALSE', count: 4, score: 1.0, partIndex: 2, partTitle: 'Phần II. Trắc nghiệm Đúng / Sai (4 câu · 16 ý)' },
                { type: 'SHORT_ANSWER', count: 6, score: 0.5, partIndex: 3, partTitle: 'Phần III. Trắc nghiệm trả lời ngắn (6 câu)' },
              ]
          : subjectSlug === 'tin-hoc'
            ? [
                { type: 'MULTIPLE_CHOICE', count: 24, score: 1.0, partIndex: 1, partTitle: 'Phần I. Tư duy logic & Kiến thức cốt lõi Tin học 12' },
                { type: 'TRUE_FALSE', count: 6, score: 1.0, partIndex: 2, partTitle: 'Phần II. Đánh giá tình huống hệ thống & thuật toán (Đúng / Sai)' },
              ]
            : [
                { type: 'MULTIPLE_CHOICE', count: 25, score: 1.0, partIndex: 1, partTitle: 'Phần I. Tư duy định lượng & Xử lý số liệu Toán 12' },
                { type: 'SHORT_ANSWER', count: 8, score: 1.0, partIndex: 2, partTitle: 'Phần II. Giải quyết vấn đề — Điền đáp án' },
                { type: 'TRUE_FALSE', count: 2, score: 1.0, partIndex: 3, partTitle: 'Phần III. Kiểm chứng mệnh đề tư duy phản biện' },
              ];

      const pickedQuestions: ExamQuestion[] = [];
      const usedIds = new Set<string>();
      for (const spec of specs) {
        const pool = bank.filter((q) => q.type === spec.type && !usedIds.has(q.id));
        const fallbackPool = pool.length > 0 ? pool : bank.filter((q) => !usedIds.has(q.id));
        for (let i = 0; i < spec.count && fallbackPool.length > 0; i++) {
          const baseQ = fallbackPool[i % fallbackPool.length];
          const cloneId = i < fallbackPool.length ? baseQ.id : `${baseQ.id}_fb${i}`;
          usedIds.add(baseQ.id);
          pickedQuestions.push({
            ...baseQ,
            id: cloneId,
            score: spec.score,
            partIndex: spec.partIndex,
            partTitle: spec.partTitle,
          });
        }
      }

      if (pickedQuestions.length > 0) {
        const subjectLabel = SUBJECT_NAME_MAP[subjectSlug] || 'Môn Học K-12';
        const totalPts = pickedQuestions.reduce((s, q) => s + q.score, 0);
        return stripExamPackageAnswers({
          id: `pkg-fallback-${examTrack.toLowerCase()}-${subjectSlug}-${Date.now().toString(36)}`,
          subjectSlug,
          subjectName: subjectLabel,
          level: level as PracticeLevel,
          grade: 12,
          chapterId: 0,
          chapterName:
            examTrack === 'GRADUATION_EXAM'
              ? `Tổng hợp Thi Tốt nghiệp THPT 12 — ${subjectLabel}`
              : `Tổng hợp Đánh giá năng lực 12 — ${subjectLabel}`,
          format,
          practiceMode: 'MOCK_EXAM',
          examTrack,
          title:
            examTrack === 'GRADUATION_EXAM'
              ? `Đề luyện thi Tốt nghiệp THPT 12 (Chuẩn 2025) — ${subjectLabel}`
              : `Bài test Đánh giá năng lực 12 — ${subjectLabel}`,
          durationMinutes:
            durationMinutes ||
            (examTrack === 'GRADUATION_EXAM'
              ? subjectSlug === 'tin-hoc'
                ? 50
                : 90
              : subjectSlug === 'tin-hoc'
                ? 45
                : 60),
          totalPoints: Math.round(totalPts * 100) / 100,
          questions: pickedQuestions,
        });
      }
    }

    const fallbackPkg = getPracticeExam(subjectSlug, level as PracticeLevel, grade, chapterId, format, {
      requestedCount: totalQuestions,
      quizCount: totalQuestions,
      durationMinutes,
      practiceMode: practiceMode === 'MOCK_EXAM' ? 'MOCK_EXAM' : 'TOPIC',
      targetDifficulty: targetDifficulty as any,
      topicTagFilter,
    });
    fallbackPkg.examTrack = examTrack;
    if (questionFormatFilter && questionFormatFilter !== 'ALL') {
      const targetType = questionFormatFilter === 'SINGLE_CHOICE' ? 'MULTIPLE_CHOICE' : questionFormatFilter;
      const filteredBank = getSystemQuestionBank().filter(
        (q) =>
          (q.subjectSlug === subjectSlug || (!q.subjectSlug && subjectSlug === 'toan-hoc')) &&
          Number(q.grade || 12) === 12 &&
          q.type === targetType
      );
      if (filteredBank.length > 0) {
        fallbackPkg.questions = Array.from({ length: totalQuestions }, (_, i) => {
          const baseQ = filteredBank[i % filteredBank.length];
          return {
            ...baseQ,
            id: i < filteredBank.length ? baseQ.id : `${baseQ.id}_ff${i}`,
          };
        });
      }
    }
    if (isRetake || shuffleAnswers) {
      const salt = `retake-${Date.now()}`;
      fallbackPkg.questions = fallbackPkg.questions.map((q) =>
        permuteQuestionChoicesGuaranteedShift(q, salt)
      );
    }
    return stripExamPackageAnswers(fallbackPkg);
  },

  /** Chấm điểm & giải phóng lời giải CHỈ SAU KHI NỘP BÀI (dùng cho tất cả chế độ làm bài) */
  async gradeExamPreview(payload: any): Promise<any> {
    try {
      const headers = getAuthHeaders();
      const res = await fetch('/api/v1/exams/grade-preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        return await res.json().catch(() => null);
      }
    } catch (err) {
      console.warn('[studentExamsService.gradeExamPreview] Error:', err);
    }
    return null;
  },

  /** Nộp bài thi lên Backend API: POST /api/v1/exams/submissions */
  async submitExamResult(payload: any): Promise<any> {
    try {
      const headers = getAuthHeaders();
      const res = await fetch('/api/v1/exams/submissions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('tokens-updated', { detail: { refreshFromBackend: true } })
          );
          useNotificationsStore.getState().syncFromBackend().catch(() => {});
          const unlocked = Array.isArray(json?.data?.unlockedAchievements)
            ? (json.data.unlockedAchievements as Array<{
                title?: string;
                rewardLightning?: number;
                rewardGem?: number;
              }>)
            : [];
          for (const ach of unlocked) {
            const parts: string[] = [];
            if ((ach.rewardLightning || 0) > 0) parts.push(`+${ach.rewardLightning} Tia Sáng ✨`);
            if ((ach.rewardGem || 0) > 0) parts.push(`+${ach.rewardGem} Ngọc 💎`);
            toast.success(`🏆 Mở khóa thành tựu: ${ach.title || 'Thành tựu mới'}!`, {
              description:
                parts.length > 0
                  ? `Bạn đã nhận thưởng ${parts.join(' & ')} và gắn huy hiệu lên Diễn đàn!`
                  : 'Chúc mừng bạn đã hoàn thành đủ 3/3 điều kiện!',
            });
          }
        }
        return json;
      }
    } catch (err) {
      console.warn('[studentExamsService.submitExamResult] Error submitting to BE:', err);
    }
    return null;
  },

  /** Lấy các câu hỏi đã được chỉnh sửa trong PostgreSQL theo danh sách ID */
  async getQuestionsByIds(ids: string[]): Promise<any[]> {
    if (!Array.isArray(ids) || ids.length === 0) return [];
    try {
      const headers = getAuthHeaders();
      const res = await fetch('/api/v1/exams/questions/by-ids', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({ ids }),
      });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        return Array.isArray(json?.data)
          ? json.data.map((row: any) => ({
              id: row.id,
              title: row.title,
              content: row.content,
              topicTag: row.topicTag,
              trapTag: row.trapTag,
              questionFormat: row.questionFormat,
              choices: row.choices,
              statements: Array.isArray(row.statements)
                ? row.statements.map((st: any) => ({
                    subId: st.subId,
                    statement: st.statement,
                  }))
                : undefined,
            }))
          : [];
      }
    } catch (err) {
      console.warn('[studentExamsService.getQuestionsByIds] Error:', err);
    }
    return [];
  },

  /** Admin chỉnh sửa trực tiếp câu hỏi & phương án trả lời ngay trong phòng thi (lưu thẳng PostgreSQL) */
  async updateQuestionDirect(questionId: string, payload: any): Promise<any> {
    const headers = getAuthHeaders();
    const res = await fetch(`/api/v1/exams/questions/${encodeURIComponent(questionId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.message || 'Không thể lưu chỉnh sửa câu hỏi vào PostgreSQL');
    }
    return json?.data || json;
  },
};
