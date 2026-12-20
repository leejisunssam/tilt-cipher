/* ════════════════════════════════════════════════════════════════════
   🔐 기울여 보기 암호 (Tilt Cipher) — app.js
   대탈출 '유전자 은행' 퍼즐과 같은 아나모픽 숫자 암호 생성기.

   원리
    ① 정면(평면)에서는 글자를 세로로 K배 늘려 그린다.
       → 가로획은 K배 두꺼운 검은 블록, 세로획은 가는 세로선이 된다.
    ② 화면/종이를 아래쪽 가장자리에서 눕혀 보면(눕히기 각도 t)
       세로가 cos(t)배로 압축되어 K·cos(t) ≈ 1 이 될 때 1:1 글자가 된다.
    ③ 2방향은 같은 정사각형에 90° 회전한 두 번째 레이어를 겹쳐 그린다.
       종이를 (시계/반시계) 90° 돌린 뒤 다시 눕혀 보면 두 번째 글씨가 읽힌다.
   외부 폰트·CDN·라이브러리 없음 — 5×7 기하학 벡터 획 폰트를 직접 그린다.
   ════════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  // ────────────────────────────── 상수 ──────────────────────────────
  const S = 2000;              // 암호 정사각형 내부 해상도(px)
  const EXPORT = 2400;         // PNG 내보내기 한 변(px) — 사방 200px 여백 포함
  const EXPORT_PAD = 200;
  const PAPER = '#ffffff';
  const INK = '#101010';
  const PAD_X = Math.round(S * 0.04);          // 좌우 여백 80px
  const KO_FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR","Noto Sans KR",sans-serif';

  const DIGIT_WORDS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];

  // ──────────────────── 직접 그린 5×7 기하학 벡터 획 폰트 ────────────────────
  // 글자 상자: 가로 5, 세로 7 (단위 칸). 획 두께 기본 1.
  //  R(x,y,w,h) = 직사각형 획,  L(x1,y1,x2,y2) = 대각선 획(두께 weight)
  const R = (x, y, w, h) => ({ t: 'r', x, y, w, h });
  const L = (x1, y1, x2, y2) => ({ t: 'l', x1, y1, x2, y2 });

  const GLYPHS = {
    Z: [R(0, 0, 5, 1), R(0, 6, 5, 1), L(4.2, 1.0, 0.8, 6.0)],
    E: [R(0, 0, 5, 1), R(0, 3, 5, 1), R(0, 6, 5, 1), R(0, 0, 1, 7)],
    R: [R(0, 0, 1, 7), R(0, 0, 5, 1), R(4, 0, 1, 4), R(0, 3, 5, 1), L(2.4, 3.9, 4.3, 6.5)],
    O: [R(0, 0, 5, 1), R(0, 6, 5, 1), R(0, 0, 1, 7), R(4, 0, 1, 7)],
    N: [R(0, 0, 1, 7), R(4, 0, 1, 7), L(0.75, 0.8, 4.25, 6.2)],
    T: [R(0, 0, 5, 1), R(2, 0, 1, 7)],
    W: [L(0.55, 0.4, 1.45, 6.8), L(1.45, 6.8, 2.5, 2.3), L(2.5, 2.3, 3.55, 6.8), L(3.55, 6.8, 4.45, 0.4)],
    H: [R(0, 0, 1, 7), R(4, 0, 1, 7), R(0, 3, 5, 1)],
    F: [R(0, 0, 5, 1), R(0, 3, 4, 1), R(0, 0, 1, 7)],
    I: [R(0, 0, 5, 1), R(2, 0, 1, 7), R(0, 6, 5, 1)],
    V: [L(0.6, 0.5, 2.35, 6.6), L(4.4, 0.5, 2.65, 6.6)],
    S: [R(0, 0, 5, 1), R(0, 0, 1, 4), R(0, 3, 5, 1), R(4, 3, 1, 4), R(0, 6, 5, 1)],
    X: [L(0.75, 0.75, 4.25, 6.25), L(4.25, 0.75, 0.75, 6.25)],
    G: [R(0, 0, 5, 1), R(0, 0, 1, 7), R(0, 6, 5, 1), R(4, 3, 1, 4), R(2, 3, 3, 1)],
    U: [R(0, 0, 1, 7), R(4, 0, 1, 7), R(0, 6, 5, 1)],
  };

  // ────────────────────────────── 상태 ──────────────────────────────
  const state = {
    mode: 'two',       // 'two' (2방향) | 'one' (1방향)
    digits1: '7553',
    digits2: '7932',
    spaces: true,      // 단어 사이 공백
    stretch: 8,        // 세로로 늘리는 비율 K (1:1 각도 = acos(1/K) ≈ 82.8°)
    weight: 1,         // 획 두께(칸 단위)
    grid: 1,           // 교란 격자 0 없음 / 1 보통 / 2 강함
    rotDir: 'cw',      // 종이를 돌리는 방향: 'cw' 시계 | 'ccw' 반시계
    hint: true,        // PNG·인쇄에 힌트 문구·화살표 포함
    tilt: 82.5,        // 눕히기 각도(0=정면, 88=거의 눕힘) — 기본 ×8의 1:1 각도에 맞춤
    lastTilt: 82.5,    // 눕혀 보기로 돌아올 때 기억할 각도
    rot: 0,            // 화면 회전(0, +90 시계, -90 반시계)
  };

  // ────────────────────────────── DOM ──────────────────────────────
  const $ = (id) => document.getElementById(id);
  const els = {
    puzzle: $('puzzle'),
    printCanvas: $('printCanvas'),
    printSheet: $('printSheet'),
    printHint: $('printHint'),
    stage: $('stage'),
    tiltWrap: $('tiltWrap'),
    paperRot: $('paperRot'),
    digits1: $('digits1'),
    digits2: $('digits2'),
    group1: $('group1'),
    group2: $('group2'),
    label1: $('label1'),
    label2: $('label2'),
    word1: $('word1'),
    word2: $('word2'),
    note1: $('note1'),
    note2: $('note2'),
    tabTwo: $('tabTwo'),
    tabOne: $('tabOne'),
    rotDirSeg: $('rotDirSeg'),
    gridSeg: $('gridSeg'),
    optStretch: $('optStretch'),
    optWeight: $('optWeight'),
    optSpaces: $('optSpaces'),
    optHint: $('optHint'),
    optTilt: $('optTilt'),
    outStretch: $('outStretch'),
    outWeight: $('outWeight'),
    outTilt: $('outTilt'),
    oneToOne: $('oneToOne'),
    btnFit: $('btnFit'),
    btnPng: $('btnPng'),
    btnPrint: $('btnPrint'),
    toast: $('toast'),
    viewCaption: $('viewCaption'),
    viewRotBtn: $('viewRotBtn'),
    viewBtns: Array.from(document.querySelectorAll('.view-btn')),
    presetBtns: Array.from(document.querySelectorAll('[data-preset]')),
  };

  // ────────────────────────────── 유틸 ──────────────────────────────
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** 숫자 문자열 → 영문 단어들. withSpaces=true면 공백으로 구분 */
  function digitsToWords(digits, withSpaces) {
    if (!digits) return '';
    const words = [];
    for (const ch of digits) {
      const n = ch.charCodeAt(0) - 48;
      if (n >= 0 && n <= 9) words.push(DIGIT_WORDS[n]);
    }
    return words.join(withSpaces ? ' ' : '');
  }

  // ─────────────────────── 글자 배치(layout) ───────────────────────
  // 글자 폭 5칸, 글자 사이 1칸, 단어(공백) 3칸
  function layoutText(text) {
    const items = [];
    let col = 0;
    for (const ch of text) {
      if (ch === ' ') {
        col += 3;
      } else if (GLYPHS[ch]) {
        items.push({ ch, x: col });
        col += 6;
      }
    }
    return { items, totalCols: Math.max(1, col - 1) };
  }

  /** 한 레이어의 단위(u)와 늘리기 비율(K), 세로 위치 계산 */
  function layerMetrics(text) {
    const lay = layoutText(text);
    const usable = S - 2 * PAD_X;
    const u = usable / lay.totalCols;               // 한 칸의 가로 픽셀
    const maxK = (S * 0.93) / (7 * u);              // 정사각형 밖으로 넘치지 않게
    const K = Math.min(state.stretch, maxK);
    const glyphH = 7 * u * K;                       // 늘린 글자 상자 높이
    return { lay, u, K, glyphH, y0: (S - glyphH) / 2, x0: PAD_X };
  }

  // ─────────────────────── 레이어 그리기 ───────────────────────
  function segQuad(ctx, x1, y1, x2, y2, w) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const ext = w * 0.25;                           // 끝을 살짝 늘려 모서리를 채움
    const ax = x1 - ux * ext, ay = y1 - uy * ext;
    const bx = x2 + ux * ext, by = y2 + uy * ext;
    const nx = -uy * w / 2, ny = ux * w / 2;
    ctx.moveTo(ax + nx, ay + ny);
    ctx.lineTo(bx + nx, by + ny);
    ctx.lineTo(bx - nx, by - ny);
    ctx.lineTo(ax - nx, ay - ny);
    ctx.closePath();
  }

  function drawTextLayer(ctx, text, m, rotationDeg, weight) {
    const { lay, u, K, y0, x0 } = m;
    const d = (weight - 1) / 2;                     // 획 굵기 보정
    ctx.save();
    if (rotationDeg) {
      ctx.translate(S / 2, S / 2);
      ctx.rotate(rotationDeg * Math.PI / 180);
      ctx.translate(-S / 2, -S / 2);
    }
    ctx.fillStyle = INK;
    for (const it of lay.items) {
      const g = GLYPHS[it.ch];
      if (!g) continue;
      ctx.save();
      ctx.translate(x0 + it.x * u, y0);
      ctx.scale(u, u * K);
      // 다른 글자·다른 레이어 침범 방지: 글자 상자(약간 여유) 안으로 자름
      ctx.beginPath();
      ctx.rect(-0.3, -0.3, 5.6, 7.6);
      ctx.clip();
      for (const p of g) {
        if (p.t === 'r') {
          ctx.fillRect(p.x - d, p.y - d, p.w + 2 * d, p.h + 2 * d);
        } else {
          ctx.beginPath();
          segQuad(ctx, p.x1, p.y1, p.x2, p.y2, weight);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // ─────────────────────── 교란 격자(손그림 느낌) ───────────────────────
  function wobbleLine(ctx, x1, y1, x2, y2, wob, lw, rnd) {
    const seg = 6;
    const vertical = Math.abs(x2 - x1) < Math.abs(y2 - y1);
    const span = vertical ? (y2 - y1) : (x2 - x1);
    const drift = (rnd() - 0.5) * wob * 2.4;
    const phase = rnd() * Math.PI * 2;
    const freq = 0.6 + rnd() * 0.8;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const off = Math.sin(phase + t * Math.PI * 2 * freq) * (0.25 + 0.45 * rnd()) * wob + drift * (t - 0.5);
      const px = vertical ? x1 + off : x1 + span * t;
      const py = vertical ? y1 + span * t : y1 + off;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  function drawGrid(ctx, u, level, seed) {
    if (!level) return;
    const rnd = mulberry32(seed);
    const cfg = level === 1
      ? { step: 5.2, w: 0.27, wob: 0.62 }
      : { step: 3.6, w: 0.38, wob: 0.8 };
    const step = cfg.step * u;
    const baseLw = Math.max(2.2, cfg.w * u);
    const wob = cfg.wob * u;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let x = step * (0.3 + rnd() * 0.5);
    while (x < S - step * 0.2) {
      wobbleLine(ctx, x, 0, x, S, wob, baseLw * (0.78 + rnd() * 0.5), rnd);
      x += step * (0.62 + rnd() * 0.72);
    }
    let y = step * (0.3 + rnd() * 0.5);
    while (y < S - step * 0.2) {
      wobbleLine(ctx, 0, y, S, y, wob, baseLw * (0.78 + rnd() * 0.5), rnd);
      y += step * (0.62 + rnd() * 0.72);
    }
    ctx.restore();
  }

  // ─────────────────────── 암호 캔버스 렌더 ───────────────────────
  let renderQueued = false;

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      render();
    });
  }

  function render() {
    const two = state.mode === 'two';
    const text1 = digitsToWords(state.digits1, state.spaces);
    const text2 = two ? digitsToWords(state.digits2, state.spaces) : '';

    const ctx = els.puzzle.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, S, S);

    let uRef = 0;
    if (text1) {
      const m1 = layerMetrics(text1);
      uRef = m1.u;
      drawTextLayer(ctx, text1, m1, 0, state.weight);
    }
    if (text2) {
      const m2 = layerMetrics(text2);
      if (!uRef) uRef = m2.u;
      // 종이를 시계 방향으로 돌려 읽으려면 두 번째 레이어는 반시계 90° 회전해 그린다.
      const rotDeg = state.rotDir === 'cw' ? -90 : 90;
      drawTextLayer(ctx, text2, m2, rotDeg, state.weight);
    }
    drawGrid(ctx, uRef || 16, state.grid, hashString(`${text1}|${text2}|${two ? 2 : 1}`));

    // 인쇄용 캔버스에 그대로 복사(회전 없는 깨끗한 원본)
    const pctx = els.printCanvas.getContext('2d');
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.clearRect(0, 0, S, S);
    pctx.drawImage(els.puzzle, 0, 0);

    updateReadouts();
    updateCaptions();
  }

  // ─────────────────────── 문구 · 수치 갱신 ───────────────────────
  const warnTimers = { 1: 0, 2: 0 };

  function noteFor(d) {
    if (!d.length) return { text: '숫자 4자리를 입력하세요.', cls: '' };
    if (d.length < 4) return { text: `4자리 중 ${d.length}자리 입력됨`, cls: '' };
    return { text: '✓ 4자리 완성', cls: 'done' };
  }

  function updateReadouts() {
    els.word1.textContent = state.digits1 ? digitsToWords(state.digits1, true) : '—';
    els.word2.textContent = state.digits2 ? digitsToWords(state.digits2, true) : '—';

    const n1 = noteFor(state.digits1);
    if (!warnTimers[1]) { els.note1.textContent = n1.text; els.note1.className = 'field-note ' + n1.cls; }
    if (state.mode === 'two') {
      const n2 = noteFor(state.digits2);
      if (!warnTimers[2]) { els.note2.textContent = n2.text; els.note2.className = 'field-note ' + n2.cls; }
    }

    // 1:1 이 되는 눕히기 각도
    const text1 = digitsToWords(state.digits1, state.spaces);
    if (text1) {
      const m = layerMetrics(text1);
      const ang = Math.acos(Math.min(1, 1 / m.K)) * 180 / Math.PI;
      els.oneToOne.textContent = `지금 비율(×${formatK(m.K)})로 1:1이 되는 각도: ${ang.toFixed(1)}°`;
      els.oneToOne.dataset.angle = ang.toFixed(1);
    } else {
      els.oneToOne.textContent = '지금 비율로 1:1이 되는 각도: —';
      els.oneToOne.dataset.angle = '';
    }

    els.outStretch.textContent = '×' + formatK(state.stretch);
    els.outWeight.textContent = weightLabel(state.weight);
  }

  function formatK(k) {
    return Math.abs(k - Math.round(k)) < 0.05 ? String(Math.round(k)) : k.toFixed(1);
  }

  function weightLabel(w) {
    if (w < 0.88) return '가늘게';
    if (w < 1.08) return '보통';
    if (w < 1.3) return '굵게';
    return '아주 굵게';
  }

  function rotDirInfo() {
    return state.rotDir === 'cw'
      ? { ko: '시계 방향', arrow: '↻' }
      : { ko: '반시계 방향', arrow: '↺' };
  }

  function hintLines() {
    const d = rotDirInfo();
    if (state.mode === 'two') {
      return [
        '① 이 종이를 아래쪽 가장자리에서 눕혀서 보세요.',
        `② ${d.ko}으로 90° 회전 ${d.arrow} 후, 다시 아래쪽에서 눕혀서 보세요.`,
      ];
    }
    return ['이 종이를 아래쪽 가장자리에서 눕혀서 보세요.'];
  }

  function updateCaptions() {
    const two = state.mode === 'two';
    const w1 = state.digits1 ? digitsToWords(state.digits1, true) : '';
    const w2 = two && state.digits2 ? digitsToWords(state.digits2, true) : '';
    const d = rotDirInfo();
    let cap;
    if (state.rot !== 0) {
      cap = `② 종이를 ${d.ko}(${d.arrow})으로 90° 돌린 뒤 아래쪽에서 눕혀 본 모습` +
        (w2 ? ` — <b>${w2}</b> (${state.digits2})` : ' — 숫자 4자리를 입력하면 여기에 보여요.');
    } else if (state.tilt > 0) {
      cap = `${two ? '① ' : ''}아래쪽 가장자리에서 눕혀 본 모습` +
        (w1 ? ` — <b>${w1}</b> (${state.digits1})` : ' — 숫자 4자리를 입력하면 여기에 보여요.');
    } else {
      cap = `정면에서는 글자가 보이지 않아요. ` +
        (two ? '「① 아래에서 눕혀 보기」 또는 「② 90° 돌려서 눕혀 보기」를 눌러 확인하세요.'
             : '「① 아래에서 눕혀 보기」를 눌러 확인하세요.');
    }
    els.viewCaption.innerHTML = cap;

    els.printSheet.classList.toggle('hide-hint', !state.hint);
    els.printHint.innerHTML = state.hint ? hintLines().map((l) => `<p>${l}</p>`).join('') : '';
  }

  // ─────────────────────── 3D 미리보기(눕혀 보기) ───────────────────────
  function currentView() {
    if (state.rot !== 0) return 'rot';
    if (state.tilt > 0) return 'tilt';
    return 'front';
  }

  function updateView() {
    const tilt = state.tilt;
    const rot = state.rot;
    els.tiltWrap.style.setProperty('--tilt', tilt + 'deg');
    els.paperRot.style.setProperty('--rot', rot + 'deg');

    // 무대 높이: 눕힐수록 납작해지므로 무대도 줄여 빈 공간을 없앤다
    const stageW = els.stage.clientWidth || 520;
    const paperW = stageW * 0.96;
    if (tilt <= 0) {
      els.stage.style.height = Math.round(paperW / 0.88) + 'px';
    } else {
      const flat = paperW * Math.cos(tilt * Math.PI / 180);
      els.stage.style.height = Math.round(Math.max(148, flat / 0.72)) + 'px';
    }

    const view = currentView();
    for (const b of els.viewBtns) {
      const on = b.dataset.view === view;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    els.optTilt.value = String(tilt);
    els.outTilt.textContent = (Math.round(tilt * 10) / 10) + '°';
    updateCaptions();
  }

  // ─────────────────────── 시점 버튼 동작 ───────────────────────
  function setView(view) {
    if (view === 'front') {
      if (state.tilt > 0) state.lastTilt = state.tilt;
      state.tilt = 0;
      state.rot = 0;
    } else if (view === 'tilt') {
      state.rot = 0;
      state.tilt = state.lastTilt > 0 ? state.lastTilt : 82.5;
    } else if (view === 'rot') {
      if (state.mode !== 'two') return;
      state.tilt = state.lastTilt > 0 ? state.lastTilt : 82.5;
      state.rot = state.rotDir === 'cw' ? 90 : -90;
    }
    updateView();
  }

  // ─────────────────────── 숫자 입력 처리 ───────────────────────
  function flashNote(idx, msg) {
    const note = idx === 1 ? els.note1 : els.note2;
    const input = idx === 1 ? els.digits1 : els.digits2;
    note.textContent = msg;
    note.className = 'field-note warn';
    input.classList.remove('warn-shake');
    void input.offsetWidth;              // 애니메이션 재시작
    input.classList.add('warn-shake');
    clearTimeout(warnTimers[idx]);
    warnTimers[idx] = setTimeout(() => {
      warnTimers[idx] = 0;
      input.classList.remove('warn-shake');
      updateReadouts();
    }, 1800);
  }

  function onDigitInput(e, el, idx) {
    if (e && e.isComposing) return;
    const raw = el.value;
    const norm = raw.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
    const clean = norm.replace(/[^0-9]/g, '').slice(0, 4);
    const rejected = clean !== raw;
    if (rejected) el.value = clean;
    if (idx === 1) state.digits1 = clean; else state.digits2 = clean;
    scheduleRender();
    if (rejected) flashNote(idx, '숫자(0~9)만 입력할 수 있어요.');
  }

  // ─────────────────────── PNG 내보내기 ───────────────────────
  function drawPngHint(ctx) {
    const lines = hintLines();
    ctx.save();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fs = lines.length > 1 ? 44 : 48;
    ctx.font = `700 ${fs}px ${KO_FONT}`;
    const cx = EXPORT / 2;
    const top = EXPORT_PAD + S;                        // 2200
    const ys = lines.length > 1 ? [top + 64, top + 132] : [top + 98];
    lines.forEach((ln, i) => ctx.fillText(ln, cx, ys[i]));
    ctx.restore();
  }

  function exportPng() {
    const c = document.createElement('canvas');
    c.width = EXPORT;
    c.height = EXPORT;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, EXPORT, EXPORT);
    x.drawImage(els.puzzle, EXPORT_PAD, EXPORT_PAD, S, S);
    if (state.hint) drawPngHint(x);

    const d1 = state.digits1 || '0000';
    const d2 = state.mode === 'two' && state.digits2 ? '-' + state.digits2 : '';
    const filename = `tilt-cipher-${d1}${d2}.png`;
    const finish = (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast(`PNG 저장 완료 · ${EXPORT}×${EXPORT}px · ${filename}`);
    };
    if (c.toBlob) {
      c.toBlob((blob) => { if (blob) finish(blob); else fallbackDownload(c, filename); }, 'image/png');
    } else {
      fallbackDownload(c, filename);
    }
  }

  function fallbackDownload(canvas, filename) {
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(`PNG 저장 완료 · ${filename}`);
  }

  let toastTimer = 0;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
  }

  // ─────────────────────── 옵션 UI 반영 ───────────────────────
  function syncOptionUI() {
    els.tabTwo.setAttribute('aria-selected', state.mode === 'two' ? 'true' : 'false');
    els.tabOne.setAttribute('aria-selected', state.mode === 'one' ? 'true' : 'false');
    els.group2.hidden = state.mode !== 'two';
    els.viewRotBtn.hidden = state.mode !== 'two';
    els.label1.textContent = state.mode === 'two'
      ? '아래에서 눕혀 보면 보이는 숫자'
      : '눕혀 보면 보이는 숫자';
    els.label2.textContent = `${state.rotDir === 'cw' ? '시계' : '반시계'} 방향 90° 돌려서 눕혀 보면 보이는 숫자`;

    for (const b of els.rotDirSeg.querySelectorAll('.seg-btn')) {
      const on = b.dataset.rot === state.rotDir;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    for (const b of els.gridSeg.querySelectorAll('.seg-btn')) {
      const on = Number(b.dataset.grid) === state.grid;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    els.optStretch.value = String(state.stretch);
    els.optWeight.value = String(state.weight);
    els.optSpaces.checked = state.spaces;
    els.optHint.checked = state.hint;
  }

  function setMode(mode) {
    if (mode !== 'one' && mode !== 'two') return;
    state.mode = mode;
    if (mode === 'one' && state.rot !== 0) state.rot = 0;
    syncOptionUI();
    scheduleRender();
    updateView();
  }

  // ─────────────────────── 이벤트 연결 ───────────────────────
  els.tabTwo.addEventListener('click', () => setMode('two'));
  els.tabOne.addEventListener('click', () => setMode('one'));

  [[els.digits1, 1], [els.digits2, 2]].forEach(([el, idx]) => {
    el.addEventListener('input', (e) => onDigitInput(e, el, idx));
    el.addEventListener('compositionend', (e) => onDigitInput(e, el, idx));
    el.addEventListener('keydown', (e) => {
      // Enter로 다음 칸/미리보기로 이동하지 않게(폼 아님) — 그냥 숫자만 통과
      if (e.key === 'Enter') el.blur();
    });
  });

  els.rotDirSeg.addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (!b) return;
    state.rotDir = b.dataset.rot;
    if (state.rot !== 0) state.rot = state.rotDir === 'cw' ? 90 : -90;
    syncOptionUI();
    scheduleRender();
    updateView();
  });

  els.gridSeg.addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (!b) return;
    state.grid = Number(b.dataset.grid);
    syncOptionUI();
    scheduleRender();
  });

  els.optStretch.addEventListener('input', () => {
    state.stretch = Number(els.optStretch.value);
    scheduleRender();
  });

  els.optWeight.addEventListener('input', () => {
    state.weight = Number(els.optWeight.value);
    scheduleRender();
  });

  els.optSpaces.addEventListener('change', () => {
    state.spaces = els.optSpaces.checked;
    scheduleRender();
  });

  els.optHint.addEventListener('change', () => {
    state.hint = els.optHint.checked;
    updateCaptions();
  });

  els.optTilt.addEventListener('input', () => {
    const v = Number(els.optTilt.value);
    state.tilt = v;
    if (v > 0) state.lastTilt = v;
    updateView();
  });

  els.btnFit.addEventListener('click', () => {
    const ang = parseFloat(els.oneToOne.dataset.angle || '');
    if (!isFinite(ang)) { showToast('먼저 숫자 4자리를 입력해 주세요.'); return; }
    state.tilt = Math.max(0, Math.min(88, Math.round(ang * 2) / 2));
    state.lastTilt = state.tilt;
    updateView();
    showToast(`1:1 각도 ${state.tilt}°로 맞췄어요.`);
  });

  els.viewBtns.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

  els.presetBtns.forEach((b) => b.addEventListener('click', () => {
    const [a, c] = b.dataset.preset.split('|');
    state.digits1 = a;
    state.digits2 = c;
    els.digits1.value = a;
    els.digits2.value = c;
    if (state.mode === 'one') { state.mode = 'two'; if (state.rot !== 0) state.rot = 0; syncOptionUI(); }
    scheduleRender();
    updateView();
  }));

  els.btnPng.addEventListener('click', exportPng);
  els.btnPrint.addEventListener('click', () => window.print());

  window.addEventListener('resize', () => updateView());

  // ─────────────────────── 시작 ───────────────────────
  els.digits1.value = state.digits1;
  els.digits2.value = state.digits2;
  syncOptionUI();
  render();
  updateView();

  // 테스트·디버그용 읽기 전용 핸들(동작에는 쓰지 않음)
  window.__tiltCipher = {
    state,
    metricsFor: (digits) => {
      const t = digitsToWords(digits, state.spaces);
      if (!t) return null;
      const m = layerMetrics(t);
      return { u: m.u, K: m.K, glyphH: m.glyphH, totalCols: m.lay.totalCols, text: t };
    },
  };
})();
