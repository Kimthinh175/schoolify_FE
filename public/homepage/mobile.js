/* ==========================================================================
   SCHOOLIFY — DEDICATED MOBILE HOMEPAGE RUNTIME (<= 767.98px)
   100% Faithful to Desktop Choreography (Zero GSAP / Zero Lenis Touch Hijack):
   - CAD Blueprint Preloader + Top Scroll Progress Plane
   - Starry Sky Hero + Scroll Takeoff + Tap-to-Auto-Cruise Tour (.scroll-dock)
   - Sticky CargoKite Plane Wipe -> 1-3-5 9-Glider Squadron (#chuyen-dich)
   - Sticky Blueprint 3D Origami Folding + 4 Live Mini Polyhedra (#cong-nghe)
   - 3 Circular Protractor Dials + Horizon Glider Flyby (#tac-dong)
   - Live Leaderboard Top 3 Cylinders, News CMS, FAQ, Contact, Verified Reviews
   ========================================================================== */
(function () {
  'use strict';

  let isHomepageActive = false;
  let cleanups = [];
  let toastTimer = null;

  function addCleanup(fn) {
    if (typeof fn === 'function') cleanups.push(fn);
  }

  function showAppToast(msg) {
    const toastEl = document.getElementById('appToast');
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3600);
  }

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  // Instant scroll setter that bypasses CSS scroll-behavior: smooth so RAF auto-scroll never freezes
  const setInstantScrollY = (val) => {
    const top = Math.max(0, val);
    try {
      window.scrollTo({ top, left: 0, behavior: 'instant' });
    } catch (_) {
      window.scrollTo(0, top);
    }
  };

  let manualTweenRaf = 0;
  function smoothScrollToY(targetY, durMs = 520) {
    cancelAnimationFrame(manualTweenRaf);
    if (prefersReducedMotion) {
      setInstantScrollY(targetY);
      return;
    }
    const startY = window.scrollY || document.documentElement.scrollTop || 0;
    const dist = targetY - startY;
    if (Math.abs(dist) < 2) return;
    const t0 = performance.now();
    const step = (now) => {
      const p = clamp01((now - t0) / durMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setInstantScrollY(startY + dist * eased);
      if (p < 1) {
        manualTweenRaf = requestAnimationFrame(step);
      }
    };
    manualTweenRaf = requestAnimationFrame(step);
  }

  // =========================================================================
  // 1. CAD BLUEPRINT PRELOADER
  // =========================================================================
  function initMobilePreloader() {
    const preloader = document.getElementById('preloader');
    const loaderNum = document.getElementById('loaderNum');
    const loaderBar = document.getElementById('loaderBar');
    const loaderFacets = document.getElementById('loaderFacets');
    const drawPaths = preloader ? preloader.querySelectorAll('.loader-draw-path') : [];

    const finishPreloader = () => {
      document.body.classList.remove('is-loading');
      document.documentElement.classList.add('preloader-cached');
      if (preloader) {
        preloader.classList.add('is-done');
        preloader.style.display = 'none';
      }
      try {
        window.__schoolifyPreloaderShown = true;
        sessionStorage.setItem('schoolify_preloader_seen', '1');
      } catch (_) {}
      if (typeof window.__schoolifyRevealHomepage === 'function') {
        window.__schoolifyRevealHomepage();
      }
    };

    let cached = false;
    try {
      cached =
        Boolean(window.__schoolifyPreloaderShown) ||
        sessionStorage.getItem('schoolify_preloader_seen') === '1' ||
        document.documentElement.classList.contains('preloader-cached');
    } catch (_) {
      cached = true;
    }

    if (!preloader || cached || prefersReducedMotion) {
      finishPreloader();
      return;
    }

    if (typeof window.__schoolifyRevealHomepage === 'function') {
      window.__schoolifyRevealHomepage();
    }

    drawPaths.forEach((p) => {
      p.style.strokeDasharray = '100';
      p.style.strokeDashoffset = '100';
    });
    if (loaderFacets) loaderFacets.style.opacity = '0';

    const dur = 760;
    const t0 = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const p = clamp01((now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const pct = Math.round(eased * 100);

      if (loaderNum) loaderNum.textContent = String(pct);
      if (loaderBar) loaderBar.style.width = `${pct}%`;
      drawPaths.forEach((pathEl) => {
        pathEl.style.strokeDashoffset = String((1 - eased) * 100);
      });
      if (loaderFacets) {
        loaderFacets.style.opacity = String(clamp01((eased - 0.35) / 0.65));
      }

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        preloader.classList.add('is-done');
        setTimeout(finishPreloader, 240);
      }
    };

    rafId = requestAnimationFrame(tick);
    addCleanup(() => cancelAnimationFrame(rafId));
  }

  // =========================================================================
  // 2. TOP SCROLL PROGRESS BAR
  // =========================================================================
  function initScrollProgressBar() {
    const wrap = document.getElementById('scrollProgressWrap');
    const fill = document.getElementById('scrollProgressFill');
    if (!wrap || !fill) return;

    let docH = 1;
    let rafPending = false;

    const measure = () => {
      const sh = Math.max(
        document.body ? document.body.scrollHeight : 0,
        document.documentElement ? document.documentElement.scrollHeight : 0
      );
      docH = Math.max(1, sh - window.innerHeight);
    };

    const render = () => {
      rafPending = false;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const pct = Math.max(0, Math.min(100, (y / docH) * 100));
      fill.style.width = `${pct.toFixed(2)}%`;
      wrap.classList.toggle('is-active', y > 12);
    };

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(render);
      }
    };

    const onResize = () => {
      measure();
      onScroll();
    };

    measure();
    render();
    const tLate = setTimeout(measure, 700);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    addCleanup(() => {
      clearTimeout(tLate);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    });
  }

  // =========================================================================
  // 3. HERO CONSTELLATION SKY CANVAS (PAUSED WHEN OFF-SCREEN)
  // =========================================================================
  function initHeroSkyCanvas() {
    const hero = document.getElementById('hero');
    const canvas = document.getElementById('skyCanvas');
    if (!hero || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let nodes = [];
    let rafId = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = hero.clientWidth || window.innerWidth;
      h = hero.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = 34;
      nodes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -0.08 - Math.random() * 0.16,
        r: i % 5 === 0 ? 1.9 : 1.15,
        cyan: i % 4 === 0,
        amber: i === 7 || i === 21,
        a: 0.35 + Math.random() * 0.55,
      }));
    };

    const draw = () => {
      rafId = 0;
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReducedMotion) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.y < -6) n.y = h + 6;
          if (n.x < -6) n.x = w + 6;
          if (n.x > w + 6) n.x = -6;
        }
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.amber
          ? `rgba(245, 158, 11, ${n.a.toFixed(2)})`
          : n.cyan
          ? `rgba(0, 212, 255, ${n.a.toFixed(2)})`
          : `rgba(241, 245, 249, ${n.a.toFixed(2)})`;
        ctx.fill();
      }

      ctx.lineWidth = 0.7;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 9600) {
            const alpha = (1 - d2 / 9600) * 0.18;
            ctx.strokeStyle = `rgba(0, 184, 221, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    resize();
    draw();

    const onResize = () => {
      resize();
      if (!rafId && visible) draw();
    };
    window.addEventListener('resize', onResize, { passive: true });

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          visible = Boolean(entries[0] && entries[0].isIntersecting);
          if (visible && !rafId && !prefersReducedMotion) {
            rafId = requestAnimationFrame(draw);
          } else if (!visible && rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { threshold: 0.02 }
      );
      obs.observe(hero);
      addCleanup(() => obs.disconnect());
    }

    addCleanup(() => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    });
  }

  // =========================================================================
  // 4. HERO TAKEOFF + ACT II/III CARGOKITE VOYAGE (#chuyen-dich) + ACT V FLYBY
  // =========================================================================
  function initFlightScrollChoreography() {
    const heroSection = document.getElementById('hero');
    const heroShipRig = document.getElementById('heroShipRig');
    const heroHeadline = heroSection ? heroSection.querySelector('.sky-hero__headline') : null;

    const flightSection = document.getElementById('chuyen-dich');
    const horizGlider = document.getElementById('horizShip');
    const beforeLayer = document.getElementById('textBeforeLayer');
    const afterLayer = document.getElementById('textAfterLayer');
    const swarmConvoy = document.getElementById('swarmConvoy');
    const swarmUnits = flightSection ? Array.from(flightSection.querySelectorAll('.swarm-unit')) : [];
    const swarmHeadline = swarmConvoy ? swarmConvoy.querySelector('.swarm-headline') : null;

    const impactSection = document.getElementById('tac-dong');
    const isoGliderRig = document.getElementById('isoGliderRig');
    const isoWingmanHigh = document.getElementById('isoWingmanHigh');
    const isoWingmanLow = document.getElementById('isoWingmanLow');

    // Wrap words in .swarm-headline for kinetic word lighting (matching desktop)
    if (swarmHeadline && !swarmHeadline.dataset.wordsWrapped) {
      swarmHeadline.dataset.wordsWrapped = '1';
      const wrapWords = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.nodeValue || '';
          if (!text.trim()) return;
          const frag = document.createDocumentFragment();
          text.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(' '));
            } else {
              const sp = document.createElement('span');
              sp.className = 'swarm-word is-dim';
              sp.textContent = part;
              frag.appendChild(sp);
            }
          });
          node.parentNode.replaceChild(frag, node);
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          Array.from(node.childNodes).forEach(wrapWords);
        }
      };
      wrapWords(swarmHeadline);
    }

    const cdWords = afterLayer ? Array.from(afterLayer.querySelectorAll('.cd-word')) : [];
    const swarmWords = swarmHeadline ? Array.from(swarmHeadline.querySelectorAll('.swarm-word')) : [];

    let rafPending = false;

    const renderScrollScene = () => {
      rafPending = false;
      const vh = window.innerHeight || 720;
      const vw = window.innerWidth || 390;

      // 1. Hero Plane Upward Launch on Scroll
      if (heroSection && heroShipRig && !prefersReducedMotion) {
        const hr = heroSection.getBoundingClientRect();
        if (hr.bottom > -80 && hr.top <= 40) {
          const pHero = clamp01(-hr.top / Math.max(1, hr.height * 0.82));
          const liftY = -pHero * vh * 0.92;
          const sc = 1 + pHero * 0.14;
          heroShipRig.style.transform = `translate3d(0, ${liftY.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
          if (heroHeadline) {
            const hAlpha = clamp01(1 - pHero * 1.45);
            heroHeadline.style.opacity = hAlpha.toFixed(3);
            heroHeadline.style.transform = `translate3d(0, ${(-pHero * 32).toFixed(1)}px, 0)`;
          }
        }
      }

      // 2. Act II & III (#chuyen-dich): Giant CAD Glider Wipe -> 1-3-5 9-Glider Squadron
      if (flightSection) {
        const fr = flightSection.getBoundingClientRect();
        const scrollable = Math.max(1, fr.height - vh);
        const p = clamp01(-fr.top / scrollable);
        const shipW = horizGlider ? horizGlider.offsetWidth || Math.min(vw * 1.48, 580) : 480;

        // Phase 1 (0.00 -> 0.34): Giant CAD Glider sweeps right-to-left & wipes text
        if (horizGlider) {
          if (p <= 0.36) {
            const pPlane = clamp01(p / 0.34);
            const startX = vw * 0.98;
            const endX = -(shipW + vw * 0.18);
            const curX = startX + (endX - startX) * pPlane;
            const bobY = prefersReducedMotion ? 0 : Math.sin(pPlane * Math.PI * 3) * 4;
            horizGlider.style.transform = `translate3d(${curX.toFixed(1)}px, ${bobY.toFixed(1)}px, 0)`;

            const eraseX = curX + shipW * 0.36;
            const revealX = curX + shipW * 0.68;
            const keepLeftPct = Math.max(0, Math.min(100, (eraseX / vw) * 100));
            const eraseRightPct = 100 - keepLeftPct;
            const revealLeftPct = Math.max(0, Math.min(100, (revealX / vw) * 100));

            if (beforeLayer) {
              beforeLayer.style.clipPath =
                p <= 0.002 ? 'inset(0 0% 0 0)' : `inset(0 ${eraseRightPct.toFixed(1)}% 0 0)`;
              beforeLayer.style.opacity = '1';
            }
            if (afterLayer) {
              afterLayer.style.clipPath =
                p <= 0.002 ? 'inset(0 0 0 100%)' : `inset(0 0 0 ${revealLeftPct.toFixed(1)}%)`;
            }
          } else {
            horizGlider.style.transform = `translate3d(${-(shipW + vw * 0.25)}px, 0, 0)`;
            if (beforeLayer) beforeLayer.style.clipPath = 'inset(0 100% 0 0)';
            if (afterLayer) afterLayer.style.clipPath = 'inset(0 0 0 0%)';
          }
        }

        // Progressive word lighting on #textAfterLayer (0.14 -> 0.42)
        if (cdWords.length) {
          const wp = clamp01((p - 0.14) / 0.26);
          const litCount = Math.floor(wp * cdWords.length);
          for (let i = 0; i < cdWords.length; i++) {
            cdWords[i].className =
              i < litCount
                ? 'cd-word is-lit'
                : i === litCount && wp > 0 && wp < 1
                ? 'cd-word is-active-word'
                : 'cd-word is-dim';
          }
        }

        // Fade out #textAfterLayer (0.50 -> 0.58) so 9-Glider Convoy enters cleanly
        if (afterLayer) {
          if (p < 0.50) {
            afterLayer.style.opacity = '1';
            afterLayer.style.transform = 'translate3d(0, 0, 0)';
          } else {
            const pOut = clamp01((p - 0.50) / 0.08);
            afterLayer.style.opacity = (1 - pOut).toFixed(3);
            afterLayer.style.transform = `translate3d(${(-pOut * vw * 0.14).toFixed(1)}px, 0, 0)`;
          }
        }

        // Phase 2 (0.50 -> 1.00): 9-Glider 1-3-5 Squadron enters, holds centered, then sweeps out
        if (swarmConvoy) {
          let convoyX = vw * 1.08;
          let convoyAlpha = 0;
          if (p >= 0.50 && p < 0.60) {
            const pIn = clamp01((p - 0.50) / 0.10);
            const easedIn = 1 - Math.pow(1 - pIn, 3);
            convoyX = vw * 1.08 * (1 - easedIn);
            convoyAlpha = clamp01(pIn * 1.6);
          } else if (p >= 0.60 && p <= 0.84) {
            const drift = ((p - 0.60) / 0.24) * -10;
            convoyX = drift;
            convoyAlpha = 1;
          } else if (p > 0.84) {
            const pExit = clamp01((p - 0.84) / 0.16);
            const easedOut = pExit * pExit;
            convoyX = -10 - easedOut * vw * 1.15;
            convoyAlpha = clamp01(1 - pExit * 1.15);
          }
          swarmConvoy.style.transform = `translate3d(${convoyX.toFixed(1)}px, 0, 0)`;
          swarmConvoy.style.opacity = convoyAlpha.toFixed(3);

          // Fan out the 9 gliders from lead slot into 1-3-5 formation (0.50 -> 0.62)
          const pFan = clamp01((p - 0.50) / 0.12);
          const eFan = 1 - Math.pow(1 - pFan, 3);
          for (let i = 0; i < swarmUnits.length; i++) {
            const u = swarmUnits[i];
            const slot = Number(u.getAttribute('data-slot') || 0);
            const uy = -slot * 26 * (1 - eFan);
            const rot = slot * -6 * (1 - eFan);
            const sc = slot === 0 ? 1 : 0.76 + 0.24 * eFan;
            u.style.transform = `translate3d(0, ${uy.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
          }
        }

        // Progressive word lighting on .swarm-headline (0.57 -> 0.78)
        if (swarmWords.length) {
          const swp = clamp01((p - 0.57) / 0.20);
          const litCount = Math.floor(swp * swarmWords.length);
          for (let i = 0; i < swarmWords.length; i++) {
            swarmWords[i].className =
              i < litCount
                ? 'swarm-word is-lit'
                : i === litCount && swp > 0 && swp < 1
                ? 'swarm-word is-active-word'
                : 'swarm-word is-dim';
          }
        }
      }

      // 3. Act V (#tac-dong): Horizon Iso Glider Parallax
      if (impactSection && isoGliderRig && !prefersReducedMotion) {
        const ir = impactSection.getBoundingClientRect();
        if (ir.top < vh * 1.1 && ir.bottom > -100) {
          const pImp = clamp01((vh * 0.9 - ir.top) / Math.max(1, ir.height + vh * 0.6));
          const xp = 16 + (-16 - 16) * pImp;
          const yp = -10 + (10 - -10) * pImp;
          isoGliderRig.style.transform = `translate3d(${xp.toFixed(1)}px, ${yp.toFixed(1)}px, 0)`;
          if (isoWingmanHigh) {
            isoWingmanHigh.style.transform = `translate3d(${(40 - 80 * pImp).toFixed(1)}px, ${(24 - 48 * pImp).toFixed(1)}px, 0)`;
          }
          if (isoWingmanLow) {
            isoWingmanLow.style.transform = `translate3d(${(28 - 56 * pImp).toFixed(1)}px, ${(18 - 36 * pImp).toFixed(1)}px, 0)`;
          }
        }
      }
    };

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(renderScrollScene);
      }
    };

    renderScrollScene();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    addCleanup(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    });
  }

  // =========================================================================
  // 5. ACT IV: RIGID ORIGAMI 4 PILLARS + 4 LIVE MINI CANVASES (#cong-nghe)
  // =========================================================================
  const ORIGAMI_GEO = (() => {
    const PHI = (1 + Math.sqrt(5)) / 2;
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
      const seen = new Set();
      const out = [];
      list.forEach((p) => {
        const k = p.map((v) => Math.round(v * 1e5)).join(',');
        if (!seen.has(k)) {
          seen.add(k);
          out.push(p);
        }
      });
      return out;
    }
    function signCombos(p) {
      const out = [];
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          for (const sz of [-1, 1]) out.push([p[0] * sx, p[1] * sy, p[2] * sz]);
      return out;
    }
    const cyc = (p) => [
      [p[0], p[1], p[2]],
      [p[1], p[2], p[0]],
      [p[2], p[0], p[1]],
    ];
    const allPerms = (p) =>
      [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ].map((q) => [p[q[0]], p[q[1]], p[q[2]]]);

    const SOLIDS = {
      truncOcta: () => uniquePts(allPerms([0, 1, 2]).flatMap(signCombos)),
      great: () => uniquePts(allPerms([1, 1 + Math.SQRT2, 1 + 2 * Math.SQRT2]).flatMap(signCombos)),
      soccer: () =>
        uniquePts(
          [...cyc([0, 1, 3 * PHI]), ...cyc([1, 2 + PHI, 2 * PHI]), ...cyc([PHI, 2, 2 * PHI + 1])].flatMap(
            signCombos
          )
        ),
      gem: () => {
        const pts = [];
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const b = a + Math.PI / 8;
          pts.push([Math.cos(b) * 0.58, -0.44, Math.sin(b) * 0.58]);
          pts.push([Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0]);
          pts.push([Math.cos(b) * 0.545, 0.62, Math.sin(b) * 0.545]);
        }
        pts.push([0, 1.2, 0]);
        return pts;
      },
    };

    const TREES = {
      truncOcta: { root: 3, parent: [6, 0, 7, -1, 1, 2, 7, 9, 3, 11, 1, 8, 4, 2] },
      great: {
        root: 3,
        parent: [7, 14, 24, -1, 11, 14, 12, 15, 9, 24, 14, 14, 18, 3, 2, 13, 24, 24, 10, 11, 14, 15, 10, 12, 7, 13],
      },
      soccer: {
        root: 3,
        parent: [
          18, 6, 1, -1, 23, 25, 11, 4, 2, 8, 8, 13, 31, 27, 8, 12, 25, 19, 17, 16, 22, 30, 1, 29, 16, 9, 11, 3, 1,
          20, 15, 7,
        ],
      },
      gem: {
        root: 3,
        parent: [
          4, 6, 0, -1, 8, 4, 37, 6, 13, 8, 9, 12, 16, 14, 18, 14, 18, 16, 19, 23, 19, 23, 21, 24, 28, 30, 28, 26,
          29, 30, 35, 27, 31, 34, 38, 34, 37, 3, 36, 7, 39,
        ],
      },
    };

    function hull(points) {
      const n = points.length;
      const eps = 1e-6;
      const planes = new Map();
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++)
          for (let k = j + 1; k < n; k++) {
            let nr = cross(sub(points[j], points[i]), sub(points[k], points[i]));
            const l = vlen(nr);
            if (l < 1e-9) continue;
            nr = [nr[0] / l, nr[1] / l, nr[2] / l];
            let pos = false;
            let neg = false;
            for (let m = 0; m < n; m++) {
              const d = dot(nr, sub(points[m], points[i]));
              if (d > eps) pos = true;
              else if (d < -eps) neg = true;
              if (pos && neg) break;
            }
            if (pos && neg) continue;
            if (pos) nr = [-nr[0], -nr[1], -nr[2]];
            const off = dot(nr, points[i]);
            const key = nr.map((v) => Math.round(v * 1e4)).join(',') + '|' + Math.round(off * 1e4);
            if (!planes.has(key)) planes.set(key, { n: nr, off });
          }
      const faces = [];
      const seenSets = new Set();
      planes.forEach(({ n: nr, off }) => {
        const idx = [];
        points.forEach((p, i) => {
          if (Math.abs(dot(nr, p) - off) < 1e-5) idx.push(i);
        });
        if (idx.length < 3) return;
        const setKey = idx.join(',');
        if (seenSets.has(setKey)) return;
        seenSets.add(setKey);
        const c = [0, 0, 0];
        idx.forEach((i) => {
          c[0] += points[i][0];
          c[1] += points[i][1];
          c[2] += points[i][2];
        });
        c[0] /= idx.length;
        c[1] /= idx.length;
        c[2] /= idx.length;
        let u = sub(points[idx[0]], c);
        u = unit(sub(u, [nr[0] * dot(u, nr), nr[1] * dot(u, nr), nr[2] * dot(u, nr)]));
        const v = cross(nr, u);
        idx.sort((a, b) => {
          const pa = sub(points[a], c);
          const pb = sub(points[b], c);
          return Math.atan2(dot(pa, v), dot(pa, u)) - Math.atan2(dot(pb, v), dot(pb, u));
        });
        faces.push({ vi: idx, n: nr, c });
      });
      return faces;
    }

    function adjacency(faces) {
      const edge = new Map();
      faces.forEach((f, fi) =>
        f.vi.forEach((a, k) => {
          const b = f.vi[(k + 1) % f.vi.length];
          const key = Math.min(a, b) + '_' + Math.max(a, b);
          if (!edge.has(key)) edge.set(key, []);
          edge.get(key).push(fi);
        })
      );
      const nb = faces.map(() => []);
      edge.forEach((fs, key) => {
        if (fs.length === 2) {
          const [a, b] = key.split('_').map(Number);
          nb[fs[0]].push({ g: fs[1], a, b });
          nb[fs[1]].push({ g: fs[0], a, b });
        }
      });
      return nb;
    }

    const polyCenter = (poly) => [
      poly.reduce((s, p) => s + p[0], 0) / poly.length,
      poly.reduce((s, p) => s + p[1], 0) / poly.length,
    ];

    function childPlace(faces, points, pts2, f, g, a, b) {
      const A = pts2[f].get(a);
      const B = pts2[f].get(b);
      let ex = B[0] - A[0];
      let ey = B[1] - A[1];
      const el = Math.hypot(ex, ey);
      ex /= el;
      ey /= el;
      let px = -ey;
      let py = ex;
      const c2 = polyCenter([...pts2[f].values()]);
      if (px * (c2[0] - A[0]) + py * (c2[1] - A[1]) > 0) {
        px = -px;
        py = -py;
      }
      const p1 = points[a];
      const e3 = unit(sub(points[b], p1));
      let w3 = unit(cross(faces[g].n, e3));
      if (dot(w3, sub(faces[g].c, p1)) < 0) w3 = [-w3[0], -w3[1], -w3[2]];
      const m = new Map();
      faces[g].vi.forEach((vi) => {
        const rel = sub(points[vi], p1);
        const s = dot(rel, e3);
        const t = dot(rel, w3);
        m.set(vi, [A[0] + ex * s + px * t, A[1] + ey * s + py * t]);
      });
      return m;
    }

    function rootPlace(faces, points, r) {
      const f = faces[r];
      const n = f.n;
      let u = sub(points[f.vi[0]], f.c);
      u = unit(sub(u, [n[0] * dot(u, n), n[1] * dot(u, n), n[2] * dot(u, n)]));
      const v = cross(n, u);
      const m = new Map();
      f.vi.forEach((vi) => {
        const rel = sub(points[vi], f.c);
        m.set(vi, [dot(rel, u), dot(rel, v)]);
      });
      return m;
    }

    function layoutFromTree(faces, points, root, parent) {
      const n = faces.length;
      const pts2 = new Array(n).fill(null);
      const nb = adjacency(faces);
      pts2[root] = rootPlace(faces, points, root);
      const order = [root];
      const kids = faces.map(() => []);
      parent.forEach((p, i) => {
        if (p >= 0) kids[p].push(i);
      });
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
        net.faces.push({
          poly,
          c: polyCenter(poly),
          n: faces[i].n,
          parent: parent[i],
          hinge: null,
          side: 1,
          fold: 0,
          depth: 0,
          rank: 0,
          tone: toneOf(faces[i]),
        });
      }
      const perDepth = {};
      for (const i of lay.order) {
        if (i === root) continue;
        const f = net.faces[i];
        const p = net.faces[parent[i]];
        const [a, b] = f.poly.filter((q) => p.poly.some((r) => near2(q, r)));
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const l = Math.hypot(dx, dy);
        const d = [dx / l, dy / l, 0];
        f.hinge = { a, b, d };
        f.side = -d[1] * (f.c[0] - a[0]) + d[0] * (f.c[1] - a[1]) > 0 ? 1 : -1;
        f.depth = p.depth + 1;
        perDepth[f.depth] = perDepth[f.depth] || 0;
        f.rank = perDepth[f.depth]++;
        f.fold = Math.acos(Math.max(-1, Math.min(1, dot(faces[i].n, faces[parent[i]].n))));
      }
      net.maxDepth = Math.max(...net.faces.map((f) => f.depth));
      return net;
    }

    const I4 = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    function mul(A, B) {
      const R = new Array(16).fill(0);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          let s = 0;
          for (let k = 0; k < 4; k++) s += A[i * 4 + k] * B[k * 4 + j];
          R[i * 4 + j] = s;
        }
      return R;
    }
    function hingeMat(a, d, th) {
      const c = Math.cos(th);
      const s = Math.sin(th);
      const t = 1 - c;
      const [x, y, z] = d;
      const R = [
        t * x * x + c, t * x * y - s * z, t * x * z + s * y,
        t * x * y + s * z, t * y * y + c, t * y * z - s * x,
        t * x * z - s * y, t * y * z + s * x, t * z * z + c,
      ];
      const ax = a[0];
      const ay = a[1];
      return [
        R[0], R[1], R[2], ax - (R[0] * ax + R[1] * ay),
        R[3], R[4], R[5], ay - (R[3] * ax + R[4] * ay),
        R[6], R[7], R[8], -(R[6] * ax + R[7] * ay),
        0, 0, 0, 1,
      ];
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
    const apply = (M, x, y) => [
      M[0] * x + M[1] * y + M[3],
      M[4] * x + M[5] * y + M[7],
      M[8] * x + M[9] * y + M[11],
    ];

    function toneFor(name) {
      if (name === 'truncOcta') return (f) => (f.vi.length === 4 ? 2 : 0);
      if (name === 'soccer') return (f) => (f.vi.length === 5 ? 4 : 0);
      if (name === 'great') return (f) => (f.vi.length === 8 ? 1 : f.vi.length === 6 ? 2 : 3);
      return (f) =>
        f.n[1] < -0.99 ? 1 : 1 + (((Math.round(Math.atan2(f.n[2], f.n[0]) / (Math.PI / 8)) % 2) + 2) % 2);
    }

    const cache = new Map();
    function makeNet(name) {
      if (cache.has(name)) return cache.get(name);
      const { root, parent } = TREES[name];
      const points = SOLIDS[name]();
      const faces = hull(points);
      const lay = layoutFromTree(faces, points, root, parent);
      const net = buildNetFromLayout(faces, root, parent, lay, toneFor(name));
      cache.set(name, net);
      return net;
    }
    return { makeNet, pose, apply };
  })();

  function initOrigamiPolyhedra() {
    const { makeNet, pose, apply } = ORIGAMI_GEO;
    const root = document.getElementById('cong-nghe');
    if (!root) return;

    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
    const rgb = (c, k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
    const reduce = prefersReducedMotion;

    let BAR = 0;
    let FOLD_PX = 240;
    const readVars = () => {
      BAR = 0;
      root.style.setProperty('--ori-bar', '0px');
      FOLD_PX = parseFloat(getComputedStyle(root).getPropertyValue('--ori-fold')) || 240;
    };
    readVars();

    // Subtle paper grain texture
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const img = g.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = 15;
        img.data[i + 1] = 35;
        img.data[i + 2] = 58;
        img.data[i + 3] = Math.floor(Math.random() * 11);
      }
      g.putImageData(img, 0, 0);
      root.style.setProperty('--ori-noise', `url(${c.toDataURL()})`);
    } catch (_) {}

    const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
    function makeLabel(name, f, cnt) {
      const k = f.poly.length;
      const j = (cnt[k] = cnt[k] || 0);
      cnt[k]++;
      if (name === 'truncOcta') {
        if (k === 4) return { type: 'bt', big: ['LỚP 10', 'LỚP 11', 'LỚP 12'][j % 3], small: '' };
        const b = [
          ['40%', 'NHẬN BIẾT'],
          ['30%', 'THÔNG HIỂU'],
          ['20%', 'VẬN DỤNG'],
          ['10%', 'VD CAO'],
        ][j % 4];
        return { type: 'bt', big: b[0], small: b[1] };
      }
      if (name === 'great') {
        if (k === 8) return { type: 'bubbles', n: 4, on: [2], small: '1 ĐÁP ÁN' };
        if (k === 6) return { type: 'bubbles', n: 4, on: [0, 3], box: true, small: 'NHIỀU ĐÁP ÁN' };
        return { type: 'ts', small: 'ĐÚNG / SAI' };
      }
      if (name === 'soccer') {
        if (k === 5) return { type: 'bt', big: 'AI', small: '24/7' };
        const h = [
          ['?', 'GỢI Ý TỪNG BƯỚC'],
          ['✗', 'KHOANH BƯỚC SAI'],
          ['fx', 'BẤM CASIO'],
          ['O(n)', 'TỐI ƯU CODE'],
          ['1s', 'TRẢ LỜI NHANH'],
        ][j % 5];
        return { type: 'bt', big: h[0], small: h[1] };
      }
      if (k === 8) return { type: 'bt', big: '8,5+', small: '+20 NGỌC' };
      return { type: 'diamond' };
    }

    const fitCache = new Map();
    function fitSize(ctx, txt, size, maxW, weight) {
      const key = txt + '|' + weight + '|' + size.toFixed(2) + '|' + maxW.toFixed(2);
      let v = fitCache.get(key);
      if (v === undefined) {
        ctx.font = `${weight} ${size}px ${FONT}`;
        const w = ctx.measureText(txt).width;
        v = w > maxW ? (size * maxW) / w : size;
        fitCache.set(key, v);
      }
      return v;
    }

    function drawLabel(ctx, L, r, tone, accent) {
      const dark = tone === 4;
      const ink = dark ? '#ffffff' : '#1c2b3a';
      const soft = dark ? 'rgba(255,255,255,0.8)' : 'rgba(28,43,58,0.74)';
      const maxW = r * 1.7;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      const small = (txt, y) => {
        const s = fitSize(ctx, txt, r * 0.25, maxW, 700);
        ctx.font = `700 ${s}px ${FONT}`;
        ctx.fillStyle = soft;
        ctx.fillText(txt, 0, y);
      };
      if (L.type === 'bt') {
        const s1 = fitSize(ctx, L.big, r * 0.74, maxW, 800);
        ctx.font = `800 ${s1}px ${FONT}`;
        ctx.fillStyle = ink;
        ctx.fillText(L.big, 0, -r * 0.12);
        if (L.small) small(L.small, r * 0.54);
      } else if (L.type === 'bubbles') {
        const gap = r * 0.42;
        const rad = r * 0.15;
        const y = -r * 0.1;
        for (let k = 0; k < L.n; k++) {
          const x = (k - (L.n - 1) / 2) * gap;
          const on = L.on.includes(k);
          ctx.beginPath();
          if (L.box) ctx.rect(x - rad, y - rad, rad * 2, rad * 2);
          else ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fillStyle = on ? accent : 'rgba(255,255,255,0.7)';
          ctx.fill();
          ctx.lineWidth = r * 0.04;
          ctx.strokeStyle = ink;
          ctx.stroke();
          ctx.font = `800 ${rad * 1.15}px ${FONT}`;
          ctx.fillStyle = on ? '#ffffff' : ink;
          ctx.fillText(L.box ? (on ? '✓' : '') : 'ABCD'[k], x, y + rad * 0.06);
        }
        small(L.small, r * 0.52);
      } else if (L.type === 'ts') {
        const w = r * 0.5;
        for (let q = 0; q < 2; q++) {
          const ch = q ? 'S' : 'Đ';
          const x = q ? r * 0.36 : -r * 0.36;
          const on = q === 0;
          ctx.beginPath();
          ctx.rect(x - w / 2, -r * 0.1 - w / 2, w, w);
          ctx.fillStyle = on ? accent : 'rgba(255,255,255,0.7)';
          ctx.fill();
          ctx.lineWidth = r * 0.04;
          ctx.strokeStyle = ink;
          ctx.stroke();
          ctx.font = `800 ${w * 0.66}px ${FONT}`;
          ctx.fillStyle = on ? '#ffffff' : ink;
          ctx.fillText(ch, x, -r * 0.1 + w * 0.04);
        }
        small(L.small, r * 0.5);
      } else if (L.type === 'diamond') {
        const s = r * 0.62;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.72, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.72, 0);
        ctx.closePath();
        ctx.fillStyle = accent;
        ctx.globalAlpha *= 0.55;
        ctx.fill();
        ctx.globalAlpha /= 0.55;
        ctx.lineWidth = r * 0.05;
        ctx.strokeStyle = 'rgba(28,43,58,0.55)';
        ctx.stroke();
      }
    }

    const LIGHT = [-0.35, -0.55, -0.76];
    const LL = Math.hypot(...LIGHT);

    class Sheet {
      constructor(section, opts = {}) {
        const sheetKey = section.dataset.sheet || section.dataset.miniSheet || 'truncOcta';
        this.isMini = Boolean(opts && opts.isMini);
        this.section = section;
        this.canvas = section.querySelector('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.net = makeNet(sheetKey);
        this.accent = getComputedStyle(section).getPropertyValue('--accent').trim() || '#0097b8';
        const acc = hexRgb(this.accent.startsWith('#') && this.accent.length === 7 ? this.accent : '#0097b8');
        const white = [255, 255, 255];
        this.palette = [
          [255, 255, 255],
          mixRgb(acc, white, 0.78),
          mixRgb(acc, white, 0.52),
          mixRgb(acc, white, 0.28),
          [34, 48, 64],
        ];
        this.innerRgb = mixRgb(acc, white, 0.66);
        this.cfg =
          sheetKey === 'gem'
            ? { yaw: 0, pitch: -1.22, spinZ: true }
            : { yaw: 1.05, pitch: 0.55, spinZ: false };

        const faces = this.net.faces;
        const key = faces.map((f) => (f.depth === 0 ? 0 : f.depth - 1 + 0.14 * Math.min(f.rank, 6)));
        const maxKey = Math.max(...key);
        this.win = clamp(0.64 - 0.03 * this.net.maxDepth, 0.28, 0.6);
        this.starts = key.map((k) => (maxKey > 0 ? ((1 - this.win) * k) / maxKey : 0));

        this.info = faces.map((f) => {
          const P = f.poly;
          let r = Infinity;
          for (let q = 0; q < P.length; q++) {
            const [x1, y1] = P[q];
            const [x2, y2] = P[(q + 1) % P.length];
            const ex = x2 - x1;
            const ey = y2 - y1;
            r = Math.min(r, Math.abs(ex * (f.c[1] - y1) - ey * (f.c[0] - x1)) / Math.hypot(ex, ey));
          }
          return { r };
        });
        const cnt = {};
        this.labels = this.isMini ? [] : faces.map((f) => makeLabel(sheetKey, f, cnt));

        this.cur = this.isMini || reduce ? 1 : 0;
        this.spin = 0;
        this.last = NaN;
        this.poseKey = NaN;
        this.M = null;
        this.V3 = null;
        this.angles = null;
        this.c3 = [0, 0, 0];
        this.q = 1;
        this.vis = false;
        this.top = 0;
        this.height = 0;
        this.w = 0;
        this.h = 0;
        this.resize();
        this._ro = new ResizeObserver(() => {
          this.resize();
          this.last = NaN;
        });
        this._ro.observe(this.canvas);
      }

      resize() {
        const dpr = Math.min(1.5, window.devicePixelRatio || 1) * this.q;
        const cw = this.canvas.clientWidth || (this.isMini ? 120 : 200);
        const ch = this.canvas.clientHeight || (this.isMini ? 84 : cw);
        this.w = cw;
        this.h = ch;
        this.canvas.width = Math.round(cw * dpr);
        this.canvas.height = Math.round(ch * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const isDark =
          document.documentElement.classList.contains('dark') ||
          document.documentElement.getAttribute('data-theme') === 'dark';
        const g = this.ctx.createRadialGradient(cw / 2, ch * 0.92, 2, cw / 2, ch * 0.92, Math.min(cw, ch) * 0.34);
        g.addColorStop(0, isDark ? 'rgba(0,0,0,0.44)' : 'rgba(28,43,58,0.22)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        this.shadow = g;
      }

      measure() {
        const r = this.section.getBoundingClientRect();
        this.top = r.top + window.scrollY;
        this.height = r.height;
      }

      updatePose() {
        if (this.poseKey === this.cur) return;
        this.poseKey = this.cur;
        const net = this.net;
        const foldT = this.cur;
        this.angles = net.faces.map((f, i) =>
          i === net.root ? 0 : ease(clamp((foldT - this.starts[i]) / this.win)) * f.fold
        );
        this.M = pose(net, this.angles);
        this.V3 = net.faces.map((f, i) => f.poly.map(([x, y]) => apply(this.M[i], x, y)));
        let cx = 0;
        let cy = 0;
        let cz = 0;
        let cnt = 0;
        this.V3.forEach((vs) =>
          vs.forEach((v) => {
            cx += v[0];
            cy += v[1];
            cz += v[2];
            cnt++;
          })
        );
        this.c3 = [cx / cnt, cy / cnt, cz / cnt];
      }

      draw() {
        this.updatePose();
        const { ctx, w, h, net, cfg, M, V3, angles } = this;
        const [cx, cy, cz] = this.c3;
        ctx.clearRect(0, 0, w, h);
        const n = net.faces.length;
        const ez = ease(this.cur);
        const yaw = cfg.spinZ ? 0 : cfg.yaw * ez + this.spin;
        const pitch = cfg.pitch * ez;
        const spZ = cfg.spinZ ? this.spin : 0;
        const cS = Math.cos(spZ);
        const sS = Math.sin(spZ);
        const cY = Math.cos(yaw);
        const sY = Math.sin(yaw);
        const cP = Math.cos(pitch);
        const sP = Math.sin(pitch);

        const cam = (p) => {
          let x = p[0] - cx;
          let y = p[1] - cy;
          let z = p[2] - cz;
          if (spZ) {
            const xs = x * cS - y * sS;
            y = x * sS + y * cS;
            x = xs;
          }
          const x1 = x * cY + z * sY;
          const z1 = -x * sY + z * cY;
          return [x1, y * cP - z1 * sP, y * sP + z1 * cP];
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

        const fit = (this.isMini ? 0.43 : 0.4) - 0.05 * ez;
        const scale = (Math.min(w, h) * fit) / R;
        const camD = R * 7;
        const prj = (q) => {
          const k = camD / (camD + q[2]);
          return [w / 2 + q[0] * scale * k, h / 2 + q[1] * scale * k];
        };
        const ptOf = (i, x, y) => prj(cam(apply(M[i], x, y)));

        if (ez > 0.02) {
          ctx.save();
          ctx.globalAlpha = ez;
          ctx.translate(0, h * 0.92);
          ctx.scale(1, 0.18);
          ctx.translate(0, -h * 0.92);
          ctx.fillStyle = this.shadow;
          ctx.beginPath();
          ctx.arc(w / 2, h * 0.92, w * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => zs[b] - zs[a]);
        const acc = this.accent;
        const isDarkTheme =
          document.documentElement.classList.contains('dark') ||
          document.documentElement.getAttribute('data-theme') === 'dark';
        ctx.lineJoin = 'round';

        for (let oi = 0; oi < n; oi++) {
          const i = order[oi];
          const f = net.faces[i];
          const pts = C3[i].map(prj);
          let area = 0;
          for (let k = 0; k < pts.length; k++) {
            const [x1, y1] = pts[k];
            const [x2, y2] = pts[(k + 1) % pts.length];
            area += x1 * y2 - x2 * y1;
          }
          const front = area > 0;
          const a = C3[i][0];
          const b = C3[i][1];
          const c = C3[i][2];
          let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
          let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
          let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          const nl = Math.hypot(nx, ny, nz) || 1;
          nx /= nl;
          ny /= nl;
          nz /= nl;
          if (nz > 0) {
            nx = -nx;
            ny = -ny;
            nz = -nz;
          }
          const lam = clamp((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / LL);
          const k = 0.58 + 0.42 * lam;

          ctx.beginPath();
          for (let q = 0; q < pts.length; q++) {
            if (q) ctx.lineTo(pts[q][0], pts[q][1]);
            else ctx.moveTo(pts[q][0], pts[q][1]);
          }
          ctx.closePath();
          ctx.fillStyle = rgb(front ? this.palette[f.tone] : this.innerRgb, k);
          ctx.fill();
          ctx.lineWidth = this.isMini ? 0.85 : 1.1;
          ctx.strokeStyle =
            isDarkTheme && front && f.tone === 4
              ? 'rgba(148,210,255,0.58)'
              : isDarkTheme
              ? 'rgba(12,34,56,0.85)'
              : 'rgba(28,43,58,0.9)';
          ctx.stroke();

          if (front && f.tone !== 4) {
            const cc = f.c;
            ctx.beginPath();
            for (let q = 0; q < f.poly.length; q++) {
              const p = ptOf(i, cc[0] + (f.poly[q][0] - cc[0]) * 0.7, cc[1] + (f.poly[q][1] - cc[1]) * 0.7);
              if (q) ctx.lineTo(p[0], p[1]);
              else ctx.moveTo(p[0], p[1]);
            }
            ctx.closePath();
            ctx.globalAlpha = 0.4;
            ctx.strokeStyle = acc;
            ctx.lineWidth = this.isMini ? 0.7 : 0.95;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }

          const L = this.labels[i];
          if (!this.isMini && front && L && area > 220) {
            const rr = this.info[i].r;
            const pc = ptOf(i, f.c[0], f.c[1]);
            const s = Math.min(scale * 0.78, Math.sqrt(area) / (rr * 2.35));
            const al = clamp((s * rr * 0.25 - 4.8) / 2.2);
            if (al > 0.02 && s > 0) {
              ctx.save();
              ctx.translate(pc[0], pc[1]);
              ctx.scale(s, s);
              ctx.globalAlpha = al;
              drawLabel(ctx, L, rr, f.tone, acc);
              ctx.restore();
            }
          }

          if (!this.isMini && f.hinge && angles[i] < f.fold * 0.995) {
            const p = ptOf(i, f.hinge.a[0], f.hinge.a[1]);
            const q = ptOf(i, f.hinge.b[0], f.hinge.b[1]);
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.lineCap = 'round';
            ctx.strokeStyle = acc;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p[0], p[1]);
            ctx.lineTo(q[0], q[1]);
            ctx.stroke();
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
    const introBox = { top: 0, height: 0, gliderW: 68 };
    const sheetByKey = new Map(sheets.map((s) => [s.section.dataset.sheet, s]));

    miniSheets.forEach((m, i) => {
      m.spin = i * 0.85;
      const card = m.section;
      const onClick = () => {
        const targetKey = card.dataset.targetPillar || card.dataset.miniSheet;
        const targetSheet = sheetByKey.get(targetKey);
        if (!targetSheet) return;
        const offset = Math.min(Math.round(targetSheet.height * 0.42), Math.round(FOLD_PX * 0.78));
        const targetY = Math.max(0, targetSheet.top - BAR + offset);
        smoothScrollToY(targetY, 560);
      };
      card.addEventListener('click', onClick);
      addCleanup(() => card.removeEventListener('click', onClick));
    });

    const measureAll = () => {
      allSheets.forEach((s) => s.measure());
      if (oriIntroEl) {
        const r = oriIntroEl.getBoundingClientRect();
        introBox.top = r.top + window.scrollY;
        introBox.height = r.height;
      }
      if (oriIntroGlider) {
        introBox.gliderW = oriIntroGlider.offsetWidth || 68;
      }
    };
    measureAll();
    sheets.forEach((s) => s.draw());
    miniSheets.forEach((m) => {
      m.cur = 1;
      m.poseKey = NaN;
      m.draw();
      m.last = m.spin;
    });

    const onResize = () => {
      readVars();
      measureAll();
      allSheets.forEach((s) => {
        s.last = NaN;
      });
    };
    window.addEventListener('resize', onResize, { passive: true });

    const bodyRo = new ResizeObserver(() => measureAll());
    bodyRo.observe(document.body);

    const themeObs = new MutationObserver(() => {
      allSheets.forEach((s) => {
        s.resize();
        s.last = NaN;
      });
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });

    let lastT = performance.now();
    let animFrames = 0;
    let slowFrames = 0;
    let oriRaf = 0;
    let oriDisposed = false;
    let gliderFlightState = 'idle';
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
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      let drewSheet = null;
      const sy = window.scrollY;
      const vh = window.innerHeight || 720;
      const vw = window.innerWidth || 390;
      const kS = 1 - Math.exp(-dt * 24);
      const decay = Math.exp(-dt * 9);

      if (oriIntroEl) {
        const introTop = introBox.top - sy;
        const introBottom = introTop + introBox.height;
        const firstNextTop = sheets[0] ? sheets[0].top - sy : Infinity;
        const introVisible = introBottom > BAR && introTop < vh && firstNextTop > BAR + 2;

        if (introVisible) {
          for (let mi = 0; mi < miniSheets.length; mi++) {
            const m = miniSheets[mi];
            m.cur = 1;
            if (!reduce) m.spin += dt * 0.42;
            if (m.spin !== m.last) {
              m.draw();
              m.last = m.spin;
            }
          }
        }

        if (oriIntroGlider) {
          const gw = introBox.gliderW || 68;
          const leftExitX = -(gw + 40);
          const rightExitX = vw + 48;
          const centerX = Math.max(12, (vw - gw) * 0.5);
          let gx = leftExitX;
          let gy = 0;
          let gRot = 0;
          let gAlpha = 0;
          let hovering = false;

          if (!reduce) {
            if (introTop > vh * 0.9) {
              gliderFlightState = 'idle';
            } else if (
              gliderFlightState === 'idle' &&
              introVisible &&
              introTop <= BAR + Math.round(vh * 0.28) &&
              firstNextTop > BAR + 40
            ) {
              gliderFlightState = 'active';
              gliderFlightStart = now;
            }

            if (gliderFlightState === 'active') {
              const elapsed = Math.max(0, (now - gliderFlightStart) / 1000);
              const IN_DUR = 0.48;
              const HOVER_DUR = 1.8;
              const OUT_DUR = 0.52;
              const TOTAL = IN_DUR + HOVER_DUR + OUT_DUR;
              if (elapsed < IN_DUR) {
                const p = elapsed / IN_DUR;
                const e = 1 - Math.pow(1 - p, 3);
                gx = leftExitX + (centerX - leftExitX) * e;
                gy = -Math.sin(p * Math.PI) * 5;
                gRot = -5 * (1 - e);
                gAlpha = clamp(p * 4);
                hovering = p > 0.72;
              } else if (elapsed < IN_DUR + HOVER_DUR) {
                const h = elapsed - IN_DUR;
                gx = centerX + Math.sin(h * 2.6) * 6;
                gy = Math.sin(h * 3.2) * 4;
                gRot = Math.cos(h * 2.8) * 3;
                gAlpha = 1;
                hovering = true;
              } else if (elapsed < TOTAL) {
                const p = (elapsed - IN_DUR - HOVER_DUR) / OUT_DUR;
                const e = p * p;
                gx = centerX + (rightExitX - centerX) * e;
                gy = -7 * e;
                gAlpha = p > 0.86 ? clamp((1 - p) / 0.14) : 1;
              } else {
                gliderFlightState = 'done';
                gx = rightExitX;
                gAlpha = 0;
              }
            }
          } else if (introVisible) {
            gx = centerX;
            gAlpha = 0.92;
          }

          const sKey = `${gx.toFixed(1)}|${gy.toFixed(1)}|${gRot.toFixed(1)}|${gAlpha.toFixed(2)}|${hovering ? 1 : 0}`;
          if (sKey !== gliderLastKey) {
            gliderLastKey = sKey;
            oriIntroGlider.classList.toggle('is-hovering', hovering);
            oriIntroGlider.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) rotate(${gRot.toFixed(1)}deg)`;
            oriIntroGlider.style.opacity = String(gAlpha);
          }
        }
      }

      for (let idx = 0; idx < sheets.length; idx++) {
        const s = sheets[idx];
        const nxt = sheets[idx + 1];
        const top = s.top - sy;
        const bottom = top + s.height;
        const nextTop = nxt ? nxt.top - sy : Infinity;
        const visible = bottom > BAR && top < vh && nextTop > BAR + 2;
        if (!visible) {
          s.vis = false;
          continue;
        }

        const tgt = reduce ? 1 : clamp((BAR - top) / (FOLD_PX * 0.78));
        if (!s.vis) {
          s.cur = tgt;
          s.vis = true;
          s.last = NaN;
        } else {
          s.cur += (tgt - s.cur) * kS;
          if (Math.abs(tgt - s.cur) < 0.0006) s.cur = tgt;
        }

        if (!reduce && s.cur > 0.985) s.spin += dt * 0.5;
        else s.spin *= decay;

        const key = s.cur + s.spin * 7;
        if (key !== s.last) {
          s.draw();
          s.last = key;
          drewSheet = s;
        }
      }

      if (drewSheet) {
        animFrames++;
        if (dt > 0.026) slowFrames++;
        if (animFrames >= 40) {
          if (slowFrames >= 7 && drewSheet.q > 0.55) {
            drewSheet.q = Math.max(0.55, drewSheet.q * 0.82);
            drewSheet.resize();
            drewSheet.last = NaN;
          }
          animFrames = 0;
          slowFrames = 0;
        }
      }

      oriRaf = requestAnimationFrame(frame);
    }

    oriRaf = requestAnimationFrame(frame);

    addCleanup(() => {
      oriDisposed = true;
      delete window.__triggerOriIntroDwell;
      cancelAnimationFrame(oriRaf);
      window.removeEventListener('resize', onResize);
      bodyRo.disconnect();
      themeObs.disconnect();
      allSheets.forEach((s) => {
        if (s._ro) s._ro.disconnect();
      });
    });
  }

  // =========================================================================
  // 6. REVEALS & #tac-dong CIRCULAR PROTRACTOR DIAL UNLOCK + COUNT-UP
  // =========================================================================
  function initRevealsAndImpactDials() {
    document.documentElement.classList.add('js-ready');
    const reveals = document.querySelectorAll('#schoolify-homepage-root .reveal');
    const impactSec = document.getElementById('tac-dong');

    if ('IntersectionObserver' in window && reveals.length) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      reveals.forEach((el) => obs.observe(el));
      addCleanup(() => obs.disconnect());
    } else {
      reveals.forEach((el) => el.classList.add('is-visible'));
    }

    if (impactSec) {
      let unlocked = false;
      const triggerImpact = () => {
        if (unlocked) return;
        unlocked = true;
        impactSec.classList.add('is-impact-unlocked');
        impactSec.querySelectorAll('.count-up[data-target]').forEach((el) => {
          const target = Number(el.getAttribute('data-target')) || 0;
          if (prefersReducedMotion) {
            el.textContent = String(target);
            return;
          }
          const t0 = performance.now();
          const dur = 920;
          const step = (now) => {
            const p = clamp01((now - t0) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = String(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(step);
            else el.textContent = String(target);
          };
          requestAnimationFrame(step);
        });
      };

      window.__triggerImpactSection = triggerImpact;
      addCleanup(() => {
        delete window.__triggerImpactSection;
      });

      if ('IntersectionObserver' in window) {
        const impObs = new IntersectionObserver(
          (entries) => {
            if (entries[0] && entries[0].isIntersecting) {
              triggerImpact();
              impObs.unobserve(impactSec);
            }
          },
          { threshold: 0.2 }
        );
        impObs.observe(impactSec);
        addCleanup(() => impObs.disconnect());
      } else {
        triggerImpact();
      }
    }
  }

  // =========================================================================
  // 7. TOP 3 CHAMPIONS PODIUM (#bang-vang)
  // =========================================================================
  function initChampionshipPodium() {
    const arena = document.getElementById('bang-vang');
    const podium = document.getElementById('champPodium');
    if (!arena || !podium) return;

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
      '<line x1="12" y1="3" x2="12" y2="21"/><line x1="7" y1="21" x2="17" y2="21"/><path d="M4 7h16"/>',
      '<path d="M12 2L4 21"/><path d="M12 2l8 19"/><circle cx="12" cy="5.5" r="1.7"/><path d="M6.5 15a8 8 0 0 0 11 0"/>',
      '<polygon points="12 3 21 19 3 19"/>',
    ];

    const slotsHtml = MAGIC_SUBJECT_PATHS.map(
      (paths, idx) =>
        `<div class="cyl-magic-slot" style="--angle:${idx * 30}deg"><div class="cyl-magic-glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg></div></div>`
    ).join('');

    const magicMarkup = `<div class="cyl-magic-track-outer"></div><div class="cyl-magic-track-inner"></div><div class="cyl-magic-rotator">${slotsHtml}</div>`;
    arena.querySelectorAll('.cyl-magic-floor').forEach((el) => {
      el.innerHTML = magicMarkup;
    });

    const FALLBACK_TOP3 = [
      { fullname: 'Nguyễn Minh Khôi', gradeLevel: '12', totalExams: 14, avgScore: 9.85, points: 240, avatarUrl: null },
      { fullname: 'Trần Khánh Linh', gradeLevel: '12', totalExams: 12, avgScore: 9.6, points: 195, avatarUrl: null },
      { fullname: 'Lê Hoàng Nam', gradeLevel: '11', totalExams: 11, avgScore: 9.5, points: 170, avatarUrl: null },
    ];

    let currentTop3 = FALLBACK_TOP3.slice();
    let hasAnimated = false;

    const getInitials = (name) => {
      const parts = String(name || 'HV').trim().split(/\s+/);
      return parts.length === 1
        ? parts[0].slice(0, 2).toUpperCase()
        : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const formatGems = (val) => {
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0) return '0';
      return Number.isInteger(n) ? String(n) : n.toFixed(1);
    };

    const animateGems = (el, targetVal, delayMs) => {
      if (!el) return;
      const target = Math.max(0, Number(targetVal) || 0);
      if (prefersReducedMotion) {
        el.textContent = `${formatGems(target)} Ngọc`;
        return;
      }
      setTimeout(() => {
        const dur = 720;
        const t0 = performance.now();
        const isDec = !Number.isInteger(target);
        const step = (now) => {
          const p = clamp01((now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          const cur = target * eased;
          el.textContent = `${isDec ? cur.toFixed(1) : Math.round(cur)} Ngọc`;
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = `${formatGems(target)} Ngọc`;
        };
        requestAnimationFrame(step);
      }, delayMs);
    };

    const renderTop3 = (rows, runAnim = false) => {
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
            img.onerror = () => {
              av.textContent = initials;
            };
            av.appendChild(img);
          } else {
            av.textContent = initials;
          }
        }
        if (nm) nm.textContent = d.fullname || 'Học viên Schoolify';
        if (meta) {
          const gr = d.gradeLevel ? `Lớp ${d.gradeLevel}` : 'THPT';
          const ex = Number.isFinite(Number(d.totalExams)) ? Number(d.totalExams) : 0;
          const avg = Number(d.avgScore || 0).toFixed(1);
          meta.textContent = `${gr} • ${ex} đề • TB ${avg}đ`;
        }
        if (gm) {
          const pts = d.points != null ? Number(d.points) : 0;
          if (runAnim) {
            animateGems(gm, pts, rankIdx === 3 ? 180 : rankIdx === 2 ? 320 : 460);
          } else {
            gm.textContent = `${formatGems(pts)} Ngọc`;
          }
        }
      });
    };

    renderTop3(currentTop3, false);

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0] && entries[0].isIntersecting && !hasAnimated) {
            hasAnimated = true;
            arena.classList.add('is-visible');
            renderTop3(currentTop3, true);
            obs.unobserve(arena);
          }
        },
        { threshold: 0.2 }
      );
      obs.observe(arena);
      addCleanup(() => obs.disconnect());
    } else {
      arena.classList.add('is-visible');
    }

    fetch('/api/v1/catalog/leaderboard')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!isHomepageActive || !json?.success || !Array.isArray(json?.data) || !json.data.length) return;
        const liveTop = json.data.slice(0, 3);
        while (liveTop.length < 3) liveTop.push(FALLBACK_TOP3[liveTop.length]);
        currentTop3 = liveTop;
        renderTop3(currentTop3, hasAnimated);
      })
      .catch(() => {});
  }

  // =========================================================================
  // 8. NEWS FILTERS & LIVE CMS (#tin-tuc)
  // =========================================================================
  function initNewsSection() {
    const newsSection = document.getElementById('tin-tuc');
    if (!newsSection) return;
    const newsGrid = newsSection.querySelector('.news-grid');
    const filterBtns = newsSection.querySelectorAll('.news-filter-btn[data-filter]');

    const bindFilters = () => {
      filterBtns.forEach((btn) => {
        btn.onclick = () => {
          filterBtns.forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          const f = btn.getAttribute('data-filter');
          newsSection.querySelectorAll('.news-card[data-cat]').forEach((card) => {
            const cat = card.getAttribute('data-cat');
            card.style.display = f === 'all' || cat === f ? 'flex' : 'none';
          });
        };
      });
    };

    bindFilters();

    if (!newsGrid) return;
    fetch('/api/v1/news/articles?onlyPublic=true')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!isHomepageActive || !Array.isArray(json?.data) || !json.data.length) return;
        const esc = (s) =>
          String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
        const fmtDate = (iso) => {
          if (!iso) return 'Mới cập nhật';
          const d = new Date(iso);
          if (Number.isNaN(d.getTime())) return 'Mới cập nhật';
          return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
        };
        const getCat = (a) => {
          const slug = String(a.category?.slug || '').toLowerCase();
          const title = String(a.title || '').toLowerCase();
          if (slug.includes('casio') || title.includes('casio')) return 'casio';
          if (slug.includes('tin') || title.includes('tin') || title.includes('sql')) return 'tin';
          return 'matran';
        };
        const getVis = (k) => {
          if (k === 'casio') {
            return `<div class="news-visual news-visual--casio"><div class="news-casio-screen"><span class="news-casio-fn">f(x) = x³ − 3x + 1</span><span class="news-casio-step">Table [Menu 8] • Step: 0.25 quét nghiệm nhanh</span></div><div class="news-visual-caption">Tiết kiệm 60% thời gian xử lý câu Đúng / Sai</div></div>`;
          }
          if (k === 'tin') {
            return `<div class="news-visual news-visual--code"><div class="news-code-snippet"><code>SELECT hs_id, MAX(diem) FROM ket_qua GROUP BY hs_id;</code></div><div class="news-visual-caption">CSDL Quan hệ SQL &amp; Tối ưu thuật toán O(n)</div></div>`;
          }
          return `<div class="news-visual news-visual--matran"><div class="news-visual-bar"><span class="bar-seg bar-seg--1" style="width: 35%;">12 TN (3đ)</span><span class="bar-seg bar-seg--2" style="width: 40%;">4 Đ/S (4đ)</span><span class="bar-seg bar-seg--3" style="width: 25%;">6 Điền (3đ)</span></div><div class="news-visual-caption">3 dạng thức mới 2025 • Tối ưu phân bổ 90 phút</div></div>`;
        };

        newsGrid.innerHTML = json.data
          .map((a, idx) => {
            const cat = getCat(a);
            const isFeatured = idx === 0 || a.is_featured;
            const tag = a.category?.name || (a.tags && a.tags[0]) || 'Chuyên Đề';
            const author = a.author_name || 'Schoolify';
            const readT = a.reading_time_minutes ? `${a.reading_time_minutes} phút đọc` : '3 phút đọc';
            const href = a.slug ? `/news/${encodeURIComponent(a.slug)}` : '#';
            return `<article class="news-card ${isFeatured ? 'news-card--featured' : ''}" data-cat="${cat}">
              <div class="news-card__top">
                <span class="news-tag ${isFeatured ? 'news-tag--cyan' : ''}">${esc(tag)}</span>
                <span class="news-badge">${esc(author)}</span>
              </div>
              ${getVis(cat)}
              <div class="news-card__body">
                <h3 class="news-card__title"><a href="${href}">${esc(a.title)}</a></h3>
                <p class="news-card__desc">${esc(a.excerpt || '')}</p>
              </div>
              <div class="news-card__foot">
                <span class="news-meta-item">${fmtDate(a.published_at || a.created_at)}</span>
                <span class="news-meta-sep">•</span>
                <span class="news-meta-item">${readT}</span>
              </div>
            </article>`;
          })
          .join('');
        bindFilters();
      })
      .catch(() => {});
  }

  // =========================================================================
  // 9. FAQ ACCORDION (#hoi-dap), CONTACT (#lien-he) & AUTH MODAL (#authModal)
  // =========================================================================
  function initFaqContactAndAuth() {
    // FAQ Accordion
    const faqItems = document.querySelectorAll('#faqAccordion .faq-item');
    faqItems.forEach((item) => {
      const btn = item.querySelector('.faq-trigger');
      if (!btn) return;
      const onTap = () => {
        const willOpen = !item.classList.contains('is-open');
        faqItems.forEach((other) => {
          const ob = other.querySelector('.faq-trigger');
          const open = other === item ? willOpen : false;
          other.classList.toggle('is-open', open);
          if (ob) ob.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
      };
      btn.addEventListener('click', onTap);
      addCleanup(() => btn.removeEventListener('click', onTap));
    });

    // Contact Form
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
      const nameIn = document.getElementById('contactName');
      const methodIn = document.getElementById('contactMethod');
      const msgIn = document.getElementById('contactMessage');
      const submitBtn = document.getElementById('contactSubmitBtn');
      const chips = document.querySelectorAll('#contactTopics .topic-chip');
      let selectedTopic = 'Hỗ trợ OTP / Tài khoản';

      chips.forEach((chip) => {
        const onChip = () => {
          selectedTopic = chip.getAttribute('data-topic') || 'Hỗ trợ chung';
          chips.forEach((c) => c.classList.toggle('is-active', c === chip));
        };
        chip.addEventListener('click', onChip);
        addCleanup(() => chip.removeEventListener('click', onChip));
      });

      const onSubmit = (e) => {
        e.preventDefault();
        const nv = nameIn ? nameIn.value.trim() : '';
        const mv = methodIn ? methodIn.value.trim() : '';
        const gv = msgIn ? msgIn.value.trim() : '';
        if (!nv || !mv || !gv) {
          showAppToast('Vui lòng điền đầy đủ Họ tên, SĐT/Email và Nội dung cần hỗ trợ.');
          return;
        }
        if (submitBtn) {
          submitBtn.textContent = 'Đã gửi tin nhắn thành công ✓';
          setTimeout(() => {
            submitBtn.textContent = 'Gửi tin nhắn tới Schoolify →';
          }, 3200);
        }
        contactForm.reset();
        showAppToast(`Cảm ơn ${nv}! Yêu cầu "${selectedTopic}" đã được ghi nhận.`);
      };
      contactForm.addEventListener('submit', onSubmit);
      addCleanup(() => contactForm.removeEventListener('submit', onSubmit));
    }

    // Auth CTA triggers -> Next.js /login (or /luyen-thi when logged in)
    const isLogged = () => {
      try {
        const raw = localStorage.getItem('schoolify-auth-storage');
        return Boolean(raw && JSON.parse(raw)?.state?.isAuthenticated);
      } catch (_) {
        return false;
      }
    };

    document.querySelectorAll('#schoolify-homepage-root [data-open-login]').forEach((btn) => {
      const onTap = (e) => {
        e.preventDefault();
        window.location.href = isLogged() ? '/luyen-thi' : '/login';
      };
      btn.addEventListener('click', onTap);
      addCleanup(() => btn.removeEventListener('click', onTap));
    });
  }

  // =========================================================================
  // 10. VERIFIED USER REVIEWS (#danh-gia)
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

    const getAuth = () => {
      try {
        const raw = localStorage.getItem('schoolify-auth-storage');
        if (!raw) return { loggedIn: false, token: null };
        const st = JSON.parse(raw)?.state || {};
        return {
          loggedIn: Boolean(st.isAuthenticated && st.user?.id),
          token: typeof st.token === 'string' && st.token ? st.token : null,
        };
      } catch (_) {
        return { loggedIn: false, token: null };
      }
    };

    const starsText = (n) => {
      const c = Math.min(5, Math.max(1, Math.round(Number(n) || 5)));
      return '★'.repeat(c) + '☆'.repeat(5 - c);
    };

    const initialsOf = (name) => {
      const p = String(name || 'HV').trim().split(/\s+/);
      return p.length === 1 ? p[0].slice(0, 2).toUpperCase() : (p[0][0] + p[p.length - 1][0]).toUpperCase();
    };

    const loadReviews = async () => {
      const auth = getAuth();
      try {
        const res = await fetch('/api/v1/reviews?limit=12', {
          headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
          credentials: 'include',
          cache: 'no-store',
        });
        const json = await res.json().catch(() => null);
        if (!isHomepageActive) return;
        const summary = json?.data?.summary || { totalReviews: 0, averageRating: 0 };
        const items = Array.isArray(json?.data?.items) ? json.data.items : [];
        const elig = json?.data?.myEligibility || null;

        const total = Number(summary.totalReviews || 0);
        const avg = Number(summary.averageRating || 0);
        if (avgScoreEl) avgScoreEl.textContent = total > 0 ? avg.toFixed(1) : '—';
        if (avgStarsEl) avgStarsEl.textContent = total > 0 ? starsText(avg) : '☆☆☆☆☆';
        if (totalCountEl) totalCountEl.textContent = total > 0 ? `${total} đánh giá xác thực` : 'Chưa có đánh giá nào';

        if (!items.length) {
          gridEl.innerHTML =
            '<div class="reviews-empty-card">Chưa có đánh giá nào được gửi. Hãy là học viên đầu tiên hoàn thành bài thi chính thức (không tính Đánh giá năng lực) và chia sẻ cảm nhận!</div>';
        } else {
          gridEl.innerHTML = items
            .map((it) => {
              const score =
                typeof it.verifiedExamScore === 'number'
                  ? `<span class="review-card__score">${it.verifiedExamScore.toFixed(1)}đ</span>`
                  : '';
              const exam = it.verifiedExamTitle
                ? `<div class="review-card__exam">✓ Đã thi: ${esc(it.verifiedExamTitle)}</div>`
                : '';
              const meta =
                [it.gradeLevel, it.schoolName].filter(Boolean).join(' • ') ||
                `Đã hoàn thành ${it.completedExamCount || 1} bài thi`;
              return `<article class="review-card">
                <div class="review-card__top"><span class="review-card__stars">${starsText(it.rating)}</span>${score}</div>
                <p class="review-card__content">“${esc(it.content)}”</p>
                ${exam}
                <div class="review-card__author">
                  <div class="review-card__avatar">${esc(initialsOf(it.authorName))}</div>
                  <div class="review-card__author-info">
                    <strong>${esc(it.authorName || 'Học viên Schoolify')}</strong>
                    <span>${esc(meta)}</span>
                  </div>
                </div>
              </article>`;
            })
            .join('');
        }

        if (elig && elig.eligible) {
          const existing = elig.existingReview;
          let rating = existing ? Number(existing.rating) || 5 : 5;
          composerEl.innerHTML = `<form class="reviews-form" id="homepageReviewForm">
            <div class="reviews-form__top">
              <span class="reviews-verified-pill">✓ Đủ điều kiện • Đã hoàn thành ${Number(elig.completedExamCount || 1)} bài thi</span>
              <div class="reviews-star-picker">${[1, 2, 3, 4, 5]
                .map((n) => `<button type="button" class="reviews-star-btn ${n <= rating ? 'is-active' : ''}" data-star="${n}">★</button>`)
                .join('')}</div>
            </div>
            <textarea id="homepageReviewContent" class="reviews-textarea" maxlength="800" placeholder="Chia sẻ trải nghiệm làm đề thi, ma trận 2025 hoặc lời giải Gia Sư AI của bạn (tối thiểu 10 ký tự)..." required>${esc(existing?.content || '')}</textarea>
            <div class="reviews-form__foot">
              <button type="submit" class="cta-solid reviews-btn" id="homepageReviewSubmitBtn">${existing ? 'Cập nhật đánh giá ✓' : 'Gửi đánh giá của bạn →'}</button>
            </div>
          </form>`;

          const starBtns = composerEl.querySelectorAll('.reviews-star-btn');
          starBtns.forEach((b) => {
            b.onclick = () => {
              rating = Number(b.getAttribute('data-star')) || 5;
              starBtns.forEach((sb) => sb.classList.toggle('is-active', Number(sb.getAttribute('data-star')) <= rating));
            };
          });

          const rForm = document.getElementById('homepageReviewForm');
          const rText = document.getElementById('homepageReviewContent');
          const rBtn = document.getElementById('homepageReviewSubmitBtn');
          if (rForm && rText) {
            rForm.onsubmit = async (ev) => {
              ev.preventDefault();
              const val = rText.value.trim();
              if (val.length < 10) {
                showAppToast('Vui lòng nhập nội dung đánh giá tối thiểu 10 ký tự.');
                return;
              }
              const latest = getAuth();
              if (rBtn) rBtn.disabled = true;
              try {
                const postRes = await fetch('/api/v1/reviews', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    ...(latest.token ? { Authorization: `Bearer ${latest.token}` } : {}),
                  },
                  credentials: 'include',
                  body: JSON.stringify({ rating, content: val }),
                });
                const postJson = await postRes.json().catch(() => null);
                if (!postRes.ok || !postJson?.success) {
                  showAppToast(postJson?.message || 'Không thể gửi đánh giá lúc này.');
                  return;
                }
                showAppToast('Cảm ơn bạn! Đánh giá đã được cập nhật.');
                await loadReviews();
              } catch (_) {
                showAppToast('Không thể kết nối máy chủ.');
              } finally {
                if (rBtn) rBtn.disabled = false;
              }
            };
          }
        }
      } catch (_) {}
    };

    loadReviews();
  }

  // =========================================================================
  // 11. FLOATING .scroll-dock (BACK-TO-TOP + FULL AUTO-SCROLL CRUISE TOUR)
  // =========================================================================
  function initScrollDockAndAutoCruise() {
    const backBtn = document.getElementById('backToTopBtn');
    const heroPlane = document.getElementById('heroShipRig');
    if (!backBtn || !backBtn.parentNode) return;

    const origParent = backBtn.parentNode;
    const dock = document.createElement('div');
    dock.className = 'scroll-dock';
    dock.id = 'scrollDock';
    origParent.insertBefore(dock, backBtn);
    dock.appendChild(backBtn);

    const autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = 'auto-scroll-btn';
    autoBtn.id = 'autoScrollBtn';
    autoBtn.setAttribute('aria-label', 'Bật chế độ tự lướt xuống từng phần');
    autoBtn.setAttribute('aria-pressed', 'false');
    autoBtn.innerHTML =
      '<svg class="auto-scroll-btn__icon auto-scroll-btn__icon--play" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 6 5 5 5-5"/><path d="m7 13 5 5 5-5"/></svg>' +
      '<svg class="auto-scroll-btn__icon auto-scroll-btn__icon--pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
    dock.appendChild(autoBtn);

    let autoActive = false;
    let autoRaf = 0;
    let autoFinishTimer = 0;
    let autoStartedAt = 0;

    const getScrollY = () => window.scrollY || document.documentElement.scrollTop || 0;

    const checkChatOpen = () => {
      const chatOpen = document.querySelector('[data-chat-open], [aria-label="Đóng hộp thoại"], [placeholder*="Nhập câu hỏi"]');
      dock.classList.toggle('is-chat-open', Boolean(chatOpen));
      if (chatOpen && autoActive) stopAuto(false, true);
    };

    const setAutoUi = (on) => {
      autoBtn.classList.toggle('is-active', on);
      autoBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      autoBtn.setAttribute('aria-label', on ? 'Dừng tự lướt' : 'Bật chế độ tự lướt xuống từng phần');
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
      if (!silent) {
        showAppToast(finished ? 'Đã lướt tới cuối trang.' : 'Đã dừng tự lướt.');
      }
    }

    const buildTourMap = () => {
      const y = getScrollY();
      const vh = window.innerHeight || 740;
      const maxScroll = Math.max(
        0,
        Math.max(document.body ? document.body.scrollHeight : 0, document.documentElement ? document.documentElement.scrollHeight : 0) - vh
      );

      let cdTop = vh;
      let pinDist = vh * 1.9;
      const chuyenDich = document.getElementById('chuyen-dich');
      if (chuyenDich) {
        const cdRect = chuyenDich.getBoundingClientRect();
        cdTop = Math.max(0, cdRect.top + y);
        pinDist = chuyenDich.offsetHeight > vh ? chuyenDich.offsetHeight - vh : vh * 1.9;
      }
      const cdEnd = cdTop + pinDist;

      let ctaTargetY = maxScroll;
      const closingCta = document.querySelector('section.closing-cta');
      if (closingCta) {
        const box = closingCta.querySelector('.closing-cta__box') || closingCta;
        const r = box.getBoundingClientRect();
        ctaTargetY = Math.min(maxScroll, Math.max(0, Math.round(r.top + y - Math.max(0, (vh - r.height) / 2))));
      }

      const dwellStops = [];
      const oriSection = document.getElementById('cong-nghe');
      const oriFoldPx = oriSection ? parseFloat(getComputedStyle(oriSection).getPropertyValue('--ori-fold')) || 240 : 240;
      const oriIntroEl = document.querySelector('#cong-nghe .ori-pillar.ori-intro');
      if (oriIntroEl) {
        const ir = oriIntroEl.getBoundingClientRect();
        const introStopY = Math.round(ir.top + y + 36);
        if (introStopY > cdEnd + 20 && introStopY < ctaTargetY - 120) {
          dwellStops.push({
            targetY: introStopY,
            dwellMs: 2100,
            brakeDist: 220,
            fastApproach: true,
            visited: false,
            onArrive: () => {
              if (typeof window.__triggerOriIntroDwell === 'function') {
                window.__triggerOriIntroDwell();
              }
            },
          });
        }
      }

      document.querySelectorAll('#cong-nghe .ori-pillar[data-sheet]').forEach((el) => {
        const r = el.getBoundingClientRect();
        const stopY = Math.round(r.top + y + oriFoldPx * 0.86);
        if (stopY > cdEnd + 20 && stopY < ctaTargetY - 120) {
          dwellStops.push({
            targetY: stopY,
            dwellMs: 2700,
            brakeDist: 220,
            fastApproach: true,
            visited: false,
          });
        }
      });

      const impactEl = document.getElementById('tac-dong');
      if (impactEl) {
        const r = impactEl.getBoundingClientRect();
        const stopY = Math.round(r.top + y + Math.max(0, (r.height - vh) * 0.18));
        if (stopY > cdEnd + 40 && stopY < ctaTargetY - 120) {
          dwellStops.push({
            targetY: stopY,
            dwellMs: 1600,
            brakeDist: 200,
            visited: false,
            onArrive: () => {
              if (typeof window.__triggerImpactSection === 'function') {
                window.__triggerImpactSection();
              }
            },
          });
        }
      }

      const focalPoints = [];
      ['#bang-vang', '#goi-dang-ky', '#hoi-dap #faqAccordion', '#lien-he .contact-layout'].forEach((sel) => {
        const el = document.querySelector(sel);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const centerY = r.top + y - Math.max(40, (vh - Math.min(r.height, vh * 0.78)) * 0.4);
        if (centerY > cdEnd + 60 && centerY < ctaTargetY - 180) {
          focalPoints.push({ targetY: centerY, radius: 180, minSpeed: 175 });
        }
      });

      return { cdTop, pinDist, cdEnd, ctaTargetY, dwellStops, focalPoints };
    };

    const startAuto = () => {
      if (autoActive) return;
      cancelAnimationFrame(manualTweenRaf);
      document.documentElement.setAttribute('data-auto-scrolling', 'true');
      document.documentElement.style.scrollBehavior = 'auto';
      if (document.body) document.body.style.scrollBehavior = 'auto';

      let tour = buildTourMap();
      let curY = getScrollY();

      if (curY >= tour.ctaTargetY - 40) {
        curY = 0;
        setInstantScrollY(0);
        tour = buildTourMap();
      } else {
        tour.dwellStops.forEach((ds) => {
          if (ds.targetY < curY - 20) ds.visited = true;
        });
      }

      autoActive = true;
      autoStartedAt = performance.now();
      setAutoUi(true);
      showAppToast('Tự lướt đã bật — chạm hoặc vuốt để dừng.');

      let currentSpeed = 260;
      let lastNow = performance.now();
      let pauseUntil = 0;

      const tick = (now) => {
        if (!autoActive) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;

        if (now < pauseUntil) {
          currentSpeed = 0;
          autoRaf = requestAnimationFrame(tick);
          return;
        }

        const rem = tour.ctaTargetY - curY;
        if (rem <= 1.5) {
          setInstantScrollY(tour.ctaTargetY);
          autoFinishTimer = setTimeout(() => {
            if (autoActive) stopAuto(true, false);
          }, 800);
          return;
        }

        let nextDwell = null;
        for (let i = 0; i < tour.dwellStops.length; i++) {
          if (!tour.dwellStops[i].visited) {
            nextDwell = tour.dwellStops[i];
            break;
          }
        }

        let targetSpeed = 420;
        let speedBlend = 9.0;
        const stopBrakeDist = nextDwell ? nextDwell.brakeDist || 200 : 200;

        if (nextDwell && nextDwell.targetY - curY <= stopBrakeDist) {
          const distToStop = nextDwell.targetY - curY;
          if (distToStop <= 3.5) {
            curY = nextDwell.targetY;
            nextDwell.visited = true;
            currentSpeed = 0;
            pauseUntil = now + nextDwell.dwellMs;
            setInstantScrollY(curY);
            if (typeof nextDwell.onArrive === 'function') nextDwell.onArrive();
            autoRaf = requestAnimationFrame(tick);
            return;
          }
          const isFastSlide = Boolean(nextDwell.fastApproach);
          if (isFastSlide) speedBlend = 15.0;
          targetSpeed = Math.max(52, distToStop * (isFastSlide ? 2.4 : 2.1));
        } else if (rem < 360) {
          targetSpeed = Math.max(44, rem * 1.28);
        } else if (curY >= tour.cdTop - 30 && curY <= tour.cdEnd) {
          const pCD = clamp01((curY - tour.cdTop) / Math.max(1, tour.pinDist));
          targetSpeed = pCD >= 0.8 ? 780 : 265;
          if (pCD >= 0.8) speedBlend = 13.0;
        } else if (nextDwell && nextDwell.fastApproach && curY > tour.cdEnd) {
          targetSpeed = 1150;
          speedBlend = 15.0;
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
        autoRaf = requestAnimationFrame(tick);
      };

      autoRaf = requestAnimationFrame(tick);
    };

    const toggleAuto = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (autoActive) stopAuto(false, false);
      else startAuto();
    };

    const onPlaneKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        toggleAuto(e);
      }
    };

    autoBtn.addEventListener('click', toggleAuto);
    if (heroPlane) {
      heroPlane.addEventListener('click', toggleAuto);
      heroPlane.addEventListener('keydown', onPlaneKey);
    }

    const onBackTap = () => {
      stopAuto(false, true);
      smoothScrollToY(0, 560);
    };
    backBtn.addEventListener('click', onBackTap);

    const onUserTouch = (e) => {
      if (!autoActive) return;
      // Ignore residual synthetic touch/pointer events right after tapping plane/button
      if (performance.now() - autoStartedAt < 340) return;
      if (e && e.target && e.target.nodeType === 1) {
        if (dock.contains(e.target)) return;
        if (heroPlane && heroPlane.contains(e.target)) return;
      }
      stopAuto(false, false);
    };

    const onScroll = () => {
      const y = getScrollY();
      backBtn.classList.toggle('is-visible', y > 460);
    };

    onScroll();
    checkChatOpen();
    const chatTimer = setInterval(() => {
      if (!autoActive) checkChatOpen();
    }, 600);

    window.addEventListener('touchstart', onUserTouch, { passive: true });
    window.addEventListener('wheel', onUserTouch, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    addCleanup(() => {
      stopAuto(false, true);
      cancelAnimationFrame(manualTweenRaf);
      clearInterval(chatTimer);
      autoBtn.removeEventListener('click', toggleAuto);
      if (heroPlane) {
        heroPlane.removeEventListener('click', toggleAuto);
        heroPlane.removeEventListener('keydown', onPlaneKey);
      }
      backBtn.removeEventListener('click', onBackTap);
      window.removeEventListener('touchstart', onUserTouch);
      window.removeEventListener('wheel', onUserTouch);
      window.removeEventListener('scroll', onScroll);
      if (dock.parentNode) {
        dock.parentNode.insertBefore(backBtn, dock);
        dock.parentNode.removeChild(dock);
      }
    });
  }

  // =========================================================================
  // PUBLIC HOOKS FOR NEXT.JS SPA
  // =========================================================================
  function destroyMobileHomepage() {
    isHomepageActive = false;
    clearTimeout(toastTimer);
    while (cleanups.length) {
      const fn = cleanups.pop();
      try {
        fn();
      } catch (_) {}
    }
  }

  function initMobileHomepage() {
    destroyMobileHomepage();
    isHomepageActive = true;
    initMobilePreloader();
    initScrollProgressBar();
    initHeroSkyCanvas();
    initFlightScrollChoreography();
    initOrigamiPolyhedra();
    initRevealsAndImpactDials();
    initChampionshipPodium();
    initNewsSection();
    initFaqContactAndAuth();
    initUserReviewsSection();
    initScrollDockAndAutoCruise();
  }

  window.__initSchoolifyHomepageMobile = initMobileHomepage;
  window.__destroySchoolifyHomepageMobile = destroyMobileHomepage;
})();
