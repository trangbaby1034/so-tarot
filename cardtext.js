/* =========================================================
   NỘI DUNG LÁ BÀI — dùng chung cho trang chính và phòng bốc bài
   SoCardText[deckId](deck, card, reversed, entry) → { sub, tags, kw, sections, quote }
   SoCardText.html(deckId, deck, entry, tab) → HTML bảng chi tiết (tiêu đề, thẻ, các mục)
   deck cần có: cards, extra = { suits, numbers, pairs }
   entry: { card, rev, pos, neighbors: [card…] }
   ========================================================= */
window.SoCardText = (function () {
  'use strict';
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function roman(n) {
    if (!n) return '0';
    const v = [10, 9, 5, 4, 1], s = ['X', 'IX', 'V', 'IV', 'I'];
    let o = ''; for (let i = 0; i < v.length; i++) while (n >= v[i]) { o += s[i]; n -= v[i]; }
    return o;
  }
  const SUIT_VI = { wands: 'Bộ Gậy', cups: 'Bộ Cốc', swords: 'Bộ Kiếm', pentacles: 'Bộ Tiền' };
  const GROUP_VI = { symbol: 'Biểu tượng', house: 'Nhà', month: 'Tháng' };
  const pairKey = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;

  function tarot(d, c, rev) {
    const major = c.arcana === 'major';
    const num = parseInt(String(c.id).replace(/\D/g, ''), 10) || 0;
    const ex = d.extra || {};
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

  function lenormand(d, c, rev, entry) {
    const ex = d.extra || {};
    const pairs = ex.pairs || {};
    const sections = [];
    sections.push({ id: 'mean', label: 'Ý nghĩa', html: `<p class="ft-body">${esc(c.overview || c.meaning)}</p>` });
    const ctx = c.ctx || { 'Tình cảm': c.love, 'Công việc': c.work, 'Con người': c.as_person };
    sections.push({
      id: 'ctx', label: 'Ngữ cảnh',
      html: Object.entries(ctx).filter(([, v]) => v).map(([k, v]) => `<p class="ft-body"><b>${esc(k)}</b> — ${esc(v)}</p>`).join('')
    });
    // Cặp bài: những lá đang nằm cạnh trên bàn trước, rồi toàn bộ cặp trong sách
    const byNum = new Map((d.cards || []).map(x => [x.number, x]));
    const nearby = (entry && entry.neighbors || []).map(n => n.number).filter(n => pairs[pairKey(c.number, n)]);
    const all = Object.keys(pairs).map(k => k.split('-').map(Number)).filter(([a, b]) => a === c.number || b === c.number)
      .map(([a, b]) => (a === c.number ? b : a)).sort((a, b) => a - b);
    const row = (n, on) => {
      const o = byNum.get(n);
      return `<p class="ft-pair${on ? ' on' : ''}"><b>+ ${esc(o ? o.name_en : n)}</b> — ${esc(pairs[pairKey(c.number, n)])}</p>`;
    };
    let ph = '';
    if (nearby.length) ph += '<p class="ft-note">Đang nằm cạnh lá này trên bàn</p>' + nearby.map(n => row(n, true)).join('');
    const rest = all.filter(n => !nearby.includes(n));
    if (rest.length) ph += (nearby.length ? '<p class="ft-note">Các cặp khác trong sách</p>' : '') + rest.map(n => row(n, false)).join('');
    if (ph) sections.push({ id: 'pairs', label: 'Cặp bài', count: nearby.length, html: ph });
    const tags = [c.tone, c.playing ? 'Bài Tây ' + c.playing : '', c.timing ? '⏳ ' + c.timing : ''].filter(Boolean);
    return { sub: `${c.number} · ${c.name_vi || ''}`, tags, kw: c.kw_full || c.keywords || [], sections, quote: c.message };
  }

  function tealeaf(d, c) {
    const sections = [{ id: 'mean', label: 'Ý nghĩa', html: `<p class="ft-body">${esc(c.interp || c.meaning)}</p>` }];
    if (c.ctx && Object.keys(c.ctx).length) {
      sections.push({ id: 'ctx', label: 'Ngữ cảnh', html: Object.entries(c.ctx).map(([k, v]) => `<p class="ft-body"><b>${esc(k)}</b> — ${esc(v)}</p>`).join('') });
    }
    if (c.advice) sections.push({ id: 'advice', label: 'Lời khuyên', html: `<p class="ft-body">${esc(c.advice)}</p>` });
    if (c.origin) sections.push({ id: 'origin', label: 'Gốc tích', html: `<p class="ft-body">${esc(c.origin)}</p>` });
    return {
      sub: `${c.name_vi || ''} · ${GROUP_VI[c.group] || ''}`,
      tags: [c.tone].filter(t => t && !['Thời gian', 'Cung chiêm tinh'].includes(t)),
      kw: c.kw_core ? [c.kw_core] : (c.keywords || []),
      sections,
      quote: c.caption && c.group === 'symbol' ? c.caption : ''
    };
  }

  const API = { tarot, lenormand, tealeaf, esc };
  // Bảng chi tiết đầy đủ; extraSecs (tuỳ chọn) chèn lên đầu danh sách mục
  API.html = function (deckId, d, entry, tab, extraSecs) {
    const t = API[deckId](d, entry.card, entry.rev, entry);
    const secs = (extraSecs || []).concat(t.sections);
    const cur = secs.some(s => s.id === tab) ? tab : secs[0].id;
    return {
      tab: cur,
      html:
        (entry.pos ? `<p class="ft-pos">${esc(entry.pos)}</p>` : '') +
        `<h2 class="ft-title">${esc(entry.card.name_en)}</h2>` +
        `<p class="ft-sub">${esc(t.sub)}${entry.rev ? '<span class="rev">Ngược</span>' : ''}</p>` +
        (t.tags && t.tags.length ? `<p class="ft-tags">${t.tags.map(x => `<span>${esc(x)}</span>`).join('')}</p>` : '') +
        (t.kw.length ? `<p class="ft-kw">${t.kw.map(esc).join(' · ')}</p>` : '') +
        (secs.length > 1
          ? `<div class="ft-tabs">${secs.map(s => `<button type="button" data-tab="${s.id}" class="${s.id === cur ? 'active' : ''}">${esc(s.label)}${s.count ? `<i>${s.count}</i>` : ''}</button>`).join('')}</div>`
          : '<div class="ft-rule"></div>') +
        secs.map(s => `<section class="ft-sec${s.id === cur ? ' show' : ''}" data-sec="${s.id}">${s.html}</section>`).join('') +
        (t.quote ? `<p class="ft-quote">“${esc(t.quote)}”</p>` : '')
    };
  };
  return API;
})();
