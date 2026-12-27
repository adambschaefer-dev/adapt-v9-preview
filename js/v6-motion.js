/* ADAPT 8.0 — GPU-Optimized Scrollytelling, Reveals, Throttled Spotlight & Sigil Burst */
(function () {
  function reducedMotion() {
    return document.body.classList.contains('reduced-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function ensureAmbientNodes() {
    if (!document.querySelector('.v6-grid-bg')) {
      const grid = document.createElement('div');
      grid.className = 'v6-grid-bg';
      grid.setAttribute('aria-hidden', 'true');
      document.body.prepend(grid);
    }
    if (!document.querySelector('.v6-scroll-rail')) {
      const rail = document.createElement('div');
      rail.className = 'v6-scroll-rail';
      rail.setAttribute('aria-hidden', 'true');
      document.body.appendChild(rail);
    }
    if (!document.getElementById('v6-sigil-burst')) {
      const burst = document.createElement('div');
      burst.id = 'v6-sigil-burst';
      burst.className = 'v6-sigil-burst';
      burst.setAttribute('aria-hidden', 'true');
      burst.innerHTML = '<div class="v6-sigil-rays"></div><div class="v6-sigil-ring"></div>';
      document.body.appendChild(burst);
    }
  }

  function triggerSigilBurst() {
    if (reducedMotion()) return;
    const el = document.getElementById('v6-sigil-burst');
    if (!el) return;
    el.classList.remove('is-firing');
    void el.offsetWidth;
    el.classList.add('is-firing');
    setTimeout(() => el.classList.remove('is-firing'), 820);
  }

  function animateNumber(el, target, suffix = '') {
    if (!el) return;
    const start = Number(el.dataset.v6Num || 0);
    const end = Number(target) || 0;
    el.dataset.v6Num = String(end);
    if (reducedMotion() || start === end) {
      el.textContent = `${Math.round(end)}${suffix}`;
      return;
    }
    const dur = 480;
    const t0 = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${Math.round(start + (end - start) * eased)}${suffix}`;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function initReveals() {
    const els = document.querySelectorAll('.v6-reveal');
    if (!els.length) return;
    if (reducedMotion() || typeof IntersectionObserver === 'undefined') {
      els.forEach((e) => e.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );
    els.forEach((e) => io.observe(e));
  }

  function initScrollEffects() {
    const rail = document.querySelector('.v6-scroll-rail');
    const shards = Array.from(document.querySelectorAll('.v6-shard[data-scatter]'));
    const doubts = document.querySelector('.v6-doubt-layer');
    const kinetic = document.querySelector('.v6-kinetic-word');
    const heroStage = document.querySelector('.v6-puzzle-stage');

    const scatterData = shards.map((sh) => {
      const parts = (sh.dataset.scatter || '0,0,0').split(',').map(Number);
      return { el: sh, dx: parts[0] || 0, dy: parts[1] || 0, rot: parts[2] || 0 };
    });

    function update() {
      const y = window.scrollY || 0;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (rail) {
        rail.style.width = `${Math.min(100, (y / docH) * 100)}%`;
      }
      if (reducedMotion() || y > 900) return;

      const p = Math.min(1, y / 460);
      const scatterFactor = 1 - p * 0.92;
      for (let i = 0; i < scatterData.length; i += 1) {
        const s = scatterData[i];
        s.el.style.transform = `translate3d(${s.dx * scatterFactor}px, ${s.dy * scatterFactor}px, 0) rotate(${s.rot * scatterFactor}deg)`;
      }
      if (doubts) {
        doubts.style.opacity = String(Math.max(0, 1 - y / 420));
        doubts.style.transform = `translate3d(0, ${y * 0.16}px, 0)`;
      }
      if (kinetic) {
        kinetic.style.transform = `translate3d(-50%, ${y * 0.2}px, 0)`;
      }
      if (heroStage) {
        heroStage.style.transform = `translate3d(0, ${Math.min(34, y * 0.08)}px, 0)`;
      }
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          update();
          ticking = false;
        });
      }
    }, { passive: true });
    update();
  }

  function observeAppMode() {
    const appView = document.getElementById('app-view');
    if (!appView) return;
    const sync = () => {
      document.body.classList.toggle('in-app-mode', !appView.classList.contains('hidden'));
    };
    sync();
    new MutationObserver(sync).observe(appView, { attributes: true, attributeFilter: ['class'] });
  }

  function initInnerAppPolish() {
    document.addEventListener('click', (e) => {
      const questBtn = e.target && e.target.closest ? e.target.closest('.quest-check-btn:not(.done), [data-dpq]') : null;
      if (questBtn) {
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.snap();
        triggerSigilBurst();
        return;
      }
      const tabBtn = e.target && e.target.closest ? e.target.closest('[data-app-tab], [data-open-tab]') : null;
      if (tabBtn && window.ADAPT_V6_AUDIO) {
        window.ADAPT_V6_AUDIO.click();
      }
    });

    // Enable cursor spotlight ONLY on fine-pointer desktop devices, throttled with rAF
    if (window.matchMedia && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let rafPending = false;
    let lastEvent = null;
    document.addEventListener('pointermove', (e) => {
      lastEvent = e;
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        const ev = lastEvent;
        if (!ev || !ev.target || !ev.target.closest) return;
        const card = ev.target.closest('.v6-glass, .stat-mini, .quest-row, .mosaic-goal');
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${ev.clientX - r.left}px`);
        card.style.setProperty('--my', `${ev.clientY - r.top}px`);
      });
    }, { passive: true });
  }

  function init() {
    ensureAmbientNodes();
    initReveals();
    initScrollEffects();
    observeAppMode();
    initInnerAppPolish();
  }

  window.ADAPT_V6_MOTION = { triggerSigilBurst, animateNumber };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
