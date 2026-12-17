(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  function initNavigationAndScroll() {
    const header = document.querySelector('.header');
    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    document.body.appendChild(progress);

    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    document.querySelectorAll('.nav a').forEach((link) => {
      const href = (link.getAttribute('href') || '').replace(/\/+$/, '') || '/';
      if (href === path) link.classList.add('active');
    });

    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      if (header) header.classList.toggle('scrolled', y > 16);
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min(100, (y / maxScroll) * 100) : 0;
      progress.style.width = `${pct.toFixed(2)}%`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initScrollReveals() {
    const groups = [
      '.section > .eyebrow',
      '.section > h2',
      '.twocol > *',
      '.feature > *',
      '.cards article',
      '.applist article',
      '.cta > *',
      '.stats div',
      '.tablewrap',
      '.loginform',
      'footer > div',
    ];

    const targets = [];
    groups.forEach((selector) => {
      const nodes = document.querySelectorAll(selector);
      nodes.forEach((el, idx) => {
        if (el.closest('.hero') || el.closest('.pagehero') || el.closest('.strip')) return;
        const rect = el.getBoundingClientRect();
        // Keep items already comfortably in the initial top fold visible immediately without delayed load
        if (window.scrollY < 10 && rect.top < window.innerHeight * 0.85) return;
        el.classList.add('reveal');
        if (selector.includes('article') || selector.includes('div')) {
          el.style.setProperty('--delay', `${(idx % 4) * 70}ms`);
        }
        targets.push(el);
      });
    });

    const markOpen = (el) => {
      if (el.classList.contains('in-view')) return;
      if (el._unfoldTimer) {
        window.clearTimeout(el._unfoldTimer);
        el._unfoldTimer = null;
      }
      el.classList.add('in-view');
      const delayMs = parseInt(el.style.getPropertyValue('--delay') || '0', 10) || 0;
      el._unfoldTimer = window.setTimeout(() => {
        if (el.classList.contains('in-view')) el.classList.add('unfolded');
      }, delayMs + 850);
    };

    const markClosed = (el) => {
      if (!el.classList.contains('in-view')) return;
      if (el._unfoldTimer) {
        window.clearTimeout(el._unfoldTimer);
        el._unfoldTimer = null;
      }
      el.classList.remove('unfolded', 'in-view');
    };

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach(markOpen);
      return;
    }

    let hasScrolled = window.scrollY > 4;

    const observer = new IntersectionObserver(
      (entries) => {
        const vh = window.innerHeight || 800;
        entries.forEach((entry) => {
          const el = entry.target;
          const rect = entry.boundingClientRect;
          if (entry.isIntersecting) {
            if (hasScrolled) markOpen(el);
          } else if (rect.top > vh + 85 || rect.bottom < -60) {
            markClosed(el);
          }
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px 45px 0px' }
    );

    targets.forEach((el) => observer.observe(el));

    // Re-open on slight scroll and reset when scrolled past off-screen so it animates every time
    const checkOnScroll = () => {
      if (window.scrollY > 2) hasScrolled = true;
      const vh = window.innerHeight || 800;
      const atBottom =
        window.scrollY + vh >= document.documentElement.scrollHeight - 24;

      targets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (window.scrollY <= 1 && rect.top >= vh * 0.85) {
          markClosed(el);
          return;
        }
        if (!hasScrolled) return;
        if (atBottom || (rect.top <= vh + 45 && rect.bottom >= -20)) {
          markOpen(el);
        } else if (rect.top > vh + 85 || rect.bottom < -60) {
          markClosed(el);
        }
      });
    };
    window.addEventListener('scroll', checkOnScroll, { passive: true });
    if (hasScrolled) checkOnScroll();
  }

  function initScrollUnfold() {
    const sections = Array.from(
      document.querySelectorAll('main > section:not(.hero):not(.pagehero):not(.strip), footer')
    );
    if (!sections.length) return;

    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      // Already visible at initial top fold -> leave open immediately
      if (window.scrollY < 10 && rect.top < (window.innerHeight || 800) * 0.85) {
        sec.dataset.keepOpen = '1';
        sec.style.setProperty('--open', '1');
        sec.classList.add('scroll-unfold', 'is-unfolded');
      } else {
        sec.style.setProperty('--open', '0');
        sec.classList.add('scroll-unfold');
      }
    });

    if (prefersReducedMotion) {
      sections.forEach((sec) => {
        sec.style.setProperty('--open', '1');
        sec.classList.add('is-unfolded');
      });
      return;
    }

    let hasScrolled = window.scrollY > 4;
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = window.innerHeight || 800;
      const atBottom =
        window.scrollY + vh >= document.documentElement.scrollHeight - 24;

      sections.forEach((sec) => {
        if (sec.dataset.keepOpen === '1') return;
        const rect = sec.getBoundingClientRect();

        if (window.scrollY <= 1 && rect.top >= vh * 0.85) {
          sec.style.setProperty('--open', '0');
          sec.classList.remove('is-unfolded');
          return;
        }

        const inView = atBottom || (hasScrolled && rect.top <= vh + 45 && rect.bottom >= -20) || (!hasScrolled && rect.top <= vh * 0.85);
        const offScreen = rect.top > vh + 85 || rect.bottom < -60;

        if (inView) {
          sec.style.setProperty('--open', '1');
          sec.classList.add('is-unfolded');
        } else if (offScreen) {
          sec.style.setProperty('--open', '0');
          sec.classList.remove('is-unfolded');
        }
      });
    };

    const requestUpdate = () => {
      if (window.scrollY > 2) hasScrolled = true;
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    update();
  }

  function createFaceSet() {
    return ['f-front', 'f-back', 'f-right', 'f-left', 'f-top', 'f-bottom']
      .map((cls) => `<span class="face ${cls}"></span>`)
      .join('');
  }

  function init3DFeatureCube() {
    const host = document.querySelector('.featureimg');
    if (!host) return;

    const stage = document.createElement('div');
    stage.className = 'cube-stage';
    stage.innerHTML = `
      <div class="orbit-ring-3d"></div>
      <div class="wire-rig">
        <div class="wire-cube">${createFaceSet()}</div>
        <div class="wire-core">${createFaceSet()}</div>
      </div>
    `;
    host.appendChild(stage);

    if (prefersReducedMotion) return;

    const rig = stage.querySelector('.wire-rig');
    const core = stage.querySelector('.wire-core');
    const featureSection = host.closest('.feature') || host;

    let autoX = 22;
    let autoY = 30;
    let targetBiasX = 0;
    let targetBiasY = 0;
    let biasX = 0;
    let biasY = 0;

    if (!isTouchDevice) {
      featureSection.addEventListener('pointermove', (e) => {
        const r = featureSection.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        targetBiasY = nx * 42;
        targetBiasX = -ny * 36;
      });
      featureSection.addEventListener('pointerleave', () => {
        targetBiasX = 0;
        targetBiasY = 0;
      });
    }

    const spin = () => {
      autoX += 0.22;
      autoY += 0.42;
      biasX += (targetBiasX - biasX) * 0.08;
      biasY += (targetBiasY - biasY) * 0.08;
      rig.style.transform = `rotateX(${(autoX + biasX).toFixed(2)}deg) rotateY(${(autoY + biasY).toFixed(2)}deg)`;
      core.style.transform = `rotateX(${(-autoX * 1.4).toFixed(2)}deg) rotateY(${(-autoY * 1.2).toFixed(2)}deg)`;
      window.requestAnimationFrame(spin);
    };
    window.requestAnimationFrame(spin);
  }

  function attach3DTilt(el, options) {
    const maxTilt = options.maxTilt || 11;
    const liftZ = options.liftZ || 16;
    const scale = options.scale || 1.02;

    let curRx = 0;
    let curRy = 0;
    let curZ = 0;
    let tgtRx = 0;
    let tgtRy = 0;
    let tgtZ = 0;
    let curScale = 1;
    let tgtScale = 1;
    let hovered = false;
    let raf = null;

    const step = () => {
      curRx += (tgtRx - curRx) * 0.16;
      curRy += (tgtRy - curRy) * 0.16;
      curZ += (tgtZ - curZ) * 0.16;
      curScale += (tgtScale - curScale) * 0.16;

      if (!hovered && Math.abs(curRx) < 0.03 && Math.abs(curRy) < 0.03 && Math.abs(curZ) < 0.05) {
        el.style.transform = '';
        raf = null;
        return;
      }

      el.style.transform = `perspective(950px) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg) translateZ(${curZ.toFixed(1)}px) scale(${curScale.toFixed(3)})`;
      raf = window.requestAnimationFrame(step);
    };

    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);

      hovered = true;
      tgtRx = -py * maxTilt * 2;
      tgtRy = px * maxTilt * 2;
      tgtZ = liftZ;
      tgtScale = scale;
      if (!raf) raf = window.requestAnimationFrame(step);
    });

    el.addEventListener('pointerleave', () => {
      hovered = false;
      tgtRx = 0;
      tgtRy = 0;
      tgtZ = 0;
      tgtScale = 1;
      if (!raf) raf = window.requestAnimationFrame(step);
    });
  }

  function initInteractiveSurfaces() {
    if (prefersReducedMotion || isTouchDevice) return;

    document.querySelectorAll('.cards article').forEach((card) => {
      attach3DTilt(card, { maxTilt: 9, liftZ: 18, scale: 1.02 });
    });

    document.querySelectorAll('.hero-illustration, .material').forEach((box) => {
      attach3DTilt(box, { maxTilt: 7, liftZ: 22, scale: 1.015 });
    });

    const heroSection = document.querySelector('.hero');
    const heroText = document.querySelector('.hero > div:first-child');
    if (heroSection && heroText) {
      heroSection.addEventListener('pointermove', (e) => {
        const r = heroSection.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        heroText.style.transform = `rotateX(${(-ny * 4).toFixed(2)}deg) rotateY(${(nx * 5).toFixed(2)}deg)`;
      });
      heroSection.addEventListener('pointerleave', () => {
        heroText.style.transform = '';
      });
    }

    document.querySelectorAll('.btn, .outline').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.14;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${(dy - 3).toFixed(1)}px, 10px)`;
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = '';
      });
    });
  }

  function initCursorTrail() {
    if (prefersReducedMotion) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'cursor-canvas';
    const ctx = canvas.getContext('2d');
    document.body.appendChild(canvas);

    let glow = null;
    let ring = null;
    if (!isTouchDevice) {
      glow = document.createElement('div');
      glow.id = 'cursor-glow';
      ring = document.createElement('div');
      ring.id = 'cursor-ring';
      document.body.appendChild(glow);
      document.body.appendChild(ring);
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const pointer = { x: -200, y: -200, active: false };
    const ringPos = { x: -200, y: -200 };
    const glowPos = { x: -200, y: -200 };

    const trail = [];
    const particles = [];
    const ripples = [];
    const MAX_TRAIL = 26;
    const MAX_PARTICLES = 96;
    let rafId = null;

    const spawnParticles = (x, y, vx, vy, count) => {
      for (let i = 0; i < count; i++) {
        if (particles.length >= MAX_PARTICLES) particles.shift();
        const angle = Math.random() * Math.PI * 2;
        const spread = 0.5 + Math.random() * 1.6;
        particles.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          z: Math.random() * 0.8 + 0.5,
          vz: (Math.random() - 0.45) * 0.015,
          vx: Math.cos(angle) * spread - vx * 0.08,
          vy: Math.sin(angle) * spread - vy * 0.08,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.14,
          size: 1.5 + Math.random() * 2.7,
          alpha: 0.92,
          decay: 0.019 + Math.random() * 0.02,
          prism: Math.random() > 0.58,
        });
      }
    };

    const startLoop = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(render);
    };

    const updateHoverState = (target) => {
      if (!ring || !target) return;
      const interactive = target.closest(
        'a, button, input, textarea, select, .cards article, .applist article, .hero-illustration, .material'
      );
      ring.classList.toggle('is-hover', Boolean(interactive));
    };

    window.addEventListener(
      'pointermove',
      (e) => {
        const prevX = pointer.active ? pointer.x : e.clientX;
        const prevY = pointer.active ? pointer.y : e.clientY;
        const vx = e.clientX - prevX;
        const vy = e.clientY - prevY;
        const speed = Math.hypot(vx, vy);

        if (!pointer.active) {
          ringPos.x = e.clientX;
          ringPos.y = e.clientY;
          glowPos.x = e.clientX;
          glowPos.y = e.clientY;
        }

        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;

        if (ring) ring.classList.add('is-visible');
        if (glow) glow.classList.add('is-visible');

        trail.push({ x: e.clientX, y: e.clientY, life: 1 });
        if (trail.length > MAX_TRAIL) trail.shift();

        const count = Math.min(4, Math.max(1, Math.floor(speed / 9)));
        if (speed > 1.5) spawnParticles(e.clientX, e.clientY, vx, vy, count);

        updateHoverState(e.target);
        startLoop();
      },
      { passive: true }
    );

    window.addEventListener('pointerdown', (e) => {
      if (ring) ring.classList.add('is-down');
      ripples.push({ x: e.clientX, y: e.clientY, radius: 6, alpha: 0.75 });
      spawnParticles(e.clientX, e.clientY, 0, 0, 12);
      startLoop();
    });

    window.addEventListener('pointerup', () => {
      if (ring) ring.classList.remove('is-down');
    });

    document.addEventListener('mouseleave', () => {
      pointer.active = false;
      if (ring) ring.classList.remove('is-visible', 'is-hover', 'is-down');
      if (glow) glow.classList.remove('is-visible');
    });

    const drawPrism = (x, y, r, rot) => {
      const rx = r * 1.45;
      const ry = r * 0.95;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const pts = [
        [0, -rx],
        [ry, 0],
        [0, rx],
        [-ry, 0],
      ].map(([px, py]) => [x + px * cos - py * sin, y + px * sin + py * cos]);

      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.lineTo(pts[3][0], pts[3][1]);
      ctx.closePath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.moveTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[3][0], pts[3][1]);
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (pointer.active && ring && glow) {
        ringPos.x += (pointer.x - ringPos.x) * 0.2;
        ringPos.y += (pointer.y - ringPos.y) * 0.2;
        glowPos.x += (pointer.x - glowPos.x) * 0.1;
        glowPos.y += (pointer.y - glowPos.y) * 0.1;
        ring.style.transform = `translate3d(${ringPos.x.toFixed(1)}px, ${ringPos.y.toFixed(1)}px, 0)`;
        glow.style.transform = `translate3d(${glowPos.x.toFixed(1)}px, ${glowPos.y.toFixed(1)}px, 0)`;
      }

      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.045;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }
      if (trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const t = i / trail.length;
          const alpha = Math.max(0, p1.life * t * 0.58);
          ctx.strokeStyle = `rgba(169, 232, 108, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, t * 5.4);
          ctx.shadowColor = 'rgba(169, 232, 108, 0.55)';
          ctx.shadowBlur = 11 * t;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.z = Math.max(0.35, Math.min(1.6, p.z + p.vz));
        p.rot += p.vrot;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        for (let j = i - 1; j >= Math.max(0, i - 6); j--) {
          const q = particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < 44) {
            const lineAlpha = (1 - dist / 44) * Math.min(p.alpha, q.alpha) * 0.28;
            ctx.strokeStyle = `rgba(169, 232, 108, ${lineAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        const projectedSize = p.size * p.z;
        if (p.prism) {
          ctx.strokeStyle = `rgba(212, 250, 170, ${(p.alpha * 0.85).toFixed(3)})`;
          ctx.lineWidth = 0.95;
          drawPrism(p.x, p.y, projectedSize * 1.35, p.rot);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(169, 232, 108, ${(p.alpha * 0.85).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, projectedSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 2.7;
        rp.alpha -= 0.032;
        if (rp.alpha <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(169, 232, 108, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.radius, rp.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const ringSettled =
        !pointer.active ||
        (Math.abs(pointer.x - ringPos.x) < 0.2 &&
          Math.abs(pointer.y - ringPos.y) < 0.2 &&
          Math.abs(pointer.x - glowPos.x) < 0.2 &&
          Math.abs(pointer.y - glowPos.y) < 0.2);

      if (trail.length || particles.length || ripples.length || !ringSettled) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    initNavigationAndScroll();
    initScrollUnfold();
    initScrollReveals();
    init3DFeatureCube();
    initInteractiveSurfaces();
    initCursorTrail();
  });
})();
