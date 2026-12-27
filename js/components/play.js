/* ADAPT 4.0 — Play Hub: mini-games, Weekly Trial, Borrow-a-Skill, Playstyle quiz, Daily Spark.
 * Every reward is tied to a real action or a real skill. Nothing here punishes a missed day.
 */

import { getState, recordEvent, saveState } from '../store.js';
import { CATEGORY_MAP } from '../data/catalog.js';
import {
  PLAYSTYLES,
  PLAYSTYLE_QUIZ,
  TRIAL_THEMES,
  SPARKS,
  MONEY_SCENARIOS,
  BORROW_IDEAS,
  getChapter
} from '../data/play.js';
import { renderMosaicMiniHTML } from './mosaic.js';
import { escapeHtml, localDateISO, showToast, announceSR, iconSvg, uid, pluralize, formatShortDate } from '../utils.js';
import { getLevelInfo } from '../store.js';

const DAILY_XP_PLAYS = 3;

let view = 'hub';
let cleanup = null;

export function disposePlay() {
  if (cleanup) {
    try { cleanup(); } catch { /* ignore */ }
    cleanup = null;
  }
}

/* ---------- state helpers ---------- */
function ensurePlay(s = getState()) {
  if (!s.play || typeof s.play !== 'object') s.play = {};
  const p = s.play;
  if (!('playstyle' in p)) p.playstyle = null;
  if (!Array.isArray(p.borrowed)) p.borrowed = [];
  if (!p.plays || typeof p.plays !== 'object') p.plays = {};
  if (!('trial' in p)) p.trial = null;
  if (!p.sparks || typeof p.sparks !== 'object') p.sparks = {};
  return p;
}

function bump(stat, n = 1) {
  const s = getState();
  s.lifetimeStats[stat] = (s.lifetimeStats[stat] || 0) + n;
}

function playsLeft() {
  const p = ensurePlay();
  const used = p.plays[localDateISO()] || 0;
  return Math.max(0, DAILY_XP_PLAYS - used);
}

/* Award XP for a mini-game, with a gentle daily cap so it cannot be farmed. */
function awardPlay(gameId, xp, categoryId, hooks) {
  const s = getState();
  const p = ensurePlay(s);
  const today = localDateISO();
  const used = p.plays[today] || 0;
  bump('gamesPlayed');
  if (used >= DAILY_XP_PLAYS) {
    saveState();
    return { practice: true, xp: 0 };
  }
  p.plays[today] = used + 1;
  const res = recordEvent({
    dedupeKey: `play_${today}_${used + 1}`,
    type: `game_${gameId}`,
    xp,
    categoryId,
    meta: { game: gameId }
  });
  saveState();
  if (hooks && hooks.onReward) hooks.onReward(res);
  return { practice: false, xp: res.awarded ? res.xpDelta : 0, res };
}

function weekKey(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return localDateISO(d);
}

function getTrial() {
  const p = ensurePlay();
  const wk = weekKey();
  if (!p.trial || p.trial.weekKey !== wk) {
    const num = Math.floor(new Date(`${wk}T12:00:00`).getTime() / (7 * 86400000));
    p.trial = { weekKey: wk, themeId: TRIAL_THEMES[num % TRIAL_THEMES.length].id, done: [], rewarded: false };
  }
  return p.trial;
}

function trialTheme(t) {
  return TRIAL_THEMES.find((x) => x.id === t.themeId) || TRIAL_THEMES[0];
}

function daysLeftInWeek() {
  const day = (new Date().getDay() + 6) % 7;
  return 7 - day;
}

function sparkOfToday() {
  const d = localDateISO();
  let h = 0;
  for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SPARKS[h % SPARKS.length];
}

export function getShieldCount() {
  const s = getState();
  return typeof s.shields === 'number' ? s.shields : 1;
}

/* ---------- shared bits ---------- */
function backBar(title) {
  return `
    <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px;">
      <button type="button" class="btn btn-ghost btn-sm" id="play-back">← Play</button>
      <h1 style="font-size:1.4rem; margin:0;">${escapeHtml(title)}</h1>
    </div>`;
}

function setView(next, container, hooks) {
  disposePlay();
  view = next;
  renderPlayTab(container, hooks);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function wireBack(container, hooks) {
  container.querySelector('#play-back')?.addEventListener('click', () => setView('hub', container, hooks));
}

function xpNote() {
  const left = playsLeft();
  return left > 0
    ? `${pluralize(left, 'rewarded play')} left today`
    : 'Practice mode today (no XP). Rewards reset tomorrow.';
}

/* ---------- entry ---------- */
export function renderPlayTab(container, hooks = {}) {
  disposePlay();
  switch (view) {
    case 'focus': return renderFocusBoss(container, hooks);
    case 'breath': return renderBreath(container, hooks);
    case 'flash': return renderFlash(container, hooks);
    case 'money': return renderMoney(container, hooks);
    case 'borrow': return renderBorrow(container, hooks);
    case 'trial': return renderTrial(container, hooks);
    case 'quiz': return renderQuiz(container, hooks);
    default: return renderHub(container, hooks);
  }
}

export function resetPlayView() {
  view = 'hub';
}

/* ---------- hub ---------- */
function renderHub(container, hooks) {
  const s = getState();
  const p = ensurePlay(s);
  const info = getLevelInfo(s.xp);
  const chapter = getChapter(info.level);
  const style = p.playstyle ? PLAYSTYLES[p.playstyle] : null;
  const today = localDateISO();
  const sparkDone = Boolean(p.sparks[today]);
  const trial = getTrial();
  const theme = trialTheme(trial);
  const trialDone = trial.done.length;
  const borrowTrying = p.borrowed.filter((b) => b.status === 'trying').length;
  const shields = getShieldCount();

  container.innerHTML = `
    <div class="mosaic-head">
      <div>
        <div class="eyebrow" style="margin-bottom:4px;">Play</div>
        <h1 style="font-size:clamp(1.5rem,3vw,2.1rem); margin:0 0 4px;">Make growth feel like a game</h1>
        <p class="muted" style="margin:0; font-size:0.9rem;">Short games and challenges tied to real actions. No penalties for missed days. ${escapeHtml(xpNote())}.</p>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <span class="badge badge-success" title="A shield keeps your streak safe if you miss one day.">${iconSvg('shield', 12)} ${pluralize(shields, 'streak shield')}</span>
        ${style ? `<span class="badge" style="color:${style.color}; border-color:${style.color};">${escapeHtml(style.name)}</span>` : ''}
      </div>
    </div>

    <div class="card-subtle play-chapter" style="margin-top:14px;">
      <div class="eyebrow" style="margin-bottom:2px;">Your Story</div>
      <strong>${escapeHtml(chapter.title)}</strong>
      <p class="muted" style="margin:4px 0 0; font-size:0.86rem;">${escapeHtml(chapter.text)}</p>
    </div>

    <div class="play-grid" style="margin-top:16px;">
      <div class="card play-hero" data-go="mosaic" role="button" tabindex="0" aria-label="Open Face Mosaic">
        ${renderMosaicMiniHTML()}
        <div style="margin-top:10px;"><span class="btn btn-primary btn-sm">Open Face Mosaic →</span></div>
      </div>

      <div class="card">
        <div class="eyebrow" style="margin-bottom:2px;">Daily Spark · 2 minutes</div>
        <p style="margin:4px 0 10px; font-weight:500;">${escapeHtml(sparkOfToday())}</p>
        <button type="button" class="btn ${sparkDone ? 'btn-ghost' : 'btn-success'} btn-sm" id="spark-done" ${sparkDone ? 'disabled' : ''}>${sparkDone ? 'Done today ✓' : 'I did it (+5 XP)'}</button>
      </div>

      <div class="card play-card" data-go="trial" role="button" tabindex="0">
        <div class="eyebrow" style="margin-bottom:2px;">Weekly Trial · ${pluralize(daysLeftInWeek(), 'day')} left</div>
        <strong>${escapeHtml(theme.name)}</strong>
        <div class="muted" style="font-size:0.84rem; margin:4px 0 8px;">${trialDone} of ${theme.tasks.length} real-life actions done</div>
        <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${Math.round((trialDone / theme.tasks.length) * 100)}%;"></div></div>
      </div>

      <div class="card play-card" data-go="borrow" role="button" tabindex="0">
        <div class="eyebrow" style="margin-bottom:2px;">Borrow a Skill</div>
        <strong>Learn from someone you admire</strong>
        <div class="muted" style="font-size:0.84rem; margin-top:4px;">${borrowTrying ? `${pluralize(borrowTrying, 'skill')} in progress` : 'Pick one technique, try it, then report back.'}</div>
      </div>
    </div>

    <h2 style="font-size:1.15rem; margin:22px 0 10px;">Mini-games</h2>
    <div class="play-grid">
      ${[
        ['focus', 'target', 'Beat the Drift', 'Stay focused to wear down a distraction monster. Leave the app and it simply waits.', 'Mind'],
        ['breath', 'emotional', 'Calm Sync', 'Hold the glowing orb as it grows and let go as it shrinks. A minute of calm.', 'Emotional'],
        ['flash', 'bolt', 'Pattern Flash', 'Watch the lights, then repeat the pattern. Trains working memory.', 'Mind'],
        ['money', 'finances', 'Money Moves', 'Five quick money decisions with instant feedback.', 'Finances']
      ]
        .map(
          ([id, icon, title, desc, cat]) => `
        <div class="card play-card" data-go="${id}" role="button" tabindex="0" aria-label="Play ${title}">
          <div style="display:flex; gap:10px; align-items:center; margin-bottom:6px;">
            <span class="play-ico">${iconSvg(icon, 20)}</span>
            <strong>${title}</strong>
            <span class="badge badge-secondary" style="margin-left:auto;">${cat}</span>
          </div>
          <div class="muted" style="font-size:0.84rem;">${desc}</div>
        </div>`
        )
        .join('')}
    </div>

    <div class="play-grid" style="margin-top:16px;">
      <div class="card play-card" data-go="quiz" role="button" tabindex="0">
        <div class="eyebrow" style="margin-bottom:2px;">Playstyle</div>
        <strong>${style ? `You are ${escapeHtml(style.name)}` : 'Discover your playstyle'}</strong>
        <div class="muted" style="font-size:0.84rem; margin-top:4px;">${style ? escapeHtml(style.blurb) : 'A 5-question quiz that tells you how you grow best.'}</div>
      </div>
      <div class="card">
        <div class="eyebrow" style="margin-bottom:2px;">Grow with a friend</div>
        <strong>Invite a buddy to try a Mosaic</strong>
        <div class="muted" style="font-size:0.84rem; margin:4px 0 8px;">Share a friendly challenge. No leaderboard, no pressure.</div>
        <button type="button" class="btn btn-secondary btn-sm" id="buddy-share">Share an invite</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-go]').forEach((el) => {
    const go = () => {
      const t = el.dataset.go;
      if (t === 'mosaic') hooks.onNavigate && hooks.onNavigate('mosaic');
      else setView(t, container, hooks);
    };
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go();
      }
    });
  });

  container.querySelector('#spark-done')?.addEventListener('click', () => {
    const res = recordEvent({ dedupeKey: `spark_${today}`, type: 'daily_spark', xp: 5, categoryId: 'discipline' });
    p.sparks[today] = true;
    saveState();
    if (res.awarded && hooks.onReward) hooks.onReward(res);
    showToast('Spark complete. Small wins add up.', 'achievement');
    renderHub(container, hooks);
  });

  container.querySelector('#buddy-share')?.addEventListener('click', async () => {
    const text =
      'I am restoring my face one goal at a time with the ADAPT Face Mosaic. Want to build yours? Pick a few real goals and see if you can lock in every piece.';
    try {
      if (navigator.share) {
        await navigator.share({ title: 'ADAPT challenge', text });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('Invite copied. Paste it to a friend.', 'info');
    } catch {
      window.prompt('Copy this invite:', text);
    }
  });
}

/* ---------- Beat the Drift (focus boss) ---------- */
const FOCUS_XP = { 1: 3, 5: 8, 10: 15, 25: 35 };

function bossSVG() {
  return `<svg viewBox="0 0 120 120" width="150" height="150" aria-hidden="true">
    <defs><radialGradient id="bossg" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#8B5CF6"/><stop offset="1" stop-color="#312E81"/></radialGradient></defs>
    <path d="M60 10c24 0 44 18 44 42 0 18-8 28-8 40 0 8 6 12 6 16-8 0-12-4-18-4s-10 8-18 8-12-8-18-8-10 4-18 4c0-4 6-8 6-16 0-12-8-22-8-40C16 28 36 10 60 10z" fill="url(#bossg)" stroke="#A78BFA" stroke-width="2"/>
    <circle cx="44" cy="52" r="9" fill="#fff"/><circle cx="76" cy="52" r="9" fill="#fff"/>
    <circle class="boss-pupil" cx="46" cy="54" r="4" fill="#0B1020"/><circle class="boss-pupil" cx="78" cy="54" r="4" fill="#0B1020"/>
    <path d="M44 78q16 10 32 0" stroke="#0B1020" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`;
}

function renderFocusBoss(container, hooks) {
  container.innerHTML = `
    ${backBar('Beat the Drift')}
    <div class="card" id="boss-card">
      <p class="muted" style="margin-top:0;">The Drift feeds on distraction. Every minute you stay focused wears it down. If you leave the app, the fight pauses with no penalty.</p>
      <div id="boss-setup">
        <div class="label">Choose your fight length</div>
        <div class="chip-group" id="boss-lengths">
          ${[1, 5, 10, 25].map((m) => `<button type="button" class="chip ${m === 5 ? 'selected' : ''}" data-min="${m}" aria-pressed="${m === 5}">${m} min${m === 1 ? ' (quick try)' : ''}</button>`).join('')}
        </div>
        <p class="muted" style="font-size:0.8rem;">Reward: <strong id="boss-xp">${FOCUS_XP[5]} XP</strong>. ${escapeHtml(xpNote())}.</p>
        <button type="button" class="btn btn-primary" id="boss-start">Start the fight</button>
      </div>
      <div id="boss-fight" class="hidden" style="text-align:center;">
        <div class="boss-stage" id="boss-stage">${bossSVG()}</div>
        <div class="boss-hp" role="progressbar" aria-label="Drift health" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><div class="boss-hp-fill" id="boss-hp"></div></div>
        <div id="boss-time" class="focus-time" style="font-size:2rem; margin:10px 0 2px;">0:00</div>
        <div id="boss-msg" class="muted" style="min-height:1.4em;" role="status">Stay on this screen and keep working.</div>
        <button type="button" class="btn btn-ghost btn-sm" id="boss-quit" style="margin-top:10px;">End fight (no penalty)</button>
      </div>
      <div id="boss-win" class="hidden" style="text-align:center;"></div>
    </div>`;
  wireBack(container, hooks);

  let minutes = 5;
  container.querySelectorAll('#boss-lengths .chip').forEach((c) => {
    c.addEventListener('click', () => {
      minutes = Number(c.dataset.min);
      container.querySelectorAll('#boss-lengths .chip').forEach((x) => {
        x.classList.toggle('selected', x === c);
        x.setAttribute('aria-pressed', String(x === c));
      });
      container.querySelector('#boss-xp').textContent = `${FOCUS_XP[minutes]} XP`;
    });
  });

  container.querySelector('#boss-start').addEventListener('click', () => {
    const total = minutes * 60 * 1000;
    let focused = 0;
    let last = Date.now();
    container.querySelector('#boss-setup').classList.add('hidden');
    container.querySelector('#boss-fight').classList.remove('hidden');
    const hp = container.querySelector('#boss-hp');
    const timeEl = container.querySelector('#boss-time');
    const msg = container.querySelector('#boss-msg');
    const stage = container.querySelector('#boss-stage');
    const bar = container.querySelector('.boss-hp');
    let lastHit = 0;

    function fmt(ms) {
      const sec = Math.max(0, Math.ceil(ms / 1000));
      return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    }

    function tick() {
      const now = Date.now();
      const delta = now - last;
      last = now;
      const paused = document.hidden;
      if (!paused) focused += delta;
      const left = Math.max(0, total - focused);
      const pct = Math.round((left / total) * 100);
      hp.style.width = `${pct}%`;
      bar.setAttribute('aria-valuenow', String(pct));
      timeEl.textContent = fmt(left);
      msg.textContent = paused ? 'Paused while you were away. The Drift is waiting.' : 'Stay on this screen and keep working.';
      if (!paused && Math.floor(focused / 3000) !== lastHit) {
        lastHit = Math.floor(focused / 3000);
        stage.classList.remove('hit');
        void stage.offsetWidth;
        stage.classList.add('hit');
      }
      if (left <= 0) {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', onVis);
        win();
      }
    }

    function onVis() { last = Date.now(); }
    document.addEventListener('visibilitychange', onVis);
    const timer = setInterval(tick, 250);
    tick();
    cleanup = () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVis); };

    function win() {
      cleanup = null;
      const r = awardPlay('focus', FOCUS_XP[minutes], 'mind', hooks);
      container.querySelector('#boss-fight').classList.add('hidden');
      const w = container.querySelector('#boss-win');
      w.classList.remove('hidden');
      w.innerHTML = `
        <div style="font-size:2.4rem;">🏆</div>
        <h2 style="margin:6px 0;">The Drift is beaten!</h2>
        <p class="muted">You stayed with it for ${pluralize(minutes, 'minute')}. ${r.practice ? 'Practice mode today, no XP.' : `+${r.xp} XP`}</p>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="boss-again">Fight again</button>
          <button type="button" class="btn btn-secondary" id="boss-home">Back to Play</button>
        </div>`;
      w.querySelector('#boss-again').addEventListener('click', () => renderFocusBoss(container, hooks));
      w.querySelector('#boss-home').addEventListener('click', () => setView('hub', container, hooks));
      announceSR('The Drift is beaten');
    }

    container.querySelector('#boss-quit').addEventListener('click', () => {
      disposePlay();
      showToast('Fight ended. No penalty. Come back anytime.', 'info');
      renderFocusBoss(container, hooks);
    });
  });
}

/* ---------- Calm Sync (breathing game) ---------- */
function renderBreath(container, hooks) {
  const CYCLES = 5;
  const IN = 4000;
  const HOLD = 2000;
  const OUT = 6000;
  const CYCLE = IN + HOLD + OUT;
  container.innerHTML = `
    ${backBar('Calm Sync')}
    <div class="card" style="text-align:center;">
      <p class="muted" style="margin-top:0;">Press and hold the orb while it grows and holds. Let go as it shrinks. ${CYCLES} slow breaths, about a minute. You cannot fail.</p>
      <div class="breath-stage">
        <button type="button" class="breath-orb" id="breath-orb" aria-label="Hold while the orb grows, release while it shrinks">
          <span id="breath-label">Ready</span>
        </button>
      </div>
      <div class="xp-bar-track" style="max-width:320px; margin:12px auto;"><div class="xp-bar-fill" id="breath-prog" style="width:0%;"></div></div>
      <div id="breath-sync" class="muted" style="min-height:1.4em;" role="status"></div>
      <div id="breath-actions" style="margin-top:8px;">
        <button type="button" class="btn btn-primary" id="breath-start">Begin</button>
        <p class="muted" style="font-size:0.8rem; margin:8px 0 0;">Reward: 10 XP (+5 for strong sync). ${escapeHtml(xpNote())}.</p>
      </div>
    </div>`;
  wireBack(container, hooks);

  const orb = container.querySelector('#breath-orb');
  const label = container.querySelector('#breath-label');
  const prog = container.querySelector('#breath-prog');
  const syncEl = container.querySelector('#breath-sync');
  let pressed = false;
  const down = (e) => { e.preventDefault(); pressed = true; orb.classList.add('pressed'); };
  const up = () => { pressed = false; orb.classList.remove('pressed'); };
  orb.addEventListener('pointerdown', down);
  window.addEventListener('pointerup', up);
  orb.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pressed = true; orb.classList.add('pressed'); } });
  orb.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') up(); });

  container.querySelector('#breath-start').addEventListener('click', () => {
    container.querySelector('#breath-actions').classList.add('hidden');
    const t0 = Date.now();
    let samples = 0;
    let match = 0;
    const timer = setInterval(() => {
      const el = Date.now() - t0;
      if (el >= CYCLES * CYCLE) {
        clearInterval(timer);
        cleanup = null;
        window.removeEventListener('pointerup', up);
        finish();
        return;
      }
      const inCycle = el % CYCLE;
      let phase;
      let scale;
      if (inCycle < IN) { phase = 'Breathe in… hold the orb'; scale = 1 + 0.6 * (inCycle / IN); }
      else if (inCycle < IN + HOLD) { phase = 'Hold gently'; scale = 1.6; }
      else { phase = 'Breathe out… let go'; scale = 1.6 - 0.6 * ((inCycle - IN - HOLD) / OUT); }
      const wantPressed = inCycle < IN + HOLD;
      samples += 1;
      if (wantPressed === pressed) match += 1;
      orb.style.transform = `scale(${scale.toFixed(3)})`;
      label.textContent = phase;
      prog.style.width = `${Math.round((el / (CYCLES * CYCLE)) * 100)}%`;
      syncEl.textContent = `Sync ${Math.round((match / samples) * 100)}%`;
    }, 100);
    cleanup = () => { clearInterval(timer); window.removeEventListener('pointerup', up); };

    function finish() {
      const sync = samples ? Math.round((match / samples) * 100) : 0;
      const bonus = sync >= 70 ? 5 : 0;
      const r = awardPlay('breath', 10 + bonus, 'emotional', hooks);
      orb.style.transform = 'scale(1)';
      label.textContent = 'Done';
      prog.style.width = '100%';
      const wrap = container.querySelector('#breath-actions');
      wrap.classList.remove('hidden');
      wrap.innerHTML = `
        <h2 style="margin:8px 0 4px;">${sync >= 70 ? 'Beautifully in sync' : 'Nice and steady'}</h2>
        <p class="muted" style="margin:0 0 10px;">Sync ${sync}%. ${r.practice ? 'Practice mode today, no XP.' : `+${r.xp} XP`}</p>
        <button type="button" class="btn btn-primary" id="breath-again">Go again</button>`;
      wrap.querySelector('#breath-again').addEventListener('click', () => renderBreath(container, hooks));
      announceSR('Calm Sync complete');
    }
  });
}

/* ---------- Pattern Flash ---------- */
function renderFlash(container, hooks) {
  const COLORS = ['#00D4FF', '#F472B6', '#FBBF24', '#34D399'];
  const NAMES = ['Blue', 'Pink', 'Gold', 'Green'];
  container.innerHTML = `
    ${backBar('Pattern Flash')}
    <div class="card" style="text-align:center;">
      <p class="muted" style="margin-top:0;">Watch the pads light up, then tap them in the same order. Each round adds one more step. The game ends on a miss, and any score earns XP.</p>
      <div class="flash-grid" id="flash-grid">
        ${COLORS.map((c, i) => `<button type="button" class="flash-pad" data-pad="${i}" style="--pad:${c};" aria-label="${NAMES[i]} pad" disabled></button>`).join('')}
      </div>
      <div id="flash-status" style="margin:12px 0; min-height:1.4em; font-weight:600;" role="status">Press start.</div>
      <button type="button" class="btn btn-primary" id="flash-start">Start</button>
      <p class="muted" style="font-size:0.8rem; margin:8px 0 0;">Reward: up to 15 XP. ${escapeHtml(xpNote())}.</p>
    </div>`;
  wireBack(container, hooks);

  const pads = [...container.querySelectorAll('.flash-pad')];
  const status = container.querySelector('#flash-status');
  const startBtn = container.querySelector('#flash-start');
  let seq = [];
  let pos = 0;
  let accepting = false;
  let alive = true;
  const timeouts = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timeouts.push(t); return t; };
  cleanup = () => { alive = false; timeouts.forEach(clearTimeout); };

  function light(i, ms = 350) {
    pads[i].classList.add('lit');
    later(() => pads[i].classList.remove('lit'), ms);
  }

  function playSeq() {
    accepting = false;
    pads.forEach((p) => { p.disabled = true; });
    status.textContent = `Round ${seq.length}: watch…`;
    seq.forEach((v, k) => later(() => alive && light(v), 600 + k * 650));
    later(() => {
      if (!alive) return;
      accepting = true;
      pos = 0;
      pads.forEach((p) => { p.disabled = false; });
      status.textContent = 'Your turn';
    }, 600 + seq.length * 650);
  }

  function nextRound() {
    seq.push(Math.floor(Math.random() * 4));
    playSeq();
  }

  function end() {
    accepting = false;
    pads.forEach((p) => { p.disabled = true; });
    const rounds = Math.max(0, seq.length - 1);
    const xp = Math.min(15, 3 + rounds * 2);
    const r = awardPlay('flash', xp, 'mind', hooks);
    status.innerHTML = `Game over. You cleared <strong>${pluralize(rounds, 'round')}</strong>. ${r.practice ? 'Practice mode today, no XP.' : `+${r.xp} XP`}`;
    startBtn.textContent = 'Play again';
    startBtn.classList.remove('hidden');
  }

  pads.forEach((pad) => {
    pad.addEventListener('click', () => {
      if (!accepting) return;
      const i = Number(pad.dataset.pad);
      light(i, 200);
      if (i === seq[pos]) {
        pos += 1;
        if (pos >= seq.length) {
          accepting = false;
          if (seq.length >= 10) {
            status.textContent = 'Perfect memory!';
            seq.push(0);
            end();
          } else {
            status.textContent = 'Nice!';
            later(nextRound, 700);
          }
        }
      } else {
        end();
      }
    });
  });

  startBtn.addEventListener('click', () => {
    seq = [];
    startBtn.classList.add('hidden');
    nextRound();
  });
}

/* ---------- Money Moves ---------- */
function renderMoney(container, hooks) {
  const picks = [...MONEY_SCENARIOS].sort(() => Math.random() - 0.5).slice(0, 5);
  let idx = 0;
  let score = 0;
  container.innerHTML = `${backBar('Money Moves')}<div class="card" id="money-card"></div>`;
  wireBack(container, hooks);
  const card = container.querySelector('#money-card');

  function show() {
    if (idx >= picks.length) return done();
    const sc = picks[idx];
    const opts = [...sc.o].sort(() => Math.random() - 0.5);
    card.innerHTML = `
      <div class="muted" style="font-size:0.8rem;">Decision ${idx + 1} of ${picks.length} · Score ${score}</div>
      <h2 style="font-size:1.15rem; margin:8px 0 14px;">${escapeHtml(sc.q)}</h2>
      <div style="display:flex; flex-direction:column; gap:8px;" id="money-opts">
        ${opts.map((o, i) => `<button type="button" class="btn btn-secondary" data-opt="${i}" style="justify-content:flex-start; text-align:left;">${escapeHtml(o.t)}</button>`).join('')}
      </div>
      <div id="money-fb" style="margin-top:12px;" role="status"></div>`;
    card.querySelectorAll('[data-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const o = opts[Number(b.dataset.opt)];
        score += o.sc;
        card.querySelectorAll('[data-opt]').forEach((x) => { x.disabled = true; });
        b.classList.add(o.sc === 2 ? 'btn-success' : o.sc === 1 ? 'btn-primary' : 'btn-danger');
        const fb = card.querySelector('#money-fb');
        fb.innerHTML = `
          <div class="card-subtle"><strong>${o.sc === 2 ? 'Strong move' : o.sc === 1 ? 'Decent move' : 'Risky move'}.</strong> ${escapeHtml(o.fb)}</div>
          <button type="button" class="btn btn-primary btn-sm" id="money-next" style="margin-top:10px;">${idx + 1 >= picks.length ? 'See result' : 'Next'}</button>`;
        fb.querySelector('#money-next').addEventListener('click', () => { idx += 1; show(); });
        fb.querySelector('#money-next').focus();
      });
    });
  }

  function done() {
    const max = picks.length * 2;
    const xp = 6 + score;
    const r = awardPlay('money', xp, 'finances', hooks);
    card.innerHTML = `
      <div style="text-align:center;">
        <h2 style="margin:0 0 6px;">${score >= max - 2 ? 'Money pro!' : score >= max / 2 ? 'Solid instincts' : 'Good practice'}</h2>
        <p class="muted">You scored ${score} out of ${max}. ${r.practice ? 'Practice mode today, no XP.' : `+${r.xp} XP`}</p>
        <p class="muted" style="font-size:0.8rem;">These are general habits, not personal financial advice.</p>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="money-again">Play again</button>
          <button type="button" class="btn btn-secondary" id="money-home">Back to Play</button>
        </div>
      </div>`;
    card.querySelector('#money-again').addEventListener('click', () => renderMoney(container, hooks));
    card.querySelector('#money-home').addEventListener('click', () => setView('hub', container, hooks));
  }
  show();
}

/* ---------- Borrow a Skill ---------- */
function renderBorrow(container, hooks) {
  const s = getState();
  const p = ensurePlay(s);
  const trying = p.borrowed.filter((b) => b.status === 'trying');
  const done = p.borrowed.filter((b) => b.status === 'done');
  const idea = BORROW_IDEAS[Math.floor(Math.random() * BORROW_IDEAS.length)];

  container.innerHTML = `
    ${backBar('Borrow a Skill')}
    <div class="card">
      <p class="muted" style="margin-top:0;">The fastest way to grow is to learn from people who already do something well. Pick one technique, try it, then report back. If it works, make it your own signature skill.</p>
      <form id="borrow-form" style="display:flex; flex-direction:column; gap:10px;">
        <label class="label">Whose skill? <span class="muted">(a person, book, coach, or video)</span>
          <input class="input" name="who" maxlength="60" required placeholder="e.g. My older cousin who studies every morning" />
        </label>
        <label class="label">What exactly do they do?
          <input class="input" name="skill" maxlength="100" required placeholder="e.g. Writes tomorrow's plan before bed" />
        </label>
        <label class="label">How will you try it this week?
          <textarea class="textarea" name="plan" maxlength="200" required rows="2" placeholder="e.g. Write 3 tasks for tomorrow every night for 4 nights"></textarea>
        </label>
        <div class="muted" style="font-size:0.8rem;">Idea: ${escapeHtml(idea)}</div>
        <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start;">Borrow it (+20 XP)</button>
      </form>
    </div>

    ${trying.length ? `
    <h2 style="font-size:1.1rem; margin:20px 0 10px;">Trying now</h2>
    <div style="display:flex; flex-direction:column; gap:10px;">
      ${trying.map((b) => `
        <div class="card">
          <strong>${escapeHtml(b.skill)}</strong>
          <div class="muted" style="font-size:0.82rem;">From ${escapeHtml(b.who)} · started ${escapeHtml(formatShortDate(b.createdAt.slice(0, 10)))}</div>
          <div style="font-size:0.88rem; margin:6px 0 10px;">Plan: ${escapeHtml(b.plan)}</div>
          <form data-report="${b.id}" style="display:flex; flex-direction:column; gap:8px;">
            <label class="label">How well did it work for you?
              <select class="select" name="rating"><option value="5">5 · It stuck</option><option value="4">4 · Mostly worked</option><option value="3" selected>3 · Mixed</option><option value="2">2 · Not much</option><option value="1">1 · Did not work</option></select>
            </label>
            <label class="label">What did you learn?
              <input class="input" name="note" maxlength="120" required placeholder="One sentence" />
            </label>
            <label class="label">Name your version <span class="muted">(optional signature skill)</span>
              <input class="input" name="sig" maxlength="40" placeholder="e.g. Night Planner" />
            </label>
            <button type="submit" class="btn btn-success btn-sm" style="align-self:flex-start;">Report back (+30 XP)</button>
          </form>
        </div>`).join('')}
    </div>` : ''}

    ${done.length ? `
    <h2 style="font-size:1.1rem; margin:20px 0 10px;">Skills you have tested</h2>
    <div style="display:flex; flex-direction:column; gap:8px;">
      ${done.map((b) => `
        <div class="card-subtle">
          <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <strong>${b.signature ? `★ ${escapeHtml(b.signature)}` : escapeHtml(b.skill)}</strong>
            <span class="badge ${b.rating >= 4 ? 'badge-success' : 'badge-secondary'}">${b.rating}/5</span>
          </div>
          <div class="muted" style="font-size:0.82rem;">${escapeHtml(b.skill)} · from ${escapeHtml(b.who)}</div>
          <div style="font-size:0.86rem; margin-top:4px;">${escapeHtml(b.note || '')}</div>
        </div>`).join('')}
    </div>` : ''}
  `;
  wireBack(container, hooks);

  container.querySelector('#borrow-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const item = {
      id: uid('bor'),
      who: String(f.get('who') || '').trim(),
      skill: String(f.get('skill') || '').trim(),
      plan: String(f.get('plan') || '').trim(),
      status: 'trying',
      createdAt: new Date().toISOString(),
      rating: null,
      note: '',
      signature: ''
    };
    if (!item.who || !item.skill || !item.plan) return;
    p.borrowed.push(item);
    bump('borrowsLogged');
    const res = recordEvent({ dedupeKey: `borrow_${item.id}`, type: 'borrow_skill', xp: 20, categoryId: 'mind' });
    saveState();
    if (res.awarded && hooks.onReward) hooks.onReward(res);
    showToast('Skill borrowed. Try it this week, then report back.', 'achievement');
    renderBorrow(container, hooks);
  });

  container.querySelectorAll('[data-report]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const b = p.borrowed.find((x) => x.id === form.dataset.report);
      if (!b || b.status === 'done') return;
      const f = new FormData(form);
      b.rating = Number(f.get('rating')) || 3;
      b.note = String(f.get('note') || '').trim();
      b.signature = String(f.get('sig') || '').trim();
      b.status = 'done';
      b.doneAt = new Date().toISOString();
      const res = recordEvent({ dedupeKey: `borrow_rep_${b.id}`, type: 'borrow_report', xp: 30, categoryId: 'mind' });
      saveState();
      if (res.awarded && hooks.onReward) hooks.onReward(res);
      showToast(b.signature && b.rating >= 4 ? `Signature skill unlocked: ${b.signature}` : 'Reflection saved. Great experiment.', 'achievement');
      renderBorrow(container, hooks);
    });
  });
}

/* ---------- Weekly Trial ---------- */
function renderTrial(container, hooks) {
  const trial = getTrial();
  const theme = trialTheme(trial);
  const doneCount = trial.done.length;
  const allDone = doneCount >= theme.tasks.length;
  saveState();

  container.innerHTML = `
    ${backBar('Weekly Trial')}
    <div class="card">
      <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; align-items:center;">
        <div>
          <div class="eyebrow" style="margin-bottom:2px;">This week · ${pluralize(daysLeftInWeek(), 'day')} left</div>
          <h2 style="margin:0; font-size:1.4rem;">${escapeHtml(theme.name)}</h2>
        </div>
        <span class="badge ${allDone ? 'badge-success' : 'badge-achievement'}">${doneCount} / ${theme.tasks.length}</span>
      </div>
      <p class="muted" style="font-size:0.9rem;">${escapeHtml(theme.story)} There is no penalty if the week ends early. A new Trial starts every Monday.</p>
      <div class="xp-bar-track" style="margin-bottom:12px;"><div class="xp-bar-fill" style="width:${Math.round((doneCount / theme.tasks.length) * 100)}%;"></div></div>
      <ul class="mosaic-goals">
        ${theme.tasks.map((t) => {
          const done = trial.done.includes(t.id);
          const cat = CATEGORY_MAP[t.category];
          return `<li class="mosaic-goal ${done ? 'is-done' : ''}">
            <span class="mosaic-goal-num">${done ? iconSvg('check', 13) : ''}</span>
            <div class="mosaic-goal-body"><div class="mosaic-goal-text">${escapeHtml(t.title)}</div>
            <div class="muted" style="font-size:0.74rem;">${cat ? escapeHtml(cat.name) : ''} · +${t.xp} XP</div></div>
            ${done ? '' : `<div class="mosaic-goal-actions"><button type="button" class="btn btn-success btn-sm" data-trial="${t.id}">Done</button></div>`}
          </li>`;
        }).join('')}
      </ul>
      ${allDone ? `<div class="card-subtle" style="margin-top:12px; border-color:var(--achievement);"><strong>Trial cleared!</strong> You earned the ${escapeHtml(theme.name)} trophy${trial.rewarded ? '' : ''}.</div>` : ''}
    </div>`;
  wireBack(container, hooks);

  container.querySelectorAll('[data-trial]').forEach((b) => {
    b.addEventListener('click', () => {
      const t = theme.tasks.find((x) => x.id === b.dataset.trial);
      if (!t || trial.done.includes(t.id)) return;
      trial.done.push(t.id);
      const res = recordEvent({ dedupeKey: `trial_${trial.weekKey}_${t.id}`, type: 'trial_task', xp: t.xp, categoryId: t.category });
      if (res.awarded && hooks.onReward) hooks.onReward(res);
      if (trial.done.length >= theme.tasks.length && !trial.rewarded) {
        trial.rewarded = true;
        bump('trialsCleared');
        const fin = recordEvent({ dedupeKey: `trial_clear_${trial.weekKey}`, type: 'trial_clear', xp: 40, categoryId: null });
        if (fin.awarded && hooks.onReward) hooks.onReward(fin);
        showToast(`Trial cleared: ${theme.name}! +40 bonus XP`, 'achievement');
      } else {
        showToast(`Action logged · +${t.xp} XP`, 'achievement');
      }
      saveState();
      renderTrial(container, hooks);
    });
  });
}

/* ---------- Playstyle quiz ---------- */
function renderQuiz(container, hooks) {
  const s = getState();
  const p = ensurePlay(s);
  let i = 0;
  const tally = { planner: 0, sprinter: 0, builder: 0, explorer: 0 };
  container.innerHTML = `${backBar('Find your playstyle')}<div class="card" id="quiz-card"></div>`;
  wireBack(container, hooks);
  const card = container.querySelector('#quiz-card');

  function result() {
    const best = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0];
    const st = PLAYSTYLES[best];
    const first = !p.playstyle;
    p.playstyle = best;
    saveState();
    if (first) {
      const res = recordEvent({ dedupeKey: 'playstyle_quiz', type: 'quiz', xp: 10, categoryId: 'purpose' });
      if (res.awarded && hooks.onReward) hooks.onReward(res);
    }
    card.innerHTML = `
      <div style="text-align:center;">
        <div class="eyebrow">Your playstyle</div>
        <h2 style="font-size:1.8rem; margin:4px 0; color:${st.color};">${escapeHtml(st.name)}</h2>
        <p>${escapeHtml(st.blurb)}</p>
      </div>
      <div class="card-subtle" style="margin:10px 0;"><strong>Growth tip.</strong> ${escapeHtml(st.tip)}</div>
      <div class="card-subtle"><strong>For your Face Mosaic.</strong> ${escapeHtml(st.mosaicStyle)}</div>
      <div style="display:flex; gap:8px; margin-top:14px; flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" id="quiz-mosaic">Build my Mosaic</button>
        <button type="button" class="btn btn-ghost" id="quiz-again">Retake quiz</button>
      </div>`;
    card.querySelector('#quiz-mosaic').addEventListener('click', () => hooks.onNavigate && hooks.onNavigate('mosaic'));
    card.querySelector('#quiz-again').addEventListener('click', () => renderQuiz(container, hooks));
  }

  function show() {
    const q = PLAYSTYLE_QUIZ[i];
    card.innerHTML = `
      <div class="muted" style="font-size:0.8rem;">Question ${i + 1} of ${PLAYSTYLE_QUIZ.length}</div>
      <div class="xp-bar-track" style="margin:6px 0 12px;"><div class="xp-bar-fill" style="width:${Math.round((i / PLAYSTYLE_QUIZ.length) * 100)}%;"></div></div>
      <h2 style="font-size:1.15rem; margin:0 0 12px;">${escapeHtml(q.q)}</h2>
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${q.options.map((o, k) => `<button type="button" class="btn btn-secondary" data-q="${k}" style="justify-content:flex-start; text-align:left;">${escapeHtml(o.t)}</button>`).join('')}
      </div>`;
    card.querySelectorAll('[data-q]').forEach((b) => {
      b.addEventListener('click', () => {
        tally[q.options[Number(b.dataset.q)].s] += 1;
        i += 1;
        if (i >= PLAYSTYLE_QUIZ.length) result();
        else show();
      });
    });
  }
  show();
}

/* ---------- Home strip ---------- */
export function injectHomePlayStrip(container, hooks) {
  const s = getState();
  const p = ensurePlay(s);
  const today = localDateISO();
  const trial = getTrial();
  const theme = trialTheme(trial);
  const sparkDone = Boolean(p.sparks[today]);
  const strip = document.createElement('div');
  strip.className = 'home-play-strip';
  strip.innerHTML = `
    <div class="card play-hero" data-hp="mosaic" role="button" tabindex="0" aria-label="Open Face Mosaic">${renderMosaicMiniHTML()}</div>
    <div class="card play-card" data-hp="play" role="button" tabindex="0" aria-label="Open Play hub">
      <div class="eyebrow" style="margin-bottom:2px;">Play</div>
      <strong>${sparkDone ? 'Daily Spark done ✓' : 'Daily Spark is ready'}</strong>
      <div class="muted" style="font-size:0.8rem; margin-top:2px;">Weekly Trial: ${escapeHtml(theme.name)} (${trial.done.length}/${theme.tasks.length}) · ${pluralize(getShieldCount(), 'shield')}</div>
    </div>`;
  strip.querySelectorAll('[data-hp]').forEach((el) => {
    const go = () => hooks.onNavigate && hooks.onNavigate(el.dataset.hp);
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  const anchor = container.querySelector('.low-energy-banner') || container.querySelector('.split-wide');
  if (anchor) anchor.after(strip);
  else container.prepend(strip);
}
