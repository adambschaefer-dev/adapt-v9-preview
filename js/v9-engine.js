/* ADAPT 9.0 — Unified Living Engine
 * Integrates: Command Dock, Zero-Flicker Theme Sync, Morning Briefing,
 * Smart Quest Generator, Talk-Me-Down 60s Reset, Future-Self Letters,
 * Weekly Life Patch Notes, Daily Core Capsule, Distraction Boss Battle,
 * 30-Day Arc Track, Living Character Arena + Echo Core, Unlockable Accent
 * Themes & Titles, Double-or-Nothing Side Bet, Sound Mixer, Proof Ring & Card.
 */
(function () {
  const V9_KEY = 'adapt_v9_state_v1';
  const SHOP_KEY = 'adapt_v4_rewards_v1';
  const STORE_KEY = 'adapt_app_v3';
  const HOLD_MS = 2200;
  const COOLDOWN_MS = 60 * 1000;

  const RANKS = [
    { key: 'seed', name: 'Seed', minLevel: 1, maxLevel: 4 },
    { key: 'spark', name: 'Spark', minLevel: 5, maxLevel: 9 },
    { key: 'builder', name: 'Builder', minLevel: 10, maxLevel: 19 },
    { key: 'flow', name: 'Flow', minLevel: 20, maxLevel: 34 },
    { key: 'vanguard', name: 'Vanguard', minLevel: 35, maxLevel: 49 },
    { key: 'apex', name: 'Apex', minLevel: 50, maxLevel: Infinity }
  ];

  const BOSSES = [
    { id: 'scroll', name: 'Endless Scroll', maxHp: 100 },
    { id: 'snooze', name: 'Snooze Button', maxHp: 100 },
    { id: 'perfect', name: 'Perfectionism', maxHp: 100 }
  ];

  const ACCENTS = [
    { id: 'cyan', name: 'Arctic Cyan', color: '#00d4ff', unlockedByDefault: true },
    { id: 'emerald', name: 'Emerald', color: '#34d399', cost: 2 },
    { id: 'indigo', name: 'Indigo Flow', color: '#818cf8', cost: 3 },
    { id: 'crimson', name: 'Crimson Lock', color: '#fb7185', cost: 4 },
    { id: 'gold', name: 'Solar Gold', color: '#fbbf24', cost: 5 }
  ];

  const ARENAS = [
    { id: 'grid', name: 'Obsidian Grid' },
    { id: 'rooftop', name: 'Midnight Rooftop' },
    { id: 'dawn', name: 'Solar Dawn' },
    { id: 'void', name: 'Astral Void' }
  ];

  const TITLES = [
    'Day-1 Survivor',
    'Comeback Architect',
    'Quiet Climber',
    'Distraction Slayer',
    'Flow Builder'
  ];

  const STRATEGIES = {
    calm: {
      energy: 'Battery is low, not broken. Flip Low Battery Mode and take a 2-minute win to keep your arc alive.',
      focus: 'Put the phone in another spot and launch a 5-minute sprint. Quiet consistency beats forcing two hours.',
      environment: 'Clear one square foot of space or set out tomorrow’s tool tonight—remove the friction first.',
      fear: 'You never need the whole staircase. Snap in just the very next piece.'
    },
    lockin: {
      energy: 'Low energy is normal. Give me five locked-in minutes and let motion create energy.',
      focus: 'Zero noise. Five-minute sprint, three-word proof note after. No negotiation.',
      environment: 'Change the room or clear it in 30 seconds. Own your space.',
      fear: 'Doubt dies under real reps. Shatter the stall and lock in one verified piece right now.'
    }
  };

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function freshState() {
    return {
      tone: 'calm',
      lowBattery: false,
      verifiedXp: 0,
      shards: 2,
      verifiedCount: 0,
      dailyVerified: 0,
      lastDay: todayKey(),
      capsuleClaimedDay: '',
      arcDay: 1,
      accent: 'cyan',
      unlockedAccents: ['cyan'],
      arena: 'grid',
      echoOn: true,
      title: 'Day-1 Survivor',
      unlockedTitles: ['Day-1 Survivor'],
      bossId: 'scroll',
      bossHp: 100,
      bossDefeated: 0,
      sideBetActive: false,
      futureLetter: '',
      generatedQuests: [],
      lastAdvice: '',
      lastVisit: Date.now(),
      lastVerifyAt: 0,
      comebackActive: false,
      activePiece: '5-minute Ignition Sprint',
      brainLobe: 'frontal',
      brainScenario: 'focus',
      reasons: { energy: 0, focus: 0, environment: 0, fear: 0 }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(V9_KEY);
      if (raw) {
        const merged = { ...freshState(), ...JSON.parse(raw) };
        if (merged.lastDay !== todayKey()) {
          merged.dailyVerified = 0;
          merged.lastDay = todayKey();
        }
        return merged;
      }
    } catch {}
    return freshState();
  }

  function saveState(s) {
    try { localStorage.setItem(V9_KEY, JSON.stringify(s)); } catch {}
  }

  function loadShop() {
    try {
      const raw = localStorage.getItem(SHOP_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return {
      spent: 0,
      items: [
        { id: 'r1', title: 'Guilt-free episode', cost: 2 },
        { id: 'r2', title: 'Favorite coffee / treat', cost: 3 },
        { id: 'r3', title: '1 hour gaming', cost: 5 }
      ]
    };
  }

  function saveShop(shop) {
    try { localStorage.setItem(SHOP_KEY, JSON.stringify(shop)); } catch {}
  }

  function getLegacyXp() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return 0;
      return Math.max(0, Number(JSON.parse(raw)?.xp || 0));
    } catch {
      return 0;
    }
  }

  function getLevelFromXp(totalXp) {
    let rem = Math.max(0, Math.floor(Number(totalXp) || 0));
    let lvl = 1;
    while (rem >= 100 * lvl) {
      rem -= 100 * lvl;
      lvl += 1;
    }
    return lvl;
  }

  function getRank(totalXp) {
    const level = getLevelFromXp(totalXp);
    const r = RANKS.find((x) => level >= x.minLevel && level <= x.maxLevel) || RANKS[0];
    return { ...r, level };
  }

  function applyVisualPrefs(s) {
    if (s.accent && s.accent !== 'cyan') {
      document.documentElement.setAttribute('data-accent', s.accent);
    } else {
      document.documentElement.removeAttribute('data-accent');
    }
    document.body.setAttribute('data-arena', s.arena || 'grid');
    document.body.classList.toggle('v6-low-battery', Boolean(s.lowBattery));
    // Mount floating Echo Core orb inside any visible 3D character viewport
    document.querySelectorAll('.avatar-stage').forEach((stage) => {
      let orb = stage.querySelector('.v9-echo-orb');
      if (s.echoOn && !orb) {
        orb = document.createElement('div');
        orb.className = 'v9-echo-orb';
        orb.setAttribute('aria-hidden', 'true');
        stage.appendChild(orb);
      } else if (!s.echoOn && orb) {
        orb.remove();
      }
    });
  }

  function getDailyBriefing(s) {
    const mods = [
      '+20 Boss Damage on every verified rep today',
      'Low-friction focus: start with just 5 minutes',
      'Double Shard chance inside your Daily Core Capsule',
      'Comeback Mindset: progress counts even at 20% energy'
    ];
    const dayIdx = new Date().getDay() % mods.length;
    const tip = s.lowBattery
      ? 'Low Battery Mode active — one 2-minute win keeps your entire arc moving.'
      : s.comebackActive
      ? 'Comeback Arc live: your next verified piece earns 2× XP & Shards.'
      : mods[dayIdx];
    return tip;
  }

  function getTopPattern(reasons) {
    const entries = Object.entries(reasons || {}).filter(([, v]) => v > 0);
    if (!entries.length) return 'Log one setback to unlock Pattern Sight.';
    entries.sort((a, b) => b[1] - a[1]);
    const [k, v] = entries[0];
    const map = {
      energy: `Energy shows up most (${v}×) — lock in earlier or flip Low Battery.`,
      focus: `Focus drift hits most (${v}×) — try 5-min sprints + Rain mixer.`,
      environment: `Environment trips you up (${v}×) — reset your desk before sleeping.`,
      fear: `Doubt/perfectionism (${v}×) — use "Break It Down" or "Shrink It".`
    };
    return map[k] || 'Keep logging reps to sharpen Pattern Sight.';
  }

  function generateSubQuests(goalText) {
    const g = goalText.trim() || 'your goal';
    return [
      { title: `2-min Ignition: open & prep for "${g}"`, xp: 15 },
      { title: `10-min Sprint: one real rep on "${g}"`, xp: 30 },
      { title: `Lock-in Proof: finish & log 3-word note for "${g}"`, xp: 45 }
    ];
  }

  function damageBoss(s, amount) {
    const dmg = Math.max(5, Number(amount) || 20);
    s.bossHp = Math.max(0, s.bossHp - dmg);
    if (s.bossHp === 0) {
      s.bossDefeated += 1;
      s.shards += 2;
      s.bossHp = 100;
      const curIdx = BOSSES.findIndex((b) => b.id === s.bossId);
      s.bossId = BOSSES[(curIdx + 1) % BOSSES.length].id;
      return { defeated: true, bonus: 2 };
    }
    return { defeated: false, bonus: 0 };
  }

  function init() {
    if (document.getElementById('v6-cmd-dock')) return;

    const initial = loadState();
    const now = Date.now();
    if (now - initial.lastVisit > 5 * 24 * 60 * 60 * 1000) initial.comebackActive = true;
    initial.lastVisit = now;
    saveState(initial);
    applyVisualPrefs(initial);
    // Re-mount Echo Core orb whenever main.js renders a new .avatar-stage (e.g. Home/Character tab)
    function mountEchoOrbs() {
      const cur = loadState();
      document.querySelectorAll('.avatar-stage').forEach((stage) => {
        let orb = stage.querySelector('.v9-echo-orb');
        if (cur.echoOn && !orb) {
          orb = document.createElement('div');
          orb.className = 'v9-echo-orb';
          orb.setAttribute('aria-hidden', 'true');
          stage.appendChild(orb);
        } else if (!cur.echoOn && orb) {
          orb.remove();
        }
      });
    }
    const appRoot = document.getElementById('app-view');
    if (appRoot) {
      new MutationObserver(() => mountEchoOrbs()).observe(appRoot, { childList: true, subtree: true });
    }
    mountEchoOrbs();

    // Unified single bottom Command Dock
    const dock = document.createElement('nav');
    dock.id = 'v6-cmd-dock';
    dock.className = 'v6-cmd-dock';
    dock.setAttribute('aria-label', 'ADAPT 9 Command Dock');
    dock.innerHTML = `
      <button type="button" class="v6-dock-btn is-primary" data-v9-open="core">Core</button>
      <button type="button" class="v6-dock-btn" data-v9-open="coach">AI</button>
      <button type="button" class="v6-dock-btn" data-v9-open="brain">Brain</button>
      <button type="button" class="v6-dock-btn" data-v9-open="boss">Boss</button>
      <button type="button" class="v6-dock-btn" data-v9-open="arena">Arena</button>
      <button type="button" class="v6-dock-btn" data-v9-open="rewards">Rewards</button>
    `;

    const backdrop = document.createElement('div');
    backdrop.className = 'v6-sheet-backdrop';
    backdrop.id = 'v6-sheet-backdrop';

    const sheet = document.createElement('div');
    sheet.className = 'v6-sheet';
    sheet.id = 'v6-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', 'ADAPT 9.0 Core');

    // Fullscreen Talk Me Down 60s Reset overlay
    const resetEl = document.createElement('div');
    resetEl.id = 'v9-reset-overlay';
    resetEl.className = 'v9-reset-overlay hidden';
    resetEl.innerHTML = `
      <div class="eyebrow" style="margin:0;">60-SECOND EMERGENCY RESET</div>
      <h2 style="margin-top:6px;">Pause. You’re not stuck.</h2>
      <div class="v9-breath-circle" aria-hidden="true"></div>
      <p style="max-width:360px;font-size:0.95rem;">Inhale slowly for 4 seconds, exhale for 6. Let the urge pass—then pick one tiny 2-minute pivot.</p>
      <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;justify-content:center;">
        <button type="button" class="btn btn-primary" id="v9-reset-win">I Pivoted (+20 Boss DMG)</button>
        <button type="button" class="btn btn-secondary" id="v9-reset-close">Close</button>
      </div>
    `;

    let activeTab = 'core';
    let holdTimer = null;
    let lastTick = 0;

    function openSheet(tab) {
      activeTab = tab || 'core';
      backdrop.classList.add('is-open');
      sheet.classList.add('is-open');
      if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.click();
      renderSheet();
    }

    function closeSheet() {
      if (holdTimer) { clearInterval(holdTimer); holdTimer = null; }
      backdrop.classList.remove('is-open');
      sheet.classList.remove('is-open');
    }

    function renderSheet() {
      const s = loadState();
      const totalXp = getLegacyXp() + s.verifiedXp;
      const rank = getRank(totalXp);
      const crest = window.ADAPT_V6_CRESTS ? window.ADAPT_V6_CRESTS[rank.key] : null;
      const boss = BOSSES.find((b) => b.id === s.bossId) || BOSSES[0];
      const cooldownLeft = Math.max(0, Math.ceil((s.lastVerifyAt + COOLDOWN_MS - Date.now()) / 1000));
      const shop = loadShop();
      const shardBalance = Math.max(0, s.shards - (shop.spent || 0));
      const capsuleReady = s.dailyVerified >= 3 && s.capsuleClaimedDay !== todayKey();

      let bodyHtml = '';

      if (activeTab === 'core') {
        const circ = 2 * Math.PI * 48;
        const arcNodes = Array.from({ length: 30 }, (_, i) => {
          const day = i + 1;
          const isDone = day <= s.arcDay;
          const isRew = day % 3 === 0 && !isDone;
          return `<div class="v9-arc-node ${isDone ? 'done' : isRew ? 'reward' : ''}" title="Day ${day}">${day}</div>`;
        }).join('');

        bodyHtml = `
          <div class="v9-card" style="display:flex;align-items:center;gap:12px;">
            <div class="v6-momentum-orb" aria-hidden="true"></div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:0.7rem;letter-spacing:0.06em;text-transform:uppercase;color:var(--accent);">${esc(s.title)}</div>
              <div style="font-family:var(--font-display);font-weight:700;font-size:1.05rem;">Lvl ${rank.level} · ${esc(rank.name)} <span class="v6-num" style="font-size:0.82rem;opacity:0.75;">(${totalXp} XP)</span></div>
              <div style="font-size:0.74rem;opacity:0.78;">${shardBalance} Shards · ${s.dailyVerified}/3 today</div>
            </div>
            <button type="button" class="v6-dock-btn ${s.lowBattery ? 'is-primary' : ''}" id="v9-battery-btn" style="border:1px solid rgba(148,163,184,0.3);font-size:0.7rem;">${s.lowBattery ? 'Low Batt ON' : 'Low Batt'}</button>
          </div>
          <div class="v9-card" style="font-size:0.8rem;">
            <strong style="font-size:0.74rem;letter-spacing:0.05em;text-transform:uppercase;color:var(--accent);">Morning Briefing</strong>
            <div style="margin-top:4px;">${esc(getDailyBriefing(s))}</div>
            <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
              <button type="button" class="v6-dock-btn is-primary" id="v9-open-reset">Talk Me Down (60s)</button>
              <button type="button" class="v6-dock-btn" id="v9-sidebet-btn" ${(!s.sideBetActive && shardBalance < 1) ? 'disabled style="opacity:0.45;border:1px solid rgba(251,191,36,0.3);color:#fbbf24;"' : 'style="border:1px solid rgba(251,191,36,0.45);color:#fbbf24;"'}>${s.sideBetActive ? 'Bet Live (Win 2 Shards)' : shardBalance < 1 ? 'Need 1 Shard to Bet' : 'Wager 1 Shard'}</button>
            </div>
          </div>
          <div class="v9-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:0.84rem;">Next Verified Piece</strong>
              <button type="button" class="v6-dock-btn" id="v9-shrink-btn" style="border:1px solid rgba(148,163,184,0.28);padding:3px 9px;font-size:0.7rem;">Shrink It</button>
            </div>
            <div style="font-size:0.86rem;color:var(--accent);margin-bottom:8px;">${esc(s.activePiece)}</div>
            <input type="text" id="v9-proof-note" class="v5-proof-input" placeholder="3-word proof note (e.g. desk clear, wiped)" />
            <div class="v6-ring-wrap">
              <button type="button" class="v6-hold-ring-btn" id="v9-hold-ring" ${cooldownLeft > 0 ? 'disabled' : ''}>
                <svg viewBox="0 0 112 112" aria-hidden="true">
                  <circle cx="56" cy="56" r="48" fill="none" stroke="rgba(148,163,184,0.2)" stroke-width="5"/>
                  <circle id="v9-ring-arc" cx="56" cy="56" r="48" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ}"/>
                </svg>
                <span class="v6-ring-label" id="v9-ring-label">${cooldownLeft > 0 ? `WAIT<br>${cooldownLeft}s` : 'HOLD TO<br>VERIFY'}</span>
              </button>
              <span style="font-size:0.72rem;opacity:0.75;" id="v9-hold-hint">${cooldownLeft > 0 ? 'ADAPT counts real reps, not fast taps.' : 'Hold 2.2s · deals 25 Boss DMG'}</span>
            </div>
          </div>
          <div class="v9-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:0.8rem;">30-Day Arc Track</strong>
              <span style="font-size:0.72rem;opacity:0.72;">Day ${s.arcDay}/30</span>
            </div>
            <div class="v9-arc-track">${arcNodes}</div>
          </div>
        `;
      } else if (activeTab === 'coach') {
        bodyHtml = `
          <div class="v9-card">
            <strong style="font-size:0.84rem;">Smart Quest Generator</strong>
            <form id="v9-gen-form" class="v4-shop-form" style="margin-top:8px;">
              <input type="text" id="v9-gen-input" placeholder="Big goal (e.g. study for exam)" style="flex:1;" />
              <button type="submit" class="v6-dock-btn is-primary">Break Down</button>
            </form>
            ${s.generatedQuests.length ? `<div style="margin-top:8px;">${s.generatedQuests.map((q) => `<div style="font-size:0.78rem;padding:5px 0;border-bottom:1px solid rgba(148,163,184,0.14);">• ${esc(q.title)} <span style="color:var(--accent);">+${q.xp} XP</span></div>`).join('')}</div>` : ''}
          </div>
          <div class="v9-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:0.84rem;">AI Tone &amp; Breakdown</strong>
            </div>
            <div class="v5-tone-toggle">
              <button type="button" class="v5-tone-btn ${s.tone === 'calm' ? 'active' : ''}" data-v9-tone="calm">Calm Rebuild</button>
              <button type="button" class="v5-tone-btn ${s.tone === 'lockin' ? 'active' : ''}" data-v9-tone="lockin">Lock-In</button>
            </div>
            <div class="v5-reason-grid">
              <button type="button" class="v5-reason-btn" data-v9-reason="energy">Energy</button>
              <button type="button" class="v5-reason-btn" data-v9-reason="focus">Focus Drift</button>
              <button type="button" class="v5-reason-btn" data-v9-reason="environment">Environment</button>
              <button type="button" class="v5-reason-btn" data-v9-reason="fear">Doubt / Fear</button>
            </div>
            ${s.lastAdvice ? `<div class="v5-advice-box">${esc(s.lastAdvice)}</div>` : ''}
          </div>
          <div class="v9-card">
            <strong style="font-size:0.8rem;">Weekly Life Patch Notes</strong>
            <div style="margin-top:6px;">
              <div class="v9-patch-line"><span class="v9-tag buff">BUFF</span><span>${s.verifiedCount} verified reps locked in (${s.bossDefeated} bosses beaten).</span></div>
              <div class="v9-patch-line"><span class="v9-tag nerf">NERF</span><span>${esc(getTopPattern(s.reasons))}</span></div>
              <div class="v9-patch-line"><span class="v9-tag skill">SKILL</span><span>Current Rank: ${esc(rank.name)} · Title: ${esc(s.title)}</span></div>
            </div>
          </div>
          <div class="v9-card">
            <strong style="font-size:0.8rem;">Future-Self Letter</strong>
            <textarea id="v9-letter-input" class="v5-proof-input" style="margin-top:6px;min-height:58px;" placeholder="Write a reminder for hard days...">${esc(s.futureLetter)}</textarea>
            <button type="button" class="v6-dock-btn is-primary" id="v9-save-letter">Save Letter</button>
          </div>
        `;
      } else if (activeTab === 'brain') {
        bodyHtml = window.ADAPT_V9_BRAIN
          ? window.ADAPT_V9_BRAIN.renderBrainHTML(s.brainLobe || 'frontal', s.brainScenario || '')
          : '<div class="v9-card">Brain explorer loading...</div>';
      } else if (activeTab === 'boss') {
        const hpPct = Math.round((s.bossHp / boss.maxHp) * 100);
        bodyHtml = `
          <div class="v9-card" style="text-align:center;">
            <div style="font-size:0.7rem;letter-spacing:0.08em;text-transform:uppercase;color:#fb7185;">ACTIVE DISTRACTION BOSS</div>
            <h3 style="margin:6px 0 4px;">${esc(boss.name)}</h3>
            <div class="v9-hp-track"><div class="v9-hp-fill" style="width:${hpPct}%;"></div></div>
            <div class="v6-num" style="font-size:0.82rem;opacity:0.82;">${s.bossHp} / ${boss.maxHp} HP · Defeated: ${s.bossDefeated}</div>
            <div style="display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap;">
              <button type="button" class="v6-dock-btn is-primary" id="v9-boss-hit">I Resisted (-20 HP)</button>
              <button type="button" class="v6-dock-btn" id="v9-boss-switch" style="border:1px solid rgba(148,163,184,0.3);">Switch Boss</button>
            </div>
          </div>
          <div class="v9-card" style="font-size:0.8rem;">
            <strong>How to deal real damage:</strong>
            <div style="margin-top:6px;opacity:0.82;">• Verify a piece (−25 HP)<br>• Complete a 60s Talk-Me-Down Reset (−20 HP)<br>• Resist an urge in real life (−20 HP)<br>• Defeat a boss → <strong>+2 bonus Shards</strong>!</div>
          </div>
        `;
      } else if (activeTab === 'arena') {
        bodyHtml = `
          <div class="v6-holo-card" style="margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;">
              <div>
                <div style="font-size:0.66rem;letter-spacing:0.1em;text-transform:uppercase;color:#7dd3fc;">ADAPT 9.0 · ${esc(s.title)}</div>
                <div style="font-family:var(--font-display);font-size:1.45rem;font-weight:700;margin-top:2px;">Lvl ${rank.level} · ${esc(rank.name)}</div>
                <div style="font-size:0.75rem;color:#cbd5e1;">Before: Seed · Now: ${esc(rank.name)} (${s.verifiedCount} verified)</div>
              </div>
              <div style="width:54px;height:54px;">${crest ? crest.svg : ''}</div>
            </div>
          </div>
          <div class="v9-card">
            <strong style="font-size:0.8rem;">3D Character Arena &amp; Echo Core</strong>
            <div class="v9-swatch-row">
              ${ARENAS.map((a) => `<button type="button" class="v9-swatch ${s.arena === a.id ? 'active' : ''}" data-v9-arena="${a.id}">${esc(a.name)}</button>`).join('')}
              <button type="button" class="v9-swatch ${s.echoOn ? 'active' : ''}" id="v9-echo-toggle">Echo Orb: ${s.echoOn ? 'ON' : 'OFF'}</button>
            </div>
          </div>
          <div class="v9-card">
            <strong style="font-size:0.8rem;">Unlockable Accent Themes</strong>
            <div class="v9-swatch-row">
              ${ACCENTS.map((ac) => {
                const owned = s.unlockedAccents.includes(ac.id);
                return `<button type="button" class="v9-swatch ${s.accent === ac.id ? 'active' : ''}" data-v9-accent="${ac.id}"><span class="v9-swatch-dot" style="background:${ac.color};"></span>${esc(ac.name)}${owned ? '' : ` (${ac.cost})`}</button>`;
              }).join('')}
            </div>
          </div>
          <div class="v9-card">
            <strong style="font-size:0.8rem;">Equip Title Tag</strong>
            <div class="v9-swatch-row">
              ${TITLES.map((t) => `<button type="button" class="v9-swatch ${s.title === t ? 'active' : ''}" data-v9-title="${esc(t)}">${esc(t)}</button>`).join('')}
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
            <button type="button" class="v6-dock-btn" id="v9-export-btn" style="border:1px solid rgba(148,163,184,0.3);">Export JSON Backup</button>
            <button type="button" class="v6-dock-btn" id="v9-sound-toggle" style="border:1px solid rgba(148,163,184,0.3);">${window.ADAPT_V6_AUDIO && window.ADAPT_V6_AUDIO.isMuted() ? 'SFX: Muted' : 'SFX: On'}</button>
          </div>
        `;
      } else if (activeTab === 'rewards') {
        const mix = window.ADAPT_V9_MIXER ? window.ADAPT_V9_MIXER.getLevels() : { drone: 0, rain: 0, pulse: 0 };
        bodyHtml = `
          <div class="v9-card">
            <strong style="font-size:0.84rem;">Daily Mystery Core Capsule</strong>
            <div style="font-size:0.76rem;opacity:0.76;margin:4px 0 8px;">${s.capsuleClaimedDay === todayKey() ? 'Opened today — resets tomorrow!' : `Verify ${Math.max(0, 3 - s.dailyVerified)} more piece(s) today to crack open.`}</div>
            <button type="button" class="v9-capsule-btn" id="v9-capsule-btn" ${capsuleReady ? '' : 'disabled'}>${s.capsuleClaimedDay === todayKey() ? 'Capsule Claimed' : capsuleReady ? 'Crack Open Capsule!' : `${s.dailyVerified}/3 Verified Today`}</button>
          </div>
          <div class="v9-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <strong style="font-size:0.84rem;">Verified Reward Shop</strong>
              <span class="v6-chip v6-num">${shardBalance} Shard${shardBalance === 1 ? '' : 's'}</span>
            </div>
            ${shop.items.map((it) => `
              <div class="v4-shop-row">
                <div><div style="font-size:0.84rem;font-weight:500;">${esc(it.title)}</div><div style="font-size:0.72rem;opacity:0.72;">${it.cost} Shard${it.cost === 1 ? '' : 's'}</div></div>
                <button type="button" class="v6-dock-btn ${shardBalance >= it.cost ? 'is-primary' : ''}" data-v9-redeem="${esc(it.id)}" ${shardBalance < it.cost ? 'disabled style="opacity:0.4;"' : ''}>Redeem</button>
              </div>`).join('')}
            <form class="v4-shop-form" id="v9-shop-form">
              <input type="text" id="v9-shop-title" placeholder="Custom reward..." required style="flex:1;" />
              <input type="number" id="v9-shop-cost" min="1" value="2" required style="width:58px;" />
              <button type="submit" class="v6-dock-btn is-primary">Add</button>
            </form>
          </div>
          <div class="v9-card">
            <strong style="font-size:0.8rem;">Ambient Focus Sound Mixer</strong>
            <div style="margin-top:8px;">
              <label class="v9-mixer-row"><span>Warm Drone</span><input type="range" min="0" max="1" step="0.05" value="${mix.drone}" data-v9-mix="drone" /></label>
              <label class="v9-mixer-row"><span>Soft Rain</span><input type="range" min="0" max="1" step="0.05" value="${mix.rain}" data-v9-mix="rain" /></label>
              <label class="v9-mixer-row"><span>Subtle Pulse</span><input type="range" min="0" max="1" step="0.05" value="${mix.pulse}" data-v9-mix="pulse" /></label>
            </div>
          </div>
        `;
      }

      sheet.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-family:var(--font-display);font-size:1.08rem;">ADAPT <span style="color:var(--accent);">9.0</span></strong>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="v7-theme-toggle" id="v9-sheet-theme" data-v7-theme-toggle style="min-height:30px;padding:4px 10px;font-size:0.74rem;"></button>
            <button type="button" class="v6-dock-btn" id="v9-close-sheet">Close</button>
          </div>
        </div>
        <div class="v6-sheet-tabs v9-tabs-6" role="tablist">
          <button type="button" class="v6-sheet-tab ${activeTab === 'core' ? 'active' : ''}" data-v9-tab="core">Core</button>
          <button type="button" class="v6-sheet-tab ${activeTab === 'coach' ? 'active' : ''}" data-v9-tab="coach">AI</button>
          <button type="button" class="v6-sheet-tab ${activeTab === 'brain' ? 'active' : ''}" data-v9-tab="brain">Brain</button>
          <button type="button" class="v6-sheet-tab ${activeTab === 'boss' ? 'active' : ''}" data-v9-tab="boss">Boss</button>
          <button type="button" class="v6-sheet-tab ${activeTab === 'arena' ? 'active' : ''}" data-v9-tab="arena">Arena</button>
          <button type="button" class="v6-sheet-tab ${activeTab === 'rewards' ? 'active' : ''}" data-v9-tab="rewards">Rewards</button>
        </div>
        ${bodyHtml}
      `;

      wireSheet();
    }

    function wireSheet() {
      sheet.querySelector('#v9-close-sheet')?.addEventListener('click', closeSheet);
      const st = sheet.querySelector('#v9-sheet-theme');
      if (st && window.ADAPT_V7_THEME) {
        window.ADAPT_V7_THEME.applyTheme(window.ADAPT_V7_THEME.getTheme(), false);
        st.addEventListener('click', () => window.ADAPT_V7_THEME.toggleTheme());
      }
      sheet.querySelectorAll('[data-v9-tab]').forEach((b) => b.addEventListener('click', () => {
        activeTab = b.dataset.v9Tab;
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.click();
        renderSheet();
      }));

      // Core controls
      sheet.querySelector('#v9-battery-btn')?.addEventListener('click', () => {
        const s = loadState();
        s.lowBattery = !s.lowBattery;
        if (s.lowBattery && s.futureLetter) s.lastAdvice = `Letter from past you: "${s.futureLetter}"`;
        saveState(s); applyVisualPrefs(s); renderSheet();
      });
      sheet.querySelector('#v9-shrink-btn')?.addEventListener('click', () => {
        const s = loadState();
        s.activePiece = '2-minute starter step (no pressure)';
        saveState(s); renderSheet();
      });
      sheet.querySelector('#v9-open-reset')?.addEventListener('click', () => {
        closeSheet();
        resetEl.classList.remove('hidden');
      });
      sheet.querySelector('#v9-sidebet-btn')?.addEventListener('click', () => {
        const s = loadState();
        const shop = loadShop();
        if (s.sideBetActive || s.shards - (shop.spent || 0) < 1) return;
        s.shards -= 1;
        s.sideBetActive = true;
        saveState(s);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.click();
        renderSheet();
      });

      // Proof ring hold
      const ringBtn = sheet.querySelector('#v9-hold-ring');
      const ringArc = sheet.querySelector('#v9-ring-arc');
      const hint = sheet.querySelector('#v9-hold-hint');
      if (ringBtn && !ringBtn.disabled && ringArc) {
        const circ = 2 * Math.PI * 48;
        const stop = () => { if (holdTimer) { clearInterval(holdTimer); holdTimer = null; } ringArc.style.strokeDashoffset = String(circ); };
        const start = () => {
          const note = (sheet.querySelector('#v9-proof-note')?.value || '').trim();
          if (note.split(/\s+/).filter(Boolean).length < 3) {
            if (hint) hint.textContent = 'Add a 3-word proof note first.';
            return;
          }
          const t0 = Date.now();
          stop();
          holdTimer = setInterval(() => {
            const pct = Math.min(100, ((Date.now() - t0) / HOLD_MS) * 100);
            ringArc.style.strokeDashoffset = String(circ * (1 - pct / 100));
            if (Date.now() - lastTick > 190 && window.ADAPT_V6_AUDIO) { lastTick = Date.now(); window.ADAPT_V6_AUDIO.chargeTick(pct); }
            if (pct >= 100) {
              stop();
              const s = loadState();
              const mult = s.comebackActive ? 2 : 1;
              const sideWin = s.sideBetActive ? 2 : 0;
              s.verifiedXp += 35 * mult;
              s.shards += (1 * mult) + sideWin;
              s.verifiedCount += 1;
              s.dailyVerified += 1;
              s.arcDay = Math.min(30, s.arcDay + (s.dailyVerified === 1 ? 1 : 0));
              s.lastVerifyAt = Date.now();
              s.comebackActive = false;
              s.sideBetActive = false;
              damageBoss(s, 25);
              saveState(s);
              if (navigator.vibrate) navigator.vibrate([25, 35, 55]);
              if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.levelUp();
              if (window.ADAPT_V6_MOTION) window.ADAPT_V6_MOTION.triggerSigilBurst();
              renderSheet();
            }
          }, 30);
        };
        ringBtn.addEventListener('pointerdown', start);
        ringBtn.addEventListener('pointerup', stop);
        ringBtn.addEventListener('pointerleave', stop);
        ringBtn.addEventListener('pointercancel', stop);
      }

      // Coach controls
      sheet.querySelector('#v9-gen-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = sheet.querySelector('#v9-gen-input')?.value || '';
        const s = loadState();
        s.generatedQuests = generateSubQuests(val);
        if (s.generatedQuests[0]) s.activePiece = s.generatedQuests[0].title;
        saveState(s);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.snap();
        renderSheet();
      });
      sheet.querySelectorAll('[data-v9-tone]').forEach((b) => b.addEventListener('click', () => {
        const s = loadState(); s.tone = b.dataset.v9Tone; saveState(s); renderSheet();
      }));
      sheet.querySelectorAll('[data-v9-reason]').forEach((b) => b.addEventListener('click', () => {
        const s = loadState(); const r = b.dataset.v9Reason;
        s.reasons[r] = (s.reasons[r] || 0) + 1;
        s.lastAdvice = STRATEGIES[s.tone][r] || '';
        saveState(s);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.snap();
        renderSheet();
      }));
      sheet.querySelector('#v9-save-letter')?.addEventListener('click', () => {
        const s = loadState();
        s.futureLetter = (sheet.querySelector('#v9-letter-input')?.value || '').trim();
        saveState(s);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.snap();
        renderSheet();
      });

      // Brain Explorer controls
      sheet.querySelectorAll('[data-v9-lobe]').forEach((el) => el.addEventListener('click', () => {
        const s = loadState();
        s.brainLobe = el.dataset.v9Lobe;
        s.brainScenario = '';
        saveState(s);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.snap();
        renderSheet();
      }));
      sheet.querySelectorAll('[data-v9-scen]').forEach((el) => el.addEventListener('click', () => {
        const s = loadState();
        const nextSc = el.dataset.v9Scen;
        s.brainScenario = s.brainScenario === nextSc ? '' : nextSc;
        if (s.brainScenario && window.ADAPT_V9_BRAIN) {
          const found = window.ADAPT_V9_BRAIN.SCENARIOS.find((x) => x.id === s.brainScenario);
          if (found && found.active[0]) s.brainLobe = found.active[0];
        }
        saveState(s);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.snap();
        renderSheet();
      }));
      sheet.querySelectorAll('[data-v9-brain-go]').forEach((el) => el.addEventListener('click', () => {
        const target = el.dataset.v9BrainGo;
        if (target === 'reset') {
          closeSheet();
          resetEl.classList.remove('hidden');
        } else {
          activeTab = target;
          if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.click();
          renderSheet();
        }
      }));

      // Boss controls
      sheet.querySelector('#v9-boss-hit')?.addEventListener('click', () => {
        const s = loadState();
        const res = damageBoss(s, 20);
        saveState(s);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO[res.defeated ? 'levelUp' : 'snap']();
        if (window.ADAPT_V6_MOTION) window.ADAPT_V6_MOTION.triggerSigilBurst();
        renderSheet();
      });
      sheet.querySelector('#v9-boss-switch')?.addEventListener('click', () => {
        const s = loadState();
        const idx = BOSSES.findIndex((b) => b.id === s.bossId);
        s.bossId = BOSSES[(idx + 1) % BOSSES.length].id;
        s.bossHp = 100;
        saveState(s); renderSheet();
      });

      // Arena & customization controls
      sheet.querySelectorAll('[data-v9-arena]').forEach((b) => b.addEventListener('click', () => {
        const s = loadState(); s.arena = b.dataset.v9Arena; saveState(s); applyVisualPrefs(s); renderSheet();
      }));
      sheet.querySelector('#v9-echo-toggle')?.addEventListener('click', () => {
        const s = loadState(); s.echoOn = !s.echoOn; saveState(s); applyVisualPrefs(s); renderSheet();
      });
      sheet.querySelectorAll('[data-v9-accent]').forEach((b) => b.addEventListener('click', () => {
        const s = loadState();
        const shop = loadShop();
        const ac = ACCENTS.find((x) => x.id === b.dataset.v9Accent);
        if (!ac) return;
        if (!s.unlockedAccents.includes(ac.id)) {
          if (s.shards - (shop.spent || 0) < ac.cost) return;
          shop.spent = (shop.spent || 0) + ac.cost;
          saveShop(shop);
          s.unlockedAccents.push(ac.id);
        }
        s.accent = ac.id;
        saveState(s); applyVisualPrefs(s);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.snap();
        renderSheet();
      }));
      sheet.querySelectorAll('[data-v9-title]').forEach((b) => b.addEventListener('click', () => {
        const s = loadState(); s.title = b.dataset.v9Title; saveState(s); renderSheet();
      }));
      sheet.querySelector('#v9-export-btn')?.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), adaptV9: loadState(), rewards: loadShop(), appStore: localStorage.getItem(STORE_KEY) }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `adapt-9-backup-${todayKey()}.json`; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      sheet.querySelector('#v9-sound-toggle')?.addEventListener('click', () => {
        if (!window.ADAPT_V6_AUDIO) return;
        window.ADAPT_V6_AUDIO.setMuted(!window.ADAPT_V6_AUDIO.isMuted());
        renderSheet();
      });

      // Rewards & Sound Mixer
      sheet.querySelector('#v9-capsule-btn')?.addEventListener('click', () => {
        const s = loadState();
        if (s.dailyVerified < 3 || s.capsuleClaimedDay === todayKey()) return;
        s.capsuleClaimedDay = todayKey();
        s.shards += 2;
        saveState(s);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.levelUp();
        if (window.ADAPT_V6_MOTION) window.ADAPT_V6_MOTION.triggerSigilBurst();
        renderSheet();
      });
      sheet.querySelectorAll('[data-v9-redeem]').forEach((b) => b.addEventListener('click', () => {
        const s = loadState(); const shop = loadShop();
        const item = shop.items.find((x) => x.id === b.dataset.v9Redeem);
        if (!item || s.shards - (shop.spent || 0) < item.cost) return;
        shop.spent = (shop.spent || 0) + item.cost; saveShop(shop);
        if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.snap();
        if (window.ADAPT_V6_MOTION) window.ADAPT_V6_MOTION.triggerSigilBurst();
        renderSheet();
      }));
      sheet.querySelector('#v9-shop-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = sheet.querySelector('#v9-shop-title').value.trim();
        const cost = Math.max(1, Math.floor(Number(sheet.querySelector('#v9-shop-cost').value) || 1));
        if (!title) return;
        const shop = loadShop(); shop.items.push({ id: 'r_' + Date.now(), title, cost }); saveShop(shop); renderSheet();
      });
      sheet.querySelectorAll('[data-v9-mix]').forEach((inp) => inp.addEventListener('input', () => {
        if (window.ADAPT_V9_MIXER) window.ADAPT_V9_MIXER.setChannel(inp.dataset.v9Mix, inp.value);
      }));
    }

    // Wire dock & global overlays
    dock.querySelectorAll('[data-v9-open]').forEach((b) => b.addEventListener('click', () => openSheet(b.dataset.v9Open)));
    backdrop.addEventListener('click', closeSheet);
    resetEl.querySelector('#v9-reset-close')?.addEventListener('click', () => resetEl.classList.add('hidden'));
    resetEl.querySelector('#v9-reset-win')?.addEventListener('click', () => {
      const s = loadState();
      damageBoss(s, 20);
      saveState(s);
      resetEl.classList.add('hidden');
      if (window.ADAPT_V6_AUDIO) window.ADAPT_V6_AUDIO.levelUp();
      if (window.ADAPT_V6_MOTION) window.ADAPT_V6_MOTION.triggerSigilBurst();
      openSheet('boss');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeSheet(); resetEl.classList.add('hidden'); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSheet('core'); }
    });

    document.body.appendChild(dock);
    document.body.appendChild(backdrop);
    document.body.appendChild(sheet);
    document.body.appendChild(resetEl);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
