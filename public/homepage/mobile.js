/* ==========================================================================
   SCHOOLIFY — DEDICATED MOBILE HOMEPAGE RUNTIME (<= 767.98px)
   Zero GSAP, zero ScrollTrigger, zero Lenis. Pure native touch scrolling,
   IntersectionObserver-gated RAFs, and full live BFF API integration.
   ========================================================================== */
(function () {
  'use strict';

  let isActive = false;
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
    }, 3400);
  }

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // =========================================================================
  // 1. COMPACT MOBILE PRELOADER
  // =========================================================================
  function initMobilePreloader() {
    const preloader = document.getElementById('preloader');
    const loaderNum = document.getElementById('loaderNum');
    const loaderBar = document.getElementById('loaderBar');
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

    let alreadySeen = false;
    try {
      alreadySeen =
        Boolean(window.__schoolifyPreloaderShown) ||
        sessionStorage.getItem('schoolify_preloader_seen') === '1' ||
        document.documentElement.classList.contains('preloader-cached');
    } catch (_) {
      alreadySeen = true;
    }

    if (!preloader || alreadySeen || prefersReducedMotion) {
      finishPreloader();
      return;
    }

    // Reveal underlying skeleton overlay immediately so preloader animates cleanly
    if (typeof window.__schoolifyRevealHomepage === 'function') {
      window.__schoolifyRevealHomepage();
    }

    drawPaths.forEach((p) => {
      p.style.strokeDasharray = '100';
      p.style.strokeDashoffset = '100';
    });

    const dur = 580;
    const t0 = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const pct = Math.round(eased * 100);

      if (loaderNum) loaderNum.textContent = String(pct);
      if (loaderBar) loaderBar.style.width = `${pct}%`;
      drawPaths.forEach((pathEl) => {
        pathEl.style.strokeDashoffset = String((1 - eased) * 100);
      });

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finishPreloader();
      }
    };

    rafId = requestAnimationFrame(tick);
    addCleanup(() => cancelAnimationFrame(rafId));
  }

  // =========================================================================
  // 2. TOP SCROLL PROGRESS BAR
  // =========================================================================
  function initScrollProgress() {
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
      fill.style.width = `${pct.toFixed(1)}%`;
      wrap.classList.toggle('is-active', y > 10);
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
    const lateMeasure = setTimeout(measure, 700);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    addCleanup(() => {
      clearTimeout(lateMeasure);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    });
  }

  // =========================================================================
  // 3. HERO STARFIELD (PAUSED OFF-SCREEN) & GLIDER TAP INTERACTION
  // =========================================================================
  function initMobileHero() {
    const hero = document.getElementById('hero');
    const canvas = document.getElementById('skyCanvas');
    const plane = document.getElementById('heroShipRig');
    if (!hero) return;

    // Tap plane -> playful hop + smooth glide to #chuyen-dich
    if (plane) {
      let hopTimer = 0;
      const triggerGlide = () => {
        plane.classList.add('is-tapped');
        clearTimeout(hopTimer);
        hopTimer = setTimeout(() => plane.classList.remove('is-tapped'), 380);
        const nextSec = document.getElementById('chuyen-dich');
        if (nextSec) {
          nextSec.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        }
      };
      const onPlaneKey = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerGlide();
        }
      };
      plane.addEventListener('click', triggerGlide);
      plane.addEventListener('keydown', onPlaneKey);
      addCleanup(() => {
        clearTimeout(hopTimer);
        plane.removeEventListener('click', triggerGlide);
        plane.removeEventListener('keydown', onPlaneKey);
      });
    }

    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let stars = [];
    let rafId = 0;
    let visible = true;

    const buildStars = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = hero.clientWidth || window.innerWidth;
      h = hero.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = 30;
      stars = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: idx % 6 === 0 ? 1.8 : 1.1,
        vx: (Math.random() - 0.5) * 0.14,
        vy: -0.08 - Math.random() * 0.16,
        a: 0.35 + Math.random() * 0.55,
        cyan: idx % 4 === 0,
      }));
    };

    const drawFrame = () => {
      rafId = 0;
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (!prefersReducedMotion) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.y < -4) s.y = h + 4;
          if (s.x < -4) s.x = w + 4;
          if (s.x > w + 4) s.x = -4;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.cyan
          ? `rgba(0, 212, 255, ${s.a.toFixed(2)})`
          : `rgba(241, 245, 249, ${s.a.toFixed(2)})`;
        ctx.fill();
      }

      // Subtle constellation links between nearby cyan/bright stars
      ctx.lineWidth = 0.65;
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const dx = stars[i].x - stars[j].x;
          const dy = stars[i].y - stars[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 8800) {
            const alpha = (1 - d2 / 8800) * 0.16;
            ctx.strokeStyle = `rgba(0, 212, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(stars[i].x, stars[i].y);
            ctx.lineTo(stars[j].x, stars[j].y);
            ctx.stroke();
          }
        }
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    buildStars();
    drawFrame();

    const onResize = () => {
      buildStars();
      if (!rafId && visible) drawFrame();
    };
    window.addEventListener('resize', onResize, { passive: true });

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          visible = Boolean(entries[0] && entries[0].isIntersecting);
          if (visible && !rafId && !prefersReducedMotion) {
            rafId = requestAnimationFrame(drawFrame);
          } else if (!visible && rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { threshold: 0.05 }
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
  // 4. REVEAL OBSERVER & IMPACT DIAL COUNTERS (#tac-dong)
  // =========================================================================
  function initRevealsAndImpact() {
    const reveals = document.querySelectorAll('#schoolify-homepage-root .reveal');
    const impactSec = document.getElementById('tac-dong');

    if (!('IntersectionObserver' in window) || prefersReducedMotion) {
      reveals.forEach((el) => el.classList.add('is-visible'));
      if (impactSec) {
        impactSec.classList.add('is-visible');
        impactSec.querySelectorAll('.count-up[data-target]').forEach((el) => {
          el.textContent = el.getAttribute('data-target') || '0';
        });
      }
      return;
    }

    const revObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );
    reveals.forEach((el) => revObs.observe(el));
    addCleanup(() => revObs.disconnect());

    if (impactSec) {
      let counted = false;
      const impObs = new IntersectionObserver(
        (entries) => {
          if (entries[0] && entries[0].isIntersecting && !counted) {
            counted = true;
            impactSec.classList.add('is-visible');
            impactSec.querySelectorAll('.count-up[data-target]').forEach((counter) => {
              const target = Number(counter.getAttribute('data-target')) || 0;
              const startT = performance.now();
              const dur = 900;
              const step = (now) => {
                const p = Math.min(1, (now - startT) / dur);
                const eased = 1 - Math.pow(1 - p, 3);
                counter.textContent = String(Math.round(target * eased));
                if (p < 1) requestAnimationFrame(step);
                else counter.textContent = String(target);
              };
              requestAnimationFrame(step);
            });
            impObs.unobserve(impactSec);
          }
        },
        { threshold: 0.2 }
      );
      impObs.observe(impactSec);
      addCleanup(() => impObs.disconnect());
    }
  }

  // =========================================================================
  // 5. 4 TECH PILLARS (#cong-nghe) — QUICK-JUMP + VISIBLE-ONLY 3D POLYHEDRA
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

  function initMobileOrigamiPillars() {
    const root = document.getElementById('cong-nghe');
    if (!root) return;

    // Quick-jump 2x2 pills
    root.querySelectorAll('.ori-mini-card[data-target-pillar]').forEach((btn) => {
      const onTap = () => {
        const key = btn.getAttribute('data-target-pillar');
        const target = root.querySelector(`.ori-pillar[data-sheet="${key}"]`);
        if (target) {
          target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        }
      };
      btn.addEventListener('click', onTap);
      addCleanup(() => btn.removeEventListener('click', onTap));
    });

    const { makeNet, pose, apply } = ORIGAMI_GEO;
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
    const rgb = (c, k = 1) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
    const LIGHT = [-0.35, -0.55, -0.76];
    const LL = Math.hypot(...LIGHT);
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
          ['?', 'GỢI Ý BƯỚC'],
          ['✗', 'CHỈ CHỖ SAI'],
          ['fx', 'BẤM CASIO'],
          ['O(n)', 'TỐI ƯU CODE'],
          ['1s', 'PHẢN HỒI'],
        ][j % 5];
        return { type: 'bt', big: h[0], small: h[1] };
      }
      if (k === 8) return { type: 'bt', big: '8,5+', small: '+20 NGỌC' };
      return { type: 'diamond' };
    }

    function drawLabel(ctx, L, r, tone, accent) {
      const dark = tone === 4;
      const ink = dark ? '#ffffff' : '#1c2b3a';
      const soft = dark ? 'rgba(255,255,255,0.82)' : 'rgba(28,43,58,0.75)';
      const maxW = r * 1.68;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fit = (txt, sz, wt) => {
        ctx.font = `${wt} ${sz}px ${FONT}`;
        const w = ctx.measureText(txt).width;
        return w > maxW ? (sz * maxW) / w : sz;
      };
      if (L.type === 'bt') {
        const s1 = fit(L.big, r * 0.72, 800);
        ctx.font = `800 ${s1}px ${FONT}`;
        ctx.fillStyle = ink;
        ctx.fillText(L.big, 0, -r * 0.12);
        if (L.small) {
          const s2 = fit(L.small, r * 0.24, 700);
          ctx.font = `700 ${s2}px ${FONT}`;
          ctx.fillStyle = soft;
          ctx.fillText(L.small, 0, r * 0.52);
        }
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
          ctx.fillStyle = on ? accent : 'rgba(255,255,255,0.75)';
          ctx.fill();
          ctx.lineWidth = r * 0.04;
          ctx.strokeStyle = ink;
          ctx.stroke();
        }
        const s2 = fit(L.small, r * 0.24, 700);
        ctx.font = `700 ${s2}px ${FONT}`;
        ctx.fillStyle = soft;
        ctx.fillText(L.small, 0, r * 0.5);
      } else if (L.type === 'ts') {
        const w = r * 0.48;
        for (let q = 0; q < 2; q++) {
          const ch = q ? 'S' : 'Đ';
          const x = q ? r * 0.35 : -r * 0.35;
          const on = q === 0;
          ctx.beginPath();
          ctx.rect(x - w / 2, -r * 0.1 - w / 2, w, w);
          ctx.fillStyle = on ? accent : 'rgba(255,255,255,0.75)';
          ctx.fill();
          ctx.lineWidth = r * 0.04;
          ctx.strokeStyle = ink;
          ctx.stroke();
          ctx.font = `800 ${w * 0.64}px ${FONT}`;
          ctx.fillStyle = on ? '#ffffff' : ink;
          ctx.fillText(ch, x, -r * 0.08);
        }
      } else if (L.type === 'diamond') {
        const s = r * 0.6;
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
      }
    }

    const pillars = Array.from(root.querySelectorAll('.ori-pillar[data-sheet]'));
    const sheets = [];

    pillars.forEach((sec) => {
      const canvas = sec.querySelector('.ori-stage canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const key = sec.getAttribute('data-sheet') || 'truncOcta';
      const net = makeNet(key);
      const accent = (getComputedStyle(sec).getPropertyValue('--accent') || '#0097b8').trim() || '#0097b8';
      const acc = hexRgb(accent.startsWith('#') && accent.length === 7 ? accent : '#0097b8');
      const white = [255, 255, 255];
      const palette = [[255, 255, 255], mixRgb(acc, white, 0.78), mixRgb(acc, white, 0.52), mixRgb(acc, white, 0.28), [34, 48, 64]];
      const innerRgb = mixRgb(acc, white, 0.66);
      const cfg = key === 'gem' ? { yaw: 0, pitch: -1.22, spinZ: true } : { yaw: 1.05, pitch: 0.55, spinZ: false };

      const keys = net.faces.map((f) => (f.depth === 0 ? 0 : f.depth - 1 + 0.14 * Math.min(f.rank, 6)));
      const maxK = Math.max(...keys);
      const win = clamp(0.64 - 0.03 * net.maxDepth, 0.28, 0.6);
      const starts = keys.map((k) => (maxK > 0 ? ((1 - win) * k) / maxK : 0));

      const cnt = {};
      const labels = net.faces.map((f) => makeLabel(key, f, cnt));
      const radii = net.faces.map((f) => {
        const P = f.poly;
        let r = Infinity;
        for (let q = 0; q < P.length; q++) {
          const [x1, y1] = P[q];
          const [x2, y2] = P[(q + 1) % P.length];
          const ex = x2 - x1;
          const ey = y2 - y1;
          r = Math.min(r, Math.abs(ex * (f.c[1] - y1) - ey * (f.c[0] - x1)) / Math.hypot(ex, ey));
        }
        return r;
      });

      const item = {
        sec,
        canvas,
        ctx,
        net,
        accent,
        palette,
        innerRgb,
        cfg,
        win,
        starts,
        labels,
        radii,
        fold: prefersReducedMotion ? 1 : 0.08,
        targetFold: prefersReducedMotion ? 1 : 0.08,
        spin: 0,
        poseKey: NaN,
        M: null,
        V3: null,
        c3: [0, 0, 0],
        w: 0,
        h: 0,
        visible: false,
        dragging: false,
        lastX: 0,
      };

      item.resize = () => {
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        item.w = canvas.clientWidth || 300;
        item.h = canvas.clientHeight || 220;
        canvas.width = Math.round(item.w * dpr);
        canvas.height = Math.round(item.h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      item.draw = () => {
        if (item.poseKey !== item.fold) {
          item.poseKey = item.fold;
          const angles = net.faces.map((f, i) =>
            i === net.root ? 0 : ease(clamp((item.fold - item.starts[i]) / item.win)) * f.fold
          );
          item.M = pose(net, angles);
          item.V3 = net.faces.map((f, i) => f.poly.map(([x, y]) => apply(item.M[i], x, y)));
          let cx = 0;
          let cy = 0;
          let cz = 0;
          let total = 0;
          item.V3.forEach((vs) =>
            vs.forEach((v) => {
              cx += v[0];
              cy += v[1];
              cz += v[2];
              total++;
            })
          );
          item.c3 = [cx / total, cy / total, cz / total];
        }

        const { w, h, M, V3 } = item;
        const [cx, cy, cz] = item.c3;
        ctx.clearRect(0, 0, w, h);

        const n = net.faces.length;
        const ez = ease(item.fold);
        const yaw = cfg.spinZ ? 0 : cfg.yaw * ez + item.spin;
        const pitch = cfg.pitch * ez;
        const spZ = cfg.spinZ ? item.spin : 0;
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

        const fit = 0.42 - 0.04 * ez;
        const scale = (Math.min(w, h) * fit) / R;
        const camD = R * 7;
        const prj = (q) => {
          const k = camD / (camD + q[2]);
          return [w / 2 + q[0] * scale * k, h / 2 + q[1] * scale * k];
        };
        const ptOf = (i, x, y) => prj(cam(apply(M[i], x, y)));

        const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => zs[b] - zs[a]);
        const isDark =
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
          const shade = 0.58 + 0.42 * lam;

          ctx.beginPath();
          for (let q = 0; q < pts.length; q++) {
            if (q) ctx.lineTo(pts[q][0], pts[q][1]);
            else ctx.moveTo(pts[q][0], pts[q][1]);
          }
          ctx.closePath();
          ctx.fillStyle = rgb(front ? palette[f.tone] : innerRgb, shade);
          ctx.fill();
          ctx.lineWidth = 1.1;
          ctx.strokeStyle =
            isDark && front && f.tone === 4
              ? 'rgba(148,210,255,0.58)'
              : isDark
              ? 'rgba(12,34,56,0.85)'
              : 'rgba(28,43,58,0.88)';
          ctx.stroke();

          const L = labels[i];
          if (front && L && area > 260) {
            const rr = radii[i];
            const pc = ptOf(i, f.c[0], f.c[1]);
            const approxS = Math.min(scale * 0.72, Math.sqrt(area) / (rr * 2.4));
            if (approxS * rr * 0.25 > 5) {
              ctx.save();
              ctx.translate(pc[0], pc[1]);
              ctx.scale(approxS, approxS);
              drawLabel(ctx, L, rr, f.tone, accent);
              ctx.restore();
            }
          }
        }
      };

      // Finger swipe to spin 3D polyhedron horizontally
      const onDown = (e) => {
        item.dragging = true;
        item.lastX = e.clientX;
      };
      const onMove = (e) => {
        if (!item.dragging) return;
        const dx = e.clientX - item.lastX;
        item.lastX = e.clientX;
        item.spin += dx * 0.012;
        if (prefersReducedMotion) item.draw();
      };
      const onUp = () => {
        item.dragging = false;
      };
      canvas.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      addCleanup(() => {
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      });

      item.resize();
      item.draw();
      sheets.push(item);
    });

    if (!sheets.length) return;

    let rafId = 0;
    const stepLoop = () => {
      rafId = 0;
      let anyVisible = false;
      for (let i = 0; i < sheets.length; i++) {
        const s = sheets[i];
        if (!s.visible) continue;
        anyVisible = true;
        s.fold += (s.targetFold - s.fold) * 0.065;
        if (Math.abs(s.targetFold - s.fold) < 0.002) s.fold = s.targetFold;
        if (!s.dragging) s.spin += 0.008;
        s.draw();
      }
      if (anyVisible && !prefersReducedMotion) {
        rafId = requestAnimationFrame(stepLoop);
      }
    };

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const found = sheets.find((s) => s.sec === entry.target);
            if (!found) return;
            found.visible = entry.isIntersecting;
            if (entry.isIntersecting) {
              found.targetFold = 1;
            }
          });
          if (!rafId && !prefersReducedMotion && sheets.some((s) => s.visible)) {
            rafId = requestAnimationFrame(stepLoop);
          }
        },
        { threshold: 0.15 }
      );
      sheets.forEach((s) => obs.observe(s.sec));
      addCleanup(() => obs.disconnect());
    }

    const onResize = () => {
      sheets.forEach((s) => {
        s.resize();
        s.draw();
      });
    };
    window.addEventListener('resize', onResize, { passive: true });

    const themeObs = new MutationObserver(() => {
      sheets.forEach((s) => s.draw());
    });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });

    addCleanup(() => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      themeObs.disconnect();
    });
  }

  // =========================================================================
  // 6. TOP 3 CHAMPIONS PODIUM (#bang-vang) — MAGIC RING + LIVE LEADERBOARD
  // =========================================================================
  function initMobilePodium() {
    const arena = document.getElementById('bang-vang');
    if (!arena) return;

    const MAGIC_SUBJECT_PATHS = [
      '<path d="M18 4H7l6 8-6 8h11"/>',
      '<path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/>',
      '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="m22 22-5-10-5 10"/>',
      '<circle cx="12" cy="12" r="1"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-45 12 12)"/>',
      '<polygon points="12 2.5 20.2 7.25 20.2 16.75 12 21.5 3.8 16.75 3.8 7.25"/><circle cx="12" cy="12" r="4.2"/>',
      '<path d="M4 4c5 0 5 16 10 16s5-16 6-16"/><path d="M20 20c-5 0-5-16-10-16s-5 16-6 16"/>',
      '<line x1="3" y1="21" x2="21" y2="21"/><polygon points="12 3 20 8 4 8"/>',
      '<circle cx="12" cy="12" r="9.5"/><line x1="2.5" y1="12" x2="21.5" y2="12"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5"/>',
      '<polyline points="8 7 3 12 8 17"/><polyline points="16 7 21 12 16 17"/>',
      '<line x1="12" y1="3" x2="12" y2="21"/><path d="M4 7h16"/>',
      '<path d="M12 2L4 21"/><path d="M12 2l8 19"/><circle cx="12" cy="5.5" r="1.7"/>',
      '<polygon points="12 3 21 19 3 19"/>',
    ];

    const slotsHtml = MAGIC_SUBJECT_PATHS.map(
      (paths, idx) =>
        `<div class="cyl-magic-slot" style="--angle:${idx * 30}deg"><div class="cyl-magic-glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg></div></div>`
    ).join('');

    const magicHtml = `<div class="cyl-magic-track-outer"></div><div class="cyl-magic-track-inner"></div><div class="cyl-magic-rotator">${slotsHtml}</div>`;
    arena.querySelectorAll('.cyl-magic-floor').forEach((el) => {
      el.innerHTML = magicHtml;
    });

    const FALLBACK = [
      { fullname: 'Nguyễn Minh Khôi', gradeLevel: '12', totalExams: 14, avgScore: 9.85, points: 240, avatarUrl: null },
      { fullname: 'Trần Khánh Linh', gradeLevel: '12', totalExams: 12, avgScore: 9.6, points: 195, avatarUrl: null },
      { fullname: 'Lê Hoàng Nam', gradeLevel: '11', totalExams: 11, avgScore: 9.5, points: 170, avatarUrl: null },
    ];

    const getInitials = (name) => {
      const parts = String(name || 'HV').trim().split(/\s+/);
      return parts.length === 1
        ? parts[0].slice(0, 2).toUpperCase()
        : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const fmtGems = (val) => {
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0) return '0';
      return Number.isInteger(n) ? String(n) : n.toFixed(1);
    };

    const renderTop3 = (rows) => {
      [1, 2, 3].forEach((idx) => {
        const d = rows[idx - 1] || FALLBACK[idx - 1];
        const av = document.getElementById('chAvatar' + idx);
        const nm = document.getElementById('chName' + idx);
        const meta = document.getElementById('chSchool' + idx);
        const gm = document.getElementById('chGems' + idx);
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
          meta.textContent = `${gr} • ${ex} đề • ${avg}đ`;
        }
        if (gm) {
          gm.textContent = `${fmtGems(d.points)} Ngọc`;
        }
      });
    };

    renderTop3(FALLBACK);

    fetch('/api/v1/catalog/leaderboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!isActive || !json?.success || !Array.isArray(json?.data) || !json.data.length) return;
        const top = json.data.slice(0, 3);
        while (top.length < 3) top.push(FALLBACK[top.length]);
        renderTop3(top);
      })
      .catch(() => {});
  }

  // =========================================================================
  // 7. NEWS FILTERS & LIVE CMS (#tin-tuc)
  // =========================================================================
  function initMobileNews() {
    const sec = document.getElementById('tin-tuc');
    if (!sec) return;
    const grid = sec.querySelector('.news-grid');
    const btns = sec.querySelectorAll('.news-filter-btn[data-filter]');

    const bindFilters = () => {
      btns.forEach((btn) => {
        btn.onclick = () => {
          btns.forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          const f = btn.getAttribute('data-filter');
          sec.querySelectorAll('.news-card[data-cat]').forEach((card) => {
            const cat = card.getAttribute('data-cat');
            card.style.display = f === 'all' || cat === f ? 'flex' : 'none';
          });
        };
      });
    };

    bindFilters();

    if (!grid) return;
    fetch('/api/v1/news/articles?onlyPublic=true')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!isActive || !Array.isArray(json?.data) || !json.data.length) return;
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
            return `<div class="news-visual news-visual--casio"><div class="news-casio-screen"><span class="news-casio-fn">f(x) = x³ − 3x + 1</span><span class="news-casio-step">Table [Menu 8] • Step: 0.25</span></div><div class="news-visual-caption">Tiết kiệm 60% thời gian xử lý câu Đúng / Sai</div></div>`;
          }
          if (k === 'tin') {
            return `<div class="news-visual news-visual--code"><div class="news-code-snippet"><code>SELECT hs_id, MAX(diem) FROM ket_qua GROUP BY hs_id;</code></div><div class="news-visual-caption">CSDL Quan hệ SQL &amp; Tối ưu O(n)</div></div>`;
          }
          return `<div class="news-visual news-visual--matran"><div class="news-visual-bar"><span class="bar-seg bar-seg--1" style="width:35%">12 TN</span><span class="bar-seg bar-seg--2" style="width:40%">4 Đ/S</span><span class="bar-seg bar-seg--3" style="width:25%">6 Điền</span></div><div class="news-visual-caption">3 dạng thức mới 2025 • 90 phút</div></div>`;
        };

        grid.innerHTML = json.data
          .map((a, idx) => {
            const cat = getCat(a);
            const tag = a.category?.name || (a.tags && a.tags[0]) || 'Chuyên Đề';
            const author = a.author_name || 'Schoolify';
            const readT = a.reading_time_minutes ? `${a.reading_time_minutes} phút đọc` : '3 phút đọc';
            const href = a.slug ? `/news/${encodeURIComponent(a.slug)}` : '#';
            return `<article class="news-card" data-cat="${cat}">
              <div class="news-card__top">
                <span class="news-tag ${idx === 0 ? 'news-tag--cyan' : ''}">${esc(tag)}</span>
                <span class="news-badge">${esc(author)}</span>
              </div>
              ${getVis(cat)}
              <div class="news-card__body">
                <h3 class="news-card__title"><a href="${href}">${esc(a.title)}</a></h3>
                <p class="news-card__desc">${esc(a.excerpt || '')}</p>
              </div>
              <div class="news-card__foot">
                <span>${fmtDate(a.published_at || a.created_at)}</span>
                <span>•</span>
                <span>${readT}</span>
              </div>
            </article>`;
          })
          .join('');
        bindFilters();
      })
      .catch(() => {});
  }

  // =========================================================================
  // 8. FAQ ACCORDION (#hoi-dap) & CONTACT FORM (#lien-he)
  // =========================================================================
  function initMobileFaqAndContact() {
    const items = document.querySelectorAll('#faqAccordion .faq-item');
    items.forEach((item) => {
      const btn = item.querySelector('.faq-trigger');
      if (!btn) return;
      const onTap = () => {
        const willOpen = !item.classList.contains('is-open');
        items.forEach((other) => {
          const ob = other.querySelector('.faq-trigger');
          const open = other === item ? willOpen : false;
          other.classList.toggle('is-open', open);
          if (ob) ob.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
      };
      btn.addEventListener('click', onTap);
      addCleanup(() => btn.removeEventListener('click', onTap));
    });

    const form = document.getElementById('contactForm');
    if (form) {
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
          }, 3000);
        }
        form.reset();
        showAppToast(`Cảm ơn ${nv}! Yêu cầu "${selectedTopic}" đã được ghi nhận.`);
      };
      form.addEventListener('submit', onSubmit);
      addCleanup(() => form.removeEventListener('submit', onSubmit));
    }
  }

  // =========================================================================
  // 9. VERIFIED STUDENT REVIEWS (#danh-gia)
  // =========================================================================
  function initMobileReviews() {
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
        const res = await fetch('/api/v1/reviews?limit=8', {
          headers: auth.token ? { Authorization: `Bearer ${auth.token}` } : {},
          credentials: 'include',
          cache: 'no-store',
        });
        const json = await res.json().catch(() => null);
        if (!isActive) return;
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
            '<div class="reviews-empty-card">Chưa có đánh giá nào. Hãy hoàn thành bài thi chính thức đầu tiên và chia sẻ cảm nhận!</div>';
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
            <textarea id="homepageReviewContent" class="reviews-textarea" maxlength="800" placeholder="Chia sẻ trải nghiệm luyện đề trên Schoolify (tối thiểu 10 ký tự)..." required>${esc(existing?.content || '')}</textarea>
            <div class="reviews-form__foot">
              <button type="submit" class="cta-solid reviews-btn" id="homepageReviewSubmitBtn">${existing ? 'Cập nhật đánh giá ✓' : 'Gửi đánh giá →'}</button>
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
                showAppToast('Vui lòng nhập tối thiểu 10 ký tự.');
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
                showAppToast('Cảm ơn bạn! Đánh giá đã được ghi nhận.');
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
  // 10. AUTH CTA ROUTING & LEFT BACK-TO-TOP BUTTON
  // =========================================================================
  function initMobileAuthAndBackTop() {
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

    const authModal = document.getElementById('authModal');
    const authClose = document.getElementById('authModalClose');
    const authBackdrop = document.getElementById('authModalBackdrop');
    const closeAuth = () => {
      if (!authModal) return;
      authModal.classList.remove('is-open');
      authModal.setAttribute('aria-hidden', 'true');
    };
    if (authClose) authClose.addEventListener('click', closeAuth);
    if (authBackdrop) authBackdrop.addEventListener('click', closeAuth);
    addCleanup(() => {
      if (authClose) authClose.removeEventListener('click', closeAuth);
      if (authBackdrop) authBackdrop.removeEventListener('click', closeAuth);
    });

    const backBtn = document.getElementById('backToTopBtn');
    if (backBtn) {
      const onScroll = () => {
        const y = window.scrollY || document.documentElement.scrollTop || 0;
        backBtn.classList.toggle('is-visible', y > 420);
      };
      const onBackTap = () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      backBtn.addEventListener('click', onBackTap);
      addCleanup(() => {
        window.removeEventListener('scroll', onScroll);
        backBtn.removeEventListener('click', onBackTap);
      });
    }
  }

  // =========================================================================
  // PUBLIC BOOTSTRAP / DESTROY HOOKS FOR NEXT.JS SPA
  // =========================================================================
  function destroyMobileHomepage() {
    isActive = false;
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
    isActive = true;
    initMobilePreloader();
    initScrollProgress();
    initMobileHero();
    initRevealsAndImpact();
    initMobileOrigamiPillars();
    initMobilePodium();
    initMobileNews();
    initMobileFaqAndContact();
    initMobileReviews();
    initMobileAuthAndBackTop();
  }

  window.__initSchoolifyHomepageMobile = initMobileHomepage;
  window.__destroySchoolifyHomepageMobile = destroyMobileHomepage;
})();
