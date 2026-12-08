'use client';

import * as React from 'react';
import { HOMEPAGE_FINAL_HTML } from '@/components/features/home/homepage-final-html';
import { HomePageSkeletonOverlay } from '@/components/skeletons/home-skeleton';
import { formatVietnameseDate, newsService } from '@/services/news.service';
import { MOCK_NEWS_ARTICLES, MOCK_NEWS_CATEGORIES } from '@/services/mock/news-data';
import type { NewsArticle, NewsCategory } from '@/types';

const DESKTOP_CSS_HREF = '/homepage/styles.css?v=20261209_desktop_v35';
const MOBILE_CSS_HREF = '/homepage/mobile.css?v=20261209_mobile_v14';
const DESKTOP_APP_JS = '/homepage/app.js?v=20261209_desktop_v35';
const MOBILE_APP_JS = '/homepage/mobile.js?v=20261209_mobile_v14';

const scriptPromises = new Map<string, Promise<void>>();

function loadScriptOnce(src: string): Promise<void> {
  const existing = scriptPromises.get(src);
  if (existing) return existing;

  const p = new Promise<void>((resolve, reject) => {
    const found = document.querySelector(`script[data-homepage-src="${src}"]`) as HTMLScriptElement | null;
    if (found && found.dataset.loaded === '1') {
      resolve();
      return;
    }

    const el = found || document.createElement('script');
    el.src = src;
    el.async = false;
    el.dataset.homepageSrc = src;
    el.onload = () => {
      el.dataset.loaded = '1';
      resolve();
    };
    el.onerror = () => {
      scriptPromises.delete(src);
      reject(new Error(`Failed to load ${src}`));
    };
    if (!found) {
      document.body.appendChild(el);
    }
  });

  scriptPromises.set(src, p);
  return p;
}

// Completely isolate the pure HTML/CSS/JS homepage DOM from React re-renders
const StaticHomepageRoot = React.memo(
  function StaticHomepageRoot() {
    return (
      <div
        id="schoolify-homepage-root"
        dangerouslySetInnerHTML={{ __html: HOMEPAGE_FINAL_HTML }}
      />
    );
  },
  () => true
);

export default function HomePage() {
  const [skeletonPhase, setSkeletonPhase] = React.useState<'show' | 'leaving' | 'gone'>('show');

  React.useEffect(() => {
    if (skeletonPhase !== 'leaving') return;
    const t = setTimeout(() => setSkeletonPhase('gone'), 520);
    return () => clearTimeout(t);
  }, [skeletonPhase]);

  // Đồng bộ box Tin tức (#tin-tuc) trên Trang Chủ giống 100% thiết kế & dữ liệu của trang /news
  React.useEffect(() => {
    let mounted = true;
    const newsSection = document.getElementById('tin-tuc');
    if (!newsSection) return;

    newsSection.dataset.newsManaged = 'react';
    const newsGrid = newsSection.querySelector('.news-grid') as HTMLElement | null;
    const filtersWrap = newsSection.querySelector('.news-filters') as HTMLElement | null;
    if (!newsGrid) return;

    const escapeHtml = (str?: string | null) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const CALENDAR_SVG =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>';
    const CLOCK_SVG =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
    const EYE_SVG =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>';
    const PIN_SVG =
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
    const ARROW_SVG =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

    let currentArticles: NewsArticle[] = [];
    let currentCategories: NewsCategory[] = [];
    let activeCatId = 'ALL';

    const renderCards = () => {
      const filtered =
        activeCatId === 'ALL'
          ? currentArticles
          : currentArticles.filter((a) => a.category_id === activeCatId);
      const visible = filtered.slice(0, 3);

      newsGrid.innerHTML = visible
        .map((article) => {
          const href = article.slug ? `/news/${encodeURIComponent(article.slug)}` : '/news';
          const catName = article.category?.name || 'Tin Giáo Dục';
          const dateStr = formatVietnameseDate(article.published_at || article.created_at);
          const readMin = article.reading_time_minutes || 3;
          const views = Number(article.view_count || 0).toLocaleString('vi-VN');
          const tagsHtml =
            Array.isArray(article.tags) && article.tags.length > 0
              ? `<div class="news-card__tags">${article.tags
                  .slice(0, 3)
                  .map((t) => `<span class="news-card__tag-pill">#${escapeHtml(t)}</span>`)
                  .join('')}</div>`
              : '';
          const pinHtml = article.is_pinned
            ? `<span class="news-card__pin" title="Bài viết được ghim">${PIN_SVG}</span>`
            : '';

          return `
            <a href="${href}" class="news-card news-card--unified">
              <div>
                <div class="news-card__media">
                  <img src="${escapeHtml(article.thumbnail_url || article.cover_image_url || '')}" alt="${escapeHtml(article.image_alt || article.title)}" class="news-card__img" loading="lazy" />
                  <div class="news-card__badges">
                    <span class="news-card__cat-pill">${escapeHtml(catName)}</span>
                    ${pinHtml}
                  </div>
                </div>
                <div class="news-card__content">
                  <div class="news-card__meta">
                    <span class="news-card__meta-item">${CALENDAR_SVG}<span>${escapeHtml(dateStr)}</span></span>
                    <span>•</span>
                    <span class="news-card__meta-item">${CLOCK_SVG}<span>${readMin} phút đọc</span></span>
                    <span>•</span>
                    <span class="news-card__meta-item">${EYE_SVG}<span>${views}</span></span>
                  </div>
                  <h3 class="news-card__title">${escapeHtml(article.title)}</h3>
                  <p class="news-card__desc">${escapeHtml(article.excerpt || '')}</p>
                  ${tagsHtml}
                </div>
              </div>
              <div class="news-card__footer">
                <span class="news-card__author">${escapeHtml(article.author_name || 'Schoolify')}</span>
                <span class="news-card__cta">Chi tiết ${ARROW_SVG}</span>
              </div>
            </a>
          `;
        })
        .join('');
    };

    const renderFilters = () => {
      if (!filtersWrap) return;
      const topCats = currentCategories.slice(0, 3);
      filtersWrap.innerHTML = [
        `<button type="button" class="news-filter-btn ${activeCatId === 'ALL' ? 'is-active' : ''}" data-cat-id="ALL">Tất cả</button>`,
        ...topCats.map(
          (c) =>
            `<button type="button" class="news-filter-btn ${activeCatId === c.id ? 'is-active' : ''}" data-cat-id="${escapeHtml(c.id)}">${escapeHtml(c.name)}</button>`
        ),
      ].join('');

      filtersWrap.querySelectorAll<HTMLButtonElement>('.news-filter-btn').forEach((btn) => {
        btn.onclick = () => {
          activeCatId = btn.dataset.catId || 'ALL';
          filtersWrap.querySelectorAll('.news-filter-btn').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          renderCards();
        };
      });
    };

    // Thêm nút "Xem tất cả tin tức →" phía dưới lưới tin tức (nếu chưa có)
    if (!newsSection.querySelector('.news-more-wrap')) {
      const moreWrap = document.createElement('div');
      moreWrap.className = 'news-more-wrap';
      moreWrap.innerHTML = `<a href="/news" class="news-more-link">Xem tất cả tin tức ${ARROW_SVG}</a>`;
      newsGrid.insertAdjacentElement('afterend', moreWrap);
    }

    // 1. Render ngay lập tức bằng fallback giống /news để không bị nháy box cũ
    const fallbackCatMap = new Map(MOCK_NEWS_CATEGORIES.map((c) => [c.id, c]));
    currentCategories = MOCK_NEWS_CATEGORIES;
    currentArticles = MOCK_NEWS_ARTICLES.map((a) => ({
      ...a,
      category: a.category || fallbackCatMap.get(a.category_id),
    }));
    renderFilters();
    renderCards();

    // 2. Đồng bộ bài viết thật từ CMS API (nếu có)
    Promise.all([
      newsService.getCategories(true),
      newsService.getArticles({ onlyPublic: true }),
    ])
      .then(([cats, arts]) => {
        if (!mounted) return;
        let updated = false;
        if (cats.length > 0) {
          currentCategories = cats;
          updated = true;
        }
        if (arts.length > 0) {
          const catMap = new Map(currentCategories.map((c) => [c.id, c]));
          currentArticles = arts.map((a) => ({
            ...a,
            category: a.category || catMap.get(a.category_id),
          }));
          updated = true;
        }
        if (updated) {
          renderFilters();
          renderCards();
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  React.useEffect(() => {
    let revealTimer: ReturnType<typeof setTimeout> | null = null;
    const revealHomepage = () => {
      if (revealTimer) return;
      revealTimer = setTimeout(() => setSkeletonPhase((p) => (p === 'show' ? 'leaving' : p)), 180);
    };
    const failsafe = setTimeout(revealHomepage, 5000);
    (window as any).__schoolifyRevealHomepage = revealHomepage;
    return () => {
      clearTimeout(failsafe);
      if (revealTimer) clearTimeout(revealTimer);
      delete (window as any).__schoolifyRevealHomepage;
    };
  }, []);

  React.useEffect(() => {
    let isCached = false;
    try {
      isCached =
        Boolean((window as any).__schoolifyPreloaderShown) ||
        sessionStorage.getItem('schoolify_preloader_seen') === '1';
    } catch (_) {
      isCached = false;
    }

    if (!isCached) {
      document.body.classList.add('is-loading');
    } else {
      document.body.classList.remove('is-loading');
      document.documentElement.classList.add('preloader-cached');
      const preloader = document.getElementById('preloader');
      if (preloader) {
        preloader.classList.add('is-done');
        preloader.style.display = 'none';
      }
    }

    let cancelled = false;
    let activeMode: 'mobile' | 'desktop' | null = null;
    const mobileMq = window.matchMedia('(max-width: 767.98px)');

    const teardownActive = () => {
      if (activeMode === 'mobile') {
        (window as any).__destroySchoolifyHomepageMobile?.();
      } else if (activeMode === 'desktop') {
        (window as any).__destroySchoolifyHomepage?.();
      }
      activeMode = null;
    };

    const bootForViewport = async () => {
      if (cancelled) return;
      const wantMobile = mobileMq.matches;
      const targetMode = wantMobile ? 'mobile' : 'desktop';
      if (activeMode === targetMode) return;

      teardownActive();

      try {
        if (wantMobile) {
          await loadScriptOnce(MOBILE_APP_JS);
          if (cancelled || !mobileMq.matches) return;
          activeMode = 'mobile';
          (window as any).__initSchoolifyHomepageMobile?.();
          (window as any).__schoolifyRevealHomepage?.();
        } else {
          await Promise.all([
            loadScriptOnce('/homepage/vendor/gsap.min.js'),
            loadScriptOnce('/homepage/vendor/ScrollTrigger.min.js?v=20261205_v29'),
            loadScriptOnce(DESKTOP_APP_JS),
          ]);
          if (cancelled || mobileMq.matches) return;
          activeMode = 'desktop';
          (window as any).__initSchoolifyHomepage?.();
          if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
            await Promise.race([
              document.fonts.ready.catch(() => {}),
              new Promise((r) => setTimeout(r, 400)),
            ]);
          }
          if (cancelled) return;
          (window as any).__schoolifyRevealHomepage?.();
        }
      } catch (_) {
        (window as any).__schoolifyRevealHomepage?.();
      }
    };

    bootForViewport();

    const onViewportChange = () => {
      bootForViewport();
    };
    mobileMq.addEventListener('change', onViewportChange);

    return () => {
      cancelled = true;
      mobileMq.removeEventListener('change', onViewportChange);
      document.body.classList.remove('is-loading');
      teardownActive();
    };
  }, []);

  return (
    <>
      <link rel="stylesheet" href={DESKTOP_CSS_HREF} media="(min-width: 768px)" />
      <link rel="stylesheet" href={MOBILE_CSS_HREF} media="(max-width: 767.98px)" />
      <StaticHomepageRoot />
      {skeletonPhase !== 'gone' && (
        <HomePageSkeletonOverlay leaving={skeletonPhase === 'leaving'} />
      )}
    </>
  );
}
