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
  // Cản lưu ảnh lá bài: chặn chuột phải, kéo-thả và menu nhấn giữ trên vùng có ảnh
  (function guardImages() {
    const onArt = t => t && t.closest && t.closest('img, .face, .focus-card, .thumb-art, .fl-front, .card, .flash-card');
    document.addEventListener('contextmenu', e => { if (onArt(e.target)) e.preventDefault(); });
    document.addEventListener('dragstart', e => { if (onArt(e.target)) e.preventDefault(); });
  })();

  window.__fb = function (img) {
    const fb = img.dataset.fb;
    if (fb) { img.dataset.fb = ''; img.src = fb; } else img.remove();
  };
  function fallbackHtml(deckId, c) {
    const d = DECKS[deckId];
    return `<div class="fallback">
      <span class="fb-num">${esc(d.mark(c))}</span>
      <span class="fb-name">${esc(c.name_en)}</span>
      <span class="fb-en">${esc(c.name_vi || '')}</span></div>`;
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
        { id: 'three', label: 'Ba lá', hint: 'Quá khứ · Hiện tại · Tương lai', count: 3, positions: ['Quá khứ', 'Hiện tại', 'Tương lai'] },
        {
          id: 'decision', label: 'Ra quyết định', hint: 'Lựa chọn A và lựa chọn B · 5 lá', count: 5,
          positions: ['Bản chất vấn đề hiện tại', 'Diễn biến nếu chọn A', 'Kết quả nếu chọn A', 'Diễn biến nếu chọn B', 'Kết quả nếu chọn B'],
          labels: ['Vấn đề', 'A · Diễn biến', 'A · Kết quả', 'B · Diễn biến', 'B · Kết quả'],
          layout: 'coords', coords: [[1, 0.5], [0, 0], [0, 1], [2, 0], [2, 1]]
        },
        {
          id: 'love', label: 'Tình cảm', hint: 'Bạn · Đối phương · Kết nối · Thử thách · Hướng đi', count: 5,
          positions: ['Năng lượng, cảm xúc của bạn', 'Năng lượng, cảm xúc của đối phương', 'Điểm kết nối chung', 'Thử thách cần tháo gỡ', 'Hướng phát triển sắp tới'],
          labels: ['Bạn', 'Đối phương', 'Kết nối', 'Thử thách', 'Hướng đi'],
          layout: 'coords', coords: [[0, 0], [2, 0], [1, 0], [0.5, 1], [1.5, 1]]
        },
        {
          id: 'celtic', label: 'Celtic Cross', hint: 'Thập tự Celtic · 10 lá toàn diện', count: 10,
          positions: ['Hiện tại — tâm điểm', 'Thử thách chắn ngang', 'Gốc rễ tiềm thức', 'Quá khứ vừa qua', 'Mục tiêu, suy nghĩ ý thức', 'Tương lai gần', 'Thái độ của bạn', 'Môi trường, người xung quanh', 'Hy vọng & nỗi sợ', 'Kết quả tổng hợp'],
          labels: ['', '', '', '', '', '', '', '', '', ''],
          layout: 'coords', rowStep: 'card',
          coords: [[1, 1.5], [1, 1.5], [1, 2.5], [0, 1.5], [1, 0.5], [2, 1.5], [3.35, 3], [3.35, 2], [3.35, 1], [3.35, 0]],
          rot: { 1: 90 }, gx: 0.62
        }
      ],
      filters: [['all', 'Tất cả'], ['major', 'Ẩn Chính'], ['wands', 'Bộ Gậy'], ['cups', 'Bộ Cốc'], ['swords', 'Bộ Kiếm'], ['pentacles', 'Bộ Tiền']],
      filter: (c, f) => f === 'all' || (f === 'major' ? c.arcana === 'major' : c.suit === f),
      drawPool: cards => cards,
      mark: c => c.arcana === 'major' ? roman(parseInt(String(c.id).replace(/\D/g, ''), 10) || 0) : (SUIT_VI[c.suit] || ''),
      text(c, rev) {
        const major = c.arcana === 'major';
        const num = parseInt(String(c.id).replace(/\D/g, ''), 10) || 0;
        const ex = this.extra || {};
        const sections = [];
        // Ý nghĩa
        let mean = '';
        const lead = rev ? c.rev_short : c.up_short;
        if (lead) mean += `<p class="ft-lead">${esc(lead)}</p>`;
        const long = major ? (rev ? c.rev_long : c.up_long) : '';
        mean += `<p class="ft-body">${esc(long || (rev ? c.reversed : c.upright))}</p>`;
        if (c.advice) mean += `<p class="ft-body"><b>Lời khuyên</b> — ${esc(c.advice)}</p>`;
        sections.push({ id: 'mean', label: 'Ý nghĩa', html: mean });
        // Ngữ cảnh
        if (c.ctx && Object.keys(c.ctx).length) {
          sections.push({
            id: 'ctx', label: 'Ngữ cảnh',
            html: Object.entries(c.ctx).map(([k, v]) =>
              `<p class="ft-body"><b>${esc(k)}</b> — ${esc(rev ? (v.rev || v.up) : v.up)}</p>` +
              (v.rev ? `<p class="ft-other">${rev ? 'Khi xuôi' : 'Khi ngược'}: ${esc(rev ? v.up : v.rev)}</p>` : '')).join('')
          });
        }
        // Biểu tượng
        let sym = '';
        if (major && c.symbol) sym += `<p class="ft-body">${esc(c.symbol)}</p>`;
        if (!major && ex.suits && ex.suits[c.suit]) {
          const s = ex.suits[c.suit];
          sym += `<p class="ft-body"><b>${esc(SUIT_VI[c.suit])}</b> — ${esc(s.element)}. ${esc(s.domain)}</p>` +
            `<p class="ft-body"><b>Tốc độ</b> — ${esc(s.speed)}</p>`;
        }
        if (!major && ex.numbers) {
          const keys = Object.keys(ex.numbers);
          const k = keys[num - 1];
          if (k) sym += `<p class="ft-body"><b>${esc(k)}</b> — ${esc(ex.numbers[k])}</p>`;
        }
        if (sym) sections.push({ id: 'sym', label: 'Biểu tượng', html: sym });
        const tags = [];
        if (c.element) tags.push(c.element);
        else if (ex.suits && ex.suits[c.suit]) tags.push(ex.suits[c.suit].element.replace(/\s*\(.*\)/, ''));
        return {
          sub: `${c.name_vi || ''} · ${major ? 'Ẩn Chính ' + roman(num) : (SUIT_VI[c.suit] || '')}`,
          tags,
          kw: (rev ? c.kw_rev : c.kw_up) || c.keywords || [],
          sections,
          quote: c.message
        };
      }
    },
    lenormand: {
      id: 'lenormand', title: 'Lenormand', sub: '36 lá · Petit Lenormand', url: 'data/lenormand.json',
      round: false, ratio: 1.625, reversible: false, cards: [],
      sig: true, sigQuick: c => LEN_QUICK.indexOf(c.number),
      spreads: [
        { id: 'one', label: 'Một lá', hint: 'Câu trả lời ngắn gọn', count: 1, positions: [] },
        { id: 'three', label: 'Ba lá', hint: 'Đọc liền mạch như một câu', count: 3, positions: [] },
        { id: 'five', label: 'Năm lá', hint: 'Lá ở giữa là trọng tâm', count: 5, positions: [] },
        { id: 'nine', label: 'Chín lá', hint: 'Ô vuông 3×3 · lá giữa là trọng tâm', count: 9, positions: [], layout: 'grid', cols: [3] },
        { id: 'gt', label: 'Grand Tableau 9×4', hint: 'Toàn cảnh 36 lá · 4 hàng, mỗi hàng 9 lá', count: 36, positions: [], labels: [], houses: true, names: true, layout: 'grid', cols: [9] },
        { id: 'gt84', label: 'Grand Tableau 8×4+4', hint: 'Bố cục truyền thống · 4 hàng 8 lá + 4 lá cuối là hàng định mệnh', count: 36, positions: [], labels: [], houses: true, names: true, layout: 'grid', cols: [8] }
      ],
      filters: [['all', 'Tất cả']],
      filter: () => true,
      drawPool: cards => cards,
      mark: c => String(c.number),
      pairKey: (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`,
      text(c, rev, entry) {
        const ex = this.extra || {};
        const pairs = ex.pairs || {};
        const sections = [];
        sections.push({ id: 'mean', label: 'Ý nghĩa', html: `<p class="ft-body">${esc(c.overview || c.meaning)}</p>` });
        const ctx = c.ctx || { 'Tình cảm': c.love, 'Công việc': c.work, 'Con người': c.as_person };
        sections.push({
          id: 'ctx', label: 'Ngữ cảnh',
          html: Object.entries(ctx).filter(([, v]) => v).map(([k, v]) => `<p class="ft-body"><b>${esc(k)}</b> — ${esc(v)}</p>`).join('')
        });
        // Cặp bài: những lá đang nằm cạnh trên bàn trước, rồi toàn bộ cặp trong sách
        const byNum = new Map(this.cards.map(x => [x.number, x]));
        const nearby = (entry && entry.neighbors || []).map(n => n.number).filter(n => pairs[this.pairKey(c.number, n)]);
        const all = Object.keys(pairs).map(k => k.split('-').map(Number)).filter(([a, b]) => a === c.number || b === c.number)
          .map(([a, b]) => (a === c.number ? b : a)).sort((a, b) => a - b);
        const row = (n, on) => {
          const o = byNum.get(n);
          return `<p class="ft-pair${on ? ' on' : ''}"><b>+ ${esc(o ? o.name_en : n)}</b> — ${esc(pairs[this.pairKey(c.number, n)])}</p>`;
        };
        let ph = '';
        if (nearby.length) ph += '<p class="ft-note">Đang nằm cạnh lá này trên bàn</p>' + nearby.map(n => row(n, true)).join('');
        const rest = all.filter(n => !nearby.includes(n));
        if (rest.length) ph += (nearby.length ? '<p class="ft-note">Các cặp khác trong sách</p>' : '') + rest.map(n => row(n, false)).join('');
        if (ph) sections.push({ id: 'pairs', label: 'Cặp bài', count: nearby.length, html: ph });
        const tags = [c.tone, c.playing ? 'Bài Tây ' + c.playing : '', c.timing ? '⏳ ' + c.timing : ''].filter(Boolean);
        return { sub: `${c.number} · ${c.name_vi || ''}`, tags, kw: c.kw_full || c.keywords || [], sections, quote: c.message };
      }
    },
    tealeaf: {
      id: 'tealeaf', title: 'Tea Leaf', sub: '200 lá · Lá trà', url: 'data/tealeaf.json',
      round: true, ratio: 1, reversible: false, cards: [], spreads: [],
      sig: true, sigQuick: c => TEA_QUICK.indexOf(c.name_en),
      filters: [['all', 'Tất cả'], ['symbol', 'Biểu tượng'], ['house', '6 Nhà'], ['month', '12 Tháng']],
      filter: (c, f) => f === 'all' || c.group === f,
      drawPool: cards => cards.filter(c => c.group === 'symbol'),
      mark: c => GROUP_VI[c.group] || '',
      text: c => {
        const sections = [{ id: 'mean', label: 'Ý nghĩa', html: `<p class="ft-body">${esc(c.interp || c.meaning)}</p>` }];
        if (c.ctx && Object.keys(c.ctx).length) {
          sections.push({ id: 'ctx', label: 'Ngữ cảnh', html: Object.entries(c.ctx).map(([k, v]) => `<p class="ft-body"><b>${esc(k)}</b> — ${esc(v)}</p>`).join('') });
        }
        return {
          sub: `${c.name_vi || ''} · ${GROUP_VI[c.group] || ''}`,
          tags: [c.tone].filter(t => t && !['Thời gian', 'Cung chiêm tinh'].includes(t)),
          kw: c.kw_core ? [c.kw_core] : (c.keywords || []),
          sections,
          quote: c.caption && c.group === 'symbol' ? c.caption : ''
        };
      },
      onLoad(data) {
        this.spreads = (data.spreads || []).map(sp => {
          const parts = String(sp.name_vi || sp.id).split(' · ');
          const label = parts[1] || parts[0];
          const out = { id: sp.id, label, hint: parts[1] ? parts[0] + (sp.note ? ' — ' + sp.note : '') : (sp.note || ''), positions: (sp.positions || []).map(p => typeof p === 'string' ? p : (p && p.label) || ''), count: sp.count || 0 };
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
  const LEN_QUICK = [28, 29, 24, 25, 14, 34, 4, 13];
  const TEA_QUICK = ['Man', 'Woman', 'Dark Man', 'Dark Woman', 'Fair Man', 'Fair Woman', 'Older Man', 'Older Woman', 'Younger Man', 'Younger Woman', 'Heart', 'Ring'];
  // Kiểu "Tự do" chỉ có khi nhập trải bài: bao nhiêu lá cũng được
  const FREE = { id: 'free', label: 'Tự do', hint: 'Nhập bao nhiêu lá cũng được', count: 0, positions: [], free: true };
  const MAX_SIG = 2;

  async function loadDeck(id) {
    const d = DECKS[id];
    if (d.loaded) return d;
    const res = await fetch(d.url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(d.url);
    const data = await res.json();
    d.cards = data.cards || [];
    d.byId = new Map(d.cards.map(c => [c.id, c]));
    d.extra = { suits: data.suits, numbers: data.numbers, pairs: data.pairs };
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
    entry: false,
    target: null
  };
  let journal = readJournal();

  const deck = () => DECKS[S.deck];
  const spreadsFor = d => S.entry ? d.spreads.concat(FREE) : d.spreads;
  function currentSpread() {
    const list = spreadsFor(deck());
    return list.find(s => s.id === S.spreadOf[S.deck]) || list[0];
  }

  /* ---------------- Cảnh ---------------- */
  function setScene(name) {
    S.scene = name;
    body.classList.remove('scene-threshold', 'scene-shuffle', 'scene-draw', 'scene-reading', 'scene-entry');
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
    else if (act === 'again') S.mode === 'manual' ? beginEntry() : beginReading(false);
    else if (act === 'home') goThreshold(S.mode === 'manual');
    else if (act === 'entrydone') finishEntry();
    else if (act === 'entrycancel') goThreshold(true);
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
    body.classList.toggle('entry-mode', S.entry);
    line.innerHTML = spreadsFor(d).map((s, i) =>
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
    if (d.reversible && !S.entry) {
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
    if (!spreadsFor(deck()).some(s => s.id === S.spreadOf[id]) && deck().spreads.length) S.spreadOf[id] = deck().spreads[0].id;
    renderThreshold(true);
  }

  $('deckStack').addEventListener('click', () => S.entry ? beginEntry() : beginReading(false));
  $('quickBtn').addEventListener('click', () => beginReading(true));
  $('questionInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (S.entry) e.target.blur(); else beginReading(false); } });
  $('nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  // Tên người xem: khi chạm vào ô Tên, hiện các tên đã dùng gần đây để chọn nhanh
  function recentNames() {
    const seen = new Set(), out = [];
    journal.forEach(j => { const n = (j.name || '').trim(); if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); } });
    return out;
  }
  $('nameInput').addEventListener('focus', () => {
    const names = recentNames().slice(0, 6);
    $('whoRecent').innerHTML = names.map(n => `<button type="button" data-name="${esc(n)}">${esc(n)}</button>`).join('');
    $('whoRecent').classList.toggle('show', names.length > 0);
  });
  $('nameInput').addEventListener('blur', () => setTimeout(() => $('whoRecent').classList.remove('show'), 180));
  $('whoRecent').addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-name]');
    if (!b) return;
    e.preventDefault();
    $('nameInput').value = b.dataset.name;
    $('nameInput').blur();
  });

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
  function buildBlocks(hand, sp, cap) {
    const showLabels = hand.some(it => it.label);
    const L = cap ? 0.24 : (showLabels ? 0.34 : 0);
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

  function coordsLayout(hand, sp, area) {
    const R = deck().ratio;
    const showLabels = hand.some(it => it.label);
    const L = showLabels ? 0.34 : 0;
    const gx = 0.3, gy = 0.34;
    const cw = 1 + (sp.gx || gx), ch = sp.rowStep === 'card' ? R + 0.18 : R + L + gy;
    const cs = sp.coords;
    const maxX = Math.max(...cs.map(c => c[0])), maxY = Math.max(...cs.map(c => c[1]));
    const W = maxX * cw + 1, H = maxY * ch + R + L;
    const s = Math.min(area.w / W, area.h / H, area.maxW, (area.h * 0.86) / R);
    const ox = area.left + (area.w - W * s) / 2, oy = area.top + (area.h - H * s) / 2;
    return hand.map((it, i) => {
      const c = cs[i] || [0, 0];
      return { x: ox + c[0] * cw * s, y: oy + c[1] * ch * s, w: s, h: s * R };
    });
  }

  function computeLayout(hand, sp, area) {
    if (sp && sp.layout === 'coords' && sp.coords && hand.length === sp.coords.length) return coordsLayout(hand, sp, area);
    const big = hand.length > 12;
    const wantCap = !!(sp && sp.names);
    let best = layoutPass(hand, sp, area, wantCap, big);
    if (wantCap && best.scale < 64) best = layoutPass(hand, sp, area, false, big);
    $table.classList.toggle('big', big);
    $table.classList.toggle('namecaps', wantCap && best.cap);
    return best.pos;
  }

  function layoutPass(hand, sp, area, cap, big) {
    const spec = buildBlocks(hand, sp, cap);
    const pyr = sp && sp.layout === 'pyramid';
    // Kim tự tháp lá tròn: xếp so le kiểu tổ ong (hàng dưới lọt vào khe hàng trên) để lá to hơn
    const hex = pyr && deck().round && !spec.L;
    let gx = spec.type === 'groups' ? 0.42 : (big ? 0.16 : 0.3);
    if (hex) gx = 0.1;
    const gy = hex ? (1 + gx) * 0.866 + 0.02 - 1 : pyr ? 0.2 : (big ? (cap ? 0.1 : 0.14) : 0.34);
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
    const { rows, rh, H, scale: s } = best;
    let rw = best.rw;
    // Bàn nhiều lá: nếu chiều cao đã giới hạn cỡ lá mà hai bên còn dư chỗ, nới khoảng cách ngang cho thoáng
    if (big && !hex) {
      const maxCols = Math.max(...rows.map(r => r.length));
      const spare = area.w / s - best.W;
      if (maxCols > 1 && spare > 0) {
        gx = Math.min(gx + spare / (maxCols - 1), 0.5);
        rw = rows.map(r => r.reduce((t, b) => t + b.w, 0) + gx * (r.length - 1));
      }
    }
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
    return { pos, scale: s, cap };
  }

  function readingArea() {
    const narrow = isNarrow();
    const big = S.hand.length > 12 && S.scene !== 'draw' && S.scene !== 'entry';
    // Kim tự tháp: đỉnh chỉ có 1 lá ở giữa nên được phép lên cao hơn, dành chỗ cho lá to
    const pyr = !narrow && S.spreadDef && S.spreadDef.layout === 'pyramid';
    const top = narrow ? 78 : (pyr ? 58 : (big ? 84 : 92)), bottom = narrow ? 64 : (pyr ? 70 : (big ? 66 : 84));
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

  function entryArea() {
    const a = readingArea();
    const top = $strip.getBoundingClientRect().top || vh() - 170;
    a.h = Math.max(120, top - a.top - (isNarrow() ? 40 : 52));
    a.maxW = Math.min(a.maxW, isNarrow() ? 150 : 220);
    return a;
  }
  const sceneArea = () => S.scene === 'draw' ? drawArea() : S.scene === 'entry' ? entryArea() : readingArea();

  /* ---------------- Lá bài trên bàn ---------------- */
  const $table = $('table');

  function cardEl(item) {
    const d = deck();
    const el = document.createElement('div');
    const cap = !item.label && item.card && S.spreadDef && S.spreadDef.names;
    el.className = 'card' + (d.round ? ' round' : '') + (item.anchor ? ' anchor' : '') + (item.rev ? ' rev' : '') + (cap ? ' namecap' : '') + (item.sig ? ' sig' : '');
    el.innerHTML = `<div class="card-inner"><div class="face back"></div><div class="face front"></div></div><span class="sig-mark" aria-hidden="true">✦</span>` +
      (item.label ? `<div class="card-label">${esc(item.label)}</div>` : '') +
      (cap ? `<div class="card-label">${esc(item.card.name_en)}</div>` : '');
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
    const pos = computeLayout(S.hand, S.spreadDef, sceneArea());
    S.hand.forEach((it, i) => {
      if (it.el) place(it.el, pos[i], it.rot);
      if (it.ghost) place(it.ghost, pos[i], it.rot);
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
        out.push({ card: a, anchor: true, group: g, label: a.name_en, pos: a.name_en });
        for (let k = 0; k < S.per; k++) out.push({ card: null, group: g, pos: a.name_en });
      });
      return out;
    }
    const hand = Array.from({ length: sp.count }, (_, i) => {
      let p = sp.positions[i] || '';
      if (sp.houses) { const h = deck().cards.find(c => c.number === i + 1); p = `Nhà ${i + 1}${h ? ' · ' + h.name_en : ''}`; }
      return { card: null, pos: p, label: sp.labels ? (sp.labels[i] || '') : (sp.count > 1 ? p : ''), rot: (sp.rot && sp.rot[i]) || 0 };
    });
    trimLabels(hand);
    return hand;
  }

  // Bỏ chữ dưới lá nếu nhiều lá mà chữ dài (tránh chồng chữ, để lá to hơn)
  function trimLabels(hand) {
    const labels = hand.filter(it => !it.anchor).map(it => it.label || '');
    const longest = Math.max(0, ...labels.map(l => l.length));
    if (labels.length > 5 && longest > 10) hand.forEach(it => { if (!it.anchor) it.label = ''; });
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
    S.name = $('nameInput').value.trim();
    S.entryId = null;
    showWhisper();
    $('brandNow').textContent = `${deck().title} · ${sp.label}`;
    setCue(null);
    clearTable();
    clearFan();
    clearStrip();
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
      place(el, pos[i], it.rot);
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
        place(makeGhost(it), pos[i], it.rot);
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
          place(it.el, pos[i], it.rot);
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
      place(el, target, it.rot);
      if (it.ghost) { it.ghost.classList.remove('show'); const gh = it.ghost; it.ghost = null; setTimeout(() => gh.remove(), 900); }
    }));
    if (S.taken >= S.need) finishDraw();
    else drawCue();
  }

  /* ---------------- Ô trống & lá chủ thể ---------------- */
  // Ô trống: khi rút bài, chạm để đặt lá chủ thể; khi nhập trải bài, chạm để chọn chỗ cho lá tiếp theo
  function makeGhost(it) {
    const gh = document.createElement('div');
    const canSig = S.scene === 'draw' && sigAllowed();
    gh.className = 'ghost' + (deck().round ? ' round' : '') + (canSig || S.scene === 'entry' ? ' tap' : '') + (canSig ? ' sigable' : '');
    gh.addEventListener('click', () => onGhostClick(it));
    it.ghost = gh;
    $table.appendChild(gh);
    return gh;
  }
  function dropGhost(it) {
    if (!it.ghost) return;
    const gh = it.ghost; it.ghost = null;
    gh.classList.remove('show');
    setTimeout(() => gh.remove(), 900);
  }
  const sigCount = () => S.hand.filter(it => it.sig && it.card).length;
  function sigAllowed() {
    const sp = S.spreadDef;
    return !!deck().sig && !!sp && (sp.free || S.hand.filter(it => !it.anchor).length > 1);
  }
  let noteTimer = null;
  function flashNote(text, after) {
    clearTimeout(noteTimer);
    setCue([text]);
    noteTimer = setTimeout(after, 2400);
  }
  function onGhostClick(it) {
    if (it.card) return;
    if (S.scene === 'entry') { setTarget(S.target === it ? null : it); return; }
    if (S.scene !== 'draw' || !sigAllowed()) return;
    if (sigCount() >= MAX_SIG) { flashNote('Tối đa 2 lá chủ thể', drawCue); return; }
    openSigPicker(it);
  }

  let sigSlot = null, sigList = [];
  function openSigPicker(it) {
    sigSlot = it;
    $('sigSearch').value = '';
    renderSigPicker('');
    openOverlay('sigpick');
  }
  function sigPool() {
    const d = deck(), used = new Set(S.hand.filter(x => x.card).map(x => x.card.id));
    return d.drawPool(d.cards).filter(c => !used.has(c.id));
  }
  function renderSigPicker(q) {
    const d = deck(), pool = sigPool();
    const quick = pool.filter(c => d.sigQuick(c) >= 0).sort((a, b) => d.sigQuick(a) - d.sigQuick(b));
    $('sigQuick').innerHTML = quick.map((c, i) => (i ? '<span class="spread-dot">·</span>' : '') +
      `<button type="button" data-id="${esc(c.id)}">${esc(c.name_en)}</button>`).join('');
    sigList = searchCards(d.id, pool, q);
    const g = $('sigGrid');
    g.className = 'room-grid' + (d.round ? ' round' : '') + (d.id === 'lenormand' ? ' len' : '');
    g.innerHTML = thumbsHtml(d.id, sigList);
    g.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; });
  }
  $('sigSearch').addEventListener('input', e => renderSigPicker(e.target.value.trim()));
  $('sigSearch').addEventListener('keydown', e => { if (e.key === 'Enter' && sigList[0]) { e.preventDefault(); pickSig(sigList[0]); } });
  $('sigQuick').addEventListener('click', e => {
    const b = e.target.closest('[data-id]');
    if (b) pickSig(deck().byId.get(b.dataset.id));
  });
  $('sigGrid').addEventListener('click', e => {
    const t = e.target.closest('.thumb');
    if (t) pickSig(sigList[Number(t.dataset.i)]);
  });
  function pickSig(card) {
    const it = sigSlot;
    sigSlot = null;
    closeOverlay('sigpick');
    if (!card || !it || it.card || S.scene !== 'draw') return;
    it.card = card; it.sig = true; it.flipped = true; it.rev = false;
    // lá đã thành chủ thể thì không còn trong quạt để rút
    const k = S.pool.findIndex(c => c.id === card.id);
    if (k >= 0) { const f = $fan.querySelector(`.fan-card[data-k="${k}"]`); if (f) f.classList.add('taken'); }
    const target = computeLayout(S.hand, S.spreadDef, drawArea())[S.hand.indexOf(it)];
    const el = cardEl(it);
    el.classList.add('no-anim', 'flipped');
    place(el, { x: target.x + target.w * 0.1, y: target.y + target.h * 0.1 + 24, w: target.w * 0.8, h: target.h * 0.8 });
    el.style.opacity = 0;
    $table.appendChild(el);
    dropGhost(it);
    S.need--;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.classList.remove('no-anim');
      el.style.opacity = 1;
      place(el, target, it.rot);
    }));
    if (S.taken >= S.need) finishDraw(); else drawCue();
  }
  // Chạm lại lá chủ thể khi đang rút: bỏ ra, ô trống trở lại
  function unSig(it) {
    const el = it.el, card = it.card;
    it.card = null; it.sig = false; it.flipped = false; it.el = null;
    if (el) { el.style.opacity = 0; setTimeout(() => el.remove(), 800); }
    const k = S.pool.findIndex(c => c.id === card.id);
    if (k >= 0) { const f = $fan.querySelector(`.fan-card[data-k="${k}"]`); if (f) f.classList.remove('taken'); }
    S.need++;
    const gh = makeGhost(it);
    place(gh, computeLayout(S.hand, S.spreadDef, drawArea())[S.hand.indexOf(it)], it.rot);
    requestAnimationFrame(() => gh.classList.add('show'));
    drawCue();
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
    if (S.scene === 'draw') { if (item.sig && S.taken < S.need) unSig(item); else if (item.anchor) openFocusFromHand(item); return; }
    if (S.scene === 'entry') { if (!item.anchor) openPop(item); return; }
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
      setCue([{ act: 'read', label: 'Đọc diễn giải', gold: true }, { act: 'again', label: S.mode === 'manual' ? 'Nhập lại' : 'Trải lại' }, { act: 'home', label: 'Đổi kiểu trải' }]);
    }
  }
  async function flipAll(silent) {
    let rest = S.hand.filter(it => !it.anchor && !it.flipped);
    const sigs = S.hand.filter(it => it.sig && it.el);
    if (sigs.length) {
      const c = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const sc = sigs.map(it => c(it.el));
      const dist = it => { const [x, y] = c(it.el); return Math.min(...sc.map(([a, b]) => Math.hypot(x - a, y - b))); };
      rest = rest.map(it => [it, dist(it)]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
    }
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
    openFocus(S.deck, list.map(it => ({
      card: it.card, rev: it.rev,
      pos: it.sig ? '✦ Lá chủ thể' + (it.pos ? ' · ' + it.pos : '') : it.anchor ? 'Lá neo' : it.pos,
      neighbors: neighborsOf(it).map(n => n.card),
      around: it.sig ? aroundOf(it, list) : null
    })), idx, i => list[i] && list[i].el);
  }

  // Các lá bao quanh lá chủ thể, chia theo hướng; kèm khoảng cách giữa hai lá chủ thể
  const DIRS = [
    ['left', 'Bên trái', 'điều đang rời đi'],
    ['right', 'Bên phải', 'điều đang tới'],
    ['up', 'Phía trên', 'suy nghĩ, điều đang nghĩ tới'],
    ['down', 'Phía dưới', 'nền tảng, điều trong tầm tay'],
    ['diag', 'Góc chéo', 'ảnh hưởng phụ']
  ];
  function centerOf(it) {
    const r = it.el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }
  function aroundOf(item, list) {
    if (!item.el) return null;
    const out = { groups: [], pair: '' };
    const others = list.filter(o => o !== item && o.el);
    if (S.spreadDef && S.spreadDef.layout === 'anchors') {
      const same = others.filter(o => o.group === item.group);
      if (same.length) out.groups.push({ title: S.spreadDef.anchors === 'house' ? 'Cùng nhà' : 'Cùng tháng', sub: 'những lá đang tác động trực tiếp', items: same.map(o => list.indexOf(o)) });
    } else {
      const a = centerOf(item);
      const by = {};
      others.forEach(o => {
        const b = centerOf(o);
        const nx = (b.x - a.x) / a.w, ny = (b.y - a.y) / a.h;
        if (Math.abs(nx) > 1.75 || Math.abs(ny) > 1.6) return;
        const d = Math.abs(ny) < 0.45 ? (nx < 0 ? 'left' : 'right') : Math.abs(nx) < 0.45 ? (ny < 0 ? 'up' : 'down') : 'diag';
        (by[d] = by[d] || []).push(list.indexOf(o));
      });
      DIRS.forEach(([k, title, sub]) => { if (by[k]) out.groups.push({ title, sub, items: by[k] }); });
    }
    const mate = S.hand.find(o => o !== item && o.sig && o.el && o.card);
    if (mate) {
      const a = centerOf(item), b = centerOf(mate);
      let txt;
      if (S.spreadDef && S.spreadDef.layout === 'anchors') txt = mate.group === item.group ? 'cùng một nhóm' : 'ở hai nhóm khác nhau';
      else {
        const step = gridStep();
        const n = Math.max(Math.round(Math.abs(b.x - a.x) / step.x), Math.round(Math.abs(b.y - a.y) / step.y));
        txt = n <= 1 ? 'nằm sát cạnh nhau — rất gần' : `cách nhau ${n - 1} lá — ${n <= 3 ? 'khá gần' : 'khá xa'}`;
      }
      out.pair = `${item.card.name_en} và ${mate.card.name_en} ${txt}`;
    }
    return out.groups.length || out.pair ? out : null;
  }
  // Bước lưới trên bàn: khoảng cách nhỏ nhất giữa hai lá cạnh nhau theo ngang và dọc
  function gridStep() {
    const cs = S.hand.filter(o => o.el).map(centerOf);
    let sx = Infinity, sy = Infinity;
    cs.forEach(a => cs.forEach(b => {
      const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
      if (dy < a.h * 0.3 && dx > a.w * 0.5) sx = Math.min(sx, dx);
      if (dx < a.w * 0.3 && dy > a.h * 0.5) sy = Math.min(sy, dy);
    }));
    const w = cs[0] ? cs[0].w : 100, h = cs[0] ? cs[0].h : 160;
    return { x: isFinite(sx) ? sx : w * 1.3, y: isFinite(sy) ? sy : h * 1.2 };
  }
  function aroundHtml(ar) {
    let h = '';
    if (ar.pair) h += `<p class="ft-note">Hai lá chủ thể</p><p class="ft-body">${esc(ar.pair)}</p>`;
    ar.groups.forEach(g => {
      h += `<p class="ft-note">${esc(g.title)} · ${esc(g.sub)}</p>` + g.items.map(i => {
        const e = F.list[i];
        if (!e) return '';
        const kw = (e.card.keywords || []).slice(0, 3).join(' · ');
        return `<button type="button" class="ft-near" data-goto="${i}"><b>${esc(e.card.name_en)}</b>${e.rev ? ' <span class="r">(ngược)</span>' : ''}${kw ? ' — ' + esc(kw) : ''}<span class="go">›</span></button>`;
      }).join('');
    });
    if (!ar.groups.length) h += '<p class="ft-other">Chưa có lá nào nằm sát lá này.</p>';
    return h;
  }

  // Những lá nằm sát bên cạnh (trái/phải hoặc trên/dưới) trên bàn
  function neighborsOf(item) {
    if (!item.el) return [];
    const a = item.el.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    return S.hand.filter(o => o !== item && o.el && o.card && (o.flipped || o.anchor)).filter(o => {
      const b = o.el.getBoundingClientRect();
      const dx = Math.abs(b.left + b.width / 2 - ax), dy = Math.abs(b.top + b.height / 2 - ay);
      const w = Math.min(a.width, b.width), h = Math.min(a.height, b.height);
      return (dy < h * 0.3 && dx < w * 1.75) || (dx < w * 0.3 && dy < h * 1.6);
    });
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

  let focusTab = 'mean';
  function renderFocusText(entry) {
    const d = DECKS[F.deckId];
    const t = d.text(entry.card, entry.rev, entry);
    const secs = t.sections.slice();
    if (entry.around) secs.unshift({ id: 'around', label: 'Xung quanh', html: aroundHtml(entry.around) });
    if (!secs.some(s => s.id === focusTab)) focusTab = secs[0].id;
    $ft.innerHTML =
      (entry.pos ? `<p class="ft-pos">${esc(entry.pos)}</p>` : '') +
      `<h2 class="ft-title">${esc(entry.card.name_en)}</h2>` +
      `<p class="ft-sub">${esc(t.sub)}${entry.rev ? '<span class="rev">Ngược</span>' : ''}</p>` +
      (t.tags && t.tags.length ? `<p class="ft-tags">${t.tags.map(x => `<span>${esc(x)}</span>`).join('')}</p>` : '') +
      (t.kw.length ? `<p class="ft-kw">${t.kw.map(esc).join(' · ')}</p>` : '') +
      (secs.length > 1
        ? `<div class="ft-tabs">${secs.map(s => `<button type="button" data-tab="${s.id}" class="${s.id === focusTab ? 'active' : ''}">${esc(s.label)}${s.count ? `<i>${s.count}</i>` : ''}</button>`).join('')}</div>`
        : '<div class="ft-rule"></div>') +
      secs.map(s => `<section class="ft-sec${s.id === focusTab ? ' show' : ''}" data-sec="${s.id}">${s.html}</section>`).join('') +
      (t.quote ? `<p class="ft-quote">“${esc(t.quote)}”</p>` : '');
    $ft.scrollTop = 0;
  }
  $ft.addEventListener('click', e => {
    const go = e.target.closest('[data-goto]');
    if (go) { navFocus(Number(go.dataset.goto) - F.idx); return; }
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    focusTab = b.dataset.tab;
    $ft.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x === b));
    $ft.querySelectorAll('.ft-sec').forEach(x => x.classList.toggle('show', x.dataset.sec === focusTab));
  });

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
    if (entry.around) focusTab = 'around';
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
  $('brandBtn').addEventListener('click', () => goThreshold(false));
  $('menu').addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const go = b.dataset.go;
    if (go === 'threshold') { closeOverlay('menu'); goThreshold(false); }
    else if (go === 'library') openRoom('library');
    else if (go === 'entry') { closeOverlay('menu'); goThreshold(true); }
    else if (go === 'journal') openJournal();
    else if (go === 'fullscreen') toggleFullscreen();
    else if (go === 'room') location.href = 'phong.html';
  });

  function goThreshold(entry) {
    S.entry = !!entry;
    closeAllOverlays();
    clearInterval(autoTimer);
    clearStrip();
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

  async function openRoom(mode, deckId) {
    S.room.mode = 'library';
    S.room.deck = deckId || S.deck;
    S.room.filter = 'all';
    S.room.q = '';
    $('roomSearch').value = '';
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
    roomList = searchCards(R.deck, d.cards.filter(c => d.filter(c, R.filter)), R.q);
    $('roomSearch').placeholder = SEARCH_HINT[R.deck];
    $('roomNote').textContent = `${roomList.length} lá`;
    $grid.className = 'room-grid' + (d.round ? ' round' : '') + (R.deck === 'lenormand' ? ' len' : '');
    $grid.innerHTML = thumbsHtml(R.deck, roomList);
    $grid.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; });
  }
  function thumbsHtml(deckId, list) {
    return list.map((c, i) => `<button type="button" class="thumb" data-i="${i}" style="animation-delay:${Math.min(i * 14, 520)}ms">
        <div class="thumb-art">${artHtml(deckId, c, false)}</div>
        <p class="thumb-name">${esc(c.name_en)}</p>
        <p class="thumb-en">${esc(c.name_vi || '')}</p></button>`).join('');
  }

  /* Tìm kiếm thông minh: số Lenormand, cách gọi bộ Tarot, số La Mã */
  const SEARCH_HINT = {
    tarot: 'Tìm: 5 cốc, page kiếm, át tiền, XVI, The Moon…',
    lenormand: 'Tìm theo số hoặc tên: 5, 28, Cây, Nhẫn…',
    tealeaf: 'Tìm theo tên hoặc từ khoá…'
  };
  const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
  const SUIT_WORDS = {
    wands: ['wands', 'wand', 'gay', 'bo gay'],
    cups: ['cups', 'cup', 'coc', 'chen', 'bo coc'],
    swords: ['swords', 'sword', 'kiem', 'bo kiem'],
    pentacles: ['pentacles', 'pentacle', 'pents', 'pent', 'coins', 'coin', 'tien', 'xu', 'bo tien']
  };
  const RANK_WORDS = {
    1: ['ace', 'at', '1', 'mot'], 2: ['2', 'two', 'hai'], 3: ['3', 'three', 'ba'], 4: ['4', 'four', 'bon', 'tu'],
    5: ['5', 'five', 'nam'], 6: ['6', 'six', 'sau'], 7: ['7', 'seven', 'bay'], 8: ['8', 'eight', 'tam'],
    9: ['9', 'nine', 'chin'], 10: ['10', 'ten', 'muoi'],
    11: ['page', 'tieu dong', 'thi dong', 'tieu dong', '11'], 12: ['knight', 'hiep si', 'ky si', '12'],
    13: ['queen', 'hoang hau', 'nu hoang', '13'], 14: ['king', 'vua', 'quoc vuong', '14']
  };
  const ROMAN_RE = /^(x{0,2})(ix|iv|v?i{0,3})$/;
  function romanToInt(r) {
    if (!r || !ROMAN_RE.test(r)) return null;
    const v = { i: 1, v: 5, x: 10 };
    let n = 0;
    for (let i = 0; i < r.length; i++) { const a = v[r[i]], b = v[r[i + 1]] || 0; n += a < b ? -a : a; }
    return n;
  }
  const cardNum = c => parseInt(String(c.id).replace(/\D/g, ''), 10);

  function searchCards(deckId, cards, raw) {
    const q = fold(raw).replace(/\s+/g, ' ').trim();
    if (!q) return cards;
    if (deckId === 'lenormand' && /^\d{1,2}$/.test(q)) return cards.filter(c => c.number === Number(q));
    if (deckId === 'tarot') {
      const hit = tarotQuery(cards, q);
      if (hit) return hit;
    }
    return cards.filter(c => fold([c.name_en, c.name_vi, ...(c.keywords || []), ...(c.kw_up || []), ...(c.kw_full || []), c.kw_core || ''].join(' ')).includes(q));
  }
  function tarotQuery(cards, q) {
    if (q === '0' || q === 'zero') return cards.filter(c => c.arcana === 'major' && cardNum(c) === 0);
    const roman = romanToInt(q);
    if (roman != null && roman <= 21 && q.length <= 5) return cards.filter(c => c.arcana === 'major' && cardNum(c) === roman);
    let suit = null, rest = ' ' + q + ' ';
    for (const [k, words] of Object.entries(SUIT_WORDS)) {
      for (const w of words.sort((a, b) => b.length - a.length)) {
        if (rest.includes(' ' + w + ' ')) { suit = k; rest = rest.replace(' ' + w + ' ', ' '); break; }
      }
      if (suit) break;
    }
    rest = rest.replace(/\b(of|cua|la)\b/g, ' ').replace(/\s+/g, ' ').trim();
    let rank = null;
    for (const [n, words] of Object.entries(RANK_WORDS)) if (words.includes(rest)) { rank = Number(n); break; }
    if (suit && rank) return cards.filter(c => c.suit === suit && cardNum(c) === rank);
    if (suit && !rest) return cards.filter(c => c.suit === suit);
    if (!suit && /^\d{1,2}$/.test(q)) {
      const n = Number(q);
      return cards.filter(c => (c.arcana === 'major' && cardNum(c) === n) || (c.arcana !== 'major' && cardNum(c) === n));
    }
    return null;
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
    openFocus(S.room.deck, roomList.map(c => ({ card: c, rev: false, pos: '' })), i,
      k => { const el = $grid.querySelector(`.thumb[data-i="${k}"] .thumb-art`); return el; });
  });

  async function presentHand(deckId, items, sp, mode, question, entry) {
    closeAllOverlays();
    clearInterval(autoTimer);
    if ($fan.children.length) { $fan.classList.add('leaving'); setTimeout(clearFan, 900); }
    clearTable();
    clearStrip();
    S.deck = deckId;
    S.spreadDef = sp;
    S.mode = mode;
    S.question = question != null ? question : '';
    S.name = entry ? (entry.name || '') : $('nameInput').value.trim();
    S.entryId = entry ? entry.id : null;
    showWhisper();
    $('brandNow').textContent = `${DECKS[deckId].title} · ${sp.label}`;
    setCue(null);
    S.hand = items;
    setScene('reading');
    await sleep(500);
    await dealHand(items, true);
    if (mode === 'manual') saveReading('manual');
  }

  /* ---------------- Nhập trải bài ---------------- */
  // Khung trải trống ở trên, dải lá ngửa ở dưới: chạm lá nào thì lá đó bay vào ô tiếp theo
  // (hoặc vào ô trống vừa chạm). Lá đã đặt biến khỏi dải; chạm lá trên bàn để Ngược / Chủ thể / Bỏ.
  const $strip = $('strip'), $srow = $('stripRow'), $pop = $('cardPop');
  const ST = { pool: [], filter: 'all', q: '' };

  async function beginEntry() {
    if (S.busy) return;
    try { await loadDeck(S.deck); } catch (e) { showLoadError(); return; }
    closeAllOverlays();
    closePop();
    const d = deck(), sp = currentSpread();
    S.spreadDef = sp;
    S.mode = 'manual';
    S.question = $('questionInput').value.trim();
    S.name = $('nameInput').value.trim();
    S.entryId = null;
    S.target = null;
    showWhisper();
    $('brandNow').textContent = `${d.title} · ${sp.label}`;
    setCue(null);
    clearTable();
    clearFan();
    const hand = sp.free ? [{ card: null, pos: '', label: '' }] : frameHand(sp);
    S.hand = hand;
    buildStrip(sp);
    setScene('entry');
    document.body.style.setProperty('--strip-h', $strip.offsetHeight + 'px');
    const pos = computeLayout(hand, sp, entryArea());
    hand.forEach((it, i) => {
      if (it.card) {
        const el = cardEl(it);
        el.classList.add('no-anim', 'flipped');
        place(el, { x: pos[i].x, y: pos[i].y + 30, w: pos[i].w, h: pos[i].h });
        el.style.opacity = 0;
        $table.appendChild(el);
      } else place(makeGhost(it), pos[i], it.rot);
    });
    await nextFrame();
    hand.forEach((it, i) => {
      if (it.el) { it.el.classList.remove('no-anim'); it.el.style.opacity = 1; place(it.el, pos[i], it.rot); }
      if (it.ghost) setTimeout(() => it.ghost && it.ghost.classList.add('show'), 200 + i * 25);
    });
    entryCue();
  }

  function buildStrip(sp) {
    const d = deck();
    ST.pool = sp.free ? d.cards : d.drawPool(d.cards);
    ST.filter = 'all'; ST.q = '';
    $('stripSearch').value = '';
    const fl = d.filters.filter(([id]) => id === 'all' || ST.pool.some(c => d.filter(c, id)));
    $('stripFilters').innerHTML = fl.length > 2 ? fl.map(([id, label]) =>
      `<button type="button" data-f="${id}" class="${id === 'all' ? 'active' : ''}">${label}</button>`).join('') : '';
    $strip.classList.toggle('round', d.round);
    $strip.classList.toggle('len', d.id === 'lenormand');
    $srow.innerHTML = ST.pool.map((c, i) =>
      `<button type="button" class="s-card" data-i="${i}"><span class="s-art">${artHtml(d.id, c, false)}</span><span class="s-name">${esc(c.name_en)}</span></button>`).join('');
    $srow.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; });
    $srow.scrollLeft = 0;
    $strip.classList.remove('leaving');
  }
  function clearStrip() {
    closePop();
    if (!$srow.children.length) return;
    $strip.classList.add('leaving');
    setTimeout(() => { if (S.scene !== 'entry') $srow.innerHTML = ''; }, 900);
  }
  function filterStrip() {
    const d = deck();
    const hits = new Set(searchCards(d.id, ST.pool.filter(c => d.filter(c, ST.filter)), ST.q).map(c => c.id));
    $srow.querySelectorAll('.s-card').forEach(b => b.classList.toggle('hide', !hits.has(ST.pool[Number(b.dataset.i)].id)));
    $srow.scrollLeft = 0;
  }
  $('stripFilters').addEventListener('click', e => {
    const b = e.target.closest('[data-f]');
    if (!b) return;
    ST.filter = b.dataset.f;
    $('stripFilters').querySelectorAll('[data-f]').forEach(x => x.classList.toggle('active', x === b));
    filterStrip();
  });
  // Gõ tìm thì tìm trong cả bộ, không bị giới hạn bởi nút lọc đang chọn
  $('stripSearch').addEventListener('input', e => {
    ST.q = e.target.value.trim();
    if (ST.q && ST.filter !== 'all') {
      ST.filter = 'all';
      $('stripFilters').querySelectorAll('[data-f]').forEach(x => x.classList.toggle('active', x.dataset.f === 'all'));
    }
    filterStrip();
  });
  $('stripSearch').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const first = $srow.querySelector('.s-card:not(.hide):not(.gone)');
    if (first) placeFromStrip(first);
    e.target.value = ''; ST.q = ''; filterStrip();
  });
  $srow.addEventListener('click', e => {
    const b = e.target.closest('.s-card');
    if (b && !b.classList.contains('gone')) placeFromStrip(b);
  });

  const emptySlots = () => S.hand.filter(it => !it.card && !it.anchor);
  function setTarget(it) {
    S.target = it;
    S.hand.forEach(x => { if (x.ghost) x.ghost.classList.toggle('target', x === it); });
  }

  function placeFromStrip(btn) {
    if (S.scene !== 'entry') return;
    closePop();
    const card = ST.pool[Number(btn.dataset.i)];
    const it = (S.target && !S.target.card) ? S.target : emptySlots()[0];
    if (!it || !card) return;
    const r = btn.querySelector('.s-art').getBoundingClientRect();
    it.card = card; it.rev = false; it.flipped = true;
    btn.classList.add('gone');
    setTarget(null);
    if (S.spreadDef.free) {
      const extra = { card: null, pos: '', label: '' };
      S.hand.push(extra);
      makeGhost(extra);
    }
    const pos = computeLayout(S.hand, S.spreadDef, entryArea());
    const el = cardEl(it);
    el.classList.add('no-anim', 'flipped');
    place(el, { x: r.left, y: r.top, w: r.width, h: r.height });
    $table.appendChild(el);
    dropGhost(it);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.classList.remove('no-anim');
      S.hand.forEach((x, i) => {
        if (x.el) place(x.el, pos[i], x.rot);
        if (x.ghost) { place(x.ghost, pos[i], x.rot); x.ghost.classList.add('show'); }
      });
    }));
    entryCue();
  }

  function stripBtnOf(card) {
    const i = ST.pool.findIndex(c => c.id === card.id);
    return i >= 0 ? $srow.querySelector(`.s-card[data-i="${i}"]`) : null;
  }
  function removePlaced(it) {
    const el = it.el, card = it.card;
    it.card = null; it.sig = false; it.rev = false; it.flipped = false; it.el = null;
    const b = stripBtnOf(card);
    if (b) b.classList.remove('gone');
    if (el) {
      if (b) {
        const r = b.querySelector('.s-art').getBoundingClientRect();
        place(el, { x: r.left, y: r.top, w: r.width, h: r.height });
      }
      el.style.opacity = 0;
      setTimeout(() => el.remove(), 900);
    }
    if (S.spreadDef.free) S.hand.splice(S.hand.indexOf(it), 1);
    else makeGhost(it);
    relayout();
    requestAnimationFrame(() => S.hand.forEach(x => x.ghost && x.ghost.classList.add('show')));
    entryCue();
  }

  // Menu nhỏ ngay dưới lá vừa chạm
  let popItem = null;
  function openPop(it) {
    if (popItem === it) { closePop(); return; }
    popItem = it;
    const d = deck();
    const canSig = sigAllowed() && (it.sig || sigCount() < MAX_SIG);
    $pop.innerHTML =
      (d.reversible ? `<button type="button" data-p="rev" class="${it.rev ? 'on' : ''}">Ngược</button>` : '') +
      (canSig ? `<button type="button" data-p="sig" class="${it.sig ? 'on' : ''}">✦ Chủ thể</button>` : '') +
      `<button type="button" data-p="del">Bỏ lá</button>`;
    const r = it.el.getBoundingClientRect();
    $pop.classList.add('open');
    const pw = $pop.offsetWidth, ph = $pop.offsetHeight;
    let x = r.left + r.width / 2 - pw / 2, y = r.bottom + 10;
    if (y + ph > entryArea().top + entryArea().h + 40) y = r.top - ph - 10;
    x = Math.max(8, Math.min(vw() - pw - 8, x));
    $pop.style.left = x + 'px'; $pop.style.top = Math.max(8, y) + 'px';
  }
  function closePop() { popItem = null; $pop.classList.remove('open'); }
  $pop.addEventListener('click', e => {
    const b = e.target.closest('[data-p]');
    const it = popItem;
    if (!b || !it) return;
    const act = b.dataset.p;
    if (act === 'rev') { it.rev = !it.rev; it.el.classList.toggle('rev', it.rev); }
    else if (act === 'sig') {
      if (!it.sig && sigCount() >= MAX_SIG) return;
      it.sig = !it.sig; it.el.classList.toggle('sig', it.sig);
    } else if (act === 'del') { closePop(); removePlaced(it); return; }
    closePop();
  });
  document.addEventListener('pointerdown', e => {
    if (popItem && !e.target.closest('.card-pop') && !e.target.closest('.card')) closePop();
  });

  function entryCue() {
    const placed = S.hand.filter(it => it.card && !it.anchor).length;
    const left = emptySlots().length;
    const parts = [];
    if (S.spreadDef.free) {
      parts.push(placed ? `Đã nhập ${placed} lá` : 'Chạm lá bên dưới để đặt lên bàn');
      if (placed) parts.push({ act: 'entrydone', label: 'Trải ra bàn', gold: true });
    } else {
      const total = placed + left;
      parts.push(left ? `Đã nhập ${placed} / ${total}` : 'Đã đủ lá');
      if (!left) parts.push({ act: 'entrydone', label: 'Trải ra bàn', gold: true });
    }
    parts.push({ act: 'entrycancel', label: 'Huỷ' });
    setCue(parts);
  }

  async function finishEntry() {
    if (S.scene !== 'entry' || emptySlots().length && !S.spreadDef.free) return;
    closePop();
    if (S.spreadDef.free) {
      S.hand.filter(it => !it.card).forEach(it => { dropGhost(it); });
      S.hand = S.hand.filter(it => it.card);
      const n = S.hand.length;
      S.hand.forEach((it, i) => { it.pos = `Lá thứ ${i + 1}`; it.label = n > 1 && n <= 12 ? `Lá ${i + 1}` : ''; if (it.el) it.el.insertAdjacentHTML('beforeend', it.label ? `<div class="card-label">${esc(it.label)}</div>` : ''); });
    }
    setCue(null);
    clearStrip();
    S.hand.forEach(it => { it.flipped = true; });
    await sleep(250);
    setScene('reading');
    relayout();
    saveReading('manual');
    await sleep(900);
    checkAllFlipped();
  }

  /* ---------------- Câu hỏi trên màn trải bài (chạm để sửa) ---------------- */
  function showWhisper() {
    const w = $('whisper');
    if (w.querySelector('.inline-edit')) return;
    w.textContent = S.question ? '“' + S.question + '”' : 'Thêm câu hỏi…';
    w.classList.toggle('empty', !S.question);
    body.classList.toggle('has-question', !!S.question);
  }
  $('whisper').addEventListener('click', () => {
    if (S.scene !== 'reading' && !((S.scene === 'draw' || S.scene === 'entry') && S.question)) return;
    inlineEdit($('whisper'), S.question, 160, v => {
      S.question = v;
      const j = S.entryId && entryById(S.entryId);
      if (j) { j.question = v; writeJournal(); }
      showWhisper();
    });
  });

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
    const id = Date.now() + '-' + rnd(9999);
    S.entryId = id;
    journal.unshift({
      id, name: S.name || '',
      time: new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }),
      deckId: S.deck, deckTitle: d.title,
      spreadId: sp ? sp.id : '', spreadLabel: sp ? (sp.free ? `Tự do (${items.length} lá)` : sp.label) + (mode === 'manual' ? ' · nhập' : '') : '',
      mode, question: S.question || '',
      per: S.per,
      cards: items.map(it => ({
        cardId: it.card.id, name_en: it.card.name_en, name_vi: it.card.name_vi || '',
        reversed: !!it.rev, anchor: !!it.anchor, sig: !!it.sig, group: it.group, pos: it.pos || ''
      }))
    });
    writeJournal();
  }

  function openJournal() {
    Object.keys(JF).forEach(k => { JF[k] = ''; });
    ['journalSearch', 'journalFrom', 'journalTo', 'journalName'].forEach(id => { $(id).value = ''; });
    $('journal').classList.remove('searching');
    renderJournal();
    $('journalClear').classList.remove('armed');
    $('journalClear').textContent = 'Xoá toàn bộ nhật ký';
    openOverlay('journal');
  }
  // Tìm & lọc nhật ký. Luôn xếp mới nhất trước.
  const JF = { q: '', when: '', from: '', to: '', name: '', deck: '', spread: '' };
  const baseSpread = l => String(l || '').replace(/ · nhập$/, '').replace(/ \(\d+ lá\)$/, '');
  function entryTime(j) {
    const n = parseInt(String(j.id), 10);
    if (n > 1e12) return n;
    const m = String(j.time || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    return m ? new Date(+m[3], +m[2] - 1, +m[1], 12).getTime() : 0;
  }
  function journalHay(j) {
    const t = j.time || '';
    const loose = t.replace(/\b0(\d)/g, '$1');
    const cards = (j.cards || []).map(c => [c.name_en, c.name_vi].join(' ')).join(' ');
    return fold([j.deckTitle, j.name, t, loose, j.spreadLabel, j.question, cards].join(' '));
  }
  const dayStart = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  function matchJournal(j) {
    const words = fold(JF.q).split(/\s+/).filter(Boolean);
    if (words.length) { const h = journalHay(j); if (!words.every(w => h.includes(w))) return false; }
    const t = entryTime(j);
    if (JF.when === 'today' && t < dayStart(Date.now())) return false;
    if (JF.when === '7' || JF.when === '30') { if (t < dayStart(Date.now()) - (Number(JF.when) - 1) * 864e5) return false; }
    if (JF.from && t < new Date(JF.from + 'T00:00').getTime()) return false;
    if (JF.to && t > new Date(JF.to + 'T23:59:59').getTime()) return false;
    if (JF.name && !fold(j.name || 'Tôi').includes(fold(JF.name))) return false;
    if (JF.deck && j.deckId !== JF.deck) return false;
    if (JF.spread && baseSpread(j.spreadLabel) !== JF.spread) return false;
    return true;
  }
  const filtersOn = () => Object.values(JF).some(Boolean);
  function renderJournalPanel() {
    const names = [...new Set(journal.map(j => (j.name || '').trim()).filter(Boolean))];
    $('journalNames').innerHTML = names.map(n => `<option value="${esc(n)}"></option>`).join('');
    const decks = DECK_ORDER.filter(id => journal.some(j => j.deckId === id));
    $('journalDeck').innerHTML = decks.map(id => `<button type="button" data-deck="${id}" class="${JF.deck === id ? 'active' : ''}">${DECKS[id].title}</button>`).join('');
    const spreads = [...new Set(journal.filter(j => !JF.deck || j.deckId === JF.deck).map(j => baseSpread(j.spreadLabel)).filter(Boolean))];
    if (JF.spread && !spreads.includes(JF.spread)) JF.spread = '';
    $('journalSpread').innerHTML = '<option value="">Tất cả</option>' + spreads.map(l => `<option${l === JF.spread ? ' selected' : ''}>${esc(l)}</option>`).join('');
    $('journalWhen').querySelectorAll('[data-when]').forEach(b => b.classList.toggle('active', b.dataset.when === JF.when));
    $('journalReset').style.visibility = filtersOn() ? 'visible' : 'hidden';
    $('journalSearchBtn').classList.toggle('on', filtersOn());
  }
  function renderJournal() {
    const list = $('journalList');
    $('journalClear').style.display = journal.length ? '' : 'none';
    $('journal').querySelector('.j-tools').style.display = journal.length ? '' : 'none';
    if (!journal.length) { list.innerHTML = '<li class="j-empty">Chưa có lần trải bài nào được ghi lại.</li>'; return; }
    renderJournalPanel();
    const shown = journal.filter(matchJournal);
    $('journalCountLine').textContent = filtersOn() ? `${shown.length} / ${journal.length} lần trải` : '';
    if (!shown.length) { list.innerHTML = '<li class="j-empty">Không tìm thấy lần trải bài nào khớp.</li>'; return; }
    list.innerHTML = shown.map((j, i) => `
      <li class="j-item" data-id="${esc(j.id)}" style="animation-delay:${Math.min(i * 50, 600)}ms">
        <div class="j-meta"><span>${esc(j.time)} · ${esc(j.deckTitle)} · ${esc(j.spreadLabel)}</span><span class="j-name${j.name ? '' : ' empty'}" data-edit="name">${esc(j.name || 'Tên')}</span></div>
        <p class="j-q${j.question ? '' : ' empty'}" data-edit="question">${j.question ? `“${esc(j.question)}”` : 'Thêm câu hỏi…'}</p>
        <p class="j-cards">${(j.cards || []).filter(c => !c.anchor).map(c =>
          esc(c.name_en || c.name_vi) + (c.reversed ? ' <span class="r">(ngược)</span>' : '')).join(' · ')}</p>
        <div class="j-actions">
          <button type="button" class="gold-link" data-open="1">Mở lại</button>
          <button type="button" class="text-link j-del" data-del="1">Xoá</button>
        </div>
      </li>`).join('');
  }
  const entryById = id => journal.find(j => j.id === id);

  // Sửa tại chỗ: thay chữ bằng ô nhập cùng kiểu chữ; Enter hoặc chạm ra ngoài để lưu, Esc để huỷ
  function inlineEdit(host, value, max, onSave) {
    if (host.querySelector('.inline-edit')) return;
    const keep = host.innerHTML;
    host.classList.add('editing');
    host.innerHTML = `<input class="inline-edit" type="text" maxlength="${max}" autocomplete="off">`;
    const inp = host.firstChild;
    inp.value = value || '';
    inp.focus();
    let done = false;
    const finish = save => {
      if (done) return; done = true;
      host.classList.remove('editing');
      if (save) onSave(inp.value.trim()); else host.innerHTML = keep;
    };
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      e.stopPropagation();
    });
    inp.addEventListener('blur', () => finish(true));
    inp.addEventListener('click', e => e.stopPropagation());
  }

  $('journalSearchBtn').addEventListener('click', () => {
    const box = $('journal');
    box.classList.toggle('searching');
    if (box.classList.contains('searching') && !isNarrow()) setTimeout(() => $('journalSearch').focus(), 350);
  });
  $('journalSearch').addEventListener('input', e => { JF.q = e.target.value.trim(); renderJournal(); });
  $('journalSearch').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); e.target.blur(); } });
  $('journalWhen').addEventListener('click', e => {
    const b = e.target.closest('[data-when]');
    if (!b) return;
    JF.when = JF.when === b.dataset.when ? '' : b.dataset.when;
    JF.from = JF.to = ''; $('journalFrom').value = $('journalTo').value = '';
    renderJournal();
  });
  ['journalFrom', 'journalTo'].forEach(id => $(id).addEventListener('change', () => {
    JF.from = $('journalFrom').value; JF.to = $('journalTo').value; JF.when = '';
    renderJournal();
  }));
  $('journalName').addEventListener('input', e => { JF.name = e.target.value.trim(); renderJournal(); });
  $('journalDeck').addEventListener('click', e => {
    const b = e.target.closest('[data-deck]');
    if (!b) return;
    JF.deck = JF.deck === b.dataset.deck ? '' : b.dataset.deck;
    renderJournal();
  });
  $('journalSpread').addEventListener('change', e => { JF.spread = e.target.value; renderJournal(); });
  $('journalReset').addEventListener('click', () => {
    Object.keys(JF).forEach(k => { JF[k] = ''; });
    ['journalSearch', 'journalFrom', 'journalTo', 'journalName'].forEach(id => { $(id).value = ''; });
    renderJournal();
  });

  $('journalList').addEventListener('click', async e => {
    const li = e.target.closest('.j-item');
    if (!li) return;
    const j = entryById(li.dataset.id);
    if (!j) return;
    const ed = e.target.closest('[data-edit]');
    if (ed) {
      const field = ed.dataset.edit;
      inlineEdit(ed, j[field], field === 'name' ? 40 : 160, v => {
        j[field] = v;
        writeJournal();
        if (S.entryId === j.id) { if (field === 'question') { S.question = v; showWhisper(); } else S.name = v; }
        renderJournal();
      });
      return;
    }
    const o = e.target.closest('[data-open]'), del = e.target.closest('[data-del]');
    if (del) { journal.splice(journal.indexOf(j), 1); writeJournal(); renderJournal(); return; }
    if (!o) return;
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
      if (c.anchor) return { card, anchor: true, group: c.group, label: card.name_en, pos: card.name_en };
      const pos = c.pos || (isAnchors ? '' : (sp.positions && sp.positions[k]) || '');
      k++;
      return { card, rev: !!c.reversed, sig: !!c.sig, group: c.group, pos, label: (!isAnchors && n > 1 && n <= 12) ? pos : '' };
    }).filter(Boolean);
    if (isAnchors && items.some(it => it.group == null)) return;
    if (!isAnchors) trimLabels(items);
    presentHand(j.deckId, items, sp, 'journal', j.question || '', j);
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

  // Thư viện có hai ngăn: Lá bài · Phòng học
  document.querySelectorAll('.room-tabs [data-tab]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.tab === 'learn') { L.deck = S.room.deck; openOverlay('learn'); showLearn('home'); }
    else openRoom('library', L.deck);
  }));

  /* ---------------- Phòng học ---------------- */
  const LEARN_KEY = 'chiem-nghiem-learn-v1';
  const learn = (() => {
    try { const v = JSON.parse(localStorage.getItem(LEARN_KEY) || '{}'); return { done: v.done || {}, known: v.known || {} }; }
    catch (e) { return { done: {}, known: {} }; }
  })();
  const saveLearn = () => { try { localStorage.setItem(LEARN_KEY, JSON.stringify(learn)); } catch (e) {} };
  let lessons = null;
  const L = { deck: 'tarot', view: 'home', lesson: 0, flash: [], fi: 0, onlyNew: false, flipped: false };

  async function loadLessons() {
    if (lessons) return lessons;
    const r = await fetch('data/lessons.json', { cache: 'no-cache' });
    lessons = r.ok ? await r.json() : {};
    return lessons;
  }
  function knownSet(deckId) { return new Set(learn.known[deckId] || []); }

  function setLearnView(v) {
    L.view = v;
    $('learnHome').classList.toggle('show', v === 'home');
    $('learnReader').classList.toggle('show', v === 'reader');
    $('learnFlash').classList.toggle('show', v === 'flash');
    $('learnScroll').style.display = v === 'flash' ? 'none' : '';
    $('learnScroll').scrollTop = 0;
  }
  async function showLearn(v) {
    try { await Promise.all([loadLessons(), loadDeck(L.deck)]); } catch (e) { $('learnProgress').textContent = 'Chưa tải được dữ liệu.'; return; }
    if (v === 'home') renderLearnHome();
    setLearnView(v);
  }
  function renderLearnHome() {
    const d = DECKS[L.deck];
    const list = lessons[L.deck] || [];
    const done = list.filter(l => learn.done[L.deck + ':' + l.id]).length;
    const known = knownSet(L.deck).size;
    $('learnDecks').innerHTML = DECK_ORDER.map(id =>
      `<button type="button" data-deck="${id}" class="${id === L.deck ? 'active' : ''}">${DECKS[id].title}</button>`).join('');
    $('learnProgress').textContent = `Đã học ${done}/${list.length} bài · Đã nhớ ${known}/${d.cards.length} lá`;
    $('flashMeta').textContent = `${known}/${d.cards.length} lá đã nhớ`;
    $('lessonList').innerHTML = list.map((l, i) => `
      <li><button type="button" class="lesson-item${learn.done[L.deck + ':' + l.id] ? ' done' : ''}" data-lesson="${i}" style="animation-delay:${i * 60}ms">
        <span class="li-no">${two(i + 1)}</span><span class="li-title">${esc(l.title)}</span><span class="li-mark">${learn.done[L.deck + ':' + l.id] ? 'Đã học' : ''}</span>
      </button></li>`).join('');
  }
  $('learnDecks').addEventListener('click', e => {
    const b = e.target.closest('[data-deck]');
    if (!b || b.dataset.deck === L.deck) return;
    L.deck = b.dataset.deck;
    showLearn('home');
  });
  $('lessonList').addEventListener('click', e => {
    const b = e.target.closest('[data-lesson]');
    if (b) openLesson(Number(b.dataset.lesson));
  });
  document.querySelector('.learn-paths').addEventListener('click', e => {
    const b = e.target.closest('[data-learn]');
    if (!b) return;
    if (b.dataset.learn === 'flash') startFlash();
  });

  function openLesson(i) {
    const list = lessons[L.deck] || [];
    const l = list[i];
    if (!l) return;
    L.lesson = i;
    const key = L.deck + ':' + l.id;
    const isDone = !!learn.done[key];
    $('learnReader').innerHTML = `
      <button type="button" class="text-link lesson-back" data-back>‹ Phòng học</button>
      <p class="eyebrow">${esc(DECKS[L.deck].title)} · Bài ${i + 1} / ${list.length}</p>
      <h2 class="lesson-title">${esc(l.title)}</h2>
      <div class="lesson-body">${l.html}</div>
      <footer class="lesson-foot">
        <button type="button" class="${isDone ? 'gold-link' : 'text-link'}" id="lessonDone">${isDone ? '✓ Đã học xong' : 'Đánh dấu đã học xong'}</button>
        ${i < list.length - 1 ? `<button type="button" class="text-link" data-lesson-next>Bài tiếp theo ›</button>` : ''}
      </footer>`;
    setLearnView('reader');
  }
  $('learnReader').addEventListener('click', e => {
    if (e.target.closest('[data-back]')) { renderLearnHome(); setLearnView('home'); return; }
    if (e.target.closest('[data-lesson-next]')) { openLesson(L.lesson + 1); return; }
    if (e.target.closest('#lessonDone')) {
      const l = lessons[L.deck][L.lesson];
      const key = L.deck + ':' + l.id;
      if (learn.done[key]) delete learn.done[key]; else learn.done[key] = true;
      saveLearn();
      const b = $('lessonDone');
      b.className = learn.done[key] ? 'gold-link' : 'text-link';
      b.textContent = learn.done[key] ? '✓ Đã học xong' : 'Đánh dấu đã học xong';
    }
  });

  /* Thẻ ghi nhớ */
  function flashSize() {
    const R = DECKS[L.deck].round ? 1 : DECKS[L.deck].ratio;
    let h = Math.min(vh() * (isNarrow() ? 0.52 : 0.56), (isNarrow() ? vw() * 0.8 : 380) * R);
    return { w: h / R, h };
  }
  function startFlash() {
    const d = DECKS[L.deck];
    const known = knownSet(L.deck);
    const pool = L.onlyNew ? d.cards.filter(c => !known.has(c.id)) : d.cards;
    L.flash = shuffled(pool.length ? pool : d.cards);
    L.fi = 0;
    $('flashMode').classList.toggle('active', L.onlyNew);
    setLearnView('flash');
    showFlash(false);
  }
  function flashBackHtml(c) {
    const d = DECKS[L.deck];
    const t = d.text(c, false, null);
    const short = c.up_short || c.overview || c.interp || c.upright || c.meaning || '';
    const one = short.length > 210 ? short.slice(0, short.lastIndexOf(' ', 205)) + '…' : short;
    return `<div class="fl-in">
      <p class="fl-mark">${esc(d.mark(c))}</p>
      <h3 class="fl-name">${esc(c.name_en)}</h3>
      <p class="fl-en">${esc(c.name_vi || '')}</p>
      <p class="fl-kw">${t.kw.slice(0, 5).map(esc).join(' · ')}</p>
      <p class="fl-text">${esc(one)}</p></div>`;
  }
  async function showFlash(animate) {
    const card = $('flashCard');
    const c = L.flash[L.fi];
    const d = DECKS[L.deck];
    const known = knownSet(L.deck);
    if (animate) {
      card.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-60px) rotate(-4deg)' }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)' });
      await sleep(360);
    }
    L.flipped = false;
    card.classList.remove('flipped');
    card.classList.toggle('round', d.round);
    const sz = flashSize();
    card.style.width = sz.w + 'px'; card.style.height = sz.h + 'px';
    card.style.setProperty('--w', sz.w + 'px');
    $('flashFront').innerHTML = artHtml(L.deck, c, true);
    $('flashBack').innerHTML = flashBackHtml(c);
    $('flashCount').textContent = `${L.fi + 1} / ${L.flash.length} · đã nhớ ${known.size}/${d.cards.length}`;
    $('flashHint').textContent = 'Nhìn hình, nhớ lại ý nghĩa — rồi chạm để lật';
    if (animate) card.animate([{ opacity: 0, transform: 'translateX(60px) rotate(4deg)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  $('flashCard').addEventListener('click', () => {
    L.flipped = !L.flipped;
    $('flashCard').classList.toggle('flipped', L.flipped);
    $('flashHint').textContent = L.flipped ? 'Bạn đã nhớ lá này chưa?' : 'Nhìn hình, nhớ lại ý nghĩa — rồi chạm để lật';
  });
  function flashMark(yes) {
    const c = L.flash[L.fi];
    const set = knownSet(L.deck);
    if (yes) set.add(c.id); else set.delete(c.id);
    learn.known[L.deck] = [...set];
    saveLearn();
    if (L.fi < L.flash.length - 1) { L.fi++; showFlash(true); }
    else {
      $('flashHint').textContent = `Hết lượt ôn. Bạn đã nhớ ${set.size}/${DECKS[L.deck].cards.length} lá.`;
      setTimeout(() => { if (L.view === 'flash') startFlash(); }, 1800);
    }
  }
  $('flashYes').addEventListener('click', () => flashMark(true));
  $('flashNo').addEventListener('click', () => flashMark(false));
  $('flashMode').addEventListener('click', () => { L.onlyNew = !L.onlyNew; startFlash(); });
  $('learnFlash').querySelector('[data-back]').addEventListener('click', () => { renderLearnHome(); setLearnView('home'); });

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
      else if (S.scene === 'entry') { document.body.style.setProperty('--strip-h', $strip.offsetHeight + 'px'); closePop(); relayout(); }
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

  /* ---------------- Máy của chủ: mới thấy mục Bốc cùng khách ----------------
     Mở trang với link riêng (#mo-…) một lần để đánh dấu máy này; #an-phong để ẩn lại.
     Trong code chỉ lưu dấu băm của mã, nên đọc code cũng không biết mã. */
  const OWNER_KEY = 'sotarot-owner-v1';
  const OWNER_HASH = '0ecaace424ba94f7c65e9a9559c84c601e9cf9c77e166a1b5a8767d9700e07f0';
  async function tryOwnerCode(code) {
    if (!code || !crypto.subtle) return false;
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)));
    if ([...d].map(x => x.toString(16).padStart(2, '0')).join('') !== OWNER_HASH) return false;
    try { localStorage.setItem(OWNER_KEY, '1'); } catch (e) {}
    return true;
  }
  function showOwner() {
    let mine = false;
    try { mine = localStorage.getItem(OWNER_KEY) === '1'; } catch (e) {}
    $('roomItem').hidden = !mine;
    return mine;
  }
  async function checkOwner() {
    const h = decodeURIComponent((location.hash || '').slice(1));
    const clearHash = () => history.replaceState(null, '', location.pathname + location.search);
    try {
      if (h.startsWith('mo-')) { await tryOwnerCode(h); clearHash(); }
      else if (h === 'an-phong') { localStorage.removeItem(OWNER_KEY); clearHash(); }
    } catch (e) {}
    showOwner();
  }
  checkOwner();
  window.addEventListener('hashchange', checkOwner);
  // Ứng dụng ngoài màn hình chính (iPhone/iPad) không có thanh địa chỉ:
  // chạm nhanh 5 lần vào chữ Sò Tarot để dán link / mã mở khoá.
  let ownerTaps = 0, ownerT = null;
  $('brandBtn').addEventListener('click', () => {
    ownerTaps++; clearTimeout(ownerT);
    ownerT = setTimeout(() => { ownerTaps = 0; }, 1500);
    if (ownerTaps < 5) return;
    ownerTaps = 0;
    setTimeout(async () => {
      const v = prompt('Dán link hoặc mã mở khoá');
      if (v == null) return;
      const m = String(v).match(/mo-[\w-]+/);
      const ok = m && await tryOwnerCode(m[0]).catch(() => false);
      showOwner();
      alert(ok ? 'Đã mở khoá máy này ✦' : 'Mã chưa đúng');
    }, 50);
  });

  /* ---------------- Khởi động ---------------- */
  renderJournalCount();
  Promise.all(DECK_ORDER.map(id => loadDeck(id).catch(() => null))).then(() => {
    renderThreshold(false);
    if (!DECKS.tarot.loaded) showLoadError();
  });
  renderThreshold(false);
})();
