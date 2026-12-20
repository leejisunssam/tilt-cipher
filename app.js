/* ════════════════════════════════════════════════════════════════════
   🔐 기울여 보기 암호 (Tilt Cipher) — app.js  (v2 · 정면 숨김 / 원본 스타일)

   「대탈출」 유전자 은행 아나모픽 퍼즐의 광학을 그대로 재현한다.

   원리
    ① 정사각형 가득(4% ~ 96%) 글자를 세로로 K배 늘려 그린다.
       · 세로획(기둥)은 아주 가는 세로선 → 교란 격자선과 두께·색이 같아 구분 불가.
       · 가로획(가로대)만 K배 두꺼운 짧은 가로 블록이 되어
         맨 위·가운데·맨 아래 띠에 바코드처럼 흩어진다.
    ② 2방향은 90° 회전한 두 번째 레이어를 같은 정사각형에 겹친다.
       → 왼쪽·가운데·오른쪽 기둥 위치에 세로 블록이 생겨 격자와 엮인다.
    ③ 화면/종이를 아래쪽 가장자리에서 눕혀 보면(눕히기 각도 t)
       세로가 cos(t)배로 압축되어 K·cos(t) ≈ 1 이 될 때 1:1 글자가 된다.
   외부 폰트·CDN·라이브러리 없음 — 초박(超薄) 단선 기하학 벡터 폰트를 직접 그린다.
   ════════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  // ────────────────────────────── 상수 ──────────────────────────────
  const S = 2000;                     // 암호 정사각형 내부 해상도(px)
  const EXPORT = 2400;                // PNG 내보내기 한 변(px) — 사방 200px 여백 포함
  const EXPORT_PAD = 200;
  const PAPER = '#ffffff';
  const INK = '#161925';              // 글자 기둥과 교란 격자선이 완전히 같은 잉크색
  const FILL = 0.92;                  // 정사각형을 채우는 비율 (사방 4% 여백 → 4%~96%)
  const PAD = Math.round(S * (1 - FILL) / 2);   // 80px
  const USABLE = S - PAD * 2;                   // 1840px
  const KO_FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR","Noto Sans KR",sans-serif';

  const DIGIT_WORDS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];

  // ──────────────────── 직접 그린 초박(超薄) 단선 기하학 폰트 ────────────────────
  // 글자마다 잉크 상자 4 × 7 단위. 중심선 좌표는 상자 안 0~1 정규화 좌표(획 두께는 따로 계산).
  //  경로 = [[fx, fy], ...] 꺾은선. 꺾이는 안쪽은 자동으로 채워지고, 끝은 반칸 연장.
  const GW = 4.3;                     // 글자 잉크 상자 가로(단위)
  const GH = 8.4;                     // 글자 잉크 상자 세로(단위) → 4.3:8.4 (길쭉한 대문자, 눕히면 1:1)
  const LETTER_GAP = 0.9;             // 글자 사이 간격(단위)
  const SPACE = 2.6;                  // 단어(공백) 폭(단위)

  /** 모서리가 둥근 사각형 중심선 (O용) */
  function roundedRect(r) {
    const pts = [];
    const arc = (cx, cy, a0, a1) => {
      const n = 4;
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * i / n;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    };
    arc(r, r, Math.PI, Math.PI * 1.5);          // 왼쪽 위
    arc(1 - r, r, Math.PI * 1.5, Math.PI * 2);  // 오른쪽 위
    arc(1 - r, 1 - r, 0, Math.PI * 0.5);        // 오른쪽 아래
    arc(r, 1 - r, Math.PI * 0.5, Math.PI);      // 왼쪽 아래
    pts.push([pts[0][0], pts[0][1]]);
    return pts;
  }

  const GLYPHS = {
    Z: [[[0, 0], [1, 0]], [[1, 0], [0, 1]], [[0, 1], [1, 1]]],
    E: [[[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0.46], [0.84, 0.46]], [[0, 1], [1, 1]]],
    R: [[[0, 0], [0, 1]], [[0, 0], [1, 0]], [[1, 0], [1, 0.44]], [[0, 0.44], [1, 0.44]], [[0.52, 0.44], [1, 1]]],
    O: [roundedRect(0.24)],
    N: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0], [1, 1]]],
    T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
    W: [[[0, 0], [0.22, 1], [0.5, 0.34], [0.78, 1], [1, 0]]],
    H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
    F: [[[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0.44], [0.8, 0.44]]],
    I: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]], [[0, 1], [1, 1]]],
    V: [[[0, 0], [0.5, 1], [1, 0]]],
    S: [[[1, 0], [0, 0], [0, 0.5], [1, 0.5], [1, 1], [0, 1]]],
    X: [[[0, 0], [1, 1]], [[1, 0], [0, 1]]],
    G: [[[1, 0], [0, 0], [0, 1], [1, 1], [1, 0.5], [0.52, 0.5]]],
    U: [[[0, 0], [0, 1], [1, 1], [1, 0]]],
  };

  // ─────────────────────────── 난이도 프리셋 ───────────────────────────
  // 「원본 스타일」: 가는 획 + 촘촘한 격자 + 꽉 채움 → 정면에서 단어가 거의 보이지 않는다.
  // 「쉬움(학생용)」: 획을 조금 굵게, 격자를 조금 성기게 → 정면에서도 힌트가 보이고 눕히면 더 또렷.
  const PRESETS = {
    original: { stretch: 24, strokePct: 0.33, density: 26, wobble: true },
    easy: { stretch: 24, strokePct: 0.44, density: 20, wobble: true },
  };

  // ────────────────────────────── 상태 ──────────────────────────────
  const state = {
    mode: 'two',          // 'two' (2방향) | 'one' (1방향)
    digits1: '7553',
    digits2: '7932',
    spaces: true,         // 단어 사이 공백
    stretch: PRESETS.original.stretch,        // 세로로 늘리는 배율 K (정사각형 높이를 넘으면 자동으로 꽉 채움)
    strokePct: PRESETS.original.strokePct,    // 글자 기둥 = 격자선 두께 (% of 정사각형 한 변)
    density: PRESETS.original.density,        // 교란 격자 세로/가로 줄 수
    wobble: PRESETS.original.wobble,          // 손그림 느낌 (미세한 흔들림)
    preset: 'original',   // 'original' | 'easy' | 'custom'
    rotDir: 'cw',         // 종이를 돌리는 방향: 'cw' 시계 | 'ccw' 반시계
    hint: true,           // PNG·인쇄에 힌트 문구 포함
    tilt: 0,              // 눕히기 각도(0=정면, 88=거의 눕힘)
    tiltAuto: true,       // 눕히기 각도를 배율에 맞춰 자동(1:1 각도)으로 맞출지
    rot: 0,               // 화면 회전(0, +90 시계, -90 반시계)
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
    presetSeg: $('presetSeg'),
    optStretch: $('optStretch'),
    optStroke: $('optStroke'),
    optDensity: $('optDensity'),
    optWobble: $('optWobble'),
    optSpaces: $('optSpaces'),
    optHint: $('optHint'),
    optTilt: $('optTilt'),
    outStretch: $('outStretch'),
    outStroke: $('outStroke'),
    outDensity: $('outDensity'),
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
  // 잉크 상자 가로 GW, 글자 간격 LETTER_GAP, 단어(공백) SPACE.
  // 글자는 정사각형 가로를 4%~96% 꽉 채우고, 세로는 늘리기 배율 K로 채운다.
  function layoutText(text) {
    const items = [];
    let col = 0;
    for (const ch of text) {
      if (ch === ' ') { col += SPACE; continue; }
      if (!GLYPHS[ch]) continue;
      items.push({ ch, x: col });
      col += GW + LETTER_GAP;
    }
    const totalCols = Math.max(1, col - LETTER_GAP);
    return { items, totalCols };
  }

  function layerMetrics(text) {
    const lay = layoutText(text);
    const u = USABLE / lay.totalCols;         // 한 단위의 가로 픽셀
    const kFill = USABLE / (GH * u);          // 정사각형 세로를 꽉 채우는 배율 (= totalCols / GH)
    const K = Math.min(state.stretch, kFill); // 실제 적용 배율
    const boxH = GH * u * K;                  // 늘린 글자 상자 높이(px)
    const y0 = (S - boxH) / 2;
    return { lay, u, K, kFill, boxH, y0, x0: PAD };
  }

  // ─────────────────────── 손그림 흔들림(미세) ───────────────────────
  // 캔버스 좌표계에서 아주 완만한 사인 변위. 글자 기둥과 격자선에 같은 규칙으로 적용된다.
  function wobbleDisp(X, Y, amp, seed) {
    if (!amp) return [0, 0];
    const s = (seed % 997) * 0.037;
    const dx = amp * (Math.sin(Y * 0.0041 + s * 1.3) * 0.62 + Math.sin(Y * 0.0117 + X * 0.0021 + s * 2.1) * 0.38);
    const dy = amp * (Math.sin(X * 0.0046 + s * 1.9) * 0.62 + Math.sin(X * 0.0129 + Y * 0.0023 + s * 0.7) * 0.38);
    return [dx, dy];
  }

  // ─────────────────────── 레이어 그리기 ───────────────────────
  /** 글자 단위(unit) 사각형 4점을 캔버스에 옮기고, 가장자리를 잘게 나눠 흔들림을 입혀 채운다 */
  function fillGlyphQuad(ctx, gp, M) {
    const px = gp.map(([gx, gy]) => [M.x0 + gx * M.u, M.y0 + gy * M.u * M.K]);
    const pts = [];
    for (let i = 0; i < 4; i++) {
      const p = px[i], q = px[(i + 1) % 4];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n = Math.max(1, Math.ceil(L / 90));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        pts.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const d = wobbleDisp(pts[i][0], pts[i][1], M.wobAmp, M.seed);
      const X = pts[i][0] + d[0], Y = pts[i][1] + d[1];
      if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
    }
    ctx.closePath();
    ctx.fill();
  }

  /** 중심선 (ax,ay)-(bx,by) 획을 두께 w(글자 단위) 사각형으로. 양 끝을 ext만큼 연장(모서리 채움) */
  function strokeSegment(ctx, ax, ay, bx, by, M, extA, extB) {
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const h = M.w / 2;
    const a2x = ax - ux * extA, a2y = ay - uy * extA;
    const b2x = bx + ux * extB, b2y = by + uy * extB;
    const nx = -uy * h, ny = ux * h;
    fillGlyphQuad(ctx, [
      [a2x + nx, a2y + ny], [b2x + nx, b2y + ny], [b2x - nx, b2y - ny], [a2x - nx, a2y - ny],
    ], M);
  }

  function drawTextLayer(ctx, text, rotDeg, strokePx, seed) {
    const m = layerMetrics(text);
    const { lay, u, K, y0, x0 } = m;
    const w = strokePx / u;                        // 획 두께(글자 단위) — 세로획 폭 = strokePx
    const M = { x0, y0, u, K, w, wobAmp: state.wobble ? strokePx * 0.20 : 0, seed };

    ctx.save();
    if (rotDeg) {
      ctx.translate(S / 2, S / 2);
      ctx.rotate(rotDeg * Math.PI / 180);
      ctx.translate(-S / 2, -S / 2);
    }
    ctx.fillStyle = INK;

    for (const it of lay.items) {
      const g = GLYPHS[it.ch];
      if (!g) continue;
      for (const path of g) {
        const n = path.length;
        for (let i = 0; i < n - 1; i++) {
          const A = path[i], B = path[i + 1];
          // 정규화 좌표(0~1) → 글자 잉크 상자 안 중심선 좌표(획의 절반만큼 안쪽)
          const ax = it.x + w / 2 + A[0] * (GW - w);
          const ay = w / 2 + A[1] * (GH - w);
          const bx = it.x + w / 2 + B[0] * (GW - w);
          const by = w / 2 + B[1] * (GH - w);
          const extA = (i === 0) ? w / 2 : 0;
          const extB = (i === n - 2) ? w / 2 : 0;
          strokeSegment(ctx, ax, ay, bx, by, M, extA, extB);
        }
        // 꺾이는 안쪽 모서리 채움 (안쪽 꼭짓점마다 획 두께만 한 정사각형)
        for (let i = 1; i < n - 1; i++) {
          const P = path[i];
          const vx = it.x + w / 2 + P[0] * (GW - w);
          const vy = w / 2 + P[1] * (GH - w);
          const h = w / 2;
          fillGlyphQuad(ctx, [
            [vx - h, vy - h], [vx + h, vy - h], [vx + h, vy + h], [vx - h, vy + h],
          ], M);
        }
      }
    }
    ctx.restore();
    return { u, K, kFill: m.kFill, boxH: m.boxH, totalCols: lay.totalCols };
  }

  // ─────────────────────── 교란 격자(손그림 느낌) ───────────────────────
  function gridPositions(n, rnd) {
    const start = S * 0.015, end = S * 0.985;
    const step = (end - start) / Math.max(1, n - 1);
    const pos = [];
    for (let i = 0; i < n; i++) {
      const p = start + i * step + (rnd() - 0.5) * step * 0.34;
      pos.push(p);
      if (rnd() < 0.18) pos.push(p + (rnd() - 0.5) * step * 0.34);  // 가끔 두 줄로 겹쳐 그은 선
    }
    pos.sort((a, b) => a - b);
    return pos;
  }

  function drawGrid(ctx, strokePx, seed) {
    const nV = Math.round(state.density);
    if (nV < 2) return;
    const rnd = mulberry32(seed ^ 0x5bd1e995);
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // 세로선은 글자 기둥보다 살짝 가늘게(눕혀 볼 때 글씨가 또렷하게),
    // 가로선은 조금 더 촘촘하고 굵게(정면에서 격자 무늬가 빽빽하게) — 원본 사진의 손그림 격자 느낌.
    const plan = [
      { vertical: true, n: nV, wLo: 0.58, wSp: 0.28 },
      { vertical: false, n: Math.round(nV * 1.22), wLo: 0.92, wSp: 0.34 },
    ];
    for (const cfg of plan) {
      const pos = gridPositions(cfg.n, rnd);
      for (const p of pos) {
        ctx.lineWidth = strokePx * (cfg.wLo + rnd() * cfg.wSp);
        const amp = state.wobble ? strokePx * (0.24 + rnd() * 0.32) : 0;
        const drift = state.wobble ? (rnd() - 0.5) * strokePx * 2.0 : 0;
        const ph = rnd() * Math.PI * 2;
        const fr = 0.0040 + rnd() * 0.0055;
        ctx.beginPath();
        const N = 34;
        for (let i = 0; i <= N; i++) {
          const t = i / N;
          const along = 8 + t * (S - 16);
          const off = amp * (Math.sin(ph + along * fr) * 0.62 + Math.sin(ph * 1.7 + along * fr * 2.4) * 0.38)
            + drift * (t - 0.5);
          const X = cfg.vertical ? p + off : along;
          const Y = cfg.vertical ? along : p + off;
          if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ─────────────────────── 암호 캔버스 렌더 ───────────────────────
  let renderQueued = false;
  let lastMetrics = { m1: null, m2: null, text1: '', text2: '' };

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
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, S, S);

    const strokePx = Math.max(2, state.strokePct / 100 * S);
    const seed = hashString(`${text1}|${text2}|${two ? 2 : 1}`);
    let m1 = null, m2 = null;
    if (text1) m1 = drawTextLayer(ctx, text1, 0, strokePx, seed ^ 0x9e3779b1);
    if (text2) m2 = drawTextLayer(ctx, text2, state.rotDir === 'cw' ? -90 : 90, strokePx, seed ^ 0x85ebca6b);
    drawGrid(ctx, strokePx, seed);

    lastMetrics = { m1, m2, text1, text2 };

    // 인쇄용 캔버스에 그대로 복사(회전 없는 깨끗한 원본)
    const pctx = els.printCanvas.getContext('2d');
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.clearRect(0, 0, S, S);
    pctx.drawImage(els.puzzle, 0, 0);

    // 눕히기 각도가 자동이면 바뀐 배율에 맞춰 1:1 각도로 다시 맞춘다
    if (state.tiltAuto && state.tilt > 0) {
      state.tilt = oneToOneAngle(state.rot !== 0 ? 2 : 1);
    }

    updateReadouts();
    updateView();
  }

  // ─────────────────────── 문구 · 수치 갱신 ───────────────────────
  const warnTimers = { 1: 0, 2: 0 };

  function noteFor(d) {
    if (!d.length) return { text: '숫자 4자리를 입력하세요.', cls: '' };
    if (d.length < 4) return { text: `4자리 중 ${d.length}자리 입력됨`, cls: '' };
    return { text: '✓ 4자리 완성', cls: 'done' };
  }

  function activeMetric() {
    if (state.rot !== 0 && lastMetrics.m2) return lastMetrics.m2;
    return lastMetrics.m1 || lastMetrics.m2 || null;
  }

  /** 눕혀서 1:1 글자가 되는 각도: K·cos(t) = 1 → t = acos(1/K) */
  function oneToOneAngle(layer) {
    const m = layer === 2 ? (lastMetrics.m2 || lastMetrics.m1) : (lastMetrics.m1 || lastMetrics.m2);
    const K = m ? m.K : state.stretch;
    const ang = Math.acos(Math.min(1, 1 / Math.max(1.0001, K))) * 180 / Math.PI;
    return Math.max(0, Math.min(88, Math.round(ang * 10) / 10));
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

    const m = activeMetric();
    if (m) {
      const ang = oneToOneAngle(state.rot !== 0 && lastMetrics.m2 ? 2 : 1);
      const clamped = state.stretch > m.kFill + 1e-6;
      els.oneToOne.textContent =
        `지금 배율 ×${formatK(m.K)}${clamped ? ' (정사각형 꽉 채움)' : ''} → 1:1이 되는 각도: ${ang.toFixed(1)}°`;
      els.oneToOne.dataset.angle = String(ang);
    } else {
      els.oneToOne.textContent = '지금 배율로 1:1이 되는 각도: —';
      els.oneToOne.dataset.angle = '';
    }

    const kShown = m ? m.K : state.stretch;
    els.outStretch.textContent = '×' + formatK(kShown);
    // 정사각형을 꽉 채운 뒤에는 슬라이더 손잡이가 더 오른쪽으로 가지 않도록 실제 배율에 맞춰 둔다
    const snapped = Math.round(kShown * 2) / 2;
    if (Math.abs(Number(els.optStretch.value) - snapped) > 0.01) els.optStretch.value = String(snapped);
    els.outStroke.textContent = state.strokePct.toFixed(2) + '%';
    els.outDensity.textContent = Math.round(state.density) + '줄';
  }

  function formatK(k) {
    return Math.abs(k - Math.round(k)) < 0.05 ? String(Math.round(k)) : k.toFixed(1);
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
        '① 이 종이를 아래쪽 가장자리에서 낮게 눕혀 보세요.',
        `② ${d.ko}으로 90° 회전 ${d.arrow} 후, 다시 아래쪽 가장자리에서 눕혀 보세요.`,
      ];
    }
    return ['이 종이를 아래쪽 가장자리에서 낮게 눕혀 보세요.'];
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
      cap = `정면에서는 글자가 거의 보이지 않아요. ` +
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

    // 무대 높이: 눕힐수록 납작해지므로 무대도 줄이고, 종이 띠를 가운데에 둔다
    const stageW = els.stage.clientWidth || 620;
    const paperW = stageW * 0.98;
    if (tilt <= 0) {
      els.stage.style.height = Math.round(paperW / 0.88) + 'px';
      els.tiltWrap.style.bottom = '5%';
    } else {
      const flat = paperW * Math.cos(tilt * Math.PI / 180);
      const h = Math.round(Math.max(132, Math.min(paperW, flat * 1.45 + 46)));
      els.stage.style.height = h + 'px';
      els.tiltWrap.style.bottom = Math.round(Math.max(10, (h - flat) / 2)) + 'px';
    }

    const view = currentView();
    for (const b of els.viewBtns) {
      const on = b.dataset.view === view;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    els.optTilt.value = String(tilt);
    els.outTilt.textContent = (Math.round(tilt * 10) / 10) + '°';
    updateReadouts();
    updateCaptions();
  }

  // ─────────────────────── 시점 버튼 동작 ───────────────────────
  function setView(view) {
    if (view === 'front') {
      state.tilt = 0;
      state.rot = 0;
      state.tiltAuto = true;
    } else if (view === 'tilt') {
      state.rot = 0;
      state.tiltAuto = true;
      state.tilt = oneToOneAngle(1);
    } else if (view === 'rot') {
      if (state.mode !== 'two') return;
      state.rot = state.rotDir === 'cw' ? 90 : -90;
      state.tiltAuto = true;
      state.tilt = oneToOneAngle(2);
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
  function matchPreset() {
    for (const [name, p] of Object.entries(PRESETS)) {
      if (Math.abs(state.stretch - p.stretch) < 1e-6 &&
          Math.abs(state.strokePct - p.strokePct) < 1e-6 &&
          Math.round(state.density) === p.density &&
          state.wobble === p.wobble) return name;
    }
    return 'custom';
  }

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
    for (const b of els.presetSeg.querySelectorAll('.seg-btn')) {
      const on = b.dataset.level === state.preset;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    els.optStretch.value = String(state.stretch);
    els.optStroke.value = String(state.strokePct);
    els.optDensity.value = String(state.density);
    els.optWobble.checked = state.wobble;
    els.optSpaces.checked = state.spaces;
    els.optHint.checked = state.hint;
  }

  function applyPreset(name) {
    const p = PRESETS[name];
    if (!p) return;
    state.preset = name;
    state.stretch = p.stretch;
    state.strokePct = p.strokePct;
    state.density = p.density;
    state.wobble = p.wobble;
    syncOptionUI();
    scheduleRender();
  }

  function afterManualOptionChange() {
    state.preset = matchPreset();
    syncOptionUI();
    scheduleRender();
  }

  function setMode(mode) {
    if (mode !== 'one' && mode !== 'two') return;
    state.mode = mode;
    if (mode === 'one' && state.rot !== 0) {
      state.rot = 0;
      if (state.tiltAuto && state.tilt > 0) state.tilt = oneToOneAngle(1);
    }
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

  els.presetSeg.addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (!b) return;
    applyPreset(b.dataset.level);
  });

  els.optStretch.addEventListener('input', () => {
    state.stretch = Number(els.optStretch.value);
    afterManualOptionChange();
  });

  els.optStroke.addEventListener('input', () => {
    state.strokePct = Number(els.optStroke.value);
    afterManualOptionChange();
  });

  els.optDensity.addEventListener('input', () => {
    state.density = Number(els.optDensity.value);
    afterManualOptionChange();
  });

  els.optWobble.addEventListener('change', () => {
    state.wobble = els.optWobble.checked;
    afterManualOptionChange();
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
    const auto = oneToOneAngle(state.rot !== 0 ? 2 : 1);
    state.tiltAuto = Math.abs(v - auto) < 0.06;
    updateView();
  });

  els.btnFit.addEventListener('click', () => {
    if (!activeMetric()) { showToast('먼저 숫자 4자리를 입력해 주세요.'); return; }
    state.tiltAuto = true;
    state.tilt = oneToOneAngle(state.rot !== 0 ? 2 : 1);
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

  // 테스트·디버그용 읽기 전용 핸들(동작에는 쓰지 않음)
  window.__tiltCipher = {
    state,
    metricsFor: (digits) => {
      const t = digitsToWords(digits, state.spaces);
      if (!t) return null;
      const m = layerMetrics(t);
      return { u: m.u, K: m.K, kFill: m.kFill, boxH: m.boxH, totalCols: m.lay.totalCols, text: t };
    },
    metrics: () => lastMetrics,
    oneToOneAngle,
  };
})();
