/* =========================================================
   PHÒNG BỐC BÀI CÙNG KHÁCH
   Chủ phòng (Sò) giữ bộ bài đã xào. Khách mở link, chạm chọn
   phần lá của mình; hai bên thấy cùng một bàn trải bài.
   Hai máy trao đổi qua máy chủ chuyển tin MQTT công cộng, không cần tài khoản.
   ========================================================= */
(function () {
  'use strict';

  const READER = 'Sò';                 // tên người xem bài hiện cho khách
  const PFX = 'sotarot-room-';         // tên kênh cho chế độ thử trên một máy
  const JOURNAL_KEY = 'chiem-nghiem-journal-v1';
  const HOST_KEY = 'sotarot-room-host-v1';

  const $ = id => document.getElementById(id);
  const body = document.body;
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const two = n => String(n).padStart(2, '0');
  function rnd(max) {
    const limit = Math.floor(0x100000000 / max) * max, b = new Uint32Array(1);
    do { crypto.getRandomValues(b); } while (b[0] >= limit);
    return b[0] % max;
  }
  const coin = () => rnd(2) === 0;
  function shuffled(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const vw = () => window.innerWidth, vh = () => window.innerHeight;
  const isNarrow = () => vw() <= 760;
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  /* ---------------- Vai trò ---------------- */
  const params = new URLSearchParams(location.search);
  const LOCAL = params.has('local');                      // chế độ thử trên cùng một máy
  const guestHash = (location.hash || '').replace(/^#/, '').trim();
  const guestId = guestHash.split('.')[0];
  const guestKey = guestHash.split('.')[1] || '';
  const ROLE = guestId ? 'guest' : 'host';
  body.classList.add(ROLE === 'host' ? 'r-host' : 'r-guest');

  /* ---------------- Hình ảnh lá bài ---------------- */
  const RWS_MAJOR = ['00_Fool', '01_Magician', '02_High_Priestess', '03_Empress', '04_Emperor',
    '05_Hierophant', '06_Lovers', '07_Chariot', '08_Strength', '09_Hermit', '10_Wheel_of_Fortune',
    '11_Justice', '12_Hanged_Man', '13_Death', '14_Temperance', '15_Devil', '16_Tower', '17_Star',
    '18_Moon', '19_Sun', '20_Judgement', '21_World'];
  const RWS_SUIT = { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pents' };
  const LOCAL_TAROT = new Set(['major-00', 'major-01', 'major-02']);
  const WIKI = 'https://commons.wikimedia.org/wiki/Special:FilePath/';
  function imgOf(deckId, c) {
    if (deckId === 'tarot') {
      if (LOCAL_TAROT.has(c.id)) return `images/tarot/${c.id}.webp`;
      return `images/tarot-web/${c.id}.webp`;          // ảnh lưu ngay trên trang, không phụ thuộc Wikimedia
    }
    if (deckId === 'lenormand') return `images/lenormand-web/${two(c.number)}.webp`;
    return `images/tealeaf-web/${c.id}.webp`;
  }

  /* ---------------- Ba bộ bài ---------------- */
  const DECKS = {
    tarot: {
      id: 'tarot', title: 'Tarot', url: 'data/tarot.json', ratio: 1.72, round: false, reversible: true,
      pool: cards => cards,
      spreads: [
        { id: 'one', label: 'Một lá', hint: 'Một thông điệp', count: 1, positions: ['Thông điệp'] },
        { id: 'three', label: 'Ba lá', hint: 'Quá khứ · Hiện tại · Tương lai', count: 3, positions: ['Quá khứ', 'Hiện tại', 'Tương lai'] },
        {
          id: 'decision', label: 'Ra quyết định', hint: 'Lựa chọn A và B · 5 lá', count: 5,
          positions: ['Vấn đề', 'A · Diễn biến', 'A · Kết quả', 'B · Diễn biến', 'B · Kết quả'],
          coords: [[1, 0.5], [0, 0], [0, 1], [2, 0], [2, 1]]
        },
        {
          id: 'love', label: 'Tình cảm', hint: 'Bạn · Đối phương · Kết nối · Thử thách · Hướng đi', count: 5,
          positions: ['Bạn', 'Đối phương', 'Kết nối', 'Thử thách', 'Hướng đi'],
          coords: [[0, 0], [2, 0], [1, 0], [0.5, 1], [1.5, 1]]
        },
        {
          id: 'celtic', label: 'Celtic Cross', hint: 'Thập tự Celtic · 10 lá', count: 10,
          positions: ['Hiện tại', 'Thử thách', 'Gốc rễ', 'Quá khứ', 'Mục tiêu', 'Tương lai gần', 'Thái độ', 'Môi trường', 'Hy vọng & nỗi sợ', 'Kết quả'],
          coords: [[1, 1.5], [1, 1.5], [1, 2.5], [0, 1.5], [1, 0.5], [2, 1.5], [3.3, 3], [3.3, 2], [3.3, 1], [3.3, 0]],
          rot: { 1: 90 }, noLabels: true
        }
      ]
    },
    lenormand: {
      id: 'lenormand', title: 'Lenormand', url: 'data/lenormand.json', ratio: 1.625, round: false, reversible: false,
      pool: cards => cards,
      spreads: [
        { id: 'one', label: 'Một lá', hint: 'Câu trả lời ngắn gọn', count: 1, positions: [] },
        { id: 'three', label: 'Ba lá', hint: 'Đọc liền mạch như một câu', count: 3, positions: [] },
        { id: 'five', label: 'Năm lá', hint: 'Lá ở giữa là trọng tâm', count: 5, positions: [] },
        { id: 'nine', label: 'Chín lá', hint: 'Ô vuông 3×3 · lá giữa là trọng tâm', count: 9, positions: [], cols: 3 },
        { id: 'gt', label: 'Grand Tableau 9×4', hint: 'Toàn cảnh 36 lá · 4 hàng, mỗi hàng 9 lá', count: 36, positions: [], houses: true, cols: 9 },
        { id: 'gt84', label: 'Grand Tableau 8×4+4', hint: '4 hàng 8 lá + 4 lá cuối là hàng định mệnh', count: 36, positions: [], houses: true, cols: 8 }
      ]
    },
    tealeaf: {
      id: 'tealeaf', title: 'Tea Leaf', url: 'data/tealeaf.json', ratio: 1, round: true, reversible: false,
      pool: cards => cards.filter(c => c.group === 'symbol'),
      spreads: [],
      onLoad(data) {
        this.spreads = (data.spreads || [])
          .filter(sp => sp.count || sp.anchors)
          .map(sp => {
            const parts = String(sp.name_vi || sp.id).split(' · ');
            const out = {
              id: sp.id, label: parts[1] || parts[0], hint: parts[1] ? parts[0] + (sp.note ? ' — ' + sp.note : '') : (sp.note || ''), count: sp.count || 0,
              positions: (sp.positions || []).map(p => typeof p === 'string' ? p : (p && p.label) || '')
            };
            if (sp.layout === 'pyramid' && sp.rows) out.rows = sp.rows;
            if (sp.anchors) {
              out.anchors = sp.anchors; out.anchorOrder = sp.anchor_order; out.start = sp.start;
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
    d.extra = { suits: data.suits, numbers: data.numbers, pairs: data.pairs };
    if (d.onLoad) d.onLoad(data);
    d.loaded = true;
    return d;
  }
  const spreadOf = (deckId, spId) => {
    const d = DECKS[deckId];
    return d.spreads.find(s => s.id === spId) || d.spreads[0];
  };
  // Lá neo của Tea Leaf (6 Nhà, 12 Tháng) — nằm ngửa sẵn trên bàn
  function anchorsFor(d, sp) {
    let a = d.cards.filter(c => c.group === sp.anchors);
    if (sp.anchorOrder) a = sp.anchorOrder.map(n => a.find(x => x.name_en.toLowerCase() === String(n).toLowerCase())).filter(Boolean);
    if (sp.start === 'current-month') { const m = new Date().getMonth(); a = a.slice(m).concat(a.slice(0, m)); }
    return a;
  }
  // Kế hoạch một trải bài: tên vị trí, chữ hiện dưới lá, lá neo, bố cục
  function planOf(deckId, sp, per) {
    const d = DECKS[deckId];
    if (sp.anchors) {
      const labels = [], caps = [], anchor = [], groups = [];
      anchorsFor(d, sp).forEach((a, g) => {
        labels.push(a.name_en); caps.push(a.name_en); anchor.push(a.id); groups.push(g);
        for (let k = 0; k < per; k++) { labels.push(a.name_en); caps.push(''); anchor.push(null); groups.push(g); }
      });
      return { labels, caps, anchor, groups, grid: null, rot: null };
    }
    const n = sp.count;
    const labels = Array.from({ length: n }, (_, i) => {
      if (sp.houses) { const h = d.cards.find(c => c.number === i + 1); return `Nhà ${i + 1}${h ? ' · ' + h.name_en : ''}`; }
      return sp.positions[i] || (n > 1 ? String(i + 1) : '');
    });
    const caps = labels.map(l => (sp.noLabels || sp.houses || n < 2) ? '' : l);
    return { labels, caps, anchor: labels.map(() => null), groups: null, grid: gridOf(sp), rot: sp.rot || null };
  }
  function defaultWho(plan) {
    if (plan.groups) {
      // mỗi nhóm: khách bốc lá đầu tiên, Sò bốc phần còn lại
      return plan.anchor.map((a, i) => a ? 'a' : (plan.anchor[i - 1] ? 'g' : 'h'));
    }
    const n = plan.labels.length;
    const g = Math.max(1, Math.round(n / 3));
    return plan.labels.map((_, i) => i < g ? 'g' : 'h');
  }

  /* ---------------- Bố cục trải bài ---------------- */
  // Trả về toạ độ (cột, hàng) của từng vị trí
  function gridOf(sp) {
    const n = sp.count;
    if (sp.coords) return sp.coords.slice(0, n);
    if (sp.rows) {
      const max = Math.max(...sp.rows.map(r => r.length));
      const out = new Array(n);
      sp.rows.forEach((row, r) => row.forEach((p, j) => { out[p - 1] = [(max - row.length) / 2 + j, r]; }));
      return out.map((v, i) => v || [i, 0]);
    }
    let per = sp.cols || (n <= 5 ? n : n === 7 ? 4 : Math.ceil(n / 2));
    const out = [];
    const rows = Math.ceil(n / per);
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / per);
      const inRow = r === rows - 1 ? n - r * per : per;
      out.push([(per - inRow) / 2 + (i - r * per), r]);
    }
    return out;
  }
  // Nhóm (lá neo + lá bốc) xếp thành lưới; toạ độ tính theo đơn vị bề rộng / chiều cao lá
  function groupCoords(plan, round, narrowBox) {
    const sizes = [];
    plan.groups.forEach(g => { sizes[g] = (sizes[g] || 0) + 1; });
    const G = sizes.length, maxS = Math.max(...sizes);
    const cols = G <= 6 ? (narrowBox ? 2 : 3) : (narrowBox ? 3 : 4);
    const ov = round ? 0.58 : 0.5;
    const gw = 1 + ov * (maxS - 1) + 0.32, gh = 1 + 0.07 * (maxS - 1) + 0.42;
    const seen = [];
    return plan.groups.map(g => {
      const k = seen[g] = (seen[g] == null ? 0 : seen[g] + 1);
      const c = g % cols, r = Math.floor(g / cols);
      return [c * gw + k * ov, r * gh + k * 0.07];
    });
  }
  // Ô chữ nhật cho từng vị trí trong vùng area = {x, y, w, h}
  function slotRects(plan, ratio, area, cap) {
    const units = !!plan.groups;
    const g = units ? groupCoords(plan, ratio === 1, area.w < 620) : plan.grid;
    const xs = g.map(p => p[0]), ys = g.map(p => p[1]);
    const minX = Math.min(...xs), minY = Math.min(...ys);
    const spanX = Math.max(...xs) - minX, spanY = Math.max(...ys) - minY;
    const labels = plan.caps.some(Boolean);
    const sx = units ? 1 : 1.22;                              // bước ngang (theo bề rộng lá)
    const sy = units ? 1 : labels ? 1.3 : 1.08;               // bước dọc (theo chiều cao lá)
    const labelPad = labels ? 22 : 0;
    const wByW = area.w / (spanX * sx + 1);
    const wByH = (area.h - labelPad) / ((spanY * sy + 1) * ratio);
    const w = Math.max(18, Math.min(wByW, wByH, cap || 9999));
    const h = w * ratio;
    const totalW = (spanX * sx + 1) * w, totalH = (spanY * sy + 1) * h + labelPad;
    const ox = area.x + (area.w - totalW) / 2, oy = area.y + (area.h - totalH) / 2;
    return g.map(([x, y]) => ({ x: ox + (x - minX) * sx * w, y: oy + (y - minY) * sy * h, w, h }));
  }

  /* ---------------- Vẽ mặt lá lên canvas (có dấu Sò Tarot) ---------------- */
  // Ảnh không bao giờ nằm trong trang dưới dạng <img>, nên nhấn giữ / chuột phải không lưu được.
  // Khi xem to lá Tarot: thử bản nét hơn trên Wikimedia, lỗi thì dùng bản trên trang
  function tarotHd(src) {
    const m = /^images\/tarot-web\/(major|wands|cups|swords|pentacles)-(\d\d)\.webp$/.exec(src);
    if (!m) return '';
    const n = parseInt(m[2], 10);
    if (m[1] === 'major') return RWS_MAJOR[n] ? WIKI + 'RWS_Tarot_' + RWS_MAJOR[n] + '.jpg?width=900' : '';
    return WIKI + RWS_SUIT[m[1]] + m[2] + '.jpg?width=900';
  }
  const imgCache = new Map();
  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    if (!imgCache.has(src)) {
      imgCache.set(src, new Promise(res => {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = src;
      }));
    }
    return imgCache.get(src);
  }
  async function paintFront(cv, info, round, w, h, maxPx) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let scale = dpr;
    if (maxPx && w * scale > maxPx) scale = maxPx / w;
    cv.width = Math.max(1, Math.round(w * scale));
    cv.height = Math.max(1, Math.round(h * scale));
    const W = cv.width, H = cv.height;
    const ctx = cv.getContext('2d');
    // chỉ nhận ảnh lá bài của chính trang Sò Tarot (hoặc Tarot gốc trên Wikimedia)
    const src = String(info.i || '');
    const safe = /^images\/[\w-]+\/[\w.-]+$/.test(src) || src.startsWith(WIKI);
    let im = null;
    if (safe && maxPx >= 700 && tarotHd(src)) im = await loadImg(tarotHd(src));
    if (!im && safe) im = await loadImg(src);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (round) { ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.min(W, H) / 2, 0, Math.PI * 2); ctx.clip(); }
    if (info.r) { ctx.translate(W, H); ctx.rotate(Math.PI); }
    if (im) {
      const ir = im.width / im.height, cr = W / H;
      let dw, dh;
      if (round ? ir > cr : ir < cr) { dw = W; dh = W / ir; } else { dh = H; dw = H * ir; }
      if (round) { dw = Math.min(dw, W); dh = dw / ir; if (dh > H) { dh = H; dw = H * ir; } }
      ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      const grd = ctx.createRadialGradient(W / 2, H * 0.3, 2, W / 2, H / 2, Math.max(W, H));
      grd.addColorStop(0, '#f8f0dc'); grd.addColorStop(1, '#e2d2ad');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#3a2a17';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.round(W * 0.12)}px "Cormorant Garamond", serif`;
      wrapText(ctx, info.n || '', W / 2, H / 2, W * 0.8, W * 0.14);
    }
    ctx.restore();
    // Dấu mờ: một dòng chéo nhạt ở giữa, chỉ trên máy khách (máy Sò để ảnh sạch)
    if (ROLE !== 'guest') return;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.translate(W / 2, H / 2); ctx.rotate(round ? -0.52 : -1.01);
    ctx.font = `600 ${Math.round(W * 0.15)}px "Cormorant Garamond", serif`;
    ctx.lineWidth = Math.max(0.5, W * 0.0035);
    ctx.strokeStyle = 'rgba(40, 26, 12, 0.10)';
    ctx.fillStyle = 'rgba(255, 250, 236, 0.22)';
    ctx.strokeText('Sò Tarot', 0, 0);
    ctx.fillText('Sò Tarot', 0, 0);
    ctx.restore();
  }
  function wrapText(ctx, text, x, y, maxW, lh) {
    const words = String(text).split(' ');
    const lines = []; let line = '';
    words.forEach(w => {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    lines.forEach((l, i) => ctx.fillText(l, x, y + (i - (lines.length - 1) / 2) * lh));
  }

  // Chặn lưu ảnh: chuột phải, kéo thả, chọn chữ trên vùng lá bài
  ['contextmenu', 'dragstart', 'selectstart'].forEach(ev =>
    document.addEventListener(ev, e => { if (e.target.closest && e.target.closest('canvas, .card, .r-zoom, .fan-card')) e.preventDefault(); }));

  /* =========================================================
     KẾT NỐI
     ========================================================= */
  // Hai bên cùng nối tới máy chủ chuyển tin (MQTT công cộng, qua cổng web bảo mật).
  // Nối song song tới hai máy chủ: máy chủ nào chạy thì tin đi qua máy chủ đó.
  const BROKERS = params.get('broker') ? [params.get('broker')]
    : ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  const TOPIC = id => 'sotarot/v2/' + id;     // kiểu cũ (chưa mã hoá), chỉ còn dùng để dọn phòng cũ

  /* ---- Mã hoá đầu cuối ----
     Khoá nằm sau dấu # trong link (phần này trình duyệt không gửi lên máy chủ nào).
     Máy chủ chuyển tin chỉ thấy chuỗi đã mã hoá; không có khoá thì không đọc được và không giả mạo được. */
  function b64uEnc(buf) {
    const b = new Uint8Array(buf); let s = '';
    for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64uDec(str) {
    const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
    const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  function newKey() { const b = new Uint8Array(16); crypto.getRandomValues(b); return b64uEnc(b); }
  async function makeCipher(id, keyStr) {
    const key = await crypto.subtle.importKey('raw', b64uDec(keyStr), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id + '.' + keyStr)));
    const topic = 'sotarot/v3/' + [...h.slice(0, 12)].map(x => x.toString(16).padStart(2, '0')).join('');
    return {
      topic,
      async enc(obj) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
        const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
        return b64uEnc(out);
      },
      async dec(str) {
        try {
          const b = b64uDec(str);
          const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12));
          return JSON.parse(new TextDecoder().decode(pt));
        } catch (e) { return null; }
      }
    };
  }
  const CID = 'st' + Date.now().toString(36) + rnd(1e9).toString(36);
  const NET = { clients: [], status: 'idle', seen: new Map(), mids: [], midSet: new Set(), ver: 0, gotState: false, noroomT: null, hostSeen: 0, joinAt: Date.now() };
  // Khách: Sò có đang mở trang phòng không (trang của Sò bị ẩn/khoá màn hình thì không nhận được lá khách chọn)
  const hostAway = () => ROLE === 'guest' && NET.gotState && Date.now() - NET.joinAt > 7000 && Date.now() - NET.hostSeen > 11000;

  const newMid = () => Date.now().toString(36) + rnd(1e9).toString(36);
  function seenMid(mid) {
    if (NET.midSet.has(mid)) return true;
    NET.midSet.add(mid); NET.mids.push(mid);
    if (NET.mids.length > 400) NET.midSet.delete(NET.mids.shift());
    return false;
  }
  const anyConnected = () => NET.clients.some(c => c.connected);
  function guestsOnline() {
    const now = Date.now();
    let n = 0;
    NET.seen.forEach(t => { if (now - t < 25000) n++; });
    return n;
  }
  function pub(sub, m, retain) {
    if (!NET.cipher) return false;
    m.mid = m.mid || newMid();
    const topic = NET.topic + '/' + sub;
    NET.cipher.enc(m).then(s => {
      NET.clients.forEach(c => { try { c.publish(topic, s, { qos: 1, retain: !!retain }); } catch (e) {} });
    });
    return anyConnected();
  }
  async function receive(cipher, raw, cb) {
    if (!raw) return;                          // tin rỗng = bàn bài đã bị xoá
    const m = await cipher.dec(raw);
    if (!m) return;                            // không đúng khoá → bỏ qua (tin giả mạo / rác)
    if (m.mid && seenMid(m.mid)) return;
    cb(m);
  }

  function connectRoom(cipher, subs, onMsg, onConnect, willPayload) {
    NET.cipher = cipher;
    NET.topic = cipher.topic;
    if (LOCAL) {
      const bc = new BroadcastChannel(PFX + cipher.topic.slice(-8));
      const fake = {
        connected: true,
        publish: (topic, s) => bc.postMessage({ topic, s })
      };
      bc.onmessage = e => {
        if (!e.data.topic.startsWith(NET.topic + '/')) return;
        const sub = e.data.topic.slice(NET.topic.length + 1);
        if (!subs.includes(sub)) return;
        receive(cipher, e.data.s, m => onMsg(sub, m, false));
      };
      NET.clients = [fake];
      setTimeout(() => onConnect(fake), 50);
      return;
    }
    if (typeof mqtt === 'undefined') { setNet('error'); setTimeout(() => location.reload(), 6000); return; }
    NET.clients = BROKERS.map((url, i) => {
      const c = mqtt.connect(url, {
        clientId: CID + '-' + i, clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 12000,
        protocolVersion: 4,
        will: willPayload ? { topic: NET.topic + '/' + willPayload.sub, payload: willPayload.s, qos: 0, retain: false } : undefined
      });
      c.on('connect', () => {
        c.subscribe(subs.map(x => NET.topic + '/' + x), { qos: 1 });
        onConnect(c);
        refreshNet();
      });
      c.on('message', (topic, payload, packet) => {
        const sub = topic.slice(NET.topic.length + 1);
        receive(cipher, payload.toString(), m => onMsg(sub, m, !!(packet && packet.retain)));
      });
      ['close', 'offline', 'error'].forEach(ev => c.on(ev, () => refreshNet()));
      return c;
    });
  }
  function refreshNet() {
    if (ROLE === 'host') setNet(anyConnected() ? 'open' : 'connecting');
    else if (!anyConnected()) setNet(NET.gotState ? 'lost' : 'connecting');
    else if (NET.gotState) setNet('in');
  }

  function setNet(st) {
    if (NET.ended && ROLE === 'guest') return;
    NET.status = st;
    const el = $('net');
    if (ROLE === 'host') {
      if (!R) { el.innerHTML = ''; return; }
      const on = guestsOnline() > 0;
      const live = st === 'open';
      el.innerHTML = `<button type="button" class="r-pill${on && live ? ' on' : ''}" id="netBtn"><i></i>${
        st === 'error' ? 'Lỗi kết nối' : !live ? 'Đang kết nối…' : on ? (R.name ? esc(R.name) + ' đã vào' : 'Khách đã vào') : 'Chờ khách'}</button>`;
      $('netBtn').onclick = openShare;
    } else {
      const map = { connecting: 'Đang kết nối…', in: 'Đã vào phòng', lost: 'Đang nối lại…', noroom: 'Chưa thấy phòng', error: 'Lỗi kết nối' };
      const away = st === 'in' && hostAway();
      el.innerHTML = `<span class="r-pill${st === 'in' && !away ? ' on' : ''}"><i></i>${away ? 'Chờ ' + READER + '…' : map[st] || ''}</span>`;
      if (st !== 'in' && !GS) showWait(st === 'noroom' ? 'Chưa thấy phòng' : 'Đang vào phòng…',
        st === 'noroom' ? `Có thể ${READER} chưa mở phòng. Trang sẽ tự vào khi phòng sẵn sàng.` :
        st === 'error' ? 'Mạng đang chặn kết nối. Thử tắt VPN hoặc đổi sang 4G / Wi‑Fi khác.' : '');
    }
  }

  /* ---- Chủ phòng ---- */
  async function hostOpen(id, stale) {
    setNet('connecting');
    if (!R.key) { R.key = newKey(); saveHost(); }
    const cipher = await makeCipher(id, R.key);
    // Phòng cũ quên kết thúc: chuẩn bị tin báo khách cũ + xoá bàn bài cũ khỏi máy chủ
    let staleMsgs = null;
    if (stale && stale.id && stale.id !== id) {
      if (stale.key) {
        const oc = await makeCipher(stale.id, stale.key);
        staleMsgs = { topic: oc.topic + '/s', end: await oc.enc({ t: 'state', phase: 'ended', ver: Date.now(), mid: newMid() }) };
      } else {
        staleMsgs = { topic: TOPIC(stale.id) + '/s', end: JSON.stringify({ t: 'state', phase: 'ended', ver: Date.now(), mid: newMid() }) };
      }
    }
    connectRoom(cipher, ['g'], (sub, m) => onGuestMsg(m), c => {
      publishState(); refreshNet();
      if (staleMsgs) {
        try {
          c.publish(staleMsgs.topic, staleMsgs.end, { qos: 1, retain: false });
          c.publish(staleMsgs.topic, '', { qos: 1, retain: true });
        } catch (e) {}
      }
    });
    // định kỳ: cập nhật trạng thái khách, gửi lại bàn bài (để khách mới vào luôn thấy bản mới nhất)
    setInterval(() => { pub('s', { t: 'alive' }, false); setNet(NET.status); renderCue(); }, 4000);
  }
  function publishState() {
    if (!R) return;
    R.ver = Math.max((R.ver || 0) + 1, Date.now());   // luôn tăng, kể cả sau khi tải lại trang
    pub('s', Object.assign(publicState(), { ver: R.ver, mid: null }), true);
  }
  const broadcast = publishState;

  // Kết thúc phòng: báo khách, xoá bàn bài khỏi máy chủ, đóng kết nối
  function endRoom() {
    if (!R) return;
    pub('s', { t: 'state', phase: 'ended', ver: Math.max((R.ver || 0) + 1, Date.now()) }, false);
    NET.clients.forEach(c => { try { c.publish(NET.topic + '/s', '', { qos: 1, retain: true }); } catch (e) {} });
    try { localStorage.removeItem(HOST_KEY); } catch (e) {}
    setTimeout(() => {
      NET.clients.forEach(c => { try { c.end && c.end(true); } catch (e) {} });
      const q = new URLSearchParams(location.search); q.delete('phong'); q.delete('fbclid');
      const qs = q.toString().replace(/local=(&|$)/, 'local$1');
      location.href = location.pathname + (qs ? '?' + qs : '');
    }, 1200);
  }

  /* ---- Khách ---- */
  async function guestJoin(id, keyStr) {
    if (!keyStr || !window.crypto || !crypto.subtle) {
      showWait('Link phòng chưa đúng', `Nhờ ${READER} gửi lại link mới nhé.`);
      return;
    }
    setNet('connecting');
    let cipher;
    try { cipher = await makeCipher(id, keyStr); }
    catch (e) { showWait('Link phòng chưa đúng', `Nhờ ${READER} gửi lại link mới nhé.`); return; }
    const bye = await cipher.enc({ t: 'bye', cid: CID, mid: newMid() });
    connectRoom(cipher, ['s'], (sub, m, retained) => {
      if (!retained) { const was = hostAway(); NET.hostSeen = Date.now(); if (was) { setNet(NET.status); renderCue(); } }
      if (m.t === 'alive') { guestRetry(); return; }
      if (m.t !== 'state' || !validState(m)) return;
      if (m.ver != null && m.ver < NET.ver) return;   // bản cũ đến trễ
      if (m.ver != null) NET.ver = m.ver;
      NET.gotState = true; clearTimeout(NET.noroomT);
      setNet('in');
      onState(m);
    }, () => {
      sendHost({ t: 'hello' });
      clearTimeout(NET.noroomT);
      NET.noroomT = setTimeout(() => { if (!NET.gotState) setNet('noroom'); }, 7000);
    }, { sub: 'g', s: bye });
    setInterval(() => { if (anyConnected()) sendHost({ t: 'ping' }); }, 8000);
    // Kiểm tra Sò còn trong phòng không; lá đang chờ thì gửi lại cho tới khi Sò nhận
    let lastAway = false;
    setInterval(() => {
      const a = hostAway();
      if (a !== lastAway) { lastAway = a; setNet(NET.status); renderCue(); }
      guestRetry();
    }, 1500);
    // Không nối được máy chủ nào sau 20 giây → báo mạng chặn
    setTimeout(() => { if (!anyConnected() && !NET.gotState) setNet('error'); }, 20000);
  }
  // Bàn bài nhận được phải đúng khuôn; sai thì bỏ qua thay vì làm treo trang
  function validState(m) {
    if (m.phase !== 'draw') return ['setup', 'ended'].includes(m.phase);
    const A = Array.isArray, p = m.plan, n = p && A(p.labels) ? p.labels.length : -1;
    return !!DECKS[m.deck] && n > 0 && n <= 60 && A(p.caps) && p.caps.length === n &&
      (A(p.grid) ? p.grid.length === n : A(p.groups) && p.groups.length === n) &&
      A(m.slots) && m.slots.length === n && A(m.who) && m.who.length === n && A(m.taken) &&
      Number.isInteger(m.poolN) && m.poolN >= 0 && m.poolN <= 200 && Number.isInteger(m.seq);
  }
  function sendHost(m) { return pub('g', Object.assign({ cid: CID }, m)); }

  // Chuyển qua lại giữa Instagram và trình duyệt: khi quay lại thì nối lại ngay
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || LOCAL || NET.ended) return;
    NET.clients.forEach(c => { if (!c.connected && c.reconnect) { try { c.reconnect(); } catch (e) {} } });
    if (ROLE === 'guest') sendHost({ t: 'hello' });
    // Sò quay lại trang: báo ngay cho khách và gửi lại bàn bài mới nhất
    else if (R && NET.cipher) { pub('s', { t: 'alive' }, false); publishState(); }
  });

  /* =========================================================
     TRẠNG THÁI PHÒNG (chủ phòng giữ, khách chỉ nhận bản công khai)
     ========================================================= */
  let R = null;      // chủ phòng
  let GS = null;     // bản công khai đang hiển thị (cả hai vai trò)

  function newRoomId() {
    const A = 'abcdefghjkmnpqrstuvwxyz23456789';
    let s = ''; for (let i = 0; i < 7; i++) s += A[rnd(A.length)];
    return s;
  }
  function publicState() {
    if (!R) return { t: 'state', phase: 'setup' };
    return {
      t: 'state', phase: R.phase, seq: R.seq,
      deck: R.deck, spreadId: R.spreadId, plan: R.plan, who: R.who,
      name: R.name, question: R.question, poolN: R.pool.length,
      taken: R.slots.filter(s => s.k != null).map(s => s.k),
      slots: R.slots.map(s => ({
        k: s.k, f: !!s.f, a: s.a ? 1 : 0,
        c: s.f && s.card ? { n: s.card.name_en, i: imgOf(R.deck, s.card), r: !!s.rev } : null
      }))
    };
  }
  function saveHost() {
    if (!R) return;
    try {
      localStorage.setItem(HOST_KEY, JSON.stringify(Object.assign({}, R, {
        pool: R.pool.map(c => c.id),
        slots: R.slots.map(s => ({ k: s.k, f: s.f, rev: s.rev, a: s.a })),
        time: Date.now()
      })));
    } catch (e) {}
  }
  async function restoreHost(id) {
    try {
      const o = JSON.parse(localStorage.getItem(HOST_KEY) || 'null');
      if (!o || o.id !== id) return false;
      const d = await loadDeck(o.deck);
      o.pool = o.pool.map(x => d.byId.get(x)).filter(Boolean);
      o.slots = o.slots.map((s, i) => Object.assign(s, { card: s.a ? d.byId.get(o.plan.anchor[i]) : s.k != null ? o.pool[s.k] : null }));
      R = o;
      return true;
    } catch (e) { return false; }
  }
  function commit() { saveHost(); broadcast(); applyState(publicState()); }

  function hostPick(k, who) {
    if (!R || R.phase !== 'draw' || !Number.isInteger(k) || k < 0 || k >= R.pool.length) return false;
    if (R.slots.some(s => s.k === k)) return false;
    const i = R.slots.findIndex((s, j) => s.k == null && R.who[j] === who);
    if (i < 0) return false;
    const s = R.slots[i];
    s.k = k; s.card = R.pool[k];
    s.rev = DECKS[R.deck].reversible && R.rev && coin();
    s.f = false;
    commit();
    return true;
  }
  function hostFlip(i, who) {
    if (!R) return;
    const s = R.slots[i];
    if (!s || s.k == null || s.f) return;
    if (who === 'g' && R.who[i] !== 'g') return;
    s.f = true; commit();
  }
  function hostFlipAll() {
    if (!R) return;
    R.slots.forEach(s => { if (s.k != null) s.f = true; });
    commit();
  }
  function hostShuffle() {
    if (!R) return;
    const d = DECKS[R.deck];
    R.pool = shuffled(d.pool(d.cards)).slice(0, 78);
    R.slots = R.plan.anchor.map(aid => aid
      ? { k: null, card: d.byId.get(aid), f: true, rev: false, a: true }
      : { k: null, card: null, f: false, rev: false });
    R.seq++;
    R.saved = false;
    commit();
  }
  function onGuestMsg(m) {
    if (!m) return;
    if (m.cid) {
      if (m.t === 'bye') NET.seen.delete(m.cid); else NET.seen.set(m.cid, Date.now());
    }
    if (!R) return;
    if (m.t === 'hello') { pub('s', { t: 'alive' }, false); publishState(); setNet(NET.status); renderCue(); }
    else if (m.t === 'ping') { setNet(NET.status); }
    else if (m.t === 'pick' || m.t === 'flip') {
      // chỉ nhận lá thuộc đúng lượt trải đang mở; tin của lượt cũ (đến trễ, bị phát lại) bỏ qua
      if (m.seq !== R.seq) { publishState(); return; }
      if (m.t === 'pick') { if (!Number.isInteger(m.k) || !hostPick(m.k, 'g')) publishState(); }
      else if (Number.isInteger(m.i)) hostFlip(m.i, 'g');
    }
  }

  /* =========================================================
     MÀN HÌNH CHỦ PHÒNG: CHUẨN BỊ
     ========================================================= */
  const P = {
    deck: 'tarot', spread: { tarot: 'three', lenormand: 'three', tealeaf: 'three-time' },
    rev: false, per: 3, who: {}
  };
  function setupSpread() { return spreadOf(P.deck, P.spread[P.deck]); }
  function setupPlan() { const sp = setupSpread(); return planOf(P.deck, sp, sp.anchors ? P.per : 0); }
  const whoKey = () => P.deck + ':' + P.spread[P.deck] + (setupSpread().anchors ? ':' + P.per : '');
  function setupWho() {
    const plan = setupPlan();
    const k = whoKey();
    if (!P.who[k] || P.who[k].length !== plan.labels.length) P.who[k] = defaultWho(plan);
    return P.who[k];
  }
  // Chia nhanh: khách bốc 1/3 đầu, hoặc cứ 3 lá thì khách bốc 1
  function presetWho(kind) {
    const plan = setupPlan();
    const drawn = plan.anchor.map((a, i) => a ? -1 : i).filter(i => i >= 0);
    const who = plan.anchor.map(a => a ? 'a' : 'h');
    if (kind === 'group') return defaultWho(plan);
    const g = Math.max(1, Math.round(drawn.length / 3));
    drawn.forEach((i, j) => { if (kind === 'first' ? j < g : j % 3 === 0) who[i] = 'g'; });
    return who;
  }

  async function renderSetup() {
    try { await loadDeck(P.deck); } catch (e) { $('setupHint').textContent = 'Không tải được dữ liệu bộ bài. Thử tải lại trang.'; return; }
    const d = DECKS[P.deck];
    if (!d.spreads.some(s => s.id === P.spread[P.deck])) P.spread[P.deck] = d.spreads[0].id;
    const sp = setupSpread();
    $('setupDecks').innerHTML = DECK_ORDER.map(id =>
      `<button type="button" class="r-chip deck${id === P.deck ? ' on' : ''}" data-deck="${id}">${esc(DECKS[id].title)}</button>`).join('');
    $('setupSpreads').innerHTML = d.spreads.map(s =>
      `<button type="button" class="r-chip${s.id === sp.id ? ' on' : ''}" data-spread="${esc(s.id)}">${esc(s.label)}</button>`).join('');
    $('setupHint').textContent = sp.hint || '';
    $('setupOpts').innerHTML = d.reversible
      ? `<button type="button" class="opt-btn${P.rev ? ' active' : ''}" id="revBtn">Có lá ngược: ${P.rev ? 'bật' : 'tắt'}</button>`
      : sp.anchors ? `<span>${esc(sp.perWord)}</span>&nbsp;&nbsp;` + sp.per.map(n =>
        `<button type="button" class="opt-btn${P.per === n ? ' active' : ''}" data-per="${n}">${n} lá</button>`).join('<span class="sep">·</span>') : '';
    if ($('revBtn')) $('revBtn').onclick = () => { P.rev = !P.rev; renderSetup(); };
    $('setupOpts').querySelectorAll('[data-per]').forEach(b => { b.onclick = () => { P.per = Number(b.dataset.per); renderSetup(); }; });
    if (sp.anchors && !sp.per.includes(P.per)) P.per = sp.per[sp.per.length - 1];
    renderPreview();
    $('goBtn').textContent = R ? 'Bắt đầu trải bài' : 'Mở phòng';
  }
  function renderPreview() {
    const sp = setupSpread(), d = DECKS[P.deck], who = setupWho(), plan = setupPlan();
    const box = $('preview');
    const big = plan.labels.length > 12;
    box.classList.toggle('big', big);
    const bw = box.clientWidth || 300, bh = box.clientHeight || 170;
    const rects = slotRects(plan, d.ratio, { x: 0, y: 0, w: bw, h: bh }, vw() >= 760 ? 120 : 80);
    box.innerHTML = rects.map((r, i) => {
      const rot = plan.rot && plan.rot[i] ? ` rotate(${plan.rot[i]}deg)` : '';
      const tiny = r.w < 40 ? ' tiny' : r.w < 64 ? ' small' : '';
      const style = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;transform:${rot || 'none'};z-index:${rot ? 2 : 1}`;
      if (who[i] === 'a') {
        return `<div class="r-pslot a${d.round ? ' round' : ''}${tiny}" style="${style}"><span class="r-pwho">${esc(plan.labels[i])}</span></div>`;
      }
      return `<button type="button" class="r-pslot ${who[i] === 'g' ? 'g' : 'h'}${d.round ? ' round' : ''}${tiny}" data-i="${i}" style="${style}">
        <span class="r-pwho">${who[i] === 'g' ? '✦' : ''}</span>
        ${plan.caps[i] && !big ? `<span class="r-plab">${esc(plan.caps[i])}</span>` : ''}
      </button>`;
    }).join('');
    const g = who.filter(x => x === 'g').length, h = who.filter(x => x === 'h').length;
    const presets = plan.groups
      ? [['group', 'Lá đầu mỗi nhóm'], ['spread', 'Xen kẽ'], ['first', 'Đầu trải']]
      : plan.labels.length > 3 ? [['first', 'Đầu trải'], ['spread', 'Xen kẽ']] : [];
    $('splitLine').innerHTML = `Khách bốc <b>${g}</b> lá · ${READER} bốc <b>${h}</b> lá<br><span>Chạm vào ô để đổi người bốc</span>` +
      (presets.length ? `<br><span class="r-presets">Chia nhanh: ${presets.map(([k, l]) => `<button type="button" class="text-link" data-preset="${k}">${l}</button>`).join(' · ')}</span>` : '');
  }
  $('setupDecks').addEventListener('click', e => {
    const b = e.target.closest('[data-deck]'); if (!b) return;
    P.deck = b.dataset.deck; renderSetup();
  });
  $('setupSpreads').addEventListener('click', e => {
    const b = e.target.closest('[data-spread]'); if (!b) return;
    P.spread[P.deck] = b.dataset.spread; renderSetup();
  });
  $('splitLine').addEventListener('click', e => {
    const b = e.target.closest('[data-preset]'); if (!b) return;
    P.who[whoKey()] = presetWho(b.dataset.preset);
    renderPreview();
  });
  $('preview').addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const who = setupWho(), i = Number(b.dataset.i);
    if (who[i] === 'a') return;
    who[i] = who[i] === 'g' ? 'h' : 'g';
    renderPreview();
  });
  $('goBtn').addEventListener('click', startRoom);

  async function startRoom() {
    const d = await loadDeck(P.deck);
    const sp = setupSpread();
    const fresh = !R;
    let staleId = null;
    if (fresh) { try { const o = JSON.parse(localStorage.getItem(HOST_KEY) || 'null'); if (o && o.id) staleId = { id: o.id, key: o.key }; } catch (e) {} }
    R = Object.assign(R || { id: newRoomId(), key: newKey(), seq: 0 }, {
      phase: 'draw', deck: P.deck, spreadId: sp.id, plan: setupPlan(), who: setupWho().slice(), per: sp.anchors ? P.per : 0,
      rev: d.reversible && P.rev, name: $('guestName').value.trim(), question: $('guestQuestion').value.trim()
    });
    hostShuffle();
    const q = new URLSearchParams(location.search); q.set('phong', R.id); q.delete('fbclid');
    history.replaceState(null, '', location.pathname + '?' + q.toString().replace(/local=(&|$)/, 'local$1'));
    body.classList.remove('r-setting');
    if (fresh) { hostOpen(R.id, staleId); openShare(); }
    setNet(NET.status);
  }
  function backToSetup() {
    if (!R) return;
    R.phase = 'setup';
    commit();
    body.classList.add('r-setting');
    $('guestName').value = R.name || '';
    $('guestQuestion').value = R.question || '';
    renderSetup();
    setCue([]);
  }

  /* ---- Gửi link ---- */
  function guestLink() {
    const base = location.origin + location.pathname;
    const extra = LOCAL ? '?local' : params.get('broker') ? '?broker=' + encodeURIComponent(params.get('broker')) : '';
    return base + extra + '#' + R.id + '.' + R.key;
  }
  function openShare() {
    if (!R) return;
    $('shareLink').textContent = guestLink();
    $('nativeShareBtn').style.display = navigator.share ? '' : 'none';
    $('share').classList.add('open');
    $('share').setAttribute('aria-hidden', 'false');
  }
  function closeShare() { $('share').classList.remove('open'); $('share').setAttribute('aria-hidden', 'true'); }
  $('shareClose').onclick = closeShare;
  $('shareEnd').onclick = () => {
    const b = $('shareEnd');
    if (!b.classList.contains('armed')) {
      b.classList.add('armed'); b.textContent = 'Chạm lần nữa để kết thúc';
      setTimeout(() => { b.classList.remove('armed'); b.textContent = 'Kết thúc phòng'; }, 2600);
      return;
    }
    endRoom();
  };
  $('share').addEventListener('click', e => { if (e.target === $('share')) closeShare(); });
  $('copyBtn').onclick = async () => {
    const t = guestLink();
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      const r = document.createRange(); r.selectNodeContents($('shareLink'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges();
    }
    $('copyBtn').textContent = 'Đã chép ✓';
    setTimeout(() => { $('copyBtn').textContent = 'Sao chép'; }, 1800);
  };
  $('nativeShareBtn').onclick = () => {
    navigator.share({ title: 'Sò Tarot', text: 'Mời bạn vào phòng bốc bài', url: guestLink() }).catch(() => {});
  };

  /* ---- Lưu nhật ký (dùng chung nhật ký với trang chính) ---- */
  function saveJournal() {
    if (!R || R.saved) return;
    const items = R.slots.map((s, i) => ({ s, i })).filter(x => x.s.card);
    if (!items.length) return;
    let j = [];
    try { j = JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]'); if (!Array.isArray(j)) j = []; } catch (e) {}
    const sp = spreadOf(R.deck, R.spreadId);
    j.unshift({
      id: Date.now() + '-' + rnd(9999), name: R.name || '',
      time: new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }),
      deckId: R.deck, deckTitle: DECKS[R.deck].title,
      spreadId: R.spreadId, spreadLabel: (sp ? sp.label : '') + ' · cùng khách', per: R.per || undefined,
      mode: 'room', question: R.question || '',
      cards: items.map(({ s, i }) => ({
        cardId: s.card.id, name_en: s.card.name_en, name_vi: s.card.name_vi || '',
        reversed: !!s.rev, anchor: !!s.a, group: R.plan.groups ? R.plan.groups[i] : undefined,
        pos: (R.plan.labels[i] || '') + (R.who[i] === 'g' ? ' (khách bốc)' : '')
      }))
    });
    try { localStorage.setItem(JOURNAL_KEY, JSON.stringify(j.slice(0, 80))); } catch (e) {}
    R.saved = true; saveHost();
    renderCue();
  }

  /* =========================================================
     BÀN TRẢI BÀI CHUNG
     ========================================================= */
  const $table = $('table'), $fan = $('fan');
  const V = { seq: -1, cards: [], ghosts: [], fanN: 0, pending: null };
  const me = () => ROLE === 'host' ? 'h' : 'g';

  function deckMeta(st) { return DECKS[st.deck]; }
  const spreadFor = st => st.plan;
  const rotOf = (sp, i) => (sp.rot && sp.rot[i]) || 0;
  function fanGeometry(ratio) {
    const W = vw(), H = vh(), narrow = isNarrow();
    const fw = narrow ? Math.max(34, W * 0.1) : Math.max(42, Math.min(74, W * 0.05));
    const fh = fw * ratio;
    const A = narrow ? 74 : 62;
    const half = (A / 2) * Math.PI / 180;
    const rad = (W * (narrow ? 0.44 : 0.4)) / Math.sin(half);
    const drop = rad * (1 - Math.cos(half));
    const bottom = drop + (narrow ? 50 : 56);
    return { fw, fh, A, rad, bottom, top: H - bottom - fh - 30 };
  }
  // Khi đã bốc đủ, quạt bài ẩn đi và trải bài được dùng gần hết màn hình
  const isFull = st => st.slots.every(s => s.a || s.k != null);
  const cardCap = () => V.full ? (isNarrow() ? 150 : 210) : (isNarrow() ? 118 : 150);
  function tableArea(ratio) {
    const g = fanGeometry(ratio);
    const top = isNarrow() ? 112 : 104;
    const bottom = V.full ? vh() - (isNarrow() ? 70 : 84) : Math.max(top + 120, g.top - 6);
    const padX = isNarrow() ? 14 : 60;
    return { x: padX, y: top, w: vw() - padX * 2, h: bottom - top };
  }

  let applyQ = Promise.resolve(), nextSt = null;
  function applyState(st) {
    nextSt = st;
    applyQ = applyQ.then(() => { const s = nextSt; nextSt = null; return s ? applyStateNow(s) : null; })
      .catch(e => console.error(e));
    return applyQ;
  }
  async function applyStateNow(st) {
    if (!st || st.t !== 'state') return;
    const prevSeq = GS && GS.seq, prevPhase = GS && GS.phase;
    GS = st;
    if (prevSeq !== st.seq || prevPhase !== st.phase) { $('zoom').classList.remove('open'); $('zoom').setAttribute('aria-hidden', 'true'); }
    if (st.phase === 'ended') {
      clearTableView(); GS = null;
      showWait('Buổi xem bài đã kết thúc', `Cảm ơn bạn đã bốc bài cùng ${READER} ✦`);
      NET.ended = true;
      setTimeout(() => NET.clients.forEach(c => { try { c.end && c.end(true); } catch (e) {} }), 500);
      $('net').innerHTML = '';
      setCue([]); $('topQuestion').textContent = '';
      return;
    }
    if (st.phase !== 'draw') {
      clearTableView();
      if (ROLE === 'guest') showWait(`${READER} đang chuẩn bị trải bài…`, 'Bạn cứ giữ trang này mở nhé.');
      renderTop(); renderCue();
      return;
    }
    hideWait();
    if (ROLE === 'host') await loadDeck(st.deck);
    if (st.seq !== V.seq) await rebuild(st);
    else syncView(st, true);
    setFull(isFull(st));
    renderTop(); renderCue();
  }
  function onState(st) { applyState(st); }

  function clearTableView() {
    $table.innerHTML = ''; $fan.innerHTML = '';
    V.cards = []; V.ghosts = []; V.seq = -1; V.fanN = 0;
    clearTimeout(V.fullT); V.full = false; $fan.classList.remove('gone'); body.classList.remove('r-full');
    body.classList.remove('r-drawing');
  }

  async function rebuild(st) {
    const d = deckMeta(st);
    const old = [...$table.children];
    old.forEach(el => { el.style.opacity = 0; });
    $fan.classList.add('leaving');
    if (V.seq !== -1) await new Promise(r => setTimeout(r, 650));
    old.forEach(el => el.remove());
    $fan.classList.remove('leaving');
    $fan.innerHTML = '';
    V.seq = st.seq; V.cards = []; V.ghosts = []; V.pending = null;
    clearTimeout(V.fullT); V.full = false; $fan.classList.remove('gone'); body.classList.remove('r-full');
    body.classList.add('r-drawing');
    const sp = spreadFor(st);
    const rects = slotRects(sp, d.ratio, tableArea(d.ratio), cardCap());
    // ô chờ
    sp.labels.forEach((lab, i) => {
      if (st.who[i] === 'a') return;
      const gh = document.createElement('div');
      // ô chờ giống Trải bài mới, không ghi tên; ô của khách viền sáng + ✦ sáng (cả hai máy)
      gh.className = 'ghost r-ghost' + (d.round ? ' round' : '') + (st.who[i] === 'g' ? ' g' : '');
      placeRect(gh, rects[i], rotOf(sp, i));
      $table.appendChild(gh);
      V.ghosts[i] = gh;
      setTimeout(() => gh.classList.add('show'), 200 + i * 40);
    });
    // nhãn vị trí
    V.labs = [];
    sp.caps.forEach((cap, i) => {
      if (!cap) return;
      const l = document.createElement('div');
      l.className = 'r-lab' + (st.who[i] === 'g' ? ' g' : st.who[i] === 'a' ? ' a' : '');
      l.textContent = cap;
      placeLabel(l, rects[i], !!sp.groups);
      $table.appendChild(l);
      V.labs[i] = l;
    });
    // quạt bài úp
    const N = st.poolN;
    for (let k = 0; k < N; k++) {
      const f = document.createElement('div');
      f.className = 'fan-card' + (d.round ? ' round' : '');
      f.dataset.k = k;
      $fan.appendChild(f);
    }
    V.fanN = N;
    const g = layoutFan(d.ratio, true);
    const lift = -(vh() / 2 - g.bottom - g.fh / 2);
    const fcs = [...$fan.children];
    fcs.forEach(f => { f.style.transition = 'none'; f.style.setProperty('--a', '0deg'); f.style.setProperty('--lift', lift + 'px'); f.style.opacity = 0; });
    await nextFrame();
    fcs.forEach((f, i) => {
      f.style.transition = '';
      f.style.transitionDelay = Math.round((i / N) * 650) + 'ms';
      f.style.opacity = 1;
      f.style.setProperty('--a', f.dataset.a + 'deg');
      f.style.removeProperty('--lift');
    });
    setTimeout(() => fcs.forEach(f => { f.style.transitionDelay = ''; }), 1900);
    syncView(st, false);
  }

  function layoutFan(ratio, intro) {
    const g = fanGeometry(ratio);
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

  function placeRect(el, r, rot) {
    el.style.width = r.w + 'px';
    el.style.height = r.h + 'px';
    el.style.setProperty('--w', r.w + 'px');
    el.style.transform = `translate(${r.x}px, ${r.y}px)` + (rot ? ` rotate(${rot}deg)` : '');
  }
  function placeLabel(l, r, wide) {
    l.style.left = (r.x + r.w / 2) + 'px';
    l.style.top = (r.y + r.h + 6) + 'px';
    l.style.width = (wide ? Math.max(56, r.w * 1.8) : Math.max(56, r.w * 1.16)) + 'px';
  }

  function makeCard(i, round) {
    const el = document.createElement('div');
    el.className = 'card r-card' + (round ? ' round' : '');
    el.innerHTML = '<div class="card-inner"><div class="face back"></div><div class="face front"><canvas></canvas></div></div>';
    el.dataset.i = i;
    return el;
  }

  // So bản công khai mới với những gì đang hiện, rồi chỉ thêm phần thay đổi
  function syncView(st, animate) {
    const d = deckMeta(st);
    const sp = spreadFor(st);
    const rects = slotRects(sp, d.ratio, tableArea(d.ratio), cardCap());
    const g = fanGeometry(d.ratio);
    const takenSet = new Set(st.taken);
    [...$fan.children].forEach(f => {
      const k = Number(f.dataset.k);
      f.classList.toggle('taken', takenSet.has(k));
      f.classList.toggle('pending', V.pending === k && !takenSet.has(k));
    });
    if (V.pending != null && takenSet.has(V.pending)) V.pending = null;
    st.slots.forEach((s, i) => {
      let it = V.cards[i];
      if (s.a && !it) {
        const el = makeCard(i, d.round);
        el.classList.add('no-anim', 'anchor');
        placeRect(el, rects[i], 0);
        el.style.opacity = 0;
        $table.appendChild(el);
        it = V.cards[i] = { el, flipped: false, info: null };
        setTimeout(() => { el.classList.remove('no-anim'); el.style.opacity = 1; }, 150 + i * 25);
      }
      if (s.k != null && !it) {
        const el = makeCard(i, d.round);
        if (st.who[i] === me()) el.classList.add('mine');
        const f = $fan.querySelector(`.fan-card[data-k="${s.k}"]`);
        const fr = f ? f.getBoundingClientRect() : null;
        el.classList.add('no-anim');
        if (fr && animate !== false) {
          const a = Number(f.dataset.a) || 0;
          placeRect(el, { x: fr.left + fr.width / 2 - g.fw / 2, y: fr.top + fr.height / 2 - g.fh / 2, w: g.fw, h: g.fh }, a);
        } else {
          placeRect(el, rects[i], rotOf(sp, i));
        }
        $table.appendChild(el);
        it = V.cards[i] = { el, flipped: false, info: null };
        requestAnimationFrame(() => requestAnimationFrame(() => {
          el.classList.remove('no-anim');
          placeRect(el, rects[i], rotOf(sp, i));
          const gh = V.ghosts[i];
          if (gh) gh.classList.remove('show');
        }));
      }
      if (it && s.f && s.c && !it.flipped) {
        it.flipped = true; it.info = s.c;
        if (s.c.r) it.el.classList.add('rev');
        const cv = it.el.querySelector('canvas');
        const r = rects[i];
        paintFront(cv, s.c, d.round, r.w, r.h, 520).then(() => setTimeout(() => it.el.classList.add('flipped'), 60));
      }
    });
  }

  function setFull(full) {
    if (full === !!V.full) return;
    clearTimeout(V.fullT);
    // chờ lá cuối bay vào ô xong rồi mới thu quạt và phóng to trải bài
    V.fullT = setTimeout(() => {
      V.full = full;
      $fan.classList.toggle('gone', full);
      body.classList.toggle('r-full', full);
      relayout(true);
    }, full ? 1000 : 0);
  }
  function relayout(animated) {
    if (!GS || GS.phase !== 'draw' || V.seq === -1) { if (body.classList.contains('r-setting')) renderPreview(); return; }
    const d = deckMeta(GS), sp = spreadFor(GS);
    const rects = slotRects(sp, d.ratio, tableArea(d.ratio), cardCap());
    layoutFan(d.ratio, false);
    V.ghosts.forEach((gh, i) => { if (gh) placeRect(gh, rects[i], rotOf(sp, i)); });
    (V.labs || []).forEach((l, i) => { if (l) placeLabel(l, rects[i], !!sp.groups); });
    V.cards.forEach((it, i) => {
      if (!it) return;
      if (animated !== true) it.el.classList.add('no-anim');
      placeRect(it.el, rects[i], rotOf(sp, i));
      const repaint = () => { if (it.info) paintFront(it.el.querySelector('canvas'), it.info, d.round, rects[i].w, rects[i].h, 520); };
      if (animated === true) setTimeout(repaint, 1100); else repaint();
      requestAnimationFrame(() => it.el.classList.remove('no-anim'));
    });
  }
  let rt = null;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => relayout(false), 160); });

  /* ---- Chạm ---- */
  const mineLeft = st => st.slots.filter((s, i) => s.k == null && st.who[i] === me()).length;
  $fan.addEventListener('click', e => {
    const f = e.target.closest('.fan-card');
    if (!f || f.classList.contains('taken') || !GS || GS.phase !== 'draw') return;
    if (V.pending != null) return;
    const k = Number(f.dataset.k);
    if (mineLeft(GS) <= 0) { flash(ROLE === 'guest' ? 'Bạn đã chọn đủ lá của mình rồi' : 'Phần của bạn đã đủ lá'); return; }
    if (ROLE === 'host') hostPick(k, 'h');
    else {
      if (hostAway()) { flash(`${READER} đang tạm rời phòng, chờ chút rồi chạm lại nhé`); return; }
      if (!sendHost({ t: 'pick', k, seq: GS.seq })) { flash('Đang nối lại, chạm lại sau giây lát'); return; }
      guestPending(k, f);
    }
  });
  // Lá khách vừa chạm: giữ nổi lên tới khi Sò nhận; chưa nhận thì tự gửi lại
  function guestPending(k, f) {
    V.pending = k; V.pendingAt = Date.now(); V.pendingTries = 0; V.pendingSeq = GS.seq;
    f.classList.add('pending');
  }
  function guestRetry() {
    if (ROLE !== 'guest' || V.pending == null || !GS) return;
    const k = V.pending;
    const clear = msg => {
      V.pending = null;
      const f = $fan.querySelector(`.fan-card[data-k="${k}"]`); if (f) f.classList.remove('pending');
      if (msg) flash(msg);
    };
    if (GS.phase !== 'draw' || GS.seq !== V.pendingSeq) { clear(); return; }
    if (hostAway() || Date.now() - V.pendingAt < 2500) return;   // Sò vắng: giữ lá, gửi khi Sò quay lại
    if (V.pendingTries >= 4) { clear('Chưa gửi được, chạm lại giúp mình nhé'); return; }
    V.pendingTries++; V.pendingAt = Date.now();
    sendHost({ t: 'pick', k, seq: V.pendingSeq });
  }
  $table.addEventListener('click', e => {
    const el = e.target.closest('.r-card');
    if (!el || !GS) return;
    const i = Number(el.dataset.i);
    const s = GS.slots[i];
    if (!s) return;
    if (s.f && s.c) { openZoom(i); return; }
    if (ROLE === 'host') hostFlip(i, 'h');
    else if (GS.who[i] === 'g') sendHost({ t: 'flip', i, seq: GS.seq });
    else flash(`Lá này ${READER} sẽ lật`);
  });

  /* ---- Xem lá lớn ----
     Máy Sò: ảnh lá + bảng chi tiết đầy đủ như trang chính (Ý nghĩa, Ngữ cảnh, Biểu tượng, Cặp bài…).
     Máy khách: chỉ ảnh lá và tên lá. */
  // Những lá đã mở nằm sát bên cạnh (trái/phải hoặc trên/dưới) trên bàn — để đọc cặp Lenormand
  function neighborsOf(i) {
    const me0 = V.cards[i]; if (!me0 || !R) return [];
    const a = me0.el.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    const out = [];
    V.cards.forEach((it, j) => {
      if (!it || j === i || !GS.slots[j] || !GS.slots[j].f || !R.slots[j] || !R.slots[j].card) return;
      const b = it.el.getBoundingClientRect();
      const dx = Math.abs(b.left + b.width / 2 - ax), dy = Math.abs(b.top + b.height / 2 - ay);
      const w = Math.min(a.width, b.width), h = Math.min(a.height, b.height);
      if ((dy < h * 0.3 && dx < w * 1.75) || (dx < w * 0.3 && dy < h * 1.6)) out.push(R.slots[j].card);
    });
    return out;
  }
  let zoomTab = 'mean';
  function renderZoomText(i) {
    const box = $('zoomText');
    if (ROLE !== 'host' || !R || !R.slots[i] || !R.slots[i].card || !window.SoCardText) { box.innerHTML = ''; return; }
    const s = R.slots[i], lab = GS.plan.labels[i];
    const pos = GS.plan.labels.length > 1 && lab ? lab + (GS.who[i] === 'g' ? ' · khách bốc' : GS.who[i] === 'a' ? ' · lá neo' : '') : '';
    const entry = { card: s.card, rev: !!s.rev, pos, neighbors: neighborsOf(i) };
    const out = SoCardText.html(R.deck, DECKS[R.deck], entry, zoomTab);
    zoomTab = out.tab;
    box.innerHTML = out.html;
    box.scrollTop = 0;
  }
  $('zoomText').addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('[data-tab]'); if (!b) return;
    zoomTab = b.dataset.tab;
    $('zoomText').querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active', x === b));
    $('zoomText').querySelectorAll('.ft-sec').forEach(x => x.classList.toggle('show', x.dataset.sec === zoomTab));
  });
  let zoomI = -1;
  function zoomStep(dir) {
    const open = GS.slots.map((s, j) => s.c ? j : -1).filter(j => j >= 0);
    if (open.length < 2) return;
    const at = open.indexOf(zoomI);
    openZoom(open[(at + dir + open.length) % open.length]);
  }
  function openZoom(i) {
    const s = GS.slots[i]; if (!s || !s.c) return;
    zoomI = i;
    const full = ROLE === 'host';
    $('zoom').classList.toggle('full', full);
    const many = GS.slots.filter(x => x.c).length > 1;
    $('zoomPrev').style.display = $('zoomNext').style.display = many ? '' : 'none';
    const d = deckMeta(GS);
    const wide = !isNarrow() && vw() / vh() >= 0.9;
    const maxW = full ? (wide ? Math.min(vw() * 0.34, 380) : Math.min(vw() * 0.5, 220)) : Math.min(vw() * 0.72, 340);
    const maxH = full ? (wide ? vh() * 0.78 : vh() * 0.36) : vh() * 0.58;
    let w = maxW, h = w * d.ratio;
    if (h > maxH) { h = maxH; w = h / d.ratio; }
    const cv = $('zoomCanvas');
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.classList.toggle('round', d.round);
    paintFront(cv, s.c, d.round, w, h, 760);
    $('zoomName').textContent = s.c.n + (s.c.r ? ' · ngược' : '');
    renderZoomText(i);
    $('zoom').classList.add('open');
    $('zoom').setAttribute('aria-hidden', 'false');
  }
  $('zoomPrev').addEventListener('click', e => { e.stopPropagation(); zoomStep(-1); });
  $('zoomNext').addEventListener('click', e => { e.stopPropagation(); zoomStep(1); });
  $('zoom').addEventListener('click', () => { $('zoom').classList.remove('open'); $('zoom').setAttribute('aria-hidden', 'true'); });

  /* ---- Dòng trên & dòng gợi ý dưới ---- */
  function renderTop() {
    const q = GS && GS.phase === 'draw' ? GS.question : '';
    $('topQuestion').textContent = q ? '“' + q + '”' : '';
    if (ROLE === 'guest') $('topSub').textContent = GS && GS.name ? 'Phòng của ' + GS.name : 'Phòng bốc bài';
    else $('topSub').textContent = R ? (R.name ? 'Cùng ' + R.name : 'Phòng bốc bài') : 'Phòng bốc bài';
  }
  let flashT = null, flashing = false, quickT = null;
  function flash(text) {
    clearTimeout(flashT); flashing = true;
    setCue([text]);
    flashT = setTimeout(() => { flashing = false; renderCue(); }, 2200);
  }
  function setCue(parts) {
    const el = $('cue');
    el.innerHTML = parts.map(p => typeof p === 'string' ? `<span>${esc(p)}</span>`
      : `<button type="button" data-act="${p.act}" class="${p.gold ? 'gold' : ''}">${esc(p.label)}</button>`).join('<span class="sep">·</span>');
    el.classList.toggle('show', parts.length > 0);
  }
  let armed = false;   // đang chờ chạm lần 2 (bốc lại / kết thúc) → không vẽ lại dòng dưới
  function renderCue() {
    if (flashing || armed) return;
    if (!GS || GS.phase !== 'draw') { if (ROLE === 'host' && !body.classList.contains('r-setting')) setCue([]); if (ROLE === 'guest') setCue([]); return; }
    const st = GS;
    const filled = st.slots.filter(s => s.k != null).length;
    const n = st.slots.filter(s => !s.a).length;
    const gNeed = st.who.filter(w => w === 'g').length, hNeed = n - gNeed;
    const gGot = st.slots.filter((s, i) => s.k != null && st.who[i] === 'g').length;
    const hGot = filled - gGot;
    const allFlipped = st.slots.every(s => s.f);
    if (ROLE === 'guest') {
      const left = gNeed - gGot;
      if (left > 0 && hostAway()) setCue([`Chờ ${READER} quay lại phòng…`]);
      else if (left > 0) setCue([gGot === 0 ? (left === 1 ? 'Nghĩ về câu hỏi, rồi chạm chọn một lá' : `Nghĩ về câu hỏi, rồi chạm chọn ${left} lá`) : `Đã chọn ${gGot} / ${gNeed}`,
        quickT ? 'Đang bốc…' : { act: 'quick', label: gGot ? 'Bốc nhanh phần còn lại' : 'Bốc nhanh' }]);
      else if (filled < n) setCue([`Bạn đã chọn xong · chờ ${READER} bốc phần còn lại`]);
      else if (allFlipped) setCue(['Trải bài đã mở']);
      else if (st.slots.some((s, i) => st.who[i] === 'g' && !s.f)) setCue(['Chạm vào lá của bạn để lật']);
      else setCue([`Chờ ${READER} lật bài`]);
      return;
    }
    const guests = guestsOnline();
    const parts = [];
    if (filled < n) {
      parts.push(`Khách ${gGot}/${gNeed} · ${READER} ${hGot}/${hNeed}`);
      if (hGot < hNeed) parts.push(quickT ? 'Đang bốc…' : { act: 'quick', label: hGot ? 'Bốc nhanh phần còn lại' : 'Bốc nhanh phần mình', gold: !!guests });
      if (!guests) parts.push({ act: 'share', label: 'Gửi link', gold: true });
      if (filled === 0) parts.push({ act: 'reshuffle', label: 'Xào lại' });
      else parts.push({ act: 'reshuffle', label: 'Bốc lại' });
    } else if (!allFlipped) {
      parts.push({ act: 'flipall', label: 'Lật tất cả', gold: true });
      parts.push({ act: 'reshuffle', label: 'Bốc lại' });
    } else {
      parts.push(R && R.saved ? 'Đã lưu nhật ký' : { act: 'save', label: 'Lưu nhật ký', gold: true });
      parts.push({ act: 'new', label: 'Trải mới' });
      parts.push({ act: 'end', label: 'Kết thúc phòng' });
    }
    setCue(parts);
  }
  let armT = null;
  $('cue').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'quick') quickDraw();
    else if (act === 'share') openShare();
    else if (act === 'flipall') hostFlipAll();
    else if (act === 'save') saveJournal();
    else if (act === 'new') backToSetup();
    else if (act === 'end') {
      if (!b.classList.contains('armed')) {
        b.classList.add('armed'); b.textContent = 'Chạm lần nữa để kết thúc';
        clearTimeout(armT); armed = true; armT = setTimeout(() => { armed = false; renderCue(); }, 2600);
        return;
      }
      clearTimeout(armT); armed = false;
      endRoom();
    }
    else if (act === 'reshuffle') {
      const filled = GS && GS.slots.some(s => s.k != null);
      if (filled && !b.classList.contains('armed')) {
        b.classList.add('armed'); b.textContent = 'Chạm lần nữa để bốc lại';
        clearTimeout(armT); armed = true; armT = setTimeout(() => { armed = false; renderCue(); }, 2600);
        return;
      }
      clearTimeout(armT); armed = false;
      hostShuffle();
    }
  });

  /* ---- Bốc nhanh: tự chọn ngẫu nhiên các lá còn lại của phần mình ---- */
  function stopQuick() { clearInterval(quickT); quickT = null; renderCue(); }
  function quickDraw() {
    if (quickT || !GS || GS.phase !== 'draw' || mineLeft(GS) <= 0) return;
    if (hostAway()) { flash(`${READER} đang tạm rời phòng, chờ chút nhé`); return; }
    const seq = GS.seq;
    const step = () => {
      if (!GS || GS.phase !== 'draw' || GS.seq !== seq || mineLeft(GS) <= 0) { stopQuick(); return; }
      if (V.pending != null) return;
      if (hostAway()) { stopQuick(); return; }
      const free = [...$fan.querySelectorAll('.fan-card:not(.taken):not(.pending)')];
      if (!free.length) { stopQuick(); return; }
      const f = free[rnd(free.length)];
      const k = Number(f.dataset.k);
      if (ROLE === 'host') hostPick(k, 'h');
      else {
        if (!sendHost({ t: 'pick', k, seq })) { stopQuick(); flash('Đang nối lại, chạm lại sau giây lát'); return; }
        guestPending(k, f);
      }
    };
    quickT = setInterval(step, 420);
    renderCue();
    step();
  }

  /* ---- Màn chờ (khách) ---- */
  function showWait(text, sub) {
    $('waitText').textContent = text;
    $('waitSub').textContent = sub || '';
    body.classList.add('r-waiting');
  }
  function hideWait() { body.classList.remove('r-waiting'); }

  /* =========================================================
     KHỞI ĐỘNG
     ========================================================= */
  async function boot() {
    try { await document.fonts.ready; } catch (e) {}
    if (ROLE === 'guest') {
      $('brandLink').removeAttribute('href');
      showWait('Đang vào phòng…', '');
      guestJoin(guestId, guestKey);
      return;
    }
    // Không có mã phòng trên link nhưng máy còn giữ phòng đang mở (lỡ đóng app) → mở lại phòng đó
    let back = params.get('phong');
    if (!back) { try { const o = JSON.parse(localStorage.getItem(HOST_KEY) || 'null'); if (o && o.id) back = o.id; } catch (e) {} }
    if (back && await restoreHost(back)) {
      if (!params.get('phong')) {
        const q = new URLSearchParams(location.search); q.set('phong', back); q.delete('fbclid');
        history.replaceState(null, '', location.pathname + '?' + q.toString().replace(/local=(&|$)/, 'local$1'));
      }
      P.deck = R.deck; P.spread[R.deck] = R.spreadId; P.rev = !!R.rev;
      if (R.per) P.per = R.per;
      P.who[R.deck + ':' + R.spreadId + (R.per ? ':' + R.per : '')] = R.who.slice();
      setNet('connecting');
      hostOpen(R.id);
      if (R.phase === 'draw') { applyState(publicState()); }
      else { body.classList.add('r-setting'); renderSetup(); }
      return;
    }
    body.classList.add('r-setting');
    renderSetup();
  }
  /* Tinh tú nhỏ trôi chậm phía sau, giống trang chính */
  (function dust() {
    const canvas = document.getElementById('dust');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = () => window.innerWidth, H = () => window.innerHeight;
    let motes = [], dpr = 1;
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W() * dpr; canvas.height = H() * dpr;
      const count = W() < 700 ? 34 : 70;
      motes = Array.from({ length: count }, () => ({
        x: Math.random() * W(), y: Math.random() * H(),
        r: 0.4 + Math.random() * 1.4, vy: 0.04 + Math.random() * 0.16, vx: (Math.random() - 0.5) * 0.08,
        t: Math.random() * Math.PI * 2, s: 0.004 + Math.random() * 0.01
      }));
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tick() {
      if (!document.hidden) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W(), H());
        for (const m of motes) {
          m.y -= m.vy; m.x += m.vx; m.t += m.s;
          if (m.y < -5) { m.y = H() + 5; m.x = Math.random() * W(); }
          const a = 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(m.t));
          ctx.beginPath();
          ctx.fillStyle = `rgba(232, 205, 150, ${a})`;
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!still) requestAnimationFrame(tick);
    }
    let t = null;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(size, 160); });
    size(); tick();
  })();

  boot();
})();
