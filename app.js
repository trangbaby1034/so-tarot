/* =========================================================
   PHÒNG CHIÊM NGHIỆM — một sân khấu, chỉ có lá bài
   ========================================================= */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const body = document.body;
  const JOURNAL_KEY = 'chiem-nghiem-journal-v1';

  /* ---------------- Tiện ích ---------------- */
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const two = n => String(n).padStart(2, '0');
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  function rnd(max) { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % max; }
  const coin = () => rnd(2) === 0;
  function shuffled(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function roman(n) {
    if (!n) return '0';
    const v = [10, 9, 5, 4, 1], s = ['X', 'IX', 'V', 'IV', 'I'];
    let o = ''; for (let i = 0; i < v.length; i++) while (n >= v[i]) { o += s[i]; n -= v[i]; }
    return o;
  }
  const vw = () => window.innerWidth;
  const vh = () => window.innerHeight;
  const isNarrow = () => vw() <= 760;

  /* ---------------- Hình ảnh ---------------- */
  const RWS_MAJOR = ['00_Fool', '01_Magician', '02_High_Priestess', '03_Empress', '04_Emperor',
    '05_Hierophant', '06_Lovers', '07_Chariot', '08_Strength', '09_Hermit', '10_Wheel_of_Fortune',
    '11_Justice', '12_Hanged_Man', '13_Death', '14_Temperance', '15_Devil', '16_Tower', '17_Star',
    '18_Moon', '19_Sun', '20_Judgement', '21_World'];
  const RWS_SUIT = { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pents' };
  const LOCAL_TAROT = new Set(['major-00', 'major-01', 'major-02']);
  const WIKI = 'https://commons.wikimedia.org/wiki/Special:FilePath/';

  function tarotWiki(c, width) {
    const n = parseInt(String(c.id).replace(/\D/g, ''), 10);
    if (isNaN(n)) return '';
    let f;
    if (c.arcana === 'major') { if (!RWS_MAJOR[n]) return ''; f = 'RWS_Tarot_' + RWS_MAJOR[n] + '.jpg'; }
    else { const p = RWS_SUIT[c.suit]; if (!p) return ''; f = p + two(n) + '.jpg'; }
    return WIKI + f + '?width=' + width;
  }
  function lenWiki(c, width) {
    const n = Number(c.number);
    if (!n) return '';
    const f = 'Jeu de cartes divinatoire, dit "Petit Lenormand" - estampe - btv1b10529584r (' + two(2 * n - 1) + ' of 74).jpg';
    return WIKI + encodeURIComponent(f) + '?width=' + width;
  }
  function imgPair(deckId, c, hd) {
    if (deckId === 'tarot') {
      const w = tarotWiki(c, hd ? 900 : 420);
      return LOCAL_TAROT.has(c.id) ? [`images/tarot/${c.id}.webp`, w] : [w, ''];
    }
    if (deckId === 'lenormand') return [`images/lenormand-${hd ? 'hd' : 'web'}/${two(c.number)}.webp`, lenWiki(c, hd ? 900 : 420)];
    return [`images/tealeaf-${hd ? 'hd' : 'web'}/${c.id}.webp`, hd ? `images/tealeaf-web/${c.id}.webp` : ''];
  }
  window.__fb = function (img) {
    const fb = img.dataset.fb;
    if (fb) { img.dataset.fb = ''; img.src = fb; } else img.remove();
  };
  function fallbackHtml(deckId, c) {
    const d = DECKS[deckId];
    return `<div class="fallback">
      <span class="fb-num">${esc(d.mark(c))}</span>
      <span class="fb-name">${esc(c.name_vi || c.name_en)}</span>
      <span class="fb-en">${esc(c.name_en)}</span></div>`;
  }
  function artHtml(deckId, c, hd) {
    const [src, fb] = imgPair(deckId, c, hd);
    return fallbackHtml(deckId, c) +
      (src ? `<img src="${esc(src)}" data-fb="${esc(fb)}" alt="${esc(c.name_en)}" draggable="false" onerror="__fb(this)">` : '');
  }

  /* ---------------- Ba bộ bài ---------------- */
  const SUIT_VI = { wands: 'Bộ Gậy', cups: 'Bộ Cốc', swords: 'Bộ Kiếm', pentacles: 'Bộ Tiền' };
  const GROUP_VI = { symbol: 'Biểu tượng', house: 'Nhà', month: 'Tháng' };

  const DECKS = {
    tarot: {
      id: 'tarot', title: 'Tarot', sub: '78 lá · Rider–Waite', url: 'data/tarot.json',
      round: false, ratio: 1.72, reversible: true, cards: [],
      spreads: [
        { id: 'one', label: 'Một lá', hint: 'Một thông điệp cho hôm nay', count: 1, positions: [] },
        { id: 'three', label: 'Ba lá', hint: 'Quá khứ · Hiện tại · Tương lai', count: 3, positions: ['Quá khứ', 'Hiện tại', 'Tương lai'] }
      ],
      filters: [['all', 'Tất cả'], ['major', 'Ẩn Chính'], ['wands', 'Bộ Gậy'], ['cups', 'Bộ Cốc'], ['swords', 'Bộ Kiếm'], ['pentacles', 'Bộ Tiền']],
      filter: (c, f) => f === 'all' || (f === 'major' ? c.arcana === 'major' : c.suit === f),
      drawPool: cards => cards,
      mark: c => c.arcana === 'major' ? roman(parseInt(String(c.id).replace(/\D/g, ''), 10) || 0) : (SUIT_VI[c.suit] || ''),
      text: (c, rev) => ({
        sub: `${c.name_en} · ${c.arcana === 'major' ? 'Ẩn Chính ' + roman(parseInt(String(c.id).replace(/\D/g, ''), 10) || 0) : (SUIT_VI[c.suit] || '')}`,
        kw: c.keywords || [],
        paras: [esc(rev ? c.reversed : c.upright)],
        quote: c.message
      })
    },
    lenormand: {
      id: 'lenormand', title: 'Lenormand', sub: '36 lá · Petit Lenormand', url: 'data/lenormand.json',
      round: false, ratio: 1.625, reversible: false, cards: [],
      spreads: [
        { id: 'one', label: 'Một lá', hint: 'Câu trả lời ngắn gọn', count: 1, positions: [] },
        { id: 'three', label: 'Ba lá', hint: 'Đọc liền mạch như một câu', count: 3, positions: [] },
        { id: 'five', label: 'Năm lá', hint: 'Lá ở giữa là trọng tâm', count: 5, positions: [] },
        { id: 'nine', label: 'Chín lá', hint: 'Ô vuông 3×3 · lá giữa là trọng tâm', count: 9, positions: [], layout: 'grid', cols: [3] },
        { id: 'gt', label: 'Grand Tableau', hint: 'Toàn cảnh 36 lá', count: 36, positions: [], layout: 'grid', cols: [9, 6, 12, 4] }
      ],
      filters: [['all', 'Tất cả']],
      filter: () => true,
      drawPool: cards => cards,
      mark: c => String(c.number),
      text: c => ({
        sub: `${c.number} · ${c.name_en}`,
        kw: c.keywords || [],
        paras: [esc(c.meaning),
          `<b>Tình cảm</b> — ${esc(c.love)}`,
          `<b>Công việc</b> — ${esc(c.work)}`,
          `<b>Nếu là người</b> — ${esc(c.as_person)}`],
        quote: c.message
      })
    },
    tealeaf: {
      id: 'tealeaf', title: 'Tea Leaf', sub: '200 lá · Lá trà', url: 'data/tealeaf.json',
      round: true, ratio: 1, reversible: false, cards: [], spreads: [],
      filters: [['all', 'Tất cả'], ['symbol', 'Biểu tượng'], ['house', '6 Nhà'], ['month', '12 Tháng']],
      filter: (c, f) => f === 'all' || c.group === f,
      drawPool: cards => cards.filter(c => c.group === 'symbol'),
      mark: c => GROUP_VI[c.group] || '',
      text: c => ({
        sub: `${c.name_en} · ${GROUP_VI[c.group] || ''}`,
        kw: c.keywords || [],
        paras: [esc(c.meaning)],
        quote: c.caption && c.group === 'symbol' ? c.caption : ''
      }),
      onLoad(data) {
        this.spreads = (data.spreads || []).map(sp => {
          const parts = String(sp.name_vi || sp.id).split(' · ');
          const label = parts[1] || parts[0];
          const out = { id: sp.id, label, hint: parts[1] ? parts[0] + (sp.note ? ' — ' + sp.note : '') : (sp.note || ''), positions: sp.positions || [], count: sp.count || 0 };
          if (sp.layout === 'pyramid' && sp.rows) { out.layout = 'pyramid'; out.rows = sp.rows; }
          if (sp.anchors) {
            out.layout = 'anchors'; out.anchors = sp.anchors; out.anchorOrder = sp.anchor_order; out.start = sp.start;
            out.per = sp.per_anchor || [2, 3];
            out.perWord = sp.anchors === 'house' ? 'Mỗi nhà' : 'Mỗi tháng';
          }
          return out;
        });
      }
    }
  };
  const DECK_ORDER = ['tarot', 'lenormand', 'tealeaf'];

  async function loadDeck(id) {
    const d = DECKS[id];
    if (d.loaded) return d;
    const res = await fetch(d.url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(d.url);
    const data = await res.json();
    d.cards = data.cards || [];
    d.byId = new Map(d.cards.map(c => [c.id, c]));
    if (d.onLoad) d.onLoad(data);
    d.loaded = true;
    return d;
  }

  /* ---------------- Trạng thái ---------------- */
  const S = {
    deck: 'tarot',
    spreadOf: { tarot: 'three', lenormand: 'one', tealeaf: 'daily' },
    rev: false,
    per: 2,
    question: '',
    scene: 'threshold',
    hand: [],
    spreadDef: null,
    pool: [],
    need: 0,
    taken: 0,
    busy: false,
    room: { mode: 'library', deck: 'tarot', filter: 'all', q: '' },
    manual: { tarot: [], lenormand: [], tealeaf: [] }
  };
  let journal = readJournal();

  const deck = () => DECKS[S.deck];
  function currentSpread() {
    const d = deck();
    return d.spreads.find(s => s.id === S.spreadOf[S.deck]) || d.spreads[0];
  }

  /* ---------------- Cảnh ---------------- */
  function setScene(name) {
    S.scene = name;
    body.classList.remove('scene-threshold', 'scene-shuffle', 'scene-draw', 'scene-reading');
    body.classList.add('scene-' + name);
    wake();
  }

  /* ---------------- Viền ẩn hiện ---------------- */
  let idleTimer = null;
  function anyOpen() { return document.querySelector('.overlay.open, .focus.open'); }
  function wake() {
    body.classList.remove('idle');
    clearTimeout(idleTimer);
    if ((S.scene === 'reading' || S.scene === 'draw') && !anyOpen()) {
      idleTimer = setTimeout(() => body.classList.add('idle'), 3600);
    }
  }
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev =>
    window.addEventListener(ev, wake, { passive: true }));

  /* ---------------- Dòng gợi ý ---------------- */
  const $cue = $('cue');
  let cueToken = 0;
  function setCue(parts) {
    const token = ++cueToken;
    $cue.classList.remove('show');
    setTimeout(() => {
      if (token !== cueToken) return;
      if (!parts || !parts.length) { $cue.innerHTML = ''; return; }
      $cue.innerHTML = parts.map(p => typeof p === 'string'
        ? `<span>${p}</span>`
        : `<button type="button" data-act="${p.act}"${p.gold ? ' class="gold"' : ''}>${p.label}</button>`
      ).join('<span class="sep">·</span>');
      $cue.classList.add('show');
    }, 380);
  }
  $cue.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'auto') autoPick();
    else if (act === 'flipall') flipAll();
    else if (act === 'read') readThrough();
    else if (act === 'again') beginReading(false);
    else if (act === 'home') goThreshold();
    else if (act === 'reload') location.reload();
  });

  /* ---------------- Ngưỡng cửa ---------------- */
  const $carousel = $('deckCarousel');
  const deckBtns = {};
  DECK_ORDER.forEach(id => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'deck-opt'; b.textContent = DECKS[id].title;
    b.addEventListener('click', () => { if (id !== S.deck) switchDeck(id); });
    deckBtns[id] = b; $carousel.appendChild(b);
  });

  function layoutCarousel(animate) {
    const a = DECK_ORDER.indexOf(S.deck);
    const order = { [DECK_ORDER[(a + 2) % 3]]: 0, [S.deck]: 1, [DECK_ORDER[(a + 1) % 3]]: 2 };
    const before = {};
    if (animate) DECK_ORDER.forEach(id => { before[id] = deckBtns[id].getBoundingClientRect(); });
    DECK_ORDER.forEach(id => {
      deckBtns[id].style.order = order[id];
      deckBtns[id].classList.toggle('active', id === S.deck);
    });
    if (!animate) return;
    DECK_ORDER.forEach(id => {
      const el = deckBtns[id], r = el.getBoundingClientRect();
      const dx = before[id].left - r.left;
      if (Math.abs(dx) < 1) return;
      el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }],
        { duration: 900, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    });
  }

  function renderThreshold(animate) {
    const d = deck();
    layoutCarousel(animate);
    $('deckSub').textContent = d.sub;
    const sp = currentSpread();
    const line = $('spreadLine');
    line.innerHTML = d.spreads.map((s, i) =>
      (i ? '<span class="spread-dot">·</span>' : '') +
      `<button type="button" class="spread-opt${s.id === (sp && sp.id) ? ' active' : ''}" data-sp="${esc(s.id)}">${esc(s.label)}</button>`
    ).join('');
    $('spreadHint').textContent = sp ? sp.hint : '';
    renderOptions();
    const round = d.round;
    $('deckStack').classList.toggle('round', round);
  }
  $('spreadLine').addEventListener('click', e => {
    const b = e.target.closest('[data-sp]');
    if (!b) return;
    S.spreadOf[S.deck] = b.dataset.sp;
    $('spreadLine').querySelectorAll('.spread-opt').forEach(x => x.classList.toggle('active', x === b));
    const sp = currentSpread();
    const hint = $('spreadHint');
    hint.style.opacity = 0;
    setTimeout(() => { hint.textContent = sp.hint; hint.style.opacity = 1; }, 220);
    renderOptions();
  });
  $('spreadHint').style.transition = 'opacity .4s';

  function renderOptions() {
    const d = deck(), sp = currentSpread();
    const box = $('optionsLine');
    let html = '';
    if (d.reversible) {
      html += `<span class="opt-group">Lá ngược
        <button type="button" class="opt-btn${!S.rev ? ' active' : ''}" data-rev="0">Tắt</button>
        <button type="button" class="opt-btn${S.rev ? ' active' : ''}" data-rev="1">Bật</button></span>`;
    }
    if (sp && sp.layout === 'anchors') {
      html += `<span class="opt-group">${esc(sp.perWord)}` +
        sp.per.map(p => `<button type="button" class="opt-btn${S.per === p ? ' active' : ''}" data-per="${p}">${p} lá</button>`).join('') +
        '</span>';
    }
    box.innerHTML = html;
  }
  $('optionsLine').addEventListener('click', e => {
    const r = e.target.closest('[data-rev]'), p = e.target.closest('[data-per]');
    if (r) S.rev = r.dataset.rev === '1';
    if (p) S.per = Number(p.dataset.per);
    if (r || p) renderOptions();
  });

  async function switchDeck(id) {
    S.deck = id;
    try { await loadDeck(id); } catch (e) { showLoadError(); }
    if (!currentSpread() && deck().spreads.length) S.spreadOf[id] = deck().spreads[0].id;
    renderThreshold(true);
  }

  $('deckStack').addEventListener('click', () => beginReading(false));
  $('quickBtn').addEventListener('click', () => beginReading(true));
  $('questionInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); beginReading(false); } });

  function showLoadError() {
    setCue(['Chưa tải được dữ liệu bài', { act: 'reload', label: 'Thử lại', gold: true }]);
  }

  /* ---------------- Xào bài ---------------- */
  async function riffle(quick) {
    const box = $('riffle');
    const d = deck();
    box.classList.toggle('round', d.round);
    box.innerHTML = '';
    const n = 12;
    const cards = [];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'rf-card';
      c.style.transform = `translateY(${-i * 1.2}px)`;
      box.appendChild(c); cards.push(c);
    }
    const breath = $('breathText');
    breath.style.opacity = 0;
    breath.textContent = S.question ? '“' + S.question + '”' : 'Hít một hơi thật sâu…';
    setScene('shuffle');
    await sleep(420);
    breath.style.opacity = 1;
    const loops = quick ? 1 : 2;
    const dur = 1050;
    const spread = Math.min(110, vw() * 0.16);
    cards.forEach((c, i) => {
      const side = i % 2 ? 1 : -1;
      const y = -i * 1.2;
      c.animate([
        { transform: `translate(0, ${y}px) rotate(0deg)` },
        { transform: `translate(${side * spread}px, ${y - 6}px) rotate(${side * 9}deg)`, offset: 0.32 },
        { transform: `translate(${side * spread * 0.85}px, ${y - 4}px) rotate(${side * 5}deg)`, offset: 0.5 },
        { transform: `translate(0, ${y}px) rotate(0deg)`, offset: 0.86 },
        { transform: `translate(0, ${y}px) rotate(0deg)` }
      ], { duration: dur, delay: i * 26, iterations: loops, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' });
    });
    if (!quick) {
      setTimeout(() => {
        breath.style.opacity = 0;
        setTimeout(() => { breath.textContent = '…và nghĩ về điều bạn đang tìm'; breath.style.opacity = 1; }, 600);
      }, 1200);
    }
    await sleep(dur * loops + n * 26 + 120);
  }

  /* ---------------- Bố cục bàn trải ---------------- */
  // Khối = một lá hoặc một nhóm (lá neo + các lá biểu tượng)
  function buildBlocks(hand, sp) {
    const showLabels = hand.some(it => it.pos) && hand.length <= 12;
    const L = showLabels ? 0.34 : 0;
    const R = deck().ratio;
    if (sp && sp.layout === 'anchors') {
      const groups = [];
      hand.forEach((it, i) => { (groups[it.group] = groups[it.group] || []).push(i); });
      const ov = deck().round ? 0.6 : 0.5;
      return {
        type: 'groups', R, L: 0.34,
        blocks: groups.map(idxs => {
          const items = idxs.map((i, k) => ({ i, dx: k * ov, dy: k ? k * 0.07 : 0 }));
          const w = 1 + ov * (idxs.length - 1);
          return { w, h: R + 0.07 * (idxs.length - 1) + 0.34, items };
        })
      };
    }
    return { type: 'cards', R, L, blocks: hand.map((it, i) => ({ w: 1, h: R + L, items: [{ i, dx: 0, dy: 0 }] })) };
  }

  function candidates(spec, sp) {
    const B = spec.blocks, n = B.length;
    const chunk = per => { const rows = []; for (let i = 0; i < n; i += per) rows.push(B.slice(i, i + per)); return rows; };
    if (sp && sp.layout === 'pyramid' && sp.rows) return [sp.rows.map(r => r.map(k => B[k - 1]).filter(Boolean))];
    if (sp && sp.layout === 'grid') return sp.cols.map(c => chunk(c));
    if (spec.type === 'groups') return (n === 6 ? [3, 2, 6, 1] : [4, 3, 6, 2]).map(c => chunk(c));
    const out = [];
    for (let rows = 1; rows <= Math.min(n, 6); rows++) {
      const per = Math.ceil(n / rows), c = chunk(per);
      if (c.length > 1 && c[c.length - 1].length < per / 1.5) continue;
      out.push(c);
    }
    return out;
  }

  function computeLayout(hand, sp, area) {
    const spec = buildBlocks(hand, sp);
    const gx = spec.type === 'groups' ? 0.42 : 0.3;
    const gy = 0.34;
    let best = null;
    candidates(spec, sp).forEach(rows => {
      const rw = rows.map(r => r.reduce((s, b) => s + b.w, 0) + gx * (r.length - 1));
      const rh = rows.map(r => Math.max(...r.map(b => b.h)));
      const W = Math.max(...rw), H = rh.reduce((s, h) => s + h, 0) + gy * (rows.length - 1);
      let scale = Math.min(area.w / W, area.h / H);
      scale = Math.min(scale, area.maxW, (area.h * 0.86) / spec.R);
      const score = scale * (1 - 0.06 * (rows.length - 1));
      if (!best || score > best.score) best = { rows, rw, rh, W, H, scale, score };
    });
    const { rows, rw, rh, H, scale: s } = best;
    const pos = [];
    let y = area.top + (area.h - H * s) / 2;
    rows.forEach((r, ri) => {
      let x = area.left + (area.w - rw[ri] * s) / 2;
      r.forEach(b => {
        b.items.forEach(it => {
          pos[it.i] = { x: x + it.dx * s, y: y + it.dy * s, w: s, h: s * spec.R };
        });
        x += (b.w + gx) * s;
      });
      y += (rh[ri] + gy) * s;
    });
    return pos;
  }

  function readingArea() {
    const narrow = isNarrow();
    const top = narrow ? 78 : 92, bottom = narrow ? 64 : 84;
    const side = narrow ? 14 : Math.max(40, vw() * 0.05);
    return { left: side, top, w: vw() - side * 2, h: vh() - top - bottom, maxW: narrow ? vw() * 0.62 : Math.min(360, vw() * 0.26) };
  }
  function drawArea() {
    const a = readingArea();
    const fanTop = fanGeometry().top;
    a.h = Math.max(120, fanTop - a.top - (isNarrow() ? 26 : 36));
    a.maxW = Math.min(a.maxW, isNarrow() ? 150 : 220);
    return a;
  }

  /* ---------------- Lá bài trên bàn ---------------- */
  const $table = $('table');

  function cardEl(item) {
    const d = deck();
    const el = document.createElement('div');
    el.className = 'card' + (d.round ? ' round' : '') + (item.anchor ? ' anchor' : '') + (item.rev ? ' rev' : '');
    el.innerHTML = `<div class="card-inner"><div class="face back"></div><div class="face front"></div></div>` +
      (item.label ? `<div class="card-label">${esc(item.label)}</div>` : '');
    if (item.card) el.querySelector('.front').innerHTML = artHtml(S.deck, item.card, false);
    el.addEventListener('click', () => onCardClick(item));
    item.el = el;
    return el;
  }
  function place(el, r, rot) {
    el.style.width = r.w + 'px';
    el.style.height = r.h + 'px';
    el.style.setProperty('--w', r.w + 'px');
    el.style.transform = `translate3d(${r.x}px, ${r.y}px, 0) rotate(${rot || 0}deg)`;
  }
  function clearTable() {
    [...$table.children].forEach(el => {
      el.classList.add('leaving');
      el.style.transitionDelay = '0ms';
      el.style.opacity = 0;
      setTimeout(() => el.remove(), 900);
    });
    S.hand = [];
  }
  function relayout() {
    if (!S.hand.length) return;
    const area = S.scene === 'draw' ? drawArea() : readingArea();
    const pos = computeLayout(S.hand, S.spreadDef, area);
    S.hand.forEach((it, i) => {
      if (it.el) place(it.el, pos[i]);
      if (it.ghost) place(it.ghost, pos[i]);
    });
    return pos;
  }

  /* ---------------- Dựng tay bài ---------------- */
  function anchorsFor(sp) {
    const d = deck();
    let anchors = d.cards.filter(c => c.group === sp.anchors);
    if (sp.anchorOrder) anchors = sp.anchorOrder.map(n => anchors.find(a => a.name_en.toLowerCase() === String(n).toLowerCase())).filter(Boolean);
    if (sp.start === 'current-month') { const m = new Date().getMonth(); anchors = anchors.slice(m).concat(anchors.slice(0, m)); }
    return anchors;
  }
  // Khung tay bài: anchors có sẵn, các ô khác chờ rút
  function frameHand(sp) {
    if (sp.layout === 'anchors') {
      const out = [];
      anchorsFor(sp).forEach((a, g) => {
        out.push({ card: a, anchor: true, group: g, label: a.name_vi || a.name_en, pos: a.name_vi || a.name_en });
        for (let k = 0; k < S.per; k++) out.push({ card: null, group: g, pos: a.name_vi || a.name_en });
      });
      return out;
    }
    return Array.from({ length: sp.count }, (_, i) => {
      const p = sp.positions[i] || '';
      return { card: null, pos: p, label: sp.count > 1 ? p : '' };
    });
  }

  /* ---------------- Bắt đầu một lần trải ---------------- */
  async function beginReading(quick) {
    if (S.busy) return;
    S.busy = true;
    try {
      await loadDeck(S.deck);
    } catch (e) { S.busy = false; showLoadError(); return; }
    closeAllOverlays();
    const sp = currentSpread();
    S.spreadDef = sp;
    S.mode = quick ? 'quick' : 'draw';
    S.question = $('questionInput').value.trim();
    $('whisper').textContent = S.question ? '“' + S.question + '”' : '';
    body.classList.toggle('has-question', !!S.question);
    $('brandNow').textContent = `${deck().title} · ${sp.label}`;
    setCue(null);
    clearTable();
    clearFan();
    await riffle(quick);

    const hand = frameHand(sp);
    S.hand = hand;
    if (quick) {
      const pool = shuffled(deck().drawPool(deck().cards));
      let k = 0;
      hand.forEach(it => { if (!it.card) { it.card = pool[k++]; it.rev = deck().reversible && S.rev && coin(); } });
      setScene('reading');
      await dealHand(hand);
      saveReading('quick');
      setCue(['Chạm vào từng lá để lật', { act: 'flipall', label: 'Lật tất cả' }]);
    } else {
      startDraw(hand);
    }
    S.busy = false;
  }

  async function dealHand(hand, faceUp) {
    const pos = computeLayout(hand, S.spreadDef, readingArea());
    const ox = vw() / 2, oy = vh() / 2;
    const stagger = Math.min(110, 1500 / hand.length);
    hand.forEach((it, i) => {
      const el = cardEl(it);
      el.classList.add('no-anim');
      const w = pos[i].w * 0.7, h = pos[i].h * 0.7;
      place(el, { x: ox - w / 2, y: oy - h / 2, w, h }, (rnd(14) - 7));
      el.style.opacity = 0;
      if (it.anchor) el.classList.add('flipped');
      $table.appendChild(el);
    });
    await nextFrame();
    hand.forEach((it, i) => {
      const el = it.el;
      el.classList.remove('no-anim');
      el.style.transitionDelay = (i * stagger) + 'ms';
      el.style.opacity = 1;
      place(el, pos[i]);
    });
    await sleep(hand.length * stagger + 1050);
    hand.forEach(it => { it.el.style.transitionDelay = ''; });
    if (faceUp) await flipAll(true);
  }

  /* ---------------- Rút bài từ quạt ---------------- */
  const $fan = $('fan');
  function fanGeometry() {
    const W = vw(), H = vh(), narrow = isNarrow();
    const d = deck();
    const fw = narrow ? Math.max(38, W * 0.115) : Math.max(44, Math.min(82, W * 0.056));
    const fh = fw * d.ratio;
    const A = narrow ? 74 : 62;
    const half = (A / 2) * Math.PI / 180;
    const rad = (W * (narrow ? 0.44 : 0.42)) / Math.sin(half);
    const drop = rad * (1 - Math.cos(half));
    const bottom = drop + (narrow ? 26 : 30);
    return { fw, fh, A, rad, bottom, top: H - bottom - fh - 26 };
  }
  function clearFan() {
    $fan.classList.remove('leaving');
    $fan.innerHTML = '';
  }
  function layoutFan(intro) {
    const g = fanGeometry();
    const cards = [...$fan.children];
    const N = cards.length;
    cards.forEach((el, i) => {
      el.style.width = g.fw + 'px';
      el.style.height = g.fh + 'px';
      el.style.bottom = g.bottom + 'px';
      el.style.transformOrigin = `50% ${g.fh + g.rad}px`;
      const a = N > 1 ? -g.A / 2 + (g.A * i) / (N - 1) : 0;
      el.dataset.a = a;
      if (!intro) el.style.setProperty('--a', a + 'deg');
    });
    return g;
  }

  function startDraw(hand) {
    const d = deck();
    S.pool = shuffled(d.drawPool(d.cards)).slice(0, 78);
    S.need = hand.filter(it => !it.card).length;
    S.taken = 0;
    setScene('draw');

    // ô chờ + lá neo
    const pos = computeLayout(hand, S.spreadDef, drawArea());
    hand.forEach((it, i) => {
      if (it.card) {
        const el = cardEl(it);
        el.classList.add('no-anim', 'flipped');
        place(el, { x: pos[i].x, y: pos[i].y + 30, w: pos[i].w, h: pos[i].h });
        el.style.opacity = 0;
        $table.appendChild(el);
      } else {
        const gh = document.createElement('div');
        gh.className = 'ghost' + (d.round ? ' round' : '');
        place(gh, pos[i]);
        it.ghost = gh;
        $table.appendChild(gh);
      }
    });

    // quạt
    S.pool.forEach((c, k) => {
      const f = document.createElement('div');
      f.className = 'fan-card' + (d.round ? ' round' : '');
      f.dataset.k = k;
      $fan.appendChild(f);
    });
    const g = layoutFan(true);
    const lift = -(vh() / 2 - g.bottom - g.fh / 2);
    [...$fan.children].forEach(f => { f.style.transition = 'none'; f.style.setProperty('--a', '0deg'); f.style.setProperty('--lift', lift + 'px'); f.style.opacity = 0; });

    requestAnimationFrame(() => requestAnimationFrame(() => {
      const N = $fan.children.length;
      [...$fan.children].forEach((f, i) => {
        f.style.transition = '';
        f.style.transitionDelay = Math.round((i / N) * 650) + 'ms';
        f.style.opacity = 1;
        f.style.setProperty('--a', f.dataset.a + 'deg');
        f.style.removeProperty('--lift');
      });
      hand.forEach((it, i) => {
        if (it.el) {
          it.el.classList.remove('no-anim');
          it.el.style.transitionDelay = (300 + i * 40) + 'ms';
          it.el.style.opacity = 1;
          place(it.el, pos[i]);
        }
        if (it.ghost) setTimeout(() => it.ghost.classList.add('show'), 500 + i * 30);
      });
      setTimeout(() => {
        [...$fan.children].forEach(f => { f.style.transitionDelay = ''; });
        hand.forEach(it => { if (it.el) it.el.style.transitionDelay = ''; });
      }, 1900);
    }));
    drawCue();
  }

  function drawCue() {
    const left = S.need - S.taken;
    if (left <= 0) return;
    const head = S.taken === 0
      ? (S.need === 1 ? 'Chọn một lá bài' : `Chọn ${S.need} lá bài`)
      : `Đã chọn ${S.taken} / ${S.need}`;
    setCue([head, { act: 'auto', label: S.taken ? 'Để vũ trụ chọn nốt' : 'Để vũ trụ chọn giúp' }]);
  }

  $fan.addEventListener('click', e => {
    const f = e.target.closest('.fan-card');
    if (f && !f.classList.contains('taken')) takeFanCard(f);
  });

  function takeFanCard(f) {
    if (S.scene !== 'draw' || S.taken >= S.need) return;
    const slotIdx = S.hand.findIndex(it => !it.card);
    if (slotIdx < 0) return;
    const it = S.hand[slotIdx];
    const d = deck();
    it.card = S.pool[Number(f.dataset.k)];
    it.rev = d.reversible && S.rev && coin();

    const r = f.getBoundingClientRect();
    const g = fanGeometry();
    const a = Number(f.dataset.a) || 0;
    f.classList.add('taken');

    const el = cardEl(it);
    el.classList.add('no-anim');
    place(el, { x: r.left + r.width / 2 - g.fw / 2, y: r.top + r.height / 2 - g.fh / 2, w: g.fw, h: g.fh }, a);
    $table.appendChild(el);
    S.taken++;
    const target = computeLayout(S.hand, S.spreadDef, drawArea())[slotIdx];
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.classList.remove('no-anim');
      place(el, target);
      if (it.ghost) { it.ghost.classList.remove('show'); const gh = it.ghost; it.ghost = null; setTimeout(() => gh.remove(), 900); }
    }));
    if (S.taken >= S.need) finishDraw();
    else drawCue();
  }

  let autoTimer = null;
  function autoPick() {
    if (S.scene !== 'draw') return;
    clearInterval(autoTimer);
    const left = S.need - S.taken;
    const gap = Math.max(45, Math.min(170, 2200 / left));
    autoTimer = setInterval(() => {
      if (S.scene !== 'draw' || S.taken >= S.need) { clearInterval(autoTimer); return; }
      const free = [...$fan.querySelectorAll('.fan-card:not(.taken)')];
      if (!free.length) { clearInterval(autoTimer); return; }
      takeFanCard(free[rnd(free.length)]);
    }, gap);
  }

  async function finishDraw() {
    clearInterval(autoTimer);
    setCue(null);
    await sleep(900);
    $fan.classList.add('leaving');
    await sleep(380);
    setScene('reading');
    relayout();
    saveReading('draw');
    setTimeout(clearFan, 1100);
    await sleep(700);
    setCue(['Chạm vào từng lá để lật', { act: 'flipall', label: 'Lật tất cả' }]);
  }

  /* ---------------- Lật & đọc ---------------- */
  function onCardClick(item) {
    if (S.scene === 'draw') { if (item.anchor) openFocusFromHand(item); return; }
    if (S.scene !== 'reading') return;
    if (!item.anchor && !item.flipped) flip(item);
    else openFocusFromHand(item);
  }
  function flip(item) {
    if (!item.el || item.flipped) return;
    item.flipped = true;
    item.el.classList.add('flipped');
    checkAllFlipped();
  }
  function checkAllFlipped() {
    if (S.hand.every(it => it.anchor || it.flipped)) {
      setCue([{ act: 'read', label: 'Đọc diễn giải', gold: true }, { act: 'again', label: 'Trải lại' }, { act: 'home', label: 'Đổi kiểu trải' }]);
    }
  }
  async function flipAll(silent) {
    const rest = S.hand.filter(it => !it.anchor && !it.flipped);
    const gap = Math.max(40, Math.min(160, 1800 / Math.max(1, rest.length)));
    if (!silent) setCue(null);
    for (const it of rest) { flip(it); await sleep(gap); }
    checkAllFlipped();
  }
  function readThrough() {
    const first = S.hand.find(it => !it.anchor) || S.hand[0];
    if (first) openFocusFromHand(first);
  }

  /* ---------------- Xem chi tiết ---------------- */
  const $focus = $('focus'), $fc = $('focusCard'), $ft = $('focusText');
  const F = { list: [], idx: 0, deckId: 'tarot', srcOf: null, hidden: null, token: 0 };

  function openFocusFromHand(item) {
    const list = S.hand.filter(it => it.card && (it.anchor || it.flipped));
    const idx = Math.max(0, list.indexOf(item));
    openFocus(S.deck, list.map(it => ({ card: it.card, rev: it.rev, pos: it.anchor ? 'Lá neo · ' + (it.card.name_vi || '') : it.pos })), idx, i => list[i] && list[i].el);
  }

  function focusTarget(round) {
    const W = vw(), H = vh();
    const R = round ? 1 : DECKS[F.deckId].ratio;
    if (isNarrow() || W / H < 0.9) {
      const top = 64, availH = H * 0.47 - top;
      let h = Math.min(availH, W * 0.7 * R); let w = h / R;
      if (w > W * 0.78) { w = W * 0.78; h = w * R; }
      return { x: (W - w) / 2, y: top + (availH - h) / 2, w, h };
    }
    const areaL = W * 0.06, areaW = W * 0.42;
    let h = Math.min(H * 0.8, areaW * 0.82 * R); let w = h / R;
    return { x: areaL + (areaW - w) / 2, y: (H - h) / 2, w, h };
  }
  function setRect(el, r) {
    el.style.left = r.x + 'px'; el.style.top = r.y + 'px';
    el.style.width = r.w + 'px'; el.style.height = r.h + 'px';
  }

  function focusLayer(entry) {
    const layer = document.createElement('div');
    layer.className = 'fc-layer';
    layer.innerHTML = artHtml(F.deckId, entry.card, true);
    return layer;
  }

  function renderFocusText(entry) {
    const d = DECKS[F.deckId];
    const t = d.text(entry.card, entry.rev);
    $ft.innerHTML =
      (entry.pos ? `<p class="ft-pos">${esc(entry.pos)}</p>` : '') +
      `<h2 class="ft-title">${esc(entry.card.name_vi || entry.card.name_en)}</h2>` +
      `<p class="ft-sub">${esc(t.sub)}${entry.rev ? '<span class="rev">Ngược</span>' : ''}</p>` +
      (t.kw.length ? `<p class="ft-kw">${t.kw.map(esc).join(' · ')}</p>` : '') +
      '<div class="ft-rule"></div>' +
      t.paras.map(p => `<p class="ft-body">${p}</p>`).join('') +
      (t.quote ? `<p class="ft-quote">“${esc(t.quote)}”</p>` : '');
    $ft.scrollTop = 0;
  }

  function updateNav() {
    const multi = F.list.length > 1;
    $focus.classList.toggle('multi', multi);
    $('focusPrev').disabled = F.idx <= 0;
    $('focusNext').disabled = F.idx >= F.list.length - 1;
    $('focusCount').textContent = multi ? `${F.idx + 1} / ${F.list.length}` : '';
  }

  function hideSource(i) {
    if (F.hidden) F.hidden.style.visibility = '';
    const el = F.srcOf ? F.srcOf(i) : null;
    F.hidden = el || null;
    if (el) el.style.visibility = 'hidden';
  }

  async function openFocus(deckId, list, idx, srcOf) {
    F.token++;
    if (F.hidden) { F.hidden.style.visibility = ''; F.hidden = null; }
    F.deckId = deckId; F.list = list; F.idx = idx; F.srcOf = srcOf || null;
    const entry = list[idx];
    const round = DECKS[deckId].round;
    $fc.className = 'focus-card no-anim' + (round ? ' round' : '') + (entry.rev ? ' rev' : '');
    $fc.innerHTML = '';
    $fc.appendChild(focusLayer(entry));
    renderFocusText(entry);
    $ft.classList.remove('in');
    updateNav();

    const src = srcOf ? srcOf(idx) : null;
    const target = focusTarget(round);
    if (src) {
      const r = src.getBoundingClientRect();
      setRect($fc, { x: r.left, y: r.top, w: r.width, h: r.height });
      $fc.style.opacity = 1;
    } else {
      setRect($fc, { x: target.x, y: target.y + 30, w: target.w, h: target.h });
      $fc.style.opacity = 0;
    }
    $focus.classList.add('open');
    $focus.setAttribute('aria-hidden', 'false');
    hideSource(idx);
    wake();
    await nextFrame();
    $fc.classList.remove('no-anim');
    setRect($fc, target);
    $fc.style.opacity = 1;
    $ft.classList.add('in');
  }

  let navBusy = false;
  async function navFocus(dir) {
    const ni = F.idx + dir;
    if (navBusy || ni < 0 || ni >= F.list.length) return;
    navBusy = true;
    F.idx = ni;
    const entry = F.list[ni];
    $ft.classList.remove('in');
    const old = [...$fc.children];
    const layer = focusLayer(entry);
    layer.style.opacity = 0;
    $fc.appendChild(layer);
    $fc.classList.toggle('rev', !!entry.rev);
    hideSource(ni);
    updateNav();
    await nextFrame();
    layer.style.opacity = 1;
    old.forEach(o => { o.style.opacity = 0; setTimeout(() => o.remove(), 650); });
    setTimeout(() => { renderFocusText(entry); $ft.classList.add('in'); navBusy = false; }, 420);
  }

  function closeFocus() {
    if (!$focus.classList.contains('open')) return;
    $ft.classList.remove('in');
    $focus.classList.remove('open', 'multi');
    $focus.setAttribute('aria-hidden', 'true');
    const src = F.srcOf ? F.srcOf(F.idx) : null;
    if (src) {
      const r = src.getBoundingClientRect();
      setRect($fc, { x: r.left, y: r.top, w: r.width, h: r.height });
      const shown = F.hidden, tok = F.token;
      F.hidden = null;
      setTimeout(() => {
        if (shown && shown !== F.hidden) shown.style.visibility = '';
        if (tok === F.token) $fc.style.opacity = 0;
      }, 950);
    } else {
      $fc.style.opacity = 0;
      if (F.hidden) { F.hidden.style.visibility = ''; F.hidden = null; }
    }
    wake();
  }

  $('focusClose').addEventListener('click', closeFocus);
  $('focusBackdrop').addEventListener('click', closeFocus);
  $('focusPrev').addEventListener('click', () => navFocus(-1));
  $('focusNext').addEventListener('click', () => navFocus(1));
  let touchX = null, touchY = null;
  $focus.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
  $focus.addEventListener('touchend', e => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) navFocus(dx < 0 ? 1 : -1);
    touchX = null;
  }, { passive: true });

  /* ---------------- Lớp phủ ---------------- */
  function openOverlay(id) {
    document.querySelectorAll('.overlay.open').forEach(o => { if (o.id !== id) closeOverlay(o.id); });
    const o = $(id);
    o.classList.add('open');
    o.setAttribute('aria-hidden', 'false');
    wake();
  }
  function closeOverlay(id) {
    const o = $(id);
    o.classList.remove('open');
    o.setAttribute('aria-hidden', 'true');
    wake();
  }
  function closeAllOverlays() {
    document.querySelectorAll('.overlay.open').forEach(o => closeOverlay(o.id));
    closeFocus();
  }
  document.querySelectorAll('.overlay [data-close]').forEach(b =>
    b.addEventListener('click', () => closeOverlay(b.closest('.overlay').id)));
  $('menu').addEventListener('click', e => { if (e.target === $('menu')) closeOverlay('menu'); });

  $('menuBtn').addEventListener('click', () => { renderJournalCount(); openOverlay('menu'); });
  $('brandBtn').addEventListener('click', goThreshold);
  $('menu').addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const go = b.dataset.go;
    if (go === 'threshold') { closeOverlay('menu'); goThreshold(); }
    else if (go === 'library') openRoom('library');
    else if (go === 'manual') openRoom('manual');
    else if (go === 'journal') openJournal();
    else if (go === 'fullscreen') toggleFullscreen();
  });

  function goThreshold() {
    closeAllOverlays();
    clearInterval(autoTimer);
    setCue(null);
    if ($fan.children.length) { $fan.classList.add('leaving'); setTimeout(clearFan, 900); }
    clearTable();
    S.busy = false;
    setScene('threshold');
    renderThreshold(false);
  }

  function toggleFullscreen() {
    const doc = document;
    if (!doc.fullscreenElement) { (doc.documentElement.requestFullscreen || function () {}).call(doc.documentElement); }
    else if (doc.exitFullscreen) doc.exitFullscreen();
    closeOverlay('menu');
  }
  document.addEventListener('fullscreenchange', () => {
    $('fsBtn').textContent = document.fullscreenElement ? 'Thoát toàn màn hình' : 'Toàn màn hình';
  });
  if (!document.documentElement.requestFullscreen) $('fsBtn').parentElement.style.display = 'none';

  /* ---------------- Thư viện & Tự chọn ---------------- */
  const $grid = $('roomGrid');
  let roomList = [];

  async function openRoom(mode) {
    S.room.mode = mode;
    S.room.deck = S.deck;
    S.room.filter = 'all';
    S.room.q = '';
    $('roomSearch').value = '';
    $('deckroom').classList.toggle('manual', mode === 'manual');
    $('roomEyebrow').textContent = mode === 'manual' ? 'Tự chọn' : 'Thư viện';
    openOverlay('deckroom');
    await renderRoom();
  }

  async function renderRoom() {
    const R = S.room;
    try { await loadDeck(R.deck); } catch (e) { $('roomNote').textContent = 'Chưa tải được dữ liệu bài.'; return; }
    const d = DECKS[R.deck];
    $('roomDecks').innerHTML = DECK_ORDER.map(id =>
      `<button type="button" data-deck="${id}" class="${id === R.deck ? 'active' : ''}">${DECKS[id].title}</button>`).join('');
    $('roomFilters').innerHTML = d.filters.length > 1 ? d.filters.map(([id, label]) =>
      `<button type="button" data-f="${id}" class="${id === R.filter ? 'active' : ''}">${label}</button>`).join('') : '';
    const q = R.q.toLowerCase();
    roomList = d.cards.filter(c => d.filter(c, R.filter)).filter(c => !q ||
      [c.name_en, c.name_vi, ...(c.keywords || [])].join(' ').toLowerCase().includes(q));
    $('roomNote').textContent = R.mode === 'manual'
      ? 'Chạm vào đúng những lá bạn đã rút, theo thứ tự.'
      : `${roomList.length} lá`;
    $grid.className = 'room-grid' + (d.round ? ' round' : '') + (R.deck === 'lenormand' ? ' len' : '');
    const picked = S.manual[R.deck];
    $grid.innerHTML = roomList.map((c, i) => {
      const pi = picked.findIndex(p => p.id === c.id);
      return `<button type="button" class="thumb${pi >= 0 ? ' picked' : ''}" data-i="${i}" style="animation-delay:${Math.min(i * 14, 520)}ms">
        <div class="thumb-art">${artHtml(R.deck, c, false)}<span class="pick-no">${pi + 1}</span></div>
        <p class="thumb-name">${esc(c.name_vi || c.name_en)}</p>
        <p class="thumb-en">${esc(c.name_en)}</p></button>`;
    }).join('');
    $grid.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; });
    renderTray();
  }

  $('roomDecks').addEventListener('click', e => {
    const b = e.target.closest('[data-deck]');
    if (!b || b.dataset.deck === S.room.deck) return;
    S.room.deck = b.dataset.deck; S.room.filter = 'all';
    renderRoom();
  });
  $('roomFilters').addEventListener('click', e => {
    const b = e.target.closest('[data-f]');
    if (!b) return;
    S.room.filter = b.dataset.f;
    renderRoom();
  });
  let searchTimer = null;
  $('roomSearch').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { S.room.q = e.target.value.trim(); renderRoom(); }, 180);
  });
  $grid.addEventListener('click', e => {
    const t = e.target.closest('.thumb');
    if (!t) return;
    const i = Number(t.dataset.i);
    if (S.room.mode === 'library') {
      openFocus(S.room.deck, roomList.map(c => ({ card: c, rev: false, pos: '' })), i,
        k => { const el = $grid.querySelector(`.thumb[data-i="${k}"] .thumb-art`); return el; });
    } else {
      togglePick(roomList[i]);
    }
  });

  function togglePick(c) {
    const list = S.manual[S.room.deck];
    const at = list.findIndex(p => p.id === c.id);
    if (at >= 0) list.splice(at, 1); else list.push({ id: c.id, rev: false });
    refreshPicks();
  }
  function refreshPicks() {
    const list = S.manual[S.room.deck];
    $grid.querySelectorAll('.thumb').forEach(t => {
      const c = roomList[Number(t.dataset.i)];
      const pi = list.findIndex(p => p.id === c.id);
      t.classList.toggle('picked', pi >= 0);
      t.querySelector('.pick-no').textContent = pi + 1;
    });
    renderTray();
  }
  function renderTray() {
    const d = DECKS[S.room.deck];
    const list = S.manual[S.room.deck];
    $('trayChips').innerHTML = list.length ? list.map((p, i) => {
      const c = d.byId.get(p.id);
      return `<span class="chip"><i>${i + 1}</i>${esc(c ? (c.name_vi || c.name_en) : p.id)}` +
        (d.reversible ? `<button type="button" class="chip-rev${p.rev ? ' on' : ''}" data-rev="${i}">Ngược</button>` : '') +
        `<button type="button" class="chip-x" data-x="${i}" aria-label="Bỏ lá này">✕</button></span>`;
    }).join('') : '<span class="tray-empty">Chưa chọn lá nào</span>';
    $('trayGo').style.visibility = list.length ? 'visible' : 'hidden';
    $('trayClear').style.visibility = list.length ? 'visible' : 'hidden';
  }
  $('trayChips').addEventListener('click', e => {
    const list = S.manual[S.room.deck];
    const r = e.target.closest('[data-rev]'), x = e.target.closest('[data-x]');
    if (r) { const p = list[Number(r.dataset.rev)]; p.rev = !p.rev; renderTray(); }
    if (x) { list.splice(Number(x.dataset.x), 1); refreshPicks(); }
  });
  $('trayClear').addEventListener('click', () => { S.manual[S.room.deck] = []; refreshPicks(); });
  $('trayGo').addEventListener('click', () => {
    const d = DECKS[S.room.deck];
    const list = S.manual[S.room.deck];
    if (!list.length) return;
    const items = list.map((p, i) => ({ card: d.byId.get(p.id), rev: !!p.rev, pos: `Lá thứ ${i + 1}`, label: list.length > 1 ? `Lá ${i + 1}` : '' })).filter(it => it.card);
    S.manual[S.room.deck] = [];
    presentHand(S.room.deck, items, { id: 'manual', label: 'Tự chọn', positions: [] }, 'manual');
  });

  async function presentHand(deckId, items, sp, mode, question) {
    closeAllOverlays();
    clearInterval(autoTimer);
    if ($fan.children.length) { $fan.classList.add('leaving'); setTimeout(clearFan, 900); }
    clearTable();
    S.deck = deckId;
    S.spreadDef = sp;
    S.mode = mode;
    S.question = question != null ? question : '';
    $('whisper').textContent = S.question ? '“' + S.question + '”' : '';
    body.classList.toggle('has-question', !!S.question);
    $('brandNow').textContent = `${DECKS[deckId].title} · ${sp.label}`;
    setCue(null);
    S.hand = items;
    setScene('reading');
    await sleep(500);
    await dealHand(items, true);
    if (mode === 'manual') saveReading('manual');
  }

  /* ---------------- Nhật ký ---------------- */
  function readJournal() {
    try { const j = JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]'); return Array.isArray(j) ? j : []; }
    catch (e) { return []; }
  }
  function writeJournal() {
    try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal.slice(0, 80))); } catch (e) {}
    renderJournalCount();
  }
  function renderJournalCount() { $('journalCount').textContent = journal.length ? journal.length : ''; }

  function saveReading(mode) {
    const d = deck(), sp = S.spreadDef;
    const items = S.hand.filter(it => it.card);
    if (!items.length) return;
    journal.unshift({
      id: Date.now() + '-' + rnd(9999),
      time: new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }),
      deckId: S.deck, deckTitle: d.title,
      spreadId: sp ? sp.id : '', spreadLabel: sp ? (sp.id === 'manual' ? `Tự chọn (${items.length} lá)` : sp.label) : '',
      mode, question: S.question || '',
      per: S.per,
      cards: items.map(it => ({
        cardId: it.card.id, name_en: it.card.name_en, name_vi: it.card.name_vi || '',
        reversed: !!it.rev, anchor: !!it.anchor, group: it.group, pos: it.pos || ''
      }))
    });
    writeJournal();
  }

  function openJournal() {
    renderJournal();
    $('journalClear').classList.remove('armed');
    $('journalClear').textContent = 'Xoá toàn bộ nhật ký';
    openOverlay('journal');
  }
  function renderJournal() {
    const list = $('journalList');
    $('journalClear').style.display = journal.length ? '' : 'none';
    if (!journal.length) { list.innerHTML = '<li class="j-empty">Chưa có lần trải bài nào được ghi lại.</li>'; return; }
    list.innerHTML = journal.map((j, i) => `
      <li class="j-item" style="animation-delay:${Math.min(i * 50, 600)}ms">
        <p class="j-meta">${esc(j.time)} · ${esc(j.deckTitle)} · ${esc(j.spreadLabel)}</p>
        ${j.question ? `<p class="j-q">“${esc(j.question)}”</p>` : ''}
        <p class="j-cards">${(j.cards || []).filter(c => !c.anchor).map(c =>
          esc(c.name_vi || c.name_en) + (c.reversed ? ' <span class="r">(ngược)</span>' : '')).join(' · ')}</p>
        <div class="j-actions">
          <button type="button" class="gold-link" data-open="${i}">Mở lại</button>
          <button type="button" class="text-link j-del" data-del="${i}">Xoá</button>
        </div>
      </li>`).join('');
  }
  $('journalList').addEventListener('click', async e => {
    const o = e.target.closest('[data-open]'), del = e.target.closest('[data-del]');
    if (del) { journal.splice(Number(del.dataset.del), 1); writeJournal(); renderJournal(); return; }
    if (!o) return;
    const j = journal[Number(o.dataset.open)];
    if (!j || !DECKS[j.deckId]) return;
    try { await loadDeck(j.deckId); } catch (err) { return; }
    const d = DECKS[j.deckId];
    const sp = d.spreads.find(s => s.id === j.spreadId || s.count === j.spreadId) || { id: 'manual', label: j.spreadLabel || 'Nhật ký', positions: [] };
    const isAnchors = sp.layout === 'anchors';
    const n = (j.cards || []).filter(c => !c.anchor).length;
    let k = 0;
    const items = (j.cards || []).map(c => {
      const card = d.byId.get(c.cardId);
      if (!card) return null;
      if (c.anchor) return { card, anchor: true, group: c.group, label: card.name_vi || card.name_en, pos: card.name_vi || card.name_en };
      const pos = c.pos || (isAnchors ? '' : (sp.positions && sp.positions[k]) || '');
      k++;
      return { card, rev: !!c.reversed, group: c.group, pos, label: (!isAnchors && n > 1 && n <= 12) ? pos : '' };
    }).filter(Boolean);
    if (isAnchors && items.some(it => it.group == null)) return;
    presentHand(j.deckId, items, sp, 'journal', j.question || '');
  });
  $('journalClear').addEventListener('click', e => {
    const b = e.currentTarget;
    if (!b.classList.contains('armed')) {
      b.classList.add('armed'); b.textContent = 'Chạm lần nữa để xoá hết';
      setTimeout(() => { b.classList.remove('armed'); b.textContent = 'Xoá toàn bộ nhật ký'; }, 3500);
      return;
    }
    journal = []; writeJournal(); renderJournal();
  });

  /* ---------------- Bàn phím ---------------- */
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') { if (e.key === 'Escape') e.target.blur(); return; }
    if ($focus.classList.contains('open')) {
      if (e.key === 'Escape') closeFocus();
      else if (e.key === 'ArrowRight') navFocus(1);
      else if (e.key === 'ArrowLeft') navFocus(-1);
      return;
    }
    const open = document.querySelector('.overlay.open');
    if (open) { if (e.key === 'Escape') closeOverlay(open.id); return; }
    if (S.scene === 'reading' && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      const next = S.hand.find(it => !it.anchor && !it.flipped);
      if (next) flip(next); else readThrough();
    }
  });

  /* ---------------- Đổi kích thước ---------------- */
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (S.scene === 'draw') { layoutFan(false); relayout(); }
      else if (S.scene === 'reading') relayout();
      if ($focus.classList.contains('open')) setRect($fc, focusTarget(DECKS[F.deckId].round));
      sizeDust();
    }, 140);
  });

  /* ---------------- Bụi sáng ---------------- */
  const canvas = $('dust'), ctx = canvas.getContext('2d');
  let motes = [], dpr = 1;
  function sizeDust() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = vw() * dpr; canvas.height = vh() * dpr;
    const count = isNarrow() ? 34 : 70;
    motes = Array.from({ length: count }, () => ({
      x: Math.random() * vw(), y: Math.random() * vh(),
      r: 0.4 + Math.random() * 1.4, vy: 0.04 + Math.random() * 0.16, vx: (Math.random() - 0.5) * 0.08,
      t: Math.random() * Math.PI * 2, s: 0.004 + Math.random() * 0.01
    }));
  }
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick() {
    if (!document.hidden) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw(), vh());
      for (const m of motes) {
        m.y -= m.vy; m.x += m.vx; m.t += m.s;
        if (m.y < -5) { m.y = vh() + 5; m.x = Math.random() * vw(); }
        const a = 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(m.t));
        ctx.beginPath();
        ctx.fillStyle = `rgba(232, 205, 150, ${a})`;
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (!still) requestAnimationFrame(tick);
  }
  sizeDust();
  tick();

  /* ---------------- Khởi động ---------------- */
  renderJournalCount();
  Promise.all(DECK_ORDER.map(id => loadDeck(id).catch(() => null))).then(() => {
    renderThreshold(false);
    if (!DECKS.tarot.loaded) showLoadError();
  });
  renderThreshold(false);
})();
