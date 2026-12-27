/* ADAPT 7.0 — Zero-Flicker Dark / Apple-Mac Light Theme Toggle */
(function () {
  const THEME_KEY = 'adapt_theme';

  const SUN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const MOON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  function getTheme() {
    const cur = document.documentElement.getAttribute('data-theme');
    if (cur === 'light' || cur === 'dark') return cur;
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'dark';
  }

  function applyTheme(theme, animate = false) {
    const next = theme === 'light' ? 'light' : 'dark';
    const root = document.documentElement;
    if (animate) {
      root.classList.add('v7-theme-anim');
      setTimeout(() => root.classList.remove('v7-theme-anim'), 340);
    }
    root.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch {}

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'light' ? '#F5F5F7' : '#04060B');

    document.querySelectorAll('[data-v7-theme-toggle]').forEach((btn) => {
      const isLight = next === 'light';
      btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      btn.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
      btn.innerHTML = isLight ? `${MOON_SVG}<span>Dark</span>` : `${SUN_SVG}<span>Light</span>`;
    });
  }

  function toggleTheme() {
    const next = getTheme() === 'light' ? 'dark' : 'light';
    applyTheme(next, true);
    if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.click();
  }

  function mountNavButton() {
    const actions = document.querySelector('.nav-actions');
    if (actions && !document.getElementById('v7-theme-toggle-nav')) {
      const btn = document.createElement('button');
      btn.id = 'v7-theme-toggle-nav';
      btn.type = 'button';
      btn.className = 'v7-theme-toggle';
      btn.setAttribute('data-v7-theme-toggle', '');
      btn.addEventListener('click', toggleTheme);
      actions.prepend(btn);
    }
    applyTheme(getTheme(), false);
  }

  window.ADAPT_V7_THEME = { getTheme, applyTheme, toggleTheme };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountNavButton);
  } else {
    mountNavButton();
  }
})();
