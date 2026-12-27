/* ADAPT 8.0 — Progressive Unlock (Calm Day-1 Nav Toggle) */
(function () {
  const TOOLS_KEY = 'adapt_v4_show_all_tools';

  function initProgressiveNav() {
    const subnav = document.getElementById('app-subnav');
    const btn = document.getElementById('toggle-all-tools-btn');
    if (!subnav || !btn) return;

    function apply(expanded) {
      subnav.classList.toggle('tools-expanded', expanded);
      btn.setAttribute('aria-pressed', expanded ? 'true' : 'false');
      btn.textContent = expanded ? 'Fewer tools –' : 'More tools +';
    }

    let expanded = false;
    try { expanded = localStorage.getItem(TOOLS_KEY) === '1'; } catch {}
    apply(expanded);

    btn.addEventListener('click', () => {
      expanded = !expanded;
      try { localStorage.setItem(TOOLS_KEY, expanded ? '1' : '0'); } catch {}
      apply(expanded);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProgressiveNav);
  } else {
    initProgressiveNav();
  }
})();
