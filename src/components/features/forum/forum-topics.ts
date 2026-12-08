import type { ForumPost } from '@/services/forum.service';

export type ForumTopicKey = 'CHAT' | 'STRESS' | 'QA' | 'SHARE';

export interface ForumTopicMeta {
  key: ForumTopicKey;
  label: string;
  composerLabel: string;
  chapterValue: string;
  pillTone: 'neutral' | 'sage' | 'cyan' | 'warm';
}

export const FORUM_TOPICS: ForumTopicMeta[] = [
  {
    key: 'CHAT',
    label: 'Tám chuyện',
    composerLabel: 'Tám chuyện',
    chapterValue: 'Tám chuyện',
    pillTone: 'neutral',
  },
  {
    key: 'STRESS',
    label: 'Mùa thi & Xả stress',
    composerLabel: 'Mùa thi & Xả stress',
    chapterValue: 'Mùa thi & Xả stress',
    pillTone: 'sage',
  },
  {
    key: 'QA',
    label: 'Hỏi bài (KaTeX)',
    composerLabel: 'Hỏi bài tập',
    chapterValue: 'Hỏi bài tập',
    pillTone: 'cyan',
  },
  {
    key: 'SHARE',
    label: 'Chia sẻ mẹo & tài liệu',
    composerLabel: 'Chia sẻ mẹo & tài liệu',
    chapterValue: 'Chia sẻ mẹo & tài liệu',
    pillTone: 'warm',
  },
];

export const FORUM_TOPIC_MAP: Record<ForumTopicKey, ForumTopicMeta> = {
  CHAT: FORUM_TOPICS[0],
  STRESS: FORUM_TOPICS[1],
  QA: FORUM_TOPICS[2],
  SHARE: FORUM_TOPICS[3],
};

export function stripViDiacritics(input: string): string {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function normalizeTagToken(raw: string): string {
  return stripViDiacritics(raw)
    .replace(/^#+/, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 24);
}

export function isGeneralChatSubject(subject?: string | null): boolean {
  const norm = stripViDiacritics(subject || '');
  return (
    !norm ||
    norm === 'chung' ||
    norm === 'chuyen chung' ||
    norm === 'tam chuyen' ||
    norm === 'he thong'
  );
}

/**
 * Suy luận chủ đề hiển thị cho bài viết (hỗ trợ cả bài mới có chapterName lẫn bài cũ trong DB).
 */
export function resolveForumPostTopic(post: Pick<ForumPost, 'chapterName' | 'subject' | 'title' | 'tags' | 'hasMath' | 'content'>): ForumTopicKey {
  const chapter = stripViDiacritics(post.chapterName || '');
  if (chapter.includes('tam chuyen')) return 'CHAT';
  if (chapter.includes('xa stress') || chapter.includes('mua thi')) return 'STRESS';
  if (chapter.includes('chia se') || chapter.includes('tai lieu') || chapter.includes('meo')) return 'SHARE';
  if (chapter.includes('hoi bai')) return 'QA';

  const subjectNorm = stripViDiacritics(post.subject || '');
  const tagsNorm = (post.tags || []).map((t) => stripViDiacritics(t)).join(' ');
  const titleNorm = stripViDiacritics(post.title || '');
  const combined = `${tagsNorm} ${titleNorm}`;

  if (
    subjectNorm === 'tam chuyen' ||
    subjectNorm === 'he thong' ||
    combined.includes('tamchuyen') ||
    combined.includes('chuyenlop') ||
    combined.includes('lamquen') ||
    combined.includes('diemdanh') ||
    combined.includes('noi quy')
  ) {
    return 'CHAT';
  }

  if (
    combined.includes('stress') ||
    combined.includes('muathi') ||
    combined.includes('tam su') ||
    combined.includes('tamsu') ||
    combined.includes('ap luc')
  ) {
    return 'STRESS';
  }

  if (
    combined.includes('tai lieu') ||
    combined.includes('tailieu') ||
    combined.includes('meohoc') ||
    combined.includes('chia se') ||
    combined.includes('kinh nghiem') ||
    combined.includes('tom tat')
  ) {
    return 'SHARE';
  }

  return 'QA';
}

export function postHasLatexFormula(text?: string | null): boolean {
  if (!text) return false;
  return /\$\$[\s\S]+?\$\$|\$[^$\n]+\$/.test(text);
}
