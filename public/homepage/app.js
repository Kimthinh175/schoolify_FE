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

  // Shared passive scroll bus: consolidates all homepage scroll listeners into ONE
  // window listener + ONE rAF callback with a single shared window.scrollY read per frame.
  const scrollImmediateSubs = new Set();
  const scrollFrameSubs = new Set();
  let scrollBusRaf = 0;
  let scrollBusBound = false;

  const flushScrollBus = () => {
    scrollBusRaf = 0;
    if (!isHomepageActive) return;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    scrollFrameSubs.forEach((fn) => {
      try {
        fn(y);
      } catch (_) {}
    });
  };

  const onSharedWindowScroll = () => {
    if (!isHomepageActive) return;
    scrollImmediateSubs.forEach((fn) => {
      try {
        fn();
      } catch (_) {}
    });
    if (!scrollBusRaf && scrollFrameSubs.size > 0) {
      scrollBusRaf = requestAnimationFrame(flushScrollBus);
    }
  };

  const ensureScrollBus = () => {
    if (scrollBusBound) return;
    scrollBusBound = true;
    window.addEventListener('scroll', onSharedWindowScroll, { passive: true });
    addCleanup(() => {
      window.removeEventListener('scroll', onSharedWindowScroll);
      if (scrollBusRaf) {
        cancelAnimationFrame(scrollBusRaf);
        scrollBusRaf = 0;
      }
      scrollImmediateSubs.clear();
      scrollFrameSubs.clear();
      scrollBusBound = false;
    });
  };

  const subscribeScrollFrame = (fn) => {
    ensureScrollBus();
    scrollFrameSubs.add(fn);
    return () => scrollFrameSubs.delete(fn);
  };

  const subscribeScrollImmediate = (fn) => {
    ensureScrollBus();
    scrollImmediateSubs.add(fn);
    return () => scrollImmediateSubs.delete(fn);
  };

  // Defer offscreen DOM/layout mutations (e.g. async API renders & ResizeObservers)
  // while scrolling is active so cold-load fetches NEVER cause 130ms+ layout stalls mid-glide.
  const idleDeferredTasks = [];
  function runWhenNotScrolling(fn) {
    if (!isHomepageActive || typeof fn !== 'function') return;
    if (typeof window === 'undefined' || !window.__hpScrolling) {
      fn();
      return;
    }
    idleDeferredTasks.push(fn);
  }
  function flushIdleDeferredTasks() {
    if (!idleDeferredTasks.length) return;
    const tasks = idleDeferredTasks.splice(0, idleDeferredTasks.length);
    for (let i = 0; i < tasks.length; i++) {
      try {
        if (isHomepageActive) tasks[i]();
      } catch (_) {}
    }
  }

  function destroyHomepage() {
    if (!isHomepageActive && !(typeof window !== 'undefined' && window.__schoolifyHomepageRunning)) return;
    isHomepageActive = false;
    idleDeferredTasks.length = 0;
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
      // Perf: cap backing-store density (full-hero canvas re-rasterised every frame)
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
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
      if (!isHeroVisible) return;
      isUserScrolling = true;
      if (scrollPauseTimer) clearTimeout(scrollPauseTimer);
      scrollPauseTimer = setTimeout(() => {
        isUserScrolling = false;
        if (isHeroVisible && !document.hidden && !window.__hpScrolling && !rafId && !prefersReducedMotion) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(render);
          activeCanvasRaf = rafId;
        }
      }, 500);
    };

    const unsubHeroPause = subscribeScrollImmediate(onScrollPause);
    addCleanup(() => {
      unsubHeroPause();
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

      // Perf: draw at most ~30fps (slow drifting stars look identical, halves GPU raster)
      if (now - lastTime < 31) {
        rafId = requestAnimationFrame(render);
        activeCanvasRaf = rafId;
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

      // 3) Dual Wingtip Luminous Contrail Ribbons Behind Origami Glider (cached vertical gradient -> zero per-frame GC)
      if (!contrailGrad || contrailGradY !== gliderTailY || contrailGradH !== height) {
        contrailGrad = ctx.createLinearGradient(0, gliderTailY, 0, height);
        contrailGrad.addColorStop(0, 'rgba(0, 212, 255, 0.62)');
        contrailGrad.addColorStop(0.5, 'rgba(0, 184, 221, 0.22)');
        contrailGrad.addColorStop(1, 'rgba(0, 184, 221, 0)');
        contrailGradY = gliderTailY;
        contrailGradH = height;
      }
      const sway = prefersReducedMotion ? 0 : Math.sin(now * 0.003) * 5;
      ctx.strokeStyle = contrailGrad;
      ctx.lineWidth = 2;
      const drawWingContrail = (startX, endSpread) => {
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

      // 4) Spawn & render streaming Stardust Wake (capped to 35 items, globalAlpha avoids per-frame rgba strings)
      if (!prefersReducedMotion && stardustTrail.length < 35 && Math.random() < 0.6) {
        spawnStardust(gliderCx, gliderTailY, wingHalf);
      }

      if (stardustTrail.length) {
        for (let i = stardustTrail.length - 1; i >= 0; i--) {
          const p = stardustTrail[i];
          p.life += dt;
          if (p.life >= p.maxLife || p.y > height + 24) {
            stardustTrail.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          ctx.globalAlpha = (1 - p.life / p.maxLife) * 0.65;
          ctx.fillStyle = p.color === '251, 191, 36' ? '#FBBF24' : '#00D4FF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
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

      if (!prefersReducedMotion && isHeroVisible && !document.hidden) {
        rafId = requestAnimationFrame(render);
        activeCanvasRaf = rafId;
      } else {
        rafId = null;
        activeCanvasRaf = null;
      }
    }

    let contrailGrad = null;
    let contrailGradY = -1;
    let contrailGradH = -1;

    const onHeroVisChange = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
        activeCanvasRaf = null;
      } else if (
        !document.hidden &&
        isHeroVisible &&
        !isUserScrolling &&
        !window.__hpScrolling &&
        !rafId &&
        !prefersReducedMotion
      ) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(render);
        activeCanvasRaf = rafId;
      }
    };
    document.addEventListener('visibilitychange', onHeroVisChange);

    let heroObserver = null;
    if ('IntersectionObserver' in window) {
      heroObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isHeroVisible = entry.isIntersecting;
            if (
              isHeroVisible &&
              !document.hidden &&
              !isUserScrolling &&
              !window.__hpScrolling &&
              !rafId &&
              !prefersReducedMotion
            ) {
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
      document.removeEventListener('visibilitychange', onHeroVisChange);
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

    // Use native GPU Compositor-Thread scrolling (locked 60/120/144Hz on Chromium/Edge/Safari)
    // instead of Lenis main-thread wheel hijacking, while GSAP ScrollTrigger scrub & Origami
    // lerp keep all scroll-driven choreography silky smooth without low-FPS judder.
    lenisInstance = null;

    if (siteHeader) {
      let headerThreshold = Math.max(240, window.innerHeight * 0.72);
      let lastHeaderScrolled = null;
      const updateHeaderState = (scrollYVal) => {
        const y = typeof scrollYVal === 'number' ? scrollYVal : (window.scrollY || 0);
        const isScrolled = y > headerThreshold;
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
      const unsubHeaderScroll = subscribeScrollFrame(updateHeaderState);
      window.addEventListener('resize', onHeaderResize, { passive: true });
      addCleanup(() => {
        unsubHeaderScroll();
        window.removeEventListener('resize', onHeaderResize);
      });
    }

    const setDrawer = (open) => {
      if (!menuDrawer) return;
      menuDrawer.classList.toggle('is-open', open);
      menuDrawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    };

    if (menuOpenBtn) menuOpenBtn.addEventListener('click', () => setDrawer(true));
    if (menuCloseBtn) menuCloseBtn.addEventListener('click', () => setDrawer(false));
    if (menuBackdrop) menuBackdrop.addEventListener('click', () => setDrawer(false));

    const onDrawerEscKey = (e) => {
      if (e.key === 'Escape') setDrawer(false);
    };
    window.addEventListener('keydown', onDrawerEscKey);
    addCleanup(() => window.removeEventListener('keydown', onDrawerEscKey));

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
    // Prevent catch-up lag spikes when returning to a long-backgrounded tab
    if (gsap.ticker && typeof gsap.ticker.lagSmoothing === 'function') {
      gsap.ticker.lagSmoothing(500, 33);
    }
    // Perf: skip callbacks of triggers that are jumped over during fast scrolls
    ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });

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

      const horizGliderSvg = horizGlider.querySelector('svg');
      let cachedVw = window.innerWidth || 1;
      let cachedShipW = horizGlider.offsetWidth || Math.min(1740, Math.max(980, cachedVw * 1.18));
      const refreshWipeMetrics = () => {
        cachedVw = window.innerWidth || 1;
        cachedShipW = horizGlider.offsetWidth || Math.min(1740, Math.max(980, cachedVw * 1.18));
      };
      const onWipeResize = () => {
        refreshWipeMetrics();
        cdWordCtrl.rebuildLines();
        swarmWordCtrl.rebuildLines();
      };
      window.addEventListener('resize', onWipeResize, { passive: true });
      addCleanup(() => window.removeEventListener('resize', onWipeResize));

      let lastBeforeClip = '';
      let lastAfterClip = '';
      const syncWipeMask = (p) => {
        const vw = cachedVw;
        const shipW = cachedShipW;

        let nextBefore = '';
        let nextAfter = '';
        if (p <= 0.001) {
          nextBefore = 'inset(0 0% 0 0)';
          nextAfter = 'inset(0 0 0 100%)';
        } else if (p >= 0.30) {
          nextBefore = 'inset(0 100% 0 0)';
          nextAfter = 'inset(0 0 0 0%)';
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

          nextBefore = `inset(0 ${eraseRightPct.toFixed(2)}% 0 0)`;
          nextAfter = `inset(0 0 0 ${revealLeftPct.toFixed(2)}%)`;
        }

        if (beforeLayer && nextBefore !== lastBeforeClip) {
          lastBeforeClip = nextBefore;
          beforeLayer.style.clipPath = nextBefore;
        }
        if (afterLayer && nextAfter !== lastAfterClip) {
          lastAfterClip = nextAfter;
          afterLayer.style.clipPath = nextAfter;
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

        if (!prefersReducedMotion && horizGliderSvg && p > 0 && p < 0.32) {
          const floatY = Math.sin(p * Math.PI * 4) * 5;
          horizGliderSvg.style.transform = `translate3d(0, ${floatY.toFixed(1)}px, 0)`;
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
        // Native CSS position: sticky on #paradigmPin pins on the GPU Compositor Thread (zero pin jitter)
        const tlFlight = gsap.timeline({
          onUpdate: () => {
            syncWipeMask(tlFlight.progress());
          },
          scrollTrigger: {
            trigger: flightSection,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.22,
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
      const charsPerTick = totalChars > 22 ? 2 : 1;
      const stepMs = Math.max(32, Math.floor((durationMs * charsPerTick) / Math.max(1, totalChars)));
      el._twDelay = setTimeout(() => {
        let idx = 0;
        el._twTimer = setInterval(() => {
          idx = Math.min(totalChars, idx + charsPerTick);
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
    if (isoGliderRig && !isoGliderRig.querySelector('.iso-sonic-ring-el')) {
      const ringEl = document.createElement('span');
      ringEl.className = 'iso-sonic-ring-el';
      ringEl.setAttribute('aria-hidden', 'true');
      isoGliderRig.appendChild(ringEl);
    }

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
              arc.style.transition = 'none';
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
              let lastValStr = countEl.textContent;
              const tickVal = (tNow) => {
                if (!impactSection._isImpactUnlocked) return;
                const p = Math.min(1, (tNow - startT) / dur);
                const eased = 1 - Math.pow(1 - p, 3);
                const nextStr = String(Math.round(targetNum * eased));
                if (nextStr !== lastValStr) {
                  lastValStr = nextStr;
                  countEl.textContent = nextStr;
                }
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
          fastScrollEnd: true,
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
    const swarmConvoy = document.getElementById('swarmConvoy');
    const impactSection = document.getElementById('tac-dong');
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
    const AI_BOT_NET = {"root":0,"order":[0,4,1,12,6,8,9,2,7,10,5,11,3,46,43,42,50,49,45,47,48,13,44,41,51,57,56,54,58,59,60,61,63,14,55,62,64,15,18,53,17,52,24,16,25,28,27,20,29,21,26,23,36,30,22,32,19,40,39,38,37,35,34,31,33],"maxDepth":11,"meta":{"faces":65,"edges":135,"verts":70},"faces":[{"poly":[[-0.64057,-0.49795],[-0.77425,-0.17522],[-0.77425,0.17522],[-0.64057,0.49795],[-0.31785,0.63162],[0.31785,0.63162],[0.64057,0.49795],[0.77425,0.17522],[0.77425,-0.17522],[0.64057,-0.49795],[0.31785,-0.63162],[-0.31785,-0.63162]],"c":[0.0,0.0],"parent":-1,"hinge":null,"fold":0.0,"valley":false,"depth":0,"rank":0,"tone":4,"role":"visor"},{"poly":[[-0.31785,-0.63162],[0.31785,-0.63162],[0.39,-0.91119],[-0.39,-0.91119]],"c":[0.0,-0.77141],"parent":0,"hinge":{"a":[-0.31785,-0.63162],"b":[0.31785,-0.63162],"d":[1.0,0.0,0]},"fold":-1.032294,"valley":false,"depth":1,"rank":1,"tone":0,"role":"rim_0"},{"poly":[[0.31785,-0.63162],[0.64057,-0.49795],[0.83512,-0.72962],[0.43914,-0.89364]],"c":[0.55817,-0.68821],"parent":0,"hinge":{"a":[0.31785,-0.63162],"b":[0.64057,-0.49795],"d":[0.92388,0.382683,0]},"fold":-0.982587,"valley":false,"depth":1,"rank":6,"tone":0,"role":"rim_1"},{"poly":[[0.64057,-0.49795],[0.77425,-0.17523],[1.06176,-0.26129],[0.89774,-0.65727]],"c":[0.84358,-0.39793],"parent":0,"hinge":{"a":[0.64057,-0.49795],"b":[0.77425,-0.17523],"d":[0.382683,0.92388,0]},"fold":-0.933745,"valley":false,"depth":1,"rank":11,"tone":1,"role":"rim_2"},{"poly":[[0.77425,-0.17522],[0.77425,0.17522],[1.07172,0.215],[1.07172,-0.215]],"c":[0.92298,0.0],"parent":0,"hinge":{"a":[0.77425,-0.17522],"b":[0.77425,0.17522],"d":[0.0,1.0,0]},"fold":-0.938725,"valley":false,"depth":1,"rank":0,"tone":1,"role":"rim_3"},{"poly":[[0.77425,0.17522],[0.64057,0.49795],[0.89774,0.65727],[1.06176,0.26129]],"c":[0.84358,0.39793],"parent":0,"hinge":{"a":[0.77425,0.17522],"b":[0.64057,0.49795],"d":[-0.382683,0.92388,0]},"fold":-0.933745,"valley":false,"depth":1,"rank":9,"tone":2,"role":"rim_4"},{"poly":[[0.64057,0.49795],[0.31785,0.63162],[0.43914,0.89364],[0.83512,0.72962]],"c":[0.55817,0.68821],"parent":0,"hinge":{"a":[0.64057,0.49795],"b":[0.31785,0.63162],"d":[-0.92388,0.382683,0]},"fold":-0.982587,"valley":false,"depth":1,"rank":3,"tone":2,"role":"rim_5"},{"poly":[[0.31785,0.63162],[-0.31785,0.63162],[-0.39,0.91119],[0.39,0.91119]],"c":[-0.0,0.77141],"parent":0,"hinge":{"a":[0.31785,0.63162],"b":[-0.31785,0.63162],"d":[-1.0,0.0,0]},"fold":-1.032294,"valley":false,"depth":1,"rank":7,"tone":2,"role":"rim_6"},{"poly":[[-0.31785,0.63162],[-0.64057,0.49795],[-0.83512,0.72962],[-0.43914,0.89364]],"c":[-0.55817,0.68821],"parent":0,"hinge":{"a":[-0.31785,0.63162],"b":[-0.64057,0.49795],"d":[-0.92388,-0.382683,0]},"fold":-0.982587,"valley":false,"depth":1,"rank":4,"tone":2,"role":"rim_7"},{"poly":[[-0.64057,0.49795],[-0.77425,0.17523],[-1.06176,0.26129],[-0.89774,0.65727]],"c":[-0.84358,0.39793],"parent":0,"hinge":{"a":[-0.64057,0.49795],"b":[-0.77425,0.17523],"d":[-0.382683,-0.92388,0]},"fold":-0.933745,"valley":false,"depth":1,"rank":5,"tone":2,"role":"rim_8"},{"poly":[[-0.77425,0.17522],[-0.77425,-0.17522],[-1.07172,-0.215],[-1.07172,0.215]],"c":[-0.92298,0.0],"parent":0,"hinge":{"a":[-0.77425,0.17522],"b":[-0.77425,-0.17522],"d":[0.0,-1.0,0]},"fold":-0.938725,"valley":false,"depth":1,"rank":8,"tone":1,"role":"rim_9"},{"poly":[[-0.77425,-0.17522],[-0.64057,-0.49795],[-0.89774,-0.65727],[-1.06176,-0.26129]],"c":[-0.84358,-0.39793],"parent":0,"hinge":{"a":[-0.77425,-0.17522],"b":[-0.64057,-0.49795],"d":[0.382683,-0.92388,0]},"fold":-0.933745,"valley":false,"depth":1,"rank":10,"tone":1,"role":"rim_10"},{"poly":[[-0.64057,-0.49795],[-0.31785,-0.63162],[-0.43914,-0.89364],[-0.83512,-0.72962]],"c":[-0.55817,-0.68821],"parent":0,"hinge":{"a":[-0.31785,-0.63162],"b":[-0.64057,-0.49795],"d":[-0.92388,0.382683,0]},"fold":0.982587,"valley":false,"depth":1,"rank":2,"tone":0,"role":"rim_11"},{"poly":[[-0.39,-0.91119],[0.39,-0.91119],[0.39,-1.19119],[-0.39,-1.19119]],"c":[0.0,-1.05119],"parent":1,"hinge":{"a":[-0.39,-0.91119],"b":[0.39,-0.91119],"d":[1.0,0.0,0]},"fold":-0.538502,"valley":false,"depth":2,"rank":8,"tone":0,"role":"head_top_front"},{"poly":[[-0.39,-1.19119],[0.39,-1.19119],[0.18,-1.33756],[-0.18,-1.33756]],"c":[-0.0,-1.26438],"parent":13,"hinge":{"a":[-0.39,-1.19119],"b":[0.39,-1.19119],"d":[1.0,0.0,0]},"fold":1.43373,"valley":true,"depth":3,"rank":8,"tone":5,"role":"holo_stem_w0"},{"poly":[[0.39,-1.19119],[0.47096,-1.3292],[0.24072,-1.44107],[0.18,-1.33756]],"c":[0.32042,-1.32475],"parent":14,"hinge":{"a":[0.39,-1.19119],"b":[0.18,-1.33756],"d":[-0.820381,-0.571817,0]},"fold":1.45812,"valley":false,"depth":4,"rank":1,"tone":5,"role":"holo_stem_w1"},{"poly":[[2.16617,-0.88283],[2.94617,-0.88283],[2.73617,-1.02921],[2.37617,-1.02921]],"c":[2.55617,-0.95602],"parent":52,"hinge":{"a":[2.94617,-0.88283],"b":[2.16617,-0.88283],"d":[-1.0,0.0,0]},"fold":-0.77442,"valley":true,"depth":6,"rank":0,"tone":5,"role":"holo_stem_w2"},{"poly":[[-0.47096,-1.3292],[-0.39,-1.19119],[-0.18,-1.33756],[-0.24072,-1.44107]],"c":[-0.32042,-1.32475],"parent":14,"hinge":{"a":[-0.39,-1.19119],"b":[-0.18,-1.33756],"d":[0.820381,-0.571817,0]},"fold":-1.45812,"valley":false,"depth":4,"rank":3,"tone":5,"role":"holo_stem_w3"},{"poly":[[-0.18,-1.33756],[0.18,-1.33756],[0.38,-1.76112],[-0.38,-1.76112]],"c":[0.0,-1.54934],"parent":14,"hinge":{"a":[-0.18,-1.33756],"b":[0.18,-1.33756],"d":[1.0,0.0,0]},"fold":1.837606,"valley":true,"depth":4,"rank":2,"tone":5,"role":"crown_under_w0"},{"poly":[[0.79704,-1.54785],[0.91654,-1.53695],[1.07607,-1.74465]],"c":[0.92988,-1.60982],"parent":20,"hinge":{"a":[0.79704,-1.54785],"b":[1.07607,-1.74465],"d":[0.817196,-0.57636,0]},"fold":-0.33209,"valley":true,"depth":8,"rank":3,"tone":5,"role":"crown_under_w1_a"},{"poly":[[0.79704,-1.54785],[1.07607,-1.74465],[0.38,-1.76112]],"c":[0.75103,-1.68454],"parent":25,"hinge":{"a":[0.38,-1.76112],"b":[1.07607,-1.74465],"d":[0.99972,0.023658,0]},"fold":1.269327,"valley":false,"depth":7,"rank":0,"tone":5,"role":"crown_under_w1_b"},{"poly":[[2.37617,-1.02921],[2.73617,-1.02921],[2.93617,-1.19828],[2.17617,-1.19828]],"c":[2.55617,-1.11375],"parent":16,"hinge":{"a":[2.37617,-1.02921],"b":[2.73617,-1.02921],"d":[1.0,0.0,0]},"fold":1.112642,"valley":true,"depth":7,"rank":2,"tone":5,"role":"crown_under_w2"},{"poly":[[-0.91405,-1.53889],[-0.7941,-1.54221],[-0.38,-1.76112]],"c":[-0.69605,-1.61407],"parent":23,"hinge":{"a":[-0.91405,-1.53889],"b":[-0.38,-1.76112],"d":[0.923252,-0.384194,0]},"fold":0.60901,"valley":false,"depth":8,"rank":1,"tone":5,"role":"crown_under_w3_a"},{"poly":[[-0.91405,-1.53889],[-0.38,-1.76112],[-1.07607,-1.74465]],"c":[-0.79004,-1.68155],"parent":27,"hinge":{"a":[-0.38,-1.76112],"b":[-1.07607,-1.74465],"d":[-0.99972,0.023658,0]},"fold":-1.148005,"valley":false,"depth":7,"rank":4,"tone":5,"role":"crown_under_w3_b"},{"poly":[[-0.38,-1.76112],[0.38,-1.76112],[0.4,-1.92793],[-0.4,-1.92793]],"c":[0.0,-1.84452],"parent":18,"hinge":{"a":[-0.38,-1.76112],"b":[0.38,-1.76112],"d":[1.0,0.0,0]},"fold":-1.580349,"valley":false,"depth":5,"rank":1,"tone":5,"role":"cap_crown_w0"},{"poly":[[0.38,-1.76112],[1.07607,-1.74465],[1.13701,-1.91048],[0.4,-1.92793]],"c":[0.74827,-1.83605],"parent":24,"hinge":{"a":[0.38,-1.76112],"b":[0.4,-1.92793],"d":[0.119049,-0.992888,0]},"fold":1.582303,"valley":false,"depth":6,"rank":1,"tone":5,"role":"cap_crown_w1"},{"poly":[[1.07607,-1.74465],[1.75516,-1.40342],[1.85184,-1.5513],[1.13701,-1.91048]],"c":[1.45502,-1.65246],"parent":25,"hinge":{"a":[1.07607,-1.74465],"b":[1.13701,-1.91048],"d":[0.344949,-0.938622,0]},"fold":1.53195,"valley":false,"depth":7,"rank":3,"tone":5,"role":"cap_crown_w2"},{"poly":[[-1.07607,-1.74465],[-0.38,-1.76112],[-0.4,-1.92793],[-1.13701,-1.91048]],"c":[-0.74827,-1.83605],"parent":24,"hinge":{"a":[-0.38,-1.76112],"b":[-0.4,-1.92793],"d":[-0.119049,-0.992888,0]},"fold":-1.582303,"valley":false,"depth":6,"rank":3,"tone":5,"role":"cap_crown_w3"},{"poly":[[1.04,-2.30134],[0.4,-1.92793],[-0.4,-1.92793]],"c":[0.34667,-2.0524],"parent":24,"hinge":{"a":[-0.4,-1.92793],"b":[0.4,-1.92793],"d":[1.0,0.0,0]},"fold":-1.422105,"valley":false,"depth":6,"rank":2,"tone":5,"role":"brim_under_w0_a"},{"poly":[[-0.4,-1.92793],[1.04,-2.30134],[-0.31661,-2.60202]],"c":[0.1078,-2.2771],"parent":28,"hinge":{"a":[-0.4,-1.92793],"b":[1.04,-2.30134],"d":[0.967983,-0.251015,0]},"fold":3.065197,"valley":false,"depth":7,"rank":1,"tone":5,"role":"brim_under_w0_b"},{"poly":[[1.70354,-2.29767],[1.13701,-1.91048],[0.4,-1.92793]],"c":[1.08018,-2.04536],"parent":25,"hinge":{"a":[0.4,-1.92793],"b":[1.13701,-1.91048],"d":[0.99972,0.023658,0]},"fold":-1.641886,"valley":false,"depth":7,"rank":5,"tone":5,"role":"brim_under_w1_a"},{"poly":[[1.86278,-2.51644],[1.27496,-3.73726],[1.13976,-2.35432]],"c":[1.42583,-2.86934],"parent":37,"hinge":{"a":[1.13976,-2.35432],"b":[1.27496,-3.73726],"d":[0.097306,-0.995255,0]},"fold":1.162479,"valley":false,"depth":11,"rank":1,"tone":5,"role":"brim_under_w1_b"},{"poly":[[2.58751,-1.58994],[1.85184,-1.5513],[1.13701,-1.91048]],"c":[1.85879,-1.68391],"parent":26,"hinge":{"a":[1.13701,-1.91048],"b":[1.85184,-1.5513],"d":[0.89354,0.448983,0]},"fold":-1.847962,"valley":false,"depth":8,"rank":2,"tone":5,"role":"brim_under_w2_a"},{"poly":[[-2.6414,-1.58216],[-1.70011,-2.73137],[-2.97609,-2.1812]],"c":[-2.4392,-2.16491],"parent":38,"hinge":{"a":[-2.97609,-2.1812],"b":[-1.70011,-2.73137],"d":[0.918279,-0.395935,0]},"fold":1.161616,"valley":false,"depth":11,"rank":2,"tone":5,"role":"brim_under_w2_b"},{"poly":[[-0.31661,-2.60202],[-0.79962,-2.12447],[-1.52866,-2.01491]],"c":[-0.88163,-2.24714],"parent":35,"hinge":{"a":[-1.52866,-2.01491],"b":[-0.31661,-2.60202],"d":[0.899974,-0.435943,0]},"fold":-3.071037,"valley":true,"depth":11,"rank":0,"tone":5,"role":"brim_under_w3_a"},{"poly":[[-1.52866,-2.01491],[-0.31661,-2.60202],[-1.70011,-2.73137]],"c":[-1.18179,-2.44944],"parent":39,"hinge":{"a":[-0.31661,-2.60202],"b":[-1.70011,-2.73137],"d":[-0.995658,-0.093086,0]},"fold":-1.472158,"valley":false,"depth":10,"rank":2,"tone":5,"role":"brim_under_w3_b"},{"poly":[[-0.31661,-2.60202],[1.04,-2.30134],[1.07626,-2.35348],[-0.30749,-2.66017]],"c":[0.37304,-2.47925],"parent":29,"hinge":{"a":[-0.31661,-2.60202],"b":[1.04,-2.30134],"d":[0.976307,0.216389,0]},"fold":-1.471279,"valley":false,"depth":8,"rank":0,"tone":5,"role":"mortarboard_w0"},{"poly":[[1.13976,-2.35432],[1.27496,-3.73726],[1.21417,-3.76408],[1.07626,-2.35348]],"c":[1.17629,-3.05228],"parent":40,"hinge":{"a":[1.07626,-2.35348],"b":[1.21417,-3.76408],"d":[0.097306,-0.995255,0]},"fold":1.951357,"valley":false,"depth":10,"rank":1,"tone":5,"role":"mortarboard_w1"},{"poly":[[-2.97609,-2.1812],[-1.70011,-2.73137],[-1.71866,-2.7921],[-3.02016,-2.23094]],"c":[-2.35375,-2.4839],"parent":39,"hinge":{"a":[-1.70011,-2.73137],"b":[-1.71866,-2.7921],"d":[-0.292024,-0.956411,0]},"fold":-1.656161,"valley":false,"depth":10,"rank":0,"tone":5,"role":"mortarboard_w2"},{"poly":[[-1.70011,-2.73137],[-0.31661,-2.60202],[-0.30749,-2.66017],[-1.71866,-2.7921]],"c":[-1.01072,-2.69642],"parent":36,"hinge":{"a":[-0.31661,-2.60202],"b":[-0.30749,-2.66017],"d":[0.15504,-0.987908,0]},"fold":-1.445728,"valley":false,"depth":9,"rank":1,"tone":5,"role":"mortarboard_w3"},{"poly":[[-0.30749,-2.66017],[1.07626,-2.35348],[1.21417,-3.76408],[-0.16957,-4.07077]],"c":[0.45334,-3.21212],"parent":36,"hinge":{"a":[-0.30749,-2.66017],"b":[1.07626,-2.35348],"d":[0.976307,0.216389,0]},"fold":-1.641422,"valley":false,"depth":9,"rank":0,"tone":6,"role":"mortarboard_cap"},{"poly":[[0.43914,-0.89364],[0.83512,-0.72962],[1.0035,-1.13612],[0.60752,-1.30014]],"c":[0.72132,-1.01488],"parent":2,"hinge":{"a":[0.43914,-0.89364],"b":[0.83512,-0.72962],"d":[0.92388,0.382683,0]},"fold":-0.58821,"valley":false,"depth":2,"rank":10,"tone":0,"role":"band_1"},{"poly":[[0.89774,-0.65727],[1.06176,-0.26129],[1.46827,-0.42967],[1.30425,-0.82565]],"c":[1.183,-0.54347],"parent":3,"hinge":{"a":[0.89774,-0.65727],"b":[1.06176,-0.26129],"d":[0.382683,0.92388,0]},"fold":-0.637052,"valley":false,"depth":2,"rank":2,"tone":0,"role":"band_2"},{"poly":[[1.07172,-0.215],[1.07172,0.215],[1.51172,0.215],[1.51172,-0.215]],"c":[1.29172,0.0],"parent":4,"hinge":{"a":[1.07172,-0.215],"b":[1.07172,0.215],"d":[0.0,1.0,0]},"fold":-0.632071,"valley":false,"depth":2,"rank":1,"tone":1,"role":"band_3"},{"poly":[[1.06176,0.26129],[0.89774,0.65727],[1.30425,0.82565],[1.46827,0.42967]],"c":[1.183,0.54347],"parent":5,"hinge":{"a":[1.06176,0.26129],"b":[0.89774,0.65727],"d":[-0.382683,0.92388,0]},"fold":-0.637052,"valley":false,"depth":2,"rank":9,"tone":2,"role":"band_4"},{"poly":[[0.83512,0.72962],[0.43914,0.89364],[0.60752,1.30014],[1.0035,1.13612]],"c":[0.72132,1.01488],"parent":6,"hinge":{"a":[0.83512,0.72962],"b":[0.43914,0.89364],"d":[-0.92388,0.382683,0]},"fold":-0.58821,"valley":false,"depth":2,"rank":5,"tone":2,"role":"band_5"},{"poly":[[0.39,0.91119],[-0.39,0.91119],[-0.39,1.35119],[0.39,1.35119]],"c":[0.0,1.13119],"parent":7,"hinge":{"a":[0.39,0.91119],"b":[-0.39,0.91119],"d":[-1.0,0.0,0]},"fold":-0.538502,"valley":false,"depth":2,"rank":0,"tone":3,"role":"band_6"},{"poly":[[-0.43914,0.89364],[-0.83512,0.72962],[-1.0035,1.13612],[-0.60752,1.30014]],"c":[-0.72132,1.01488],"parent":8,"hinge":{"a":[-0.43914,0.89364],"b":[-0.83512,0.72962],"d":[-0.92388,-0.382683,0]},"fold":-0.58821,"valley":false,"depth":2,"rank":6,"tone":2,"role":"band_7"},{"poly":[[-0.89774,0.65727],[-1.06176,0.26129],[-1.46827,0.42967],[-1.30425,0.82565]],"c":[-1.183,0.54347],"parent":9,"hinge":{"a":[-0.89774,0.65727],"b":[-1.06176,0.26129],"d":[-0.382683,-0.92388,0]},"fold":-0.637052,"valley":false,"depth":2,"rank":7,"tone":2,"role":"band_8"},{"poly":[[-1.07172,0.215],[-1.07172,-0.215],[-1.51172,-0.215],[-1.51172,0.215]],"c":[-1.29172,0.0],"parent":10,"hinge":{"a":[-1.07172,0.215],"b":[-1.07172,-0.215],"d":[0.0,-1.0,0]},"fold":-0.632071,"valley":false,"depth":2,"rank":4,"tone":1,"role":"band_9"},{"poly":[[-1.06176,-0.26129],[-0.89774,-0.65727],[-1.30425,-0.82565],[-1.46827,-0.42967]],"c":[-1.183,-0.54347],"parent":11,"hinge":{"a":[-1.06176,-0.26129],"b":[-0.89774,-0.65727],"d":[0.382683,-0.92388,0]},"fold":-0.637052,"valley":false,"depth":2,"rank":3,"tone":0,"role":"band_10"},{"poly":[[-0.83512,-0.72962],[-0.43914,-0.89364],[-0.60752,-1.30014],[-1.0035,-1.13612]],"c":[-0.72132,-1.01488],"parent":12,"hinge":{"a":[-0.43914,-0.89364],"b":[-0.83512,-0.72962],"d":[-0.92388,0.382683,0]},"fold":0.58821,"valley":false,"depth":2,"rank":11,"tone":0,"role":"band_11"},{"poly":[[2.94617,-0.88283],[2.16617,-0.88283],[2.25197,-0.6045],[2.86037,-0.6045]],"c":[2.55617,-0.74367],"parent":64,"hinge":{"a":[2.86037,-0.6045],"b":[2.25197,-0.6045],"d":[-1.0,0.0,0]},"fold":0.911486,"valley":false,"depth":5,"rank":0,"tone":1,"role":"back_rim_0"},{"poly":[[0.60752,-1.30014],[1.0035,-1.13612],[1.01476,-1.44635],[0.7059,-1.57429]],"c":[0.83292,-1.36423],"parent":41,"hinge":{"a":[0.60752,-1.30014],"b":[1.0035,-1.13612],"d":[0.92388,0.382683,0]},"fold":-0.713283,"valley":false,"depth":3,"rank":11,"tone":1,"role":"back_rim_1"},{"poly":[[1.30425,-0.82565],[1.46827,-0.42967],[1.73613,-0.5799],[1.6082,-0.88876]],"c":[1.52921,-0.681],"parent":42,"hinge":{"a":[1.30425,-0.82565],"b":[1.46827,-0.42967],"d":[0.382683,0.92388,0]},"fold":-0.764973,"valley":false,"depth":3,"rank":2,"tone":1,"role":"back_rim_2"},{"poly":[[1.51172,-0.215],[1.51172,0.215],[1.81517,0.1677],[1.81517,-0.1677]],"c":[1.66344,-0.0],"parent":43,"hinge":{"a":[1.51172,-0.215],"b":[1.51172,0.215],"d":[0.0,1.0,0]},"fold":-0.759763,"valley":false,"depth":3,"rank":9,"tone":2,"role":"back_rim_3"},{"poly":[[1.46827,0.42967],[1.30425,0.82565],[1.6082,0.88876],[1.73613,0.5799]],"c":[1.52921,0.681],"parent":44,"hinge":{"a":[1.46827,0.42967],"b":[1.30425,0.82565],"d":[-0.382683,0.92388,0]},"fold":-0.764973,"valley":false,"depth":3,"rank":1,"tone":2,"role":"back_rim_4"},{"poly":[[1.0035,1.13612],[0.60752,1.30014],[0.7059,1.57429],[1.01476,1.44635]],"c":[0.83292,1.36423],"parent":45,"hinge":{"a":[1.0035,1.13612],"b":[0.60752,1.30014],"d":[-0.92388,0.382683,0]},"fold":-0.713283,"valley":false,"depth":3,"rank":0,"tone":2,"role":"back_rim_5"},{"poly":[[0.39,1.35119],[-0.39,1.35119],[-0.3042,1.62952],[0.3042,1.62952]],"c":[0.0,1.49036],"parent":46,"hinge":{"a":[0.39,1.35119],"b":[-0.39,1.35119],"d":[-1.0,0.0,0]},"fold":-0.65931,"valley":false,"depth":3,"rank":3,"tone":2,"role":"back_rim_6"},{"poly":[[-0.60752,1.30014],[-1.0035,1.13612],[-1.01476,1.44635],[-0.7059,1.57429]],"c":[-0.83292,1.36423],"parent":47,"hinge":{"a":[-0.60752,1.30014],"b":[-1.0035,1.13612],"d":[-0.92388,-0.382683,0]},"fold":-0.713283,"valley":false,"depth":3,"rank":4,"tone":2,"role":"back_rim_7"},{"poly":[[-1.30425,0.82565],[-1.46827,0.42967],[-1.73613,0.5799],[-1.6082,0.88876]],"c":[-1.52921,0.681],"parent":48,"hinge":{"a":[-1.30425,0.82565],"b":[-1.46827,0.42967],"d":[-0.382683,-0.92388,0]},"fold":-0.764973,"valley":false,"depth":3,"rank":5,"tone":2,"role":"back_rim_8"},{"poly":[[-1.51172,0.215],[-1.51172,-0.215],[-1.81517,-0.1677],[-1.81517,0.1677]],"c":[-1.66344,0.0],"parent":49,"hinge":{"a":[-1.51172,0.215],"b":[-1.51172,-0.215],"d":[0.0,-1.0,0]},"fold":-0.759763,"valley":false,"depth":3,"rank":6,"tone":2,"role":"back_rim_9"},{"poly":[[-1.46827,-0.42967],[-1.30425,-0.82565],[-1.6082,-0.88876],[-1.73613,-0.5799]],"c":[-1.52921,-0.681],"parent":50,"hinge":{"a":[-1.46827,-0.42967],"b":[-1.30425,-0.82565],"d":[0.382683,-0.92388,0]},"fold":-0.764973,"valley":false,"depth":3,"rank":10,"tone":1,"role":"back_rim_10"},{"poly":[[-1.0035,-1.13612],[-0.60752,-1.30014],[-0.7059,-1.57429],[-1.01476,-1.44635]],"c":[-0.83292,-1.36423],"parent":51,"hinge":{"a":[-0.60752,-1.30014],"b":[-1.0035,-1.13612],"d":[-0.92388,0.382683,0]},"fold":0.713283,"valley":false,"depth":3,"rank":7,"tone":1,"role":"back_rim_11"},{"poly":[[2.86037,-0.6045],[2.25197,-0.6045],[1.9431,-0.47656],[1.81517,-0.1677],[1.81517,0.1677],[1.9431,0.47656],[2.25197,0.6045],[2.86037,0.6045],[3.16923,0.47656],[3.29717,0.1677],[3.29717,-0.1677],[3.16923,-0.47656]],"c":[2.55617,0.0],"parent":55,"hinge":{"a":[1.81517,-0.1677],"b":[1.81517,0.1677],"d":[0.0,1.0,0]},"fold":-0.811034,"valley":false,"depth":4,"rank":0,"tone":2,"role":"back_core"}]};
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const vlen = (a) => Math.hypot(a[0], a[1], a[2]);
    const unit = (a) => {
      const l = vlen(a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };

    function uniquePts(list) {
      const seen = new Set(), out = [];
      list.forEach((p) => {
        const k = p.map((v) => Math.round(v * 1e5)).join(',');
        if (!seen.has(k)) { seen.add(k); out.push(p); }
      });
      return out;
    }
    function signCombos(p) {
      const out = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push([p[0] * sx, p[1] * sy, p[2] * sz]);
      return out;
    }
    const allPerms = (p) => [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map((q) => [p[q[0]], p[q[1]], p[q[2]]]);

    const SOLIDS = {
      truncOcta: () => uniquePts(allPerms([0, 1, 2]).flatMap(signCombos)),
      great: () => uniquePts(allPerms([1, 1 + Math.SQRT2, 1 + 2 * Math.SQRT2]).flatMap(signCombos)),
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

    const TREES = {
      truncOcta: { root: 3, parent: [6,0,7,-1,1,2,7,9,3,11,1,8,4,2] },
      great: { root: 3, parent: [7,14,24,-1,11,14,12,15,9,24,14,14,18,3,2,13,24,24,10,11,14,15,10,12,7,13] },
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

    const polyCenter = (poly) => [
      poly.reduce((s, p) => s + p[0], 0) / poly.length,
      poly.reduce((s, p) => s + p[1], 0) / poly.length,
    ];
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
        const sgn = f.side === undefined ? 1 : f.side;
        M[idx] = mul(M[f.parent], hingeMat(f.hinge.a, f.hinge.d, sgn * angles[idx]));
      }
      return M;
    }
    const apply = (M, x, y) => [M[0]*x + M[1]*y + M[3], M[4]*x + M[5]*y + M[7], M[8]*x + M[9]*y + M[11]];

    function toneFor(name) {
      if (name === 'truncOcta') return (f) => (f.vi.length === 4 ? 2 : 0);
      if (name === 'great') return (f) => (f.vi.length === 8 ? 1 : f.vi.length === 6 ? 2 : 3);
      return (f) => (f.n[1] < -0.99 ? 1 : 1 + ((Math.round(Math.atan2(f.n[2], f.n[0]) / (Math.PI / 8)) % 2 + 2) % 2));
    }

    const cache = new Map();
    function makeNet(name) {
      if (name === 'soccer' || name === 'aiBot') return AI_BOT_NET;
      if (cache.has(name)) return cache.get(name);
      const { root, parent } = TREES[name];
      const points = SOLIDS[name]();
      const faces = hull(points);
      const lay = layoutFromTree(faces, points, root, parent);
      const net = buildNetFromLayout(faces, root, parent, lay, toneFor(name));
      cache.set(name, net);
      return net;
    }

    function sortFacesNewell(indices, zs, pts2D, C3, camD) {
      const list = indices.slice().sort((a, b) => zs[b] - zs[a]);
      const m = list.length;
      if (m <= 1) return list;
      const bbox = new Map(), zRange = new Map(), plane = new Map();
      for (const i of list) {
        const p2 = pts2D[i];
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (let k = 0; k < p2.length; k++) {
          const x = p2[k][0], y = p2[k][1];
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
        bbox.set(i, [minX, maxX, minY, maxY]);
        const c3 = C3[i];
        let minZ = Infinity, maxZ = -Infinity;
        for (let k = 0; k < c3.length; k++) {
          const z = c3[k][2];
          if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
        }
        zRange.set(i, [minZ, maxZ]);
        const a = c3[0], b = c3[1], c = c3[2];
        let nx = (b[1]-a[1])*(c[2]-a[2]) - (b[2]-a[2])*(c[1]-a[1]);
        let ny = (b[2]-a[2])*(c[0]-a[0]) - (b[0]-a[0])*(c[2]-a[2]);
        let nz = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        if (nx * (-a[0]) + ny * (-a[1]) + nz * (-camD - a[2]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
        plane.set(i, { a, nx, ny, nz });
      }
      function mustDrawAfter(u, v) {
        const bu = bbox.get(u), bv = bbox.get(v);
        if (bu[1] < bv[0] + 0.5 || bv[1] < bu[0] + 0.5 || bu[3] < bv[2] + 0.5 || bv[3] < bu[2] + 0.5) return false;
        const zu = zRange.get(u), zv = zRange.get(v);
        if (zu[0] > zv[1] - 1e-4) return false;
        if (zv[0] > zu[1] - 1e-4) return true;
        const pu = plane.get(u), pv = plane.get(v), cu = C3[u], cv = C3[v], eps = 2.5e-3;
        let vFarOfU = true, vNearOfU = true;
        for (let k = 0; k < cv.length; k++) {
          const d = pu.nx*(cv[k][0]-pu.a[0]) + pu.ny*(cv[k][1]-pu.a[1]) + pu.nz*(cv[k][2]-pu.a[2]);
          if (d > eps) vFarOfU = false;
          if (d < -eps) vNearOfU = false;
        }
        let uNearOfV = true, uFarOfV = true;
        for (let k = 0; k < cu.length; k++) {
          const d = pv.nx*(cu[k][0]-pv.a[0]) + pv.ny*(cu[k][1]-pv.a[1]) + pv.nz*(cu[k][2]-pv.a[2]);
          if (d < -eps) uNearOfV = false;
          if (d > eps) uFarOfV = false;
        }
        if (uFarOfV || vNearOfU) return false;
        if (vFarOfU || uNearOfV) return true;
        return false;
      }
      const moved = new Set();
      let idx = 0;
      while (idx < m) {
        const u = list[idx];
        let swapWith = -1;
        for (let j = idx + 1; j < m; j++) if (mustDrawAfter(u, list[j])) swapWith = j;
        if (swapWith !== -1) {
          const key = u + ':' + list[swapWith];
          if (!moved.has(key)) {
            moved.add(key);
            list.splice(idx, 1);
            list.splice(swapWith, 0, u);
            continue;
          }
        }
        idx++;
      }
      return list;
    }

    return { makeNet, pose, apply, sortFacesNewell };
  })();

  function initOrigamiPolyhedra() {
    const { makeNet, pose, apply, sortFacesNewell } = ORIGAMI_GEO;
    const root = document.getElementById('cong-nghe');
    if (!root) return;

    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
    const rgb = (c, k = 1) => `rgb(${Math.min(255, Math.round(c[0] * k))},${Math.min(255, Math.round(c[1] * k))},${Math.min(255, Math.round(c[2] * k))})`;
    const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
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

    try {
      const c = document.createElement('canvas'); c.width = c.height = 144;
      const g = c.getContext('2d'), img = g.createImageData(144, 144);
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = 15; img.data[i + 1] = 35; img.data[i + 2] = 58; img.data[i + 3] = Math.floor(Math.random() * 12);
      }
      g.putImageData(img, 0, 0);
      root.style.setProperty('--ori-noise', `url(${c.toDataURL()})`);
    } catch (_) {}

    const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    const AI_EMOTIONS = ['default', 'happy', 'excited', 'wink', 'thinking', 'idea', 'love', 'celebrate', 'surprised', 'sleeping'];
    let lastRolledAiEmotion = '';

    function fillPillRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
      ctx.fill();
    }

    function drawSparkStar(ctx, x, y, rad, alpha, color = '#5CE1FF', glow = '#00B8DD') {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.translate(x, y);
      const inner = rad * 0.24;
      const gRad = rad * 1.48;
      const gInner = inner * 1.48;
      ctx.globalAlpha = alpha * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, -gRad); ctx.lineTo(gInner, -gInner); ctx.lineTo(gRad, 0); ctx.lineTo(gInner, gInner);
      ctx.lineTo(0, gRad); ctx.lineTo(-gInner, gInner); ctx.lineTo(-gRad, 0); ctx.lineTo(-gInner, -gInner);
      ctx.closePath();
      ctx.fillStyle = glow;
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(0, -rad); ctx.lineTo(inner, -inner); ctx.lineTo(rad, 0); ctx.lineTo(inner, inner);
      ctx.lineTo(0, rad); ctx.lineTo(-inner, inner); ctx.lineTo(-rad, 0); ctx.lineTo(-inner, -inner);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }

    function makeLabel(name, f, cnt) {
      if (name === 'soccer' || name === 'aiBot') {
        const r = f.role || '';
        if (
          r === 'visor' ||
          r === 'mortarboard_cap' ||
          r.startsWith('holo_stem') ||
          r.startsWith('crown_under') ||
          r.startsWith('brim_under') ||
          r.startsWith('mortarboard_w') ||
          r.endsWith('_a') ||
          r.endsWith('_b')
        ) return null;
        if (r === 'back_core') return { type: 'ai_bt', big: '✗', small: 'KHOANH BƯỚC SAI' };
        if (r === 'rim_0') return { type: 'ai_bt', big: 'AI', small: '24/7' };
        if (r === 'rim_6') return { type: 'ai_bt', big: '1s', small: 'TRẢ LỜI NHANH' };
        if (r === 'rim_3') return { type: 'ai_bt', big: 'fx', small: 'BẤM CASIO' };
        if (r === 'rim_9') return { type: 'ai_bt', big: 'O(n)', small: 'TỐI ƯU CODE' };
        if (r.startsWith('rim_') || r.startsWith('band_') || r.startsWith('back_rim_') || r === 'head_top_front') {
          const j = (cnt.ai = cnt.ai || 0); cnt.ai++;
          const h = [['?', 'GỢI Ý TỪNG BƯỚC'], ['✗', 'KHOANH BƯỚC SAI'], ['fx', 'BẤM CASIO'], ['O(n)', 'TỐI ƯU CODE'], ['1s', 'TRẢ LỜI NHANH'], ['AI', '24/7']][j % 6];
          return { type: 'ai_bt', big: h[0], small: h[1] };
        }
        return null;
      }
      const k = f.poly.length;
      const j = (cnt[k] = cnt[k] || 0); cnt[k]++;
      if (name === 'truncOcta') {
        if (k === 4) return { type: 'bt', big: ['LỚP 10', 'LỚP 11', 'LỚP 12'][j % 3], small: '' };
        const b = [['40%', 'NHẬN BIẾT'], ['30%', 'THÔNG HIỂU'], ['20%', 'VẬN DỤNG'], ['10%', 'VD CAO']][j % 4];
        return { type: 'bt', big: b[0], small: b[1] };
      }
      if (name === 'great') {
        if (k === 8) return { type: 'bubbles', n: 4, on: [2], small: '1 ĐÁP ÁN' };
        if (k === 6) return { type: 'bubbles', n: 4, on: [0, 3], box: true, small: 'NHIỀU ĐÁP ÁN' };
        return { type: 'ts', small: 'ĐÚNG / SAI' };
      }
      if (k === 8) return { type: 'bt', big: '8,5+', small: '+20 NGỌC' };
      return { type: 'diamond' };
    }

    const fitCache = new Map();
    function fitSize(ctx, txt, size, maxW, weight) {
      const sPx = Math.max(6, Math.round(size));
      const wBucket = Math.max(8, Math.round(maxW / 4) * 4);
      const key = txt + '|' + weight + '|' + sPx + '|' + wBucket;
      let v = fitCache.get(key);
      if (v === undefined) {
        ctx.font = `${weight} ${sPx}px ${FONT}`;
        const w = ctx.measureText(txt).width;
        v = w > maxW ? Math.max(6, Math.round((sPx * maxW) / w)) : sPx;
        fitCache.set(key, v);
      }
      return v;
    }

    function drawLabel(ctx, L, r, tone, accent) {
      if (L.type === 'ai_bt') {
        const isHolo = tone === 5 || tone === 6;
        const ink = isHolo ? '#0a3647' : '#e3faff';
        const soft = isHolo ? 'rgba(10,54,71,0.76)' : 'rgba(148,236,255,0.78)';
        const maxW = r * 1.72;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'bevel';
        const s1 = fitSize(ctx, L.big, r * 0.70, maxW, 800);
        ctx.font = `800 ${s1}px ${FONT}`; ctx.fillStyle = ink; ctx.fillText(L.big, 0, L.small ? -r * 0.14 : 0);
        if (L.small) {
          const s2 = fitSize(ctx, L.small, r * 0.24, maxW, 700);
          ctx.font = `700 ${s2}px ${FONT}`; ctx.fillStyle = soft; ctx.fillText(L.small, 0, r * 0.50);
        }
        return;
      }
      const dark = tone === 4;
      const ink = dark ? '#ffffff' : '#1c2b3a';
      const soft = dark ? 'rgba(255,255,255,0.8)' : 'rgba(28,43,58,0.74)';
      const maxW = r * 1.7;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'bevel';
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
        const bFontPx = Math.max(6, Math.round(rad * 1.15));
        for (let k = 0; k < L.n; k++) {
          const x = (k - (L.n - 1) / 2) * gap, on = L.on.includes(k);
          ctx.beginPath();
          if (L.box) ctx.rect(x - rad, y - rad, rad * 2, rad * 2); else ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fillStyle = on ? accent : 'rgba(255,255,255,0.7)'; ctx.fill();
          ctx.lineWidth = r * 0.04; ctx.strokeStyle = ink; ctx.stroke();
          ctx.font = `800 ${bFontPx}px ${FONT}`; ctx.fillStyle = on ? '#ffffff' : ink;
          ctx.fillText(L.box ? (on ? '✓' : '') : 'ABCD'[k], x, y + rad * 0.06);
        }
        small(L.small, r * 0.52);
      } else if (L.type === 'ts') {
        const w = r * 0.5;
        const tFontPx = Math.max(6, Math.round(w * 0.66));
        for (let q = 0; q < 2; q++) {
          const ch = q ? 'S' : 'Đ', x = q ? r * 0.36 : -r * 0.36, on = q === 0;
          ctx.beginPath(); ctx.rect(x - w / 2, -r * 0.1 - w / 2, w, w);
          ctx.fillStyle = on ? accent : 'rgba(255,255,255,0.7)'; ctx.fill();
          ctx.lineWidth = r * 0.04; ctx.strokeStyle = ink; ctx.stroke();
          ctx.font = `800 ${tFontPx}px ${FONT}`; ctx.fillStyle = on ? '#ffffff' : ink; ctx.fillText(ch, x, -r * 0.1 + w * 0.04);
        }
        small(L.small, r * 0.5);
      } else if (L.type === 'diamond') {
        const s = r * 0.62;
        ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.72, 0); ctx.closePath();
        ctx.fillStyle = accent; ctx.globalAlpha *= 0.55; ctx.fill(); ctx.globalAlpha /= 0.55;
        ctx.lineWidth = r * 0.05; ctx.strokeStyle = 'rgba(28,43,58,0.55)'; ctx.stroke();
      }
    }

    const LIGHT = [-0.34, -0.56, -0.76], LL = Math.hypot(...LIGHT);

    class Sheet {
      constructor(section, opts = {}) {
        const sheetKey = section.dataset.sheet || section.dataset.miniSheet || 'truncOcta';
        this.sheetKey = sheetKey;
        this.isAiBot = sheetKey === 'soccer' || sheetKey === 'aiBot';
        this.isMini = Boolean(opts && opts.isMini);
        this._hover = false;
        this.section = section;
        this.canvas = section.querySelector('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.net = makeNet(sheetKey);
        this.accent = getComputedStyle(section).getPropertyValue('--accent').trim() || '#0097b8';
        const accHex = this.accent.startsWith('#') && this.accent.length === 7 ? this.accent : '#0097b8';
        const acc = hexRgb(accHex), white = [255, 255, 255];

        if (this.isAiBot) {
          // Bảng màu chuẩn SchoolifyRobot.tsx: Vỏ kính tối Slate-Navy + Mũ cử nhân Hologram Cyan
          this.palette = [
            [59, 74, 99],
            [38, 52, 74],
            [27, 37, 56],
            [14, 22, 36],
            [7, 15, 29],
            [135, 234, 255],
            [102, 224, 252],
          ];
          this.innerRgb = [196, 236, 247];
          this.cfg = { yaw: 0, pitch: 0.08, spinZ: false };
        } else {
          this.palette = [[255, 255, 255], mixRgb(acc, white, 0.78), mixRgb(acc, white, 0.52), mixRgb(acc, white, 0.28), [34, 48, 64]];
          this.innerRgb = mixRgb(acc, white, 0.66);
          this.cfg = sheetKey === 'gem'
            ? { yaw: 0, pitch: -1.22, spinZ: true }
            : { yaw: 1.05, pitch: 0.55, spinZ: false };
        }

        const faces = this.net.faces;
        const key = faces.map((f) => (f.depth === 0 ? 0 : (f.depth - 1) + (this.isAiBot ? 0.12 : 0.14) * Math.min(f.rank, 6)));
        const maxKey = Math.max(...key);
        this.win = clamp((this.isAiBot ? 0.62 : 0.64) - (this.isAiBot ? 0.025 : 0.03) * this.net.maxDepth, 0.28, 0.6);
        this.starts = key.map((k) => (maxKey > 0 ? (1 - this.win) * k / maxKey : 0));

        this.info = faces.map((f) => {
          const P = f.poly;
          let a = 0, r = Infinity;
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          for (let q = 0; q < P.length; q++) {
            const [x1, y1] = P[q], [x2, y2] = P[(q + 1) % P.length];
            a += x1 * y2 - x2 * y1;
            minX = Math.min(minX, x1); maxX = Math.max(maxX, x1);
            minY = Math.min(minY, y1); maxY = Math.max(maxY, y1);
            const ex = x2 - x1, ey = y2 - y1;
            r = Math.min(r, Math.abs(ex * (f.c[1] - y1) - ey * (f.c[0] - x1)) / (Math.hypot(ex, ey) || 1));
          }
          return { area: Math.abs(a) / 2, r, halfW: (maxX - minX) * 0.5, halfH: (maxY - minY) * 0.5 };
        });

        if (this.isAiBot) {
          const Mfull = pose(this.net, faces.map((f) => f.fold));
          this.localBasis = faces.map((f, i) => {
            const m = Mfull[i];
            const Jx = [m[0], m[4], m[8]], Jy = [m[1], m[5], m[9]];
            const proj2 = (D3) => {
              const ux = dot3(D3, Jx), uy = dot3(D3, Jy), l = Math.hypot(ux, uy) || 1;
              return [ux / l, uy / l];
            };
            if (f.role === 'mortarboard_cap') return { u: proj2([1, 0, 0]), v: proj2([0, 0, 1]) };
            return { u: proj2([1, 0, 0]), v: proj2([0, 1, 0]) };
          });
        }

        const cnt = {};
        this.labels = this.isMini ? [] : faces.map((f) => makeLabel(sheetKey, f, cnt));

        this.cur = this.isMini || reduce ? 1 : 0;
        this.spin = 0;
        this.floatTime = this.isMini ? 0.8 : 0;
        this.blink = 1;
        this.blinkTimer = 2.6 + Math.random() * 2.0;
        this.lookX = 0; this.lookY = 0; this.targetLookX = 0; this.targetLookY = 0;
        this.emotion = 'default';
        this.emotionIdx = 0;
        this._foldArmed = !this.isMini;
        if (this.isAiBot) {
          if (this.isMini) this.emotion = 'default';
          else this.rollEmotion();
        }

        this.last = NaN;
        this.poseKey = NaN; this.M = null; this.V3 = null; this.angles = null; this.c3 = [0, 0, 0];
        this.q = 1; this.vis = false;
        this.top = 0; this.height = 0; this.w = 0; this.h = 0;
        this._ready = false;
        this.resize();
        this._ready = true;
        this._ro = new ResizeObserver(() => {
          this.resize();
        });
        this._ro.observe(this.canvas);
      }

      rollEmotion() {
        const pool = AI_EMOTIONS.filter((e) => e !== lastRolledAiEmotion);
        const picked = pool[Math.floor(Math.random() * pool.length)] || 'default';
        lastRolledAiEmotion = picked;
        this.emotion = picked;
        this.emotionIdx = AI_EMOTIONS.indexOf(picked);
        this.last = NaN;
      }

      stepAiTimers(dt) {
        this.floatTime += dt;
        const kLook = 1 - Math.exp(-dt * 12);
        this.lookX += (this.targetLookX - this.lookX) * kLook;
        this.lookY += (this.targetLookY - this.lookY) * kLook;
        this.blinkTimer -= dt;
        if (this.blinkTimer <= 0) {
          const phase = -this.blinkTimer / 0.18;
          if (phase >= 1) {
            this.blink = 1;
            this.blinkTimer = 3.2 + Math.random() * 2.0;
          } else {
            this.blink = 0.1 + 0.9 * Math.abs(phase * 2 - 1);
          }
        }
      }

      resize() {
        const dpr = Math.min(1.25, window.devicePixelRatio || 1) * this.q;
        const cw = this.canvas.clientWidth || (this.isMini ? 120 : 280);
        const ch = this.canvas.clientHeight || (this.isMini ? 84 : cw);
        const pw = Math.round(cw * dpr);
        const ph = Math.round(ch * dpr);
        const isDark = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme') === 'dark';
        const sizeChanged = this.canvas.width !== pw || this.canvas.height !== ph;
        const themeChanged = this._isDark !== isDark;
        if (!sizeChanged && !themeChanged && this.shadow) return;
        this.w = cw; this.h = ch;
        if (sizeChanged) {
          this.canvas.width = pw;
          this.canvas.height = ph;
        }
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this._isDark = isDark;
        const g = this.ctx.createRadialGradient(cw / 2, ch * 0.92, 2, cw / 2, ch * 0.92, Math.min(cw, ch) * 0.34);
        g.addColorStop(0, isDark ? 'rgba(0,0,0,0.44)' : 'rgba(28,43,58,0.22)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        this.shadow = g;
        this.last = NaN;
        if (this._ready) {
          this.draw();
          this.last = this.isAiBot ? this.floatTime : this.spin;
        }
      }

      measure() {
        const r = this.section.getBoundingClientRect();
        this.top = r.top + window.scrollY; this.height = r.height;
      }

      updatePose() {
        if (this.poseKey === this.cur) return;
        this.poseKey = this.cur;
        this._closedOrder = null;
        const net = this.net, foldT = this.cur;
        this.angles = net.faces.map((f, i) => (i === net.root ? 0 : ease(clamp((foldT - this.starts[i]) / this.win)) * f.fold));
        this.M = pose(net, this.angles);
        this.V3 = net.faces.map((f, i) => f.poly.map(([x, y]) => apply(this.M[i], x, y)));
        let cx = 0, cy = 0, cz = 0, cnt = 0;
        this.V3.forEach((vs) => vs.forEach((v) => { cx += v[0]; cy += v[1]; cz += v[2]; cnt++; }));
        this.c3 = [cx / cnt, cy / cnt, cz / cnt];
      }

      drawAiFaceDecor(i, f, pts2, ptOf, ez, cam, prj, scale) {
        const { ctx } = this;
        const role = f.role;
        const info = this.info[i];
        const basis = this.localBasis[i];
        const mini = this.isMini;
        const ptUV = (u, v) => ptOf(i, f.c[0] + basis.u[0] * u + basis.v[0] * v, f.c[1] + basis.u[1] * u + basis.v[1] * v);

        if (role === 'visor') {
          const W = info.halfW, H = info.halfH;
          const pXY = (nx, ny) => ptOf(i, f.c[0] + nx * W, f.c[1] + ny * H);
          const pTop = pXY(0, -1), pBot = pXY(0, 1);
          const vGrad = ctx.createLinearGradient(pTop[0], pTop[1], pBot[0], pBot[1]);
          vGrad.addColorStop(0, '#0B1628');
          vGrad.addColorStop(1, '#02060D');
          ctx.beginPath();
          pts2.forEach((p, q) => (q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          ctx.closePath();
          ctx.fillStyle = vGrad;
          ctx.fill();

          ctx.beginPath();
          f.poly.forEach(([px, py], q) => {
            const p = ptOf(i, f.c[0] + (px - f.c[0]) * 0.94, f.c[1] + (py - f.c[1]) * 0.94);
            q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
          });
          ctx.closePath();
          ctx.strokeStyle = 'rgba(0, 184, 221, 0.36)';
          ctx.lineWidth = mini ? 0.8 : 1.25;
          ctx.stroke();

          if (!mini) {
            ctx.beginPath();
            for (let s = 0; s <= 10; s++) {
              const t = (s / 10) * 2 - 1;
              const p = pXY(t * 0.74, -0.68 + t * t * 0.16);
              s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
            }
            for (let s = 10; s >= 0; s--) {
              const t = (s / 10) * 2 - 1;
              const p = pXY(t * 0.74, -0.46 + t * t * 0.14);
              ctx.lineTo(p[0], p[1]);
            }
            ctx.closePath();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
            ctx.fill();
          }

          const emo = this.emotion;
          const canLook = emo === 'default' || emo === 'thinking' || emo === 'surprised';
          const lx = canLook ? this.lookX * 0.11 : 0;
          const ly = canLook ? this.lookY * 0.09 : 0;

          const drawPillEye = (cxN, cyN, hwN, hhN) => {
            const pC = pXY(cxN, cyN), pR = pXY(cxN + hwN, cyN), pB = pXY(cxN, cyN + hhN);
            const rw = Math.max(1.5, Math.hypot(pR[0] - pC[0], pR[1] - pC[1]));
            const rh = Math.max(1.0, Math.hypot(pB[0] - pC[0], pB[1] - pC[1]) * this.blink);
            ctx.save();
            if (!mini) {
              const pad = Math.max(3, rw * 0.45);
              ctx.fillStyle = 'rgba(0, 184, 221, 0.24)';
              fillPillRect(ctx, pC[0] - rw - pad, pC[1] - rh - pad, (rw + pad) * 2, (rh + pad) * 2, Math.min(rw + pad, rh + pad));
            }
            const eGrad = ctx.createLinearGradient(pC[0], pC[1] - rh, pC[0], pC[1] + rh);
            eGrad.addColorStop(0, '#E3FAFF');
            eGrad.addColorStop(1, '#00B8DD');
            ctx.fillStyle = eGrad;
            fillPillRect(ctx, pC[0] - rw, pC[1] - rh, rw * 2, rh * 2, Math.min(rw, rh));
            ctx.restore();
          };

          const drawHappyArcEye = (cxN, cyN) => {
            ctx.save();
            ctx.beginPath();
            for (let s = 0; s <= 12; s++) {
              const t = (s / 12) * 2 - 1;
              const p = pXY(cxN + t * 0.19, cyN + 0.08 - (1 - t * t) * 0.30);
              s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
            }
            const lw = Math.max(mini ? 1.6 : 2.8, scale * 0.055);
            ctx.lineCap = 'round';
            if (!mini) {
              ctx.strokeStyle = 'rgba(0, 184, 221, 0.28)';
              ctx.lineWidth = lw * 2.3;
              ctx.stroke();
            }
            ctx.strokeStyle = '#D6F7FF';
            ctx.lineWidth = lw;
            ctx.stroke();
            ctx.restore();
          };

          const drawOpenSmile = () => {
            ctx.save();
            ctx.beginPath();
            for (let s = 0; s <= 10; s++) {
              const t = (s / 10) * 2 - 1;
              const p = pXY(t * 0.25, 0.42 - (1 - t * t) * 0.03);
              s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
            }
            for (let s = 10; s >= 0; s--) {
              const t = (s / 10) * 2 - 1;
              const p = pXY(t * 0.25, 0.42 + (1 - t * t) * 0.28);
              ctx.lineTo(p[0], p[1]);
            }
            ctx.closePath();
            if (!mini) {
              ctx.strokeStyle = 'rgba(0, 184, 221, 0.26)';
              ctx.lineWidth = 5;
              ctx.lineJoin = 'round';
              ctx.stroke();
            }
            ctx.fillStyle = '#00B8DD'; ctx.fill();
            ctx.strokeStyle = '#D6F7FF'; ctx.lineWidth = mini ? 0.7 : 1.1; ctx.stroke();
            ctx.restore();
          };

          if (emo === 'default') {
            drawPillEye(-0.385 + lx, -0.09 + ly, 0.148, 0.31);
            drawPillEye( 0.385 + lx, -0.09 + ly, 0.148, 0.31);
            ctx.beginPath();
            for (let s = 0; s <= 10; s++) {
              const t = (s / 10) * 2 - 1;
              const p = pXY(lx * 0.5 + t * 0.19, 0.50 + ly * 0.4 + (1 - t * t) * 0.11);
              s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
            }
            ctx.strokeStyle = 'rgba(0, 184, 221, 0.84)';
            ctx.lineWidth = Math.max(mini ? 1.1 : 1.8, scale * 0.032);
            ctx.lineCap = 'round';
            ctx.stroke();
          } else if (emo === 'happy' || emo === 'idea' || emo === 'celebrate') {
            drawHappyArcEye(-0.385, -0.04);
            drawHappyArcEye( 0.385, -0.04);
            drawOpenSmile();
          } else if (emo === 'excited') {
            for (const sx of [-1, 1]) {
              ctx.save();
              const p1 = pXY(sx * 0.52, -0.24), p2 = pXY(sx * 0.24, -0.05), p3 = pXY(sx * 0.52, 0.14);
              const lw = Math.max(2.2, scale * 0.052);
              ctx.beginPath();
              ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]);
              ctx.lineCap = 'round'; ctx.lineJoin = 'round';
              if (!mini) {
                ctx.strokeStyle = 'rgba(0, 184, 221, 0.28)';
                ctx.lineWidth = lw * 2.2;
                ctx.stroke();
              }
              ctx.strokeStyle = '#D6F7FF';
              ctx.lineWidth = lw;
              ctx.stroke();
              ctx.restore();
            }
            drawOpenSmile();
          } else if (emo === 'wink') {
            drawPillEye(-0.385, -0.09, 0.148, 0.31);
            drawHappyArcEye(0.385, -0.04);
            ctx.beginPath();
            for (let s = 0; s <= 10; s++) {
              const t = (s / 10) * 2 - 1;
              const p = pXY(t * 0.21, 0.50 + (1 - t * t) * 0.10 - t * 0.06);
              s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
            }
            ctx.strokeStyle = '#00B8DD'; ctx.lineWidth = Math.max(1.8, scale * 0.035); ctx.lineCap = 'round'; ctx.stroke();
          } else if (emo === 'thinking') {
            drawPillEye(-0.30 + lx * 0.5, -0.16 + ly * 0.5, 0.145, 0.28);
            drawPillEye( 0.44 + lx * 0.5, -0.16 + ly * 0.5, 0.145, 0.28);
            ctx.beginPath();
            for (let s = 0; s <= 12; s++) {
              const t = (s / 12) * 2 - 1;
              const p = pXY(t * 0.20, 0.53 + Math.sin(t * Math.PI) * 0.05);
              s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
            }
            ctx.strokeStyle = '#00B8DD'; ctx.lineWidth = Math.max(1.8, scale * 0.032); ctx.lineCap = 'round'; ctx.stroke();
          } else if (emo === 'love') {
            for (const sx of [-1, 1]) {
              const pC = pXY(sx * 0.385, -0.05);
              const hr = Math.max(4, scale * 0.142);
              ctx.save();
              ctx.translate(pC[0], pC[1]);
              const heartPath = (r) => {
                ctx.beginPath();
                ctx.moveTo(0, r * 0.85);
                ctx.bezierCurveTo(-r * 1.15, r * 0.1, -r * 1.2, -r * 0.85, -r * 0.5, -r * 0.85);
                ctx.bezierCurveTo(-r * 0.15, -r * 0.85, 0, -r * 0.45, 0, -r * 0.45);
                ctx.bezierCurveTo(0, -r * 0.45, r * 0.15, -r * 0.85, r * 0.5, -r * 0.85);
                ctx.bezierCurveTo(r * 1.2, -r * 0.85, r * 1.15, r * 0.1, 0, r * 0.85);
                ctx.closePath();
              };
              if (!mini) {
                heartPath(hr * 1.22);
                ctx.fillStyle = 'rgba(255, 46, 99, 0.26)';
                ctx.fill();
              }
              const hGrad = ctx.createLinearGradient(0, -hr, 0, hr);
              hGrad.addColorStop(0, '#FF7597'); hGrad.addColorStop(1, '#FF2E63');
              ctx.fillStyle = hGrad;
              heartPath(hr);
              ctx.fill();
              ctx.restore();
            }
            ctx.beginPath();
            for (let s = 0; s <= 10; s++) {
              const t = (s / 10) * 2 - 1;
              const p = pXY(t * 0.18, 0.50 + (1 - t * t) * 0.12);
              s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
            }
            ctx.strokeStyle = '#FF7597'; ctx.lineWidth = Math.max(1.8, scale * 0.034); ctx.lineCap = 'round'; ctx.stroke();
          } else if (emo === 'surprised') {
            drawPillEye(-0.385 + lx * 0.6, -0.08 + ly * 0.6, 0.21, 0.35);
            drawPillEye( 0.385 + lx * 0.6, -0.08 + ly * 0.6, 0.21, 0.35);
            const pM = pXY(0, 0.52);
            const mr = Math.max(2.5, scale * 0.075);
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(pM[0], pM[1], mr * 0.78, mr * 1.1, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#00B8DD'; ctx.fill();
            ctx.strokeStyle = '#D6F7FF'; ctx.lineWidth = 1.1; ctx.stroke();
            ctx.restore();
          } else if (emo === 'sleeping') {
            for (const sx of [-1, 1]) {
              ctx.beginPath();
              for (let s = 0; s <= 10; s++) {
                const t = (s / 10) * 2 - 1;
                const p = pXY(sx * 0.385 + t * 0.16, -0.08 + (1 - t * t) * 0.14);
                s ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
              }
              ctx.strokeStyle = '#5CE1FF'; ctx.lineWidth = Math.max(2, scale * 0.044); ctx.lineCap = 'round'; ctx.stroke();
            }
            const pM = pXY(0, 0.48);
            const mr = Math.max(2.2, scale * 0.055);
            ctx.beginPath(); ctx.arc(pM[0], pM[1], mr, 0, Math.PI * 2);
            ctx.fillStyle = '#00B8DD'; ctx.fill();
          }
          return;
        }

        if (role === 'mortarboard_cap') {
          const r = info.r;
          if (!mini) {
            ctx.beginPath();
            f.poly.forEach(([px, py], q) => {
              const p = ptOf(i, f.c[0] + (px - f.c[0]) * 0.82, f.c[1] + (py - f.c[1]) * 0.82);
              q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
            });
            ctx.closePath();
            ctx.strokeStyle = 'rgba(227, 250, 255, 0.72)';
            ctx.lineWidth = 1.15;
            ctx.stroke();
          }

          const pCenter = ptUV(0, 0);
          const edgeU = r * 1.06, edgeV = -r * 0.12;
          const pEdge = ptUV(edgeU, edgeV);

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(pCenter[0], pCenter[1]);
          ctx.lineTo(pEdge[0], pEdge[1]);
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = mini ? 1.3 : 2.3;
          ctx.lineCap = 'round';
          ctx.stroke();

          if (ez > 0.15) {
            const edge3D = apply(this.M[i], f.c[0] + basis.u[0] * edgeU + basis.v[0] * edgeV, f.c[1] + basis.u[1] * edgeU + basis.v[1] * edgeV);
            const tasselLag = reduce ? 0 : Math.cos(this.floatTime * 1.9) * 0.045 * ez;
            const dropLen = 0.36 * ez + tasselLag;
            const pTip = prj(cam([edge3D[0] + 0.02 * ez, edge3D[1] + dropLen, edge3D[2] - 0.02 * ez]));
            ctx.beginPath();
            ctx.moveTo(pEdge[0], pEdge[1]);
            ctx.lineTo(pTip[0], pTip[1]);
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = mini ? 1.3 : 2.3;
            ctx.lineCap = 'round';
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(pTip[0], pTip[1], (mini ? 1.8 : 3.6) * ez + 1.1, 0, Math.PI * 2);
            ctx.fillStyle = '#FBBF24';
            ctx.fill();
          }
          ctx.restore();

          ctx.beginPath();
          ctx.arc(pCenter[0], pCenter[1], Math.max(mini ? 1.6 : 2.8, scale * 0.042), 0, Math.PI * 2);
          ctx.fillStyle = '#CFF6FF';
          ctx.fill();
          ctx.strokeStyle = '#00B8DD';
          ctx.lineWidth = mini ? 0.7 : 1.1;
          ctx.stroke();
        }
      }

      drawAiBot() {
        this.updatePose();
        const { ctx, w, h, net, M, V3, angles } = this;
        const [cx, cy, cz] = this.c3;
        ctx.clearRect(0, 0, w, h);
        const n = net.faces.length;
        const ez = ease(this.cur);
        const isDark = Boolean(this._isDark);
        const mini = this.isMini;

        // Mặt luôn hướng thẳng màn hình (yaw = 0), chỉ di chuyển bay bổng lên xuống!
        const pitch = 0.08 * ez;
        const cP = Math.cos(pitch), sP = Math.sin(pitch);
        const floatWave = reduce ? 0 : Math.sin(this.floatTime * 1.9);
        const lift01 = (floatWave + 1) * 0.5;
        const floatOffsetY = -floatWave * (h * (mini ? 0.022 : 0.026)) * ez;

        const cam = (p) => {
          const x = p[0] - cx, y = p[1] - cy, z = p[2] - cz;
          return [x, y * cP - z * sP, y * sP + z * cP];
        };

        let R = 0.001;
        const zs = new Array(n);
        const C3 = V3.map((vs, i) => {
          let zsum = 0;
          const out = vs.map((v) => {
            const q = cam(v);
            R = Math.max(R, Math.hypot(q[0], q[1], q[2]));
            zsum += q[2];
            return q;
          });
          zs[i] = zsum / vs.length;
          return out;
        });

        const fit = (mini ? 0.42 : 0.40) - 0.03 * ez;
        const scale = (Math.min(w, h) * fit) / R;
        const camD = R * 6.8;
        const centerY = h * 0.49 + floatOffsetY;
        const prj = (q) => {
          const k = camD / (camD + q[2]);
          return [w / 2 + q[0] * scale * k, centerY + q[1] * scale * k];
        };
        const ptOf = (i, x, y) => prj(cam(apply(M[i], x, y)));

        // Hào quang nền Aura & đĩa sáng năng lượng Pool dưới sàn (co giãn ngược pha theo độ cao bay bổng)
        if (ez > 0.05) {
          if (!mini) {
            const auraR = Math.min(w, h) * 0.38;
            const aura = ctx.createRadialGradient(w / 2, centerY + scale * 0.1, 4, w / 2, centerY + scale * 0.1, auraR);
            aura.addColorStop(0, `rgba(0, 184, 221, ${(isDark ? 0.28 : 0.20) * ez})`);
            aura.addColorStop(0.55, `rgba(99, 102, 241, ${(isDark ? 0.10 : 0.07) * ez})`);
            aura.addColorStop(1, 'rgba(0, 184, 221, 0)');
            ctx.fillStyle = aura;
            ctx.beginPath(); ctx.arc(w / 2, centerY + scale * 0.1, auraR, 0, Math.PI * 2); ctx.fill();
          }

          const poolY = h * (mini ? 0.90 : 0.88);
          const poolRx = scale * 0.92 * (1 - 0.16 * lift01 * ez);
          const poolRy = Math.max(1.5, poolRx * 0.15);
          const poolAlpha = ez * (0.60 - 0.22 * lift01 * ez);
          const pool = ctx.createRadialGradient(w / 2, poolY, 1, w / 2, poolY, poolRx);
          pool.addColorStop(0, `rgba(0, 184, 221, ${poolAlpha})`);
          pool.addColorStop(0.6, `rgba(15, 28, 46, ${poolAlpha * 0.22})`);
          pool.addColorStop(1, 'rgba(0, 184, 221, 0)');
          ctx.save();
          ctx.translate(w / 2, poolY);
          ctx.scale(1, poolRy / (poolRx || 1));
          ctx.fillStyle = pool;
          ctx.beginPath(); ctx.arc(0, 0, poolRx, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        // Vòng sáng nâng đỡ - nửa sau (RingBack)
        const ringY = centerY + scale * 0.72;
        const ringRx = scale * 1.32;
        const ringRy = scale * 0.26;
        if (ez > 0.35) {
          const rk = clamp((ez - 0.35) / 0.65);
          const rbGrad = ctx.createLinearGradient(w / 2 - ringRx, ringY, w / 2 + ringRx, ringY);
          rbGrad.addColorStop(0, 'rgba(0, 184, 221, 0)');
          rbGrad.addColorStop(0.5, `rgba(0, 184, 221, ${0.42 * rk})`);
          rbGrad.addColorStop(1, 'rgba(0, 184, 221, 0)');
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(w / 2, ringY, ringRx, ringRy, 0, Math.PI, Math.PI * 2);
          ctx.strokeStyle = rbGrad;
          ctx.lineWidth = mini ? 1.1 : 1.8;
          ctx.stroke();
          ctx.restore();
        }

        const pts2D = new Array(n), isFront = new Array(n), activeIndices = [];
        const closedSolid = ez > 0.992;
        for (let i = 0; i < n; i++) {
          const pts = C3[i].map(prj);
          pts2D[i] = pts;
          let area = 0;
          for (let k = 0; k < pts.length; k++) {
            const [x1, y1] = pts[k], [x2, y2] = pts[(k + 1) % pts.length];
            area += x1 * y2 - x2 * y1;
          }
          const front = area < 0;
          isFront[i] = front;
          if (closedSolid && !front) continue;
          activeIndices.push(i);
        }

        let order;
        if (closedSolid && this._closedOrder) {
          order = this._closedOrder;
        } else {
          order = ez > 0.04 ? sortFacesNewell(activeIndices, zs, pts2D, C3, camD) : activeIndices.sort((a, b) => zs[b] - zs[a]);
          if (closedSolid) this._closedOrder = order;
        }
        ctx.lineJoin = 'bevel';

        for (let oi = 0; oi < order.length; oi++) {
          const i = order[oi];
          const f = net.faces[i];
          const pts = pts2D[i];
          const front = isFront[i];
          const role = f.role || '';
          const isHoloCap = f.tone === 5 || f.tone === 6;
          const isHoloStem = role.startsWith('holo_stem');
          const stemAlpha = isHoloStem ? (1 - 0.88 * clamp((ez - 0.45) / 0.55)) : 1;
          if (stemAlpha <= 0.03) continue;

          const a = C3[i][0], b = C3[i][1], c = C3[i][2];
          let nx = (b[1]-a[1])*(c[2]-a[2]) - (b[2]-a[2])*(c[1]-a[1]);
          let ny = (b[2]-a[2])*(c[0]-a[0]) - (b[0]-a[0])*(c[2]-a[2]);
          let nz = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
          const nl = Math.hypot(nx, ny, nz) || 1;
          nx /= nl; ny /= nl; nz /= nl;
          if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; }
          const lam = clamp((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / LL);

          ctx.save();
          ctx.globalAlpha = stemAlpha;
          ctx.beginPath();
          for (let q = 0; q < pts.length; q++) (q ? ctx.lineTo(pts[q][0], pts[q][1]) : ctx.moveTo(pts[q][0], pts[q][1]));
          ctx.closePath();

          if (!front) {
            ctx.fillStyle = rgb(this.innerRgb, 0.72 + 0.28 * lam);
            ctx.fill();
            ctx.lineWidth = mini ? 0.75 : 1.05;
            ctx.strokeStyle = 'rgba(0, 151, 184, 0.55)';
            ctx.stroke();
          } else if (isHoloCap) {
            const alphaHolo = isDark ? (0.34 + 0.18 * lam) : (0.36 + 0.22 * lam);
            ctx.fillStyle = isDark ? `rgba(0, 184, 221, ${alphaHolo})` : `rgba(56, 214, 248, ${alphaHolo})`;
            ctx.fill();
            ctx.lineWidth = mini ? 0.9 : (f.tone === 6 ? 1.5 : 1.2);
            ctx.strokeStyle = f.tone === 6 ? '#38BDF8' : '#00B8DD';
            ctx.stroke();
          } else {
            ctx.fillStyle = rgb(this.palette[f.tone], 0.74 + 0.36 * lam);
            ctx.fill();
            ctx.lineWidth = mini ? 0.8 : 1.15;
            ctx.strokeStyle = f.tone === 0 ? 'rgba(186, 238, 255, 0.52)' : 'rgba(0, 184, 221, 0.42)';
            ctx.stroke();
          }

          if (front) {
            this.drawAiFaceDecor(i, f, pts, ptOf, ez, cam, prj, scale);
          }

          const L = this.labels[i];
          const labelFade = L ? (1 - 0.88 * clamp((ez - 0.68) / 0.30)) : 0;
          if (!mini && front && L && labelFade > 0.03) {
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
            const bw = 0.85, btop = 0.60, bbot = 0.68;
            const fitsAt = (s) =>
              inside(pc[0] - bw * rr * s, pc[1] - btop * rr * s, 1.6) &&
              inside(pc[0] + bw * rr * s, pc[1] - btop * rr * s, 1.6) &&
              inside(pc[0] - bw * rr * s, pc[1] + bbot * rr * s, 1.6) &&
              inside(pc[0] + bw * rr * s, pc[1] + bbot * rr * s, 1.6);
            let lo = 0, hi = scale * 1.15;
            if (fitsAt(hi)) lo = hi;
            else for (let it = 0; it < 8; it++) { const mid = (lo + hi) / 2; if (fitsAt(mid)) lo = mid; else hi = mid; }
            const s = lo;
            const al = clamp((s * rr * 0.24 - 4.5) / 2.2) * labelFade;
            if (al > 0.02 && s > 0) {
              ctx.save();
              ctx.translate(pc[0], pc[1]);
              ctx.globalAlpha *= al;
              drawLabel(ctx, L, rr * s, f.tone, this.accent);
              ctx.restore();
            }
          }

          if (!mini && f.hinge && Math.abs(angles[i]) < Math.abs(f.fold) * 0.994) {
            const p = ptOf(i, f.hinge.a[0], f.hinge.a[1]), q = ptOf(i, f.hinge.b[0], f.hinge.b[1]);
            ctx.save();
            ctx.setLineDash(f.valley ? [2, 4] : [5, 4]); ctx.lineCap = 'round';
            ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = f.valley ? 1.35 : 1.65;
            ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }

        // Vòng sáng nâng đỡ - nửa trước (RingFront) + Sao lấp lánh & Phụ kiện theo biểu cảm random!
        if (ez > 0.35) {
          const rk = clamp((ez - 0.35) / 0.65);
          const rfGrad = ctx.createLinearGradient(w / 2 - ringRx, ringY, w / 2 + ringRx, ringY);
          rfGrad.addColorStop(0, 'rgba(0, 184, 221, 0)');
          rfGrad.addColorStop(0.5, `rgba(92, 225, 255, ${0.95 * rk})`);
          rfGrad.addColorStop(1, 'rgba(0, 184, 221, 0)');
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(w / 2, ringY, ringRx, ringRy, 0, 0, Math.PI);
          if (!mini) {
            ctx.strokeStyle = `rgba(0, 184, 221, ${0.24 * rk})`;
            ctx.lineWidth = 7.5;
            ctx.stroke();
          }
          ctx.strokeStyle = rfGrad;
          ctx.lineWidth = mini ? 1.4 : 2.3;
          ctx.stroke();
          ctx.restore();

          if (!mini) {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(w / 2, ringY + 3, ringRx * 0.84, ringRy * 0.74, 0, 0.12, Math.PI - 0.12);
            ctx.setLineDash([5, 8]);
            ctx.lineDashOffset = -this.floatTime * 22;
            ctx.strokeStyle = `rgba(139, 235, 255, ${0.65 * rk})`;
            ctx.lineWidth = 1.35;
            ctx.stroke();
            ctx.restore();

            const s1 = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.floatTime * 2.4));
            const s2 = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.floatTime * 2.4 + 2.1));
            const s3 = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.floatTime * 2.4 + 4.2));
            drawSparkStar(ctx, w / 2 - scale * 1.28, centerY - scale * 0.42, 7.2 * s1, rk * s1);
            drawSparkStar(ctx, w / 2 + scale * 1.30, centerY - scale * 0.05, 6.0 * s2, rk * s2);
            drawSparkStar(ctx, w / 2 + scale * 1.12, centerY - scale * 1.18, 5.5 * s3, rk * s3);

            const emo = this.emotion;
            if (emo === 'thinking') {
              ctx.save();
              ctx.font = `900 ${Math.round(scale * 0.42)}px ${FONT}`;
              ctx.globalAlpha = rk;
              ctx.strokeStyle = 'rgba(0, 184, 221, 0.28)';
              ctx.lineWidth = 5;
              ctx.lineJoin = 'round';
              ctx.strokeText('?', w / 2 + scale * 1.05, centerY - scale * 0.66);
              ctx.fillStyle = '#00B8DD';
              ctx.fillText('?', w / 2 + scale * 1.05, centerY - scale * 0.66);
              ctx.restore();
            } else if (emo === 'idea') {
              const bx = w / 2 + scale * 1.12, by = centerY - scale * 0.70, br = scale * 0.14;
              ctx.save();
              ctx.globalAlpha = rk;
              ctx.fillStyle = 'rgba(245, 158, 11, 0.24)'; ctx.beginPath(); ctx.arc(bx, by, br * 1.55, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#D97706'; ctx.fillRect(bx - br * 0.45, by + br * 0.9, br * 0.9, br * 0.45);
              ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
              for (const ang of [-Math.PI / 2, -Math.PI / 4, -3 * Math.PI / 4, 0, Math.PI]) {
                ctx.beginPath();
                ctx.moveTo(bx + Math.cos(ang) * br * 1.45, by + Math.sin(ang) * br * 1.45);
                ctx.lineTo(bx + Math.cos(ang) * br * 2.05, by + Math.sin(ang) * br * 2.05);
                ctx.stroke();
              }
              ctx.restore();
            } else if (emo === 'wink') {
              drawSparkStar(ctx, w / 2 + scale * 1.16, centerY - scale * 0.62, scale * 0.15, rk, '#FBBF24', '#F59E0B');
            } else if (emo === 'happy' || emo === 'excited') {
              ctx.save();
              ctx.globalAlpha = 0.85 * rk;
              ctx.strokeStyle = emo === 'excited' ? '#5CE1FF' : '#00B8DD';
              ctx.lineWidth = 2.2; ctx.lineCap = 'round';
              for (const sx of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(w / 2 + sx * scale * 1.24, centerY - scale * 0.12);
                ctx.lineTo(w / 2 + sx * scale * 1.06, centerY - scale * 0.06);
                ctx.moveTo(w / 2 + sx * scale * 1.26, centerY + scale * 0.06);
                ctx.lineTo(w / 2 + sx * scale * 1.07, centerY + scale * 0.05);
                ctx.stroke();
              }
              ctx.restore();
            } else if (emo === 'love') {
              for (const [sx, dy] of [[-1.18, -0.05], [1.18, -0.14]]) {
                const hx = w / 2 + sx * scale, hy = centerY + dy * scale, hr = scale * 0.09;
                ctx.save();
                ctx.globalAlpha = 0.88 * rk; ctx.translate(hx, hy); ctx.fillStyle = '#FF4370';
                ctx.beginPath();
                ctx.moveTo(0, hr * 0.85);
                ctx.bezierCurveTo(-hr * 1.15, hr * 0.1, -hr * 1.2, -hr * 0.85, -hr * 0.5, -hr * 0.85);
                ctx.bezierCurveTo(-hr * 0.15, -hr * 0.85, 0, -hr * 0.45, 0, -hr * 0.45);
                ctx.bezierCurveTo(0, -hr * 0.45, hr * 0.15, -hr * 0.85, hr * 0.5, -hr * 0.85);
                ctx.bezierCurveTo(hr * 1.2, -hr * 0.85, hr * 1.15, hr * 0.1, 0, hr * 0.85);
                ctx.closePath(); ctx.fill();
                ctx.restore();
              }
            } else if (emo === 'celebrate') {
              const conf = [
                [-1.25, -0.35, -0.5, '#F59E0B'], [-1.14, -0.02, 0.4, '#EC4899'], [-1.28, 0.25, -0.3, '#10B981'],
                [ 1.24, -0.35,  0.5, '#EC4899'], [ 1.13, -0.02, -0.4, '#F59E0B'], [ 1.27, 0.25,  0.3, '#00B8DD'],
              ];
              conf.forEach(([ox, oy, rot, col], ci) => {
                ctx.save();
                ctx.globalAlpha = 0.9 * rk;
                ctx.translate(w / 2 + ox * scale, centerY + (oy + Math.sin(this.floatTime * 3 + ci) * 0.04) * scale);
                ctx.rotate(rot);
                ctx.fillStyle = col;
                ctx.fillRect(-3.2, -6.5, 6.4, 13);
                ctx.restore();
              });
            } else if (emo === 'sleeping') {
              ctx.save();
              ctx.fillStyle = '#5CE1FF';
              const drift = Math.sin(this.floatTime * 2) * 3;
              ctx.globalAlpha = 0.6 * rk; ctx.font = `700 ${Math.round(scale * 0.18)}px ${FONT}`;
              ctx.fillText('z', w / 2 + scale * 0.96, centerY - scale * 0.52 + drift);
              ctx.globalAlpha = 0.8 * rk; ctx.font = `700 ${Math.round(scale * 0.24)}px ${FONT}`;
              ctx.fillText('z', w / 2 + scale * 1.08, centerY - scale * 0.70 + drift * 0.8);
              ctx.globalAlpha = 1.0 * rk; ctx.font = `800 ${Math.round(scale * 0.31)}px ${FONT}`;
              ctx.fillText('Z', w / 2 + scale * 1.22, centerY - scale * 0.92 + drift * 0.5);
              ctx.restore();
            } else if (emo === 'surprised') {
              ctx.save();
              ctx.globalAlpha = rk; ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(w / 2 + scale * 1.08, centerY - scale * 0.72); ctx.lineTo(w / 2 + scale * 1.24, centerY - scale * 0.80);
              ctx.moveTo(w / 2 + scale * 1.12, centerY - scale * 0.54); ctx.lineTo(w / 2 + scale * 1.29, centerY - scale * 0.57);
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      }

      draw() {
        if (this.isAiBot) {
          this.drawAiBot();
          return;
        }
        this.updatePose();
        const { ctx, w, h, net, cfg, M, V3, angles } = this;
        const [cx, cy, cz] = this.c3;
        ctx.clearRect(0, 0, w, h);
        const n = net.faces.length;
        const ez = ease(this.cur);
        const yaw = cfg.spinZ ? 0 : cfg.yaw * ez + this.spin;
        const pitch = cfg.pitch * ez;
        const spZ = cfg.spinZ ? this.spin : 0;
        const cS = Math.cos(spZ), sS = Math.sin(spZ);
        const cY = Math.cos(yaw), sY = Math.sin(yaw), cP = Math.cos(pitch), sP = Math.sin(pitch);

        const cam = (p) => {
          let x = p[0] - cx, y = p[1] - cy, z = p[2] - cz;
          if (spZ) { const xs = x * cS - y * sS; y = x * sS + y * cS; x = xs; }
          const x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
          return [x1, y * cP - z1 * sP, y * sP + z1 * cP];
        };
        let R = 0.001;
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

        const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => zs[b] - zs[a]);
        const acc = this.accent;
        const isDarkTheme = Boolean(this._isDark);
        const closedSolid = ez > 0.992;
        ctx.lineJoin = 'bevel';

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
          if (closedSolid && !front) continue;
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
          ctx.lineWidth = this.isMini ? 0.85 : 1.15;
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
            ctx.globalAlpha = 0.4; ctx.strokeStyle = acc; ctx.lineWidth = this.isMini ? 0.7 : 0.95; ctx.stroke(); ctx.globalAlpha = 1;
          }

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
            const al = clamp((s * rr * 0.25 - 5.2) / 2.4);
            if (al > 0.02 && s > 0) {
              ctx.save();
              ctx.translate(pc[0], pc[1]);
              ctx.globalAlpha = al;
              drawLabel(ctx, L, rr * s, f.tone, acc);
              ctx.restore();
            }
          }

          if (!this.isMini && f.hinge && angles[i] < f.fold * 0.995) {
            const p = ptOf(i, f.hinge.a[0], f.hinge.a[1]), q = ptOf(i, f.hinge.b[0], f.hinge.b[1]);
            ctx.save();
            ctx.setLineDash([5, 4]); ctx.lineCap = 'round';
            ctx.strokeStyle = acc; ctx.lineWidth = 1.6;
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
      m.spin = m.isAiBot ? 0 : i * 0.85;
      const card = m.section;
      const onEnter = () => { m._hover = true; };
      const onLeave = () => { m._hover = false; };
      const onClick = () => {
        const targetKey = card.dataset.targetPillar || card.dataset.miniSheet;
        const targetSheet = sheetByKey.get(targetKey);
        if (!targetSheet) return;
        if (targetSheet.isAiBot) targetSheet.rollEmotion();
        const offset = Math.min(Math.round(targetSheet.height * 0.42), Math.round(FOLD_PX * 0.78));
        const targetY = Math.max(0, targetSheet.top - BAR + offset);
        window.scrollTo({ top: targetY, behavior: reduce ? 'auto' : 'smooth' });
      };
      card.addEventListener('mouseenter', onEnter);
      card.addEventListener('mouseleave', onLeave);
      card.addEventListener('click', onClick);
      miniListeners.push({ card, onEnter, onLeave, onClick });
    });

    let oriInView = true;
    let pointerLookRaf = 0;
    let pointerClientX = 0;
    let pointerClientY = 0;

    const runPointerLook = () => {
      pointerLookRaf = 0;
      if (!oriInView || oriDisposed) return;
      for (let k = 0; k < allSheets.length; k++) {
        const s = allSheets[k];
        if (!s.isAiBot || (!s.vis && !s.isMini)) continue;
        const r = s.canvas.getBoundingClientRect();
        if (!r.width || r.bottom < 0 || r.top > (window.innerHeight || 900)) continue;
        const dx = pointerClientX - (r.left + r.width / 2);
        const dy = pointerClientY - (r.top + r.height * 0.52);
        const dist = Math.hypot(dx, dy) || 1;
        const m = Math.min(1, dist / 280);
        s.targetLookX = (dx / dist) * m;
        s.targetLookY = (dy / dist) * m;
      }
    };

    const onPointerLook = (e) => {
      if (!oriInView || oriDisposed) return;
      pointerClientX = e.clientX;
      pointerClientY = e.clientY;
      if (!pointerLookRaf) {
        pointerLookRaf = requestAnimationFrame(runPointerLook);
      }
    };
    window.addEventListener('pointermove', onPointerLook, { passive: true });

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
    sheets.forEach((s) => {
      const c0 = s.cur;
      s.cur = 0.55; s.draw(); s.cur = 1; s.draw();
      s.cur = c0; s.poseKey = NaN; s.draw();
    });
    miniSheets.forEach((m) => {
      m.cur = 1; m.poseKey = NaN; m.draw();
      m.last = m.isAiBot ? m.floatTime : m.spin;
    });

    let cachedOriVh = window.innerHeight || 760;
    let cachedOriVw = window.innerWidth || 1024;
    const onResize = () => {
      cachedOriVh = window.innerHeight || 760;
      cachedOriVw = window.innerWidth || 1024;
      readVars();
      measureAll();
      allSheets.forEach((s) => { s.last = NaN; });
    };
    let oriRemeasureQueued = false;
    const scheduleOriRemeasure = () => {
      if (!isHomepageActive || oriRemeasureQueued) return;
      oriRemeasureQueued = true;
      runWhenNotScrolling(() => {
        oriRemeasureQueued = false;
        if (!isHomepageActive) return;
        measureAll();
        allSheets.forEach((s) => { s.last = NaN; });
      });
    };
    const onLoad = () => { scheduleOriRemeasure(); };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('load', onLoad, { passive: true });
    if (typeof window.ScrollTrigger !== 'undefined') {
      window.ScrollTrigger.addEventListener('refresh', onLoad);
    }
    const bodyRo = new ResizeObserver(() => scheduleOriRemeasure());
    bodyRo.observe(document.body);
    const themeObs = new MutationObserver(() => {
      allSheets.forEach((s) => { s.resize(); s.last = NaN; });
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        scheduleOriRemeasure();
      }).catch(() => {});
    }

    let lastT = 0, animFrames = 0, slowFrames = 0, miniTickParity = 0, lastVisReturn = 0;
    let oriRaf = 0, oriDisposed = false;
    let gliderFlightState = 'idle', gliderFlightStart = 0, gliderLastKey = '';
    const ensureOriRaf = () => {
      if (oriDisposed || !oriInView || document.hidden || oriRaf) return;
      lastT = 0;
      oriRaf = requestAnimationFrame(frame);
    };
    window.__triggerOriIntroDwell = () => {
      if (gliderFlightState === 'idle') {
        gliderFlightState = 'active';
        gliderFlightStart = performance.now();
      }
      ensureOriRaf();
    };

    function frame(now) {
      oriRaf = 0;
      if (oriDisposed || !oriInView || document.hidden) {
        return;
      }
      const dt = lastT ? Math.min(0.05, Math.max(0.004, (now - lastT) / 1000)) : 1 / 60;
      lastT = now;
      miniTickParity ^= 1;
      let drewSheet = null;
      const sy = window.scrollY, vh = cachedOriVh, vw = cachedOriVw;
      const kS = 1 - Math.exp(-dt * 14), decay = Math.exp(-dt * 9);

      if (oriIntroEl) {
        const introTop = introBox.top - sy;
        const introBottom = introTop + introBox.height;
        const firstNextTop = sheets[0] ? sheets[0].top - sy : Infinity;
        const introVisible = introBottom > BAR && introTop < vh && firstNextTop > BAR + 2;

        if (introVisible) {
          // On high-Hz (>=90Hz) displays, stagger 2 mini canvases per VSync (60 FPS locked per card,
          // halves GPU canvas flushes per frame so CrGpuMain NEVER saturates); hovered card draws every VSync.
          const isHighHz = (window.__hpDisplayHz || 60) >= 90;
          for (let mi = 0; mi < miniSheets.length; mi++) {
            const m = miniSheets[mi];
            m.cur = 1;
            const needsInitDraw = Number.isNaN(m.last);
            const staggerAllow = !isHighHz || m._hover || (mi & 1) === miniTickParity;
            const minStep = needsInitDraw || m._hover ? 0 : (window.__hpScrolling ? 32 : 0);
            if (m.isAiBot) {
              if (!reduce) m.stepAiTimers(dt * (m._hover ? 1.35 : 1.0));
              if (needsInitDraw || (staggerAllow && (!minStep || now - (m._lastDraw || 0) >= minStep))) {
                const mKey = reduce ? 1 : m.floatTime;
                if (needsInitDraw || mKey !== m.last) { m.draw(); m.last = mKey; m._lastDraw = now; }
              }
            } else {
              if (!reduce) m.spin += dt * (m._hover ? 1.45 : 0.42);
              if (needsInitDraw || (staggerAllow && (!minStep || now - (m._lastDraw || 0) >= minStep))) {
                if (needsInitDraw || m.spin !== m.last) { m.draw(); m.last = m.spin; m._lastDraw = now; }
              }
            }
          }
        }

        if (oriIntroGlider) {
          const gw = introBox.gliderW || 96;
          const leftExitX = -(gw + 56), rightExitX = vw + 64, centerX = Math.max(12, (vw - gw) * 0.5);
          let gx = leftExitX, gy = 0, gRot = 0, gScaleY = 1, gAlpha = 0, hovering = false;
          if (reduce) {
            if (introVisible) { gx = centerX; gAlpha = 0.92; }
          } else {
            if (introTop > vh * 0.90) gliderFlightState = 'idle';
            else if (gliderFlightState === 'idle' && introVisible && introTop <= BAR + Math.round(vh * 0.24) && firstNextTop > BAR + 60) {
              gliderFlightState = 'active'; gliderFlightStart = now;
            }
            if (gliderFlightState === 'active') {
              const elapsed = Math.max(0, (now - gliderFlightStart) / 1000);
              const IN_DUR = 0.52, HOVER_DUR = 2.00, OUT_DUR = 0.58, TOTAL_DUR = IN_DUR + HOVER_DUR + OUT_DUR;
              if (elapsed < IN_DUR) {
                const p = elapsed / IN_DUR, e = 1 - Math.pow(1 - p, 3);
                gx = leftExitX + (centerX - leftExitX) * e; gy = -Math.sin(p * Math.PI) * 6.5; gRot = -5.5 * (1 - e) + 1.4 * Math.sin(p * Math.PI); gAlpha = clamp(p * 4.5); hovering = p > 0.75;
              } else if (elapsed < IN_DUR + HOVER_DUR) {
                const h = elapsed - IN_DUR;
                const edge = Math.min(1, h / 0.20) * Math.min(1, (HOVER_DUR - h) / 0.20);
                gx = centerX + (Math.sin(h * 2.5) * 8 + Math.sin(h * 5.2) * 3.5) * edge;
                gy = (Math.sin(h * 3.1 + 0.6) * 5.5 + Math.cos(h * 6.4) * 2.2) * edge;
                gRot = (Math.cos(h * 2.8) * 3.6 + Math.sin(h * 6.1) * 1.4) * edge;
                gScaleY = 1 - 0.07 * Math.sin(h * 4.2) * edge;
                gAlpha = 1; hovering = true;
              } else if (elapsed < TOTAL_DUR) {
                const p = (elapsed - IN_DUR - HOVER_DUR) / OUT_DUR, e = p * p * (0.32 + 0.68 * p);
                gx = centerX + (rightExitX - centerX) * e; gy = -9 * e; gRot = -4.5 * e + 2 * Math.sin(p * Math.PI); gAlpha = p > 0.88 ? clamp((1 - p) / 0.12) : 1;
              } else { gliderFlightState = 'done'; gx = rightExitX; gAlpha = 0; }
            } else if (gliderFlightState === 'done') { gx = rightExitX; gAlpha = 0; }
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

        // Khi cuộn ngược lên phía trên Trụ cột 03 (mở giấy ra), tự động nạp lại cò random biểu cảm mới!
        if (s.isAiBot && top > BAR - FOLD_PX * 0.22) {
          s._foldArmed = true;
        }

        const visible = bottom > BAR && top < vh && nextTop > BAR + 2;
        if (!visible) { s.vis = false; continue; }

        const tgt = reduce ? 1 : clamp((BAR - top) / (FOLD_PX * 0.78));
        if (!s.vis) { s.cur = tgt; s.vis = true; s.last = NaN; }
        else { s.cur += (tgt - s.cur) * kS; if (Math.abs(tgt - s.cur) < 0.0006) s.cur = tgt; }

        const isSettled = s.cur > 0.985 && Math.abs(tgt - s.cur) < 0.002;
        const isCoveredByNext = isSettled && nextTop < vh * 0.72;
        const needsInitDraw = Number.isNaN(s.last);
        // Full native smooth 60-120fps rotation when viewing (!__hpScrolling);
        // smooth ~60fps (15ms) while actively unfolding during scroll, and never leave blank.
        const drawDue =
          needsInitDraw ||
          !window.__hpScrolling ||
          !s._lastIdleDraw ||
          now - s._lastIdleDraw >= 15 ||
          (isSettled && !s._wasSettled);
        s._wasSettled = isSettled;

        if (s.isAiBot) {
          if (tgt < 0.26) {
            s._foldArmed = true;
          } else if (s._foldArmed && tgt >= 0.30) {
            s._foldArmed = false;
            s.rollEmotion();
          }
          if (!reduce) s.stepAiTimers(dt);
          if (isCoveredByNext) continue;
          if ((needsInitDraw || !isSettled || !window.__hpScrolling) && drawDue) {
            const key = s.cur + (reduce ? 0 : s.floatTime) + s.emotionIdx * 13;
            if (needsInitDraw || key !== s.last) { s.draw(); s.last = key; s._lastIdleDraw = now; drewSheet = s; }
          }
        } else {
          if (!reduce && s.cur > 0.985) s.spin += dt * 0.5; else s.spin *= decay;
          if (isCoveredByNext) continue;
          if ((needsInitDraw || !isSettled || !window.__hpScrolling) && drawDue) {
            const key = s.cur + s.spin * 7;
            if (needsInitDraw || key !== s.last) { s.draw(); s.last = key; s._lastIdleDraw = now; drewSheet = s; }
          }
        }
      }

      if (drewSheet) {
        // Ignore slow frames during active scroll or within 2s after returning from a background tab
        // (Chromium may reallocate evicted GPU canvas surfaces on wake — never degrade quality or thrash resize())
        if (!window.__hpScrolling && now - lastVisReturn > 2000) {
          animFrames++; if (dt > 0.026) slowFrames++;
          if (animFrames >= 40) {
            if (slowFrames >= 7 && drewSheet.q > 0.55) {
              drewSheet.q = Math.max(0.55, drewSheet.q * 0.82);
              drewSheet.resize();
              drewSheet.last = NaN;
            }
            animFrames = 0; slowFrames = 0;
          }
        }
      }
      oriRaf = requestAnimationFrame(frame);
    }

    let oriSectionObs = null;
    if ('IntersectionObserver' in window) {
      oriInView = false;
      oriSectionObs = new IntersectionObserver(
        (entries) => {
          oriInView = Boolean(entries[0] && entries[0].isIntersecting);
          if (oriInView) {
            // Pre-render all 4 mini shapes & 4 pillar shapes as soon as user reaches section above (#chuyen-dich)
            for (let i = 0; i < allSheets.length; i++) {
              const sh = allSheets[i];
              if (Number.isNaN(sh.last)) {
                sh.resize();
                if (Number.isNaN(sh.last)) {
                  sh.draw();
                  sh.last = sh.isAiBot ? sh.floatTime : sh.spin;
                }
              }
            }
            ensureOriRaf();
          } else if (oriRaf) {
            cancelAnimationFrame(oriRaf);
            oriRaf = 0;
          }
        },
        { rootMargin: '1200px 0px 200px 0px', threshold: 0 }
      );
      oriSectionObs.observe(root);
    } else {
      ensureOriRaf();
    }

    const onOriVisibility = () => {
      if (document.hidden) {
        lastT = 0;
        if (oriRaf) {
          cancelAnimationFrame(oriRaf);
          oriRaf = 0;
        }
      } else {
        lastVisReturn = performance.now();
        lastT = 0;
        animFrames = 0;
        slowFrames = 0;
        ensureOriRaf();
      }
    };
    document.addEventListener('visibilitychange', onOriVisibility);

    addCleanup(() => {
      oriDisposed = true;
      delete window.__triggerOriIntroDwell;
      if (oriRaf) cancelAnimationFrame(oriRaf);
      if (pointerLookRaf) cancelAnimationFrame(pointerLookRaf);
      if (oriSectionObs) oriSectionObs.disconnect();
      document.removeEventListener('visibilitychange', onOriVisibility);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('pointermove', onPointerLook);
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

  function initChampionshipPodium() {
    const arena = document.getElementById('bang-vang');
    const podium = document.getElementById('champPodium');
    if (!arena || !podium) return;

    // 12 Subject wireframe SVG paths matching DiagnosticGateOverlay magic ring
    const MAGIC_SUBJECT_PATHS = [
      '<path d="M18 4H7l6 8-6 8h11"/>',
      '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/><circle cx="11" cy="11" r="1.5"/>',
      '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
      '<circle cx="12" cy="12" r="1"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-45 12 12)"/>',
      '<polygon points="12 2.5 20.2 7.25 20.2 16.75 12 21.5 3.8 16.75 3.8 7.25"/><circle cx="12" cy="12" r="4.2"/>',
      '<path d="M4 4c5 0 5 16 10 16s5-16 6-16"/><path d="M20 20c-5 0-5-16-10-16s-5 16-6 16"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="16" x2="17" y2="16"/>',
      '<line x1="3" y1="21" x2="21" y2="21"/><line x1="6" y1="18" x2="6" y2="10"/><line x1="10" y1="18" x2="10" y2="10"/><line x1="14" y1="18" x2="14" y2="10"/><line x1="18" y1="18" x2="18" y2="10"/><polygon points="12 3 20 8 4 8"/>',
      '<circle cx="12" cy="12" r="9.5"/><line x1="2.5" y1="12" x2="21.5" y2="12"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/>',
      '<polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/><line x1="13.5" y1="5" x2="10.5" y2="19"/>',
      '<line x1="12" y1="3" x2="12" y2="21"/><line x1="7" y1="21" x2="17" y2="21"/><path d="M4 7h16"/><path d="M4 7l-2 6h4l-2-6z"/><path d="M20 7l-2 6h4l-2-6z"/>',
      '<path d="M12 2L4 21"/><path d="M12 2l8 19"/><circle cx="12" cy="5.5" r="1.7"/><path d="M6.5 15a8 8 0 0 0 11 0"/>',
      '<polygon points="12 3 21 19 3 19"/><line x1="2" y1="13" x2="8.5" y2="11"/><line x1="15.5" y1="11" x2="22" y2="9"/><line x1="16.5" y1="13" x2="22" y2="14"/>'
    ];

    const slotsHtml = MAGIC_SUBJECT_PATHS.map((paths, idx) => {
      const deg = idx * 30;
      return `<div class="cyl-magic-slot" style="--angle:${deg}deg"><div class="cyl-magic-glyph"><div class="cyl-magic-glyph-upright"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${paths}</svg></div></div></div>`;
    }).join('');

    const magicCircleMarkup = `
      <div class="cyl-magic-track-outer"></div>
      <div class="cyl-magic-track-inner"></div>
      <div class="cyl-magic-ticks"></div>
      <div class="cyl-magic-rotator">${slotsHtml}</div>
    `;

    document.querySelectorAll('#bang-vang .cyl-magic-floor').forEach((floorEl) => {
      floorEl.innerHTML = magicCircleMarkup;
    });

    const getInitials = (fullname) => {
      if (!fullname) return 'HV';
      const parts = fullname.trim().split(/\s+/);
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const formatGems = (val) => {
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0) return '0';
      return Number.isInteger(n) ? String(n) : n.toFixed(1);
    };

    const FALLBACK_TOP3 = [
      { fullname: 'Nguyễn Minh Khôi', gradeLevel: '12', totalExams: 14, avgScore: 9.85, points: 240, avatarUrl: null },
      { fullname: 'Trần Khánh Linh', gradeLevel: '12', totalExams: 12, avgScore: 9.60, points: 195, avatarUrl: null },
      { fullname: 'Lê Hoàng Nam', gradeLevel: '11', totalExams: 11, avgScore: 9.50, points: 170, avatarUrl: null }
    ];

    let currentTop3 = FALLBACK_TOP3.slice();
    let hasAnimatedCountUp = false;

    const animateGemCounter = (el, targetVal, delayMs) => {
      if (!el) return;
      const target = Math.max(0, Number(targetVal) || 0);
      if (prefersReducedMotion) {
        el.textContent = `${formatGems(target)} Ngọc Tri Thức`;
        return;
      }
      setTimeout(() => {
        const dur = 760;
        const startT = performance.now();
        const isDecimal = !Number.isInteger(target);
        let lastStr = el.textContent;
        const step = (now) => {
          const p = Math.min(1, (now - startT) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          const cur = target * eased;
          const nextStr = p < 1
            ? `${isDecimal ? cur.toFixed(1) : Math.round(cur)} Ngọc Tri Thức`
            : `${formatGems(target)} Ngọc Tri Thức`;
          if (nextStr !== lastStr) {
            lastStr = nextStr;
            el.textContent = nextStr;
          }
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, delayMs);
    };

    const renderTop3 = (rows, runCountAnim = false) => {
      [1, 2, 3].forEach((rankIdx) => {
        const d = rows[rankIdx - 1] || FALLBACK_TOP3[rankIdx - 1];
        const av = document.getElementById('chAvatar' + rankIdx);
        const nm = document.getElementById('chName' + rankIdx);
        const meta = document.getElementById('chSchool' + rankIdx);
        const gm = document.getElementById('chGems' + rankIdx);
        const initials = getInitials(d.fullname);

        if (av) {
          av.innerHTML = '';
          const url = typeof d.avatarUrl === 'string' ? d.avatarUrl.trim() : '';
          if (url && (/^https?:\/\//i.test(url) || url.startsWith('/'))) {
            const img = document.createElement('img');
            img.src = url;
            img.alt = d.fullname || '';
            img.onerror = () => { av.textContent = initials; };
            av.appendChild(img);
          } else {
            av.textContent = initials;
          }
        }
        if (nm) nm.textContent = d.fullname || 'Học viên Schoolify';
        if (meta) {
          const gradeStr = d.gradeLevel ? `Lớp ${d.gradeLevel}` : 'THPT';
          const examsCount = Number.isFinite(Number(d.totalExams)) ? Number(d.totalExams) : 0;
          const avg = Number(d.avgScore || 0).toFixed(2);
          meta.textContent = `${gradeStr} • ${examsCount} đề • TB ${avg}đ`;
        }
        if (gm) {
          const pts = d.points != null ? Number(d.points) : 0;
          if (runCountAnim) {
            const delay = rankIdx === 3 ? 220 : rankIdx === 2 ? 380 : 540;
            animateGemCounter(gm, pts, delay);
          } else {
            gm.textContent = `${formatGems(pts)} Ngọc Tri Thức`;
          }
        }
        const podiumEl = document.querySelector(`.cyl-podium--${rankIdx}`);
        if (podiumEl && !podiumEl.dataset.pyramidApplied) {
          const stage = podiumEl.querySelector('.cyl-stage, .cyl-pedestal, .cyl-drum');
          if (stage) {
            const accent = rankIdx === 1 ? '#F59E0B' : rankIdx === 2 ? '#00B8DD' : '#94A3B8';
            const w = rankIdx === 1 ? 208 : 176;
            const h = rankIdx === 1 ? 144 : 120;
            stage.innerHTML = `<svg viewBox="0 0 200 130" width="${w}" height="${h}" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;margin:0 auto;filter:drop-shadow(0 4px 10px rgba(15,23,42,0.08))"><ellipse cx="100" cy="98" rx="86" ry="20" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5"/><polygon points="100,10 18,92 100,108" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1"/><polygon points="100,10 182,92 100,108" fill="#E2E8F0" stroke="#CBD5E1" stroke-width="1"/><polygon points="100,10 76,98 100,112" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="0.8"/><polygon points="100,10 124,98 100,112" fill="#CBD5E1" stroke="#94A3B8" stroke-width="0.8"/><polygon points="100,10 92,32 100,36 108,32" fill="${accent}"/></svg>`;
            podiumEl.dataset.pyramidApplied = '1';
          }
        }
      });
    };

    renderTop3(currentTop3, false);

    // Trigger staggered pop-up + gem count-up when entering viewport
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !hasAnimatedCountUp) {
              hasAnimatedCountUp = true;
              arena.classList.add('is-visible');
              renderTop3(currentTop3, true);
              obs.unobserve(arena);
            }
          });
        },
        { threshold: 0.22 }
      );
      obs.observe(arena);
      addCleanup(() => obs.disconnect());
    } else {
      arena.classList.add('is-visible');
    }

    // Load live Top 3 VIPs from Backend API
    fetch('/api/v1/catalog/leaderboard')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!isHomepageActive || !json?.success || !Array.isArray(json?.data) || !json.data.length) return;
        const liveTop = json.data.slice(0, 3);
        while (liveTop.length < 3) {
          liveTop.push(FALLBACK_TOP3[liveTop.length]);
        }
        runWhenNotScrolling(() => {
          currentTop3 = liveTop;
          renderTop3(currentTop3, hasAnimatedCountUp);
        });
      })
      .catch(() => {});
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

    const supportsScrollTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline: scroll()');

    const renderProgress = (scrollYVal) => {
      rafPending = false;
      const scrollTop = typeof scrollYVal === 'number'
        ? scrollYVal
        : (window.scrollY || document.documentElement.scrollTop || 0);
      if (!supportsScrollTimeline) {
        const pct = Math.max(0, Math.min(100, (scrollTop / cachedDocHeight) * 100));
        progressFill.style.transform = `translate3d(${(pct - 100).toFixed(2)}%, 0, 0)`;
      }
      const isActive = scrollTop > 12;
      if (isActive !== lastActive) {
        lastActive = isActive;
        progressWrap.classList.toggle('is-active', isActive);
      }
    };

    const onResizeProgress = () => {
      recalcDocHeight();
      renderProgress();
    };

    recalcDocHeight();
    renderProgress();
    const lateTimer = setTimeout(recalcDocHeight, 600);
    let progressRo = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      progressRo = new ResizeObserver(recalcDocHeight);
      progressRo.observe(document.body);
    }
    const unsubProgressScroll = subscribeScrollFrame(renderProgress);
    window.addEventListener('resize', onResizeProgress, { passive: true });
    addCleanup(() => {
      clearTimeout(lateTimer);
      if (progressRo) progressRo.disconnect();
      unsubProgressScroll();
      window.removeEventListener('resize', onResizeProgress);
    });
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

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'scroll-step-btn scroll-step-btn--up';
    prevBtn.id = 'prevSectionBtn';
    prevBtn.setAttribute('aria-label', 'Lên 1 section trước');
    prevBtn.title = 'Lên 1 section';
    prevBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';

    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = 'auto-scroll-btn';
    autoBtn.id = 'autoScrollBtn';
    autoBtn.setAttribute('aria-pressed', 'false');
    autoBtn.setAttribute('aria-label', 'Bật chế độ tự động lướt');
    autoBtn.title = 'Tự động lướt trang';
    autoBtn.innerHTML =
      '<svg class="auto-scroll-btn__icon auto-scroll-btn__icon--play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.2 5.5c0-.9.98-1.45 1.75-.98l8.6 5.25c.74.45.74 1.51 0 1.96l-8.6 5.25c-.77.47-1.75-.08-1.75-.98V5.5z"/></svg>' +
      '<svg class="auto-scroll-btn__icon auto-scroll-btn__icon--pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'scroll-step-btn scroll-step-btn--down';
    nextBtn.id = 'nextSectionBtn';
    nextBtn.setAttribute('aria-label', 'Xuống 1 section tiếp theo');
    nextBtn.title = 'Xuống 1 section';
    nextBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

    dock.appendChild(prevBtn);
    dock.appendChild(autoBtn);
    dock.appendChild(nextBtn);

    const checkChatState = () => {
      const chatOpen = document.querySelector('[data-chat-open]');
      dock.classList.toggle('is-chat-open', Boolean(chatOpen));
      if (chatOpen) {
        if (autoActive) stopAuto(false, true);
        if (stepActive) stopStep();
      }
    };

    let cachedMaxScroll = 0;
    const recalcMaxScroll = () => {
      cachedMaxScroll = Math.max(
        0,
        Math.max(
          document.body ? document.body.scrollHeight : 0,
          document.documentElement ? document.documentElement.scrollHeight : 0
        ) - (window.innerHeight || 900)
      );
    };
    recalcMaxScroll();
    const getMaxScroll = () => cachedMaxScroll || (recalcMaxScroll(), cachedMaxScroll);

    let lastBackVisible = null;
    let lastAtTop = null;
    let lastAtBottom = null;
    const onScroll = (scrollYVal) => {
      const y = typeof scrollYVal === 'number'
        ? scrollYVal
        : (window.scrollY || document.documentElement.scrollTop || 0);
      const vis = y > 560;
      if (vis !== lastBackVisible) {
        lastBackVisible = vis;
        backBtn.classList.toggle('is-visible', vis);
      }
      const atTop = y <= 24;
      if (atTop !== lastAtTop) {
        lastAtTop = atTop;
        prevBtn.disabled = atTop;
      }
      const atBottom = y >= cachedMaxScroll - 24;
      if (atBottom !== lastAtBottom) {
        lastAtBottom = atBottom;
        nextBtn.disabled = atBottom;
      }
    };

    let autoActive = false;
    let autoDwellTimer = 0;
    let autoFinishTimer = 0;
    let stepActive = false;
    let stepTargetY = null;

    const getScrollY = () => window.scrollY || document.documentElement.scrollTop || 0;

    // Fast direct integer CSS-pixel scroll write (zero forced-layout read of body.scrollTop!)
    const setInstantScrollY = (val) => {
      const top = Math.max(0, Math.round(val));
      document.documentElement.scrollTop = top;
    };

    // Single VSync-timestamped smooth glide engine state (declared before Hz calibration)
    let glideActive = false;
    let glideCurY = 0;
    let glideTargetY = 0;
    let glideSpeed = 0;
    let glideBaseSpeed = 480;
    let glideCruiseSpeed = 480;
    let glideLastVsync = 0;
    let glideLastWrittenY = -1;
    let glideOnDone = null;
    let glideRaf = 0;
    let glideLiveSamples = [];
    let glideFastStreak = 0;
    let glideSlowStreak = 0;
    let scrollTriggerMaxY = 0;

    // Calibrate true hardware refresh rate (30/60/75/90/120/144/165/180/240Hz) immediately AND
    // self-heal bidirectionally from live VSync timestamps during glide so clicking Auto-Scroll
    // right after Ctrl+F5 OR after returning from a long-backgrounded/power-throttled tab NEVER
    // gets stuck on a stale Hz!
    let displayHz = 60;
    let nominalDt = 1 / 60;
    let hzCalibrated = false;
    let calRaf = 0;
    let calRecheckTimer = 0;
    let visRecalTimer = 0;
    const STD_HZ = [30, 60, 75, 90, 120, 144, 165, 180, 240];

    const snapSpeedToHz = (speedPx) => {
      const stepCss = Math.max(1, Math.round(speedPx / displayHz));
      return stepCss * displayHz;
    };

    const detectHzFromSamples = (rawSamples) => {
      const sorted = rawSamples.slice().sort((a, b) => a - b);
      const fastMs = sorted[Math.floor(sorted.length * 0.25)] || 16.667;
      const rawHz = 1000 / fastMs;
      let best = Math.max(30, Math.min(240, Math.round(rawHz)));
      for (let i = 0; i < STD_HZ.length; i++) {
        if (Math.abs(rawHz - STD_HZ[i]) / STD_HZ[i] < 0.08) {
          best = STD_HZ[i];
          break;
        }
      }
      return best;
    };

    const applyDetectedHz = (best) => {
      const changed = best !== displayHz || !hzCalibrated;
      displayHz = best;
      nominalDt = 1 / best;
      hzCalibrated = true;
      window.__hpDisplayHz = best;
      if (changed && glideActive && glideBaseSpeed > 0) {
        const nextCruise = snapSpeedToHz(glideBaseSpeed);
        if (glideSpeed >= glideCruiseSpeed * 0.92) {
          glideSpeed = nextCruise;
        }
        glideCruiseSpeed = nextCruise;
      }
    };

    const runHzCalibration = (targetSamples) => {
      if (!isHomepageActive || document.hidden) return;
      if (calRaf) {
        cancelAnimationFrame(calRaf);
        calRaf = 0;
      }
      const samples = [];
      let prev = 0;
      const sample = (now) => {
        calRaf = 0;
        if (!isHomepageActive || document.hidden) return;
        if (prev > 0) {
          const d = now - prev;
          if (d >= 3.5 && d <= 38) samples.push(d);
        }
        prev = now;
        if (samples.length < targetSamples) {
          calRaf = requestAnimationFrame(sample);
          return;
        }
        applyDetectedHz(detectHzFromSamples(samples));
      };
      calRaf = requestAnimationFrame(sample);
    };

    // Immediate fast lock (~50-100ms) + post-settle confirmation pass at 1200ms
    runHzCalibration(6);
    calRecheckTimer = setTimeout(() => {
      if (!isHomepageActive || glideActive) return;
      runHzCalibration(10);
    }, 1200);

    const refreshScrollTriggerBound = () => {
      const impactEl = document.getElementById('tac-dong');
      scrollTriggerMaxY = impactEl
        ? Math.round(impactEl.getBoundingClientRect().bottom + getScrollY() + 240)
        : 0;
      window.__hpScrollTriggerMaxY = scrollTriggerMaxY;
    };

    const detachGlideLoop = () => {
      if (glideRaf) {
        cancelAnimationFrame(glideRaf);
        glideRaf = 0;
      }
    };

    const cancelActiveGlide = () => {
      glideActive = false;
      glideOnDone = null;
      glideSpeed = 0;
      glideLastVsync = 0;
      glideLastWrittenY = -1;
      detachGlideLoop();
    };

    function glideTick(vsyncNow) {
      glideRaf = 0;
      if (!glideActive || !isHomepageActive) return;

      const rawMs = glideLastVsync ? vsyncNow - glideLastVsync : 0;
      glideLastVsync = vsyncNow;

      // Bidirectional live VSync self-calibration: handles instant Auto-Scroll clicks right after Ctrl+F5,
      // recovers upward if startup frame drops under-estimated a 120/144/165Hz monitor, AND adapts downward
      // if DWM / Chrome power saver lowers effective VSync cadence after backgrounding/idle.
      if (rawMs >= 3.5 && rawMs <= 38) {
        if (!hzCalibrated) {
          glideLiveSamples.push(rawMs);
          if (glideLiveSamples.length >= 6) {
            applyDetectedHz(detectHzFromSamples(glideLiveSamples));
            glideLiveSamples.length = 0;
          }
        } else if (rawMs < nominalDt * 1000 * 0.72) {
          glideSlowStreak = 0;
          if (glideFastStreak === 0) glideLiveSamples.length = 0;
          glideFastStreak++;
          glideLiveSamples.push(rawMs);
          if (glideFastStreak >= 4) {
            applyDetectedHz(detectHzFromSamples(glideLiveSamples));
            glideFastStreak = 0;
            glideLiveSamples.length = 0;
          }
        } else if (rawMs > nominalDt * 1000 * 1.38) {
          glideFastStreak = 0;
          if (glideSlowStreak === 0) glideLiveSamples.length = 0;
          glideSlowStreak++;
          glideLiveSamples.push(rawMs);
          if (glideSlowStreak >= 6) {
            applyDetectedHz(detectHzFromSamples(glideLiveSamples));
            glideSlowStreak = 0;
            glideLiveSamples.length = 0;
          }
        } else {
          glideFastStreak = 0;
          glideSlowStreak = 0;
          if (glideLiveSamples.length) glideLiveSamples.length = 0;
        }
      }

      const rawDt = rawMs > 0 ? rawMs / 1000 : nominalDt;
      // Before Hz locks, trust the raw hardware VSync timestamp directly (never clamp 144/165Hz up to 8.33ms!).
      // Once locked, snap normal VSync ticks to exact nominalDt for identical integer px/frame steps,
      // and clamp dropped-frame catch-up cleanly so a GPU hiccup never teleports.
      const maxCatchupDt = Math.max(0.022, nominalDt * 1.35);
      const dt = !hzCalibrated
        ? Math.min(0.036, Math.max(0.0035, rawDt))
        : rawDt >= nominalDt * 0.65 && rawDt <= nominalDt * 1.35
          ? nominalDt
          : Math.min(maxCatchupDt, Math.max(nominalDt * 0.5, rawDt));

      const delta = glideTargetY - glideCurY;
      const rem = Math.abs(delta);
      const sign = delta >= 0 ? 1 : -1;

      if (rem <= 1.2) {
        const doneFn = glideOnDone;
        setInstantScrollY(glideTargetY);
        if (window.ScrollTrigger && glideTargetY <= scrollTriggerMaxY) {
          window.ScrollTrigger.update();
        }
        glideActive = false;
        glideOnDone = null;
        glideSpeed = 0;
        glideLastVsync = 0;
        glideLastWrittenY = -1;
        detachGlideLoop();
        if (typeof window.__hpResumeAfterGlide === 'function') window.__hpResumeAfterGlide();
        if (typeof doneFn === 'function') doneFn();
        return;
      }

      const brakeDist = Math.min(135, Math.max(68, glideCruiseSpeed * 0.26));
      let desiredSpeed = glideCruiseSpeed;
      if (rem < brakeDist) {
        const minFloor = Math.max(displayHz, 120);
        desiredSpeed = Math.max(minFloor, glideCruiseSpeed * Math.sin((Math.PI * 0.5) * (rem / brakeDist)));
      }

      if (desiredSpeed > glideSpeed) {
        glideSpeed += (desiredSpeed - glideSpeed) * (1 - Math.exp(-11.5 * dt));
        if (Math.abs(glideCruiseSpeed - glideSpeed) <= glideCruiseSpeed * 0.015) {
          glideSpeed = glideCruiseSpeed;
        }
      } else {
        glideSpeed = desiredSpeed;
      }

      const move = Math.min(rem, glideSpeed * dt);
      glideCurY += sign * move;

      const nextY = Math.round(glideCurY);
      if (nextY !== glideLastWrittenY) {
        glideLastWrittenY = nextY;
        setInstantScrollY(nextY);
        if (window.ScrollTrigger && nextY <= scrollTriggerMaxY) {
          window.ScrollTrigger.update();
        }
      }

      if (glideActive) {
        glideRaf = requestAnimationFrame(glideTick);
      }
    }

    const glideToY = (targetY, baseSpeedPx, onDone, preserveMomentum) => {
      const clampedY = Math.max(0, Math.min(getMaxScroll(), Math.round(targetY)));

      if (prefersReducedMotion || Math.abs(getScrollY() - clampedY) <= 3) {
        cancelActiveGlide();
        setInstantScrollY(clampedY);
        if (typeof onDone === 'function') onDone();
        return;
      }

      const baseSpeed = baseSpeedPx || 480;
      const exactSpeed = snapSpeedToHz(baseSpeed);

      if (glideActive && preserveMomentum) {
        const prevDir = Math.sign(glideTargetY - glideCurY);
        const nextDir = Math.sign(clampedY - glideCurY);
        glideTargetY = clampedY;
        glideBaseSpeed = baseSpeed;
        glideCruiseSpeed = exactSpeed;
        glideOnDone = onDone || null;
        if (prevDir !== 0 && nextDir !== 0 && prevDir !== nextDir) {
          glideSpeed = Math.min(glideSpeed, exactSpeed * 0.35);
        }
        return;
      }

      detachGlideLoop();
      if (typeof window.__hpPauseForScroll === 'function') window.__hpPauseForScroll();
      refreshScrollTriggerBound();
      glideActive = true;
      glideCurY = getScrollY();
      glideTargetY = clampedY;
      glideBaseSpeed = baseSpeed;
      glideCruiseSpeed = exactSpeed;
      glideSpeed = Math.min(exactSpeed, Math.max(displayHz * 2, exactSpeed * 0.28));
      glideLastVsync = 0;
      glideLastWrittenY = Math.round(glideCurY);
      glideLiveSamples.length = 0;
      glideFastStreak = 0;
      glideSlowStreak = 0;
      glideOnDone = onDone || null;
      glideRaf = requestAnimationFrame(glideTick);
    };

    const setAutoUi = (on) => {
      autoBtn.classList.toggle('is-active', on);
      autoBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      autoBtn.setAttribute(
        'aria-label',
        on ? 'Tạm dừng tự động lướt' : 'Bật chế độ tự động lướt'
      );
      autoBtn.title = on ? 'Tạm dừng tự lướt' : 'Tự động lướt trang';
    };

    function stopStep() {
      if (!stepActive && stepTargetY === null) return;
      stepActive = false;
      stepTargetY = null;
      cancelActiveGlide();
      prevBtn.classList.remove('is-stepping');
      nextBtn.classList.remove('is-stepping');
    }

    const buildSectionStops = (forTour) => {
      const y = getScrollY();
      const vh = window.innerHeight || 900;
      const isMobile = window.innerWidth < 768;
      const maxScroll = getMaxScroll();
      const headerOffset = isMobile ? 68 : 88;
      const raw = [{ y: 0, speed: 540, dwellMs: 1600 }];

      const addStop = (posY, onArrive, speed, dwellMs) => {
        if (!Number.isFinite(posY)) return;
        raw.push({
          y: Math.max(0, Math.min(maxScroll, Math.round(posY))),
          onArrive,
          speed: speed || (isMobile ? 420 : 480),
          dwellMs: dwellMs || 2400,
        });
      };

      const chuyenDich = document.getElementById('chuyen-dich');
      if (chuyenDich) {
        const cdRect = chuyenDich.getBoundingClientRect();
        const cdTop = Math.max(0, cdRect.top + y);
        const pinDist =
          chuyenDich.offsetHeight > vh
            ? chuyenDich.offsetHeight - vh
            : isMobile
              ? vh * 0.85
              : vh * 2.5;
        // Màn 1: Máy bay TO quét qua êm ái -> "Chuẩn ma trận 2025" (chờ 1s)
        addStop(cdTop + Math.round(pinDist * 0.44), null, isMobile ? 300 : 360, 1000);
        // Màn 2: Đội hình 9 máy bay 1-3-5 -> "9 Tia sáng & Gia Sư AI 24/7" (chờ 1s)
        addStop(cdTop + Math.round(pinDist * 0.74), null, isMobile ? 300 : 300, 1000);
      }

      const oriSection = document.getElementById('cong-nghe');
      const oriBarPx = oriSection ? parseFloat(getComputedStyle(oriSection).getPropertyValue('--ori-bar')) || 80 : 80;
      const oriFoldPx = oriSection ? parseFloat(getComputedStyle(oriSection).getPropertyValue('--ori-fold')) || 300 : 300;
      const oriIntroEl = document.querySelector('#cong-nghe .ori-pillar.ori-intro');
      if (oriIntroEl) {
        const ir = oriIntroEl.getBoundingClientRect();
        addStop(
          ir.top + y - oriBarPx + 50,
          () => {
            if (typeof window.__triggerOriIntroDwell === 'function') {
              window.__triggerOriIntroDwell();
            }
          },
          isMobile ? 480 : 600,
          2500
        );
      }

      document.querySelectorAll('#cong-nghe .ori-pillar[data-sheet]').forEach((el) => {
        const r = el.getBoundingClientRect();
        const isAi = el.dataset.sheet === 'soccer' || el.dataset.sheet === 'aiBot';
        addStop(r.top + y - oriBarPx + oriFoldPx * 0.85, null, isMobile ? 440 : 540, isAi ? 2900 : 2500);
      });

      const impactEl = document.getElementById('tac-dong');
      if (impactEl) {
        const r = impactEl.getBoundingClientRect();
        addStop(
          r.top + y + Math.max(0, (r.height - vh) * (isMobile ? 0.18 : 0.28)),
          () => {
            if (typeof window.__triggerImpactSection === 'function') {
              window.__triggerImpactSection();
            }
          },
          isMobile ? 420 : 540,
          2500
        );
      }

      if (!forTour) {
        ['#bang-vang', '#goi-dang-ky', '#tin-tuc', '#hoi-dap', '#lien-he', '#danh-gia'].forEach((sel) => {
          const el = document.querySelector(sel);
          if (!el) return;
          const r = el.getBoundingClientRect();
          addStop(r.top + y - headerOffset, null, isMobile ? 420 : 480, 2200);
        });
      }

      const closingCta = document.querySelector('section.closing-cta');
      if (closingCta) {
        const box = closingCta.querySelector('.closing-cta__box') || closingCta;
        const r = box.getBoundingClientRect();
        // Trong chế độ Tự lướt (▶): lướt liền mạch một dải êm ái 480 px/s từ sau #tac-dong thẳng tới Closing CTA
        addStop(r.top + y - Math.max(0, (vh - r.height) / 2), null, isMobile ? 420 : 480, 1000);
      }

      if (!forTour && maxScroll > 120) {
        addStop(maxScroll, null, isMobile ? 420 : 480, 1000);
      }

      raw.sort((a, b) => a.y - b.y);
      const stops = [];
      for (let i = 0; i < raw.length; i++) {
        if (!stops.length || raw[i].y - stops[stops.length - 1].y > 40) {
          stops.push(raw[i]);
        }
      }
      return stops;
    };

    const stepSection = (dir) => {
      if (autoActive) stopAuto(false, true);
      const stops = buildSectionStops(false);
      if (!stops.length) return;
      const refY = stepActive && stepTargetY !== null ? stepTargetY : getScrollY();
      let target = null;
      if (dir > 0) {
        for (let i = 0; i < stops.length; i++) {
          if (stops[i].y > refY + 28) {
            target = stops[i];
            break;
          }
        }
      } else {
        for (let i = stops.length - 1; i >= 0; i--) {
          if (stops[i].y < refY - 28) {
            target = stops[i];
            break;
          }
        }
      }
      if (!target) return;

      const wasStepping = stepActive;
      stepActive = true;
      stepTargetY = target.y;
      prevBtn.classList.toggle('is-stepping', dir < 0);
      nextBtn.classList.toggle('is-stepping', dir > 0);

      // Đi lên (▲) giữ tốc độ ổn định êm ái 540 px/s; đi xuống (▼) theo đúng tốc độ từng section
      const stepSpeedPx = dir < 0 ? 540 : target.speed || 480;
      glideToY(
        target.y,
        stepSpeedPx,
        () => {
          const arriveFn = target.onArrive;
          stopStep();
          if (typeof arriveFn === 'function') arriveFn();
        },
        wasStepping
      );
    };

    function stopAuto(finished, silent) {
      if (!autoActive) return;
      autoActive = false;
      clearTimeout(autoDwellTimer);
      clearTimeout(autoFinishTimer);
      autoDwellTimer = 0;
      autoFinishTimer = 0;
      cancelActiveGlide();
      setAutoUi(false);

      checkChatState();
      if (!silent) {
        showAppToast(finished ? 'Đã lướt tới cuối trang.' : 'Đã dừng tự lướt.');
      }
    }

    const startAuto = () => {
      if (autoActive) return;
      if (stepActive) stopStep();

      recalcMaxScroll();
      refreshScrollTriggerBound();
      let stops = buildSectionStops(true);
      if (stops.length < 2) return;
      const lastStop = stops[stops.length - 1];
      let curY = getScrollY();

      if (curY >= lastStop.y - 45) {
        curY = 0;
        setInstantScrollY(0);
        stops = buildSectionStops(true);
      }

      let startIdx = stops.findIndex((s) => s.y > curY + 32);
      if (startIdx < 0) startIdx = stops.length - 1;

      autoActive = true;
      setAutoUi(true);
      if (typeof window.__hpPauseForScroll === 'function') window.__hpPauseForScroll();
      showAppToast('Tự lướt đã bật — chạm hoặc cuộn để dừng.');

      const runTourStep = (idx) => {
        if (!autoActive) return;
        if (idx >= stops.length) {
          autoFinishTimer = setTimeout(() => {
            if (autoActive) stopAuto(true, false);
          }, 900);
          return;
        }
        const stop = stops[idx];
        glideToY(
          stop.y,
          stop.speed || 480,
          () => {
            if (!autoActive) return;
            if (typeof stop.onArrive === 'function') stop.onArrive();
            if (idx >= stops.length - 1) {
              autoFinishTimer = setTimeout(() => {
                if (autoActive) stopAuto(true, false);
              }, 900);
              return;
            }
            autoDwellTimer = setTimeout(() => {
              if (autoActive) runTourStep(idx + 1);
            }, stop.dwellMs || 2400);
          },
          false
        );
      };

      runTourStep(startIdx);
    };

    const heroPlane = document.getElementById('heroShipRig');
    const onHeroPlaneClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (autoActive) stopAuto(false, false, true);
      else startAuto();
    };
    const onHeroPlaneKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (autoActive) stopAuto(false, false, true);
        else startAuto();
      }
    };
    if (heroPlane) {
      heroPlane.addEventListener('click', onHeroPlaneClick);
      heroPlane.addEventListener('keydown', onHeroPlaneKey);
    }

    // Custom "click!" pointer cursor when hovering #heroShipRig on desktop
    const heroCursor = document.getElementById('heroPlaneCursor');
    const finePointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    let cursorVisible = false;
    let cursorPressed = false;
    let lastCursorX = -999;
    let lastCursorY = -999;

    const syncCursorTransform = () => {
      if (!heroCursor) return;
      const sc = !cursorVisible ? 0.76 : cursorPressed ? 0.88 : 1;
      heroCursor.style.transform = `translate3d(${lastCursorX}px, ${lastCursorY}px, 0) translate(-50%, -50%) scale(${sc})`;
    };

    const hideHeroCursor = () => {
      if (!heroCursor || !cursorVisible) return;
      cursorVisible = false;
      cursorPressed = false;
      heroCursor.classList.remove('is-visible');
      syncCursorTransform();
    };

    const onPlanePointerEnter = (e) => {
      if (!heroCursor || e.pointerType === 'touch' || !finePointerMq.matches) return;
      lastCursorX = e.clientX;
      lastCursorY = e.clientY;
      cursorVisible = true;
      heroCursor.classList.toggle('is-active-tour', autoActive);
      heroCursor.classList.add('is-visible');
      syncCursorTransform();
    };

    const onPlanePointerMove = (e) => {
      if (!heroCursor || e.pointerType === 'touch' || !finePointerMq.matches) return;
      lastCursorX = e.clientX;
      lastCursorY = e.clientY;
      if (!cursorVisible) {
        cursorVisible = true;
        heroCursor.classList.add('is-visible');
      }
      heroCursor.classList.toggle('is-active-tour', autoActive);
      syncCursorTransform();
    };

    const onPlanePointerDown = (e) => {
      if (!cursorVisible || e.pointerType === 'touch') return;
      cursorPressed = true;
      syncCursorTransform();
    };

    const onPlanePointerUp = () => {
      if (!cursorVisible) return;
      cursorPressed = false;
      if (heroCursor) heroCursor.classList.toggle('is-active-tour', autoActive);
      syncCursorTransform();
    };

    const onWindowScrollHideCursor = () => {
      if (!cursorVisible || !heroPlane) return;
      const r = heroPlane.getBoundingClientRect();
      if (
        lastCursorX < r.left ||
        lastCursorX > r.right ||
        lastCursorY < r.top ||
        lastCursorY > r.bottom
      ) {
        hideHeroCursor();
      }
    };

    let unsubHideCursorScroll = null;
    if (heroPlane && heroCursor) {
      heroPlane.addEventListener('pointerenter', onPlanePointerEnter, { passive: true });
      heroPlane.addEventListener('pointermove', onPlanePointerMove, { passive: true });
      heroPlane.addEventListener('pointerleave', hideHeroCursor, { passive: true });
      heroPlane.addEventListener('pointerdown', onPlanePointerDown, { passive: true });
      window.addEventListener('pointerup', onPlanePointerUp, { passive: true });
      unsubHideCursorScroll = subscribeScrollFrame(onWindowScrollHideCursor);
      window.addEventListener('blur', hideHeroCursor);
    }

    const onPrevClick = () => stepSection(-1);
    const onNextClick = () => stepSection(1);
    const onAutoClick = () => {
      if (stepActive) stopStep(false);
      if (autoActive) stopAuto(false, false, true);
      else startAuto();
    };
    const onBackClick = () => {
      if (stepActive) stopStep(false);
      stopAuto(false, true, false);
      cancelActiveGlide(false);
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'instant' : 'smooth' });
    };

    prevBtn.addEventListener('click', onPrevClick);
    nextBtn.addEventListener('click', onNextClick);
    autoBtn.addEventListener('click', onAutoClick);
    backBtn.addEventListener('click', onBackClick);

    const onUserInput = (e) => {
      if (e && e.target && e.target.nodeType === 1) {
        if (dock.contains(e.target)) return;
        if (heroPlane && heroPlane.contains(e.target)) return;
      }
      const shouldFreeze = Boolean(e && e.type === 'pointerdown');
      if (stepActive) stopStep(shouldFreeze);
      if (!autoActive) return;
      stopAuto(false, false, shouldFreeze);
    };
    const onKeyInput = (e) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
        onUserInput(e);
      }
    };

    const onDockResize = () => {
      recalcMaxScroll();
      refreshScrollTriggerBound();
      checkChatState();
      onScroll();
    };
    let dockRo = null;
    let dockRecalcQueued = false;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      dockRo = new ResizeObserver(() => {
        if (dockRecalcQueued) return;
        dockRecalcQueued = true;
        runWhenNotScrolling(() => {
          dockRecalcQueued = false;
          recalcMaxScroll();
          refreshScrollTriggerBound();
        });
      });
      dockRo.observe(document.body);
    }
    refreshScrollTriggerBound();
    window.addEventListener('wheel', onUserInput, { passive: true });
    window.addEventListener('touchstart', onUserInput, { passive: true });
    window.addEventListener('pointerdown', onUserInput, { passive: true });
    window.addEventListener('keydown', onKeyInput);
    const unsubDockScroll = subscribeScrollFrame(onScroll);
    const onDockVisibilityChange = () => {
      if (!isHomepageActive) return;
      if (document.hidden) {
        if (visRecalTimer) {
          clearTimeout(visRecalTimer);
          visRecalTimer = 0;
        }
        if (calRaf) {
          cancelAnimationFrame(calRaf);
          calRaf = 0;
        }
        if (stepActive) stopStep();
        if (autoActive) stopAuto(false, true);
        cancelActiveGlide();
      } else {
        glideLastVsync = 0;
        glideFastStreak = 0;
        glideSlowStreak = 0;
        glideLiveSamples.length = 0;
        recalcMaxScroll();
        refreshScrollTriggerBound();
        if (visRecalTimer) clearTimeout(visRecalTimer);
        // Let Chromium compositor finish waking the tab, then re-lock true hardware VSync Hz
        visRecalTimer = setTimeout(() => {
          visRecalTimer = 0;
          if (!isHomepageActive || document.hidden || glideActive) return;
          runHzCalibration(8);
        }, 180);
      }
    };
    document.addEventListener('visibilitychange', onDockVisibilityChange);
    window.addEventListener('resize', onDockResize, { passive: true });
    const dockTimer = setInterval(() => {
      if (!document.hidden && !autoActive && !stepActive) checkChatState();
    }, 500);

    onScroll();
    checkChatState();

    addCleanup(() => {
      clearTimeout(calRecheckTimer);
      clearTimeout(visRecalTimer);
      if (calRaf) cancelAnimationFrame(calRaf);
      document.removeEventListener('visibilitychange', onDockVisibilityChange);
      stopStep();
      stopAuto(false, true);
      cancelActiveGlide();
      clearInterval(dockTimer);
      delete window.__hpScrollTriggerMaxY;
      if (dockRo) dockRo.disconnect();
      prevBtn.removeEventListener('click', onPrevClick);
      nextBtn.removeEventListener('click', onNextClick);
      autoBtn.removeEventListener('click', onAutoClick);
      backBtn.removeEventListener('click', onBackClick);
      if (heroPlane) {
        heroPlane.removeEventListener('click', onHeroPlaneClick);
        heroPlane.removeEventListener('keydown', onHeroPlaneKey);
        heroPlane.removeEventListener('pointerenter', onPlanePointerEnter);
        heroPlane.removeEventListener('pointermove', onPlanePointerMove);
        heroPlane.removeEventListener('pointerleave', hideHeroCursor);
        heroPlane.removeEventListener('pointerdown', onPlanePointerDown);
      }
      window.removeEventListener('pointerup', onPlanePointerUp);
      if (unsubHideCursorScroll) unsubHideCursorScroll();
      window.removeEventListener('blur', hideHeroCursor);
      window.removeEventListener('wheel', onUserInput);
      window.removeEventListener('touchstart', onUserInput);
      window.removeEventListener('pointerdown', onUserInput);
      window.removeEventListener('keydown', onKeyInput);
      unsubDockScroll();
      window.removeEventListener('resize', onDockResize);
      if (dock.parentNode) {
        dock.parentNode.insertBefore(backBtn, dock);
        dock.parentNode.removeChild(dock);
      }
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
    const newsSection = document.getElementById('tin-tuc');
    if (!newsSection || newsSection.dataset.newsManaged === 'react') return;

    const newsGrid = newsSection.querySelector('.news-grid');
    const filterBtns = newsSection.querySelectorAll('.news-filter-btn[data-filter]');

    function bindSpotlightAndFilters() {
      // CargoKite Cursor Spotlight Glow Tracking on Cards
      newsSection.querySelectorAll('.news-card.ck-spotlight').forEach((card) => {
        card.onmousemove = (e) => {
          const rect = card.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          card.style.setProperty('--mouse-x', `${x}px`);
          card.style.setProperty('--mouse-y', `${y}px`);
        };
      });

      // CargoKite News Category Filter Pills
      filterBtns.forEach((btn) => {
        btn.onclick = () => {
          filterBtns.forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          const f = btn.getAttribute('data-filter');

          const cards = newsSection.querySelectorAll('.news-card[data-cat]');
          cards.forEach((card) => {
            const cat = card.getAttribute('data-cat');
            if (f === 'all' || cat === f) {
              card.style.display = 'flex';
              card.style.opacity = '1';
              card.style.transform = 'translateY(0) scale(1)';
            } else {
              card.style.display = 'none';
            }
          });
        };
      });
    }

    // Bind events to initial pre-rendered HTML cards
    bindSpotlightAndFilters();

    // Async fetch live news articles from BFF / Backend API
    async function fetchLiveNewsArticles() {
      if (!newsGrid) return;
      try {
        const res = await fetch('/api/v1/news/articles?onlyPublic=true');
        if (!res.ok) return;

        const json = await res.json();
        const articles = Array.isArray(json?.data) ? json.data : null;
        if (!articles || articles.length === 0) return;

        const formatDate = (isoStr) => {
          if (!isoStr) return 'Mới cập nhật';
          try {
            const d = new Date(isoStr);
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            return `${day}.${month}.${year}`;
          } catch {
            return 'Mới cập nhật';
          }
        };

        const escapeHtml = (str) => {
          if (!str) return '';
          return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        };

        const getCategoryKey = (article) => {
          const slug = (article.category?.slug || article.category_id || '').toLowerCase();
          const title = (article.title || '').toLowerCase();
          const tags = Array.isArray(article.tags) ? article.tags.map((t) => String(t).toLowerCase()) : [];

          if (slug.includes('casio') || tags.some((t) => t.includes('casio')) || title.includes('casio')) {
            return 'casio';
          }
          if (
            slug.includes('tin') ||
            tags.some((t) => t.includes('tin') || t.includes('sql') || t.includes('python')) ||
            title.includes('tin') ||
            title.includes('sql')
          ) {
            return 'tin';
          }
          return 'matran';
        };

        const getVisualHtml = (catKey) => {
          if (catKey === 'casio') {
            return `
              <div class="news-visual news-visual--casio">
                <div class="news-casio-screen">
                  <span class="news-casio-fn">f(x) = x³ − 3x + 1</span>
                  <span class="news-casio-step">Table [Menu 8] • Step: 0.25 quét nghiệm nhanh</span>
                </div>
                <div class="news-visual-caption">Tiết kiệm 60% thời gian xử lý câu Đúng / Sai</div>
              </div>`;
          }
          if (catKey === 'tin') {
            return `
              <div class="news-visual news-visual--code">
                <div class="news-code-snippet">
                  <code>SELECT hs_id, MAX(diem) FROM ket_qua GROUP BY hs_id;</code>
                </div>
                <div class="news-visual-caption">CSDL Quan hệ SQL &amp; Tối ưu thuật toán O(n)</div>
              </div>`;
          }
          return `
            <div class="news-visual news-visual--matran">
              <div class="news-visual-bar">
                <span class="bar-seg bar-seg--1" style="width: 35%;">12 TN (3đ)</span>
                <span class="bar-seg bar-seg--2" style="width: 40%;">4 Đ/S (4đ)</span>
                <span class="bar-seg bar-seg--3" style="width: 25%;">6 Điền (3đ)</span>
              </div>
              <div class="news-visual-caption">3 dạng thức mới 2025 • Tối ưu phân bổ 90 phút</div>
            </div>`;
        };

        const cardsHtml = articles.map((article, idx) => {
          const catKey = getCategoryKey(article);
          const isFeatured = idx === 0 || article.is_featured;
          const tagLabel = article.category?.name || (article.tags && article.tags[0]) || 'Chuyên Đề';
          const authorBadge = article.author_name || 'Schoolify';
          const readTime = article.reading_time_minutes ? `${article.reading_time_minutes} phút đọc` : '3 phút đọc';
          const pubDate = formatDate(article.published_at || article.created_at);
          const visual = getVisualHtml(catKey);
          const href = article.slug ? `/news/${encodeURIComponent(article.slug)}` : '#';

          return `
            <article class="news-card ${isFeatured ? 'news-card--featured' : ''} ck-spotlight" data-cat="${catKey}" data-article-id="${escapeHtml(article.id)}">
              <div class="news-card__top">
                <span class="news-tag ${isFeatured ? 'news-tag--cyan' : ''}">${escapeHtml(tagLabel)}</span>
                <span class="news-badge">${escapeHtml(authorBadge)}</span>
              </div>

              ${visual}

              <div class="news-card__body">
                <h3 class="news-card__title">
                  <a href="${href}" style="color: inherit; text-decoration: none;" data-route-preview="${escapeHtml(article.title)}">${escapeHtml(article.title)}</a>
                </h3>
                <p class="news-card__desc">${escapeHtml(article.excerpt || '')}</p>
              </div>

              <div class="news-card__foot">
                <span class="news-meta-item">${pubDate}</span>
                <span class="news-meta-sep">•</span>
                <span class="news-meta-item">${readTime}</span>
              </div>
            </article>
          `;
        }).join('');

        runWhenNotScrolling(() => {
          newsGrid.innerHTML = cardsHtml;
          bindSpotlightAndFilters();
        });
      } catch (err) {
        console.warn('[News CMS] Gracefully fallback to baseline pre-rendered news cards:', err);
      }
    }

    fetchLiveNewsArticles();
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
          runWhenNotScrolling(() => {
            renderSummary({ totalReviews: 0, averageRating: 0 });
            renderReviewsGrid([]);
            renderComposer(null);
          });
          return;
        }
        runWhenNotScrolling(() => {
          renderSummary(json.data.summary);
          renderReviewsGrid(json.data.items);
          renderComposer(json.data.myEligibility || null);
        });
      } catch (_) {
        runWhenNotScrolling(() => {
          renderSummary({ totalReviews: 0, averageRating: 0 });
          renderReviewsGrid([]);
          renderComposer(null);
        });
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
  // 3-TIER BORDERLESS PRICING SHOWCASE (#goi-dang-ky / #hpPlans)
  // =========================================================================
  function initPricingShowcase() {
    const plans = document.getElementById('hpPlans');
    if (!plans) return;

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cols = Array.from(plans.querySelectorAll('.hp-plan'));
    const rafs = [];
    let started = false;
    let observer = null;

    const setFinal = () => {
      cols.forEach((col) => {
        col.querySelectorAll('[data-pricing-count]').forEach((el) => {
          el.textContent = String(Number(el.dataset.pricingCount || 0));
        });
      });
    };

    const countTo = (el, to, dur, delay) => {
      const t0 = performance.now() + delay;
      let lastStr = el.textContent;
      const step = (now) => {
        if (!isHomepageActive) return;
        const p = Math.min(1, Math.max(0, (now - t0) / dur));
        const nextStr = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (nextStr !== lastStr) {
          lastStr = nextStr;
          el.textContent = nextStr;
        }
        if (p < 1) {
          rafs.push(requestAnimationFrame(step));
        }
      };
      rafs.push(requestAnimationFrame(step));
    };

    const play = () => {
      if (started) return;
      started = true;
      plans.classList.add('is-in');
      if (reduce) {
        setFinal();
        return;
      }
      cols.forEach((col, i) => {
        col.querySelectorAll('[data-pricing-count]').forEach((el) => {
          const target = Number(el.dataset.pricingCount || 0);
          el.textContent = '0';
          countTo(el, target, 1050, 620 + i * 200);
        });
      });
    };

    if (plans.classList.contains('is-in')) {
      started = true;
      setFinal();
    } else if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            play();
            if (observer) {
              observer.disconnect();
              observer = null;
            }
          }
        },
        { threshold: 0.15 },
      );
      observer.observe(plans);
    } else {
      play();
    }

    // Animation máy bay giấy kéo thẻ chữ bay trong gió bằng SVG attribute (nét căng HiDPI, không CSS filter)
    const ctaCleanups = [];
    Array.from(plans.querySelectorAll('.hp-plan__cta')).forEach((btn) => {
      const svg = btn.querySelector('.hp-cta-svg');
      if (!svg) return;
      const rig = {
        banner: svg.querySelector('.hp-g-banner'),
        tailA: svg.querySelector('.hp-g-tail-a'),
        tailB: svg.querySelector('.hp-g-tail-b'),
        glider: svg.querySelector('.hp-g-glider'),
        bridle: svg.querySelector('.hp-cta-bridle'),
        rope: svg.querySelector('.hp-cta-rope'),
        knot: svg.querySelector('.hp-cta-knot'),
        shBn: svg.querySelector('.hp-sh-bn'),
        shGl: svg.querySelector('.hp-sh-gl'),
        winds: Array.from(svg.querySelectorAll('.hp-g-wind line')).map((el) => ({
          el,
          phase: parseFloat(el.dataset.p || '0'),
        })),
        target: 0,
        amp: 0,
        t: 0,
        last: 0,
        raf: 0,
      };
      if (!rig.banner || !rig.glider || !rig.bridle || !rig.rope || !rig.knot) return;

      const f = (n) => n.toFixed(2);
      const render = (a, t) => {
        const sx = a * 5.5;
        const gY = a * (-2.2 + Math.sin(t * 2.9) * 2.4);
        const gRot = a * (-1.3 + Math.cos(t * 2.9) * 2.5);
        const bY = a * (-1.4 + Math.sin(t * 2.9 - 0.85) * 2.3);
        const bRot = a * (Math.cos(t * 2.9 - 0.85) * 2.1);
        const fA = a * Math.sin(t * 6.5) * 6.5;
        const fB = a * Math.sin(t * 6.5 + 0.9) * -6.5;

        rig.banner.setAttribute('transform', a > 0.001 ? `translate(${f(sx)} ${f(bY)}) rotate(${f(bRot)} 124 32)` : '');
        if (rig.tailA) rig.tailA.setAttribute('transform', a > 0.001 ? `rotate(${f(fA)} 26 15)` : '');
        if (rig.tailB) rig.tailB.setAttribute('transform', a > 0.001 ? `rotate(${f(fB)} 26 49)` : '');
        rig.glider.setAttribute('transform', a > 0.001 ? `translate(${f(sx)} ${f(gY)}) rotate(${f(gRot)} 191.63 32.34)` : '');

        const rad = (bRot * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const x1 = 124 + (123.5 - 124) * cos - (23 - 32) * sin + sx;
        const y1 = 32 + (123.5 - 124) * sin + (23 - 32) * cos + bY;
        const x2 = 124 + (123.5 - 124) * cos - (41 - 32) * sin + sx;
        const y2 = 32 + (123.5 - 124) * sin + (41 - 32) * cos + bY;
        const kx = 152 + sx;
        const ky = 32.34 + bY * 0.55 + gY * 0.45 + a * Math.sin(t * 2.9 - 0.4) * 0.5;
        const tx = 191.63 + sx;
        const ty = 32.34 + gY;
        const sag = 2.8 - a * (1.1 + Math.sin(t * 5.8) * 0.55);

        rig.bridle.setAttribute('d', `M${f(x1)} ${f(y1)} L${f(kx)} ${f(ky)} L${f(x2)} ${f(y2)}`);
        rig.knot.setAttribute('cx', f(kx));
        rig.knot.setAttribute('cy', f(ky));
        rig.rope.setAttribute('d', `M${f(kx)} ${f(ky)} Q${f((kx + tx) / 2)} ${f((ky + ty) / 2 + sag)} ${f(tx)} ${f(ty)}`);

        if (rig.shBn) {
          rig.shBn.setAttribute('cx', f(72 + sx));
          rig.shBn.setAttribute('rx', f(58 + bY * 1.1));
          rig.shBn.setAttribute('opacity', f(0.85 + a * 0.15));
        }
        if (rig.shGl) {
          rig.shGl.setAttribute('cx', f(226 + sx));
          rig.shGl.setAttribute('rx', f(48 + gY * 1.1));
          rig.shGl.setAttribute('opacity', f(0.85 + a * 0.15));
        }

        for (let i = 0; i < rig.winds.length; i++) {
          const w = rig.winds[i];
          if (a <= 0.001) {
            w.el.style.opacity = '0';
            continue;
          }
          const p = (t * 0.85 + w.phase) % 1;
          w.el.setAttribute('transform', `translate(${f(22 - p * 56)} 0)`);
          w.el.style.opacity = f(a * Math.sin(p * Math.PI) * 0.85);
        }
      };

      const tick = (now) => {
        if (!isHomepageActive) {
          rig.raf = 0;
          return;
        }
        const dt = rig.last ? Math.min(0.05, (now - rig.last) / 1000) : 0.016;
        rig.last = now;
        rig.amp += (rig.target - rig.amp) * Math.min(1, dt * 8.5);
        if (rig.target === 0 && rig.amp < 0.002) {
          rig.amp = 0;
          rig.last = 0;
          rig.raf = 0;
          render(0, 0);
          return;
        }
        rig.t += dt;
        render(rig.amp, rig.t);
        rig.raf = requestAnimationFrame(tick);
      };

      const start = () => {
        if (reduce || !isHomepageActive) return;
        if (!rig.raf) {
          rig.last = 0;
          rig.raf = requestAnimationFrame(tick);
        }
      };

      const enter = () => { rig.target = 1; start(); };
      const leave = () => { rig.target = 0; start(); };

      btn.addEventListener('pointerenter', enter);
      btn.addEventListener('pointerleave', leave);
      btn.addEventListener('focus', enter);
      btn.addEventListener('blur', leave);

      ctaCleanups.push(() => {
        if (rig.raf) {
          cancelAnimationFrame(rig.raf);
          rig.raf = 0;
        }
        btn.removeEventListener('pointerenter', enter);
        btn.removeEventListener('pointerleave', leave);
        btn.removeEventListener('focus', enter);
        btn.removeEventListener('blur', leave);
        render(0, 0);
      });
    });

    addCleanup(() => {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      while (rafs.length) {
        cancelAnimationFrame(rafs.pop());
      }
      while (ctaCleanups.length) {
        ctaCleanups.pop()();
      }
    });
  }

  // =========================================================================
  // VIEWPORT ANIMATION GATE (NO-WAAPI FALLBACK ONLY)
  // Modern browsers manage hidden-tab + off-screen + scroll pausing strictly
  // via WAAPI in initLoopAnimationGovernor() so CSS animation-play-state NEVER
  // transitions paused -> running and resurrects WAAPI-paused off-screen loops!
  // =========================================================================
  function initViewportAnimationGate() {
    const rootEl = document.getElementById('schoolify-homepage-root');
    if (!rootEl) return;
    if (typeof rootEl.getAnimations === 'function') {
      rootEl.classList.remove('is-tab-hidden', 'is-tab-hidden-fallback');
      return;
    }

    const onVisChange = () => {
      rootEl.classList.toggle('is-tab-hidden-fallback', Boolean(document.hidden));
    };
    onVisChange();
    document.addEventListener('visibilitychange', onVisChange);

    addCleanup(() => {
      document.removeEventListener('visibilitychange', onVisChange);
      rootEl.classList.remove('is-tab-hidden-fallback');
    });
  }

  // =========================================================================
  // PERF: DECORATIVE LOOP-ANIMATION GOVERNOR (Single-Source WAAPI Controller)
  // Caches infinite CSS Animation handles per section ONCE (never calls
  // getAnimations() inside scroll handlers, avoiding forced style/layout).
  // Authoritatively pauses loops when:
  //   1. Section is off-screen
  //   2. Tab is hidden (pure WAAPI pause — zero CSS play-state resurrection!)
  //   3. User or Auto-Scroll is actively scrolling (pauses ALL sections)
  // =========================================================================
  function initLoopAnimationGovernor() {
    const rootEl = document.getElementById('schoolify-homepage-root');
    if (!rootEl || typeof rootEl.getAnimations !== 'function' || prefersReducedMotion) return;

    // Observe granular containers so #bang-vang and #goi-dang-ky pause independently
    // (instead of staying active across the whole 1843px #kho-de wrapper), plus site footer.
    const sections = [];
    rootEl.querySelectorAll('section').forEach((sec) => {
      if (sec.id === 'kho-de') {
        const bv = document.getElementById('bang-vang');
        const gdk = document.getElementById('goi-dang-ky');
        if (bv) sections.push(bv);
        if (gdk) sections.push(gdk);
        if (!bv && !gdk) sections.push(sec);
      } else {
        sections.push(sec);
      }
    });
    const siteFooter = document.querySelector('footer');
    if (siteFooter && !sections.includes(siteFooter)) {
      sections.push(siteFooter);
    }
    const cache = new Map();
    const visible = new Set();
    const pausedByUs = new WeakSet();
    let scrolling = false;
    let idleTimer = 0;
    let visSyncRaf = 0;
    let visSyncTimer = 0;

    const isLoop = (a) => {
      try {
        return Boolean(a.effect) && a.effect.getTiming().iterations === Infinity;
      } catch (e) {
        return false;
      }
    };
    const scanSection = (el) => {
      try {
        const list = el.getAnimations({ subtree: true }).filter(isLoop);
        cache.set(el, list);
        return list;
      } catch (e) {
        cache.set(el, []);
        return [];
      }
    };
    const pauseEl = (el) => {
      const list = cache.get(el);
      if (!list || !list.length) return;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.playState === 'running') {
          a.pause();
          pausedByUs.add(a);
        }
      }
    };
    const resumeEl = (el) => {
      const list = cache.get(el);
      if (!list || !list.length) return;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.playState === 'paused' && pausedByUs.has(a)) {
          pausedByUs.delete(a);
          a.play();
        }
      }
    };
    const pauseAll = () => {
      for (let i = 0; i < sections.length; i++) {
        pauseEl(sections[i]);
      }
    };

    // Scan immediately on next rAF (no 550ms blind spot on Ctrl+F5!) + confirmation pass at 600ms
    let scannedOnce = false;
    const scanAll = () => {
      if (!isHomepageActive) return;
      scannedOnce = true;
      const hidden = Boolean(document.hidden);
      for (let i = 0; i < sections.length; i++) {
        const s = sections[i];
        scanSection(s);
        if (hidden || scrolling || !visible.has(s)) {
          pauseEl(s);
        } else {
          resumeEl(s);
        }
      }
    };
    const initScanRaf = requestAnimationFrame(scanAll);
    const initScanTimer = setTimeout(() => runWhenNotScrolling(scanAll), 600);

    let io = null;
    if ('IntersectionObserver' in window && sections.length) {
      io = new IntersectionObserver(
        (entries) => {
          const hidden = Boolean(document.hidden);
          for (let i = 0; i < entries.length; i++) {
            const el = entries[i].target;
            if (entries[i].isIntersecting) {
              visible.add(el);
              if (!scrolling && !hidden) resumeEl(el);
              else pauseEl(el);
            } else {
              visible.delete(el);
              pauseEl(el);
            }
          }
        },
        { rootMargin: '80px 0px', threshold: 0 }
      );
      sections.forEach((el) => io.observe(el));
    }

    // Pure WAAPI tab visibility gate: never touches CSS animation-play-state, and re-enforces
    // off-screen pauses on tab return so returning after long idle behaves identically to a fresh tab!
    const onGovVisChange = () => {
      if (!isHomepageActive) return;
      if (visSyncRaf) {
        cancelAnimationFrame(visSyncRaf);
        visSyncRaf = 0;
      }
      if (visSyncTimer) {
        clearTimeout(visSyncTimer);
        visSyncTimer = 0;
      }
      if (document.hidden) {
        pauseAll();
        return;
      }
      visSyncRaf = requestAnimationFrame(() => {
        visSyncRaf = 0;
        if (!isHomepageActive || document.hidden) return;
        if (scrolling) {
          pauseAll();
          runWhenNotScrolling(scanAll);
        } else {
          scanAll();
        }
      });
      visSyncTimer = setTimeout(() => {
        visSyncTimer = 0;
        if (!isHomepageActive || document.hidden) return;
        runWhenNotScrolling(scanAll);
      }, 350);
    };
    document.addEventListener('visibilitychange', onGovVisChange);

    // Pause ALL sections' loops ONCE when scrolling starts, and wait 650ms of idle before resuming
    // (longer than normal 200-400ms mouse-wheel cadence so it NEVER thrashes pause/play on wheel notches!)
    const endScroll = () => {
      idleTimer = 0;
      scrolling = false;
      window.__hpScrolling = false;
      if (!document.hidden) {
        for (let i = 0; i < sections.length; i++) {
          const s = sections[i];
          if (visible.has(s)) resumeEl(s);
          else pauseEl(s);
        }
      } else {
        pauseAll();
      }
      flushIdleDeferredTasks();
    };
    const onScroll = () => {
      if (!scannedOnce) scanAll();
      if (!scrolling) {
        scrolling = true;
        window.__hpScrolling = true;
        pauseAll();
      }
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(endScroll, 650);
    };
    window.__hpPauseForScroll = onScroll;
    window.__hpResumeAfterGlide = () => {
      if (idleTimer) {
        clearTimeout(idleTimer);
        idleTimer = 0;
      }
      if (scrolling) endScroll();
    };
    const unsubGovScroll = subscribeScrollImmediate(onScroll);

    addCleanup(() => {
      cancelAnimationFrame(initScanRaf);
      clearTimeout(initScanTimer);
      if (visSyncRaf) cancelAnimationFrame(visSyncRaf);
      if (visSyncTimer) clearTimeout(visSyncTimer);
      document.removeEventListener('visibilitychange', onGovVisChange);
      unsubGovScroll();
      if (idleTimer) clearTimeout(idleTimer);
      if (io) io.disconnect();
      delete window.__hpPauseForScroll;
      delete window.__hpResumeAfterGlide;
      window.__hpScrolling = false;
      sections.forEach(resumeEl);
      cache.clear();
    });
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
    initViewportAnimationGate();
    initLoopAnimationGovernor();
    initPreloader();
    initScrollProgressBar();
    initConstellationSkyCanvas();
    initSmoothScrollAndNav();
    initAuthAndWallet();
    initOrigamiChoreography();
    initOrigamiPolyhedra();
    initRevealsAndCounters();
    initPricingShowcase();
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
