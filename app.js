/* ============================================================
   XEM BÀI — App Logic (Cinema Mode + Ribbon Shuffle + Library + Manual + Journal)
   ============================================================ */
(function () {
  'use strict';

  const JOURNAL_STORAGE_KEY = 'xem-bai-salon-journal-v1';

  /* ---------- Shared Utilities ---------- */

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toRoman(num) {
    if (num === 0) return '0';
    const vals = [1000,900,500,400,100,90,50,40,10,9,5,4,1];
    const syms = ['M','CM','D','CD','C','XC','L','XL','X','IX','V','IV','I'];
    let result = '';
    for (let i = 0; i < vals.length; i++) {
      while (num >= vals[i]) {
        result += syms[i];
        num -= vals[i];
      }
    }
    return result;
  }

  function secureRandom(max) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % max;
  }

  function coinFlip() {
    const arr = new Uint8Array(1);
    crypto.getRandomValues(arr);
    return arr[0] < 128;
  }

  function shuffleDeck(cards) {
    const a = cards.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = secureRandom(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const pad2 = n => String(n).padStart(2, '0');

  /* ---------- Hình minh họa ---------- */

  const RWS_MAJOR_FILES = ['00_Fool','01_Magician','02_High_Priestess','03_Empress','04_Emperor',
    '05_Hierophant','06_Lovers','07_Chariot','08_Strength','09_Hermit','10_Wheel_of_Fortune',
    '11_Justice','12_Hanged_Man','13_Death','14_Temperance','15_Devil','16_Tower','17_Star',
    '18_Moon','19_Sun','20_Judgement','21_World'];
  const RWS_SUIT_PREFIX = { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pents' };

  function tarotImageUrl(card) {
    const n = parseInt(String(card.id).replace(/\D/g, ''), 10);
    if (isNaN(n)) return '';
    let file;
    if (card.arcana === 'major') {
      if (!RWS_MAJOR_FILES[n]) return '';
      file = 'RWS_Tarot_' + RWS_MAJOR_FILES[n] + '.jpg';
    } else {
      const pre = RWS_SUIT_PREFIX[card.suit];
      if (!pre) return '';
      file = pre + String(n).padStart(2, '0') + '.jpg';
    }
    return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + file + '?width=400';
  }

  function lenormandImageUrl(card) {
    const n = Number(card.number);
    if (!n || n < 1 || n > 36) return '';
    const x = String(2 * n - 1).padStart(2, '0');
    const file = 'Jeu de cartes divinatoire, dit "Petit Lenormand" - estampe - btv1b10529584r (' + x + ' of 74).jpg';
    return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=400';
  }

  window.__artFallback = function (img) {
    const face = img.closest('.card-face');
    const fb = img.dataset.fb;
    if (fb) {
      img.dataset.fb = '';
      img.src = fb;
      if (face) face.classList.add('art-fallback');
    } else {
      img.remove();
      if (face) face.classList.remove('has-art');
    }
  };

  function customArt(localUrl, fallbackUrl, alt, ribbonText) {
    return `<img class="card-art" src="${localUrl}" data-fb="${fallbackUrl || ''}" alt="${escapeHtml(alt)}" loading="lazy" onerror="__artFallback(this)">` +
      (ribbonText ? `<div class="card-ribbon">${escapeHtml(ribbonText)}</div>` : '');
  }

  function getCardThumbInfo(deckId, card) {
    if (deckId === 'tarot') return { src: `images/tarot/${card.id}.png`, fb: tarotImageUrl(card) };
    if (deckId === 'lenormand') return { src: `images/lenormand-web/${pad2(card.number)}.webp`, fb: lenormandImageUrl(card) };
    return { src: `images/tealeaf-web/${card.id}.webp`, fb: '' };
  }

  const TEALEAF_ICONS = {"career": "💼", "happiness": "🎈", "love": "💕", "marriage": "💒", "success": "🏆", "wealth": "💰", "january": "❄️", "february": "💌", "march": "🌱", "april": "🌧️", "may": "🌼", "june": "🍓", "july": "🌻", "august": "🍉", "september": "🍂", "october": "🎃", "november": "🍁", "december": "🎄", "angel": "👼", "ant": "🐜", "apple": "🍎", "archway": "⛩️", "arrow": "🏹", "ax": "🪓", "bag": "👜", "barrel": "🛢️", "basket": "🧺", "bat": "🦇", "bear": "🐻", "beetle": "🪲", "bell": "🔔", "bird - flying": "🕊️", "bird - perched": "🐦", "boat": "⛵", "boot": "👢", "bouquet": "💐", "bow": "🎀", "bowl": "🥣", "box": "📦", "bread": "🍞", "bridge": "🌉", "broken bridge": "🚧", "broken ring": "💔", "broken wishbone": "🦴", "broom": "🧹", "bull": "🐂", "butterfly": "🦋", "camel": "🐫", "candle": "🕯️", "cane": "🦯", "carriage": "🚃", "carrot": "🥕", "casket": "⚱️", "cat": "🐈", "caterpillar": "🐛", "chain": "⛓️", "chair - empty": "🪑", "chair - filled": "🪑", "claw": "🐾", "clouds": "☁️", "club": "🏑", "cobweb": "🕸️", "coins": "🪙", "cracked cup": "🍵", "crib": "👶", "crown": "👑", "cup": "☕", "dagger": "🗡️", "dark man": "🧔", "dark woman": "👩‍🦱", "desk": "🗃️", "diamond": "💎", "dog": "🐕", "dogs": "🐕🐕", "dog - barking": "🐶", "dog - close up": "🐶", "dog - far away": "🐕", "dolphin": "🐬", "door": "🚪", "dragon": "🐉", "eagle": "🦅", "ear": "👂", "egg": "🥚", "elephant": "🐘", "eye": "👁️", "fair man": "👱‍♂️", "fair woman": "👱‍♀️", "fan": "🌬️", "feather": "🪶", "finger": "☝️", "fire": "🔥", "firecracker": "🧨", "flag": "🚩", "flowers": "🌸", "flute": "🎶", "fly": "🪰", "forest": "🌲", "four-leaf clover": "🍀", "fox": "🦊", "frying pan": "🍳", "funnel": "🔻", "gavel": "🔨", "goldfish": "🐠", "gong": "🥁", "grapes": "🍇", "grasshopper": "🦗", "hammock": "🏝️", "hand": "✋", "handshake": "🤝", "harp": "🎼", "hat": "🎩", "haystack": "🌾", "heart": "❤️", "hills": "⛰️", "horse": "🐎", "horseshoe": "🧲", "inkpot": "🖋️", "jug": "🏺", "kangaroo": "🦘", "key": "🔑", "kite": "🪁", "knot": "🪢", "ladder": "🪜", "leg": "🦵", "lightning": "⚡", "lily": "🌼", "lion": "🦁", "lobster": "🦞", "man": "👨", "mice": "🐭", "money path": "🛣️", "moon": "🌙", "mountain": "🏔️", "mountain road": "🛤️", "mule": "🐴", "needle & thread": "🪡", "nest": "🐣", "older man": "👴", "older woman": "👵", "owl": "🦉", "pail": "🪣", "parrot": "🦜", "peacock": "🦚", "pig": "🐖", "pin": "📌", "pineapple": "🍍", "purse": "👛", "quill": "✒️", "rabbit": "🐇", "rainbow": "🌈", "ram": "🐏", "rat": "🐀", "ring": "💍", "rooster": "🐓", "rose": "🌹", "scales": "⚖️", "scissors": "✂️", "sea horse": "🌊", "shark": "🦈", "shield": "🛡️", "skull": "💀", "spear": "🔱", "staff": "🪄", "star": "⭐", "stork": "🦢", "sun": "☀️", "sunrise": "🌅", "table": "🍽️", "tankard": "🍺", "target": "🎯", "teapot": "🫖", "teardrops": "💧", "tent": "⛺", "throne": "🏰", "tiger": "🐅", "torch": "🔦", "tortoise": "🐢", "tower": "🗼", "tree": "🌳", "tulip": "🌷", "turkey": "🦃", "unicorn": "🦄", "v": "✌️", "valley": "🏞️", "vase": "🫗", "vine": "🍃", "vulture": "🦅", "wall": "🧱", "wedge": "🔺", "weeping willow": "🌿", "well": "⛲", "whale": "🐋", "wheel": "🛞", "windchimes": "🎐", "wishbone": "🦴", "woman": "👩", "wreath": "🏵️", "yoke": "🪵", "younger man": "👦", "younger woman": "👧"};
  function tealeafIcon(card) {
    return TEALEAF_ICONS[String(card.name_en || '').toLowerCase()] || '';
  }

  /* ---------- Deck Configurations ---------- */

  const TAROT_POSITIONS = ['Quá khứ', 'Hiện tại', 'Tương lai'];
  const TAROT_SUIT_NAMES = { wands: 'Bộ Gậy', cups: 'Bộ Cốc', swords: 'Bộ Kiếm', pentacles: 'Bộ Tiền' };

  const DECK_CONFIGS = {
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
      filterCard: function (card, f) {
        if (f === 'all') return true;
        if (f === 'major') return card.arcana === 'major';
        return card.suit === f;
      },
      usesMobileList: function (spread) { return spread === 3 || spread === 'manual'; },
      usesDetailModal: function () { return false; },
      getPositionLabel: function (idx, spread) {
        if (spread === 'manual') return `Lá #${idx + 1}`;
        return spread === 3 ? TAROT_POSITIONS[idx] : '';
      },
      getMeaningTitle: function (idx, card, spread) {
        if (spread === 'manual') return `Lá #${idx + 1} · ${card.name_en}`;
        if (spread === 3) return `${TAROT_POSITIONS[idx]} · ${card.name_en}`;
        return card.name_en;
      },
      isCenterCard: function () { return false; },
      isHighlightCard: function () { return false; },
      getLargeImage: function (card) {
        const u = tarotImageUrl(card);
        return u ? { src: `images/tarot-hd/${card.id}.webp`, fallback: u.replace('width=400', 'width=800') } : null;
      },
      buildFrontHtml: function (card, isReversed) {
        const label = card.arcana === 'major'
          ? { numeral: toRoman(parseInt(String(card.id).replace(/\D/g, ''), 10) || 0), suit: 'Ẩn Chính' }
          : { numeral: '', suit: TAROT_SUIT_NAMES[card.suit] || card.suit || '' };
        const kw = (card.keywords || []).map(k => `<span>${escapeHtml(k)}</span>`).join(' · ');
        const reversedClass = isReversed ? ' reversed' : '';
        const img = tarotImageUrl(card);
        const art = customArt(`images/tarot/${escapeHtml(card.id)}.png`, img, card.name_en, card.name_en);
        return `
          <div class="card-face card-front${reversedClass} has-art">
            ${art}
            <div class="card-front-frame"></div>
            <div class="card-front-content">
              ${label.numeral ? `<div class="card-numeral">${label.numeral}</div>` : ''}
              <div class="card-suit-label">${escapeHtml(label.suit)}</div>
              <div class="card-divider"></div>
              <div class="card-name-vi">${escapeHtml(card.name_en)}</div>
              <div class="card-divider"></div>
              <div class="card-keywords">${kw}</div>
            </div>
          </div>`;
      },
      buildMeaningInnerHtml: function (card, isReversed) {
        const dirLabel = isReversed ? '(Ngược)' : 'Xuôi';
        const dirClass = isReversed ? ' reversed-label' : '';
        const meaningText = isReversed ? card.reversed : card.upright;
        return `
          <p class="meaning-direction${dirClass}">${dirLabel}</p>
          <p class="meaning-text">${escapeHtml(meaningText)}</p>
          <p class="meaning-message">${escapeHtml(card.message)}</p>`;
      }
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
      filterCard: function () { return true; },
      usesMobileList: function (spread) { return spread === 3 || spread === 5 || spread === 'manual'; },
      usesDetailModal: function (spread) { return spread === 9 || spread === 36; },
      getPositionLabel: function (idx, spread) { return spread === 'manual' ? `Lá #${idx + 1}` : ''; },
      getMeaningTitle: function (idx, card, spread) { return spread === 'manual' ? `Lá #${idx + 1} · ${card.name_en}` : card.name_en; },
      getLargeImage: function (card) {
        return { src: `images/lenormand-hd/${pad2(card.number)}.webp`, fallback: lenormandImageUrl(card).replace('width=400', 'width=800') };
      },
      isCenterCard: function (idx, spread) { return (spread === 5 && idx === 2) || (spread === 9 && idx === 4); },
      isHighlightCard: function (card, spread) { return spread === 36 && (card.number === 28 || card.number === 29); },
      buildFrontHtml: function (card, _isReversed, spread) {
        if (spread === 36) {
          return `
            <div class="card-face card-front card-front-lenormand card-front-compact has-art">
              ${customArt(`images/lenormand-web/${pad2(card.number)}.webp`, lenormandImageUrl(card), card.name_en, '')}
              <div class="card-front-frame"></div>
              <div class="card-front-content">
                <div class="card-numeral">${escapeHtml(card.number)}</div>
                <div class="card-name-vi">${escapeHtml(card.name_en)}</div>
              </div>
            </div>`;
        }
        const kw = (card.keywords || []).slice(0, 3).map(k => `<span>${escapeHtml(k)}</span>`).join(' · ');
        return `
          <div class="card-face card-front card-front-lenormand has-art">
            ${customArt(`images/lenormand-web/${pad2(card.number)}.webp`, lenormandImageUrl(card), card.name_en, '')}
            <div class="card-front-frame"></div>
            <div class="card-front-content">
              <div class="card-numeral">${escapeHtml(card.number)}</div>
              <div class="card-divider"></div>
              <div class="card-name-vi">${escapeHtml(card.name_en)}</div>
              <div class="card-divider"></div>
              <div class="card-keywords">${kw}</div>
            </div>
          </div>`;
      },
      buildMeaningInnerHtml: function (card) {
        return `
          <div class="lenormand-fields">
            <p class="meaning-field"><strong>Ý nghĩa:</strong> ${escapeHtml(card.meaning)}</p>
            <p class="meaning-field"><strong>Tình cảm:</strong> ${escapeHtml(card.love)}</p>
            <p class="meaning-field"><strong>Công việc:</strong> ${escapeHtml(card.work)}</p>
            <p class="meaning-field"><strong>Nếu là người:</strong> ${escapeHtml(card.as_person)}</p>
          </div>
          <p class="meaning-message">${escapeHtml(card.message)}</p>`;
      }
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
      filterCard: function (card, f) {
        if (f === 'all') return true;
        return card.group === f;
      },
      onLoad: function (data) {
        const self = this;
        self.spreadDefs = {};
        self.spreads = (data.spreads || []).map(function (sp) {
          self.spreadDefs[sp.id] = sp;
          return { count: sp.id, label: sp.name_vi };
        });
        self.defaultSpread = self.spreads.length ? self.spreads[0].count : null;
      },
      def: function (spread) { return this.spreadDefs[spread] || null; },
      hasAnchors: function (spread) { const d = this.def(spread); return !!(d && d.anchors); },
      getLayout: function (spread) {
        if (spread === 'manual') return 'flat';
        const d = this.def(spread);
        if (!d) return 'flat';
        if (d.anchors) return 'anchors';
        if (d.layout === 'pyramid') return 'pyramid';
        return 'flat';
      },
      isSmall: function (spread) {
        if (spread === 'manual') return false;
        const d = this.def(spread);
        return !d || d.anchors || (d.count || 0) > 3;
      },
      usesMobileList: function (spread) {
        if (spread === 'manual') return true;
        const d = this.def(spread);
        return !!(d && !d.anchors && d.count === 3);
      },
      usesDetailModal: function (spread) { return this.isSmall(spread); },
      getPositionLabel: function (idx, spread, item) {
        if (spread === 'manual') return `Lá #${idx + 1}`;
        if (item && (item.anchor || item.anchorCard)) return '';
        const d = this.def(spread);
        if (!d || !d.positions || d.count === 1) return '';
        return (d.positions[idx] && d.positions[idx].label) || '';
      },
      getMeaningTitle: function (idx, card, spread, item) {
        if (spread === 'manual') return `Lá #${idx + 1} · ${card.name_en}`;
        if (item && item.anchorCard) return `${item.anchorCard.name_en} · ${card.name_en}`;
        const pos = this.getPositionLabel(idx, spread, item);
        return pos ? `${pos} · ${card.name_en}` : card.name_en;
      },
      isCenterCard: function () { return false; },
      isHighlightCard: function () { return false; },
      buildFrontHtml: function (card, _rev, spread) {
        const small = this.isSmall(spread);
        const kind = card.group === 'symbol' ? '' : ' tealeaf-anchor';
        const cap = (!small && card.caption) ? `<div class="tealeaf-caption">${escapeHtml(card.caption)}</div>` : '';
        return `
          <div class="card-face card-front card-front-tealeaf${kind}${small ? ' tealeaf-small' : ''} has-art">
            ${customArt(`images/tealeaf-web/${card.id}.webp`, '', card.name_en, '')}
            <div class="card-front-frame"></div>
            <div class="card-front-content">
              ${tealeafIcon(card) ? `<div class="tealeaf-icon">${tealeafIcon(card)}</div>` : ''}
              <div class="tealeaf-name">${escapeHtml(card.name_en)}</div>
              ${cap}
            </div>
          </div>`;
      },
      getLargeImage: function (card) {
        return { src: `images/tealeaf-hd/${card.id}.webp`, fallback: '', round: true };
      },
      buildMeaningInnerHtml: function (card) {
        const kw = (card.keywords || []).map(escapeHtml).join(' · ');
        return `
          ${card.caption ? `<p class="tealeaf-meaning-caption">${escapeHtml(card.caption)}</p>` : ''}
          ${kw ? `<p class="tealeaf-meaning-keywords">${kw}</p>` : ''}
          <p class="meaning-text">${escapeHtml(card.meaning)}</p>`;
      },
      buildHandFromSymbols: function (cards, spread, perAnchor, chosenSymbols) {
        const d = this.def(spread);
        if (!d) return [];
        if (!d.anchors) {
          return chosenSymbols.slice(0, d.count).map(c => ({ card: c, reversed: false }));
        }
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
        anchors.forEach(function (a, gi) {
          hand.push({ card: a, reversed: false, anchor: true, group: gi });
          for (let j = 0; j < perAnchor; j++) {
            if (chosenSymbols[k]) {
              hand.push({ card: chosenSymbols[k++], reversed: false, anchorCard: a, group: gi });
            }
          }
        });
        return hand;
      },
      draw: function (cards, spread, perAnchor) {
        const d = this.def(spread);
        if (!d) return null;
        const symbols = shuffleDeck(cards.filter(c => c.group === 'symbol'));
        return this.buildHandFromSymbols(cards, spread, perAnchor, symbols);
      }
    }
  };

  /* ---------- State ---------- */
  const deckCache   = {};
  let currentTab    = 'spread';
  let currentDeckId = 'tarot';
  let allCards      = [];
  let spreadCount   = DECK_CONFIGS.tarot.defaultSpread;
  let allowReversed = false;
  let drawnHand     = [];
  let perAnchor     = 2;
  const flippedSet  = new Set();

  let ribbonPool    = [];
  let ribbonPicked  = [];
  let ribbonTarget  = 1;

  let libraryFilter = 'all';
  let manualSelected = [];
  let journalEntries = loadJournal();
  let hudIdleTimer = null;

  /* ---------- DOM ---------- */
  const $headerTitle         = document.getElementById('headerTitle');
  const $hudSpreadBadge      = document.getElementById('hudSpreadBadge');
  const $cinemaHudTop        = document.getElementById('cinemaHudTop');
  const $cinemaDockBottom    = document.getElementById('cinemaDockBottom');
  const $hudDeckPills        = document.getElementById('hudDeckPills');
  const $salonTabs           = document.getElementById('salonTabs');
  const $journalCountBadge   = document.getElementById('journalCountBadge');
  const $fullscreenBtn       = document.getElementById('fullscreenBtn');

  // Drawer DOM
  const $openDrawerBtn       = document.getElementById('openDrawerBtn');
  const $dockSettingsBtn     = document.getElementById('dockSettingsBtn');
  const $closeDrawerBtn      = document.getElementById('closeDrawerBtn');
  const $drawerBackdrop      = document.getElementById('drawerBackdrop');
  const $cinemaDrawer        = document.getElementById('cinemaDrawer');
  const $deckButtons         = document.getElementById('deckButtons');
  const $questionInput       = document.getElementById('questionInput');
  const $activeQuestionBanner= document.getElementById('activeQuestionBanner');
  const $spreadButtons       = document.getElementById('spreadButtons');
  const $reversedControlGrp  = document.getElementById('reversedControlGroup');
  const $reversedToggle      = document.getElementById('reversedToggle');
  const $perAnchorGroup      = document.getElementById('perAnchorGroup');
  const $perAnchorButtons    = document.getElementById('perAnchorButtons');
  const $drawerShuffleBtn    = document.getElementById('drawerShuffleBtn');
  const $drawerQuickDrawBtn  = document.getElementById('drawerQuickDrawBtn');

  // Dock & Table DOM
  const $shuffleRibbonBtn    = document.getElementById('shuffleRibbonBtn');
  const $drawBtn             = document.getElementById('drawBtn');
  const $revealAllBtn        = document.getElementById('revealAllBtn');
  const $redrawBtn           = document.getElementById('redrawBtn');
  const $cardsArea           = document.getElementById('cardsArea');
  const $errorBox            = document.getElementById('errorBox');
  const $errorText           = document.getElementById('errorText');
  const $detailOverlay       = document.getElementById('detailOverlay');
  const $detailTitle         = document.getElementById('detailTitle');
  const $detailBody          = document.getElementById('detailBody');
  const $detailCloseBtn      = document.getElementById('detailCloseBtn');
  const $readingTable        = document.getElementById('readingTable');
  const $emptyDrawTrigger    = document.getElementById('emptyDrawTrigger');

  // Views
  const $viewSpread          = document.getElementById('viewSpread');
  const $viewLibrary         = document.getElementById('viewLibrary');
  const $viewManual          = document.getElementById('viewManual');
  const $viewJournal         = document.getElementById('viewJournal');

  // Ribbon Picker DOM
  const $ribbonPicker        = document.getElementById('ribbonPicker');
  const $ribbonStatus        = document.getElementById('ribbonStatus');
  const $ribbonTrack         = document.getElementById('ribbonTrack');
  const $ribbonPrevBtn       = document.getElementById('ribbonPrevBtn');
  const $ribbonNextBtn       = document.getElementById('ribbonNextBtn');
  const $ribbonReshuffleBtn  = document.getElementById('ribbonReshuffleBtn');
  const $ribbonAutoFillBtn   = document.getElementById('ribbonAutoFillBtn');

  // Library, Manual, Journal DOM
  const $libraryTitle        = document.getElementById('libraryTitle');
  const $libraryCount        = document.getElementById('libraryCount');
  const $librarySearch       = document.getElementById('librarySearch');
  const $libraryFilters      = document.getElementById('libraryFilters');
  const $libraryGrid         = document.getElementById('libraryGrid');

  const $manualCountHint     = document.getElementById('manualCountHint');
  const $manualQuestionInput = document.getElementById('manualQuestionInput');
  const $manualSearch        = document.getElementById('manualSearch');
  const $manualSelectedList  = document.getElementById('manualSelectedList');
  const $manualClearBtn      = document.getElementById('manualClearBtn');
  const $manualConfirmBtn    = document.getElementById('manualConfirmBtn');
  const $manualGrid          = document.getElementById('manualGrid');

  const $journalList         = document.getElementById('journalList');
  const $journalClearAllBtn  = document.getElementById('journalClearAllBtn');

  const $meaningsMobileList = document.createElement('section');
  $meaningsMobileList.className = 'meanings-mobile-list hidden';
  $cardsArea.insertAdjacentElement('afterend', $meaningsMobileList);

  const $spreadNote = document.createElement('p');
  $spreadNote.className = 'spread-note hidden';
  $meaningsMobileList.insertAdjacentElement('afterend', $spreadNote);

  /* ---------- Cinema HUD Auto-Dimming & Drawer ---------- */

  function pokeCinemaHud() {
    $cinemaHudTop.classList.remove('hud-dimmed');
    $cinemaDockBottom.classList.remove('hud-dimmed');
    clearTimeout(hudIdleTimer);
    if ($readingTable.classList.contains('has-cards') && !$cinemaDrawer.classList.contains('open')) {
      hudIdleTimer = setTimeout(function () {
        $cinemaHudTop.classList.add('hud-dimmed');
        $cinemaDockBottom.classList.add('hud-dimmed');
      }, 3600);
    }
  }

  function openDrawer() {
    $cinemaDrawer.classList.add('open');
    $drawerBackdrop.classList.remove('hidden');
    $cinemaDrawer.setAttribute('aria-hidden', 'false');
    pokeCinemaHud();
  }

  function closeDrawer() {
    $cinemaDrawer.classList.remove('open');
    $drawerBackdrop.classList.add('hidden');
    $cinemaDrawer.setAttribute('aria-hidden', 'true');
    pokeCinemaHud();
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  function updateHudSpreadBadge() {
    const cfg = DECK_CONFIGS[currentDeckId];
    if (spreadCount === 'manual') {
      $hudSpreadBadge.textContent = 'Tự chọn';
      return;
    }
    const sp = cfg.spreads.find(s => s.count === spreadCount);
    $hudSpreadBadge.textContent = sp ? sp.label.split('·')[0].trim() : '';
  }

  /* ---------- Journal Storage ---------- */

  function loadJournal() {
    try {
      const raw = localStorage.getItem(JOURNAL_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }

  function saveJournal() {
    try { localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(journalEntries.slice(0, 60))); } catch (e) {}
    updateJournalBadge();
  }

  function updateJournalBadge() {
    if (!$journalCountBadge) return;
    $journalCountBadge.textContent = String(journalEntries.length);
    $journalCountBadge.classList.toggle('hidden', journalEntries.length === 0);
  }

  function recordJournalEntry(deckId, spreadId, question, hand, modeLabel) {
    if (!hand || !hand.length) return;
    const cfg = DECK_CONFIGS[deckId];
    const spObj = cfg.spreads.find(s => s.count === spreadId);
    const spreadLabel = spreadId === 'manual' ? `Tự chọn (${hand.length} lá)` : (spObj ? spObj.label : String(spreadId));

    journalEntries.unshift({
      id: Date.now() + '-' + secureRandom(9999),
      timestamp: new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }),
      deckId: deckId,
      deckTitle: cfg.title,
      spreadId: spreadId,
      spreadLabel: spreadLabel,
      modeLabel: modeLabel || 'Trải bài',
      question: (question || '').trim(),
      items: hand.map(it => ({
        cardId: it.card.id,
        name_en: it.card.name_en,
        name_vi: it.card.name_vi || '',
        reversed: !!it.reversed,
        anchor: !!it.anchor,
        anchorCardId: it.anchorCard ? it.anchorCard.id : null,
        group: it.group
      }))
    });
    saveJournal();
  }

  /* ---------- Error & Detail Modal ---------- */

  function showError(msg) {
    $errorText.textContent = msg;
    $errorBox.classList.remove('hidden');
  }
  function hideError() { $errorBox.classList.add('hidden'); }

  function openDetailModal(idx, item) {
    const cfg = DECK_CONFIGS[currentDeckId];
    $detailTitle.textContent = cfg.getMeaningTitle(idx, item.card, spreadCount, item);
    const big = cfg.getLargeImage ? cfg.getLargeImage(item.card) : null;
    const sheet = document.getElementById('detailSheet');
    let artHtml = '';
    if (big) {
      artHtml = `<div class="detail-art${item.reversed ? ' is-reversed' : ''}${big.round ? ' is-round' : ''}">
          <img src="${big.src}" data-fb="${big.fallback || ''}" alt="${escapeHtml(item.card.name_en)}"
               onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb='';}else{this.closest('.detail-art').remove();document.getElementById('detailSheet').classList.remove('with-art');}">
        </div>`;
    }
    sheet.classList.toggle('with-art', !!big);
    $detailOverlay.classList.toggle('art-open', !!big);
    const titleText = cfg.getMeaningTitle(idx, item.card, spreadCount, item);
    $detailBody.innerHTML = artHtml + `<div class="detail-text" data-title="${escapeHtml(titleText)}">${cfg.buildMeaningInnerHtml(item.card, item.reversed)}</div>`;
    $detailOverlay.classList.remove('hidden');
  }

  function closeDetailModal() { $detailOverlay.classList.add('hidden'); }

  /* ---------- Data Loading ---------- */

  async function loadDeck(deckId) {
    const cfg = DECK_CONFIGS[deckId];
    if (deckCache[deckId]) {
      allCards = deckCache[deckId];
      hideError();
      return true;
    }

    try {
      const res = await fetch(cfg.dataUrl);
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      if (!data.cards || !Array.isArray(data.cards) || data.cards.length === 0) {
        throw new Error('Dữ liệu bài không hợp lệ');
      }

      deckCache[deckId] = data.cards;
      if (typeof cfg.onLoad === 'function') cfg.onLoad(data);
      if (currentDeckId === deckId) {
        allCards = data.cards;
        hideError();
        if (cfg.dynamicSpreads) {
          spreadCount = cfg.defaultSpread;
          renderSpreadButtons(cfg);
          updatePerAnchorControl(cfg);
          updateHudSpreadBadge();
        }
      }
      return true;
    } catch (err) {
      if (currentDeckId === deckId) {
        allCards = [];
        showError(`Không thể đọc dữ liệu bộ ${cfg.title} (${cfg.dataUrl}).
Chi tiết lỗi: ${err.message}`);
      }
      return false;
    }
  }

  /* ---------- Tab & Deck Switching ---------- */

  function switchTab(tabId) {
    currentTab = tabId;
    $salonTabs.querySelectorAll('.hud-mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });

    $viewSpread.classList.toggle('hidden', tabId !== 'spread');
    $viewLibrary.classList.toggle('hidden', tabId !== 'library');
    $viewManual.classList.toggle('hidden', tabId !== 'manual');
    $viewJournal.classList.toggle('hidden', tabId !== 'journal');
    $cinemaDockBottom.classList.toggle('hidden', tabId !== 'spread');

    if (tabId === 'library') renderLibraryView();
    else if (tabId === 'manual') renderManualView();
    else if (tabId === 'journal') renderJournalView();
  }

  function renderSpreadButtons(cfg) {
    $spreadButtons.innerHTML = '';
    cfg.spreads.forEach(function (sp) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-spread' + (sp.count === spreadCount ? ' active' : '');
      btn.dataset.spread = String(sp.count);
      btn.textContent = sp.label;
      btn.addEventListener('click', function () {
        $spreadButtons.querySelectorAll('.btn-spread').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        spreadCount = sp.count;
        updatePerAnchorControl(cfg);
        updateHudSpreadBadge();
      });
      $spreadButtons.appendChild(btn);
    });
  }

  function updatePerAnchorControl(cfg) {
    const show = !!(cfg.hasAnchors && cfg.hasAnchors(spreadCount));
    $perAnchorGroup.classList.toggle('hidden', !show);
  }

  function clearBoard() {
    drawnHand = [];
    flippedSet.clear();
    $cardsArea.innerHTML = '';
    $cardsArea.className = 'cards-area';
    $meaningsMobileList.innerHTML = '';
    $meaningsMobileList.classList.add('hidden');
    $spreadNote.classList.add('hidden');
    $revealAllBtn.classList.add('hidden');
    $redrawBtn.classList.add('hidden');
    $ribbonPicker.classList.add('hidden');
    $activeQuestionBanner.classList.add('hidden');
    $readingTable.classList.remove('has-cards', 'is-picking');
    closeDetailModal();
  }

  async function selectDeck(deckId) {
    const cfg = DECK_CONFIGS[deckId];
    if (!cfg) return;

    currentDeckId = deckId;
    spreadCount = cfg.defaultSpread;
    libraryFilter = 'all';
    manualSelected = [];

    $deckButtons.querySelectorAll('.btn-deck').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.deck === deckId);
    });
    $hudDeckPills.querySelectorAll('.hud-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.deck === deckId);
    });

    $readingTable.className = `reading-table deck-${deckId}`;
    $headerTitle.textContent = cfg.title;
    $reversedControlGrp.classList.toggle('hidden', !cfg.supportsReversed);

    clearBoard();
    renderSpreadButtons(cfg);
    updatePerAnchorControl(cfg);
    updateHudSpreadBadge();
    await loadDeck(deckId);

    if (currentTab === 'library') renderLibraryView();
    if (currentTab === 'manual') renderManualView();
  }

  /* ---------- Seamless Shuffled Card Ribbon ---------- */

  function getRequiredSymbolCount() {
    const cfg = DECK_CONFIGS[currentDeckId];
    if (currentDeckId === 'tealeaf') {
      const d = cfg.def(spreadCount);
      if (!d) return 1;
      if (d.anchors) return (d.anchors === 'house' ? 6 : 12) * perAnchor;
      return d.count || 1;
    }
    return Number(spreadCount) || 1;
  }

  function startRibbonShuffle() {
    if (allCards.length === 0) {
      showError('Chưa có dữ liệu bài. Vui lòng tải lại trang.');
      return;
    }
    closeDrawer();
    switchTab('spread');
    hideError();
    clearBoard();

    const poolSource = currentDeckId === 'tealeaf'
      ? allCards.filter(c => c.group === 'symbol')
      : allCards;

    ribbonPool = shuffleDeck(poolSource);
    ribbonPicked = [];
    ribbonTarget = getRequiredSymbolCount();

    $readingTable.classList.add('is-picking');
    $ribbonPicker.classList.remove('hidden');

    const q = $questionInput.value.trim();
    if (q) {
      $activeQuestionBanner.textContent = `« ${q} »`;
      $activeQuestionBanner.classList.remove('hidden');
    }

    renderRibbonCards();
  }

  function updateRibbonStatus() {
    const remain = ribbonTarget - ribbonPicked.length;
    $ribbonStatus.textContent = remain > 0
      ? `Đã rút ${ribbonPicked.length}/${ribbonTarget} lá — Chọn thêm ${remain} lá`
      : `Đã chọn đủ ${ribbonTarget} lá!`;
  }

  function renderRibbonCards() {
    $ribbonTrack.innerHTML = '';
    updateRibbonStatus();

    ribbonPool.forEach(function (card, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ribbon-card';
      btn.setAttribute('aria-label', `Lá bài số ${idx + 1}`);
      btn.addEventListener('click', function () {
        if (btn.classList.contains('picked') || ribbonPicked.length >= ribbonTarget) return;
        btn.classList.add('picked');
        ribbonPicked.push(card);
        updateRibbonStatus();
        if (ribbonPicked.length >= ribbonTarget) setTimeout(finalizeRibbonPick, 240);
      });
      $ribbonTrack.appendChild(btn);
    });

    setTimeout(function () {
      $ribbonTrack.scrollLeft = Math.max(0, ($ribbonTrack.scrollWidth - $ribbonTrack.clientWidth) * 0.25);
    }, 30);
  }

  function autoFillRemainingRibbon() {
    const buttons = Array.from($ribbonTrack.querySelectorAll('.ribbon-card:not(.picked)'));
    const shuffledBtns = shuffleDeck(buttons);
    while (ribbonPicked.length < ribbonTarget && shuffledBtns.length > 0) {
      const b = shuffledBtns.pop();
      const idx = Array.from($ribbonTrack.children).indexOf(b);
      b.classList.add('picked');
      ribbonPicked.push(ribbonPool[idx]);
    }
    updateRibbonStatus();
    if (ribbonPicked.length >= ribbonTarget) setTimeout(finalizeRibbonPick, 200);
  }

  function finalizeRibbonPick() {
    const cfg = DECK_CONFIGS[currentDeckId];
    $ribbonPicker.classList.add('hidden');
    $readingTable.classList.remove('is-picking');

    if (currentDeckId === 'tealeaf') {
      drawnHand = cfg.buildHandFromSymbols(allCards, spreadCount, perAnchor, ribbonPicked);
    } else {
      drawnHand = ribbonPicked.map(card => ({
        card: card,
        reversed: (cfg.supportsReversed && allowReversed) ? coinFlip() : false
      }));
    }

    renderCards();
    recordJournalEntry(currentDeckId, spreadCount, $questionInput.value, drawnHand, 'Rút từ dải bài');
  }

  // Smooth drag-to-scroll on ribbon track
  (function enableRibbonDragScroll() {
    let isDown = false, startX = 0, scrollLeft = 0;
    $ribbonTrack.addEventListener('mousedown', e => {
      isDown = true;
      startX = e.pageX - $ribbonTrack.offsetLeft;
      scrollLeft = $ribbonTrack.scrollLeft;
    });
    window.addEventListener('mouseup', () => { isDown = false; });
    $ribbonTrack.addEventListener('mousemove', e => {
      if (!isDown) return;
      const walk = (e.pageX - $ribbonTrack.offsetLeft - startX) * 1.4;
      if (Math.abs(walk) > 6) {
        e.preventDefault();
        $ribbonTrack.scrollLeft = scrollLeft - walk;
      }
    });
  })();

  /* ---------- Card Rendering ---------- */

  function buildBackFace() {
    return `
      <div class="card-face card-back">
        <div class="card-back-inner">
          <span class="card-back-corner tl">✦</span>
          <span class="card-back-corner tr">✦</span>
          <div class="card-back-medallion"></div>
          <span class="card-back-corner bl">✦</span>
          <span class="card-back-corner br">✦</span>
        </div>
      </div>`;
  }

  function makeWrapper(cfg, item, idx, useModal, useMobileList) {
    const wrapper = document.createElement('div');
    wrapper.className = 'card-wrapper';
    if (cfg.isCenterCard(idx, spreadCount)) wrapper.classList.add('center-card');
    if (cfg.isHighlightCard(item.card, spreadCount)) wrapper.classList.add('significator-card');
    if (item.anchor) wrapper.classList.add('anchor-card');

    const posText = cfg.getPositionLabel(idx, spreadCount, item);
    const posLabel = posText ? `<div class="position-label">${escapeHtml(posText)}</div>` : '';

    const inlineMeaningHtml = useModal
      ? ''
      : `<div class="card-meaning" style="display:none;">${cfg.buildMeaningInnerHtml(item.card, item.reversed)}</div>`;

    wrapper.innerHTML =
      posLabel +
      `<div class="card-scene" data-index="${idx}">
         <div class="card-inner${item.anchor ? ' flipped' : ''}">
           ${buildBackFace()}
           ${cfg.buildFrontHtml(item.card, item.reversed, spreadCount)}
         </div>
       </div>` +
      inlineMeaningHtml;

    if (item.anchor) flippedSet.add(idx);

    if (useMobileList) {
      const mobileItem = document.createElement('article');
      mobileItem.className = 'meaning-mobile-item';
      mobileItem.dataset.index = String(idx);
      mobileItem.style.display = 'none';
      mobileItem.innerHTML =
        `<h3 class="meaning-mobile-title">${escapeHtml(cfg.getMeaningTitle(idx, item.card, spreadCount, item))}</h3>` +
        cfg.buildMeaningInnerHtml(item.card, item.reversed);
      $meaningsMobileList.appendChild(mobileItem);
    }

    wrapper.querySelector('.card-scene').addEventListener('click', function () {
      if (!flippedSet.has(idx)) flipCard(idx, wrapper);
      else openDetailModal(idx, item);
    });
    return wrapper;
  }

  function renderCards(autoReveal) {
    const cfg = DECK_CONFIGS[currentDeckId];
    const useMobileList = cfg.usesMobileList(spreadCount);
    const useModal = cfg.usesDetailModal(spreadCount);
    const layout = cfg.getLayout ? cfg.getLayout(spreadCount) : 'flat';

    $cardsArea.innerHTML = '';
    $cardsArea.className = `cards-area deck-${currentDeckId} spread-${spreadCount} layout-${layout}`;
    $meaningsMobileList.innerHTML = '';
    $meaningsMobileList.classList.toggle('hidden', !useMobileList);
    flippedSet.clear();
    closeDetailModal();

    const wrappers = drawnHand.map((item, idx) => makeWrapper(cfg, item, idx, useModal, useMobileList));

    if (layout === 'pyramid') {
      const d = cfg.def(spreadCount);
      (d.rows || []).forEach(row => {
        const rowEl = document.createElement('div');
        rowEl.className = 'pyramid-row';
        row.forEach(n => { if (wrappers[n - 1]) rowEl.appendChild(wrappers[n - 1]); });
        $cardsArea.appendChild(rowEl);
      });
    } else if (layout === 'anchors') {
      let groupEl = null;
      drawnHand.forEach((item, idx) => {
        if (item.anchor) {
          groupEl = document.createElement('div');
          groupEl.className = 'anchor-group';
          $cardsArea.appendChild(groupEl);
        }
        groupEl.appendChild(wrappers[idx]);
      });
    } else {
      wrappers.forEach(w => $cardsArea.appendChild(w));
    }

    const d = cfg.def ? cfg.def(spreadCount) : null;
    if (d && d.note) {
      $spreadNote.textContent = d.note;
      $spreadNote.classList.remove('hidden');
    } else {
      $spreadNote.classList.add('hidden');
    }

    $readingTable.classList.add('has-cards');
    $revealAllBtn.classList.remove('hidden');
    $redrawBtn.classList.remove('hidden');
    pokeCinemaHud();

    if (autoReveal) setTimeout(revealAll, 120);
  }

  function flipCard(index, wrapper) {
    if (flippedSet.has(index)) return;
    flippedSet.add(index);
    wrapper.querySelector('.card-inner').classList.add('flipped');

    const meaning = wrapper.querySelector('.card-meaning');
    const mobileItem = $meaningsMobileList.querySelector(`.meaning-mobile-item[data-index="${index}"]`);
    if (meaning || mobileItem) {
      setTimeout(() => {
        if (meaning) { meaning.style.display = ''; meaning.classList.add('visible'); }
        if (mobileItem) { mobileItem.style.display = ''; mobileItem.classList.add('visible'); }
      }, 450);
    }
  }

  function revealAll() {
    const wrappers = $cardsArea.querySelectorAll('.card-wrapper');
    const stepMs = wrappers.length > 12 ? 30 : (wrappers.length > 5 ? 80 : 140);
    wrappers.forEach(wrapper => {
      const idx = Number(wrapper.querySelector('.card-scene').dataset.index);
      if (!flippedSet.has(idx)) setTimeout(() => flipCard(idx, wrapper), idx * stepMs);
    });
  }

  function drawCardsQuick() {
    const cfg = DECK_CONFIGS[currentDeckId];
    if (allCards.length === 0) {
      showError('Chưa có dữ liệu bài. Vui lòng tải lại trang.');
      return;
    }
    closeDrawer();
    switchTab('spread');
    clearBoard();
    const q = $questionInput.value.trim();
    if (q) {
      $activeQuestionBanner.textContent = `« ${q} »`;
      $activeQuestionBanner.classList.remove('hidden');
    }

    if (typeof cfg.draw === 'function') {
      const hand = cfg.draw(allCards, spreadCount, perAnchor);
      if (!hand) { showError('Chưa chọn kiểu trải.'); return; }
      hideError();
      drawnHand = hand;
      renderCards();
      recordJournalEntry(currentDeckId, spreadCount, q, drawnHand, 'Bốc nhanh');
      return;
    }

    if (allCards.length < spreadCount) {
      showError(`Bộ bài chỉ có ${allCards.length} lá.`);
      return;
    }

    hideError();
    const picked = shuffleDeck(allCards).slice(0, spreadCount);
    drawnHand = picked.map(card => ({
      card: card,
      reversed: (cfg.supportsReversed && allowReversed) ? coinFlip() : false
    }));

    renderCards();
    recordJournalEntry(currentDeckId, spreadCount, q, drawnHand, 'Bốc nhanh');
  }

  /* ---------- VIEW 2: DECK LIBRARY ---------- */

  function renderLibraryView() {
    const cfg = DECK_CONFIGS[currentDeckId];
    $libraryTitle.textContent = `Thư Viện ${cfg.title}`;
    $libraryFilters.innerHTML = '';

    (cfg.filters || []).forEach(f => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'btn btn-pill' + (libraryFilter === f.id ? ' active' : '');
      pill.textContent = f.label;
      pill.addEventListener('click', () => { libraryFilter = f.id; renderLibraryView(); });
      $libraryFilters.appendChild(pill);
    });

    const query = ($librarySearch.value || '').trim().toLowerCase();
    const filtered = allCards.filter(c => {
      if (!cfg.filterCard(c, libraryFilter)) return false;
      if (!query) return true;
      return [c.name_en, c.name_vi, (c.keywords || []).join(' '), c.caption || ''].join(' ').toLowerCase().includes(query);
    });

    $libraryCount.textContent = `${filtered.length} lá`;
    $libraryGrid.innerHTML = '';

    filtered.forEach(card => {
      const thumb = getCardThumbInfo(currentDeckId, card);
      const itemEl = document.createElement('div');
      itemEl.className = 'lib-card-item';
      itemEl.innerHTML = `
        <div class="lib-thumb">
          <img src="${thumb.src}" data-fb="${thumb.fb}" alt="${escapeHtml(card.name_en)}" loading="lazy"
               onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb='';}else{this.remove();}">
        </div>
        <div class="lib-card-en">${escapeHtml(card.name_en)}</div>
        <div class="lib-card-vi">${escapeHtml(card.name_vi || '')}</div>
      `;
      itemEl.addEventListener('click', () => openDetailModal(0, { card: card, reversed: false }));
      $libraryGrid.appendChild(itemEl);
    });
  }

  /* ---------- VIEW 3: MANUAL PICK ---------- */

  function renderManualSelectedTray() {
    $manualCountHint.textContent = `Đã chọn: ${manualSelected.length} lá`;
    $manualConfirmBtn.disabled = manualSelected.length === 0;
    $manualSelectedList.innerHTML = '';

    if (manualSelected.length === 0) {
      $manualSelectedList.innerHTML = '<span class="manual-empty-slot">Chạm vào các lá bài bên dưới để thêm vào khay...</span>';
      return;
    }

    const cfg = DECK_CONFIGS[currentDeckId];
    manualSelected.forEach((entry, idx) => {
      const chip = document.createElement('div');
      chip.className = 'manual-chip';
      const revBtn = cfg.supportsReversed
        ? `<button type="button" class="manual-chip-rev${entry.reversed ? ' is-rev' : ''}">${entry.reversed ? 'Ngược' : 'Xuôi'}</button>`
        : '';

      chip.innerHTML = `<span class="manual-chip-idx">#${idx + 1}</span><span>${escapeHtml(entry.card.name_en)}</span>${revBtn}<button type="button" class="manual-chip-del">✕</button>`;

      if (cfg.supportsReversed) {
        chip.querySelector('.manual-chip-rev').addEventListener('click', () => {
          entry.reversed = !entry.reversed;
          renderManualSelectedTray();
        });
      }
      chip.querySelector('.manual-chip-del').addEventListener('click', () => {
        manualSelected.splice(idx, 1);
        renderManualSelectedTray();
      });
      $manualSelectedList.appendChild(chip);
    });
  }

  function renderManualView() {
    renderManualSelectedTray();
    const query = ($manualSearch.value || '').trim().toLowerCase();
    const filtered = allCards.filter(c => {
      if (!query) return true;
      return [c.name_en, c.name_vi, (c.keywords || []).join(' ')].join(' ').toLowerCase().includes(query);
    });

    $manualGrid.innerHTML = '';
    filtered.forEach(card => {
      const thumb = getCardThumbInfo(currentDeckId, card);
      const itemEl = document.createElement('div');
      itemEl.className = 'lib-card-item';
      itemEl.innerHTML = `
        <div class="lib-thumb">
          <img src="${thumb.src}" data-fb="${thumb.fb}" alt="${escapeHtml(card.name_en)}" loading="lazy"
               onerror="if(this.dataset.fb){this.src=this.dataset.fb;this.dataset.fb='';}else{this.remove();}">
        </div>
        <div class="lib-card-en">${escapeHtml(card.name_en)}</div>
        <div class="lib-card-vi">${escapeHtml(card.name_vi || '')}</div>
      `;
      itemEl.addEventListener('click', () => {
        manualSelected.push({ card: card, reversed: false });
        renderManualSelectedTray();
      });
      $manualGrid.appendChild(itemEl);
    });
  }

  function confirmManualSpread() {
    if (manualSelected.length === 0) return;
    const pickedCopy = manualSelected.map(x => ({ card: x.card, reversed: x.reversed }));
    const noteQ = $manualQuestionInput.value.trim();

    switchTab('spread');
    clearBoard();
    spreadCount = 'manual';
    updateHudSpreadBadge();
    drawnHand = pickedCopy;
    if (noteQ) {
      $activeQuestionBanner.textContent = `« ${noteQ} »`;
      $activeQuestionBanner.classList.remove('hidden');
    }
    renderCards(true);
    recordJournalEntry(currentDeckId, 'manual', noteQ, drawnHand, 'Tự chọn bài thật');
  }

  /* ---------- VIEW 4: JOURNAL ---------- */

  function renderJournalView() {
    updateJournalBadge();
    $journalClearAllBtn.classList.toggle('hidden', journalEntries.length === 0);
    $journalList.innerHTML = '';

    if (journalEntries.length === 0) {
      $journalList.innerHTML = '<p class="journal-empty">Chưa có quẻ bài nào được lưu.</p>';
      return;
    }

    journalEntries.forEach((entry, idx) => {
      const cardEl = document.createElement('article');
      cardEl.className = 'journal-card';
      const pillsHtml = entry.items
        .filter(it => !it.anchor)
        .map(it => `<span class="journal-card-pill">${escapeHtml(it.name_en)}${it.reversed ? ' (Ngược)' : ''}</span>`)
        .join('');

      cardEl.innerHTML = `
        <div class="journal-card-top">
          <div class="journal-meta">
            <span class="journal-badge">${escapeHtml(entry.deckTitle)}</span>
            <span>${escapeHtml(entry.spreadLabel)}</span>
            <span>· ${escapeHtml(entry.modeLabel)}</span>
          </div>
          <span style="font-size:0.84rem;color:var(--text-dim);">${escapeHtml(entry.timestamp)}</span>
        </div>
        ${entry.question ? `<p class="journal-question">« ${escapeHtml(entry.question)} »</p>` : ''}
        <div class="journal-cards-summary">${pillsHtml}</div>
        <div class="journal-card-actions">
          <button type="button" class="btn btn-mini js-restore-entry">👁 Mở lại trên bàn trà</button>
          <button type="button" class="btn btn-mini btn-danger js-delete-entry">Xóa</button>
        </div>
      `;

      cardEl.querySelector('.js-restore-entry').addEventListener('click', async () => {
        await selectDeck(entry.deckId);
        switchTab('spread');
        clearBoard();
        spreadCount = entry.spreadId;
        updateHudSpreadBadge();

        drawnHand = entry.items.map(it => {
          const cardObj = allCards.find(c => c.id === it.cardId) || { id: it.cardId, name_en: it.name_en, name_vi: it.name_vi, group: 'symbol' };
          const anchorObj = it.anchorCardId ? allCards.find(c => c.id === it.anchorCardId) : null;
          return { card: cardObj, reversed: !!it.reversed, anchor: !!it.anchor, anchorCard: anchorObj, group: it.group };
        });

        if (entry.question) {
          $activeQuestionBanner.textContent = `« ${entry.question} »`;
          $activeQuestionBanner.classList.remove('hidden');
        }
        renderCards(true);
      });

      cardEl.querySelector('.js-delete-entry').addEventListener('click', () => {
        journalEntries.splice(idx, 1);
        saveJournal();
        renderJournalView();
      });

      $journalList.appendChild(cardEl);
    });
  }

  /* ---------- Event Listeners ---------- */

  $openDrawerBtn.addEventListener('click', openDrawer);
  $dockSettingsBtn.addEventListener('click', openDrawer);
  $closeDrawerBtn.addEventListener('click', closeDrawer);
  $drawerBackdrop.addEventListener('click', closeDrawer);
  $fullscreenBtn.addEventListener('click', toggleFullscreen);

  window.addEventListener('mousemove', pokeCinemaHud, { passive: true });
  window.addEventListener('touchstart', pokeCinemaHud, { passive: true });

  $salonTabs.querySelectorAll('.hud-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => { if (btn.dataset.tab) switchTab(btn.dataset.tab); });
  });

  $deckButtons.querySelectorAll('.btn-deck').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.deck && btn.dataset.deck !== currentDeckId) selectDeck(btn.dataset.deck);
    });
  });

  $hudDeckPills.querySelectorAll('.hud-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.deck && btn.dataset.deck !== currentDeckId) selectDeck(btn.dataset.deck);
    });
  });

  if ($emptyDrawTrigger) $emptyDrawTrigger.addEventListener('click', startRibbonShuffle);

  $shuffleRibbonBtn.addEventListener('click', startRibbonShuffle);
  $drawerShuffleBtn.addEventListener('click', startRibbonShuffle);
  $drawBtn.addEventListener('click', drawCardsQuick);
  $drawerQuickDrawBtn.addEventListener('click', drawCardsQuick);
  $redrawBtn.addEventListener('click', startRibbonShuffle);
  $revealAllBtn.addEventListener('click', revealAll);

  $ribbonPrevBtn.addEventListener('click', () => $ribbonTrack.scrollBy({ left: -320, behavior: 'smooth' }));
  $ribbonNextBtn.addEventListener('click', () => $ribbonTrack.scrollBy({ left: 320, behavior: 'smooth' }));
  $ribbonReshuffleBtn.addEventListener('click', startRibbonShuffle);
  $ribbonAutoFillBtn.addEventListener('click', autoFillRemainingRibbon);

  $perAnchorButtons.querySelectorAll('.btn-spread').forEach(btn => {
    btn.addEventListener('click', () => {
      $perAnchorButtons.querySelectorAll('.btn-spread').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      perAnchor = Number(btn.dataset.per) || 2;
    });
  });

  $reversedToggle.addEventListener('change', function () { allowReversed = this.checked; });
  $librarySearch.addEventListener('input', renderLibraryView);
  $manualSearch.addEventListener('input', renderManualView);
  $manualClearBtn.addEventListener('click', () => { manualSelected = []; renderManualSelectedTray(); });
  $manualConfirmBtn.addEventListener('click', confirmManualSpread);
  $journalClearAllBtn.addEventListener('click', () => { journalEntries = []; saveJournal(); renderJournalView(); });

  $detailCloseBtn.addEventListener('click', closeDetailModal);
  $detailOverlay.addEventListener('click', e => { if (e.target === $detailOverlay) closeDetailModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$detailOverlay.classList.contains('hidden')) closeDetailModal();
      else if ($cinemaDrawer.classList.contains('open')) closeDrawer();
    }
  });

  /* ---------- Init ---------- */
  updateJournalBadge();
  selectDeck('tarot');

})();
