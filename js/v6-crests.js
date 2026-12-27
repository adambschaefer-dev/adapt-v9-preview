/* ADAPT 6.0 — 6 Original Geometric Rank Crests (Seed -> Apex)
 * 100% original procedural SVG emblems. Scales crisply at any size.
 */
(function () {
  const CRESTS = {
    seed: {
      name: 'Seed',
      level: 'Lvl 1–4',
      color: '#cbd5e1',
      glow: 'rgba(203, 213, 225, 0.35)',
      desc: 'One honest spark in the dark. Every comeback begins here.',
      svg: `
        <svg viewBox="0 0 64 64" fill="none" class="v6-crest-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="24" stroke="rgba(203,213,225,0.22)" stroke-width="1"/>
          <path d="M32 16L44 32L32 48L20 32Z" stroke="#e2e8f0" stroke-width="1.8"/>
          <circle cx="32" cy="32" r="4.5" fill="#f8fafc"/>
        </svg>`
    },
    spark: {
      name: 'Spark',
      level: 'Lvl 5–9',
      color: '#34d399',
      glow: 'rgba(52, 211, 153, 0.4)',
      desc: 'Momentum caught fire. You keep returning after setbacks.',
      svg: `
        <svg viewBox="0 0 64 64" fill="none" class="v6-crest-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="26" stroke="rgba(52,211,153,0.24)" stroke-width="1"/>
          <path d="M18 24L32 12L46 24" stroke="#34d399" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M18 40L32 52L46 40" stroke="#34d399" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M32 18L43 32L32 46L21 32Z" fill="rgba(52,211,153,0.14)" stroke="#6ee7b7" stroke-width="1.8"/>
          <circle cx="32" cy="32" r="4" fill="#f8fafc"/>
        </svg>`
    },
    builder: {
      name: 'Builder',
      level: 'Lvl 10–19',
      color: '#00d4ff',
      glow: 'rgba(0, 212, 255, 0.45)',
      desc: 'Turning friction into interlocking systems that hold.',
      svg: `
        <svg viewBox="0 0 64 64" fill="none" class="v6-crest-svg" aria-hidden="true">
          <rect x="13" y="13" width="38" height="38" rx="6" transform="rotate(45 32 32)" stroke="rgba(0,212,255,0.3)" stroke-width="1"/>
          <path d="M22 22H30V30H22Z" stroke="#00d4ff" stroke-width="1.6" fill="rgba(0,212,255,0.12)"/>
          <path d="M34 22H42V30H34Z" stroke="#38bdf8" stroke-width="1.6" fill="rgba(56,189,248,0.08)"/>
          <path d="M22 34H30V42H22Z" stroke="#38bdf8" stroke-width="1.6" fill="rgba(56,189,248,0.08)"/>
          <path d="M34 34H42V42H34Z" stroke="#00d4ff" stroke-width="1.8" fill="rgba(0,212,255,0.22)"/>
          <circle cx="32" cy="32" r="3" fill="#f8fafc"/>
        </svg>`
    },
    flow: {
      name: 'Flow',
      level: 'Lvl 20–34',
      color: '#818cf8',
      glow: 'rgba(129, 140, 248, 0.48)',
      desc: 'Pattern Sight unlocked. Adaptation becomes second nature.',
      svg: `
        <svg viewBox="0 0 64 64" fill="none" class="v6-crest-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="25" stroke="rgba(129,140,248,0.28)" stroke-width="1" stroke-dasharray="4 4"/>
          <path d="M12 32C12 20.95 20.95 12 32 12C39 12 45.2 15.6 48.8 21" stroke="#00d4ff" stroke-width="2" stroke-linecap="round"/>
          <path d="M52 32C52 43.05 43.05 52 32 52C25 52 18.8 48.4 15.2 43" stroke="#818cf8" stroke-width="2" stroke-linecap="round"/>
          <path d="M32 18L44 32L32 46L20 32Z" fill="rgba(129,140,248,0.16)" stroke="#c7d2fe" stroke-width="1.8"/>
          <circle cx="32" cy="32" r="5" fill="#00d4ff"/>
        </svg>`
    },
    vanguard: {
      name: 'Vanguard',
      level: 'Lvl 35–49',
      color: '#c084fc',
      glow: 'rgba(192, 132, 252, 0.52)',
      desc: 'Resilient under pressure. You outgrow your old shadow.',
      svg: `
        <svg viewBox="0 0 64 64" fill="none" class="v6-crest-svg" aria-hidden="true">
          <polygon points="32,5 56,19 56,45 32,59 8,45 8,19" stroke="rgba(192,132,252,0.34)" stroke-width="1.2"/>
          <polygon points="32,12 49,22 49,42 32,52 15,42 15,22" fill="rgba(168,85,247,0.12)" stroke="#c084fc" stroke-width="1.8"/>
          <path d="M32 12V52M15 22L49 42M49 22L15 42" stroke="rgba(226,232,240,0.22)" stroke-width="1"/>
          <circle cx="32" cy="32" r="6" fill="#e9d5ff"/>
          <circle cx="32" cy="32" r="2.5" fill="#0a0f1a"/>
        </svg>`
    },
    apex: {
      name: 'Apex',
      level: 'Lvl 50+',
      color: '#fbbf24',
      glow: 'rgba(251, 191, 36, 0.52)',
      desc: 'Master of deliberate evolution. Still climbing, still adapting.',
      svg: `
        <svg viewBox="0 0 64 64" fill="none" class="v6-crest-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="28" stroke="rgba(251,191,36,0.3)" stroke-width="1"/>
          <circle cx="32" cy="32" r="22" stroke="rgba(0,212,255,0.4)" stroke-width="1" stroke-dasharray="3 3"/>
          <polygon points="32,4 39,25 60,32 39,39 32,60 25,39 4,32 25,25" fill="rgba(251,191,36,0.14)" stroke="#fbbf24" stroke-width="1.6"/>
          <polygon points="32,15 45,32 32,49 19,32" stroke="#f8fafc" stroke-width="1.6"/>
          <circle cx="32" cy="32" r="4.5" fill="#f8fafc"/>
        </svg>`
    }
  };

  window.ADAPT_V6_CRESTS = CRESTS;

  function hydrateCrests() {
    document.querySelectorAll('[data-v6-crest]').forEach((el) => {
      const key = el.getAttribute('data-v6-crest');
      const crest = CRESTS[key];
      if (!crest) return;
      el.style.setProperty('--crest-color', crest.color);
      el.style.setProperty('--crest-glow', crest.glow);
      el.innerHTML = crest.svg;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateCrests);
  } else {
    hydrateCrests();
  }
})();
