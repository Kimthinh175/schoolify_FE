'use client';

import * as React from 'react';
import { HOMEPAGE_FINAL_HTML } from '@/components/features/home/homepage-final-html';
import { HomePageSkeletonOverlay } from '@/components/skeletons/home-skeleton';

const DESKTOP_CSS_HREF = '/homepage/styles.css?v=20261205_desktop_v32';
const MOBILE_CSS_HREF = '/homepage/mobile.css?v=20261203_mobile_v13';
const DESKTOP_APP_JS = '/homepage/app.js?v=20261205_desktop_v32';
const MOBILE_APP_JS = '/homepage/mobile.js?v=20261203_mobile_v13';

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
