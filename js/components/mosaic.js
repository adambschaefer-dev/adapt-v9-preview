/* ADAPT 8.0 — Face Mosaic
 * Take a photo, slice it into pieces, attach one real-life goal to each piece.
 * Completing a goal locks its piece back in until your face is fully restored.
 * Finish a puzzle to unlock a bigger one at the next level.
 *
 * Privacy: photos stay on this device (localStorage). Nothing is uploaded.
 */

import { getState, recordEvent, saveState, isDemoMode } from '../store.js';
import { CATEGORY_LIST, CATEGORY_MAP } from '../data/catalog.js';
import { getMosaicLevel, MOSAIC_GOAL_SUGGESTIONS } from '../data/play.js';
import { escapeHtml, showToast, announceSR, iconSvg, uid, formatShortDate, localDateISO } from '../utils.js';

const KEY = 'adapt_mosaic_v1';
const OUT_SIZE = 640;
const THUMB_SIZE = 160;

let cache = null;
let demoData = null;
let stream = null;
let facing = 'user';
let draft = null;

/* ---------- storage ---------- */
function freshData() {
  return { version: 1, level: 1, active: null, completed: [] };
}

function readStorage() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshData();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) return freshData();
    return {
      version: 1,
      level: Number(parsed.level) || 1,
      active: parsed.active && Array.isArray(parsed.active.pieces) ? parsed.active : null,
      completed: Array.isArray(parsed.completed) ? parsed.completed : []
    };
  } catch {
    return freshData();
  }
}

function getData() {
  if (isDemoMode()) {
    if (!demoData) demoData = freshData();
    return demoData;
  }
  if (!cache) cache = readStorage();
  return cache;
}

function persist() {
  if (isDemoMode()) return true;
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
    return true;
  } catch {
    showToast('Storage is full. Free some space, then try again.', 'error');
    return false;
  }
}

export function getMosaicSummary() {
  const d = getData();
  const p = d.active;
  return {
    level: d.level,
    completedCount: d.completed.length,
    active: p
      ? {
          level: p.level,
          done: p.pieces.filter((x) => x.done).length,
          total: p.pieces.length,
          complete: Boolean(p.completedAt),
          image: p.image,
          pixel: p.pixel,
          cols: p.cols,
          rows: p.rows,
          pieces: p.pieces
        }
      : null
  };
}

export function clearMosaicData() {
  cache = freshData();
  demoData = null;
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

/**
 * Restore the next undone piece in the active Face Mosaic (e.g. after a Focus session).
 * Returns { pieceIndex, goal, done, total, complete } or null if no active undone piece.
 */
export function completeNextMosaicPiece(sourceLabel = 'Focus block') {
  const data = getData();
  const p = data.active;
  if (!p || p.completedAt) return null;
  const idx = p.pieces.findIndex((x) => !x.done);
  if (idx < 0) return null;
  const piece = p.pieces[idx];
  piece.done = true;
  piece.doneAt = new Date().toISOString();
  piece.completedVia = sourceLabel;
  const s = getState();
  s.lifetimeStats.puzzlePieces = (s.lifetimeStats.puzzlePieces || 0) + 1;
  const doneCount = p.pieces.filter((x) => x.done).length;
  const allDone = doneCount === p.pieces.length;
  recordEvent({
    dedupeKey: `mosaic_piece_${p.id}_${idx}`,
    type: 'mosaic_piece',
    xp: pieceXp(p.level),
    categoryId: piece.category || 'mind',
    meta: { level: p.level, via: sourceLabel }
  });
  if (allDone && !p.completedAt) {
    p.completedAt = new Date().toISOString();
    s.lifetimeStats.puzzlesCompleted = (s.lifetimeStats.puzzlesCompleted || 0) + 1;
    data.level = Math.max(data.level, p.level + 1);
    recordEvent({
      dedupeKey: `mosaic_done_${p.id}`,
      type: 'mosaic_complete',
      xp: bonusXp(p.level),
      categoryId: piece.category || 'mind',
      meta: { level: p.level }
    });
  }
  persist();
  saveState();
  return {
    pieceIndex: idx,
    goal: piece.goal || `Piece ${idx + 1}`,
    done: doneCount,
    total: p.pieces.length,
    complete: allDone
  };
}

/* ---------- camera ---------- */
export function stopCamera() {
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopCamera();
});

/* ---------- image helpers ---------- */
function drawToCanvas(src, maxSide) {
  const w = src.videoWidth || src.naturalWidth || src.width;
  const h = src.videoHeight || src.naturalHeight || src.height;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * scale));
  c.height = Math.max(1, Math.round(h * scale));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c;
}

async function loadFileAsCanvas(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const c = drawToCanvas(bmp, 1600);
      if (bmp.close) bmp.close();
      return c;
    } catch { /* fall through */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not read that image.'));
      i.src = url;
    });
    return drawToCanvas(img, 1600);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadDataUrlAsCanvas(url) {
  return new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(drawToCanvas(i, 1600));
    i.onerror = () => reject(new Error('Could not reload that photo.'));
    i.src = url;
  });
}

function cropToSquare(src, ctx, size, zoom, ox, oy) {
  const w = src.width;
  const h = src.height;
  const side = Math.min(w, h) / zoom;
  const sx = Math.max(0, Math.min(w - side, (w - side) / 2 + (ox * (w - side)) / 2));
  const sy = Math.max(0, Math.min(h - side, (h - side) / 2 + (oy * (h - side)) / 2));
  ctx.fillStyle = '#05080F';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(src, sx, sy, side, side, 0, 0, size, size);
}

function makePixelated(canvas, blocks = 12) {
  const small = document.createElement('canvas');
  small.width = blocks;
  small.height = blocks;
  small.getContext('2d').drawImage(canvas, 0, 0, blocks, blocks);
  const out = document.createElement('canvas');
  out.width = 320;
  out.height = 320;
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, 320, 320);
  return out.toDataURL('image/png');
}

/* ---------- helpers ---------- */
function bgPos(i, cols, rows) {
  const c = i % cols;
  const r = Math.floor(i / cols);
  const x = cols > 1 ? (c / (cols - 1)) * 100 : 0;
  const y = rows > 1 ? (r / (rows - 1)) * 100 : 0;
  return `${x}% ${y}%`;
}

function pieceXp(level) {
  return Math.min(40, 15 + (level - 1) * 5);
}

function bonusXp(level) {
  return 40 + level * 20;
}

function categoryOptions(selected) {
  return CATEGORY_LIST.map((c) => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('');
}

function pageHeader(data) {
  const lv = getMosaicLevel(data.active ? data.active.level : data.level);
  return `
    <div class="mosaic-head">
      <div>
        <div class="eyebrow" style="margin-bottom:4px;">Face Mosaic</div>
        <h1 style="font-size:clamp(1.5rem,3vw,2.1rem); margin:0 0 4px;">Restore your portrait, one goal at a time</h1>
        <p class="muted" style="margin:0; font-size:0.9rem;">Every goal you finish locks a piece of your face back into place. Complete the whole picture to unlock the next level.</p>
      </div>
      <div class="mosaic-level-pill" aria-label="Current mosaic level">
        <span>Level ${lv.level}</span>
        <strong>${escapeHtml(lv.name)}</strong>
      </div>
    </div>`;
}

function galleryHTML(data) {
  if (!data.completed.length) return '';
  return `
    <div class="card" data-gallery style="margin-top:18px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
        <h2 style="font-size:1.1rem; margin:0;">Your Gallery</h2>
        <span class="badge badge-achievement">${data.completed.length} restored</span>
      </div>
      <div class="mosaic-gallery">
        ${data.completed
          .slice()
          .reverse()
          .map(
            (g) => `
          <figure class="mosaic-gallery-item">
            <img src="${g.thumb}" alt="Restored portrait, level ${g.level}" width="96" height="96" />
            <figcaption>Level ${g.level} · ${escapeHtml(g.levelName || '')}<br /><span class="muted">${escapeHtml(formatShortDate(g.completedAt.slice(0, 10)))} · ${g.pieces} pieces</span></figcaption>
          </figure>`
          )
          .join('')}
      </div>
    </div>`;
}

function privacyNote() {
  return `<p class="muted" style="font-size:0.78rem; margin:8px 0 0;">${iconSvg('shield', 13)} Your photo stays on this device. It is never uploaded. You can delete it any time.</p>`;
}

/* ---------- entry ---------- */
export function renderMosaicTab(container, hooks = {}) {
  stopCamera();
  const data = getData();
  if (data.active) renderBoard(container, hooks, data);
  else renderSetup(container, hooks, data);
}

/* ---------- setup flow ---------- */
function newDraft(level, reuseUrl = null) {
  const lv = getMosaicLevel(level);
  return {
    level,
    cols: lv.cols,
    rows: lv.rows,
    source: null,
    zoom: 1,
    ox: 0,
    oy: 0,
    goals: Array(lv.cols * lv.rows).fill(''),
    cats: Array.from({ length: lv.cols * lv.rows }, (_, i) => CATEGORY_LIST[i % CATEGORY_LIST.length].id),
    reuseUrl
  };
}

function renderSetup(container, hooks, data, opts = {}) {
  if (!draft || draft.level !== data.level || opts.reset) {
    draft = newDraft(data.level, opts.reuseUrl || null);
  }
  const lv = getMosaicLevel(draft.level);
  const total = draft.cols * draft.rows;

  container.innerHTML = `
    ${pageHeader(data)}
    <div class="card mosaic-step" style="margin-top:16px;">
      <div class="mosaic-step-title"><span class="mosaic-step-num">1</span><h2>Take or choose your photo</h2></div>
      <p class="muted" style="font-size:0.86rem; margin:0 0 12px;">Use a clear, well-lit photo of your face. It will be sliced into <strong>${total} pieces</strong> (${draft.cols} × ${draft.rows}).</p>
      <div class="mosaic-photo-actions">
        <button type="button" class="btn btn-primary btn-sm" id="mz-live-btn">${iconSvg('user', 15)} Take a selfie</button>
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Phone camera app
          <input type="file" accept="image/*" capture="user" id="mz-capture-input" class="sr-only" />
        </label>
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">Upload a photo
          <input type="file" accept="image/*" id="mz-upload-input" class="sr-only" />
        </label>
      </div>
      <div id="mz-live" class="mosaic-live hidden">
        <video id="mz-video" playsinline autoplay muted></video>
        <div id="mz-countdown" class="mosaic-countdown hidden" aria-live="assertive"></div>
        <div class="mosaic-live-actions">
          <button type="button" class="btn btn-primary btn-sm" id="mz-shutter">Capture</button>
          <button type="button" class="btn btn-secondary btn-sm" id="mz-timer">3s timer</button>
          <button type="button" class="btn btn-ghost btn-sm" id="mz-flip">Flip camera</button>
          <button type="button" class="btn btn-ghost btn-sm" id="mz-live-cancel">Cancel</button>
        </div>
      </div>
      <div id="mz-adjust" class="mosaic-adjust ${draft.source ? '' : 'hidden'}">
        <canvas id="mz-preview" width="360" height="360" aria-label="Photo preview with puzzle grid"></canvas>
        <div class="mosaic-sliders">
          <label class="muted">Zoom<input type="range" id="mz-zoom" min="1" max="3" step="0.05" value="${draft.zoom}" /></label>
          <label class="muted">Left / Right<input type="range" id="mz-ox" min="-1" max="1" step="0.02" value="${draft.ox}" /></label>
          <label class="muted">Up / Down<input type="range" id="mz-oy" min="-1" max="1" step="0.02" value="${draft.oy}" /></label>
          <p class="muted" style="font-size:0.78rem; margin:0;">Center your face. The grid shows how it will be sliced.</p>
        </div>
      </div>
      <p id="mz-photo-status" class="muted" style="font-size:0.82rem; margin:10px 0 0;" role="status"></p>
      ${privacyNote()}
    </div>

    <div class="card mosaic-step" style="margin-top:16px;">
      <div class="mosaic-step-title"><span class="mosaic-step-num">2</span><h2>Give every piece a goal</h2></div>
      <p class="muted" style="font-size:0.86rem; margin:0 0 12px;">${escapeHtml(lv.hint)} Each goal should be something you can honestly finish.</p>
      <div class="mosaic-goal-list" id="mz-goals">
        ${draft.goals
          .map(
            (g, i) => `
          <div class="mosaic-goal-row">
            <span class="mosaic-goal-num" aria-hidden="true">${i + 1}</span>
            <input class="input" type="text" maxlength="80" id="mz-goal-${i}" data-goal-idx="${i}" placeholder="Goal for piece ${i + 1}" aria-label="Goal for piece ${i + 1}" value="${escapeHtml(g)}" />
            <select class="select" data-cat-idx="${i}" aria-label="Category for piece ${i + 1}">${categoryOptions(draft.cats[i])}</select>
          </div>`
          )
          .join('')}
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
        <button type="button" class="btn btn-secondary btn-sm" id="mz-suggest">${iconSvg('spark', 14)} Suggest goals for me</button>
        <button type="button" class="btn btn-ghost btn-sm" id="mz-clear">Clear goals</button>
      </div>
    </div>

    <div class="card-subtle" style="margin-top:16px; display:flex; gap:12px; align-items:center; justify-content:space-between; flex-wrap:wrap;">
      <div>
        <strong>Ready?</strong>
        <div class="muted" style="font-size:0.82rem;" id="mz-ready-note"></div>
      </div>
      <button type="button" class="btn btn-primary" id="mz-start" disabled>${iconSvg('puzzle', 16)} Start Level ${lv.level} Mosaic</button>
    </div>
    ${galleryHTML(data)}
  `;

  const $ = (sel) => container.querySelector(sel);
  const preview = $('#mz-preview');
  const status = $('#mz-photo-status');

  function drawPreview() {
    if (!draft.source) return;
    const ctx = preview.getContext('2d');
    cropToSquare(draft.source, ctx, preview.width, draft.zoom, draft.ox, draft.oy);
    ctx.strokeStyle = 'rgba(0,212,255,0.75)';
    ctx.lineWidth = 1.5;
    for (let c = 1; c < draft.cols; c++) {
      ctx.beginPath();
      ctx.moveTo((preview.width / draft.cols) * c, 0);
      ctx.lineTo((preview.width / draft.cols) * c, preview.height);
      ctx.stroke();
    }
    for (let r = 1; r < draft.rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, (preview.height / draft.rows) * r);
      ctx.lineTo(preview.width, (preview.height / draft.rows) * r);
      ctx.stroke();
    }
  }

  function updateReady() {
    const goalsOk = draft.goals.every((g) => g.trim().length >= 2);
    const missing = [];
    if (!draft.source) missing.push('add a photo');
    if (!goalsOk) missing.push(`fill all ${total} goals`);
    $('#mz-start').disabled = missing.length > 0;
    $('#mz-ready-note').textContent = missing.length ? `Next: ${missing.join(' and ')}.` : 'Everything is set. Your pieces start locked.';
  }

  function setSource(canvas, label) {
    draft.source = canvas;
    draft.zoom = 1;
    draft.ox = 0;
    draft.oy = 0;
    $('#mz-zoom').value = 1;
    $('#mz-ox').value = 0;
    $('#mz-oy').value = 0;
    $('#mz-adjust').classList.remove('hidden');
    status.textContent = label;
    drawPreview();
    updateReady();
  }

  async function handleFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      status.textContent = 'Loading photo…';
      const canvas = await loadFileAsCanvas(file);
      setSource(canvas, 'Photo loaded. Adjust it below.');
    } catch (err) {
      status.textContent = '';
      showToast(err.message || 'Could not load that photo.', 'error');
    } finally {
      input.value = '';
    }
  }

  $('#mz-capture-input').addEventListener('change', (e) => handleFile(e.target));
  $('#mz-upload-input').addEventListener('change', (e) => handleFile(e.target));

  /* live camera */
  const live = $('#mz-live');
  const video = $('#mz-video');

  async function startLive() {
    stopCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Camera is not available here. Try "Phone camera app" or "Upload a photo".', 'error');
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false
      });
      video.srcObject = stream;
      video.style.transform = facing === 'user' ? 'scaleX(-1)' : 'none';
      live.classList.remove('hidden');
      await video.play().catch(() => {});
      status.textContent = 'Camera on. Line up your face, then tap Capture.';
    } catch (err) {
      stopCamera();
      live.classList.add('hidden');
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      showToast(
        denied
          ? 'Camera permission was blocked. Allow it in your settings, or use "Phone camera app" / "Upload a photo".'
          : 'Could not start the camera. Try "Phone camera app" or "Upload a photo".',
        'error'
      );
    }
  }

  function captureFrame() {
    if (!stream || !video.videoWidth) {
      showToast('Camera is still starting. Try again in a second.', 'info');
      return;
    }
    const c = document.createElement('canvas');
    c.width = video.videoWidth;
    c.height = video.videoHeight;
    const ctx = c.getContext('2d');
    if (facing === 'user') {
      ctx.translate(c.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, c.width, c.height);
    stopCamera();
    live.classList.add('hidden');
    setSource(drawToCanvas(c, 1600), 'Photo captured. Adjust it below, or retake.');
    announceSR('Photo captured');
  }

  $('#mz-live-btn').addEventListener('click', startLive);
  $('#mz-shutter').addEventListener('click', captureFrame);
  $('#mz-live-cancel').addEventListener('click', () => {
    stopCamera();
    live.classList.add('hidden');
    status.textContent = '';
  });
  $('#mz-flip').addEventListener('click', () => {
    facing = facing === 'user' ? 'environment' : 'user';
    startLive();
  });
  $('#mz-timer').addEventListener('click', () => {
    const el = $('#mz-countdown');
    let n = 3;
    el.classList.remove('hidden');
    el.textContent = String(n);
    const t = setInterval(() => {
      n -= 1;
      if (!stream) {
        clearInterval(t);
        el.classList.add('hidden');
        return;
      }
      if (n <= 0) {
        clearInterval(t);
        el.classList.add('hidden');
        captureFrame();
      } else {
        el.textContent = String(n);
      }
    }, 1000);
  });

  ['zoom', 'ox', 'oy'].forEach((k) => {
    $(`#mz-${k}`).addEventListener('input', (e) => {
      draft[k] = Number(e.target.value);
      drawPreview();
    });
  });

  /* goals */
  container.querySelectorAll('[data-goal-idx]').forEach((inp) => {
    inp.addEventListener('input', () => {
      draft.goals[Number(inp.dataset.goalIdx)] = inp.value;
      updateReady();
    });
  });
  container.querySelectorAll('[data-cat-idx]').forEach((sel) => {
    sel.addEventListener('change', () => {
      draft.cats[Number(sel.dataset.catIdx)] = sel.value;
    });
  });

  $('#mz-suggest').addEventListener('click', () => {
    const used = new Set(draft.goals.map((g) => g.trim()).filter(Boolean));
    const pool = {};
    draft.goals.forEach((g, i) => {
      if (g.trim()) return;
      const cat = draft.cats[i];
      const list = (MOSAIC_GOAL_SUGGESTIONS[cat] || []).filter((x) => !used.has(x));
      const pick = list.length ? list[(pool[cat] = (pool[cat] || 0)) % list.length] : MOSAIC_GOAL_SUGGESTIONS.discipline[i % 3];
      pool[cat] = (pool[cat] || 0) + 1;
      draft.goals[i] = pick;
      used.add(pick);
      const inp = container.querySelector(`#mz-goal-${i}`);
      if (inp) inp.value = pick;
    });
    updateReady();
    showToast('Suggested goals added. Edit any of them to make them yours.', 'info');
  });

  $('#mz-clear').addEventListener('click', () => {
    draft.goals = draft.goals.map(() => '');
    container.querySelectorAll('[data-goal-idx]').forEach((i) => { i.value = ''; });
    updateReady();
  });

  $('#mz-start').addEventListener('click', () => {
    if (!draft.source) return;
    const out = document.createElement('canvas');
    out.width = OUT_SIZE;
    out.height = OUT_SIZE;
    cropToSquare(draft.source, out.getContext('2d'), OUT_SIZE, draft.zoom, draft.ox, draft.oy);
    const image = out.toDataURL('image/jpeg', 0.82);
    const pixel = makePixelated(out, 12);
    const d = getData();
    const puzzle = {
      id: uid('mz'),
      level: draft.level,
      cols: draft.cols,
      rows: draft.rows,
      image,
      pixel,
      createdAt: new Date().toISOString(),
      completedAt: null,
      pieces: draft.goals.map((g, i) => ({ goal: g.trim(), category: draft.cats[i], done: false, doneAt: null }))
    };
    d.active = puzzle;
    if (!persist()) {
      d.active = null;
      return;
    }
    stopCamera();
    draft = null;
    showToast('Mosaic started. Finish goals to bring your face back.', 'achievement');
    renderBoard(container, hooks, d);
  });

  if (draft.reuseUrl && !draft.source) {
    status.textContent = 'Loading your previous photo…';
    loadDataUrlAsCanvas(draft.reuseUrl)
      .then((c) => setSource(c, 'Using your previous photo. Take a new one if you like.'))
      .catch(() => { status.textContent = ''; });
  } else if (draft.source) {
    drawPreview();
  }
  updateReady();
}

/* ---------- active board ---------- */
function pieceHTML(p, i, selected, popIdx) {
  const pc = p.pieces[i];
  const cat = CATEGORY_MAP[pc.category];
  const classes = ['mosaic-piece', pc.done ? 'is-done' : 'is-locked'];
  if (selected === i) classes.push('is-selected');
  if (popIdx === i) classes.push('lock-in');
  return `<button type="button" class="${classes.join(' ')}" data-piece="${i}"
      style="background-position:${bgPos(i, p.cols, p.rows)};"
      aria-label="Piece ${i + 1}, ${pc.done ? 'restored' : 'locked'}: ${escapeHtml(pc.goal)}"
      aria-pressed="${selected === i}">
      <span class="mosaic-piece-num" ${cat ? `style="border-color:${cat.color};"` : ''}>${pc.done ? iconSvg('check', 12) : i + 1}</span>
      ${pc.done ? '' : `<span class="mosaic-piece-lock">${iconSvg('shield', 16)}</span>`}
    </button>`;
}

function renderBoard(container, hooks, data, opts = {}) {
  const p = data.active;
  const done = p.pieces.filter((x) => x.done).length;
  const total = p.pieces.length;
  const pct = Math.round((done / total) * 100);
  const complete = Boolean(p.completedAt);
  const lv = getMosaicLevel(p.level);
  let selected = typeof opts.selected === 'number' ? opts.selected : p.pieces.findIndex((x) => !x.done);
  if (selected < 0) selected = 0;
  const xp = pieceXp(p.level);

  container.innerHTML = `
    ${pageHeader(data)}
    <div class="mosaic-layout" style="margin-top:16px;">
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:8px;">
          <strong>${complete ? 'Portrait restored!' : `${done} of ${total} pieces restored`}</strong>
          <span class="badge ${complete ? 'badge-success' : 'badge-achievement'}">${pct}%</span>
        </div>
        <div class="xp-bar-track" style="margin-bottom:14px;"><div class="xp-bar-fill" style="width:${pct}%;"></div></div>
        <div class="mosaic-board-wrap">
          <div class="mosaic-board ${complete ? 'is-complete' : ''}" id="mz-board"
               style="grid-template-columns:repeat(${p.cols},1fr); grid-template-rows:repeat(${p.rows},1fr); background-size:100% 100%;"
               role="group" aria-label="Face mosaic, ${done} of ${total} pieces restored">
            ${p.pieces.map((_, i) => pieceHTML(p, i, complete ? -1 : selected, opts.pop)).join('')}
          </div>
        </div>
        ${complete ? `
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:14px;">
            <button type="button" class="btn btn-primary" id="mz-next">${iconSvg('puzzle', 16)} Start Level ${p.level + 1}</button>
            <button type="button" class="btn btn-ghost btn-sm" id="mz-undo-last">Undo last piece</button>
          </div>` : `
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:14px;">
            <button type="button" class="btn btn-ghost btn-sm" id="mz-undo-last" ${done ? '' : 'disabled'}>Undo last piece</button>
            <button type="button" class="btn btn-ghost btn-sm" id="mz-abandon">Start over</button>
          </div>`}
      </div>

      <div class="card">
        <h2 style="font-size:1.1rem; margin:0 0 4px;">${complete ? 'All goals complete' : 'Your goals'}</h2>
        <p class="muted" style="font-size:0.82rem; margin:0 0 10px;">${complete ? 'Every piece is locked in. Great work.' : `Finish a goal in real life, then tap “Done”. Each piece earns ${xp} XP.`}</p>
        <ul class="mosaic-goals" id="mz-goal-list">
          ${p.pieces
            .map((pc, i) => {
              const cat = CATEGORY_MAP[pc.category];
              return `<li class="mosaic-goal ${pc.done ? 'is-done' : ''} ${selected === i && !complete ? 'is-selected' : ''}" data-row="${i}">
                <span class="mosaic-goal-num">${pc.done ? iconSvg('check', 13) : i + 1}</span>
                <div class="mosaic-goal-body">
                  <div class="mosaic-goal-text">${escapeHtml(pc.goal)}</div>
                  <div class="muted" style="font-size:0.74rem;">${cat ? escapeHtml(cat.name) : ''}${pc.done ? ' · done' : ''}</div>
                </div>
                ${pc.done
                  ? ''
                  : `<div class="mosaic-goal-actions">
                      <button type="button" class="btn btn-ghost btn-sm" data-edit="${i}" aria-label="Edit goal ${i + 1}">Edit</button>
                      <button type="button" class="btn btn-success btn-sm" data-done="${i}" aria-label="Mark goal ${i + 1} done">Done</button>
                    </div>`}
              </li>`;
            })
            .join('')}
        </ul>
        <div class="card-subtle" style="margin-top:12px; font-size:0.8rem;">${escapeHtml(lv.hint)}</div>
      </div>
    </div>
    ${galleryHTML(data)}
    <div style="margin-top:14px;">
      <button type="button" class="btn btn-ghost btn-sm" id="mz-delete-all">Delete all Face Mosaic data and photos</button>
    </div>
  `;

  const board = container.querySelector('#mz-board');
  board.style.setProperty('--mz-img', `url("${p.image}")`);
  board.style.setProperty('--mz-pix', `url("${p.pixel}")`);
  board.style.setProperty('--cols', String(p.cols));
  board.style.setProperty('--rows', String(p.rows));

  container.querySelectorAll('[data-piece]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (complete) return;
      renderBoard(container, hooks, data, { selected: Number(btn.dataset.piece) });
    });
  });

  container.querySelectorAll('[data-done]').forEach((btn) => {
    btn.addEventListener('click', () => completePiece(container, hooks, data, Number(btn.dataset.done)));
  });

  container.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => editGoal(container, hooks, data, Number(btn.dataset.edit)));
  });

  container.querySelector('#mz-undo-last')?.addEventListener('click', () => {
    let last = -1;
    p.pieces.forEach((pc, i) => { if (pc.done && (last < 0 || pc.doneAt >= p.pieces[last].doneAt)) last = i; });
    if (last < 0) return;
    p.pieces[last].done = false;
    p.pieces[last].doneAt = null;
    if (p.completedAt) p.completedAt = null;
    persist();
    showToast('Piece unlocked again. No XP is taken back, and it cannot be earned twice.', 'info');
    renderBoard(container, hooks, data, { selected: last });
  });

  container.querySelector('#mz-abandon')?.addEventListener('click', () => {
    if (!window.confirm('Start over? This removes the current mosaic, its photo, and its goals. Completed gallery items stay.')) return;
    data.active = null;
    persist();
    draft = null;
    renderSetup(container, hooks, data, { reset: true });
  });

  container.querySelector('#mz-next')?.addEventListener('click', () => startNextLevel(container, hooks, data));

  container.querySelector('#mz-delete-all')?.addEventListener('click', () => {
    if (!window.confirm('Delete every Face Mosaic photo, goal, and gallery item from this device?')) return;
    clearMosaicData();
    draft = null;
    showToast('Face Mosaic data deleted.', 'info');
    renderMosaicTab(container, hooks);
  });
}

function startNextLevel(container, hooks, data) {
  const reuse = data.active ? data.active.image : null;
  data.active = null;
  persist();
  draft = null;
  renderSetup(container, hooks, data, { reset: true, reuseUrl: reuse });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function editGoal(container, hooks, data, idx) {
  const p = data.active;
  const next = window.prompt('Edit this goal:', p.pieces[idx].goal);
  if (next === null) return;
  const trimmed = next.trim();
  if (trimmed.length < 2) {
    showToast('A goal needs at least 2 characters.', 'error');
    return;
  }
  p.pieces[idx].goal = trimmed.slice(0, 80);
  persist();
  renderBoard(container, hooks, data, { selected: idx });
}

function completePiece(container, hooks, data, idx) {
  const p = data.active;
  const pc = p.pieces[idx];
  if (!pc || pc.done) return;
  const s = getState();
  const xp = pieceXp(p.level);
  pc.done = true;
  pc.doneAt = new Date().toISOString();
  s.lifetimeStats.puzzlePieces = (s.lifetimeStats.puzzlePieces || 0) + 1;

  const allDone = p.pieces.every((x) => x.done);
  const res = recordEvent({
    dedupeKey: `mosaic_${p.id}_${idx}`,
    type: 'mosaic_piece',
    xp,
    categoryId: pc.category,
    meta: { puzzle: p.id, piece: idx, level: p.level }
  });
  if (!res.awarded) {
    s.lifetimeStats.puzzlePieces = Math.max(0, (s.lifetimeStats.puzzlePieces || 1) - 1);
  }

  let finishRes = null;
  if (allDone && !p.completedAt) {
    p.completedAt = new Date().toISOString();
    s.lifetimeStats.puzzlesCompleted = (s.lifetimeStats.puzzlesCompleted || 0) + 1;
    finishRes = recordEvent({
      dedupeKey: `mosaic_done_${p.id}`,
      type: 'mosaic_complete',
      xp: bonusXp(p.level),
      categoryId: null,
      meta: { puzzle: p.id, level: p.level }
    });
    if (!finishRes.awarded) {
      s.lifetimeStats.puzzlesCompleted = Math.max(0, s.lifetimeStats.puzzlesCompleted - 1);
    }
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = THUMB_SIZE;
    thumbCanvas.height = THUMB_SIZE;
    const img = new Image();
    img.onload = () => {
      thumbCanvas.getContext('2d').drawImage(img, 0, 0, THUMB_SIZE, THUMB_SIZE);
      if (!data.completed.some((g) => g.id === p.id)) {
        data.completed.push({
          id: p.id,
          level: p.level,
          levelName: getMosaicLevel(p.level).name,
          pieces: p.pieces.length,
          completedAt: p.completedAt,
          thumb: thumbCanvas.toDataURL('image/jpeg', 0.7)
        });
        data.level = Math.max(data.level, p.level + 1);
        persist();
        if (container.isConnected) {
          const tmp = document.createElement('div');
          tmp.innerHTML = galleryHTML(data);
          const fresh = tmp.firstElementChild;
          const old = container.querySelector('[data-gallery]');
          if (fresh && old) old.replaceWith(fresh);
          else if (fresh) {
            const delBtn = container.querySelector('#mz-delete-all');
            if (delBtn && delBtn.parentElement) delBtn.parentElement.before(fresh);
          }
        }
      }
    };
    img.src = p.image;
    data.level = Math.max(data.level, p.level + 1);
  }

  persist();
  saveState();
  if (hooks.onReward) {
    if (res.awarded) hooks.onReward(res);
    if (finishRes && finishRes.awarded) hooks.onReward(finishRes);
  }
  showToast(
    allDone ? 'Your portrait is fully restored!' : `Piece ${idx + 1} locked in${res.awarded ? ` · +${res.xpDelta} XP` : ''}`,
    'achievement'
  );
  announceSR(allDone ? 'All pieces restored' : `Piece ${idx + 1} restored`);
  renderBoard(container, hooks, data, { pop: idx, selected: allDone ? -1 : p.pieces.findIndex((x) => !x.done) });
  if (allDone) openCompletionModal(container, hooks, data);
}

function openCompletionModal(container, hooks, data) {
  const p = data.active;
  const nextLv = getMosaicLevel(p.level + 1);
  const m = document.createElement('div');
  m.className = 'modal-backdrop';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.setAttribute('aria-label', 'Portrait restored');
  m.innerHTML = `
    <div class="modal-panel" style="text-align:center; max-width:440px;">
      <span class="badge badge-achievement" style="margin-bottom:10px;">LEVEL ${p.level} COMPLETE</span>
      <img src="${p.image}" alt="Your restored portrait" class="mosaic-reveal-img" />
      <h2 style="font-size:1.7rem; margin:12px 0 6px;">Portrait restored!</h2>
      <p class="muted" style="margin:0 0 6px;">You finished every goal. That face is back, and so is the person who earned it.</p>
      <p style="margin:0 0 14px; color:var(--accent); font-weight:600;">+${bonusXp(p.level)} bonus XP</p>
      <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" id="mz-m-next">Start Level ${nextLv.level}: ${escapeHtml(nextLv.name)}</button>
        <button type="button" class="btn btn-secondary" id="mz-m-later">Admire it first</button>
      </div>
      <p class="muted" style="font-size:0.78rem; margin:10px 0 0;">Level ${nextLv.level} has ${nextLv.cols * nextLv.rows} pieces.</p>
    </div>`;
  document.body.appendChild(m);
  m.querySelector('#mz-m-later').addEventListener('click', () => m.remove());
  m.querySelector('#mz-m-next').addEventListener('click', () => {
    m.remove();
    startNextLevel(container, hooks, data);
  });
  m.querySelector('#mz-m-next').focus();
}

/* Small summary card for Home and Play hub */
export function renderMosaicMiniHTML() {
  const sum = getMosaicSummary();
  if (!sum.active) {
    return `<div class="mosaic-mini">
      <div class="mosaic-mini-thumb mosaic-mini-empty">${iconSvg('puzzle', 26)}</div>
      <div>
        <strong>Face Mosaic</strong>
        <div class="muted" style="font-size:0.8rem;">${sum.completedCount ? `${sum.completedCount} restored. ` : ''}Turn your goals into a puzzle of your own face.</div>
      </div>
    </div>`;
  }
  const a = sum.active;
  const pct = Math.round((a.done / a.total) * 100);
  return `<div class="mosaic-mini">
    <div class="mosaic-mini-thumb" style="background-image:url('${a.complete ? a.image : a.pixel}');"></div>
    <div style="flex:1; min-width:0;">
      <strong>Face Mosaic · Level ${a.level}</strong>
      <div class="muted" style="font-size:0.8rem;">${a.complete ? 'Restored! Ready for the next level.' : `${a.done} of ${a.total} pieces restored`}</div>
      <div class="xp-bar-track" style="margin-top:6px;"><div class="xp-bar-fill" style="width:${pct}%;"></div></div>
    </div>
  </div>`;
}

export function mosaicTodayKey() {
  return localDateISO();
}
