/* ============================================================
   PHÒNG CHIÊM NGHIỆM — Logic ứng dụng thuần túy, mượt mà
   ============================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'chiem-nghiem-journal-v1';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function roman(num) {
    if (num === 0) return '0';
    const vals = [1000,900,500,400,100,90,50,40,10,9,5,4,1];
    const syms = ['M','CM','D','CD','C','XC','L','XL','X','IX','V','IV','I'];
    let out = '';
    for (let i = 0; i < vals.length; i++) {
      while (num >= vals[i]) { out += syms[i]; num -= vals[i]; }
    }
    return out;
  }

  function randInt(max) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  }

  function flipCoin() {
    const buf = new Uint8Array(1);
    crypto.getRandomValues(buf);
    return buf[0] < 128;
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  const twoDigit = n => String(n).padStart(2, '0');

  /* ---------- Hình ảnh & Biểu tượng ---------- */
  const RWS_MAJOR = ['00_Fool','01_Magician','02_High_Priestess','03_Empress','04_Emperor',
    '05_Hierophant','06_Lovers','07_Chariot','08_Strength','09_Hermit','10_Wheel_of_Fortune',
    '11_Justice','12_Hanged_Man','13_Death','14_Temperance','15_Devil','16_Tower','17_Star',
    '18_Moon','19_Sun','20_Judgement','21_World'];
  const RWS_SUIT = { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pents' };

  function tarotFallback(card) {
    const n = parseInt(String(card.id).replace(/\D/g, ''), 10);
    if (isNaN(n)) return '';
    let file;
    if (card.arcana === 'major') {
      if (!RWS_MAJOR[n]) return '';
      file = 'RWS_Tarot_' + RWS_MAJOR[n] + '.jpg';
    } else {
      const pre = RWS_SUIT[card.suit];
      if (!pre) return '';
      file = pre + String(n).padStart(2, '0') + '.jpg';
    }
    return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + file + '?width=400';
  }

  function lenormandFallback(card) {
    const n = Number(card.number);
    if (!n || n < 1 || n > 36) return '';
    const x = String(2 * n - 1).padStart(2, '0');
    const file = 'Jeu de cartes divinatoire, dit "Petit Lenormand" - estampe - btv1b10529584r (' + x + ' of 74).jpg';
    return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=400';
  }

  window.__handleArtError = function (img) {
    const side = img.closest('.card-side');
    const fb = img.dataset.fb;
    if (fb) {
      img.dataset.fb = '';
      img.src = fb;
      if (side) side.classList.add('art-fallback');
    } else {
      img.remove();
      if (side) side.classList.remove('has-art');
    }
  };

  function artMarkup(src, fb, alt, label) {
    return `<img class="card-art-img" src="${src}" data-fb="${fb || ''}" alt="${esc(alt)}" loading="lazy" onerror="__handleArtError(this)">` +
      (label ? `<div class="card-title-tag">${esc(label)}</div>` : '');
  }

  function thumbSource(deckId, card) {
    if (deckId === 'tarot') return { src: `images/tarot/${card.id}.png`, fb: tarotFallback(card) };
    if (deckId === 'lenormand') return { src: `images/lenormand-web/${twoDigit(card.number)}.webp`, fb: lenormandFallback(card) };
    return { src: `images/tealeaf-web/${card.id}.webp`, fb: '' };
  }

  const TEALEAF_GLYPHS = {"career": "💼", "happiness": "🎈", "love": "💕", "marriage": "💒", "success": "🏆", "wealth": "💰", "january": "❄️", "february": "💌", "march": "🌱", "april": "🌧️", "may": "🌼", "june": "🍓", "july": "🌻", "august": "🍉", "september": "🍂", "october": "🎃", "november": "🍁", "december": "🎄", "angel": "👼", "ant": "🐜", "apple": "🍎", "archway": "⛩️", "arrow": "🏹", "ax": "🪓", "bag": "👜", "barrel": "🛢️", "basket": "🧺", "bat": "🦇", "bear": "🐻", "beetle": "🪲", "bell": "🔔", "bird - flying": "🕊️", "bird - perched": "🐦", "boat": "⛵", "boot": "👢", "bouquet": "💐", "bow": "🎀", "bowl": "🥣", "box": "📦", "bread": "🍞", "bridge": "🌉", "broken bridge": "🚧", "broken ring": "💔", "broken wishbone": "🦴", "broom": "🧹", "bull": "🐂", "butterfly": "🦋", "camel": "🐫", "candle": "🕯️", "cane": "🦯", "carriage": "🚃", "carrot": "🥕", "casket": "⚱️", "cat": "🐈", "caterpillar": "🐛", "chain": "⛓️", "chair - empty": "🪑", "chair - filled": "🪑", "claw": "🐾", "clouds": "☁️", "club": "🏑", "cobweb": "🕸️", "coins": "🪙", "cracked cup": "🍵", "crib": "👶", "crown": "👑", "cup": "☕", "dagger": "🗡️", "dark man": "🧔", "dark woman": "👩‍🦱", "desk": "🗃️", "diamond": "💎", "dog": "🐕", "dogs": "🐕🐕", "dog - barking": "🐶", "dog - close up": "🐶", "dog - far away": "🐕", "dolphin": "🐬", "door": "🚪", "dragon": "🐉", "eagle": "🦅", "ear": "👂", "egg": "🥚", "elephant": "🐘", "eye": "👁️", "fair man": "👱‍♂️", "fair woman": "👱‍♀️", "fan": "🌬️", "feather": "🪶", "finger": "☝️", "fire": "🔥", "firecracker": "🧨", "flag": "🚩", "flowers": "🌸", "flute": "🎶", "fly": "🪰", "forest": "🌲", "four-leaf clover": "🍀", "fox": "🦊", "frying pan": "🍳", "funnel": "🔻", "gavel": "🔨", "goldfish": "🐠", "gong": "🥁", "grapes": "🍇", "grasshopper": "🦗", "hammock": "🏝️", "hand": "✋", "handshake": "🤝", "harp": "🎼", "hat": "🎩", "haystack": "🌾", "heart": "❤️", "hills": "⛰️", "horse": "🐎", "horseshoe": "🧲", "inkpot": "🖋️", "jug": "🏺", "kangaroo": "🦘", "key": "🔑", "kite": "🪁", "knot": "🪢", "ladder": "🪜", "leg": "🦵", "lightning": "⚡", "lily": "🌼", "lion": "🦁", "lobster": "🦞", "man": "👨", "mice": "🐭", "money path": "🛣️", "moon": "🌙", "mountain": "🏔️", "mountain road": "🛤️", "mule": "🐴", "needle & thread": "🪡", "nest": "🐣", "older man": "👴", "older woman": "👵", "owl": "🦉", "pail": "🪣", "parrot": "🦜", "peacock": "🦚", "pig": "🐖", "pin": "📌", "pineapple": "🍍", "purse": "👛", "quill": "✒️", "rabbit": "🐇", "rainbow": "🌈", "ram": "🐏", "rat": "🐀", "ring": "💍", "rooster": "🐓", "rose": "🌹", "scales": "⚖️", "scissors": "✂️", "sea horse": "🌊", "shark": "🦈", "shield": "🛡️", "skull": "💀", "spear": "🔱", "staff": "🪄", "star": "⭐", "stork": "🦢", "sun": "☀️", "sunrise": "🌅", "table": "🍽️", "tankard": "🍺", "target": "🎯", "teapot": "🫖", "teardrops": "💧", "tent": "⛺", "throne": "🏰", "tiger": "🐅", "torch": "🔦", "tortoise": "🐢", "tower": "🗼", "tree": "🌳", "tulip": "🌷", "turkey": "🦃", "unicorn": "🦄", "v": "✌️", "valley": "🏞️", "vase": "🫗", "vine": "🍃", "vulture": "🦅", "wall": "🧱", "wedge": "🔺", "weeping willow": "🌿", "well": "⛲", "whale": "🐋", "wheel": "🛞", "windchimes": "🎐", "wishbone": "🦴", "woman": "👩", "wreath": "🏵️", "yoke": "🪵", "younger man": "👦", "younger woman": "👧"};
  function tealeafGlyph(card) {
    return TEALEAF_GLYPHS[String(card.name_en || '').toLowerCase()] || '';
  }

  /* ---------- Cấu hình 3 bộ bài ---------- */
  const TAROT_SLOTS = ['Quá khứ', 'Hiện tại', 'Tương lai'];
  const TAROT_SUITS = { wands: 'Bộ Gậy', cups: 'Bộ Cốc', swords: 'Bộ Kiếm', pentacles: 'Bộ Tiền' };

  const DECKS = {
    tarot: {
      id: 'tarot',
      title: 'Tarot',
      dataUrl: 'data/tarot.json',
      supportsReversed: true,
      spreads: [
        { count: 1, label: '1 Lá' },
        { count: 3, label: '3 Lá' }
      ],
      defaultSpread: 1,
      filters: [
        { id: 'all', label: 'Tất cả (78)' },
        { id: 'major', label: 'Ẩn Chính' },
        { id: 'wands', label: 'Bộ Gậy' },
        { id: 'cups', label: 'Bộ Cốc' },
        { id: 'swords', label: 'Bộ Kiếm' },
        { id: 'pentacles', label: 'Bộ Tiền' }
      ],
      filterCard: (c, f) => f === 'all' ? true : (f === 'major' ? c.arcana === 'major' : c.suit === f),
      usesGridMeanings: sp => sp === 3 || sp === 'manual',
      usesModalOnly: () => false,
      slotTitle: (i, sp) => sp === 'manual' ? `Lá #${i + 1}` : (sp === 3 ? TAROT_SLOTS[i] : ''),
      headingTitle: (i, c, sp) => sp === 'manual' ? `Lá #${i + 1} · ${c.name_en}` : (sp === 3 ? `${TAROT_SLOTS[i]} · ${c.name_en}` : c.name_en),
      isCenter: () => false,
      isHighlight: () => false,
      hdImage: c => {
        const u = tarotFallback(c);
        return u ? { src: `images/tarot-hd/${c.id}.webp`, fallback: u.replace('width=400', 'width=800') } : null;
      },
      frontHtml: (c, rev) => {
        const meta = c.arcana === 'major'
          ? { num: roman(parseInt(String(c.id).replace(/\D/g, ''), 10) || 0), suit: 'Ẩn Chính' }
          : { num: '', suit: TAROT_SUITS[c.suit] || c.suit || '' };
        const kw = (c.keywords || []).map(k => `<span>${esc(k)}</span>`).join(' · ');
        return `
          <div class="card-side card-front-face${rev ? ' reversed' : ''} has-art">
            ${artMarkup(`images/tarot/${esc(c.id)}.png`, tarotFallback(c), c.name_en, c.name_en)}
            <div class="card-front-inner">
              ${meta.num ? `<div class="card-num">${meta.num}</div>` : ''}
              <div class="card-suit">${esc(meta.suit)}</div>
              <div class="card-name-txt">${esc(c.name_en)}</div>
              <div class="card-kw-txt">${kw}</div>
            </div>
          </div>`;
      },
      meaningHtml: (c, rev) => `
        <p class="dir-tag${rev ? ' rev' : ''}">${rev ? '(Ngược)' : 'Xuôi'}</p>
        <p class="meaning-body">${esc(rev ? c.reversed : c.upright)}</p>
        <p class="meaning-quote">${esc(c.message)}</p>`
    },

    lenormand: {
      id: 'lenormand',
      title: 'Lenormand',
      dataUrl: 'data/lenormand.json',
      supportsReversed: false,
      spreads: [
        { count: 1, label: '1 Lá' },
        { count: 3, label: '3 Lá' },
        { count: 5, label: '5 Lá' },
        { count: 9, label: '9 Lá (3×3)' },
        { count: 36, label: 'Grand Tableau (36)' }
      ],
      defaultSpread: 1,
      filters: [{ id: 'all', label: 'Tất cả (36)' }],
      filterCard: () => true,
      usesGridMeanings: sp => sp === 3 || sp === 5 || sp === 'manual',
      usesModalOnly: sp => sp === 9 || sp === 36,
      slotTitle: (i, sp) => sp === 'manual' ? `Lá #${i + 1}` : '',
      headingTitle: (i, c, sp) => sp === 'manual' ? `Lá #${i + 1} · ${c.name_en}` : c.name_en,
      hdImage: c => ({ src: `images/lenormand-hd/${twoDigit(c.number)}.webp`, fallback: lenormandFallback(c).replace('width=400', 'width=800') }),
      isCenter: (i, sp) => (sp === 5 && i === 2) || (sp === 9 && i === 4),
      isHighlight: (c, sp) => sp === 36 && (c.number === 28 || c.number === 29),
      frontHtml: (c, _rev, sp) => {
        const kw = sp === 36 ? '' : `<div class="card-kw-txt">${(c.keywords || []).slice(0, 3).map(k => `<span>${esc(k)}</span>`).join(' · ')}</div>`;
        return `
          <div class="card-side card-front-face card-front-lenormand has-art">
            ${artMarkup(`images/lenormand-web/${twoDigit(c.number)}.webp`, lenormandFallback(c), c.name_en, '')}
            <div class="card-front-inner">
              <div class="card-num">${esc(c.number)}</div>
              <div class="card-name-txt">${esc(c.name_en)}</div>
              ${kw}
            </div>
          </div>`;
      },
      meaningHtml: c => `
        <div class="lenormand-list">
          <p class="lenormand-row"><strong>Ý nghĩa:</strong> ${esc(c.meaning)}</p>
          <p class="lenormand-row"><strong>Tình cảm:</strong> ${esc(c.love)}</p>
          <p class="lenormand-row"><strong>Công việc:</strong> ${esc(c.work)}</p>
          <p class="lenormand-row"><strong>Nếu là người:</strong> ${esc(c.as_person)}</p>
        </div>
        <p class="meaning-quote">${esc(c.message)}</p>`
    },

    tealeaf: {
      id: 'tealeaf',
      title: 'Tea Leaf',
      dataUrl: 'data/tealeaf.json',
      supportsReversed: false,
      dynamicSpreads: true,
      spreads: [],
      spreadDefs: {},
      defaultSpread: null,
      filters: [
        { id: 'all', label: 'Tất cả (200)' },
        { id: 'symbol', label: 'Biểu tượng (182)' },
        { id: 'house', label: '6 Nhà' },
        { id: 'month', label: '12 Tháng' }
      ],
      filterCard: (c, f) => f === 'all' ? true : c.group === f,
      onLoad(data) {
        this.spreadDefs = {};
        this.spreads = (data.spreads || []).map(sp => {
          this.spreadDefs[sp.id] = sp;
          return { count: sp.id, label: sp.name_vi };
        });
        this.defaultSpread = this.spreads.length ? this.spreads[0].count : null;
      },
      def(sp) { return this.spreadDefs[sp] || null; },
      hasAnchors(sp) { const d = this.def(sp); return !!(d && d.anchors); },
      getLayout(sp) {
        if (sp === 'manual') return 'flat';
        const d = this.def(sp);
        if (!d) return 'flat';
        if (d.anchors) return 'anchors';
        if (d.layout === 'pyramid') return 'pyramid';
        return 'flat';
      },
      isSmall(sp) {
        if (sp === 'manual') return false;
        const d = this.def(sp);
        return !d || d.anchors || (d.count || 0) > 3;
      },
      usesGridMeanings(sp) {
        if (sp === 'manual') return true;
        const d = this.def(sp);
        return !!(d && !d.anchors && d.count === 3);
      },
      usesModalOnly(sp) { return this.isSmall(sp); },
      slotTitle(i, sp, item) {
        if (sp === 'manual') return `Lá #${i + 1}`;
        if (item && (item.anchor || item.anchorCard)) return '';
        const d = this.def(sp);
        if (!d || !d.positions || d.count === 1) return '';
        return (d.positions[i] && d.positions[i].label) || '';
      },
      headingTitle(i, c, sp, item) {
        if (sp === 'manual') return `Lá #${i + 1} · ${c.name_en}`;
        if (item && item.anchorCard) return `${item.anchorCard.name_en} · ${c.name_en}`;
        const pos = this.slotTitle(i, sp, item);
        return pos ? `${pos} · ${c.name_en}` : c.name_en;
      },
      isCenter: () => false,
      isHighlight: () => false,
      frontHtml(c, _rev, sp) {
        const small = this.isSmall(sp);
        const anchorCls = c.group === 'symbol' ? '' : ' tealeaf-anchor';
        const cap = (!small && c.caption) ? `<div class="tl-cap">${esc(c.caption)}</div>` : '';
        const sym = tealeafGlyph(c);
        return `
          <div class="card-side card-front-face card-front-tealeaf${anchorCls}${small ? ' tl-small' : ''} has-art">
            ${artMarkup(`images/tealeaf-web/${c.id}.webp`, '', c.name_en, '')}
            <div class="card-front-inner">
              ${sym ? `<div class="tl-symbol">${sym}</div>` : ''}
              <div class="tl-title">${esc(c.name_en)}</div>
              ${cap}
            </div>
          </div>`;
      },
      hdImage: c => ({ src: `images/tealeaf-hd/${c.id}.webp`, fallback: '', round: true }),
      meaningHtml: c => {
        const kw = (c.keywords || []).map(esc).join(' · ');
        return `
          ${c.caption ? `<p class="tl-m-cap">${esc(c.caption)}</p>` : ''}
          ${kw ? `<p class="tl-m-kw">${kw}</p>` : ''}
          <p class="meaning-body">${esc(c.meaning)}</p>`;
      },
      assembleHand(cards, sp, per, chosen) {
        const d = this.def(sp);
        if (!d) return [];
        if (!d.anchors) return chosen.slice(0, d.count).map(c => ({ card: c, reversed: false }));
        let anchors = cards.filter(c => c.group === d.anchors);
        if (d.anchor_order) {
          anchors = d.anchor_order.map(n => anchors.find(a => a.name_en.toLowerCase() === String(n).toLowerCase())).filter(Boolean);
        }
        if (d.start === 'current-month') {
          const m = new Date().getMonth();
          anchors = anchors.slice(m).concat(anchors.slice(0, m));
        }
        const hand = [];
        let k = 0;
        anchors.forEach((a, gi) => {
          hand.push({ card: a, reversed: false, anchor: true, group: gi });
          for (let j = 0; j < per; j++) {
            if (chosen[k]) hand.push({ card: chosen[k++], reversed: false, anchorCard: a, group: gi });
          }
        });
        return hand;
      },
      quickDraw(cards, sp, per) {
        const d = this.def(sp);
        if (!d) return null;
        return this.assembleHand(cards, sp, per, shuffle(cards.filter(c => c.group === 'symbol')));
      }
    }
  };

  /* ---------- Trạng thái ---------- */
  const cache = {};
  let activeTab = 'spread';
  let activeDeck = 'tarot';
  let deckCards = [];
  let activeSpread = DECKS.tarot.defaultSpread;
  let allowRev = false;
  let hand = [];
  let perGroup = 2;
  const flipped = new Set();

  let pool = [];
  let picked = [];
  let needed = 1;

  let libFilter = 'all';
  let manualList = [];
  let journal = readJournal();
  let quietTimer = null;

  /* ---------- Tham chiếu DOM ---------- */
  const $topbar = document.getElementById('topbar');
  const $brandDeckName = document.getElementById('brandDeckName');
  const $brandSpreadName = document.getElementById('brandSpreadName');
  const $deckSwitcher = document.getElementById('deckSwitcher');
  const $navViews = document.getElementById('navViews');
  const $journalBadge = document.getElementById('journalBadge');

  const $setupStrip = document.getElementById('setupStrip');
  const $spreadOptions = document.getElementById('spreadOptions');
  const $perAnchorGroup = document.getElementById('perAnchorGroup');
  const $perAnchorOptions = document.getElementById('perAnchorOptions');
  const $questionInput = document.getElementById('questionInput');
  const $reversedGroup = document.getElementById('reversedGroup');
  const $reversedToggle = document.getElementById('reversedToggle');

  const $stage = document.getElementById('stage');
  const $errorBox = document.getElementById('errorBox');
  const $errorText = document.getElementById('errorText');

  const $viewSpread = document.getElementById('viewSpread');
  const $viewLibrary = document.getElementById('viewLibrary');
  const $viewManual = document.getElementById('viewManual');
  const $viewJournal = document.getElementById('viewJournal');

  const $questionWhisper = document.getElementById('questionWhisper');
  const $ritualIdle = document.getElementById('ritualIdle');
  const $idleStartBtn = document.getElementById('idleStartBtn');
  const $shuffleStage = document.getElementById('shuffleStage');
  const $shuffleCounter = document.getElementById('shuffleCounter');
  const $ribbonScroller = document.getElementById('ribbonScroller');
  const $ribbonLeftBtn = document.getElementById('ribbonLeftBtn');
  const $ribbonRightBtn = document.getElementById('ribbonRightBtn');
  const $reshuffleBtn = document.getElementById('reshuffleBtn');
  const $autoPickBtn = document.getElementById('autoPickBtn');

  const $spreadCanvas = document.getElementById('spreadCanvas');
  const $meaningsGrid = document.getElementById('meaningsGrid');
  const $spreadCaption = document.getElementById('spreadCaption');

  const $actionBar = document.getElementById('actionBar');
  const $shuffleStartBtn = document.getElementById('shuffleStartBtn');
  const $instantDrawBtn = document.getElementById('instantDrawBtn');
  const $flipAllBtn = document.getElementById('flipAllBtn');
  const $resetSpreadBtn = document.getElementById('resetSpreadBtn');

  const $libraryHeading = document.getElementById('libraryHeading');
  const $libraryMeta = document.getElementById('libraryMeta');
  const $librarySearch = document.getElementById('librarySearch');
  const $libraryFilters = document.getElementById('libraryFilters');
  const $libraryGrid = document.getElementById('libraryGrid');

  const $manualMeta = document.getElementById('manualMeta');
  const $manualQuestion = document.getElementById('manualQuestion');
  const $manualSearch = document.getElementById('manualSearch');
  const $manualChips = document.getElementById('manualChips');
  const $manualClearBtn = document.getElementById('manualClearBtn');
  const $manualApplyBtn = document.getElementById('manualApplyBtn');
  const $manualGrid = document.getElementById('manualGrid');

  const $journalStack = document.getElementById('journalStack');
  const $journalClearBtn = document.getElementById('journalClearBtn');

  const $modal = document.getElementById('detailModal');
  const $modalCard = document.getElementById('modalCard');
  const $modalTitle = document.getElementById('modalTitle');
  const $modalContent = document.getElementById('modalContent');
  const $modalCloseBtn = document.getElementById('modalCloseBtn');

  /* ---------- Chế độ tĩnh lặng khi đang xem bài ---------- */
  function wakeChrome() {
    $topbar.classList.remove('quiet');
    $setupStrip.classList.remove('quiet');
    $actionBar.classList.remove('quiet');
    clearTimeout(quietTimer);
    if (hand.length > 0 && activeTab === 'spread') {
      quietTimer = setTimeout(() => {
        $topbar.classList.add('quiet');
        $setupStrip.classList.add('quiet');
        $actionBar.classList.add('quiet');
      }, 3800);
    }
  }

  function refreshSpreadTag() {
    const cfg = DECKS[activeDeck];
    if (activeSpread === 'manual') {
      $brandSpreadName.textContent = 'Tự chọn';
      return;
    }
    const found = cfg.spreads.find(s => s.count === activeSpread);
    $brandSpreadName.textContent = found ? found.label : '';
  }

  /* ---------- Nhật ký ---------- */
  function readJournal() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch (e) { return []; }
  }

  function writeJournal() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(journal.slice(0, 60))); } catch (e) {}
    renderJournalBadge();
  }

  function renderJournalBadge() {
    $journalBadge.textContent = String(journal.length);
    $journalBadge.classList.toggle('hidden', journal.length === 0);
  }

  function saveReading(deckId, spId, q, items, mode) {
    if (!items || !items.length) return;
    const cfg = DECKS[deckId];
    const spObj = cfg.spreads.find(s => s.count === spId);
    journal.unshift({
      id: Date.now() + '-' + randInt(9999),
      time: new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }),
      deckId,
      deckTitle: cfg.title,
      spreadId: spId,
      spreadLabel: spId === 'manual' ? `Tự chọn (${items.length} lá)` : (spObj ? spObj.label : String(spId)),
      mode,
      question: (q || '').trim(),
      cards: items.map(it => ({
        cardId: it.card.id,
        name_en: it.card.name_en,
        name_vi: it.card.name_vi || '',
        reversed: !!it.reversed,
        anchor: !!it.anchor,
        anchorCardId: it.anchorCard ? it.anchorCard.id : null,
        group: it.group
      }))
    });
    writeJournal();
  }

  /* ---------- Lỗi & Cửa sổ chi tiết ---------- */
  function showNotice(msg) {
    $errorText.textContent = msg;
    $errorBox.classList.remove('hidden');
  }

  function hideNotice() {
    $errorBox.classList.add('hidden');
  }

  function openDetail(idx, item) {
    const cfg = DECKS[activeDeck];
    const heading = cfg.headingTitle(idx, item.card, activeSpread, item);
    $modalTitle.textContent = heading;
    const big = cfg.hdImage ? cfg.hdImage(item.card) : null;
    let artPart = '';
    if (big) {
      artPart = `
        <div class="sheet-art${item.reversed ? ' rev' : ''}${big.round ? ' round' : ''}">
          <img src="${big.src}" data-fb="${big.fallback || ''}" alt="${esc(item.card.name_en)}"
               onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb='';}else{this.closest('.sheet-art').remove();document.getElementById('modalCard').classList.remove('art-sheet');}">
        </div>`;
    }
    $modalCard.classList.toggle('art-sheet', !!big);
    $modalContent.innerHTML = artPart + `<div class="sheet-copy" data-heading="${esc(heading)}">${cfg.meaningHtml(item.card, item.reversed)}</div>`;
    $modal.classList.remove('hidden');
  }

  function closeDetail() {
    $modal.classList.add('hidden');
  }

  /* ---------- Nạp dữ liệu JSON ---------- */
  async function loadDeckData(deckId) {
    const cfg = DECKS[deckId];
    if (cache[deckId]) {
      deckCards = cache[deckId];
      hideNotice();
      return true;
    }
    try {
      const resp = await fetch(cfg.dataUrl);
      if (!resp.ok) throw new Error(resp.status);
      const json = await resp.json();
      if (!Array.isArray(json.cards) || json.cards.length === 0) throw new Error('Dữ liệu trống');
      cache[deckId] = json.cards;
      if (typeof cfg.onLoad === 'function') cfg.onLoad(json);
      if (activeDeck === deckId) {
        deckCards = json.cards;
        hideNotice();
        if (cfg.dynamicSpreads) {
          activeSpread = cfg.defaultSpread;
          buildSpreadChips(cfg);
          togglePerAnchorChip(cfg);
          refreshSpreadTag();
        }
      }
      return true;
    } catch (err) {
      if (activeDeck === deckId) {
        deckCards = [];
        showNotice(`Không thể tải dữ liệu bộ ${cfg.title} (${cfg.dataUrl}).\nChi tiết: ${err.message}`);
      }
      return false;
    }
  }

  /* ---------- Chuyển không gian & Bộ bài ---------- */
  function setTab(tab) {
    activeTab = tab;
    $navViews.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    $viewSpread.classList.toggle('hidden', tab !== 'spread');
    $viewLibrary.classList.toggle('hidden', tab !== 'library');
    $viewManual.classList.toggle('hidden', tab !== 'manual');
    $viewJournal.classList.toggle('hidden', tab !== 'journal');
    $actionBar.classList.toggle('hidden', tab !== 'spread');
    $setupStrip.classList.toggle('hidden', tab !== 'spread');

    if (tab === 'library') drawLibrary();
    else if (tab === 'manual') drawManual();
    else if (tab === 'journal') drawJournal();
    wakeChrome();
  }

  function buildSpreadChips(cfg) {
    $spreadOptions.innerHTML = '';
    cfg.spreads.forEach(sp => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn' + (sp.count === activeSpread ? ' active' : '');
      btn.textContent = sp.label;
      btn.addEventListener('click', () => {
        $spreadOptions.querySelectorAll('.chip-btn').forEach(x => x.classList.remove('active'));
        btn.classList.add('active');
        activeSpread = sp.count;
        togglePerAnchorChip(cfg);
        refreshSpreadTag();
      });
      $spreadOptions.appendChild(btn);
    });
  }

  function togglePerAnchorChip(cfg) {
    const show = !!(cfg.hasAnchors && cfg.hasAnchors(activeSpread));
    $perAnchorGroup.classList.toggle('hidden', !show);
  }

  function resetStage() {
    hand = [];
    flipped.clear();
    $spreadCanvas.innerHTML = '';
    $spreadCanvas.className = 'spread-canvas';
    $meaningsGrid.innerHTML = '';
    $meaningsGrid.classList.add('hidden');
    $spreadCaption.classList.add('hidden');
    $flipAllBtn.classList.add('hidden');
    $resetSpreadBtn.classList.add('hidden');
    $shuffleStage.classList.add('hidden');
    $questionWhisper.classList.add('hidden');
    $ritualIdle.classList.remove('hidden');
    closeDetail();
    wakeChrome();
  }

  async function switchDeck(deckId) {
    const cfg = DECKS[deckId];
    if (!cfg) return;
    activeDeck = deckId;
    activeSpread = cfg.defaultSpread;
    libFilter = 'all';
    manualList = [];

    $deckSwitcher.querySelectorAll('.pill-btn').forEach(b => b.classList.toggle('active', b.dataset.deck === deckId));
    $stage.className = `stage deck-${deckId}`;
    $brandDeckName.textContent = cfg.title;
    $reversedGroup.classList.toggle('hidden', !cfg.supportsReversed);

    resetStage();
    buildSpreadChips(cfg);
    togglePerAnchorChip(cfg);
    refreshSpreadTag();
    await loadDeckData(deckId);

    if (activeTab === 'library') drawLibrary();
    if (activeTab === 'manual') drawManual();
  }

  /* ---------- Xào bài & Chọn từng lá mượt mà ---------- */
  function countNeeded() {
    const cfg = DECKS[activeDeck];
    if (activeDeck === 'tealeaf') {
      const d = cfg.def(activeSpread);
      if (!d) return 1;
      if (d.anchors) return (d.anchors === 'house' ? 6 : 12) * perGroup;
      return d.count || 1;
    }
    return Number(activeSpread) || 1;
  }

  function beginShuffle() {
    if (!deckCards.length) {
      showNotice('Chưa có dữ liệu bài để xào.');
      return;
    }
    setTab('spread');
    hideNotice();
    resetStage();
    $ritualIdle.classList.add('hidden');

    const source = activeDeck === 'tealeaf' ? deckCards.filter(c => c.group === 'symbol') : deckCards;
    pool = shuffle(source);
    picked = [];
    needed = countNeeded();

    const q = $questionInput.value.trim();
    if (q) {
      $questionWhisper.textContent = `« ${q} »`;
      $questionWhisper.classList.remove('hidden');
    }

    $shuffleStage.classList.remove('hidden');
    renderRibbon();
  }

  function updateCounter() {
    const left = needed - picked.length;
    $shuffleCounter.textContent = left > 0
      ? `Đã chọn ${picked.length} / ${needed} lá · Còn ${left} lá`
      : `Đã đủ ${needed} lá`;
  }

  function renderRibbon() {
    $ribbonScroller.innerHTML = '';
    updateCounter();

    pool.forEach((card, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'ribbon-item';
      el.setAttribute('aria-label', `Lá thứ ${i + 1}`);
      el.addEventListener('click', () => {
        if (el.classList.contains('picked') || picked.length >= needed) return;
        el.classList.add('picked');
        picked.push(card);
        updateCounter();
        if (picked.length >= needed) setTimeout(finishShufflePick, 260);
      });
      $ribbonScroller.appendChild(el);
    });

    setTimeout(() => {
      $ribbonScroller.scrollLeft = Math.max(0, ($ribbonScroller.scrollWidth - $ribbonScroller.clientWidth) * 0.25);
    }, 30);
  }

  function autoPickRest() {
    const avail = shuffle(Array.from($ribbonScroller.querySelectorAll('.ribbon-item:not(.picked)')));
    while (picked.length < needed && avail.length) {
      const node = avail.pop();
      const idx = Array.from($ribbonScroller.children).indexOf(node);
      node.classList.add('picked');
      picked.push(pool[idx]);
    }
    updateCounter();
    if (picked.length >= needed) setTimeout(finishShufflePick, 220);
  }

  function finishShufflePick() {
    const cfg = DECKS[activeDeck];
    $shuffleStage.classList.add('hidden');
    if (activeDeck === 'tealeaf') {
      hand = cfg.assembleHand(deckCards, activeSpread, perGroup, picked);
    } else {
      hand = picked.map(card => ({
        card,
        reversed: (cfg.supportsReversed && allowRev) ? flipCoin() : false
      }));
    }
    renderSpread();
    saveReading(activeDeck, activeSpread, $questionInput.value, hand, 'Xào & tự rút');
  }

  /* Kéo ngang mượt trên dải bài */
  (() => {
    let down = false, startX = 0, startScroll = 0;
    $ribbonScroller.addEventListener('mousedown', e => {
      down = true;
      startX = e.pageX - $ribbonScroller.offsetLeft;
      startScroll = $ribbonScroller.scrollLeft;
    });
    window.addEventListener('mouseup', () => { down = false; });
    $ribbonScroller.addEventListener('mousemove', e => {
      if (!down) return;
      const dx = (e.pageX - $ribbonScroller.offsetLeft - startX) * 1.35;
      if (Math.abs(dx) > 6) {
        e.preventDefault();
        $ribbonScroller.scrollLeft = startScroll - dx;
      }
    });
  })();

  /* ---------- Hiển thị & Lật bài ---------- */
  function backFaceHtml() {
    return `
      <div class="card-side card-back-face">
        <div class="card-back-frame">
          <div class="card-back-seal">✦</div>
        </div>
      </div>`;
  }

  function buildSlot(cfg, item, idx, modalOnly, gridMeanings) {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.style.animationDelay = `${Math.min(idx * 55, 650)}ms`;
    if (cfg.isCenter(idx, activeSpread)) slot.classList.add('center-slot');
    if (cfg.isHighlight(item.card, activeSpread)) slot.classList.add('highlight-slot');
    if (item.anchor) slot.classList.add('anchor-slot');

    const label = cfg.slotTitle(idx, activeSpread, item);
    const labelHtml = label ? `<div class="slot-label">${esc(label)}</div>` : '';
    const inlineMeaning = modalOnly
      ? ''
      : `<div class="slot-meaning" style="display:none;">${cfg.meaningHtml(item.card, item.reversed)}</div>`;

    slot.innerHTML =
      labelHtml +
      `<div class="card-stage" data-idx="${idx}">
         <div class="card-flipper${item.anchor ? ' flipped' : ''}">
           ${backFaceHtml()}
           ${cfg.frontHtml(item.card, item.reversed, activeSpread)}
         </div>
       </div>` +
      inlineMeaning;

    if (item.anchor) flipped.add(idx);

    if (gridMeanings) {
      const tile = document.createElement('article');
      tile.className = 'meaning-tile';
      tile.dataset.idx = String(idx);
      tile.style.display = 'none';
      tile.innerHTML =
        `<h3 class="meaning-tile-head">${esc(cfg.headingTitle(idx, item.card, activeSpread, item))}</h3>` +
        cfg.meaningHtml(item.card, item.reversed);
      $meaningsGrid.appendChild(tile);
    }

    slot.querySelector('.card-stage').addEventListener('click', () => {
      if (!flipped.has(idx)) turnCard(idx, slot);
      else openDetail(idx, item);
    });

    return slot;
  }

  function renderSpread(autoFlip) {
    const cfg = DECKS[activeDeck];
    const gridMeanings = cfg.usesGridMeanings(activeSpread);
    const modalOnly = cfg.usesModalOnly(activeSpread);
    const layout = cfg.getLayout ? cfg.getLayout(activeSpread) : 'flat';

    $ritualIdle.classList.add('hidden');
    $spreadCanvas.innerHTML = '';
    $spreadCanvas.className = `spread-canvas deck-${activeDeck} spread-${activeSpread} layout-${layout}`;
    $meaningsGrid.innerHTML = '';
    $meaningsGrid.classList.toggle('hidden', !gridMeanings);
    flipped.clear();
    closeDetail();

    const slots = hand.map((item, idx) => buildSlot(cfg, item, idx, modalOnly, gridMeanings));

    if (layout === 'pyramid') {
      const d = cfg.def(activeSpread);
      (d.rows || []).forEach(r => {
        const rowEl = document.createElement('div');
        rowEl.className = 'pyramid-row';
        r.forEach(num => { if (slots[num - 1]) rowEl.appendChild(slots[num - 1]); });
        $spreadCanvas.appendChild(rowEl);
      });
    } else if (layout === 'anchors') {
      let grp = null;
      hand.forEach((item, idx) => {
        if (item.anchor) {
          grp = document.createElement('div');
          grp.className = 'anchor-group';
          $spreadCanvas.appendChild(grp);
        }
        grp.appendChild(slots[idx]);
      });
    } else {
      slots.forEach(s => $spreadCanvas.appendChild(s));
    }

    const d = cfg.def ? cfg.def(activeSpread) : null;
    if (d && d.note) {
      $spreadCaption.textContent = d.note;
      $spreadCaption.classList.remove('hidden');
    } else {
      $spreadCaption.classList.add('hidden');
    }

    $flipAllBtn.classList.remove('hidden');
    $resetSpreadBtn.classList.remove('hidden');
    wakeChrome();

    if (autoFlip) setTimeout(turnAllCards, 140);
  }

  function turnCard(idx, slot) {
    if (flipped.has(idx)) return;
    flipped.add(idx);
    slot.querySelector('.card-flipper').classList.add('flipped');

    const meaning = slot.querySelector('.slot-meaning');
    const tile = $meaningsGrid.querySelector(`.meaning-tile[data-idx="${idx}"]`);
    if (meaning || tile) {
      setTimeout(() => {
        if (meaning) { meaning.style.display = ''; meaning.classList.add('revealed'); }
        if (tile) { tile.style.display = ''; tile.classList.add('revealed'); }
      }, 480);
    }
  }

  function turnAllCards() {
    const slots = $spreadCanvas.querySelectorAll('.slot');
    const delayStep = slots.length > 12 ? 32 : (slots.length > 5 ? 90 : 160);
    slots.forEach(slot => {
      const idx = Number(slot.querySelector('.card-stage').dataset.idx);
      if (!flipped.has(idx)) setTimeout(() => turnCard(idx, slot), idx * delayStep);
    });
  }

  function instantDraw() {
    const cfg = DECKS[activeDeck];
    if (!deckCards.length) {
      showNotice('Chưa có dữ liệu bài.');
      return;
    }
    setTab('spread');
    resetStage();
    const q = $questionInput.value.trim();
    if (q) {
      $questionWhisper.textContent = `« ${q} »`;
      $questionWhisper.classList.remove('hidden');
    }

    if (typeof cfg.quickDraw === 'function') {
      const built = cfg.quickDraw(deckCards, activeSpread, perGroup);
      if (!built) { showNotice('Chưa chọn kiểu trải.'); return; }
      hideNotice();
      hand = built;
      renderSpread();
      saveReading(activeDeck, activeSpread, q, hand, 'Bốc ngay');
      return;
    }

    if (deckCards.length < activeSpread) {
      showNotice(`Bộ bài chỉ có ${deckCards.length} lá.`);
      return;
    }

    hideNotice();
    hand = shuffle(deckCards).slice(0, activeSpread).map(card => ({
      card,
      reversed: (cfg.supportsReversed && allowRev) ? flipCoin() : false
    }));
    renderSpread();
    saveReading(activeDeck, activeSpread, q, hand, 'Bốc ngay');
  }

  /* ---------- Thư viện ---------- */
  function drawLibrary() {
    const cfg = DECKS[activeDeck];
    $libraryHeading.textContent = `Thư viện ${cfg.title}`;
    $libraryFilters.innerHTML = '';

    (cfg.filters || []).forEach(f => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip-btn' + (libFilter === f.id ? ' active' : '');
      chip.textContent = f.label;
      chip.addEventListener('click', () => { libFilter = f.id; drawLibrary(); });
      $libraryFilters.appendChild(chip);
    });

    const kw = ($librarySearch.value || '').trim().toLowerCase();
    const list = deckCards.filter(c => {
      if (!cfg.filterCard(c, libFilter)) return false;
      if (!kw) return true;
      return [c.name_en, c.name_vi, (c.keywords || []).join(' '), c.caption || ''].join(' ').toLowerCase().includes(kw);
    });

    $libraryMeta.textContent = `${list.length} lá`;
    $libraryGrid.innerHTML = '';

    list.forEach(card => {
      const th = thumbSource(activeDeck, card);
      const cardEl = document.createElement('div');
      cardEl.className = 'catalog-card';
      cardEl.innerHTML = `
        <div class="catalog-thumb">
          <img src="${th.src}" data-fb="${th.fb}" alt="${esc(card.name_en)}" loading="lazy"
               onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb='';}else{this.remove();}">
        </div>
        <div class="catalog-en">${esc(card.name_en)}</div>
        <div class="catalog-vi">${esc(card.name_vi || '')}</div>
      `;
      cardEl.addEventListener('click', () => openDetail(0, { card, reversed: false }));
      $libraryGrid.appendChild(cardEl);
    });
  }

  /* ---------- Tự chọn ---------- */
  function drawManualChips() {
    $manualMeta.textContent = `Đã chọn: ${manualList.length} lá`;
    $manualApplyBtn.disabled = manualList.length === 0;
    $manualChips.innerHTML = '';

    if (!manualList.length) {
      $manualChips.innerHTML = '<span class="tray-placeholder">Chạm vào lá bài phía bên dưới để thêm vào chuỗi...</span>';
      return;
    }

    const cfg = DECKS[activeDeck];
    manualList.forEach((entry, i) => {
      const tag = document.createElement('div');
      tag.className = 'picked-tag';
      const revBtn = cfg.supportsReversed
        ? `<button type="button" class="rev-toggle-btn${entry.reversed ? ' active' : ''}">${entry.reversed ? 'Ngược' : 'Xuôi'}</button>`
        : '';
      tag.innerHTML = `<span class="picked-order">#${i + 1}</span><span>${esc(entry.card.name_en)}</span>${revBtn}<button type="button" class="remove-tag-btn">✕</button>`;
      if (cfg.supportsReversed) {
        tag.querySelector('.rev-toggle-btn').addEventListener('click', () => {
          entry.reversed = !entry.reversed;
          drawManualChips();
        });
      }
      tag.querySelector('.remove-tag-btn').addEventListener('click', () => {
        manualList.splice(i, 1);
        drawManualChips();
      });
      $manualChips.appendChild(tag);
    });
  }

  function drawManual() {
    drawManualChips();
    const kw = ($manualSearch.value || '').trim().toLowerCase();
    const list = deckCards.filter(c => {
      if (!kw) return true;
      return [c.name_en, c.name_vi, (c.keywords || []).join(' ')].join(' ').toLowerCase().includes(kw);
    });

    $manualGrid.innerHTML = '';
    list.forEach(card => {
      const th = thumbSource(activeDeck, card);
      const cardEl = document.createElement('div');
      cardEl.className = 'catalog-card';
      cardEl.innerHTML = `
        <div class="catalog-thumb">
          <img src="${th.src}" data-fb="${th.fb}" alt="${esc(card.name_en)}" loading="lazy"
               onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb='';}else{this.remove();}">
        </div>
        <div class="catalog-en">${esc(card.name_en)}</div>
        <div class="catalog-vi">${esc(card.name_vi || '')}</div>
      `;
      cardEl.addEventListener('click', () => {
        manualList.push({ card, reversed: false });
        drawManualChips();
      });
      $manualGrid.appendChild(cardEl);
    });
  }

  function applyManual() {
    if (!manualList.length) return;
    const chosenCopy = manualList.map(x => ({ card: x.card, reversed: x.reversed }));
    const note = $manualQuestion.value.trim();
    setTab('spread');
    resetStage();
    activeSpread = 'manual';
    refreshSpreadTag();
    hand = chosenCopy;
    if (note) {
      $questionWhisper.textContent = `« ${note} »`;
      $questionWhisper.classList.remove('hidden');
    }
    renderSpread(true);
    saveReading(activeDeck, 'manual', note, hand, 'Tự chọn');
  }

  /* ---------- Nhật ký ---------- */
  function drawJournal() {
    renderJournalBadge();
    $journalClearBtn.classList.toggle('hidden', journal.length === 0);
    $journalStack.innerHTML = '';

    if (!journal.length) {
      $journalStack.innerHTML = '<p class="journal-empty">Chưa có trải bài nào được lưu lại.</p>';
      return;
    }

    journal.forEach((entry, idx) => {
      const box = document.createElement('article');
      box.className = 'journal-entry';
      const chips = entry.cards.filter(it => !it.anchor)
        .map(it => `<span class="journal-card-chip">${esc(it.name_en)}${it.reversed ? ' (Ngược)' : ''}</span>`).join('');

      box.innerHTML = `
        <div class="journal-head">
          <div class="journal-tags">
            <span class="journal-pill">${esc(entry.deckTitle)}</span>
            <span>${esc(entry.spreadLabel)}</span>
            <span>· ${esc(entry.mode)}</span>
          </div>
          <span style="font-size:0.86rem;color:var(--text-soft);">${esc(entry.time)}</span>
        </div>
        ${entry.question ? `<p class="journal-q">« ${esc(entry.question)} »</p>` : ''}
        <div class="journal-cards">${chips}</div>
        <div class="journal-actions">
          <button type="button" class="ghost-btn js-open">Mở lại trải bài</button>
          <button type="button" class="ghost-btn danger js-del">Xóa</button>
        </div>
      `;

      box.querySelector('.js-open').addEventListener('click', async () => {
        await switchDeck(entry.deckId);
        setTab('spread');
        resetStage();
        activeSpread = entry.spreadId;
        refreshSpreadTag();
        hand = entry.cards.map(it => {
          const found = deckCards.find(c => c.id === it.cardId) || { id: it.cardId, name_en: it.name_en, name_vi: it.name_vi, group: 'symbol' };
          const anc = it.anchorCardId ? deckCards.find(c => c.id === it.anchorCardId) : null;
          return { card: found, reversed: !!it.reversed, anchor: !!it.anchor, anchorCard: anc, group: it.group };
        });
        if (entry.question) {
          $questionWhisper.textContent = `« ${entry.question} »`;
          $questionWhisper.classList.remove('hidden');
        }
        renderSpread(true);
      });

      box.querySelector('.js-del').addEventListener('click', () => {
        journal.splice(idx, 1);
        writeJournal();
        drawJournal();
      });

      $journalStack.appendChild(box);
    });
  }

  /* ---------- Sự kiện ---------- */
  window.addEventListener('mousemove', wakeChrome, { passive: true });
  window.addEventListener('touchstart', wakeChrome, { passive: true });

  $deckSwitcher.querySelectorAll('.pill-btn').forEach(b => {
    b.addEventListener('click', () => { if (b.dataset.deck && b.dataset.deck !== activeDeck) switchDeck(b.dataset.deck); });
  });

  $navViews.querySelectorAll('.nav-btn').forEach(b => {
    b.addEventListener('click', () => { if (b.dataset.tab) setTab(b.dataset.tab); });
  });

  $idleStartBtn.addEventListener('click', beginShuffle);
  $shuffleStartBtn.addEventListener('click', beginShuffle);
  $resetSpreadBtn.addEventListener('click', beginShuffle);
  $instantDrawBtn.addEventListener('click', instantDraw);
  $flipAllBtn.addEventListener('click', turnAllCards);

  $ribbonLeftBtn.addEventListener('click', () => $ribbonScroller.scrollBy({ left: -340, behavior: 'smooth' }));
  $ribbonRightBtn.addEventListener('click', () => $ribbonScroller.scrollBy({ left: 340, behavior: 'smooth' }));
  $reshuffleBtn.addEventListener('click', beginShuffle);
  $autoPickBtn.addEventListener('click', autoPickRest);

  $perAnchorOptions.querySelectorAll('.chip-btn').forEach(b => {
    b.addEventListener('click', () => {
      $perAnchorOptions.querySelectorAll('.chip-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      perGroup = Number(b.dataset.per) || 2;
    });
  });

  $reversedToggle.addEventListener('change', function () { allowRev = this.checked; });
  $librarySearch.addEventListener('input', drawLibrary);
  $manualSearch.addEventListener('input', drawManual);
  $manualClearBtn.addEventListener('click', () => { manualList = []; drawManualChips(); });
  $manualApplyBtn.addEventListener('click', applyManual);
  $journalClearBtn.addEventListener('click', () => { journal = []; writeJournal(); drawJournal(); });

  $modalCloseBtn.addEventListener('click', closeDetail);
  $modal.addEventListener('click', e => { if (e.target === $modal) closeDetail(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$modal.classList.contains('hidden')) closeDetail(); });

  /* ---------- Khởi tạo ---------- */
  renderJournalBadge();
  switchDeck('tarot');
})();
