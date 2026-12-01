/* ==========================================================================
   SCHOOLIFY — ORIGAMI EXAM GLIDER & CONSTELLATION NIGHT-SKY (app.js)
   1. Academic Night-Sky Preloader (0 -> 100% + Paper-Plane Spark Line)
   2. Interactive "Chòm Sao Điểm 10" Constellation & Wingtip Contrail Canvas
   3. Morphing Header + Slide-Over Drawer + 9⚡ / 💎 Wallet HUD (1x/day rule)
   4. Full Origami Glider Choreography:
      - Hero Glider 3D Banking & Upward Takeoff Surge
      - Act II: Giant CAD Origami Exam Glider Horizontal Wipe (Right -> Left)
      - Act III: 1 -> 9 (1-3-5 Squadron) Origami Gliders + Kinetic Headline
      - Act IV: Vertical Top-to-Bottom Glider Flight Path & Stage Unlock
      - Act V: Night Observatory Parallax & Giant Thin Count-Up Metrics
   5. Interactive K-12 Catalog Filter + Live 9⚡ Daily Simulator
   ========================================================================== */

(() => {
  'use strict';

  document.documentElement.classList.add('js-ready');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Adaptive Hardware Tiering: Detect low-end CPUs, memory, or mobile connections
  const isLowEndDevice = (() => {
    if (typeof window === 'undefined') return false;
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 4;
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;
    const isSlowConn = navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType));
    return cores <= 4 || mem <= 4 || isMobile || isSlowConn;
  })();

  if (isLowEndDevice) {
    document.documentElement.classList.add('is-low-end');
  }

  // Lifecycle state & cleanup registry
  let isHomepageActive = false;
  let activeCanvasRaf = null;
  const activeCleanups = [];

  function addCleanup(fn) {
    if (typeof fn === 'function') activeCleanups.push(fn);
  }

  function destroyHomepage() {
    if (!isHomepageActive && !(typeof window !== 'undefined' && window.__schoolifyHomepageRunning)) return;
    isHomepageActive = false;
    if (typeof window !== 'undefined') {
      window.__schoolifyHomepageRunning = false;
    }

    if (activeCanvasRaf) {
      cancelAnimationFrame(activeCanvasRaf);
      activeCanvasRaf = null;
    }

    if (lenisInstance) {
      try {
        lenisInstance.destroy();
      } catch (err) {}
      lenisInstance = null;
    }

    if (typeof window !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
      try {
        window.ScrollTrigger.getAll().forEach((st) => st.kill());
      } catch (err) {}
    }

    while (activeCleanups.length > 0) {
      const fn = activeCleanups.pop();
      try {
        fn();
      } catch (err) {}
    }
  }

  if (typeof window !== 'undefined') {
    window.__destroySchoolifyHomepage = destroyHomepage;
  }

  // =========================================================================
  // 1. CAD BLUEPRINT ORIGAMI PRELOADER & RUNWAY TAKEOFF
  // =========================================================================
  function initPreloader() {
    const preloader = document.getElementById('preloader');
    const loaderNum = document.getElementById('loaderNum');
    const loaderBar = document.getElementById('loaderBar');
    const loaderStatus = document.getElementById('loaderStatus');
    const loaderFacets = document.getElementById('loaderFacets');
    const drawPaths = preloader ? preloader.querySelectorAll('.loader-draw-path') : [];

    if (!preloader) {
      document.body.classList.remove('is-loading');
      return;
    }

    const hasSeen =
      (typeof window !== 'undefined' && Boolean(window.__schoolifyPreloaderShown)) ||
      (function () {
        try {
          return typeof sessionStorage !== 'undefined' && sessionStorage.getItem('schoolify_preloader_seen') === '1';
        } catch (e) {
          return false;
        }
      })();

    if (hasSeen) {
      document.body.classList.remove('is-loading');
      preloader.classList.add('is-done');
      preloader.style.display = 'none';
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.classList.add('preloader-cached');
      }
      return;
    }
    if (typeof window !== 'undefined') {
      window.__schoolifyPreloaderShown = true;
    }
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('schoolify_preloader_seen', '1');
      }
    } catch (e) {}

    let finished = false;
    let lastStatusPhase = -1;

    const STATUS_MESSAGES = [
      'Đang khởi tạo ma trận Toán & Tin 2025...',
      'Đồng bộ 3 dạng trắc nghiệm & Gia Sư AI 24/7...',
      'Nạp 9 Tia sáng mỗi ngày — Kiểm tra đường băng...',
      'Sẵn sàng cất cánh — Chạm đỉnh điểm 10!'
    ];

    const finishLoader = () => {
      if (finished) return;
      finished = true;
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('schoolify_preloader_seen', '1');
        }
      } catch (e) {}
      if (loaderNum) loaderNum.textContent = '100';
      if (loaderBar) loaderBar.style.width = '100%';
      if (loaderStatus) loaderStatus.textContent = STATUS_MESSAGES[3];
      if (loaderFacets) loaderFacets.style.opacity = '1';
      drawPaths.forEach((p) => {
        p.style.strokeDashoffset = '0';
      });

      preloader.classList.add('is-launching');

      setTimeout(() => {
        preloader.classList.add('is-done');
        preloader.style.display = 'none';
        document.body.classList.remove('is-loading');
        if (typeof document !== 'undefined' && document.documentElement) {
          document.documentElement.classList.add('preloader-cached');
        }
      }, 210);
    };

    const failsafeTimer = setTimeout(finishLoader, 2400);

    if (prefersReducedMotion) {
      clearTimeout(failsafeTimer);
      finishLoader();
      return;
    }

    const duration = 1320;
    const start = performance.now();

    function step(now) {
      if (finished) return;
      const t = Math.min(1, (now - start) / duration);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const pct = Math.round(eased * 100);

      if (loaderNum) loaderNum.textContent = String(pct);
      if (loaderBar) loaderBar.style.width = `${pct}%`;

      // Self-drawing CAD Origami creases + gradual paper facet materialization
      const dashOffset = Math.max(0, 100 - eased * 108);
      drawPaths.forEach((p) => {
        p.style.strokeDashoffset = dashOffset.toFixed(2);
      });

      if (loaderFacets) {
        const facetAlpha = Math.max(0.06, Math.min(0.98, (eased - 0.35) / 0.62));
        loaderFacets.style.opacity = facetAlpha.toFixed(3);
      }

      // Update live telemetry status without unnecessary DOM writes
      const phase = pct < 35 ? 0 : pct < 72 ? 1 : pct < 98 ? 2 : 3;
      if (phase !== lastStatusPhase && loaderStatus) {
        lastStatusPhase = phase;
        loaderStatus.textContent = STATUS_MESSAGES[phase];
      }

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        clearTimeout(failsafeTimer);
        finishLoader();
      }
    }

    requestAnimationFrame(step);
  }

  // =========================================================================
  // 2. INTERACTIVE "CHÒM SAO ĐIỂM 10" NIGHT-SKY & WINGTIP CONTRAILS CANVAS
  // =========================================================================
  function initConstellationSkyCanvas() {
    const canvas = document.getElementById('skyCanvas');
    const heroSection = document.getElementById('hero');
    const vesselBody = document.getElementById('heroVesselBody');
    if (!canvas || !heroSection) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let isHeroVisible = true;
    let rafId = null;

    let gliderCx = 0;
    let gliderNoseY = 0;
    let gliderTailY = 0;
    let wingHalf = 72;

    const pointer = { x: -9999, y: -9999, active: false, fade: 0 };
    const GLYPHS = ['10★', '∫ f(x)', 'O(n log n)', 'Python', 'C++', 'SQL', 'Δ', 'log₂ n', 'Casio', 'Đúng/Sai', '9.8+', 'lim'];

    const constellationStars = [];
    const stardustTrail = [];
    const shootingStars = [];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = heroSection.clientWidth || window.innerWidth;
      height = heroSection.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Pre-calculate and cache glider coordinates on resize (NO getBoundingClientRect in RAF!)
      gliderCx = width * 0.5;
      gliderNoseY = height * 0.48;
      gliderTailY = height * 0.84;
      wingHalf = Math.min(width * 0.22, 72);

      if (vesselBody) {
        const heroRect = heroSection.getBoundingClientRect();
        const bodyRect = vesselBody.getBoundingClientRect();
        if (bodyRect.width > 0) {
          gliderCx = bodyRect.left - heroRect.left + bodyRect.width * 0.5;
          gliderNoseY = bodyRect.top - heroRect.top + 8;
          gliderTailY = bodyRect.bottom - heroRect.top - 18;
          wingHalf = bodyRect.width * 0.48;
        }
      }

      constellationStars.length = 0;
      // Cap particle density to keep frame rendering < 16ms
      const count = isLowEndDevice ? 16 : width < 768 ? 22 : Math.min(46, Math.max(26, Math.floor((width * height) / 32000)));
      for (let i = 0; i < count; i++) {
        const hasGlyph = !isLowEndDevice && (i % 3 === 0);
        constellationStars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 8,
          vy: 6 + Math.random() * 14,
          r: hasGlyph ? 2.0 : 1.1 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          glyph: hasGlyph ? GLYPHS[i % GLYPHS.length] : null,
          isGold: i % 5 === 0
        });
      }
    }

    function spawnStardust(noseX, tailY, wingSpanHalf) {
      if (isLowEndDevice) return;
      const mode = Math.random();
      let sx = noseX;
      let sy = tailY;
      let vx = (Math.random() - 0.5) * 12;

      if (mode < 0.34) {
        sx = noseX - wingSpanHalf * 0.92 + (Math.random() - 0.5) * 5;
        sy = tailY + 12;
        vx = -5 - Math.random() * 8;
      } else if (mode < 0.68) {
        sx = noseX + wingSpanHalf * 0.92 + (Math.random() - 0.5) * 5;
        sy = tailY + 12;
        vx = 5 + Math.random() * 8;
      } else {
        sx = noseX + (Math.random() - 0.5) * 20;
        sy = tailY + Math.random() * 16;
      }

      const isSpark = Math.random() < 0.28;
      stardustTrail.push({
        x: sx,
        y: sy,
        vx,
        vy: 70 + Math.random() * 85,
        r: isSpark ? 2.2 : 1.1 + Math.random() * 2.0,
        life: 0,
        maxLife: 0.85 + Math.random() * 1.0,
        color: isSpark ? '251, 191, 36' : '0, 212, 255'
      });
    }

    function spawnShootingStar(originX, originY) {
      if (isLowEndDevice) return;
      const startX = originX ?? Math.random() * width * 0.8 + width * 0.1;
      const startY = originY ?? Math.random() * height * 0.35 + 40;
      const angle = Math.PI * 0.72 + (Math.random() - 0.5) * 0.25;
      const speed = 520 + Math.random() * 220;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.55,
        life: 0,
        maxLife: 0.65
      });
    }

    // e.offsetX/offsetY are relative to the event *target* (a child element such as the
    // headline or glider), not to the hero/canvas, which made the effect drift away from the
    // cursor. Always derive canvas-space coordinates from the hero's bounding rect instead.
    const toCanvasPoint = (e) => {
      const r = heroSection.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const onPointerMove = (e) => {
      const p = toCanvasPoint(e);
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onClick = (e) => {
      if (prefersReducedMotion) return;
      const p = toCanvasPoint(e);
      spawnShootingStar(p.x, p.y);
    };

    heroSection.addEventListener('pointermove', onPointerMove, { passive: true });
    heroSection.addEventListener('pointerleave', onPointerLeave, { passive: true });
    heroSection.addEventListener('click', onClick, { passive: true });

    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Scroll-Pause Optimization: Completely free CPU & GPU during user scrolling
    let isUserScrolling = false;
    let scrollPauseTimer = null;

    const onScrollPause = () => {
      isUserScrolling = true;
      if (scrollPauseTimer) clearTimeout(scrollPauseTimer);
      scrollPauseTimer = setTimeout(() => {
        isUserScrolling = false;
        if (isHeroVisible && !rafId && !prefersReducedMotion) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(render);
          activeCanvasRaf = rafId;
        }
      }, 150);
    };

    window.addEventListener('scroll', onScrollPause, { passive: true });
    addCleanup(() => {
      window.removeEventListener('scroll', onScrollPause);
      if (scrollPauseTimer) clearTimeout(scrollPauseTimer);
    });

    let lastTime = performance.now();
    let nextAutoMeteor = lastTime + 3600;

    function render(now) {
      if (!isHeroVisible || isUserScrolling) {
        rafId = null;
        activeCanvasRaf = null;
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const targetFade = pointer.active ? 1 : 0;
      pointer.fade += (targetFade - pointer.fade) * (1 - Math.exp(-(pointer.active ? 10 : 4.5) * dt));
      if (pointer.fade < 0.01 && !pointer.active) pointer.fade = 0;

      ctx.clearRect(0, 0, width, height);

      // 1) Update & draw Constellation Stars + Academic Glyphs
      for (let i = 0; i < constellationStars.length; i++) {
        const s = constellationStars[i];
        if (!prefersReducedMotion) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.y > height + 24) {
            s.y = -20;
            s.x = Math.random() * width;
          }
          if (s.x < -20) s.x = width + 20;
          if (s.x > width + 20) s.x = -20;
        }

        const twinkle = 0.45 + 0.55 * Math.sin(now * 0.0028 + s.phase);
        const distCursor = pointer.fade > 0.02
          ? Math.hypot(s.x - pointer.x, s.y - pointer.y)
          : 9999;
        const nearCursor = distCursor < 170;

        const baseAlpha = 0.28 + twinkle * 0.48;
        const alpha = nearCursor ? baseAlpha + (0.98 - baseAlpha) * pointer.fade : baseAlpha;
        ctx.fillStyle = s.isGold
          ? `rgba(251, 191, 36, ${alpha.toFixed(3)})`
          : nearCursor && pointer.fade > 0.25
            ? `rgba(0, 212, 255, ${alpha.toFixed(3)})`
            : `rgba(226, 232, 240, ${alpha.toFixed(3)})`;

        ctx.beginPath();
        ctx.arc(s.x, s.y, nearCursor ? s.r * (1 + 0.4 * pointer.fade) : s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.glyph && (nearCursor || twinkle > 0.62)) {
          ctx.font = `${nearCursor && pointer.fade > 0.3 ? 600 : 500} 11px Inter, sans-serif`;
          ctx.fillStyle = nearCursor && pointer.fade > 0.3
            ? `rgba(0, 212, 255, ${(0.42 + 0.54 * pointer.fade).toFixed(3)})`
            : s.isGold
              ? 'rgba(251, 191, 36, 0.55)'
              : 'rgba(148, 163, 184, 0.42)';
          ctx.fillText(s.glyph, s.x + 6, s.y - 5);
        }
      }

      // 2) Draw Constellation Mesh Lines with early distance-squared bailout
      const maxDist = 110;
      const maxDistSq = maxDist * maxDist;
      ctx.lineWidth = 1;
      for (let i = 0; i < constellationStars.length; i++) {
        const a = constellationStars[i];
        const distA = pointer.fade > 0.02 ? Math.hypot(a.x - pointer.x, a.y - pointer.y) : 9999;

        // Connect star to cursor when hovering (fades out smoothly on pointerleave)
        if (distA < 160 && pointer.fade > 0.02) {
          const lineAlpha = (1 - distA / 160) * 0.5 * pointer.fade;
          ctx.strokeStyle = `rgba(0, 212, 255, ${lineAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();

          // Link energized stars near center to glider nose
          const dxNose = a.x - gliderCx;
          const dyNose = a.y - gliderNoseY;
          const dNoseSq = dxNose * dxNose + dyNose * dyNose;
          if (dNoseSq < 220 * 220) {
            const distNose = Math.sqrt(dNoseSq);
            ctx.strokeStyle = `rgba(251, 191, 36, ${((1 - distNose / 220) * 0.38 * pointer.fade).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(gliderCx, gliderNoseY);
            ctx.stroke();
          }
        }

        // Connect nearby stars into subtle academic constellations (O(N^2) early exit)
        for (let j = i + 1; j < constellationStars.length; j++) {
          const b = constellationStars[j];
          const dx = a.x - b.x;
          if (dx > maxDist || dx < -maxDist) continue;
          const dy = a.y - b.y;
          if (dy > maxDist || dy < -maxDist) continue;
          const dSq = dx * dx + dy * dy;
          if (dSq < maxDistSq) {
            const d = Math.sqrt(dSq);
            const boost = distA < 160 ? 0.12 + 0.3 * pointer.fade : 0.12;
            const segAlpha = (1 - d / maxDist) * boost;
            ctx.strokeStyle =
              distA < 160 && pointer.fade > 0.25
                ? `rgba(0, 212, 255, ${segAlpha.toFixed(3)})`
                : `rgba(148, 163, 184, ${segAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw glowing cursor star node when hovering
      if (pointer.fade > 0.02) {
        ctx.fillStyle = `rgba(0, 212, 255, ${(0.95 * pointer.fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 3.2 * pointer.fade, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3) Dual Wingtip Luminous Contrail Ribbons Behind Origami Glider
      const sway = prefersReducedMotion ? 0 : Math.sin(now * 0.003) * 5;
      const drawWingContrail = (startX, endSpread) => {
        const grad = ctx.createLinearGradient(startX, gliderTailY, startX + endSpread, height);
        grad.addColorStop(0, 'rgba(0, 212, 255, 0.62)');
        grad.addColorStop(0.5, 'rgba(0, 184, 221, 0.22)');
        grad.addColorStop(1, 'rgba(0, 184, 221, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startX, gliderTailY);
        ctx.quadraticCurveTo(
          startX + endSpread * 0.45,
          gliderTailY + 85,
          startX + endSpread + sway,
          height + 24
        );
        ctx.stroke();
      };

      drawWingContrail(gliderCx - wingHalf * 0.92, -36);
      drawWingContrail(gliderCx + wingHalf * 0.92, 36);

      // 4) Spawn & render streaming Stardust Wake (capped to 35 items)
      if (!prefersReducedMotion && stardustTrail.length < 35 && Math.random() < 0.6) {
        spawnStardust(gliderCx, gliderTailY, wingHalf);
      }

      for (let i = stardustTrail.length - 1; i >= 0; i--) {
        const p = stardustTrail[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y > height + 24) {
          stardustTrail.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const fade = (1 - p.life / p.maxLife) * 0.65;
        ctx.fillStyle = `rgba(${p.color}, ${fade.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5) Occasional Shooting Star across the Academic Night Sky
      if (!prefersReducedMotion && now > nextAutoMeteor) {
        spawnShootingStar();
        nextAutoMeteor = now + 4500 + Math.random() * 3500;
      }

      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const m = shootingStars[i];
        m.life += dt;
        if (m.life >= m.maxLife) {
          shootingStars.splice(i, 1);
          continue;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const alpha = 1 - m.life / m.maxLife;
        const tailX = m.x - m.vx * 0.11;
        const tailY = m.y - m.vy * 0.11;
        const mGrad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        mGrad.addColorStop(0, `rgba(254, 240, 138, ${alpha.toFixed(3)})`);
        mGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.strokeStyle = mGrad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }

      if (!prefersReducedMotion && isHeroVisible) {
        rafId = requestAnimationFrame(render);
        activeCanvasRaf = rafId;
      }
    }

    let heroObserver = null;
    if ('IntersectionObserver' in window) {
      heroObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isHeroVisible = entry.isIntersecting;
            if (isHeroVisible && !rafId && !prefersReducedMotion) {
              lastTime = performance.now();
              rafId = requestAnimationFrame(render);
              activeCanvasRaf = rafId;
            } else if (!isHeroVisible && rafId) {
              cancelAnimationFrame(rafId);
              rafId = null;
              activeCanvasRaf = null;
            }
          });
        },
        { threshold: 0.01 }
      );
      heroObserver.observe(heroSection);
    }

    addCleanup(() => {
      if (heroObserver) heroObserver.disconnect();
      heroSection.removeEventListener('pointermove', onPointerMove);
      heroSection.removeEventListener('pointerleave', onPointerLeave);
      heroSection.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
        activeCanvasRaf = null;
      }
    });

    render(performance.now());
  }

  // =========================================================================
  // 3. SMOOTH SCROLL (LENIS) + MORPHING HEADER + DRAWER + WALLET HUD
  // =========================================================================
  let lenisInstance = null;

  function initSmoothScrollAndNav() {
    const siteHeader = document.getElementById('siteHeader');
    const menuDrawer = document.getElementById('menuDrawer');
    const menuOpenBtn = document.getElementById('menuOpenBtn');
    const menuCloseBtn = document.getElementById('menuCloseBtn');
    const menuBackdrop = document.getElementById('menuBackdrop');

    const isTouchDevice = typeof window !== 'undefined' && ('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0) && window.innerWidth < 768;
    if (typeof window.Lenis !== 'undefined' && !prefersReducedMotion && !isTouchDevice) {
      lenisInstance = new window.Lenis({
        duration: 1.12,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true
      });

      if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
        lenisInstance.on('scroll', window.ScrollTrigger.update);
        const tickerFn = (time) => {
          if (lenisInstance) lenisInstance.raf(time * 1000);
        };
        window.gsap.ticker.add(tickerFn);
        window.gsap.ticker.lagSmoothing(0);
        addCleanup(() => {
          if (typeof window.gsap !== 'undefined' && window.gsap.ticker) {
            window.gsap.ticker.remove(tickerFn);
          }
        });
      } else {
        let smoothRafId = null;
        const raf = (time) => {
          if (lenisInstance) {
            lenisInstance.raf(time);
            smoothRafId = requestAnimationFrame(raf);
          }
        };
        smoothRafId = requestAnimationFrame(raf);
        addCleanup(() => {
          if (smoothRafId) cancelAnimationFrame(smoothRafId);
        });
      }

      addCleanup(() => {
        if (lenisInstance) {
          try {
            lenisInstance.destroy();
          } catch (e) {}
          lenisInstance = null;
        }
      });
    }

    let headerThreshold = Math.max(240, window.innerHeight * 0.72);
    let lastHeaderScrolled = null;
    const updateHeaderState = () => {
      if (!siteHeader) return;
      const isScrolled = window.scrollY > headerThreshold;
      if (isScrolled !== lastHeaderScrolled) {
        lastHeaderScrolled = isScrolled;
        siteHeader.classList.toggle('is-scrolled', isScrolled);
      }
    };
    const onHeaderResize = () => {
      headerThreshold = Math.max(240, window.innerHeight * 0.72);
      updateHeaderState();
    };

    updateHeaderState();
    window.addEventListener('scroll', updateHeaderState, { passive: true });
    window.addEventListener('resize', onHeaderResize, { passive: true });
    addCleanup(() => {
      window.removeEventListener('scroll', updateHeaderState);
      window.removeEventListener('resize', onHeaderResize);
    });

    const setDrawer = (open) => {
      if (!menuDrawer) return;
      menuDrawer.classList.toggle('is-open', open);
      menuDrawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    };

    if (menuOpenBtn) menuOpenBtn.addEventListener('click', () => setDrawer(true));
    if (menuCloseBtn) menuCloseBtn.addEventListener('click', () => setDrawer(false));
    if (menuBackdrop) menuBackdrop.addEventListener('click', () => setDrawer(false));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setDrawer(false);
    });

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const targetId = anchor.getAttribute('href');
        if (!targetId || targetId === '#') return;
        const targetEl = document.querySelector(targetId);
        if (!targetEl) return;

        e.preventDefault();
        setDrawer(false);

        if (lenisInstance) {
          lenisInstance.scrollTo(targetEl, { offset: 0 });
        } else {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  let toastTimer = null;
  function showAppToast(message) {
    const toastEl = document.getElementById('appToast');
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3600);
  }

  function initAuthAndWallet() {
    const headerLoginBtn = document.getElementById('headerLoginBtn');
    const hudWallet = document.getElementById('hudWallet');
    const hudTrigger = document.getElementById('hudTrigger');
    const hudPopover = document.getElementById('hudPopover');
    const memberNameLabel = document.getElementById('memberNameLabel');
    const logoutSimBtn = document.getElementById('logoutSimBtn');
    const dailyCheckinBtn = document.getElementById('dailyCheckinBtn');
    const checkinSubtext = document.getElementById('checkinSubtext');
    const checkinNotice = document.getElementById('checkinNotice');

    const headerRayCount = document.getElementById('headerRayCount');
    const headerGemCount = document.getElementById('headerGemCount');
    const popRayCount = document.getElementById('popRayCount');
    const popGemCount = document.getElementById('popGemCount');

    const authModal = document.getElementById('authModal');
    const authModalBackdrop = document.getElementById('authModalBackdrop');
    const authModalClose = document.getElementById('authModalClose');
    const authStepInit = document.getElementById('authStepInit');
    const authStepOtp = document.getElementById('authStepOtp');
    const googleLoginBtn = document.getElementById('googleLoginBtn');
    const phoneLoginForm = document.getElementById('phoneLoginForm');
    const phoneInput = document.getElementById('phoneInput');
    const phoneError = document.getElementById('phoneError');
    const otpPhoneDisplay = document.getElementById('otpPhoneDisplay');
    const otpBackBtn = document.getElementById('otpBackBtn');
    const otpBoxesWrap = document.getElementById('otpBoxes');
    const otpInputs = otpBoxesWrap ? Array.from(otpBoxesWrap.querySelectorAll('input')) : [];
    const verifyOtpBtn = document.getElementById('verifyOtpBtn');
    const menuDrawer = document.getElementById('menuDrawer');

    let isLoggedIn = false;
    let memberTitle = 'Học viên Schoolify';
    let rays = 9;
    let gems = 20;
    let claimedToday = true;

    try {
      const stored = localStorage.getItem('schoolify-auth-storage');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.state?.isAuthenticated && parsed?.state?.user) {
          isLoggedIn = true;
          const u = parsed.state.user;
          memberTitle = u.fullname || u.email?.split('@')[0] || 'Học viên Schoolify';
          rays = u.exam_points ?? 9;
          gems = u.points ?? 20;
        }
      }
    } catch (_) {}

    const syncMemberUI = () => {
      if (headerLoginBtn) headerLoginBtn.hidden = isLoggedIn;
      if (hudWallet) hudWallet.hidden = !isLoggedIn;
      if (memberNameLabel) memberNameLabel.textContent = memberTitle;

      if (headerRayCount) headerRayCount.textContent = String(rays);
      if (headerGemCount) headerGemCount.textContent = String(gems);
      if (popRayCount) popRayCount.textContent = String(rays);
      if (popGemCount) popGemCount.textContent = String(gems);

      if (checkinSubtext) {
        checkinSubtext.textContent = claimedToday
          ? 'Đã nhận 9 Tia sáng hôm nay (tự động cấp mới lúc 00:00).'
          : 'Mỗi ngày đăng nhập nhận cố định 9 Tia sáng (reset 00:00).';
      }
      if (dailyCheckinBtn) {
        dailyCheckinBtn.textContent = claimedToday ? 'Đã nhận hôm nay ✓' : 'Điểm danh +9';
        dailyCheckinBtn.classList.toggle('is-claimed', claimedToday);
      }
    };

    const setAuthModal = (open) => {
      if (!authModal) return;
      if (open && menuDrawer) {
        menuDrawer.classList.remove('is-open');
        menuDrawer.setAttribute('aria-hidden', 'true');
      }
      authModal.classList.toggle('is-open', open);
      authModal.setAttribute('aria-hidden', open ? 'false' : 'true');

      if (open) {
        if (authStepInit) authStepInit.hidden = false;
        if (authStepOtp) authStepOtp.hidden = true;
        if (phoneError) phoneError.hidden = true;
      }
    };

    const completeLogin = (displayLabel, methodText) => {
      isLoggedIn = true;
      memberTitle = displayLabel;
      rays = 9;
      gems = 20;
      claimedToday = true;
      if (checkinNotice) checkinNotice.hidden = true;
      syncMemberUI();
      setAuthModal(false);
      showAppToast(
        `${methodText} thành công! Chào mừng ${displayLabel} — bạn nhận được 9 Tia sáng hôm nay & 20 Ngọc Tri Thức khởi đầu.`
      );
    };

    // Open Login Modal from any [data-open-login] trigger
    document.querySelectorAll('[data-open-login]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (isLoggedIn) {
          if (menuDrawer) {
            menuDrawer.classList.remove('is-open');
            menuDrawer.setAttribute('aria-hidden', 'true');
          }
          if (hudPopover && hudTrigger) {
            hudPopover.classList.add('is-open');
            hudTrigger.setAttribute('aria-expanded', 'true');
          }
          showAppToast(`Bạn đang đăng nhập (${memberTitle}) — sẵn sàng vào luyện đề Toán & Tin!`);
          return;
        }
        setAuthModal(true);
      });
    });

    if (authModalClose) authModalClose.addEventListener('click', () => setAuthModal(false));
    if (authModalBackdrop) authModalBackdrop.addEventListener('click', () => setAuthModal(false));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setAuthModal(false);
    });

    // Option 1: 1-Click Google Login
    if (googleLoginBtn) {
      googleLoginBtn.addEventListener('click', () => {
        completeLogin('Học viên (Google)', 'Đăng nhập Google');
      });
    }

    // Option 2: Phone Number -> Send 6-Digit OTP
    if (phoneLoginForm && phoneInput) {
      phoneLoginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const digits = phoneInput.value.replace(/\D/g, '');
        if (digits.length < 9 || digits.length > 11) {
          if (phoneError) {
            phoneError.hidden = false;
            phoneError.textContent = 'Vui lòng nhập số điện thoại hợp lệ (9–10 chữ số).';
          }
          phoneInput.focus();
          return;
        }
        if (phoneError) phoneError.hidden = true;

        const cleanPhone = digits.startsWith('0') ? digits : `0${digits}`;
        if (otpPhoneDisplay) otpPhoneDisplay.textContent = cleanPhone;
        if (authStepInit) authStepInit.hidden = true;
        if (authStepOtp) authStepOtp.hidden = false;

        otpInputs.forEach((inp) => {
          inp.value = '';
        });
        if (otpInputs[0]) otpInputs[0].focus();
      });
    }

    if (otpBackBtn) {
      otpBackBtn.addEventListener('click', () => {
        if (authStepOtp) authStepOtp.hidden = true;
        if (authStepInit) authStepInit.hidden = false;
        if (phoneInput) phoneInput.focus();
      });
    }

    // 6-Box OTP Keyboard & Paste UX
    otpInputs.forEach((input, idx) => {
      input.addEventListener('input', (e) => {
        const val = e.target.value.replace(/\D/g, '');
        e.target.value = val.slice(-1);
        if (e.target.value && idx < otpInputs.length - 1) {
          otpInputs[idx + 1].focus();
        }
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !input.value && idx > 0) {
          otpInputs[idx - 1].focus();
        } else if (e.key === 'Enter' && verifyOtpBtn) {
          verifyOtpBtn.click();
        }
      });

      input.addEventListener('paste', (e) => {
        const pasted = (e.clipboardData || window.clipboardData)
          .getData('text')
          .replace(/\D/g, '')
          .slice(0, 6);
        if (!pasted) return;
        e.preventDefault();
        pasted.split('').forEach((ch, i) => {
          if (otpInputs[i]) otpInputs[i].value = ch;
        });
        const focusIdx = Math.min(pasted.length, otpInputs.length - 1);
        if (otpInputs[focusIdx]) otpInputs[focusIdx].focus();
      });
    });

    if (verifyOtpBtn) {
      verifyOtpBtn.addEventListener('click', () => {
        const code = otpInputs.map((i) => i.value).join('');
        if (code.length < 6) {
          const firstEmpty = otpInputs.find((i) => !i.value) || otpInputs[0];
          if (firstEmpty) firstEmpty.focus();
          showAppToast('Vui lòng nhập đủ 6 chữ số mã xác thực OTP.');
          return;
        }
        const shownPhone = otpPhoneDisplay ? otpPhoneDisplay.textContent : 'SĐT';
        const masked =
          shownPhone.length >= 7
            ? `${shownPhone.slice(0, 4)}***${shownPhone.slice(-3)}`
            : shownPhone;
        completeLogin(`Học viên (${masked})`, 'Xác thực OTP');
      });
    }

    // Member Wallet Popover Controls
    const showNotice = (msg, isWarn = false) => {
      if (!checkinNotice) return;
      checkinNotice.hidden = false;
      checkinNotice.textContent = msg;
      checkinNotice.classList.toggle('is-warn', isWarn);
    };

    if (hudTrigger && hudPopover) {
      hudTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !hudPopover.classList.contains('is-open');
        hudPopover.classList.toggle('is-open', willOpen);
        hudTrigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });

      document.addEventListener('click', (e) => {
        if (hudWallet && !hudWallet.contains(e.target)) {
          hudPopover.classList.remove('is-open');
          hudTrigger.setAttribute('aria-expanded', 'false');
        }
      });
    }

    if (dailyCheckinBtn) {
      dailyCheckinBtn.addEventListener('click', () => {
        if (!claimedToday) {
          claimedToday = true;
          rays = 9;
          syncMemberUI();
          showNotice('Đã cấp cố định 9 Tia sáng hôm nay vào ví học viên!', false);
        } else {
          showNotice('Bạn đã nhận đủ 9 Tia sáng hôm nay. Hạn mức reset vào 00:00 ngày mai!', true);
        }
      });
    }

    if (logoutSimBtn) {
      logoutSimBtn.addEventListener('click', () => {
        isLoggedIn = false;
        if (hudPopover) hudPopover.classList.remove('is-open');
        if (hudTrigger) hudTrigger.setAttribute('aria-expanded', 'false');
        syncMemberUI();
        showAppToast('Đã đăng xuất về giao diện Khách xem trang chủ.');
      });
    }

    syncMemberUI();
  }

  // =========================================================================
  // 4. ORIGAMI EXAM GLIDER SCROLL CHOREOGRAPHY (GSAP + NATIVE FALLBACK)
  // =========================================================================
  function initOrigamiChoreography() {
    const heroSection = document.getElementById('hero');
    const heroGliderRig = document.getElementById('heroShipRig');

    let pointerX = 0;
    let pointerY = 0;
    let bankDeg = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let targetBankDeg = 0;
    let isPointerInside = false;
    let scrollSurgeY = 0;
    let scrollScale = 1;

    const applyHeroGliderTransform = () => {
      if (!heroGliderRig) return;
      heroGliderRig.style.transform = `translate3d(${pointerX.toFixed(2)}px, ${(scrollSurgeY + pointerY).toFixed(2)}px, 0) rotate(${bankDeg.toFixed(2)}deg) scale(${scrollScale.toFixed(3)})`;
    };

    if (heroSection && heroGliderRig && !prefersReducedMotion && !isLowEndDevice) {
      let gliderLerpRaf = 0;
      let lastLerpTime = 0;
      let heroRect = null;

      const updateHeroRect = () => {
        if (heroSection) heroRect = heroSection.getBoundingClientRect();
      };
      window.addEventListener('resize', updateHeroRect, { passive: true });
      addCleanup(() => window.removeEventListener('resize', updateHeroRect));

      const stepHeroGliderLerp = (now) => {
        const dt = lastLerpTime ? Math.min(0.05, Math.max(0.001, (now - lastLerpTime) / 1000)) : 0.016;
        lastLerpTime = now;

        // Khi đang di chuột: bám mượt (speed 9.5); khi mất dấu chuột (vào chatbox/ra ngoài): lướt êm về tâm (speed 4.2)
        const speed = isPointerInside ? 9.5 : 4.2;
        const alpha = 1 - Math.exp(-speed * dt);

        pointerX += (targetPointerX - pointerX) * alpha;
        pointerY += (targetPointerY - pointerY) * alpha;
        bankDeg += (targetBankDeg - bankDeg) * alpha;

        const remX = Math.abs(targetPointerX - pointerX);
        const remY = Math.abs(targetPointerY - pointerY);
        const remB = Math.abs(targetBankDeg - bankDeg);

        if (remX < 0.04 && remY < 0.04 && remB < 0.02) {
          pointerX = targetPointerX;
          pointerY = targetPointerY;
          bankDeg = targetBankDeg;
          applyHeroGliderTransform();
          gliderLerpRaf = 0;
          lastLerpTime = 0;
          return;
        }

        applyHeroGliderTransform();
        gliderLerpRaf = requestAnimationFrame(stepHeroGliderLerp);
      };

      const ensureGliderLerpRunning = () => {
        if (!gliderLerpRaf) {
          lastLerpTime = performance.now();
          gliderLerpRaf = requestAnimationFrame(stepHeroGliderLerp);
        }
      };

      const onHeroPointerEnter = () => {
        isPointerInside = true;
        updateHeroRect();
      };

      const onHeroPointerMove = (e) => {
        isPointerInside = true;
        if (!heroRect) updateHeroRect();
        const r = heroRect || { left: 0, top: 0, width: window.innerWidth, height: 600 };
        const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / (r.width || 1) - 0.5));
        const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / (r.height || 1) - 0.5));
        targetPointerX = nx * 24;
        targetPointerY = ny * 12;
        targetBankDeg = nx * 5.5;
        ensureGliderLerpRunning();
      };

      const onHeroPointerLeave = () => {
        isPointerInside = false;
        targetPointerX = 0;
        targetPointerY = 0;
        targetBankDeg = 0;
        ensureGliderLerpRunning();
      };

      heroSection.addEventListener('pointerenter', onHeroPointerEnter, { passive: true });
      heroSection.addEventListener('pointermove', onHeroPointerMove, { passive: true });
      heroSection.addEventListener('pointerleave', onHeroPointerLeave, { passive: true });
      window.addEventListener('blur', onHeroPointerLeave, { passive: true });

      addCleanup(() => {
        if (gliderLerpRaf) cancelAnimationFrame(gliderLerpRaf);
        heroSection.removeEventListener('pointerenter', onHeroPointerEnter);
        heroSection.removeEventListener('pointermove', onHeroPointerMove);
        heroSection.removeEventListener('pointerleave', onHeroPointerLeave);
        window.removeEventListener('blur', onHeroPointerLeave);
      });
    }

    const hasGSAP =
      typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

    if (!hasGSAP) {
      document.documentElement.classList.add('no-gsap');
      initNativeScrollFallback((surge, sc) => {
        scrollSurgeY = surge;
        scrollScale = sc;
        applyHeroGliderTransform();
      });
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();
    addCleanup(() => mm.revert());

    // -----------------------------------------------------------------------
    // ACT I: Origami Glider Takeoff Surge (Soars Upward on Scroll!)
    // -----------------------------------------------------------------------
    if (heroSection && heroGliderRig && !prefersReducedMotion) {
      mm.add('(min-width: 768px)', () => {
        ScrollTrigger.create({
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            scrollSurgeY = -self.progress * 245;
            scrollScale = 1 + self.progress * 0.08;
            applyHeroGliderTransform();
          }
        });
      });

      mm.add('(max-width: 767px)', () => {
        ScrollTrigger.create({
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            scrollSurgeY = -self.progress * 90;
            scrollScale = 1 + self.progress * 0.04;
            applyHeroGliderTransform();
          }
        });
      });
    }

    // -----------------------------------------------------------------------
    // ACT II & III (V6): Continuous Aerodynamic Voyage (CargoKite Continuum)
    // Giant CAD Origami Glider sweeps Right -> Left & seamlessly tows 9 Gliders
    // -----------------------------------------------------------------------
    // Helper: Measure layout Y relative to container (ignores CSS transforms on words)
    const getWordLayoutTop = (el, rootEl) => {
      let top = 0;
      let cur = el;
      while (cur && cur !== rootEl && cur instanceof HTMLElement) {
        top += cur.offsetTop || 0;
        cur = cur.offsetParent;
      }
      return top;
    };

    // Helper: Group word spans into visual lines by layout Y
    const groupWordsByVisualLines = (wordEls, rootEl) => {
      const lines = [];
      let currentLine = [];
      let currentTop = null;
      wordEls.forEach((wEl) => {
        const top = getWordLayoutTop(wEl, rootEl);
        if (currentTop === null || Math.abs(top - currentTop) <= 16) {
          currentLine.push(wEl);
          if (currentTop === null) currentTop = top;
        } else {
          if (currentLine.length) lines.push(currentLine);
          currentLine = [wEl];
          currentTop = top;
        }
      });
      if (currentLine.length) lines.push(currentLine);
      return lines;
    };

    // Helper: Fast word-by-word sweep per line (~36ms/word) + 0.8s (800ms) delay before next line
    const createLineSteppedController = (
      wordEls,
      rootEl,
      baseClass,
      wordStepMs = 36,
      lineDelayMs = 800
    ) => {
      const state = {
        wordEls,
        rootEl,
        baseClass,
        wordStepMs,
        lineDelayMs,
        lines: [],
        timers: [],
        isTriggered: false
      };

      const clearTimers = () => {
        state.timers.forEach((tid) => clearTimeout(tid));
        state.timers = [];
      };

      const rebuildLines = () => {
        state.lines = groupWordsByVisualLines(state.wordEls, state.rootEl);
      };

      const resetImmediate = () => {
        clearTimers();
        state.isTriggered = false;
        state.wordEls.forEach((wEl) => {
          wEl.className = `${baseClass} is-dim`;
        });
      };

      const playForward = () => {
        if (state.isTriggered) return;
        state.isTriggered = true;
        clearTimers();
        if (!state.lines || !state.lines.length) rebuildLines();

        state.wordEls.forEach((wEl) => {
          wEl.className = `${baseClass} is-dim`;
        });

        let lineStartMs = 0;
        const settleMs = 130;

        state.lines.forEach((lineWords) => {
          lineWords.forEach((wEl, wIdx) => {
            const triggerAt = lineStartMs + wIdx * state.wordStepMs;
            const tActive = setTimeout(() => {
              if (!state.isTriggered) return;
              wEl.className = `${baseClass} is-active-word`;
            }, triggerAt);
            const tLit = setTimeout(() => {
              if (!state.isTriggered) return;
              wEl.className = `${baseClass} is-lit`;
            }, triggerAt + settleMs);
            state.timers.push(tActive, tLit);
          });

          // Last word on this line finishes settling at:
          const lineFinishMs =
            lineStartMs + Math.max(0, lineWords.length - 1) * state.wordStepMs + settleMs;
          // Hold 0.8s (800ms) after the line finishes before starting the next line
          lineStartMs = lineFinishMs + state.lineDelayMs;
        });
      };

      const playReverse = () => {
        if (!state.isTriggered) return;
        state.isTriggered = false;
        clearTimers();
        if (!state.lines || !state.lines.length) rebuildLines();

        const reversedLines = state.lines.slice().reverse();
        let revStartMs = 0;
        reversedLines.forEach((lineWords) => {
          const revWords = lineWords.slice().reverse();
          revWords.forEach((wEl, wIdx) => {
            const tid = setTimeout(() => {
              if (state.isTriggered) return;
              wEl.className = `${baseClass} is-dim`;
            }, revStartMs + wIdx * 16);
            state.timers.push(tid);
          });
          revStartMs += revWords.length * 16 + 50;
        });
      };

      rebuildLines();
      return { state, rebuildLines, resetImmediate, playForward, playReverse };
    };

    // Helper: Assign CSS transition-delay per visual line (fast word sweep + 0.8s inter-line pause)
    const applyLineSteppedCssDelays = (
      rootEl,
      wordSelector,
      wordStepMs = 36,
      lineDelayMs = 800
    ) => {
      if (!rootEl) return;
      const wordEls = Array.from(rootEl.querySelectorAll(wordSelector));
      if (!wordEls.length) return;
      if (window.innerWidth < 768) {
        wordEls.forEach((wEl, idx) => {
          wEl.style.transitionDelay = `${Math.min(idx * 22, 320)}ms`;
        });
        return;
      }
      const lines = groupWordsByVisualLines(wordEls, rootEl);
      let lineStartMs = 0;
      const settleMs = 150;
      lines.forEach((lineWords) => {
        lineWords.forEach((wEl, wIdx) => {
          wEl.style.transitionDelay = `${lineStartMs + wIdx * wordStepMs}ms`;
        });
        lineStartMs += Math.max(0, lineWords.length - 1) * wordStepMs + settleMs + lineDelayMs;
      });
    };

    const resetLineSteppedCssDelays = (rootEl, wordSelector) => {
      if (!rootEl) return;
      rootEl.querySelectorAll(wordSelector).forEach((wEl) => {
        wEl.style.transitionDelay = '0ms';
      });
    };

    const flightSection = document.getElementById('chuyen-dich');
    const flightPin = document.getElementById('paradigmPin');
    const horizGlider = document.getElementById('horizShip');
    const beforeLayer = document.getElementById('textBeforeLayer');
    const afterLayer = document.getElementById('textAfterLayer');
    const swarmConvoy = document.getElementById('swarmConvoy');
    const swarmUnits = gsap.utils.toArray('.swarm-unit');

    if (flightSection && flightPin && horizGlider && swarmConvoy && swarmUnits.length) {
      // Dynamically wrap words inside #swarmConvoy .swarm-headline for kinetic word animation
      const swarmHeadline = swarmConvoy ? swarmConvoy.querySelector('.swarm-headline') : null;
      if (swarmHeadline && !swarmHeadline.dataset.wordsWrapped) {
        swarmHeadline.dataset.wordsWrapped = '1';
        const wrapNodeWords = (node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            const text = node.nodeValue || '';
            if (!text.trim()) return;
            const frag = document.createDocumentFragment();
            const parts = text.split(/(\s+)/);
            parts.forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) {
                frag.appendChild(document.createTextNode(' '));
              } else {
                const span = document.createElement('span');
                span.className = 'swarm-word is-dim';
                span.textContent = part;
                frag.appendChild(span);
              }
            });
            node.parentNode.replaceChild(frag, node);
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            Array.from(node.childNodes).forEach(wrapNodeWords);
          }
        };
        wrapNodeWords(swarmHeadline);
      }

      const cdWords = afterLayer ? Array.from(afterLayer.querySelectorAll('.cd-word')) : [];
      const swarmWords = swarmHeadline ? Array.from(swarmHeadline.querySelectorAll('.swarm-word')) : [];

      const cdWordCtrl = createLineSteppedController(cdWords, afterLayer, 'cd-word', 36, 800);
      const swarmWordCtrl = createLineSteppedController(
        swarmWords,
        swarmHeadline,
        'swarm-word',
        36,
        800
      );
      cdWordCtrl.resetImmediate();
      swarmWordCtrl.resetImmediate();

      window.addEventListener(
        'resize',
        () => {
          cdWordCtrl.rebuildLines();
          swarmWordCtrl.rebuildLines();
        },
        { passive: true }
      );

      const syncWipeMask = (p) => {
        const vw = window.innerWidth || 1;
        const shipW = horizGlider.offsetWidth || Math.min(1740, Math.max(980, vw * 1.18));

        if (p <= 0.001) {
          if (beforeLayer) beforeLayer.style.clipPath = 'inset(0 0% 0 0)';
          if (afterLayer) afterLayer.style.clipPath = 'inset(0 0 0 100%)';
        } else if (p >= 0.30) {
          if (beforeLayer) beforeLayer.style.clipPath = 'inset(0 100% 0 0)';
          if (afterLayer) afterLayer.style.clipPath = 'inset(0 0 0 0%)';
        } else {
          // Pure mathematical wing tracking synced 1:1 with horizGlider's tween (0.00 -> 0.30)
          const pPlane = Math.max(0, Math.min(1, p / 0.30));
          const startX = vw * 0.96;
          const endX = -(shipW + vw * 0.16);
          const curX = startX + (endX - startX) * pPlane;

          // Leading fuselage erases old text; wide trailing wings reveal new text.
          const eraseX = curX + shipW * 0.36;
          const revealX = curX + shipW * 0.72;

          const keepLeftPct = Math.max(0, Math.min(100, (eraseX / vw) * 100));
          const eraseRightPct = 100 - keepLeftPct;
          const revealLeftPct = Math.max(0, Math.min(100, (revealX / vw) * 100));

          if (beforeLayer) {
            beforeLayer.style.clipPath = `inset(0 ${eraseRightPct.toFixed(2)}% 0 0)`;
          }
          if (afterLayer) {
            afterLayer.style.clipPath = `inset(0 0 0 ${revealLeftPct.toFixed(2)}%)`;
          }
        }

        // Line-Stepped Fast Word Highlight + 0.8s Inter-Line Delay on #textAfterLayer
        if (cdWords.length) {
          if (p >= 0.15) {
            cdWordCtrl.playForward();
          } else if (p < 0.10) {
            cdWordCtrl.playReverse();
          }
        }

        // Line-Stepped Fast Word Reveal + 0.8s Inter-Line Delay on #swarmConvoy .swarm-headline
        if (swarmWords.length) {
          if (p >= 0.56) {
            swarmWordCtrl.playForward();
          } else if (p < 0.50) {
            swarmWordCtrl.playReverse();
          }
        }

        if (!prefersReducedMotion) {
          const floatY = Math.sin(p * Math.PI * 4) * 5;
          horizGlider.style.marginTop = `${floatY.toFixed(1)}px`;
        }
      };

      const getInitialConvoyX = () => window.innerWidth * 1.02;
      const getReadStartConvoyX = () =>
        Math.max(18, Math.round((window.innerWidth - (swarmConvoy ? swarmConvoy.offsetWidth : 1200)) * 0.54));
      const getSlotSpacingY = () => {
        const sample = swarmUnits[0];
        const unitH = sample ? sample.offsetHeight : 68;
        const gap = Math.min(16, Math.max(8, window.innerHeight * 0.014));
        return unitH + gap;
      };

      // Desktop Flight Timeline (min-width: 768px)
      mm.add('(min-width: 768px)', () => {
        syncWipeMask(0);

        // Master continuous timeline (normalized 0.00 -> 1.00):
        const tlFlight = gsap.timeline({
          onUpdate: () => {
            syncWipeMask(tlFlight.progress());
          },
          scrollTrigger: {
            trigger: flightSection,
            pin: flightPin,
            start: 'top top',
            end: '+=325%',
            scrub: 0.18,
            invalidateOnRefresh: true
          }
        });

        // Phase 1: Giant Glider sweeps across briskly (0.00 to 0.30)
        tlFlight.fromTo(
          horizGlider,
          { x: () => window.innerWidth * 0.96 },
          {
            x: () => -(horizGlider.offsetWidth + window.innerWidth * 0.16),
            duration: 0.30,
            ease: 'none',
            immediateRender: true
          },
          0
        );

        // Phase 2: Revealed Paradigm text highlights line-by-line (0.15 -> 0.48) and transitions out (0.50 -> 0.58)
        if (afterLayer) {
          tlFlight.fromTo(
            afterLayer,
            { opacity: 1, x: 0 },
            {
              opacity: 0,
              x: () => -window.innerWidth * 0.06,
              duration: 0.08,
              ease: 'power2.inOut',
              immediateRender: false
            },
            0.50
          );
        }

        // Phase 3A: 9 Origami Gliders enter from right edge to centered reading stage (0.50 to 0.58)
        tlFlight.fromTo(
          swarmConvoy,
          { x: getInitialConvoyX },
          {
            x: getReadStartConvoyX,
            duration: 0.08,
            ease: 'power2.out',
            immediateRender: true
          },
          0.50
        );

        // Phase 3B: Gentle drift while lines animate fast word-by-word (0.58 to 0.78)
        tlFlight.to(
          swarmConvoy,
          {
            x: () => {
              const totalW = swarmConvoy ? swarmConvoy.offsetWidth : 1200;
              if (totalW <= window.innerWidth * 0.94) {
                return Math.max(12, Math.round((window.innerWidth - totalW) * 0.36));
              }
              return -(totalW - window.innerWidth * 0.92);
            },
            duration: 0.20,
            ease: 'none'
          },
          0.58
        );

        // Phase 3C: Outro sweep — 9 origami gliders tow the content straight off-screen left (0.78 to 1.00)
        tlFlight.to(
          swarmConvoy,
          {
            x: () => {
              const totalW = swarmConvoy ? swarmConvoy.offsetWidth : 1200;
              return -(totalW + Math.max(160, Math.round(window.innerWidth * 0.16)));
            },
            duration: 0.22,
            ease: 'power2.in'
          },
          0.78
        );

        // Escort Deployment: 1 lead glider unfolds into 9 delta-formation gliders (0.50 to 0.60)
        tlFlight.fromTo(
          swarmUnits,
          {
            y: (i, el) => -Number(el.getAttribute('data-slot') || 0) * getSlotSpacingY(),
            rotation: (i, el) => Number(el.getAttribute('data-slot') || 0) * -6,
            scale: (i, el) => (Number(el.getAttribute('data-slot') || 0) === 0 ? 1 : 0.75),
            opacity: (i) => (i === 0 ? 1 : 0.2)
          },
          {
            y: 0,
            rotation: 0,
            scale: 1,
            opacity: 1,
            duration: 0.10,
            stagger: 0.008,
            ease: 'power2.out',
            immediateRender: true
          },
          0.50
        );
      });

      // Mobile Flight Timeline (max-width: 767px) - Native Sticky, Compositor-Smooth, Zero Pin Jitter
      mm.add('(max-width: 767px)', () => {
        // Reset clip-paths so text is NEVER severed diagonally on mobile
        if (beforeLayer) {
          beforeLayer.style.clipPath = 'none';
          gsap.set(beforeLayer, { opacity: 1, y: 0, x: 0 });
        }
        if (afterLayer) {
          afterLayer.style.clipPath = 'none';
          gsap.set(afterLayer, { opacity: 0, y: 16, x: 0 });
        }
        if (swarmConvoy) {
          gsap.set(swarmConvoy, { opacity: 0, y: 24, x: 0, scale: 0.98 });
        }
        if (horizGlider) {
          gsap.set(horizGlider, { x: () => window.innerWidth * 0.92, marginTop: 0 });
        }

        // Native CSS position: sticky on #paradigmPin handles pinning on the Compositor Thread
        const tlMobileFlight = gsap.timeline({
          scrollTrigger: {
            trigger: flightSection,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
            invalidateOnRefresh: true
          }
        });

        // Phase 1: Glider swoops swiftly across top (0.00 -> 0.25)
        if (horizGlider) {
          tlMobileFlight.fromTo(
            horizGlider,
            { x: () => window.innerWidth * 0.92 },
            {
              x: () => -(horizGlider.offsetWidth || 240) - 20,
              duration: 0.25,
              ease: 'power1.inOut'
            },
            0
          );
        }

        // Phase 2: Smooth crossfade from Before -> After (0.02 -> 0.24)
        if (beforeLayer) {
          tlMobileFlight.to(
            beforeLayer,
            { opacity: 0, y: -16, duration: 0.14, ease: 'power2.inOut' },
            0.02
          );
        }
        if (afterLayer) {
          tlMobileFlight.to(
            afterLayer,
            { opacity: 1, y: 0, duration: 0.14, ease: 'power2.out' },
            0.10
          );
          // Phase 3: After layer stays solid from 0.24 to 0.52, then crossfades cleanly (0.52 -> 0.62)
          tlMobileFlight.to(
            afterLayer,
            { opacity: 0, y: -16, duration: 0.10, ease: 'power2.inOut' },
            0.52
          );
        }

        // Phase 4: Swarm convoy rises in centered (0.55 -> 0.70) and holds solid until 1.00
        if (swarmConvoy) {
          tlMobileFlight.fromTo(
            swarmConvoy,
            { opacity: 0, y: 20, scale: 0.98 },
            { opacity: 1, y: 0, scale: 1, duration: 0.15, ease: 'power2.out' },
            0.55
          );
        }

        // Phase 5: Swarm gliders fan out gently (0.57 -> 0.74)
        if (swarmUnits.length) {
          tlMobileFlight.fromTo(
            swarmUnits,
            { opacity: 0, scale: 0.75, y: 8 },
            { opacity: 1, scale: 1, y: 0, stagger: 0.015, duration: 0.15, ease: 'back.out(1.4)' },
            0.57
          );
        }

        // Hold final reading state briefly (0.74 to 0.80), then sweep off-screen left as an outro (0.80 to 1.00)
        tlMobileFlight.to({}, { duration: 0.06 }, 0.74);
        if (swarmConvoy) {
          tlMobileFlight.to(
            swarmConvoy,
            {
              x: () => -((swarmConvoy ? swarmConvoy.offsetWidth : window.innerWidth) + 96),
              duration: 0.20,
              ease: 'power2.in'
            },
            0.80
          );
        } else {
          tlMobileFlight.to({}, { duration: 0.20 }, 0.80);
        }

        return () => {
          if (beforeLayer) beforeLayer.style.clipPath = '';
          if (afterLayer) afterLayer.style.clipPath = '';
        };
      });
    }

    // Typewriter helpers used by #tac-dong dials
    const runTypewriter = (el, fullText, durationMs = 750, delayMs = 0) => {
      if (!el || !fullText) return;
      if (el._twTimer) clearInterval(el._twTimer);
      if (el._twDelay) clearTimeout(el._twDelay);
      if (window.innerWidth < 768) {
        el.textContent = fullText;
        el.classList.remove('is-typing');
        return;
      }
      el.textContent = '';
      el.classList.add('is-typing');
      const totalChars = fullText.length;
      const stepMs = Math.max(14, Math.floor(durationMs / Math.max(1, totalChars)));
      el._twDelay = setTimeout(() => {
        let idx = 0;
        el._twTimer = setInterval(() => {
          idx += 1;
          el.textContent = fullText.slice(0, idx);
          if (idx >= totalChars) {
            clearInterval(el._twTimer);
            el._twTimer = null;
            el.classList.remove('is-typing');
          }
        }, stepMs);
      }, delayMs);
    };

    const runReverseTypewriter = (el, durationMs = 280) => {
      if (!el) return;
      if (el._twTimer) clearInterval(el._twTimer);
      if (el._twDelay) clearTimeout(el._twDelay);
      if (window.innerWidth < 768) {
        el.classList.remove('is-typing');
        return;
      }
      const curText = el.textContent || '';
      if (!curText.length) {
        el.classList.remove('is-typing');
        return;
      }
      el.classList.add('is-typing');
      const stepMs = Math.max(10, Math.floor(durationMs / Math.max(1, curText.length)));
      let idx = curText.length;
      el._twTimer = setInterval(() => {
        idx = Math.max(0, idx - 2);
        el.textContent = curText.slice(0, idx);
        if (idx <= 0) {
          clearInterval(el._twTimer);
          el._twTimer = null;
          el.classList.remove('is-typing');
        }
      }, stepMs);
    };

    // -----------------------------------------------------------------------
    // ACT V: Night Observatory Parallax + 3 Circular Dials Reversible Animation
    // -----------------------------------------------------------------------
    const impactSection = document.getElementById('tac-dong');
    const impactImg = document.getElementById('impactParallaxImg');
    const isoGliderRig = document.getElementById('isoGliderRig');
    const isoWingmanHigh = document.getElementById('isoWingmanHigh');
    const isoWingmanLow = document.getElementById('isoWingmanLow');

    if (impactSection) {
      const impactH2 = impactSection.querySelector('.impact-head h2');
      if (impactH2 && !impactH2.dataset.wordsWrapped) {
        impactH2.dataset.wordsWrapped = '1';
        const words = impactH2.textContent.trim().split(/\s+/);
        impactH2.innerHTML = words
          .map((w) => `<span class="impact-head-word">${w}</span>`)
          .join(' ');
        applyLineSteppedCssDelays(impactH2, '.impact-head-word', 36, 800);
      }

      const impactDials = Array.from(impactSection.querySelectorAll('.impact-dial'));
      const arcTargets = [520, 580, 490];
      impactDials.forEach((dial, dIdx) => {
        dial.style.transitionDelay = `${dIdx * 130}ms`;
        const titleEl = dial.querySelector('.impact-dial__title');
        if (titleEl && !titleEl.dataset.fullText) {
          titleEl.dataset.fullText = titleEl.textContent.trim();
        }
      });

      const animateImpactSection = () => {
        if (impactSection._isImpactUnlocked) return;
        impactSection._isImpactUnlocked = true;
        if (impactH2) applyLineSteppedCssDelays(impactH2, '.impact-head-word', 36, 800);
        impactSection.classList.add('is-impact-unlocked');

        impactDials.forEach((dial, dIdx) => {
          const arc = dial.querySelector('.dial-progress');
          const countEl = dial.querySelector('.count-up[data-target]');
          const titleEl = dial.querySelector('.impact-dial__title');
          const tagEl = dial.querySelector('.impact-dial__tag');
          const targetNum = countEl ? Number(countEl.getAttribute('data-target') || 0) : 0;
          const targetArc = arcTargets[dIdx] || 520;

          if (arc) {
            arc.style.transition = 'none';
            arc.style.strokeDasharray = '0 700';
          }
          if (countEl) countEl.textContent = '0';
          if (tagEl) {
            tagEl.style.opacity = '0';
            tagEl.style.transform = 'translateY(10px) scale(0.9)';
          }

          setTimeout(() => {
            if (!impactSection._isImpactUnlocked) return;
            const dur = 1100;
            const startT = performance.now();
            if (arc) {
              arc.style.transition = `stroke-dasharray ${dur}ms cubic-bezier(0.22, 1, 0.36, 1)`;
              arc.style.strokeDasharray = `${targetArc} 700`;
            }
            if (titleEl && titleEl.dataset.fullText) {
              runTypewriter(titleEl, titleEl.dataset.fullText, 580, 40);
            }
            if (tagEl) {
              setTimeout(() => {
                if (!impactSection._isImpactUnlocked) return;
                tagEl.style.opacity = '1';
                tagEl.style.transform = 'translateY(0) scale(1)';
              }, 320);
            }
            if (countEl) {
              const tickVal = (tNow) => {
                if (!impactSection._isImpactUnlocked) return;
                const p = Math.min(1, (tNow - startT) / dur);
                const eased = 1 - Math.pow(1 - p, 3);
                countEl.textContent = String(Math.round(targetNum * eased));
                if (p < 1) requestAnimationFrame(tickVal);
              };
              requestAnimationFrame(tickVal);
            }
          }, 120 + dIdx * 150);
        });
      };

      const reverseImpactSection = () => {
        if (!impactSection._isImpactUnlocked) return;
        impactSection._isImpactUnlocked = false;
        if (impactH2) resetLineSteppedCssDelays(impactH2, '.impact-head-word');
        impactSection.classList.remove('is-impact-unlocked');

        impactDials.forEach((dial) => {
          const arc = dial.querySelector('.dial-progress');
          const countEl = dial.querySelector('.count-up[data-target]');
          const titleEl = dial.querySelector('.impact-dial__title');
          const tagEl = dial.querySelector('.impact-dial__tag');
          if (arc) {
            arc.style.transition = 'stroke-dasharray 0.35s ease';
            arc.style.strokeDasharray = '0 700';
          }
          if (countEl) countEl.textContent = '0';
          if (titleEl) runReverseTypewriter(titleEl, 200);
          if (tagEl) {
            tagEl.style.opacity = '0';
            tagEl.style.transform = 'translateY(10px) scale(0.9)';
          }
        });
      };

      window.__triggerImpactSection = animateImpactSection;
      window.__reverseImpactSection = reverseImpactSection;

      // Desktop Impact Animations (min-width: 768px)
      mm.add('(min-width: 768px)', () => {
        ScrollTrigger.create({
          trigger: impactSection,
          start: 'top 68%',
          end: 'bottom 20%',
          onEnter: animateImpactSection,
          onEnterBack: animateImpactSection,
          onLeaveBack: reverseImpactSection
        });

        if (impactImg && !prefersReducedMotion) {
          gsap.fromTo(
            impactImg,
            { yPercent: -10 },
            {
              yPercent: 10,
              ease: 'none',
              scrollTrigger: {
                trigger: impactSection,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true
              }
            }
          );
        }

        if (isoGliderRig && !prefersReducedMotion) {
          gsap.fromTo(
            isoGliderRig,
            {
              xPercent: 42,
              yPercent: 18,
              scale: 0.92
            },
            {
              xPercent: -38,
              yPercent: 38,
              scale: 1.02,
              ease: 'none',
              scrollTrigger: {
                trigger: impactSection,
                start: 'top 85%',
                end: 'bottom 15%',
                scrub: 0.5
              }
            }
          );
        }

        if (isoWingmanHigh && !prefersReducedMotion) {
          gsap.fromTo(
            isoWingmanHigh,
            {
              x: 220,
              y: 110
            },
            {
              x: -140,
              y: -20,
              ease: 'none',
              scrollTrigger: {
                trigger: impactSection,
                start: 'top 92%',
                end: 'bottom 8%',
                scrub: 0.48
              }
            }
          );
        }

        if (isoWingmanLow && !prefersReducedMotion) {
          gsap.fromTo(
            isoWingmanLow,
            {
              x: 140,
              y: 90
            },
            {
              x: -80,
              y: 60,
              ease: 'none',
              scrollTrigger: {
                trigger: impactSection,
                start: 'top 85%',
                end: 'bottom 15%',
                scrub: 0.72
              }
            }
          );
        }
      });

      // Mobile Impact Animations (max-width: 767px) - Zero Horizontal Drift
      mm.add('(max-width: 767px)', () => {
        ScrollTrigger.create({
          trigger: impactSection,
          start: 'top 75%',
          end: 'bottom 15%',
          onEnter: animateImpactSection,
          onEnterBack: animateImpactSection,
          onLeaveBack: reverseImpactSection
        });

        if (impactImg && !prefersReducedMotion) {
          gsap.fromTo(
            impactImg,
            { yPercent: -8 },
            {
              yPercent: 8,
              ease: 'none',
              scrollTrigger: {
                trigger: impactSection,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true
              }
            }
          );
        }

        if (isoGliderRig && !prefersReducedMotion) {
          gsap.fromTo(
            isoGliderRig,
            { yPercent: -12, scale: 0.92, x: 0 },
            {
              yPercent: 12,
              scale: 1,
              x: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: impactSection,
                start: 'top 90%',
                end: 'bottom 10%',
                scrub: 0.5
              }
            }
          );
        }
      });
    }
  }

  function initNativeScrollFallback(onHeroSurge) {
    const heroSection = document.getElementById('hero');
    const wipeSection = document.getElementById('chuyen-dich');
    const horizGlider = document.getElementById('horizShip');
    const beforeLayer = document.getElementById('textBeforeLayer');
    const afterLayer = document.getElementById('textAfterLayer');
    const swarmSection = document.getElementById('doi-hinh');
    const swarmConvoy = document.getElementById('swarmConvoy');    const impactSection = document.getElementById('tac-dong');
    const isoGliderRig = document.getElementById('isoGliderRig');
    const isoWingmanHigh = document.getElementById('isoWingmanHigh');
    const isoWingmanLow = document.getElementById('isoWingmanLow');

    const clamp01 = (v) => Math.max(0, Math.min(1, v));

    const onScroll = () => {
      const vh = window.innerHeight || 1;
      const vw = window.innerWidth || 1;

      if (heroSection && onHeroSurge) {
        const r = heroSection.getBoundingClientRect();
        const p = clamp01(-r.top / Math.max(1, r.height));
        onHeroSurge(-p * 235, 1 + p * 0.08);
      }

      if (wipeSection && horizGlider) {
        const r = wipeSection.getBoundingClientRect();
        const scrollable = Math.max(1, r.height - vh);
        const p = clamp01(-r.top / scrollable);

        // Continuous Phase 1: Big Glider Sweep (p: 0 to 0.38)
        const pBig = clamp01(p / 0.38);
        const shipW = horizGlider.offsetWidth || Math.min(1740, Math.max(980, vw * 1.18));
        const startX = vw * 0.96;
        const endX = -(shipW + vw * 0.16);
        const curX = startX + (endX - startX) * pBig;
        horizGlider.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0)`;

        const eraseX = curX + shipW * 0.36;
        const revealX = curX + shipW * 0.72;
        const eraseRightPct = 100 - clamp01(eraseX / vw) * 100;
        const revealLeftPct = clamp01(revealX / vw) * 100;

        if (beforeLayer) {
          beforeLayer.style.clipPath = `inset(0 ${eraseRightPct.toFixed(2)}% 0 0)`;
        }
        if (afterLayer) {
          afterLayer.style.clipPath = `inset(0 0 0 ${revealLeftPct.toFixed(2)}%)`;
          if (p > 0.64) {
            const pFade = clamp01((p - 0.64) / 0.14);
            afterLayer.style.opacity = `${(1 - pFade).toFixed(2)}`;
            afterLayer.style.transform = `translate3d(${(-pFade * 60).toFixed(1)}px, 0, 0)`;
          } else {
            afterLayer.style.opacity = '1';
            afterLayer.style.transform = 'translate3d(0, 0, 0)';
          }
        }

        // Continuous Phase 2: Trailing 9-Glider Convoy (p: 0.56 to 1.00)
        if (swarmConvoy) {
          const pSwarm = clamp01((p - 0.56) / 0.44);
          const startSwarmX = vw * 1.05;
          const endSwarmX = -Math.max(vw * 0.38, swarmConvoy.scrollWidth - vw * 0.86);
          const curSwarmX = startSwarmX + (endSwarmX - startSwarmX) * pSwarm;
          swarmConvoy.style.transform = `translate3d(${curSwarmX.toFixed(1)}px, 0, 0)`;
        }
      }

      if (impactSection && isoGliderRig) {
        const r = impactSection.getBoundingClientRect();
        const p = clamp01((vh * 0.85 - r.top) / Math.max(1, r.height + vh * 0.7));
        const xp = 46 + (-42 - 46) * p;
        const yp = -26 + (26 - (-26)) * p;
        const sc = 0.94 + (1.06 - 0.94) * p;
        isoGliderRig.style.transform = `translate(${xp.toFixed(1)}%, ${yp.toFixed(1)}%) scale(${sc.toFixed(3)})`;

        if (isoWingmanHigh) {
          const hx = vw * 0.45 + (-vw * 0.5 - vw * 0.45) * p;
          const hy = 150 + (-130 - 150) * p;
          isoWingmanHigh.style.transform = `translate3d(${hx.toFixed(1)}px, ${hy.toFixed(1)}px, 0)`;
        }
        if (isoWingmanLow) {
          const lx = vw * 0.26 + (-vw * 0.32 - vw * 0.26) * p;
          const ly = 100 + (-80 - 100) * p;
          isoWingmanLow.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // =========================================================================
  // 4B. RIGID ORIGAMI 4 PILLARS (#cong-nghe)
  // =========================================================================
  const ORIGAMI_GEO = (() => {
    const PHI = (1 + Math.sqrt(5)) / 2;
    const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
    const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
    const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
    const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
    const unit = (a) => { const l = vlen(a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
    
    function uniquePts(list) {
      const seen = new Set(), out = [];
      list.forEach((p) => { const k = p.map((v) => Math.round(v * 1e5)).join(','); if (!seen.has(k)) { seen.add(k); out.push(p); } });
      return out;
    }
    function signCombos(p) {
      const out = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push([p[0]*sx, p[1]*sy, p[2]*sz]);
      return out;
    }
    const cyc = (p) => [[p[0], p[1], p[2]], [p[1], p[2], p[0]], [p[2], p[0], p[1]]];
    const allPerms = (p) => [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map((q) => [p[q[0]], p[q[1]], p[q[2]]]);
    
    const SOLIDS = {
      truncOcta: () => uniquePts(allPerms([0, 1, 2]).flatMap(signCombos)),
      great: () => uniquePts(allPerms([1, 1 + Math.SQRT2, 1 + 2 * Math.SQRT2]).flatMap(signCombos)),
      soccer: () => uniquePts([...cyc([0, 1, 3 * PHI]), ...cyc([1, 2 + PHI, 2 * PHI]), ...cyc([PHI, 2, 2 * PHI + 1])].flatMap(signCombos)),
      gem: () => {
        const pts = [];
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, b = a + Math.PI / 8;
          pts.push([Math.cos(b) * 0.58, -0.44, Math.sin(b) * 0.58]);
          pts.push([Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0]);
          pts.push([Math.cos(b) * 0.545, 0.62, Math.sin(b) * 0.545]);
        }
        pts.push([0, 1.2, 0]);
        return pts;
      },
    };
    
    // tờ trải (cây cha-con) đã dò sẵn: không chồng lấn
    const TREES = {
      truncOcta: { root: 3, parent: [6,0,7,-1,1,2,7,9,3,11,1,8,4,2] },
      great: { root: 3, parent: [7,14,24,-1,11,14,12,15,9,24,14,14,18,3,2,13,24,24,10,11,14,15,10,12,7,13] },
      soccer: { root: 3, parent: [18,6,1,-1,23,25,11,4,2,8,8,13,31,27,8,12,25,19,17,16,22,30,1,29,16,9,11,3,1,20,15,7] },
      gem: { root: 3, parent: [4,6,0,-1,8,4,37,6,13,8,9,12,16,14,18,14,18,16,19,23,19,23,21,24,28,30,28,26,29,30,35,27,31,34,38,34,37,3,36,7,39] },
    };
    
    function hull(points) {
      const n = points.length, eps = 1e-6, planes = new Map();
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
        let nr = cross(sub(points[j], points[i]), sub(points[k], points[i]));
        const l = vlen(nr); if (l < 1e-9) continue;
        nr = [nr[0]/l, nr[1]/l, nr[2]/l];
        let pos = false, neg = false;
        for (let m = 0; m < n; m++) {
          const d = dot(nr, sub(points[m], points[i]));
          if (d > eps) pos = true; else if (d < -eps) neg = true;
          if (pos && neg) break;
        }
        if (pos && neg) continue;
        if (pos) nr = [-nr[0], -nr[1], -nr[2]];
        const off = dot(nr, points[i]);
        const key = nr.map((v) => Math.round(v * 1e4)).join(',') + '|' + Math.round(off * 1e4);
        if (!planes.has(key)) planes.set(key, { n: nr, off });
      }
      const faces = [], seenSets = new Set();
      planes.forEach(({ n: nr, off }) => {
        const idx = [];
        points.forEach((p, i) => { if (Math.abs(dot(nr, p) - off) < 1e-5) idx.push(i); });
        if (idx.length < 3) return;
        const setKey = idx.join(',');
        if (seenSets.has(setKey)) return;
        seenSets.add(setKey);
        const c = [0, 0, 0];
        idx.forEach((i) => { c[0] += points[i][0]; c[1] += points[i][1]; c[2] += points[i][2]; });
        c[0] /= idx.length; c[1] /= idx.length; c[2] /= idx.length;
        let u = sub(points[idx[0]], c); u = unit(sub(u, [nr[0]*dot(u, nr), nr[1]*dot(u, nr), nr[2]*dot(u, nr)]));
        const v = cross(nr, u);
        idx.sort((a, b) => {
          const pa = sub(points[a], c), pb = sub(points[b], c);
          return Math.atan2(dot(pa, v), dot(pa, u)) - Math.atan2(dot(pb, v), dot(pb, u));
        });
        faces.push({ vi: idx, n: nr, c });
      });
      return faces;
    }
    
    function adjacency(faces) {
      const edge = new Map();
      faces.forEach((f, fi) => f.vi.forEach((a, k) => {
        const b = f.vi[(k + 1) % f.vi.length];
        const key = Math.min(a, b) + '_' + Math.max(a, b);
        if (!edge.has(key)) edge.set(key, []);
        edge.get(key).push(fi);
      }));
      const nb = faces.map(() => []);
      edge.forEach((fs, key) => {
        if (fs.length === 2) {
          const [a, b] = key.split('_').map(Number);
          nb[fs[0]].push({ g: fs[1], a, b }); nb[fs[1]].push({ g: fs[0], a, b });
        }
      });
      return nb;
    }
    
    function polyCenter(poly) {
      return [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
    }
    function childPlace(faces, points, pts2, f, g, a, b) {
      const A = pts2[f].get(a), B = pts2[f].get(b);
      let ex = B[0] - A[0], ey = B[1] - A[1]; const el = Math.hypot(ex, ey); ex /= el; ey /= el;
      let px = -ey, py = ex;
      const c2 = polyCenter([...pts2[f].values()]);
      if (px * (c2[0] - A[0]) + py * (c2[1] - A[1]) > 0) { px = -px; py = -py; }
      const p1 = points[a], e3 = unit(sub(points[b], p1));
      let w3 = unit(cross(faces[g].n, e3));
      if (dot(w3, sub(faces[g].c, p1)) < 0) w3 = [-w3[0], -w3[1], -w3[2]];
      const m = new Map();
      faces[g].vi.forEach((vi) => {
        const rel = sub(points[vi], p1);
        const s = dot(rel, e3), t = dot(rel, w3);
        m.set(vi, [A[0] + ex * s + px * t, A[1] + ey * s + py * t]);
      });
      return m;
    }
    function rootPlace(faces, points, r) {
      const f = faces[r], n = f.n;
      let u = sub(points[f.vi[0]], f.c); u = unit(sub(u, [n[0]*dot(u, n), n[1]*dot(u, n), n[2]*dot(u, n)]));
      const v = cross(n, u);
      const m = new Map();
      f.vi.forEach((vi) => { const rel = sub(points[vi], f.c); m.set(vi, [dot(rel, u), dot(rel, v)]); });
      return m;
    }
    function layoutFromTree(faces, points, root, parent) {
      const n = faces.length, pts2 = new Array(n).fill(null), nb = adjacency(faces);
      pts2[root] = rootPlace(faces, points, root);
      const order = [root], kids = faces.map(() => []);
      parent.forEach((p, i) => { if (p >= 0) kids[p].push(i); });
      for (let k = 0; k < order.length; k++) {
        for (const g of kids[order[k]]) {
          const f = order[k];
          const e = nb[f].find((x) => x.g === g);
          pts2[g] = childPlace(faces, points, pts2, f, g, e.a, e.b);
          order.push(g);
        }
      }
      return { pts2, order };
    }
    
    const near2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-4;
    function buildNetFromLayout(faces, root, parent, lay, toneOf) {
      const net = { root, order: lay.order, faces: [] };
      for (let i = 0; i < faces.length; i++) {
        const poly = faces[i].vi.map((vi) => lay.pts2[i].get(vi));
        net.faces.push({ poly, c: polyCenter(poly), n: faces[i].n, parent: parent[i], hinge: null, side: 1, fold: 0, depth: 0, rank: 0, tone: toneOf(faces[i]) });
      }
      const perDepth = {};
      for (const i of lay.order) {
        if (i === root) continue;
        const f = net.faces[i], p = net.faces[parent[i]];
        const [a, b] = f.poly.filter((q) => p.poly.some((r) => near2(q, r)));
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        const d = [dx / l, dy / l, 0];
        f.hinge = { a, b, d };
        f.side = ((-d[1]) * (f.c[0] - a[0]) + d[0] * (f.c[1] - a[1])) > 0 ? 1 : -1;
        f.depth = p.depth + 1;
        perDepth[f.depth] = perDepth[f.depth] || 0;
        f.rank = perDepth[f.depth]++;
        f.fold = Math.acos(Math.max(-1, Math.min(1, dot(faces[i].n, faces[parent[i]].n))));
      }
      net.maxDepth = Math.max(...net.faces.map((f) => f.depth));
      return net;
    }
    
    const I4 = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
    function mul(A, B) {
      const R = new Array(16).fill(0);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        let s = 0; for (let k = 0; k < 4; k++) s += A[i*4+k] * B[k*4+j];
        R[i*4+j] = s;
      }
      return R;
    }
    function hingeMat(a, d, th) {
      const c = Math.cos(th), s = Math.sin(th), t = 1 - c, [x, y, z] = d;
      const R = [t*x*x + c, t*x*y - s*z, t*x*z + s*y, t*x*y + s*z, t*y*y + c, t*y*z - s*x, t*x*z - s*y, t*y*z + s*x, t*z*z + c];
      const ax = a[0], ay = a[1];
      return [R[0],R[1],R[2], ax - (R[0]*ax + R[1]*ay), R[3],R[4],R[5], ay - (R[3]*ax + R[4]*ay), R[6],R[7],R[8], -(R[6]*ax + R[7]*ay), 0,0,0,1];
    }
    function pose(net, angles) {
      const M = new Array(net.faces.length);
      M[net.root] = I4();
      for (const idx of net.order) {
        if (idx === net.root) continue;
        const f = net.faces[idx];
        M[idx] = mul(M[f.parent], hingeMat(f.hinge.a, f.hinge.d, f.side * angles[idx]));
      }
      return M;
    }
    const apply = (M, x, y) => [M[0]*x + M[1]*y + M[3], M[4]*x + M[5]*y + M[7], M[8]*x + M[9]*y + M[11]];
    
    function toneFor(name) {
      if (name === 'truncOcta') return (f) => (f.vi.length === 4 ? 2 : 0);
      if (name === 'soccer') return (f) => (f.vi.length === 5 ? 4 : 0);
      if (name === 'great') return (f) => (f.vi.length === 8 ? 1 : f.vi.length === 6 ? 2 : 3);
      return (f) => (f.n[1] < -0.99 ? 1 : 1 + ((Math.round(Math.atan2(f.n[2], f.n[0]) / (Math.PI / 8)) % 2 + 2) % 2));
    }
    function makeNet(name) {
      const { root, parent } = TREES[name];
      const points = SOLIDS[name]();
      const faces = hull(points);
      const lay = layoutFromTree(faces, points, root, parent);
      return buildNetFromLayout(faces, root, parent, lay, toneFor(name));
    }
    return { makeNet, pose, apply };
  })();

  function initOrigamiPolyhedra() {
    const { makeNet, pose, apply } = ORIGAMI_GEO;

  const root = document.getElementById('cong-nghe');
  if (!root) return;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
  const rgb = (c, k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
  const reduce = prefersReducedMotion;
  const cssPx = (v) => { const t = document.createElement('div'); t.style.cssText = `position:absolute;visibility:hidden;height:${v}`; root.appendChild(t); const h = t.getBoundingClientRect().height; t.remove(); return h; };
  let BAR = 80, FOLD_PX = 300;
  const syncHeaderBar = () => {
    const hdr = document.querySelector('header');
    if (hdr) {
      const h = Math.round(hdr.getBoundingClientRect().height);
      if (h >= 40 && h <= 120) root.style.setProperty('--ori-bar', h + 'px');
    }
  };
  const readVars = () => { syncHeaderBar(); BAR = cssPx('var(--ori-bar)') || 80; FOLD_PX = cssPx('var(--ori-fold)') || 300; };
  readVars();

  // hạt giấy: sinh một lần bằng canvas nhỏ (nhẹ hơn nhiều so với ảnh SVG có bộ lọc nhiễu)
  try {
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const g = c.getContext('2d'), img = g.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = 15; img.data[i + 1] = 35; img.data[i + 2] = 58; img.data[i + 3] = Math.floor(Math.random() * 12);
    }
    g.putImageData(img, 0, 0);
    root.style.setProperty('--ori-noise', `url(${c.toDataURL()})`);
  } catch (e) { /* bỏ qua: nền trơn */ }

  /* ───── nội dung in trên mặt giấy: mỗi loại mặt mang một ý của trụ cột ───── */
  const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
  function makeLabel(name, f, cnt) {
    const k = f.poly.length;
    const j = cnt[k] = cnt[k] || 0; cnt[k]++;
    if (name === 'truncOcta') {                       // 01 · ma trận: 4 mức Bloom + 3 khối lớp
      if (k === 4) return { type: 'bt', big: ['LỚP 10', 'LỚP 11', 'LỚP 12'][j % 3], small: '' };
      const b = [['40%', 'NHẬN BIẾT'], ['30%', 'THÔNG HIỂU'], ['20%', 'VẬN DỤNG'], ['10%', 'VD CAO']][j % 4];
      return { type: 'bt', big: b[0], small: b[1] };
    }
    if (name === 'great') {                           // 02 · 3 loại mặt = 3 dạng câu
      if (k === 8) return { type: 'bubbles', n: 4, on: [2], small: '1 ĐÁP ÁN' };
      if (k === 6) return { type: 'bubbles', n: 4, on: [0, 3], box: true, small: 'NHIỀU ĐÁP ÁN' };
      return { type: 'ts', small: 'ĐÚNG / SAI' };
    }
    if (name === 'soccer') {                          // 03 · gia sư AI
      if (k === 5) return { type: 'bt', big: 'AI', small: '24/7' };
      const h = [['?', 'GỢI Ý TỪNG BƯỚC'], ['✗', 'KHOANH BƯỚC SAI'], ['fx', 'BẤM CASIO'], ['O(n)', 'TỐI ƯU CODE'], ['1s', 'TRẢ LỜI NHANH']][j % 5];
      return { type: 'bt', big: h[0], small: h[1] };
    }
    if (k === 8) return { type: 'bt', big: '8,5+', small: '+20 NGỌC' };   // 04 · ngọc
    return { type: 'diamond' };
  }
  // đo độ rộng chữ chỉ một lần cho mỗi (chữ, cỡ, độ rộng tối đa) rồi nhớ lại
  const fitCache = new Map();
  function fitSize(ctx, txt, size, maxW, weight) {
    const key = txt + '|' + weight + '|' + size.toFixed(3) + '|' + maxW.toFixed(3);
    let v = fitCache.get(key);
    if (v === undefined) {
      ctx.font = `${weight} ${size}px ${FONT}`;
      const w = ctx.measureText(txt).width;
      v = w > maxW ? size * maxW / w : size;
      fitCache.set(key, v);
    }
    return v;
  }
  function drawLabel(ctx, L, r, tone, accent) {
    const dark = tone === 4;
    const ink = dark ? '#ffffff' : '#1c2b3a';
    const soft = dark ? 'rgba(255,255,255,0.8)' : 'rgba(28,43,58,0.74)';
    const maxW = r * 1.7;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const small = (txt, y) => {
      const s = fitSize(ctx, txt, r * 0.25, maxW, 700);
      ctx.font = `700 ${s}px ${FONT}`; ctx.fillStyle = soft; ctx.fillText(txt, 0, y);
    };
    if (L.type === 'bt') {
      const s1 = fitSize(ctx, L.big, r * 0.74, maxW, 800);
      ctx.font = `800 ${s1}px ${FONT}`; ctx.fillStyle = ink; ctx.fillText(L.big, 0, -r * 0.12);
      if (L.small) small(L.small, r * 0.54);
    } else if (L.type === 'bubbles') {
      const gap = r * 0.42, rad = r * 0.15, y = -r * 0.1;
      for (let k = 0; k < L.n; k++) {
        const x = (k - (L.n - 1) / 2) * gap, on = L.on.includes(k);
        ctx.beginPath();
        if (L.box) ctx.rect(x - rad, y - rad, rad * 2, rad * 2); else ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fillStyle = on ? accent : 'rgba(255,255,255,0.7)'; ctx.fill();
        ctx.lineWidth = r * 0.04; ctx.strokeStyle = ink; ctx.stroke();
        ctx.font = `800 ${rad * 1.15}px ${FONT}`; ctx.fillStyle = on ? '#ffffff' : ink;
        ctx.fillText(L.box ? (on ? '✓' : '') : 'ABCD'[k], x, y + rad * 0.06);
      }
      small(L.small, r * 0.52);
    } else if (L.type === 'ts') {
      const w = r * 0.5;
      for (let q = 0; q < 2; q++) {
        const ch = q ? 'S' : 'Đ', x = q ? r * 0.36 : -r * 0.36, on = q === 0;
        ctx.beginPath(); ctx.rect(x - w / 2, -r * 0.1 - w / 2, w, w);
        ctx.fillStyle = on ? accent : 'rgba(255,255,255,0.7)'; ctx.fill();
        ctx.lineWidth = r * 0.04; ctx.strokeStyle = ink; ctx.stroke();
        ctx.font = `800 ${w * 0.66}px ${FONT}`; ctx.fillStyle = on ? '#ffffff' : ink; ctx.fillText(ch, x, -r * 0.1 + w * 0.04);
      }
      small(L.small, r * 0.5);
    } else if (L.type === 'diamond') {
      const s = r * 0.62;
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.72, 0); ctx.closePath();
      ctx.fillStyle = accent; ctx.globalAlpha *= 0.55; ctx.fill(); ctx.globalAlpha /= 0.55;
      ctx.lineWidth = r * 0.05; ctx.strokeStyle = 'rgba(28,43,58,0.55)'; ctx.stroke();
    }
  }

  const LIGHT = [-0.35, -0.55, -0.76], LL = Math.hypot(...LIGHT);

  class Sheet {
    constructor(section, opts = {}) {
      const sheetKey = section.dataset.sheet || section.dataset.miniSheet || 'truncOcta';
      this.isMini = Boolean(opts && opts.isMini);
      this._hover = false;
      this.section = section;
      this.canvas = section.querySelector('canvas');
      this.ctx = this.canvas.getContext('2d');
      this.net = makeNet(sheetKey);
      this.accent = getComputedStyle(section).getPropertyValue('--accent').trim() || '#0097b8';
      const acc = hexRgb(this.accent), white = [255, 255, 255];
      this.palette = [[255, 255, 255], mixRgb(acc, white, 0.78), mixRgb(acc, white, 0.52), mixRgb(acc, white, 0.28), [34, 48, 64]];
      this.innerRgb = mixRgb(acc, white, 0.66);
      // kim cương: đặt bàn hướng lên, xoay quanh trục của nó; các khối khác xoay quanh trục đứng
      this.cfg = sheetKey === 'gem'
        ? { yaw: 0, pitch: -1.22, spinZ: true }
        : { yaw: 1.05, pitch: 0.55, spinZ: false };

      const faces = this.net.faces;
      const key = faces.map((f) => (f.depth === 0 ? 0 : (f.depth - 1) + 0.14 * Math.min(f.rank, 6)));
      const maxKey = Math.max(...key);
      this.win = clamp(0.64 - 0.03 * this.net.maxDepth, 0.28, 0.6);
      this.starts = key.map((k) => (maxKey > 0 ? (1 - this.win) * k / maxKey : 0));

      // diện tích + bán kính nội tiếp của từng mặt (đơn vị tờ phẳng) và nội dung in lên mặt
      this.info = faces.map((f) => {
        const P = f.poly; let a = 0;
        for (let q = 0; q < P.length; q++) { const [x1, y1] = P[q], [x2, y2] = P[(q + 1) % P.length]; a += x1 * y2 - x2 * y1; }
        let r = Infinity;
        for (let q = 0; q < P.length; q++) {
          const [x1, y1] = P[q], [x2, y2] = P[(q + 1) % P.length];
          const ex = x2 - x1, ey = y2 - y1;
          r = Math.min(r, Math.abs(ex * (f.c[1] - y1) - ey * (f.c[0] - x1)) / Math.hypot(ex, ey));
        }
        return { area: Math.abs(a) / 2, r };
      });
      const cnt = {};
      this.labels = this.isMini ? [] : faces.map((f) => makeLabel(sheetKey, f, cnt));

      this.cur = this.isMini || reduce ? 1 : 0; this.spin = 0; this.last = NaN;
      this.poseKey = NaN; this.M = null; this.V3 = null; this.angles = null; this.c3 = [0, 0, 0];
      this.q = 1; this.ema = 0; this.drawn = 0; this.vis = false;
      this.top = 0; this.height = 0;
      this.w = 0; this.h = 0;
      this.resize();
      this._ro = new ResizeObserver(() => { this.resize(); this.last = NaN; });
      this._ro.observe(this.canvas);
    }
    resize() {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1) * this.q;
      const cw = this.canvas.clientWidth || 300;
      const ch = this.canvas.clientHeight || cw;
      this.w = cw; this.h = ch;
      this.canvas.width = Math.round(cw * dpr); this.canvas.height = Math.round(ch * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const isDark = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme') === 'dark';
      const g = this.ctx.createRadialGradient(cw / 2, ch * 0.92, 2, cw / 2, ch * 0.92, Math.min(cw, ch) * 0.34);
      g.addColorStop(0, isDark ? 'rgba(0,0,0,0.44)' : 'rgba(28,43,58,0.22)'); g.addColorStop(1, isDark ? 'rgba(0,0,0,0)' : 'rgba(28,43,58,0)');
      this.shadow = g;
    }
    measure() {
      const r = this.section.getBoundingClientRect();
      this.top = r.top + window.scrollY; this.height = r.height;
    }
    // ma trận gấp chỉ tính lại khi độ gấp đổi; lúc chỉ xoay thì dùng lại
    updatePose() {
      if (this.poseKey === this.cur) return;
      this.poseKey = this.cur;
      const net = this.net, foldT = this.cur;
      this.angles = net.faces.map((f, i) => (i === net.root ? 0 : ease(clamp((foldT - this.starts[i]) / this.win)) * f.fold));
      this.M = pose(net, this.angles);
      this.V3 = net.faces.map((f, i) => f.poly.map(([x, y]) => apply(this.M[i], x, y)));
      let cx = 0, cy = 0, cz = 0, cnt = 0;
      this.V3.forEach((vs) => vs.forEach((v) => { cx += v[0]; cy += v[1]; cz += v[2]; cnt++; }));
      this.c3 = [cx / cnt, cy / cnt, cz / cnt];
    }
    draw() {
      this.updatePose();
      const { ctx, w, h, net, cfg, M, V3, angles } = this;
      const [cx, cy, cz] = this.c3;
      ctx.clearRect(0, 0, w, h);
      const n = net.faces.length;
      const ez = ease(this.cur);
      const yaw = cfg.spinZ ? 0 : cfg.yaw * ez + this.spin, pitch = cfg.pitch * ez;
      const spZ = cfg.spinZ ? this.spin : 0;
      const cS = Math.cos(spZ), sS = Math.sin(spZ);
      const cY = Math.cos(yaw), sY = Math.sin(yaw), cP = Math.cos(pitch), sP = Math.sin(pitch);
      const cam = (p) => {
        let x = p[0] - cx, y = p[1] - cy, z = p[2] - cz;
        if (spZ) { const xs = x * cS - y * sS; y = x * sS + y * cS; x = xs; }
        const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
        return [x1, y * cP - z1 * sP, y * sP + z1 * cP];
      };
      let R = 0;
      const zs = new Array(n);
      const C3 = V3.map((vs, i) => {
        let zsum = 0;
        const out = vs.map((v) => { const q = cam(v); R = Math.max(R, Math.hypot(q[0], q[1], q[2])); zsum += q[2]; return q; });
        zs[i] = zsum / vs.length;
        return out;
      });
      const fit = (this.isMini ? 0.43 : 0.40) - 0.05 * ez;
      const scale = (Math.min(w, h) * fit) / R, camD = R * 7;
      const prj = (q) => { const k = camD / (camD + q[2]); return [w / 2 + q[0] * scale * k, h / 2 + q[1] * scale * k]; };
      const ptOf = (i, x, y) => prj(cam(apply(M[i], x, y)));

      if (ez > 0.02) {
        ctx.save();
        ctx.globalAlpha = ez;
        ctx.translate(0, h * 0.92); ctx.scale(1, 0.18); ctx.translate(0, -h * 0.92);
        ctx.fillStyle = this.shadow;
        ctx.beginPath(); ctx.arc(w / 2, h * 0.92, w * 0.34, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      const order = new Array(n);
      for (let i = 0; i < n; i++) order[i] = i;
      order.sort((a, b) => zs[b] - zs[a]);
      const acc = this.accent;
      ctx.lineJoin = 'round';

      for (let oi = 0; oi < n; oi++) {
        const i = order[oi];
        const f = net.faces[i];
        const pts = C3[i].map(prj);
        let area = 0;
        for (let k = 0; k < pts.length; k++) {
          const [x1, y1] = pts[k], [x2, y2] = pts[(k + 1) % pts.length];
          area += x1 * y2 - x2 * y1;
        }
        const front = area > 0;

        const a = C3[i][0], b = C3[i][1], c = C3[i][2];
        let nx = (b[1]-a[1])*(c[2]-a[2]) - (b[2]-a[2])*(c[1]-a[1]);
        let ny = (b[2]-a[2])*(c[0]-a[0]) - (b[0]-a[0])*(c[2]-a[2]);
        let nz = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; }
        const lam = clamp((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / LL);
        const k = 0.58 + 0.42 * lam;

        ctx.beginPath();
        for (let q = 0; q < pts.length; q++) (q ? ctx.lineTo(pts[q][0], pts[q][1]) : ctx.moveTo(pts[q][0], pts[q][1]));
        ctx.closePath();
        ctx.fillStyle = rgb(front ? this.palette[f.tone] : this.innerRgb, k);
        ctx.fill();
        const isDarkTheme = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme') === 'dark';
        ctx.lineWidth = this.isMini ? 0.9 : 1.2;
        ctx.strokeStyle = isDarkTheme && front && f.tone === 4 ? 'rgba(148,210,255,0.58)' : (isDarkTheme ? 'rgba(12,34,56,0.85)' : 'rgba(28,43,58,0.9)');
        ctx.stroke();

        if (front && f.tone !== 4) {
          const cc = f.c;
          ctx.beginPath();
          for (let q = 0; q < f.poly.length; q++) {
            const p = ptOf(i, cc[0] + (f.poly[q][0] - cc[0]) * 0.7, cc[1] + (f.poly[q][1] - cc[1]) * 0.7);
            q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
          }
          ctx.closePath();
          ctx.globalAlpha = 0.4; ctx.strokeStyle = acc; ctx.lineWidth = this.isMini ? 0.75 : 1; ctx.stroke(); ctx.globalAlpha = 1;
        }

        // nội dung in trên mặt ngoài: LUÔN NẰM NGANG theo màn hình, co vừa khít trong mặt đang hiển thị
        const L = this.labels[i];
        if (!this.isMini && front && L) {
          const rr = this.info[i].r;
          const pc = ptOf(i, f.c[0], f.c[1]);
          const inside = (x, y, m) => {
            let sg = 0;
            for (let q = 0; q < pts.length; q++) {
              const x1 = pts[q][0], y1 = pts[q][1], x2 = pts[(q + 1) % pts.length][0], y2 = pts[(q + 1) % pts.length][1];
              const ex = x2 - x1, ey = y2 - y1, cr = (ex * (y - y1) - ey * (x - x1)) / (Math.hypot(ex, ey) || 1);
              if (sg === 0) sg = cr >= 0 ? 1 : -1;
              if (cr * sg < m) return false;
            }
            return true;
          };
          const dia = L.type === 'diamond';
          const bw = dia ? 0.55 : 0.88, btop = dia ? 0.6 : 0.64, bbot = dia ? 0.6 : 0.72;
          const fitsAt = (s) =>
            inside(pc[0] - bw * rr * s, pc[1] - btop * rr * s, 2) && inside(pc[0] + bw * rr * s, pc[1] - btop * rr * s, 2) &&
            inside(pc[0] - bw * rr * s, pc[1] + bbot * rr * s, 2) && inside(pc[0] + bw * rr * s, pc[1] + bbot * rr * s, 2);
          let lo = 0, hi = scale * 1.15;
          if (fitsAt(hi)) lo = hi;
          else for (let it = 0; it < 8; it++) { const mid = (lo + hi) / 2; if (fitsAt(mid)) lo = mid; else hi = mid; }
          const s = lo;
          const al = clamp((s * rr * 0.25 - 5.5) / 2.5);   // chữ nhỏ nhất < ~6px thì tắt hẳn, không để vệt mờ
          if (al > 0.02 && s > 0) {
            ctx.save();
            ctx.translate(pc[0], pc[1]);
            ctx.scale(s, s);
            ctx.globalAlpha = al;
            drawLabel(ctx, L, rr, f.tone, acc);
            ctx.restore();
          }
        }

        if (f.hinge && angles[i] < f.fold * 0.995) {
          const p = ptOf(i, f.hinge.a[0], f.hinge.a[1]), q = ptOf(i, f.hinge.b[0], f.hinge.b[1]);
          ctx.save();
          ctx.setLineDash([5, 4]); ctx.lineCap = 'round';
          ctx.strokeStyle = acc; ctx.lineWidth = 1.7;
          ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
          ctx.restore();
        }
      }
    }
  }



  const sheets = Array.from(root.querySelectorAll('.ori-pillar[data-sheet]')).map((s) => new Sheet(s));
  if (!sheets.length) return;
  const miniSheets = Array.from(root.querySelectorAll('.ori-mini-card[data-mini-sheet]')).map(
    (card) => new Sheet(card, { isMini: true })
  );
  const allSheets = [...sheets, ...miniSheets];
  const oriIntroEl = root.querySelector('.ori-pillar.ori-intro');
  const oriIntroGlider = document.getElementById('oriIntroGlider');
  const introBox = { top: 0, height: 0, gliderW: 96 };
  const sheetByKey = new Map(sheets.map((s) => [s.section.dataset.sheet, s]));
  const miniListeners = [];

  miniSheets.forEach((m, i) => {
    m.spin = i * 0.85;
    const card = m.section;
    const onEnter = () => { m._hover = true; };
    const onLeave = () => { m._hover = false; };
    const onClick = () => {
      const targetKey = card.dataset.targetPillar || card.dataset.miniSheet;
      const targetSheet = sheetByKey.get(targetKey);
      if (!targetSheet) return;
      const offset = Math.min(Math.round(targetSheet.height * 0.42), Math.round(FOLD_PX * 0.78));
      const targetY = Math.max(0, targetSheet.top - BAR + offset);
      window.scrollTo({ top: targetY, behavior: reduce ? 'auto' : 'smooth' });
    };
    card.addEventListener('mouseenter', onEnter);
    card.addEventListener('mouseleave', onLeave);
    card.addEventListener('click', onClick);
    miniListeners.push({ card, onEnter, onLeave, onClick });
  });

  const measureAll = () => {
    allSheets.forEach((s) => s.measure());
    if (oriIntroEl) {
      const r = oriIntroEl.getBoundingClientRect();
      introBox.top = r.top + window.scrollY;
      introBox.height = r.height;
    }
    if (oriIntroGlider) {
      introBox.gliderW = oriIntroGlider.offsetWidth || 96;
    }
  };
  measureAll();
  // làm nóng trước: lần vẽ đầu tiên tốn thêm (đo phông, JIT) nên làm ngay lúc tải để lúc cuộn không bị khựng
  sheets.forEach((s) => {
    const c0 = s.cur;
    s.cur = 0.55; s.draw(); s.cur = 1; s.draw();
    s.cur = c0; s.poseKey = NaN; s.draw();
  });
  miniSheets.forEach((m) => {
    m.cur = 1; m.poseKey = NaN; m.draw();
    m.last = m.spin;
  });
  const onResize = () => { readVars(); measureAll(); allSheets.forEach((s) => { s.last = NaN; }); };
  const onLoad = () => { measureAll(); allSheets.forEach((s) => { s.last = NaN; }); };
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('load', onLoad, { passive: true });
  if (typeof window.ScrollTrigger !== 'undefined') {
    window.ScrollTrigger.addEventListener('refresh', onLoad);
  }
  const bodyRo = new ResizeObserver(() => measureAll());
  bodyRo.observe(document.body);
  const themeObs = new MutationObserver(() => {
    allSheets.forEach((s) => { s.resize(); s.last = NaN; });
  });
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!isHomepageActive) return;
      measureAll();
      allSheets.forEach((s) => { s.last = NaN; });
    }).catch(() => {});
  }

  let lastT = performance.now(), animFrames = 0, slowFrames = 0;
  let oriRaf = 0;
  let oriDisposed = false;
  let gliderFlightState = 'idle'; // 'idle' | 'active' | 'done'
  let gliderFlightStart = 0;
  let gliderLastKey = '';
  window.__triggerOriIntroDwell = () => {
    if (gliderFlightState === 'idle') {
      gliderFlightState = 'active';
      gliderFlightStart = performance.now();
    }
  };
  function frame(now) {
    if (oriDisposed || document.hidden) {
      if (!oriDisposed) oriRaf = requestAnimationFrame(frame);
      return;
    }
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    let drewSheet = null;
    const sy = window.scrollY, vh = window.innerHeight || 800, vw = window.innerWidth || 1280;
    // hệ số làm mượt theo THỜI GIAN (không theo số khung) => mượt đều ở mọi tốc độ khung hình
    const kS = 1 - Math.exp(-dt * 24), decay = Math.exp(-dt * 9);

    if (oriIntroEl) {
      const introTop = introBox.top - sy;
      const introBottom = introTop + introBox.height;
      const firstNextTop = sheets[0] ? sheets[0].top - sy : Infinity;
      const introVisible = introBottom > BAR && introTop < vh && firstNextTop > BAR + 2;

      if (introVisible) {
        for (let mi = 0; mi < miniSheets.length; mi++) {
          const m = miniSheets[mi];
          m.cur = 1;
          if (!reduce) m.spin += dt * (m._hover ? 1.45 : 0.42);
          if (m.spin !== m.last) { m.draw(); m.last = m.spin; }
        }
      }

      if (oriIntroGlider) {
        const gw = introBox.gliderW || 96;
        const leftExitX = -(gw + 56);
        const rightExitX = vw + 64;
        const centerX = Math.max(12, (vw - gw) * 0.5);

        let gx = leftExitX, gy = 0, gRot = 0, gScaleY = 1, gAlpha = 0, hovering = false;

        if (reduce) {
          if (introVisible) {
            gx = centerX;
            gAlpha = 0.92;
          }
        } else {
          if (introTop > vh * 0.90) {
            gliderFlightState = 'idle';
          } else if (
            gliderFlightState === 'idle' &&
            introVisible &&
            introTop <= BAR + Math.round(vh * 0.24) &&
            firstNextTop > BAR + 60
          ) {
            gliderFlightState = 'active';
            gliderFlightStart = now;
          }

          if (gliderFlightState === 'active') {
            const elapsed = Math.max(0, (now - gliderFlightStart) / 1000);
            const IN_DUR = 0.52;
            const HOVER_DUR = 2.00;
            const OUT_DUR = 0.58;
            const TOTAL_DUR = IN_DUR + HOVER_DUR + OUT_DUR;

            if (elapsed < IN_DUR) {
              const p = elapsed / IN_DUR;
              const e = 1 - Math.pow(1 - p, 3);
              gx = leftExitX + (centerX - leftExitX) * e;
              gy = -Math.sin(p * Math.PI) * 6.5;
              gRot = -5.5 * (1 - e) + 1.4 * Math.sin(p * Math.PI);
              gAlpha = clamp(p * 4.5);
              hovering = p > 0.75;
            } else if (elapsed < IN_DUR + HOVER_DUR) {
              const h = elapsed - IN_DUR;
              const edge = Math.min(1, h / 0.20) * Math.min(1, (HOVER_DUR - h) / 0.20);
              gx = centerX + (Math.sin(h * 2.5) * 8 + Math.sin(h * 5.2) * 3.5) * edge;
              gy = (Math.sin(h * 3.1 + 0.6) * 5.5 + Math.cos(h * 6.4) * 2.2) * edge;
              gRot = (Math.cos(h * 2.8) * 3.6 + Math.sin(h * 6.1) * 1.4) * edge;
              gScaleY = 1 - 0.07 * Math.sin(h * 4.2) * edge;
              gAlpha = 1;
              hovering = true;
            } else if (elapsed < TOTAL_DUR) {
              const p = (elapsed - IN_DUR - HOVER_DUR) / OUT_DUR;
              const e = p * p * (0.32 + 0.68 * p);
              gx = centerX + (rightExitX - centerX) * e;
              gy = -9 * e;
              gRot = -4.5 * e + 2 * Math.sin(p * Math.PI);
              gAlpha = p > 0.88 ? clamp((1 - p) / 0.12) : 1;
            } else {
              gliderFlightState = 'done';
              gx = rightExitX;
              gAlpha = 0;
            }
          } else if (gliderFlightState === 'done') {
            gx = rightExitX;
            gAlpha = 0;
          }
        }

        const styleKey = `${gx.toFixed(1)}|${gy.toFixed(1)}|${gRot.toFixed(2)}|${gScaleY.toFixed(3)}|${gAlpha.toFixed(2)}|${hovering ? 1 : 0}`;
        if (styleKey !== gliderLastKey) {
          gliderLastKey = styleKey;
          oriIntroGlider.classList.toggle('is-hovering', hovering);
          oriIntroGlider.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) rotate(${gRot.toFixed(2)}deg) scaleY(${gScaleY.toFixed(3)})`;
          oriIntroGlider.style.opacity = String(gAlpha);
        }
      }
    }

    for (let idx = 0; idx < sheets.length; idx++) {
      const s = sheets[idx], nxt = sheets[idx + 1];
      const top = s.top - sy, bottom = top + s.height;
      const nextTop = nxt ? nxt.top - sy : Infinity;
      // chỉ vẽ tờ đang hiển thị: còn trong khung hình và chưa bị section sau phủ kín
      const visible = bottom > BAR && top < vh && nextTop > BAR + 2;
      if (!visible) { s.vis = false; continue; }

      const tgt = reduce ? 1 : clamp((BAR - top) / (FOLD_PX * 0.78));
      if (!s.vis) { s.cur = tgt; s.vis = true; s.last = NaN; }          // vừa hiện lại: vào thẳng đúng tư thế, không trễ
      else { s.cur += (tgt - s.cur) * kS; if (Math.abs(tgt - s.cur) < 0.0006) s.cur = tgt; }

      if (!reduce && s.cur > 0.985) s.spin += dt * 0.5; else s.spin *= decay;

      const key = s.cur + s.spin * 7;
      if (key !== s.last) { s.draw(); s.last = key; drewSheet = s; }
    }
    // tự hạ độ phân giải canvas nếu NHỊP KHUNG HÌNH thực tế bị chậm (đo trên máy người dùng, không đoán)
    if (drewSheet) {
      animFrames++; if (dt > 0.026) slowFrames++;
      if (animFrames >= 40) {
        if (slowFrames >= 7 && drewSheet.q > 0.5) { drewSheet.q = Math.max(0.5, drewSheet.q * 0.8); drewSheet.resize(); drewSheet.last = NaN; }
        animFrames = 0; slowFrames = 0;
      }
    }
    oriRaf = requestAnimationFrame(frame);
  }
  oriRaf = requestAnimationFrame(frame);

  addCleanup(() => {
    oriDisposed = true;
    delete window.__triggerOriIntroDwell;
    if (oriRaf) cancelAnimationFrame(oriRaf);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('load', onLoad);
    if (typeof window.ScrollTrigger !== 'undefined') {
      window.ScrollTrigger.removeEventListener('refresh', onLoad);
    }
    bodyRo.disconnect();
    themeObs.disconnect();
    miniListeners.forEach(({ card, onEnter, onLeave, onClick }) => {
      card.removeEventListener('mouseenter', onEnter);
      card.removeEventListener('mouseleave', onLeave);
      card.removeEventListener('click', onClick);
    });
    allSheets.forEach((s) => { if (s._ro) s._ro.disconnect(); });
  });

  }

  // =========================================================================
  // 5. REVEALS, COUNT-UP METRICS, K-12 TABS, SIMULATOR & MAGNETICS
  // =========================================================================
  function initRevealsAndCounters() {
    const reveals = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window && reveals.length) {
      const revealObs = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14 }
      );
      reveals.forEach((el) => revealObs.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add('is-visible'));
    }

    const counters = document.querySelectorAll('.count-up[data-target]:not(#tac-dong .count-up)');
    if ('IntersectionObserver' in window && counters.length) {
      const countObs = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            obs.unobserve(el);

            const target = Number(el.getAttribute('data-target') || 0);
            if (prefersReducedMotion) {
              el.textContent = String(target);
              return;
            }

            const dur = 1200;
            const t0 = performance.now();
            const tick = (now) => {
              const p = Math.min(1, (now - t0) / dur);
              const eased = 1 - Math.pow(1 - p, 3);
              el.textContent = String(Math.round(eased * target));
              if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          });
        },
        { threshold: 0.35 }
      );
      counters.forEach((c) => countObs.observe(c));
    }
  }

  function initGradeCatalogTabs() {
    const tabs = document.querySelectorAll('.grade-tab[data-grade]');
    const grid = document.getElementById('catalogCardsGrid');
    const exTitle1 = document.getElementById('exTitle1');
    const exMeta1 = document.getElementById('exMeta1');
    const exTitle2 = document.getElementById('exTitle2');
    const exMeta2 = document.getElementById('exMeta2');
    const exTitle3 = document.getElementById('exTitle3');
    const exMeta3 = document.getElementById('exMeta3');

    if (!tabs.length) return;

    const catalogData = {
      lop12: [
        {
          title: 'Toán 12: Khảo sát hàm số',
          meta: '30 câu • 45 phút • Nắm chắc nền tảng'
        },
        {
          title: 'Tin học 12: Thuật toán & CSDL',
          meta: '40 câu • 50 phút • Thực chiến Python & SQL'
        },
        {
          title: 'Toán & Tin 12: Vận dụng cao',
          meta: '45 câu • 90 phút • Phân loại ĐGNL & HSG'
        }
      ],
      lop11: [
        {
          title: 'Toán 11: Lượng giác & Dãy số',
          meta: '30 câu • 45 phút • Trọng tâm học kỳ'
        },
        {
          title: 'Tin học 11: Mảng & CSDL quan hệ',
          meta: '36 câu • 50 phút • Cú pháp & Thiết kế bảng'
        },
        {
          title: 'Toán 11: Đạo hàm & Không gian',
          meta: '40 câu • 75 phút • Tư duy & Casio nhanh'
        }
      ],
      lop10: [
        {
          title: 'Toán 10: Mệnh đề & Hàm số',
          meta: '30 câu • 45 phút • Nền tảng lớp 10'
        },
        {
          title: 'Tin học 10: Lập trình Python',
          meta: '35 câu • 45 phút • Đọc luồng mã lệnh'
        },
        {
          title: 'Toán & Tin 10: Oxy & Thuật toán',
          meta: '40 câu • 60 phút • Bồi dưỡng HSG'
        }
      ]
    };

    let animTimer = null;

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.getAttribute('data-grade');
        const list = catalogData[key];
        if (!list || tab.classList.contains('is-active')) return;

        tabs.forEach((t) => t.classList.toggle('is-active', t === tab));

        if (grid && !prefersReducedMotion) {
          grid.classList.remove('is-switching');
          void grid.offsetWidth;
          grid.classList.add('is-switching');
          clearTimeout(animTimer);
          animTimer = setTimeout(() => grid.classList.remove('is-switching'), 580);
        }

        if (exTitle1) exTitle1.textContent = list[0].title;
        if (exMeta1) exMeta1.textContent = list[0].meta;

        if (exTitle2) exTitle2.textContent = list[1].title;
        if (exMeta2) exMeta2.textContent = list[1].meta;

        if (exTitle3) exTitle3.textContent = list[2].title;
        if (exMeta3) exMeta3.textContent = list[2].meta;
      });
    });
  }

  function initChampionshipPodium() {
    const tabs = document.querySelectorAll('#champTabs .champ-tab[data-board]');
    const podium = document.getElementById('champPodium');
    const tableBody = document.getElementById('champTableBody');
    const toggleBtn = document.getElementById('toggleFullBoardBtn');
    const toggleLabel = document.getElementById('toggleBoardLabel');
    const boardExpand = document.getElementById('champBoardExpand');

    if (!tabs.length || !podium) return;

    // Baseline offline/instant data (zero CLS)
    const BOARDS = {
      all: [
        { avatar: 'MK', name: 'Nguyễn Minh Khôi', school: 'THPT Chuyên KHTN', streak: '14 đề tuần này', score: '9.85đ', scale: 0.985, gems: '+240 Ngọc' },
        { avatar: 'KL', name: 'Trần Khánh Linh', school: 'THPT Lê Quý Đôn', streak: '12 đề tuần này', score: '9.60đ', scale: 0.96, gems: '+195 Ngọc' },
        { avatar: 'HN', name: 'Lê Hoàng Nam', school: 'THPT Phan Châu Trinh', streak: '11 đề tuần này', score: '9.50đ', scale: 0.95, gems: '+170 Ngọc' }
      ],
      math: [
        { avatar: 'MK', name: 'Nguyễn Minh Khôi', school: 'Chuyên Toán KHTN', streak: '10 đề Toán VDC', score: '9.90đ', scale: 0.99, gems: '+180 Ngọc' },
        { avatar: 'BA', name: 'Phạm Bảo Anh', school: 'THPT Chu Văn An', streak: '9 đề Toán 2025', score: '9.65đ', scale: 0.965, gems: '+155 Ngọc' },
        { avatar: 'ĐP', name: 'Vũ Đức Phúc', school: 'THPT Kim Liên', streak: '8 đề Toán 11–12', score: '9.45đ', scale: 0.945, gems: '+130 Ngọc' }
      ],
      cs: [
        { avatar: 'KL', name: 'Trần Khánh Linh', school: 'Đội tuyển Tin LQĐ', streak: '11 đề Python & SQL', score: '9.80đ', scale: 0.98, gems: '+175 Ngọc' },
        { avatar: 'HN', name: 'Lê Hoàng Nam', school: 'THPT Phan Châu Trinh', streak: '10 đề Thuật toán', score: '9.60đ', scale: 0.96, gems: '+150 Ngọc' },
        { avatar: 'QM', name: 'Đặng Quang Minh', school: 'THPT Gia Định', streak: '9 đề CS & ICT', score: '9.40đ', scale: 0.94, gems: '+125 Ngọc' }
      ]
    };

    const IN_PAGE_TABLE_DATA = {
      all: [
        { rank: 4, name: 'Phạm Bảo Anh', school: 'Lớp 12A2 • THPT Chu Văn An', streak: 10, score: '9.40', gems: '+140 Ngọc' },
        { rank: 5, name: 'Đặng Quang Minh', school: 'Lớp 12CTin • THPT Gia Định', streak: 9, score: '9.35', gems: '+125 Ngọc' },
        { rank: 6, name: 'Vũ Đức Phúc', school: 'Lớp 11T2 • THPT Kim Liên', streak: 9, score: '9.25', gems: '+110 Ngọc' },
        { rank: 7, name: 'Hoàng Thùy Dương', school: 'Lớp 12A • THPT Chuyên Sư Phạm', streak: 8, score: '9.15', gems: '+95 Ngọc' },
        { rank: 8, name: 'Bùi Tuấn Kiệt', school: 'Lớp 12Tin • THPT Chuyên Lương Thế Vinh', streak: 8, score: '9.05', gems: '+85 Ngọc' },
        { rank: 9, name: 'Nguyễn Phương Thảo', school: 'Lớp 11A1 • THPT Việt Đức', streak: 7, score: '8.95', gems: '+70 Ngọc' },
        { rank: 10, name: 'Trần Quốc Đạt', school: 'Lớp 12A3 • THPT Thăng Long', streak: 7, score: '8.85', gems: '+60 Ngọc' }
      ],
      math: [
        { rank: 4, name: 'Nguyễn Ngọc Anh', school: 'Lớp 12A • THPT Chuyên Hà Nội - Amsterdam', streak: 8, score: '9.30', gems: '+115 Ngọc' },
        { rank: 5, name: 'Lê Gia Huy', school: 'Lớp 12T1 • THPT Chuyên Lê Hồng Phong', streak: 7, score: '9.20', gems: '+100 Ngọc' },
        { rank: 6, name: 'Trần Tuấn Dũng', school: 'Lớp 12A1 • THPT Yên Hòa', streak: 7, score: '9.10', gems: '+90 Ngọc' },
        { rank: 7, name: 'Hoàng Minh Châu', school: 'Lớp 11A1 • THPT Chuyên Lam Sơn', streak: 6, score: '9.00', gems: '+80 Ngọc' },
        { rank: 8, name: 'Đỗ Tiến Đạt', school: 'Lớp 12A4 • THPT Cầu Giấy', streak: 6, score: '8.90', gems: '+70 Ngọc' },
        { rank: 9, name: 'Vũ Thảo Vy', school: 'Lớp 12T2 • THPT Chuyên Bắc Ninh', streak: 6, score: '8.80', gems: '+60 Ngọc' },
        { rank: 10, name: 'Phan Nhật Minh', school: 'Lớp 11A2 • THPT Chuyên Phan Bội Châu', streak: 5, score: '8.75', gems: '+50 Ngọc' }
      ],
      cs: [
        { rank: 4, name: 'Bùi Tuấn Kiệt', school: 'Lớp 12Tin • THPT Chuyên LTV', streak: 8, score: '9.25', gems: '+110 Ngọc' },
        { rank: 5, name: 'Nguyễn Quốc Việt', school: 'Lớp 11Tin • THPT Chuyên Thái Bình', streak: 8, score: '9.15', gems: '+95 Ngọc' },
        { rank: 6, name: 'Lâm Hải Đăng', school: 'Lớp 12Tin • THPT Chuyên Nguyễn Du', streak: 7, score: '9.05', gems: '+85 Ngọc' },
        { rank: 7, name: 'Trần Văn Hưng', school: 'Lớp 12A • THPT Chuyên KHTN', streak: 7, score: '8.95', gems: '+75 Ngọc' },
        { rank: 8, name: 'Đinh Hồng Phúc', school: 'Lớp 11Tin • THPT Chuyên Hạ Long', streak: 6, score: '8.85', gems: '+65 Ngọc' },
        { rank: 9, name: 'Lý Gia Bảo', school: 'Lớp 12Tin • THPT Năng Khiếu ĐHQG', streak: 6, score: '8.75', gems: '+55 Ngọc' },
        { rank: 10, name: 'Vũ Đức Trọng', school: 'Lớp 11A • THPT Nguyễn Huệ', streak: 5, score: '8.70', gems: '+50 Ngọc' }
      ]
    };

    let timer = null;
    let currentActiveKey = 'all';
    const LIVE_DATA_CACHE = {};

    const getInitials = (fullname) => {
      if (!fullname) return 'HV';
      const parts = fullname.trim().split(/\s+/);
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const renderPodiumStage = (rows) => {
      [1, 2, 3].forEach((rankIdx) => {
        const d = rows[rankIdx - 1];
        if (!d) return;
        const av = document.getElementById('chAvatar' + rankIdx);
        const nm = document.getElementById('chName' + rankIdx);
        const sc = document.getElementById('chSchool' + rankIdx);
        const st = document.getElementById('chStreak' + rankIdx);
        const val = document.getElementById('chScore' + rankIdx);
        const bar = document.getElementById('chBar' + rankIdx);
        const gm = document.getElementById('chGems' + rankIdx);

        if (av) av.textContent = d.avatar;
        if (nm) nm.textContent = d.name;
        if (sc) sc.textContent = d.school;
        if (st) st.textContent = d.streak;
        if (val) val.textContent = d.score;
        if (gm) gm.textContent = d.gems;
        if (bar) {
          bar.style.setProperty('--p-scale', '0.25');
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              bar.style.setProperty('--p-scale', String(d.scale));
            });
          });
        }
      });
    };

    const renderInPageTable = (key) => {
      if (!tableBody) return;
      const rows = IN_PAGE_TABLE_DATA[key] || IN_PAGE_TABLE_DATA.all;
      tableBody.innerHTML = '';

      rows.forEach(item => {
        const tr = document.createElement('tr');
        const initials = getInitials(item.name);

        tr.innerHTML = `
          <td>
            <span class="champ-rank-badge">#${item.rank < 10 ? '0' + item.rank : item.rank}</span>
          </td>
          <td>
            <div class="champ-user-cell">
              <div class="champ-user-mini-av">${initials}</div>
              <div>
                <strong class="champ-user-name">${item.name}</strong>
                <span class="champ-user-school">${item.school}</span>
              </div>
            </div>
          </td>
          <td style="text-align: center; color: var(--muted); font-weight: 600;">${item.streak} đề</td>
          <td style="text-align: right;">
            <strong class="champ-score-val">${item.score}</strong> <span style="font-size: 11px; color: var(--muted);">/ 10đ</span>
          </td>
          <td style="text-align: right;">
            <span class="champ-gems-pill">
              <svg class="ic-inline" style="width: 12px; height: 12px;"><use href="#iconGem" /></svg>
              <span>${item.gems}</span>
            </span>
          </td>
        `;
        tableBody.appendChild(tr);
      });
    };

    // Cập nhật Banner vị trí cá nhân theo trạng thái đăng nhập thực tế
    const updatePersonalBanner = (liveList) => {
      try {
        const authDataStr = localStorage.getItem('schoolify-auth-storage');
        let authUser = null;
        if (authDataStr) {
          const parsed = JSON.parse(authDataStr);
          if (parsed?.state?.isAuthenticated && parsed?.state?.user) {
            authUser = parsed.state.user;
          }
        }

        const bannerAvatar = document.querySelector('.champ-user-avatar');
        const bannerRankTag = document.querySelector('.champ-user-rank-tag');
        const bannerSub = document.querySelector('.champ-user-sub');
        const bannerTarget = document.querySelector('.champ-user-target');
        const bannerCta = document.querySelector('.champ-user-cta');

        if (authUser) {
          const initials = getInitials(authUser.fullname || authUser.name || 'Học Viên');
          if (bannerAvatar) bannerAvatar.textContent = initials;

          let myRank = null;
          if (Array.isArray(liveList)) {
            const idx = liveList.findIndex(
              (u) => u.userId === authUser.id || (authUser.email && u.email === authUser.email)
            );
            if (idx !== -1) myRank = idx + 1;
          }

          if (bannerRankTag) {
            bannerRankTag.textContent = myRank
              ? `HẠNG #${myRank < 10 ? '0' + myRank : myRank} TOÀN QUỐC`
              : 'ĐÃ THAM GIA BẢNG VÀNG';
          }

          if (bannerSub) {
            const exams = authUser.quizzesCompleted || authUser.totalExams || 6;
            const points = authUser.exam_points ?? authUser.points ?? 135;
            bannerSub.innerHTML = `Hoàn thành <strong>${exams} đề tuần này</strong> • Điểm tích lũy: <strong>${points} Tia Sáng</strong>`;
          }

          if (bannerTarget) {
            bannerTarget.innerHTML = `Mục tiêu: <strong>Lọt Top 20 tuần</strong> bứt phá điểm số`;
          }

          if (bannerCta) {
            bannerCta.textContent = 'Vào phòng thi ngay →';
            bannerCta.setAttribute('href', '/exam-room');
            bannerCta.removeAttribute('data-open-login');
          }
        } else {
          // Chưa đăng nhập (hiển thị chế độ khách)
          if (bannerAvatar) bannerAvatar.textContent = 'HV';
          if (bannerRankTag) bannerRankTag.textContent = 'HẠNG #42 TOÀN QUỐC (MẪU)';
          if (bannerSub) {
            bannerSub.innerHTML = 'Đăng nhập để ghi danh vào <strong>Bảng Vàng Toàn Quốc</strong>';
          }
          if (bannerTarget) {
            bannerTarget.innerHTML = 'Nhận ngay <strong>9 Tia Sáng / ngày</strong> trải nghiệm';
          }
          if (bannerCta) {
            bannerCta.textContent = 'Đăng nhập ghi danh →';
            bannerCta.setAttribute('href', '#');
            bannerCta.setAttribute('data-open-login', 'true');
          }
        }
      } catch (err) {
        // Safe fallback
      }
    };

    // Gọi API Backend thật để nạp dữ liệu Bảng Xếp Hạng
    const fetchLiveLeaderboard = async (key) => {
      if (LIVE_DATA_CACHE[key]) {
        applyLiveData(key, LIVE_DATA_CACHE[key]);
        return;
      }

      try {
        const subjectParam = key === 'math' ? 'math' : key === 'cs' ? 'cs' : '';
        const url = `/api/v1/catalog/leaderboard${subjectParam ? '?subject=' + subjectParam : ''}`;
        const res = await fetch(url);
        if (!res.ok) return;

        const json = await res.json();
        if (json?.success && Array.isArray(json?.data) && json.data.length >= 3) {
          LIVE_DATA_CACHE[key] = json.data;
          applyLiveData(key, json.data);
        }
      } catch (err) {
        // Nếu fetch lỗi, dữ liệu mặc định đã sẵn sàng
      }
    };

    const applyLiveData = (key, list) => {
      if (!Array.isArray(list) || list.length < 3) return;

      // Map 3 quán quân hàng đầu
      BOARDS[key] = [
        {
          avatar: getInitials(list[0].fullname),
          name: list[0].fullname,
          school: list[0].schoolName || 'THPT Chuyên',
          streak: `${list[0].totalExams || 14} đề tuần này`,
          score: `${Number(list[0].avgScore || 9.85).toFixed(2)}đ`,
          scale: Number(list[0].scale || 0.985),
          gems: `+${list[0].gems || 240} Ngọc`
        },
        {
          avatar: getInitials(list[1].fullname),
          name: list[1].fullname,
          school: list[1].schoolName || 'THPT Chuyên',
          streak: `${list[1].totalExams || 12} đề tuần này`,
          score: `${Number(list[1].avgScore || 9.60).toFixed(2)}đ`,
          scale: Number(list[1].scale || 0.96),
          gems: `+${list[1].gems || 195} Ngọc`
        },
        {
          avatar: getInitials(list[2].fullname),
          name: list[2].fullname,
          school: list[2].schoolName || 'THPT Chuyên',
          streak: `${list[2].totalExams || 11} đề tuần này`,
          score: `${Number(list[2].avgScore || 9.50).toFixed(2)}đ`,
          scale: Number(list[2].scale || 0.95),
          gems: `+${list[2].gems || 170} Ngọc`
        }
      ];

      // Map top 4 đến top 10
      if (list.length >= 4) {
        IN_PAGE_TABLE_DATA[key] = list.slice(3, 10).map((u, i) => ({
          rank: i + 4,
          name: u.fullname,
          school: u.schoolName || 'THPT Chuẩn Bộ',
          streak: u.totalExams || 8,
          score: Number(u.avgScore || 9.0).toFixed(2),
          gems: `+${u.gems || 100} Ngọc`
        }));
      }

      // Nếu tab hiện tại khớp với key vừa tải xong, cập nhật giao diện ngay
      if (currentActiveKey === key) {
        renderPodiumStage(BOARDS[key]);
        renderInPageTable(key);
      }

      updatePersonalBanner(list);
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.getAttribute('data-board');
        if (!key || tab.classList.contains('is-active')) return;

        currentActiveKey = key;
        tabs.forEach((t) => t.classList.toggle('is-active', t === tab));

        if (!prefersReducedMotion) {
          podium.classList.remove('is-switching');
          void podium.offsetWidth;
          podium.classList.add('is-switching');
          clearTimeout(timer);
          timer = setTimeout(() => podium.classList.remove('is-switching'), 520);
        }

        const rows = BOARDS[key];
        if (rows) {
          renderPodiumStage(rows);
          renderInPageTable(key);
        }

        // Tải dữ liệu thật cho tab vừa chọn
        fetchLiveLeaderboard(key);
      });
    });

    // Toggle In-Page Table Collapse/Expand
    if (toggleBtn && boardExpand) {
      toggleBtn.addEventListener('click', () => {
        const isCollapsed = boardExpand.classList.toggle('is-collapsed');
        if (toggleLabel) {
          toggleLabel.textContent = isCollapsed
            ? 'Xem đầy đủ Top 10 Cao Thủ Tuần ▼'
            : 'Thu gọn Bảng xếp hạng ▲';
        }
      });
    }

    // Khởi tạo ban đầu
    renderPodiumStage(BOARDS.all);
    renderInPageTable('all');
    updatePersonalBanner();

    // Tự động nạp dữ liệu thật từ Backend API
    fetchLiveLeaderboard('all');
  }

  function initSubpageRoutePreview() {
    const isStaticStandalone =
      window.location.protocol === 'file:' ||
      window.location.pathname.includes('layout-homepage');

    document.querySelectorAll('a[data-route-preview]').forEach((link) => {
      link.addEventListener('click', (e) => {
        if (!isStaticStandalone) return;
        e.preventDefault();
        const label = link.getAttribute('data-route-preview') || 'Trang con';
        const href = link.getAttribute('href') || '/';
        const menuDrawer = document.getElementById('menuDrawer');
        if (menuDrawer) {
          menuDrawer.classList.remove('is-open');
          menuDrawer.setAttribute('aria-hidden', 'true');
        }
        showAppToast(
          `Đang xem bản thiết kế Trang chủ độc lập — Khi chạy trên Next.js sẽ chuyển tới: ${label} (${href}).`
        );
      });
    });
  }

  function initThemeMode() {
    const STORAGE_KEY = 'schoolify_homepage_theme';
    const drawerThemeLabel = document.getElementById('drawerThemeLabel');
    const footerThemeLabel = document.getElementById('footerThemeLabel');

    let currentTheme = 'light';
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        currentTheme = saved;
      }
    } catch (_) {
      // Ignore storage access errors in private mode
    }

    const applyTheme = (theme, announce = false) => {
      currentTheme = theme;
      if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }

      if (drawerThemeLabel) {
        drawerThemeLabel.textContent =
          theme === 'dark'
            ? 'Chuyển sang Chế độ Sáng ban ngày'
            : 'Chuyển sang Chế độ Tối ban đêm';
      }
      if (footerThemeLabel) {
        footerThemeLabel.textContent =
          theme === 'dark' ? 'Giao diện: Tối (Đổi sang Sáng)' : 'Giao diện: Sáng (Đổi sang Tối)';
      }

      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch (_) {
        // Ignore storage write errors
      }

      if (announce) {
        showAppToast(
          theme === 'dark'
            ? 'Đã bật Chế độ Tối dịu mắt — tối ưu cho khung giờ cày đề Toán & Tin ban đêm.'
            : 'Đã chuyển về Chế độ Sáng tiêu chuẩn.'
        );
      }
    };

    // Automatically inherit Next.js / next-themes theme
    if (document.documentElement.classList.contains('dark')) {
      currentTheme = 'dark';
    }

    applyTheme(currentTheme, false);

    // Keep data-theme in sync if user toggles theme in Navbar
    const themeObserver = new MutationObserver(() => {
      const isDark = document.documentElement.classList.contains('dark');
      applyTheme(isDark ? 'dark' : 'light', false);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    addCleanup(() => themeObserver.disconnect());

    document.querySelectorAll('[data-toggle-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
      });
    });
  }

  function initInteractiveMiniDemo() {
    const demoSection = document.getElementById('dung-thu');
    const demoRowsEl = document.getElementById('demoRows');
    const demoStemEl = document.getElementById('demoStem');
    const demoCodeEl = document.getElementById('demoCodeBlock');
    const demoTabs = document.querySelectorAll('.demo-tab[data-demo-subj]');
    const demoSubmitBtn = document.getElementById('demoSubmitBtn');
    const demoQuickFillBtn = document.getElementById('demoQuickFillBtn');
    const demoResetBtn = document.getElementById('demoResetBtn');
    const demoCardMain = document.getElementById('demoCardMain');
    const demoAiScanning = document.getElementById('demoAiScanning');
    const scanStep1 = document.getElementById('scanStep1');
    const scanStep2 = document.getElementById('scanStep2');
    const scanStep3 = document.getElementById('scanStep3');

    const demoScorePill = document.getElementById('demoScorePill');
    const demoAiIdle = document.getElementById('demoAiIdle');
    const demoAiResult = document.getElementById('demoAiResult');
    const demoScoreValue = document.getElementById('demoScoreValue');
    const demoGemBonus = document.getElementById('demoGemBonus');
    const demoExplainList = document.getElementById('demoExplainList');
    const demoTipBox = document.getElementById('demoTipBox');

    if (!demoRowsEl || !demoSubmitBtn) return;

    const QUESTIONS = {
      math: {
        stemHtml:
          'Cho hàm số <strong>f(x) = x³ − 3x + 2</strong> trên ℝ. Chọn <strong>Đúng / Sai</strong>:',
        code: null,
        items: [
          {
            key: 'a',
            text: 'Đạo hàm f\'(x) = 3x² − 3.',
            ans: true,
            explain: 'Đúng — (x³ − 3x + 2)\' = 3x² − 3.',
            remedy: 'Áp dụng công thức (xⁿ)\' = n·xⁿ⁻¹: (x³)\' = 3x², (−3x)\' = −3 ⇒ Chọn Đúng.'
          },
          {
            key: 'b',
            text: 'Đồng biến trên (−1; 1).',
            ans: false,
            explain: 'Sai — f\'(x) < 0 trên (−1; 1) ⇒ Nghịch biến.',
            remedy: 'Con bị bẫy dấu tại Ý b! Trên (−1; 1), thử x = 0 vào f\'(x) = 3x² − 3 được −3 < 0 ⇒ Hàm nghịch biến (Bấm Casio d/dx tại x = 0 kiểm tra trong 2s).'
          },
          {
            key: 'c',
            text: 'Cực đại y = 4 tại x = −1.',
            ans: true,
            explain: 'Đúng — f(−1) = 4 là cực đại.',
            remedy: 'f\'(x) đổi dấu từ (+) sang (−) qua x = −1 nên x = −1 là điểm cực đại, thay vào được y = (−1)³ − 3(−1) + 2 = 4 ⇒ Chọn Đúng.'
          },
          {
            key: 'd',
            text: 'Tích phân từ 0→1 của f\'(x)dx = 0.',
            ans: false,
            explain: 'Sai — f(1) − f(0) = 0 − 2 = −2.',
            remedy: 'Theo Newton–Leibniz: ∫₀¹ f\'(x)dx = f(1) − f(0) = 0 − 2 = −2 ≠ 0 ⇒ Chọn Sai.'
          }
        ],
        tipHtml:
          '<strong>🌟 Gia Sư AI khen ngợi:</strong> Con làm đúng tuyệt đối 4/4 ý! Nhớ dùng phím <strong>d/dx</strong> trên Casio để luôn kiểm tra dấu đạo hàm trong 2 giây nhé.'
      },
      cs: {
        stemHtml:
          'Đoạn mã <strong>Python</strong> dưới đây. Chọn <strong>Đúng / Sai</strong>:',
        code: `def tinh_tong(arr):\n    s = 0\n    for x in arr:\n        if x % 2 == 0:\n            s += x\n    return s\n\nprint(tinh_tong([2, 5, 8, 3, 6]))`,
        items: [
          {
            key: 'a',
            text: 'Hàm tính tổng các số chẵn trong mảng.',
            ans: true,
            explain: 'Đúng — x % 2 == 0 lọc số chẵn.',
            remedy: 'Phép toán x % 2 == 0 kiểm tra chia hết cho 2 (số chẵn) rồi mới cộng vào s ⇒ Chọn Đúng.'
          },
          {
            key: 'b',
            text: 'Kết quả in ra màn hình là 24.',
            ans: false,
            explain: 'Sai — Chỉ cộng số chẵn: 2 + 8 + 6 = 16.',
            remedy: 'Con nhầm tại Ý b! 24 là tổng cả mảng, nhưng nhánh if x % 2 == 0 đã bỏ qua hai số lẻ 5 và 3, nên chỉ cộng 2 + 8 + 6 = 16 ⇒ Chọn Sai.'
          },
          {
            key: 'c',
            text: 'Độ phức tạp thời gian là O(n).',
            ans: true,
            explain: 'Đúng — Duyệt 1 vòng lặp qua n phần tử.',
            remedy: 'Vòng lặp for x in arr duyệt qua từng phần tử đúng 1 lần ⇒ Độ phức tạp tuyến tính O(n) ⇒ Chọn Đúng.'
          },
          {
            key: 'd',
            text: 'Mảng toàn số lẻ [1, 3, 5] gây lỗi.',
            ans: false,
            explain: 'Sai — Trả về s = 0 an toàn.',
            remedy: 'Biến s được khởi tạo s = 0 ngay đầu hàm nên không bao giờ lỗi UnboundLocalError ⇒ Chọn Sai.'
          }
        ],
        tipHtml:
          '<strong>🌟 Gia Sư AI khen ngợi:</strong> Tuyệt vời 4/4 ý! Khi đọc code Python, con luôn dõi theo điều kiện lọc <code>if</code> và giá trị khởi tạo <code>s = 0</code> nhé.'
      }
    };

    const SCALE_POINTS = [0, 0.1, 0.25, 0.5, 1.0];
    let activeSubj = 'math';
    let userChoices = [null, null, null, null];
    let isGraded = false;
    let hasUserInteracted = false;
    let simTimers = [];

    const clearSimTimers = () => {
      simTimers.forEach((t) => clearTimeout(t));
      simTimers = [];
    };

    const renderQuestion = (pulseIdx = -1) => {
      const q = QUESTIONS[activeSubj];
      if (!q) return;

      if (demoStemEl) demoStemEl.innerHTML = q.stemHtml;
      if (demoCodeEl) {
        if (q.code) {
          demoCodeEl.hidden = false;
          demoCodeEl.textContent = q.code;
        } else {
          demoCodeEl.hidden = true;
        }
      }

      demoRowsEl.innerHTML = '';
      q.items.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'demo-row';
        if (isGraded) {
          row.classList.add(userChoices[idx] === item.ans ? 'is-correct' : 'is-wrong');
        }
        if (idx === pulseIdx) {
          row.classList.add('is-sim-active');
        }

        const textDiv = document.createElement('div');
        textDiv.className = 'demo-row__text';
        textDiv.innerHTML = `<strong>${item.key})</strong> ${item.text}`;

        const pills = document.createElement('div');
        pills.className = 'tf-pills';

        const btnTrue = document.createElement('button');
        btnTrue.type = 'button';
        btnTrue.className = `tf-btn${userChoices[idx] === true ? ' is-selected' : ''}${idx === pulseIdx && userChoices[idx] === true ? ' is-sim-clicking' : ''}`;
        btnTrue.textContent = 'Đúng';
        btnTrue.addEventListener('click', () => {
          hasUserInteracted = true;
          clearSimTimers();
          userChoices[idx] = true;
          isGraded = false;
          resetAiPanelOnly();
          renderQuestion();
        });

        const btnFalse = document.createElement('button');
        btnFalse.type = 'button';
        btnFalse.className = `tf-btn${userChoices[idx] === false ? ' is-selected' : ''}${idx === pulseIdx && userChoices[idx] === false ? ' is-sim-clicking' : ''}`;
        btnFalse.textContent = 'Sai';
        btnFalse.addEventListener('click', () => {
          hasUserInteracted = true;
          clearSimTimers();
          userChoices[idx] = false;
          isGraded = false;
          resetAiPanelOnly();
          renderQuestion();
        });

        pills.appendChild(btnTrue);
        pills.appendChild(btnFalse);
        row.appendChild(textDiv);
        row.appendChild(pills);
        demoRowsEl.appendChild(row);
      });
    };

    const resetAiPanelOnly = () => {
      if (demoAiIdle) demoAiIdle.hidden = false;
      if (demoAiScanning) demoAiScanning.hidden = true;
      if (demoAiResult) demoAiResult.hidden = true;
      if (demoResetBtn) demoResetBtn.hidden = true;
      if (demoQuickFillBtn) demoQuickFillBtn.hidden = false;
      if (demoCardMain) demoCardMain.classList.remove('is-scanning');
      if (demoSubmitBtn) {
        demoSubmitBtn.disabled = false;
        demoSubmitBtn.innerHTML = 'Chấm điểm &amp; Hỏi Gia Sư AI ⚡';
      }
      if (demoScorePill) {
        demoScorePill.textContent = 'Chờ nộp bài';
        demoScorePill.classList.remove('is-done');
      }
      [scanStep1, scanStep2, scanStep3].forEach((step) => {
        if (step) {
          step.className = 'ai-scan-step';
        }
      });
      isScanningInProgress = false;
    };

    let isScanningInProgress = false;

    const finalizeGrading = (q, rightCount, score) => {
      isGraded = true;
      renderQuestion();

      if (demoAiScanning) demoAiScanning.hidden = true;
      if (demoAiResult) demoAiResult.hidden = false;
      if (demoResetBtn) demoResetBtn.hidden = false;
      if (demoQuickFillBtn) demoQuickFillBtn.hidden = true;

      if (demoScorePill) {
        demoScorePill.textContent = rightCount === 4 ? 'Đúng 4/4 ý ★' : `Đúng ${rightCount}/4 • Gợi ý sửa ${4 - rightCount} câu sai`;
        demoScorePill.classList.add('is-done');
      }

      // Animate score count-up
      if (demoScoreValue) {
        const targetScore = score;
        let startVal = 0;
        const duration = 380;
        const startTime = performance.now();
        const updateCount = (now) => {
          const elapsed = now - startTime;
          const progress = Math.min(1, elapsed / duration);
          const curVal = startVal + (targetScore - startVal) * progress;
          demoScoreValue.textContent = `${curVal.toFixed(2)} / 1.00 điểm`;
          if (progress < 1) {
            requestAnimationFrame(updateCount);
          } else {
            demoScoreValue.textContent = `${targetScore.toFixed(2)} / 1.00 điểm`;
          }
        };
        requestAnimationFrame(updateCount);
      }

      if (demoGemBonus) {
        demoGemBonus.textContent =
          rightCount === 4 ? '+2 Ngọc Tri Thức (Tuyệt đối!)' : `Cần sửa ${4 - rightCount} mệnh đề sai`;
        demoGemBonus.classList.remove('has-bounce');
        void demoGemBonus.offsetWidth;
        demoGemBonus.classList.add('has-bounce');
      }

      const wrongItems = [];
      if (demoExplainList) {
        demoExplainList.innerHTML = q.items
          .map((item, idx) => {
            const ok = userChoices[idx] === item.ans;
            if (!ok) wrongItems.push({ item, idx });
            const mark = ok ? '✓ Đúng' : `✕ Sai (Chọn ${userChoices[idx] ? 'Đúng' : 'Sai'})`;
            return `<div class="demo-explain-item ${ok ? 'is-ok' : 'is-wrong-item'}"><strong>Ý ${item.key} (${mark}):</strong> ${item.explain}</div>`;
          })
          .join('');
      }

      if (demoTipBox) {
        if (wrongItems.length > 0) {
          const wrongKeys = wrongItems.map((w) => `Ý ${w.item.key}`).join(', ');
          const remedyText = wrongItems.map((w) => w.item.remedy).join(' ');
          demoTipBox.innerHTML = `
            <div class="ai-remedy-box">
              <div class="ai-remedy-head">
                <span class="ai-remedy-badge">💡 GIA SƯ AI GỢI Ý SỬA SAI (${wrongKeys.toUpperCase()})</span>
              </div>
              <p class="ai-remedy-text" id="demoRemedyText"></p>
              <button type="button" class="demo-remedy-fix-btn" id="demoAutoFixBtn">
                ✨ Sửa lại ${wrongKeys} theo gợi ý AI → Nâng lên 1.00đ
              </button>
            </div>
          `;
          const remedyEl = document.getElementById('demoRemedyText');
          if (remedyEl) {
            let charIdx = 0;
            const totalLen = remedyText.length;
            const tw = setInterval(() => {
              charIdx += 3;
              remedyEl.textContent = remedyText.slice(0, charIdx);
              if (charIdx >= totalLen) clearInterval(tw);
            }, 18);
          }
          const fixBtn = document.getElementById('demoAutoFixBtn');
          if (fixBtn) {
            fixBtn.addEventListener('click', () => {
              hasUserInteracted = true;
              userChoices = q.items.map((it) => it.ans);
              finalizeGrading(q, 4, 1.0);
            });
          }
        } else {
          demoTipBox.innerHTML = q.tipHtml;
        }
      }

      if (demoSubmitBtn) {
        demoSubmitBtn.disabled = false;
        demoSubmitBtn.innerHTML = 'Chấm điểm &amp; Hỏi Gia Sư AI ⚡';
      }
      if (demoCardMain) demoCardMain.classList.remove('is-scanning');
      isScanningInProgress = false;
    };

    const gradeCurrentQuestion = (opts = {}) => {
      if (isScanningInProgress) return;
      const q = QUESTIONS[activeSubj];
      if (!q) return;

      if (userChoices.some((v) => v === null)) {
        showAppToast('Bạn hãy chọn Đúng hoặc Sai cho đủ cả 4 ý a, b, c, d nhé!');
        return;
      }

      let rightCount = 0;
      q.items.forEach((item, idx) => {
        if (userChoices[idx] === item.ans) rightCount += 1;
      });
      const score = SCALE_POINTS[rightCount];

      if (prefersReducedMotion) {
        finalizeGrading(q, rightCount, score);
        return;
      }

      const fast = Boolean(opts && opts.fastSim);
      const t1 = fast ? 140 : 240;
      const t2 = fast ? 280 : 480;
      const t3 = fast ? 410 : 680;
      const tDone = fast ? 470 : 750;

      // Trigger Cybernetic AI Scan Sequence
      isScanningInProgress = true;
      if (demoSubmitBtn) {
        demoSubmitBtn.disabled = true;
        demoSubmitBtn.innerHTML = '<span class="ai-pulse-dot" style="display:inline-block;margin-right:6px"></span> Gia Sư AI đang phân tích câu sai...';
      }
      if (demoCardMain) {
        demoCardMain.classList.remove('is-scanning');
        void demoCardMain.offsetWidth;
        demoCardMain.classList.add('is-scanning');
      }
      if (demoAiIdle) demoAiIdle.hidden = true;
      if (demoAiResult) demoAiResult.hidden = true;
      if (demoAiScanning) demoAiScanning.hidden = false;

      if (scanStep1) scanStep1.className = 'ai-scan-step is-active';
      if (scanStep2) scanStep2.className = 'ai-scan-step';
      if (scanStep3) scanStep3.className = 'ai-scan-step';

      simTimers.push(
        setTimeout(() => {
          if (scanStep1) scanStep1.className = 'ai-scan-step is-done';
          if (scanStep2) scanStep2.className = 'ai-scan-step is-active';
        }, t1),
        setTimeout(() => {
          if (scanStep2) scanStep2.className = 'ai-scan-step is-done';
          if (scanStep3) scanStep3.className = 'ai-scan-step is-active';
        }, t2),
        setTimeout(() => {
          if (scanStep3) scanStep3.className = 'ai-scan-step is-done';
        }, t3),
        setTimeout(() => {
          finalizeGrading(q, rightCount, score);
        }, tDone)
      );
    };

    // Auto-simulation: giả lập học sinh chọn đáp án (sai ở ý b) -> AI chấm và gợi ý sửa sai 1:1
    let hasAutoSimulated = false;
    const runAutoDemoSimulation = (force = false) => {
      if (!force && (hasAutoSimulated || hasUserInteracted)) return;
      hasAutoSimulated = true;
      clearSimTimers();

      const q = QUESTIONS[activeSubj];
      if (!q) return;

      isGraded = false;
      userChoices = [null, null, null, null];
      resetAiPanelOnly();
      renderQuestion();

      if (demoScorePill) {
        demoScorePill.textContent = '🤖 Đang giả lập học sinh làm bài...';
      }

      // Học sinh chọn: a=Đúng (Đúng), b=Đúng (SAI!), c=Đúng (Đúng), d=Sai (Đúng)
      const simPicks = [q.items[0].ans, !q.items[1].ans, q.items[2].ans, q.items[3].ans];

      simPicks.forEach((choiceVal, idx) => {
        simTimers.push(
          setTimeout(() => {
            if (hasUserInteracted && !force) return;
            userChoices[idx] = choiceVal;
            renderQuestion(idx);
          }, 150 + idx * 230)
        );
      });

      simTimers.push(
        setTimeout(() => {
          if (hasUserInteracted && !force) return;
          gradeCurrentQuestion({ fastSim: true });
        }, 1140)
      );
    };

    window.__triggerDemoSimulation = runAutoDemoSimulation;

    if (demoSection && 'IntersectionObserver' in window) {
      const demoObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !hasAutoSimulated && !hasUserInteracted) {
              runAutoDemoSimulation(false);
            }
          });
        },
        { threshold: 0.35 }
      );
      demoObs.observe(demoSection);
      addCleanup(() => demoObs.disconnect());
    }

    demoTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const subj = tab.getAttribute('data-demo-subj');
        if (!subj || !QUESTIONS[subj]) return;
        hasUserInteracted = true;
        clearSimTimers();
        activeSubj = subj;
        userChoices = [null, null, null, null];
        isGraded = false;
        demoTabs.forEach((t) => t.classList.toggle('is-active', t === tab));
        resetAiPanelOnly();
        renderQuestion();
      });
    });

    demoSubmitBtn.addEventListener('click', () => {
      hasUserInteracted = true;
      clearSimTimers();
      gradeCurrentQuestion();
    });

    if (demoQuickFillBtn) {
      demoQuickFillBtn.addEventListener('click', () => {
        hasUserInteracted = true;
        clearSimTimers();
        const q = QUESTIONS[activeSubj];
        if (!q) return;
        // Điền nhanh có 1 câu sai (ý b) để trải nghiệm Gia Sư AI gợi ý sửa sai
        userChoices = [q.items[0].ans, !q.items[1].ans, q.items[2].ans, q.items[3].ans];
        gradeCurrentQuestion({ fastSim: true });
      });
    }

    if (demoResetBtn) {
      demoResetBtn.addEventListener('click', () => {
        hasUserInteracted = true;
        clearSimTimers();
        userChoices = [null, null, null, null];
        isGraded = false;
        resetAiPanelOnly();
        renderQuestion();
      });
    }

    renderQuestion();
  }

  function initFaqAccordion() {
    const items = document.querySelectorAll('#faqAccordion .faq-item');
    if (!items.length) return;

    items.forEach((item) => {
      const trigger = item.querySelector('.faq-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        items.forEach((other) => {
          const otherBtn = other.querySelector('.faq-trigger');
          const openState = other === item ? willOpen : false;
          other.classList.toggle('is-open', openState);
          if (otherBtn) otherBtn.setAttribute('aria-expanded', openState ? 'true' : 'false');
        });
      });
    });
  }

  function initScrollProgressBar() {
    const progressWrap = document.getElementById('scrollProgressWrap');
    const progressFill = document.getElementById('scrollProgressFill');
    if (!progressWrap || !progressFill) return;

    let cachedDocHeight = 1;
    let rafPending = false;
    let lastActive = null;

    const recalcDocHeight = () => {
      cachedDocHeight = Math.max(
        1,
        Math.max(
          document.body ? document.body.scrollHeight : 0,
          document.documentElement ? document.documentElement.scrollHeight : 0
        ) - window.innerHeight
      );
    };

    const renderProgress = () => {
      rafPending = false;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const pct = Math.max(0, Math.min(100, (scrollTop / cachedDocHeight) * 100));
      progressFill.style.width = `${pct.toFixed(2)}%`;
      const isActive = scrollTop > 12;
      if (isActive !== lastActive) {
        lastActive = isActive;
        progressWrap.classList.toggle('is-active', isActive);
      }
    };

    const onScrollProgress = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(renderProgress);
      }
    };

    const onResizeProgress = () => {
      recalcDocHeight();
      onScrollProgress();
    };

    recalcDocHeight();
    renderProgress();
    setTimeout(recalcDocHeight, 600);
    window.addEventListener('scroll', onScrollProgress, { passive: true });
    window.addEventListener('resize', onResizeProgress, { passive: true });
  }

  function initContactSection() {
    const contactForm = document.getElementById('contactForm');
    const contactName = document.getElementById('contactName');
    const contactMethod = document.getElementById('contactMethod');
    const contactMessage = document.getElementById('contactMessage');
    const contactSubmitBtn = document.getElementById('contactSubmitBtn');
    const topicChips = document.querySelectorAll('#contactTopics .topic-chip');

    if (!contactForm) return;

    let selectedTopic = 'Hỗ trợ OTP / Tài khoản';
    const placeholders = {
      'Hỗ trợ OTP / Tài khoản':
        'Mô tả số điện thoại hoặc email bạn dùng đăng nhập và vấn đề đang gặp phải...',
      'Báo lỗi câu Toán – Tin':
        'Nhập tên đề / khối lớp và câu hỏi Toán hoặc đoạn code Tin học bạn muốn báo kiểm tra...',
      'Tư vấn Gói thành viên':
        'Bạn cần tư vấn thêm về Gói Bứt Phá (50k), Thủ Khoa VIP (100k) hay thanh toán VietQR?'
    };

    topicChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedTopic = chip.getAttribute('data-topic') || 'Hỗ trợ chung';
        topicChips.forEach((c) => c.classList.toggle('is-active', c === chip));
        if (contactMessage && placeholders[selectedTopic]) {
          contactMessage.placeholder = placeholders[selectedTopic];
        }
      });
    });

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameVal = contactName ? contactName.value.trim() : '';
      const methodVal = contactMethod ? contactMethod.value.trim() : '';
      const msgVal = contactMessage ? contactMessage.value.trim() : '';

      if (!nameVal || !methodVal || !msgVal) {
        showAppToast('Vui lòng điền đầy đủ Họ tên, SĐT/Email và Nội dung cần hỗ trợ.');
        return;
      }

      if (contactSubmitBtn) {
        contactSubmitBtn.textContent = 'Đã gửi tin nhắn thành công ✓';
        setTimeout(() => {
          contactSubmitBtn.textContent = 'Gửi tin nhắn tới Schoolify →';
        }, 3200);
      }

      contactForm.reset();
      showAppToast(
        `Cảm ơn ${nameVal}! Yêu cầu "${selectedTopic}" đã được ghi nhận — Schoolify sẽ phản hồi qua ${methodVal} sớm nhất.`
      );
    });
  }

  function initBackToTop() {
    const backBtn = document.getElementById('backToTopBtn');
    if (!backBtn || !backBtn.parentNode) return;

    // ---- Dock: nhóm các nút nổi, neo ngay phía TRÊN robot chat ----
    const dock = document.createElement('div');
    dock.className = 'scroll-dock';
    dock.id = 'scrollDock';
    backBtn.parentNode.insertBefore(dock, backBtn);
    dock.appendChild(backBtn);

    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = 'auto-scroll-btn';
    autoBtn.id = 'autoScrollBtn';
    autoBtn.setAttribute('aria-pressed', 'false');
    autoBtn.setAttribute('aria-label', 'Bật chế độ tự lướt xuống từng phần');
    autoBtn.title = 'Tự lướt xuống từng phần';
    autoBtn.innerHTML =
      '<svg class="auto-scroll-btn__icon auto-scroll-btn__icon--play" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 6 5 5 5-5"/><path d="m7 13 5 5 5-5"/></svg>' +
      '<svg class="auto-scroll-btn__icon auto-scroll-btn__icon--pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
    dock.appendChild(autoBtn);

    const checkChatState = () => {
      const chatOpen = document.querySelector('[data-chat-open]');
      dock.classList.toggle('is-chat-open', Boolean(chatOpen));
      if (chatOpen && autoActive) stopAuto(false, true);
    };

    let lastBackVisible = null;
    const onScroll = () => {
      const vis = window.scrollY > 560;
      if (vis !== lastBackVisible) {
        lastBackVisible = vis;
        backBtn.classList.toggle('is-visible', vis);
      }
    };

    let autoActive = false;
    let autoRaf = 0;
    let autoFinishTimer = 0;

    const getScrollY = () => window.scrollY || document.documentElement.scrollTop || 0;

    // Crucial: Force instant scroll update per rAF frame so CSS scroll-behavior: smooth NEVER cancels/freezes auto-scroll
    const setInstantScrollY = (val) => {
      const top = Math.max(0, val);
      try {
        window.scrollTo({ top, left: 0, behavior: 'instant' });
      } catch (e) {
        window.scrollTo(0, top);
      }
    };

    const buildTourMap = () => {
      const y = getScrollY();
      const vh = window.innerHeight || 900;
      const isMobile = window.innerWidth < 768;

      // 1. Tọa độ section #chuyen-dich (Pinned Origami Glider Wipe & 9-Plane Squadron)
      let cdTop = vh;
      let pinDist = isMobile ? vh * 0.85 : vh * 2.5;
      const chuyenDich = document.getElementById('chuyen-dich');
      if (chuyenDich) {
        const cdRect = chuyenDich.getBoundingClientRect();
        cdTop = Math.max(0, cdRect.top + y);
        pinDist =
          chuyenDich.offsetHeight > vh
            ? chuyenDich.offsetHeight - vh
            : isMobile
              ? vh * 0.85
              : vh * 2.5;
      }
      const cdEnd = cdTop + pinDist;

      // 2. Điểm dừng cuối cùng: căn giữa .closing-cta__box trên màn hình (KHÔNG cuộn xuống Footer)
      let ctaTargetY = Math.max(0, document.documentElement.scrollHeight - vh * 1.5);
      const closingCta = document.querySelector('section.closing-cta');
      if (closingCta) {
        const box = closingCta.querySelector('.closing-cta__box') || closingCta;
        const r = box.getBoundingClientRect();
        ctaTargetY = Math.max(
          0,
          Math.round(r.top + y - Math.max(0, (vh - r.height) / 2))
        );
      }

      // 3. Các điểm dừng tạm (Dwell Stops): Mở đầu 4 trụ cột, 4 trụ cột công nghệ, #tac-dong 3 đĩa tròn & Phòng thí nghiệm Gia Sư AI
      const dwellStops = [];
      const oriSection = document.getElementById('cong-nghe');
      const oriBarPx = oriSection ? parseFloat(getComputedStyle(oriSection).getPropertyValue('--ori-bar')) || 80 : 80;
      const oriFoldPx = oriSection ? parseFloat(getComputedStyle(oriSection).getPropertyValue('--ori-fold')) || 300 : 300;
      let oriIntroY = 0;
      const oriIntroEl = document.querySelector('#cong-nghe .ori-pillar.ori-intro');
      if (oriIntroEl) {
        const ir = oriIntroEl.getBoundingClientRect();
        const introStopY = Math.round(ir.top + y - oriBarPx + 50);
        if (introStopY > cdEnd + 20 && introStopY < ctaTargetY - 180) {
          oriIntroY = introStopY;
          dwellStops.push({
            targetY: introStopY,
            dwellMs: 2450,
            brakeDist: 280,
            visited: false,
            onArrive: () => {
              if (typeof window.__triggerOriIntroDwell === 'function') {
                window.__triggerOriIntroDwell();
              }
            }
          });
        }
      }
      const pillarEls = document.querySelectorAll('#cong-nghe .ori-pillar[data-sheet]');
      pillarEls.forEach((el) => {
        const r = el.getBoundingClientRect();
        const stopY = Math.round(r.top + y - oriBarPx + oriFoldPx * 0.85);
        if (stopY > cdEnd + 20 && stopY < ctaTargetY - 180) {
          dwellStops.push({
            targetY: stopY,
            dwellMs: isMobile ? 1600 : 2100,
            visited: false
          });
        }
      });

      const impactEl = document.getElementById('tac-dong');
      if (impactEl) {
        const r = impactEl.getBoundingClientRect();
        const stopY = Math.round(r.top + y + Math.max(0, (r.height - vh) * (isMobile ? 0.2 : 0.35)));
        if (stopY > cdEnd + 60 && stopY < ctaTargetY - 180) {
          dwellStops.push({
            targetY: stopY,
            dwellMs: isMobile ? 1600 : 2200,
            visited: false,
            onArrive: () => {
              if (typeof window.__triggerImpactSection === 'function') {
                window.__triggerImpactSection();
              }
            }
          });
        }
      }

      const demoEl = document.getElementById('demoCardMain');
      if (demoEl) {
        const r = demoEl.getBoundingClientRect();
        const stopY = Math.round(
          r.top + y - Math.max(70, (vh - Math.min(r.height, vh * 0.8)) * 0.45)
        );
        if (stopY > cdEnd + 80 && stopY < ctaTargetY - 180) {
          dwellStops.push({
            targetY: stopY,
            dwellMs: isMobile ? 2000 : 2700,
            visited: false,
            onArrive: () => {
              if (typeof window.__triggerDemoSimulation === 'function') {
                window.__triggerDemoSimulation(true);
              }
            }
          });
        }
      }

      // 4. Các điểm tiêu cự nội dung còn lại để tự động giảm tốc nhẹ
      const focalSelectors = [
        '#kho-de #catalogCardsGrid',
        '#bang-vang',
        '#goi-dang-ky',
        '#hoi-dap #faqAccordion',
        '#lien-he .contact-layout'
      ];

      const focalPoints = [];
      focalSelectors.forEach((sel) => {
        const el = document.querySelector(sel);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const centerScrollY = r.top + y - Math.max(60, (vh - Math.min(r.height, vh * 0.78)) * 0.45);
        if (centerScrollY > cdEnd + 80 && centerScrollY < ctaTargetY - 240) {
          focalPoints.push({
            targetY: centerScrollY,
            radius: 200,
            minSpeed: isMobile ? 175 : 155
          });
        }
      });

      return { cdTop, pinDist, cdEnd, oriIntroY, ctaTargetY, dwellStops, focalPoints, isMobile };
    };

    const setAutoUi = (on) => {
      autoBtn.classList.toggle('is-active', on);
      autoBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      autoBtn.setAttribute(
        'aria-label',
        on ? 'Dừng tự lướt' : 'Bật chế độ tự lướt xuống từng phần'
      );
      autoBtn.title = on ? 'Dừng tự lướt' : 'Tự lướt xuống từng phần';
    };

    function stopAuto(finished, silent) {
      if (!autoActive) return;
      autoActive = false;
      cancelAnimationFrame(autoRaf);
      clearTimeout(autoFinishTimer);
      autoRaf = 0;
      autoFinishTimer = 0;
      document.documentElement.removeAttribute('data-auto-scrolling');
      setAutoUi(false);

      if (lenisInstance) {
        try {
          if (typeof lenisInstance.start === 'function') lenisInstance.start();
          lenisInstance.scrollTo(getScrollY(), { immediate: true, force: true });
        } catch (e) {}
      }

      checkChatState();
      if (!silent) {
        showAppToast(finished ? 'Đã lướt tới cuối trang.' : 'Đã dừng tự lướt.');
      }
    }

    const startAuto = () => {
      if (autoActive) return;

      document.documentElement.setAttribute('data-auto-scrolling', 'true');
      document.documentElement.style.scrollBehavior = 'auto';

      if (lenisInstance && typeof lenisInstance.stop === 'function') {
        try {
          lenisInstance.stop();
        } catch (e) {}
      }

      let tour = buildTourMap();
      let curY = getScrollY();

      if (curY >= tour.ctaTargetY - 45) {
        curY = 0;
        setInstantScrollY(0);
        if (window.ScrollTrigger) window.ScrollTrigger.update();
        tour = buildTourMap();
      } else {
        // Đánh dấu những điểm dwell đã đi qua trước vị trí hiện tại
        tour.dwellStops.forEach((ds) => {
          if (ds.targetY < curY - 20) ds.visited = true;
        });
      }

      autoActive = true;
      setAutoUi(true);
      showAppToast('Tự lướt đã bật — chạm hoặc cuộn để dừng.');

      let currentSpeed = 210;
      let lastNow = performance.now();
      let pauseUntil = 0;

      const tick = (now) => {
        if (!autoActive) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;

        // Đang trong thời gian dừng tại mỗi Trụ cột công nghệ hoặc Phòng thí nghiệm AI
        if (now < pauseUntil) {
          currentSpeed = 0;
          autoRaf = requestAnimationFrame(tick);
          return;
        }

        const rem = tour.ctaTargetY - curY;
        if (rem <= 1.2) {
          setInstantScrollY(tour.ctaTargetY);
          if (window.ScrollTrigger) window.ScrollTrigger.update();
          autoFinishTimer = setTimeout(() => {
            if (autoActive) stopAuto(true);
          }, 900);
          return;
        }

        // Kiểm tra điểm dừng tiếp theo (4 trụ cột công nghệ, #tac-dong & #dung-thu)
        let nextDwell = null;
        for (let i = 0; i < tour.dwellStops.length; i++) {
          if (!tour.dwellStops[i].visited) {
            nextDwell = tour.dwellStops[i];
            break;
          }
        }

        let targetSpeed = tour.isMobile ? 420 : 520;
        let speedBlend = 9.0;
        const stopBrakeDist = nextDwell ? (nextDwell.brakeDist || 220) : 220;

        if (nextDwell && nextDwell.targetY - curY <= stopBrakeDist) {
          const distToStop = nextDwell.targetY - curY;
          if (distToStop <= 3.5) {
            // Chạm đúng điểm dừng: khóa vị trí, kích hoạt animation thanh tiến trình / gõ chữ và dừng
            curY = nextDwell.targetY;
            nextDwell.visited = true;
            currentSpeed = 0;
            pauseUntil = now + nextDwell.dwellMs;
            setInstantScrollY(curY);
            if (window.ScrollTrigger) window.ScrollTrigger.update();
            if (typeof nextDwell.onArrive === 'function') nextDwell.onArrive();
            autoRaf = requestAnimationFrame(tick);
            return;
          }
          // Giảm tốc êm ái khi tiến vào điểm dừng
          const isOriIntroStop = Boolean(tour.oriIntroY && Math.abs(nextDwell.targetY - tour.oriIntroY) < 4);
          if (isOriIntroStop) speedBlend = 15.0;
          targetSpeed = Math.max(50, distToStop * (isOriIntroStop ? 2.4 : 2.1));
        } else if (rem < 420) {
          targetSpeed = Math.max(42, rem * 1.28);
        } else if (curY >= tour.cdTop - 30 && curY <= tour.cdEnd) {
          const pCD = Math.max(0, Math.min(1, (curY - tour.cdTop) / Math.max(1, tour.pinDist)));
          if (tour.isMobile) {
            targetSpeed = pCD >= 0.78 ? 780 : 250;
            if (pCD >= 0.78) speedBlend = 13.0;
          } else {
            // Điều tốc chuyên biệt trong section #chuyen-dich trên desktop
            if (pCD < 0.04) {
              targetSpeed = 440;
            } else if (pCD < 0.16) {
              targetSpeed = 720;
            } else if (pCD < 0.50) {
              targetSpeed = Math.max(180, Math.round((0.34 * tour.pinDist) / 2.85));
            } else if (pCD < 0.57) {
              targetSpeed = 380;
            } else if (pCD < 0.78) {
              targetSpeed = Math.max(150, Math.round((0.21 * tour.pinDist) / 2.65));
            } else {
              targetSpeed = 960;
              speedBlend = 14.0;
            }
          }
        } else if (tour.oriIntroY && curY > tour.cdEnd && curY < tour.oriIntroY - stopBrakeDist) {
          targetSpeed = tour.isMobile ? 1350 : 1950;
          speedBlend = 15.5;
        } else {
          for (let i = 0; i < tour.focalPoints.length; i++) {
            const fp = tour.focalPoints[i];
            const dist = Math.abs(curY - fp.targetY);
            if (dist < fp.radius) {
              const blend = 0.5 * (1 - Math.cos(Math.PI * (dist / fp.radius)));
              const s = fp.minSpeed + (targetSpeed - fp.minSpeed) * blend;
              if (s < targetSpeed) targetSpeed = s;
            }
          }
        }

        currentSpeed += (targetSpeed - currentSpeed) * (1 - Math.exp(-speedBlend * dt));
        curY = Math.min(tour.ctaTargetY, curY + currentSpeed * dt);

        setInstantScrollY(curY);
        if (window.ScrollTrigger) window.ScrollTrigger.update();

        autoRaf = requestAnimationFrame(tick);
      };

      autoRaf = requestAnimationFrame(tick);
    };

    const heroPlane = document.getElementById('heroShipRig');
    const onHeroPlaneClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (autoActive) stopAuto(false);
      else startAuto();
    };
    const onHeroPlaneKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (autoActive) stopAuto(false);
        else startAuto();
      }
    };
    if (heroPlane) {
      heroPlane.addEventListener('click', onHeroPlaneClick);
      heroPlane.addEventListener('keydown', onHeroPlaneKey);
    }

    autoBtn.addEventListener('click', () => {
      if (autoActive) stopAuto(false);
      else startAuto();
    });

    const onUserInput = (e) => {
      if (!autoActive) return;
      if (e && e.target && e.target.nodeType === 1) {
        if (dock.contains(e.target)) return;
        if (heroPlane && heroPlane.contains(e.target)) return;
      }
      stopAuto(false);
    };
    const onKeyInput = (e) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
        onUserInput(e);
      }
    };

    backBtn.addEventListener('click', () => {
      stopAuto(false, true);
      if (lenisInstance) {
        lenisInstance.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    window.addEventListener('wheel', onUserInput, { passive: true });
    window.addEventListener('touchstart', onUserInput, { passive: true });
    window.addEventListener('pointerdown', onUserInput, { passive: true });
    window.addEventListener('keydown', onKeyInput);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', checkChatState, { passive: true });
    const dockTimer = setInterval(() => {
      if (!autoActive) checkChatState();
    }, 500);

    onScroll();
    checkChatState();

    addCleanup(() => {
      stopAuto(false, true);
      clearInterval(dockTimer);
      if (heroPlane) {
        heroPlane.removeEventListener('click', onHeroPlaneClick);
        heroPlane.removeEventListener('keydown', onHeroPlaneKey);
      }
      window.removeEventListener('wheel', onUserInput);
      window.removeEventListener('touchstart', onUserInput);
      window.removeEventListener('pointerdown', onUserInput);
      window.removeEventListener('keydown', onKeyInput);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', checkChatState);
      if (dock.parentNode) dock.parentNode.removeChild(dock);
    });
  }

  function initImpactIsoInteractions() {
    const impactSky = document.getElementById('tac-dong');
    const ctaSquare = impactSky ? impactSky.querySelector('.bento-cta-square, .impact-portal-pill') : null;
    const stats = impactSky ? impactSky.querySelectorAll('.impact-stat, .impact-dial') : [];
    const isoStage = document.getElementById('isoStage');
    const isoSvg = impactSky ? impactSky.querySelector('.iso-glider-svg') : null;
    const expressRunner = document.getElementById('isoExpressRunner');
    if (!impactSky) return;

    // Hovering ANY stat card or the CTA square triggers the plane's afterburners!
    const triggerElements = [...stats, ctaSquare].filter(Boolean);
    triggerElements.forEach((el) => {
      el.addEventListener('pointerenter', () => impactSky.classList.add('is-boosted'));
      el.addEventListener('pointerleave', () => impactSky.classList.remove('is-boosted'));
    });

    let boostTimer = null;
    if (isoStage) {
      isoStage.addEventListener('click', () => {
        impactSky.classList.add('is-boosted');
        if (expressRunner && !prefersReducedMotion) {
          expressRunner.style.animation = 'none';
          void expressRunner.offsetWidth;
          expressRunner.style.animation = '';
        }
        clearTimeout(boostTimer);
        boostTimer = setTimeout(() => {
          impactSky.classList.remove('is-boosted');
        }, 1600);
      });
    }

    if (prefersReducedMotion || !isoSvg) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    isoSvg.style.transition = 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)';

    let rafPending = false;
    let mx = 0;
    let my = 0;
    let impactRect = null;

    const updateImpactRect = () => {
      if (impactSky) impactRect = impactSky.getBoundingClientRect();
    };
    window.addEventListener('resize', updateImpactRect, { passive: true });
    addCleanup(() => window.removeEventListener('resize', updateImpactRect));

    impactSky.addEventListener('pointerenter', updateImpactRect, { passive: true });

    impactSky.addEventListener(
      'pointermove',
      (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (rafPending) return;
        rafPending = true;

        requestAnimationFrame(() => {
          rafPending = false;
          if (!impactRect) updateImpactRect();
          const r = impactRect || { left: 0, top: 0, width: window.innerWidth, height: 400 };
          const nx = (mx - r.left) / (r.width || 1) - 0.5;
          const ny = (my - r.top) / (r.height || 1) - 0.5;
          const rotY = nx * 14;
          const rotX = -ny * 10;
          const shiftX = nx * 28;
          const shiftY = ny * 18;
          isoSvg.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
        });
      },
      { passive: true }
    );

    impactSky.addEventListener(
      'pointerleave',
      () => {
        isoSvg.style.transform = 'translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg)';
      },
      { passive: true }
    );
  }

  function initTechCardInteractions() {
    if (prefersReducedMotion || isLowEndDevice) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    document.querySelectorAll('.tilt-card').forEach((card) => {
      let rafPending = false;
      let lastX = 0;
      let lastY = 0;
      let cardRect = null;

      const getLiftY = () => {
        if (window.innerWidth >= 960 && card.classList.contains('podium-card--1')) return -16;
        if (window.innerWidth >= 920 && card.classList.contains('c-card--featured')) return -12;
        return -6;
      };

      card.addEventListener(
        'pointerenter',
        () => {
          card.classList.add('is-tilting');
          cardRect = card.getBoundingClientRect();
        },
        { passive: true }
      );

      card.addEventListener(
        'pointermove',
        (e) => {
          lastX = e.clientX;
          lastY = e.clientY;
          if (rafPending) return;
          rafPending = true;

          requestAnimationFrame(() => {
            rafPending = false;
            if (!card.classList.contains('is-tilting')) return;
            if (!cardRect) cardRect = card.getBoundingClientRect();
            const r = cardRect;
            const px = Math.max(0, Math.min(1, (lastX - r.left) / (r.width || 1)));
            const py = Math.max(0, Math.min(1, (lastY - r.top) / (r.height || 1)));

            const rotY = (px - 0.5) * 6.5;
            const rotX = (0.5 - py) * 5.5;
            const liftY = getLiftY();

            card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
            card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
            card.style.transform = `perspective(1050px) translate3d(0, ${liftY}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
          });
        },
        { passive: true }
      );

      card.addEventListener(
        'pointerleave',
        () => {
          card.classList.remove('is-tilting');
          cardRect = null;
          card.style.transform = '';
        },
        { passive: true }
      );
    });
  }

  function initMagneticButtons() {
    if (prefersReducedMotion || isLowEndDevice) return;
    document.querySelectorAll('.magnetic').forEach((btn) => {
      let rafPending = false;
      let lastX = 0;
      let lastY = 0;
      let btnRect = null;

      btn.addEventListener(
        'pointerenter',
        () => {
          btnRect = btn.getBoundingClientRect();
        },
        { passive: true }
      );

      btn.addEventListener(
        'pointermove',
        (e) => {
          lastX = e.clientX;
          lastY = e.clientY;
          if (rafPending) return;
          rafPending = true;

          requestAnimationFrame(() => {
            rafPending = false;
            if (!btnRect) btnRect = btn.getBoundingClientRect();
            const r = btnRect;
            const dx = (lastX - (r.left + r.width / 2)) * 0.18;
            const dy = (lastY - (r.top + r.height / 2)) * 0.22;
            btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
          });
        },
        { passive: true }
      );

      btn.addEventListener(
        'pointerleave',
        () => {
          btnRect = null;
          btn.style.transform = 'translate3d(0, 0, 0)';
        },
        { passive: true }
      );
    });
  }

  function initNewsFiltersAndSpotlight() {
    // CargoKite Cursor Spotlight Glow Tracking on Cards
    document.querySelectorAll('.news-card.ck-spotlight').forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
      });
    });

    // CargoKite News Category Filter Pills
    const filterBtns = document.querySelectorAll('.news-filter-btn[data-filter]');
    const newsCards = document.querySelectorAll('.news-card[data-cat]');

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const f = btn.getAttribute('data-filter');

        newsCards.forEach(card => {
          const cat = card.getAttribute('data-cat');
          if (f === 'all' || cat === f) {
            card.style.display = 'flex';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0) scale(1)';
          } else {
            card.style.display = 'none';
          }
        });
      });
    });
  }

  // =========================================================================
  // USER REVIEWS SECTION (#danh-gia) — Verified Post-Exam Testimonials
  // =========================================================================
  function initUserReviewsSection() {
    const section = document.getElementById('danh-gia');
    const avgScoreEl = document.getElementById('reviewsAvgScore');
    const avgStarsEl = document.getElementById('reviewsAvgStars');
    const totalCountEl = document.getElementById('reviewsTotalCount');
    const composerEl = document.getElementById('reviewsComposer');
    const gridEl = document.getElementById('reviewsGrid');

    if (!section || !composerEl || !gridEl) return;

    const esc = (str) =>
      String(str ?? '').replace(/[&<>"']/g, (ch) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
      );

    const getStoredAuth = () => {
      try {
        const raw = localStorage.getItem('schoolify-auth-storage');
        if (!raw) return { loggedIn: false, token: null };
        const parsed = JSON.parse(raw);
        const state = parsed?.state || {};
        return {
          loggedIn: Boolean(state.isAuthenticated && state.user?.id),
          token: typeof state.token === 'string' && state.token ? state.token : null,
        };
      } catch (_) {
        return { loggedIn: false, token: null };
      }
    };

    const initialsOf = (name) => {
      const parts = String(name || 'HV').trim().split(/\s+/);
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const renderStarsText = (n) => {
      const clamped = Math.min(5, Math.max(1, Math.round(Number(n) || 5)));
      return '★'.repeat(clamped) + '☆'.repeat(5 - clamped);
    };

    const renderSummary = (summary) => {
      const total = Number(summary?.totalReviews || 0);
      const avg = Number(summary?.averageRating || 0);
      if (avgScoreEl) avgScoreEl.textContent = total > 0 ? avg.toFixed(1) : '—';
      if (avgStarsEl) {
        avgStarsEl.textContent = total > 0 ? renderStarsText(Math.round(avg)) : '☆☆☆☆☆';
      }
      if (totalCountEl) {
        totalCountEl.textContent =
          total > 0 ? `${total} đánh giá xác thực` : 'Chưa có đánh giá nào';
      }
    };

    const renderReviewsGrid = (items) => {
      if (!Array.isArray(items) || items.length === 0) {
        gridEl.innerHTML =
          '<div class="reviews-empty-card">Chưa có đánh giá nào được gửi. Hãy là học viên đầu tiên hoàn thành bài thi chính thức (không tính Đánh giá năng lực) và chia sẻ cảm nhận!</div>';
        return;
      }

      gridEl.innerHTML = items
        .map((item) => {
          const stars = renderStarsText(item.rating);
          const scoreBadge =
            typeof item.verifiedExamScore === 'number'
              ? `<span class="review-card__score">${item.verifiedExamScore.toFixed(1)}đ</span>`
              : '';
          const examLine = item.verifiedExamTitle
            ? `<div class="review-card__exam" title="${esc(item.verifiedExamTitle)}">✓ Đã thi: ${esc(item.verifiedExamTitle)}</div>`
            : '';
          const metaParts = [item.gradeLevel, item.schoolName].filter(Boolean);
          const metaSub =
            metaParts.length > 0
              ? metaParts.join(' • ')
              : `Đã hoàn thành ${item.completedExamCount || 1} bài thi`;

          return `
            <article class="review-card">
              <div class="review-card__top">
                <span class="review-card__stars" aria-label="${Number(item.rating) || 5} trên 5 sao">${stars}</span>
                ${scoreBadge}
              </div>
              <p class="review-card__content">“${esc(item.content)}”</p>
              ${examLine}
              <div class="review-card__author">
                <div class="review-card__avatar">${esc(initialsOf(item.authorName))}</div>
                <div class="review-card__author-info">
                  <strong>${esc(item.authorName || 'Học viên Schoolify')}</strong>
                  <span>${esc(metaSub)}</span>
                </div>
              </div>
            </article>
          `;
        })
        .join('');
    };

    const renderComposer = (eligibility) => {
      const auth = getStoredAuth();

      if (!eligibility && !auth.loggedIn) {
        composerEl.innerHTML = `
          <div class="reviews-gate">
            <div class="reviews-gate__text">
              <span class="reviews-gate__badge">Điều kiện đánh giá</span>
              <p>Đăng nhập và hoàn thành ít nhất 1 bài thi chính thức (không tính Đánh giá năng lực) để viết đánh giá.</p>
            </div>
            <div class="reviews-gate__actions">
              <a href="/login?redirect=%2F%23danh-gia" class="cta-solid reviews-btn">Đăng nhập để kiểm tra</a>
              <a href="/luyen-thi" class="reviews-link-btn">Vào luyện thi →</a>
            </div>
          </div>
        `;
        return;
      }

      if (!eligibility || !eligibility.eligible) {
        const diagOnly = Boolean(eligibility?.diagnosticOnly);
        const badgeText = diagOnly
          ? 'Mới hoàn thành Đánh giá năng lực'
          : 'Chưa mở khóa đánh giá';
        const descText = diagOnly
          ? 'Bài Đánh giá năng lực không được tính vào điều kiện đánh giá. Hãy hoàn thành ít nhất 1 bài thi luyện tập hoặc thi thử để gửi đánh giá tại đây.'
          : 'Bạn cần hoàn thành ít nhất 1 bài thi chính thức (không tính bài Đánh giá năng lực) để mở khóa quyền viết đánh giá.';

        composerEl.innerHTML = `
          <div class="reviews-gate">
            <div class="reviews-gate__text">
              <span class="reviews-gate__badge is-warn">${badgeText}</span>
              <p>${descText}</p>
            </div>
            <div class="reviews-gate__actions">
              <a href="/luyen-thi" class="cta-solid reviews-btn">Làm bài thi ngay →</a>
            </div>
          </div>
        `;
        return;
      }

      const existing = eligibility.existingReview;
      let selectedRating = existing ? Number(existing.rating) || 5 : 5;
      const latestTitle = eligibility.latestExam?.examTitle || 'Bài thi Schoolify';

      composerEl.innerHTML = `
        <form class="reviews-form" id="homepageReviewForm">
          <div class="reviews-form__top">
            <span class="reviews-verified-pill">
              ✓ Đủ điều kiện • Đã hoàn thành ${Number(eligibility.completedExamCount || 1)} bài thi (gần nhất: ${esc(latestTitle)})
            </span>
            <div class="reviews-star-picker" role="radiogroup" aria-label="Chọn số sao đánh giá">
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) =>
                    `<button type="button" class="reviews-star-btn ${n <= selectedRating ? 'is-active' : ''}" data-star="${n}" aria-label="${n} sao">★</button>`
                )
                .join('')}
            </div>
          </div>
          <textarea
            id="homepageReviewContent"
            class="reviews-textarea"
            maxlength="800"
            placeholder="Chia sẻ trải nghiệm làm đề thi, ma trận 2025 hoặc lời giải Gia Sư AI của bạn (tối thiểu 10 ký tự)..."
            required
          >${esc(existing?.content || '')}</textarea>
          <div class="reviews-form__foot">
            <small>${existing ? 'Bạn đã gửi đánh giá trước đó — có thể chỉnh sửa và cập nhật lại bất kỳ lúc nào.' : 'Đánh giá sẽ hiển thị công khai kèm tên đề thi bạn đã hoàn thành.'}</small>
            <button type="submit" class="cta-solid reviews-btn" id="homepageReviewSubmitBtn">
              ${existing ? 'Cập nhật đánh giá ✓' : 'Gửi đánh giá của bạn →'}
            </button>
          </div>
        </form>
      `;

      const starBtns = Array.from(composerEl.querySelectorAll('.reviews-star-btn'));
      const paintStars = (val) => {
        starBtns.forEach((b) => {
          const n = Number(b.getAttribute('data-star'));
          b.classList.toggle('is-active', n <= val);
        });
      };
      starBtns.forEach((b) => {
        b.addEventListener('click', () => {
          selectedRating = Number(b.getAttribute('data-star')) || 5;
          paintStars(selectedRating);
        });
      });

      const form = document.getElementById('homepageReviewForm');
      const textarea = document.getElementById('homepageReviewContent');
      const submitBtn = document.getElementById('homepageReviewSubmitBtn');

      if (form && textarea) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const contentVal = textarea.value.trim();
          if (contentVal.length < 10) {
            showAppToast('Vui lòng nhập nội dung đánh giá tối thiểu 10 ký tự.');
            return;
          }
          const latestAuth = getStoredAuth();
          if (submitBtn) submitBtn.disabled = true;
          try {
            const res = await fetch('/api/v1/reviews', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(latestAuth.token ? { Authorization: `Bearer ${latestAuth.token}` } : {}),
              },
              credentials: 'include',
              body: JSON.stringify({ rating: selectedRating, content: contentVal }),
            });
            const json = await res.json().catch(() => null);
            if (!res.ok || !json?.success) {
              showAppToast(json?.message || 'Không thể gửi đánh giá lúc này.');
              return;
            }
            showAppToast(
              existing
                ? 'Đã cập nhật đánh giá của bạn!'
                : 'Cảm ơn bạn! Đánh giá đã được đăng lên trang chủ.'
            );
            await loadReviews();
          } catch (_) {
            showAppToast('Không thể kết nối máy chủ để gửi đánh giá.');
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        });
      }
    };

    const loadReviews = async () => {
      const auth = getStoredAuth();
      try {
        const res = await fetch('/api/v1/reviews?limit=12', {
          method: 'GET',
          headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
          credentials: 'include',
          cache: 'no-store',
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success || !json?.data) {
          renderSummary({ totalReviews: 0, averageRating: 0 });
          renderReviewsGrid([]);
          renderComposer(null);
          return;
        }
        renderSummary(json.data.summary);
        renderReviewsGrid(json.data.items);
        renderComposer(json.data.myEligibility || null);
      } catch (_) {
        renderSummary({ totalReviews: 0, averageRating: 0 });
        renderReviewsGrid([]);
        renderComposer(null);
      }
    };

    loadReviews();

    const onStorageSync = (e) => {
      if (!e || e.key === 'schoolify-auth-storage') {
        loadReviews();
      }
    };
    window.addEventListener('storage', onStorageSync);
    addCleanup(() => window.removeEventListener('storage', onStorageSync));
  }

  // =========================================================================
  // BOOTSTRAP ALL MODULES
  // =========================================================================
  let bootstrapRetryCount = 0;

  function bootstrap() {
    if (typeof window !== 'undefined' && window.__schoolifyHomepageRunning) {
      return;
    }
    const rootEl = document.getElementById('schoolify-homepage-root');
    if (!rootEl) {
      return;
    }

    if ((typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') && bootstrapRetryCount < 30) {
      bootstrapRetryCount++;
      setTimeout(bootstrap, 40);
      return;
    }
    bootstrapRetryCount = 0;

    isHomepageActive = true;
    if (typeof window !== 'undefined') {
      window.__schoolifyHomepageRunning = true;
    }

    initThemeMode();
    initPreloader();
    initScrollProgressBar();
    initConstellationSkyCanvas();
    initSmoothScrollAndNav();
    initAuthAndWallet();
    initOrigamiChoreography();
    initOrigamiPolyhedra();
    initRevealsAndCounters();
    initInteractiveMiniDemo();
    initGradeCatalogTabs();
    initChampionshipPodium();
    initNewsFiltersAndSpotlight();
    initFaqAccordion();
    initContactSection();
    initUserReviewsSection();
    initBackToTop();
    initSubpageRoutePreview();
    initImpactIsoInteractions();
    initTechCardInteractions();
    initMagneticButtons();
  }

  if (typeof window !== 'undefined') {
    window.__initSchoolifyHomepage = bootstrap;
    window.__destroySchoolifyHomepage = destroyHomepage;
  }
  if (typeof document !== 'undefined' && document.getElementById('schoolify-homepage-root')) {
    bootstrap();
  }
})();
