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
      fill.style.transform = `translate3d(${(pct - 100).toFixed(2)}%, 0, 0)`;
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
    let progressRo = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      progressRo = new ResizeObserver(measure);
      progressRo.observe(document.body);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    addCleanup(() => {
      clearTimeout(tLate);
      if (progressRo) progressRo.disconnect();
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
      if (!visible || document.hidden) return;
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
        ctx.globalAlpha = n.a;
        ctx.fillStyle = n.amber ? '#F59E0B' : n.cyan ? '#00D4FF' : '#F1F5F9';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.lineWidth = 0.7;
      ctx.strokeStyle = '#00B8DD';
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 9600) {
            ctx.globalAlpha = (1 - d2 / 9600) * 0.18;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      if (!prefersReducedMotion && visible && !document.hidden) {
        rafId = requestAnimationFrame(draw);
      }
    };

    resize();
    draw();

    const onResize = () => {
      resize();
      if (!rafId && visible && !document.hidden) draw();
    };
    const onHeroVis = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && visible && !rafId && !prefersReducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onHeroVis);

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          visible = Boolean(entries[0] && entries[0].isIntersecting);
          if (visible && !document.hidden && !rafId && !prefersReducedMotion) {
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
      document.removeEventListener('visibilitychange', onHeroVis);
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

    let BAR = 0, FOLD_PX = 240;
    const readVars = () => {
      BAR = 0;
      root.style.setProperty('--ori-bar', '0px');
      FOLD_PX = parseFloat(getComputedStyle(root).getPropertyValue('--ori-fold')) || 240;
    };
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
      if (L.type === 'ai_bt') {
        const isHolo = tone === 5 || tone === 6;
        const ink = isHolo ? '#0a3647' : '#e3faff';
        const soft = isHolo ? 'rgba(10,54,71,0.76)' : 'rgba(148,236,255,0.78)';
        const maxW = r * 1.72;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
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
        this.resize();
        this._ro = new ResizeObserver(() => { this.resize(); this.last = NaN; });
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
        const dpr = Math.min(1.5, window.devicePixelRatio || 1) * this.q;
        const cw = this.canvas.clientWidth || (this.isMini ? 120 : 280);
        const ch = this.canvas.clientHeight || (this.isMini ? 84 : cw);
        this.w = cw; this.h = ch;
        this.canvas.width = Math.round(cw * dpr); this.canvas.height = Math.round(ch * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const isDark = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme') === 'dark';
        const g = this.ctx.createRadialGradient(cw / 2, ch * 0.92, 2, cw / 2, ch * 0.92, Math.min(cw, ch) * 0.34);
        g.addColorStop(0, isDark ? 'rgba(0,0,0,0.44)' : 'rgba(28,43,58,0.22)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        this.shadow = g;
      }

      measure() {
        const r = this.section.getBoundingClientRect();
        this.top = r.top + window.scrollY; this.height = r.height;
      }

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
        const isDark = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme') === 'dark';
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

        const order = ez > 0.04 ? sortFacesNewell(activeIndices, zs, pts2D, C3, camD) : activeIndices.sort((a, b) => zs[b] - zs[a]);
        ctx.lineJoin = 'round';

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
              ctx.scale(s, s);
              ctx.globalAlpha *= al;
              drawLabel(ctx, L, rr, f.tone, this.accent);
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
        const isDarkTheme = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme') === 'dark';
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
              ctx.scale(s, s);
              ctx.globalAlpha = al;
              drawLabel(ctx, L, rr, f.tone, acc);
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
    const introBox = { top: 0, height: 0, gliderW: 68 };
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
        smoothScrollToY(targetY, 560);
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
        introBox.gliderW = oriIntroGlider.offsetWidth || 68;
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
    let oriRaf = 0, oriDisposed = false, oriInView = true;
    let gliderFlightState = 'idle', gliderFlightStart = 0, gliderLastKey = '';
    const ensureOriRaf = () => {
      if (oriDisposed || !oriInView || document.hidden || oriRaf) return;
      lastT = performance.now();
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
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      let drewSheet = null;
      const sy = window.scrollY, vh = window.innerHeight || 760, vw = window.innerWidth || 1024;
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
            const minStep = m._hover ? 0 : 34;
            if (m.isAiBot) {
              if (!reduce) m.stepAiTimers(dt * (m._hover ? 1.35 : 1.0));
              if (!minStep || now - (m._lastDraw || 0) >= minStep) {
                const mKey = reduce ? 1 : m.floatTime;
                if (mKey !== m.last) { m.draw(); m.last = mKey; m._lastDraw = now; }
              }
            } else {
              if (!reduce) m.spin += dt * (m._hover ? 1.45 : 0.42);
              if (!minStep || now - (m._lastDraw || 0) >= minStep) {
                if (m.spin !== m.last) { m.draw(); m.last = m.spin; m._lastDraw = now; }
              }
            }
          }
        }

        if (oriIntroGlider) {
          const gw = introBox.gliderW || 68;
          const leftExitX = -(gw + 40), rightExitX = vw + 48, centerX = Math.max(12, (vw - gw) * 0.5);
          let gx = leftExitX, gy = 0, gRot = 0, gAlpha = 0, hovering = false;
          if (!reduce) {
            if (introTop > vh * 0.9) gliderFlightState = 'idle';
            else if (gliderFlightState === 'idle' && introVisible && introTop <= BAR + Math.round(vh * 0.28) && firstNextTop > BAR + 40) {
              gliderFlightState = 'active'; gliderFlightStart = now;
            }
            if (gliderFlightState === 'active') {
              const elapsed = Math.max(0, (now - gliderFlightStart) / 1000);
              const IN_DUR = 0.48, HOVER_DUR = 1.8, OUT_DUR = 0.52, TOTAL = IN_DUR + HOVER_DUR + OUT_DUR;
              if (elapsed < IN_DUR) {
                const p = elapsed / IN_DUR, e = 1 - Math.pow(1 - p, 3);
                gx = leftExitX + (centerX - leftExitX) * e; gy = -Math.sin(p * Math.PI) * 5; gRot = -5 * (1 - e); gAlpha = clamp(p * 4); hovering = p > 0.72;
              } else if (elapsed < IN_DUR + HOVER_DUR) {
                const h = elapsed - IN_DUR;
                gx = centerX + Math.sin(h * 2.6) * 6; gy = Math.sin(h * 3.2) * 4; gRot = Math.cos(h * 2.8) * 3; gAlpha = 1; hovering = true;
              } else if (elapsed < TOTAL) {
                const p = (elapsed - IN_DUR - HOVER_DUR) / OUT_DUR, e = p * p;
                gx = centerX + (rightExitX - centerX) * e; gy = -7 * e; gAlpha = p > 0.86 ? clamp((1 - p) / 0.14) : 1;
              } else { gliderFlightState = 'done'; gx = rightExitX; gAlpha = 0; }
            }
          } else if (introVisible) { gx = centerX; gAlpha = 0.92; }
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

        if (s.isAiBot) {
          if (tgt < 0.26) {
            s._foldArmed = true;
          } else if (s._foldArmed && tgt >= 0.30) {
            s._foldArmed = false;
            s.rollEmotion();
          }
          if (!reduce) s.stepAiTimers(dt);
          const key = s.cur + (reduce ? 0 : s.floatTime) + s.emotionIdx * 13;
          if (key !== s.last) { s.draw(); s.last = key; drewSheet = s; }
        } else {
          if (!reduce && s.cur > 0.985) s.spin += dt * 0.5; else s.spin *= decay;
          const key = s.cur + s.spin * 7;
          if (key !== s.last) { s.draw(); s.last = key; drewSheet = s; }
        }
      }

      if (drewSheet) {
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
      oriRaf = requestAnimationFrame(frame);
    }

    let oriSectionObs = null;
    if ('IntersectionObserver' in window) {
      oriInView = false;
      oriSectionObs = new IntersectionObserver(
        (entries) => {
          oriInView = Boolean(entries[0] && entries[0].isIntersecting);
          if (oriInView) {
            ensureOriRaf();
          } else if (oriRaf) {
            cancelAnimationFrame(oriRaf);
            oriRaf = 0;
          }
        },
        { rootMargin: '280px 0px', threshold: 0 }
      );
      oriSectionObs.observe(root);
    } else {
      ensureOriRaf();
    }

    const onOriVis = () => {
      if (document.hidden) {
        if (oriRaf) {
          cancelAnimationFrame(oriRaf);
          oriRaf = 0;
        }
      } else {
        ensureOriRaf();
      }
    };
    document.addEventListener('visibilitychange', onOriVis);

    addCleanup(() => {
      oriDisposed = true;
      delete window.__triggerOriIntroDwell;
      if (oriRaf) cancelAnimationFrame(oriRaf);
      if (oriSectionObs) oriSectionObs.disconnect();
      document.removeEventListener('visibilitychange', onOriVis);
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
    autoBtn.setAttribute('aria-label', 'Bật chế độ tự động lướt');
    autoBtn.setAttribute('aria-pressed', 'false');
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

    let autoActive = false;
    let autoRaf = 0;
    let autoFinishTimer = 0;
    let autoStartedAt = 0;
    let stepActive = false;
    let stepRaf = 0;
    let stepTargetY = null;
    let stepOnArrive = null;
    let stepMap = null;
    let stepCurY = 0;
    let stepSpeed = 0;
    let stepLastNow = 0;
    let stepStartedAt = 0;

    const getScrollY = () => window.scrollY || document.documentElement.scrollTop || 0;
    let cachedMaxScroll = 0;
    const recalcMaxScroll = () => {
      cachedMaxScroll = Math.max(
        0,
        Math.max(
          document.body ? document.body.scrollHeight : 0,
          document.documentElement ? document.documentElement.scrollHeight : 0
        ) - (window.innerHeight || 740)
      );
    };
    recalcMaxScroll();
    const getMaxScroll = () => cachedMaxScroll || (recalcMaxScroll(), cachedMaxScroll);

    const checkChatOpen = () => {
      const chatOpen = document.querySelector('[data-chat-open], [aria-label="Đóng hộp thoại"], [placeholder*="Nhập câu hỏi"]');
      dock.classList.toggle('is-chat-open', Boolean(chatOpen));
      if (chatOpen) {
        if (autoActive) stopAuto(false, true);
        if (stepActive) stopStep();
      }
    };

    const setAutoUi = (on) => {
      autoBtn.classList.toggle('is-active', on);
      autoBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      autoBtn.setAttribute('aria-label', on ? 'Tạm dừng tự động lướt' : 'Bật chế độ tự động lướt');
      autoBtn.title = on ? 'Tạm dừng tự lướt' : 'Tự động lướt trang';
    };

    function stopStep() {
      if (!stepActive && !stepRaf) return;
      stepActive = false;
      cancelAnimationFrame(stepRaf);
      stepRaf = 0;
      stepTargetY = null;
      stepOnArrive = null;
      stepMap = null;
      stepSpeed = 0;
      prevBtn.classList.remove('is-stepping');
      nextBtn.classList.remove('is-stepping');
      if (!autoActive) {
        document.documentElement.removeAttribute('data-auto-scrolling');
      }
    }

    const buildSectionStops = () => {
      const y = getScrollY();
      const vh = window.innerHeight || 740;
      const maxScroll = getMaxScroll();
      const headerOffset = 68;
      const raw = [{ y: 0 }];

      const addStop = (posY, onArrive) => {
        if (!Number.isFinite(posY)) return;
        raw.push({
          y: Math.max(0, Math.min(maxScroll, Math.round(posY))),
          onArrive,
        });
      };

      let cdTop = vh;
      let pinDist = vh * 1.9;
      const chuyenDich = document.getElementById('chuyen-dich');
      if (chuyenDich) {
        const cdRect = chuyenDich.getBoundingClientRect();
        cdTop = Math.max(0, cdRect.top + y);
        pinDist = chuyenDich.offsetHeight > vh ? chuyenDich.offsetHeight - vh : vh * 1.9;
        addStop(cdTop + Math.round(pinDist * 0.44));
        addStop(cdTop + Math.round(pinDist * 0.74));
      }
      const cdEnd = cdTop + pinDist;

      let oriTop = cdEnd;
      let oriEnd = cdEnd;
      const oriSection = document.getElementById('cong-nghe');
      if (oriSection) {
        const or = oriSection.getBoundingClientRect();
        oriTop = Math.max(0, or.top + y);
        oriEnd = oriTop + oriSection.offsetHeight;
      }
      const oriFoldPx = oriSection ? parseFloat(getComputedStyle(oriSection).getPropertyValue('--ori-fold')) || 240 : 240;
      const oriIntroEl = document.querySelector('#cong-nghe .ori-pillar.ori-intro');
      if (oriIntroEl) {
        const ir = oriIntroEl.getBoundingClientRect();
        addStop(ir.top + y + 36, () => {
          if (typeof window.__triggerOriIntroDwell === 'function') {
            window.__triggerOriIntroDwell();
          }
        });
      }

      document.querySelectorAll('#cong-nghe .ori-pillar[data-sheet]').forEach((el) => {
        const r = el.getBoundingClientRect();
        addStop(r.top + y + oriFoldPx * 0.86);
      });

      const impactEl = document.getElementById('tac-dong');
      if (impactEl) {
        const r = impactEl.getBoundingClientRect();
        addStop(r.top + y + Math.max(0, (r.height - vh) * 0.18), () => {
          if (typeof window.__triggerImpactSection === 'function') {
            window.__triggerImpactSection();
          }
        });
      }

      ['#bang-vang', '#goi-dang-ky', '#tin-tuc', '#hoi-dap', '#lien-he', '#danh-gia'].forEach((sel) => {
        const el = document.querySelector(sel);
        if (!el) return;
        const r = el.getBoundingClientRect();
        addStop(r.top + y - headerOffset);
      });

      const closingCta = document.querySelector('section.closing-cta');
      if (closingCta) {
        const box = closingCta.querySelector('.closing-cta__box') || closingCta;
        const r = box.getBoundingClientRect();
        addStop(r.top + y - Math.max(0, (vh - r.height) / 2));
      }

      if (maxScroll > 120) {
        addStop(maxScroll);
      }

      raw.sort((a, b) => a.y - b.y);
      const stops = [];
      for (let i = 0; i < raw.length; i++) {
        if (!stops.length || raw[i].y - stops[stops.length - 1].y > 40) {
          stops.push(raw[i]);
        }
      }
      return { stops, cdTop, pinDist, cdEnd, oriTop, oriEnd };
    };

    const stepTick = (now) => {
      if (!stepActive || stepTargetY === null || !stepMap) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - stepLastNow) / 1000));
      stepLastNow = now;

      const delta = stepTargetY - stepCurY;
      const rem = Math.abs(delta);
      const sign = delta >= 0 ? 1 : -1;

      if (rem <= 2.2) {
        const arriveFn = stepOnArrive;
        setInstantScrollY(stepTargetY);
        stopStep();
        if (typeof arriveFn === 'function') arriveFn();
        return;
      }

      let targetSpeed = 420;
      let speedBlend = 9.0;

      if (rem <= 200) {
        targetSpeed = Math.max(46, rem * 2.15);
        speedBlend = 12.0;
      } else if (stepCurY >= stepMap.cdTop - 30 && stepCurY <= stepMap.cdEnd) {
        if (sign > 0) {
          const pCD = clamp01((stepCurY - stepMap.cdTop) / Math.max(1, stepMap.pinDist));
          targetSpeed = pCD >= 0.78 ? 720 : 265;
          if (pCD >= 0.78) speedBlend = 12.0;
        } else {
          targetSpeed = 440;
        }
      } else if (stepCurY >= stepMap.oriTop - 60 && stepCurY <= stepMap.oriEnd + 40) {
        targetSpeed = 460;
      }

      stepSpeed += (targetSpeed - stepSpeed) * (1 - Math.exp(-speedBlend * dt));
      const move = Math.min(rem, stepSpeed * dt);
      stepCurY += sign * move;

      setInstantScrollY(stepCurY);
      stepRaf = requestAnimationFrame(stepTick);
    };

    const stepSection = (dir) => {
      if (autoActive) stopAuto(false, true);
      cancelAnimationFrame(manualTweenRaf);
      const map = buildSectionStops();
      if (!map.stops.length) return;
      const refY = stepActive && stepTargetY !== null ? stepTargetY : getScrollY();
      let target = null;
      if (dir > 0) {
        for (let i = 0; i < map.stops.length; i++) {
          if (map.stops[i].y > refY + 28) {
            target = map.stops[i];
            break;
          }
        }
      } else {
        for (let i = map.stops.length - 1; i >= 0; i--) {
          if (map.stops[i].y < refY - 28) {
            target = map.stops[i];
            break;
          }
        }
      }
      if (!target) return;

      if (prefersReducedMotion) {
        stopStep();
        setInstantScrollY(target.y);
        if (typeof target.onArrive === 'function') target.onArrive();
        return;
      }

      const wasActive = stepActive;
      stepMap = map;
      stepTargetY = target.y;
      stepOnArrive = target.onArrive || null;
      stepStartedAt = performance.now();
      prevBtn.classList.toggle('is-stepping', dir < 0);
      nextBtn.classList.toggle('is-stepping', dir > 0);

      if (!wasActive) {
        document.documentElement.setAttribute('data-auto-scrolling', 'true');
        document.documentElement.style.scrollBehavior = 'auto';
        if (document.body) document.body.style.scrollBehavior = 'auto';
        stepActive = true;
        stepCurY = getScrollY();
        stepSpeed = 160;
        stepLastNow = performance.now();
        stepRaf = requestAnimationFrame(stepTick);
      } else if (Math.sign(target.y - stepCurY) !== Math.sign(dir)) {
        stepSpeed = Math.min(stepSpeed, 180);
      }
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
      if (stepActive) stopStep();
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
      if (stepActive) stopStep();
      if (autoActive) stopAuto(false, false);
      else startAuto();
    };

    const onPlaneKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        toggleAuto(e);
      }
    };

    const onPrevTap = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      stepSection(-1);
    };
    const onNextTap = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      stepSection(1);
    };

    prevBtn.addEventListener('click', onPrevTap);
    nextBtn.addEventListener('click', onNextTap);
    autoBtn.addEventListener('click', toggleAuto);
    if (heroPlane) {
      heroPlane.addEventListener('click', toggleAuto);
      heroPlane.addEventListener('keydown', onPlaneKey);
    }

    const onBackTap = () => {
      if (stepActive) stopStep();
      stopAuto(false, true);
      smoothScrollToY(0, 560);
    };
    backBtn.addEventListener('click', onBackTap);

    const onUserTouch = (e) => {
      if (e && e.target && e.target.nodeType === 1) {
        if (dock.contains(e.target)) return;
        if (heroPlane && heroPlane.contains(e.target)) return;
      }
      if (stepActive && performance.now() - stepStartedAt >= 340) {
        stopStep();
      }
      if (!autoActive) return;
      // Ignore residual synthetic touch/pointer events right after tapping plane/button
      if (performance.now() - autoStartedAt < 340) return;
      stopAuto(false, false);
    };

    const onScroll = () => {
      const y = getScrollY();
      backBtn.classList.toggle('is-visible', y > 460);
      prevBtn.disabled = y <= 24;
      nextBtn.disabled = y >= getMaxScroll() - 24;
    };

    onScroll();
    checkChatOpen();
    const chatTimer = setInterval(() => {
      if (!autoActive && !stepActive) checkChatOpen();
    }, 600);

    let dockRo = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      dockRo = new ResizeObserver(recalcMaxScroll);
      dockRo.observe(document.body);
    }
    const onDockResize = () => {
      recalcMaxScroll();
      onScroll();
    };
    window.addEventListener('touchstart', onUserTouch, { passive: true });
    window.addEventListener('wheel', onUserTouch, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onDockResize, { passive: true });

    addCleanup(() => {
      stopStep();
      stopAuto(false, true);
      cancelAnimationFrame(manualTweenRaf);
      clearInterval(chatTimer);
      if (dockRo) dockRo.disconnect();
      prevBtn.removeEventListener('click', onPrevTap);
      nextBtn.removeEventListener('click', onNextTap);
      autoBtn.removeEventListener('click', toggleAuto);
      if (heroPlane) {
        heroPlane.removeEventListener('click', toggleAuto);
        heroPlane.removeEventListener('keydown', onPlaneKey);
      }
      backBtn.removeEventListener('click', onBackTap);
      window.removeEventListener('touchstart', onUserTouch);
      window.removeEventListener('wheel', onUserTouch);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onDockResize);
      if (dock.parentNode) {
        dock.parentNode.insertBefore(backBtn, dock);
        dock.parentNode.removeChild(dock);
      }
    });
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
      const step = (now) => {
        if (!isHomepageActive) return;
        const p = Math.min(1, Math.max(0, (now - t0) / dur));
        el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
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
          countTo(el, target, 950, 480 + i * 160);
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
        { threshold: 0.1 },
      );
      observer.observe(plans);
    } else {
      play();
    }

    // Animation máy bay giấy kéo thẻ chữ bay trong gió bằng SVG attribute (nét căng HiDPI)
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

  function initViewportAnimationGate() {
    const rootEl = document.getElementById('schoolify-homepage-root');
    if (!rootEl) return;

    const targets = Array.from(
      rootEl.querySelectorAll(
        '#hero, #chuyen-dich, #cong-nghe, #tac-dong, #bang-vang, #goi-dang-ky, #tin-tuc, #hoi-dap, #lien-he, #danh-gia, section.closing-cta'
      )
    );

    let obs = null;
    if ('IntersectionObserver' in window && targets.length) {
      obs = new IntersectionObserver(
        (entries) => {
          for (let i = 0; i < entries.length; i++) {
            entries[i].target.classList.toggle('is-offscreen', !entries[i].isIntersecting);
          }
        },
        { rootMargin: '220px 0px', threshold: 0 }
      );
      targets.forEach((el) => obs.observe(el));
    }

    const onVisChange = () => {
      rootEl.classList.toggle('is-tab-hidden', Boolean(document.hidden));
    };
    onVisChange();
    document.addEventListener('visibilitychange', onVisChange);

    addCleanup(() => {
      if (obs) obs.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      rootEl.classList.remove('is-tab-hidden');
      targets.forEach((el) => el.classList.remove('is-offscreen'));
    });
  }

  function initMobileHomepage() {
    destroyMobileHomepage();
    isHomepageActive = true;
    initViewportAnimationGate();
    initMobilePreloader();
    initScrollProgressBar();
    initHeroSkyCanvas();
    initFlightScrollChoreography();
    initOrigamiPolyhedra();
    initRevealsAndImpactDials();
    initPricingShowcase();
    initChampionshipPodium();
    initNewsSection();
    initFaqContactAndAuth();
    initUserReviewsSection();
    initScrollDockAndAutoCruise();
  }

  window.__initSchoolifyHomepageMobile = initMobileHomepage;
  window.__destroySchoolifyHomepageMobile = destroyMobileHomepage;
})();
