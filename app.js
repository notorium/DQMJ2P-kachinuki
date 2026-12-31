(function () {
  'use strict';
  var MONS = DATA.mons, DESC = DATA.desc;

  // ---- 定義 ----
  var LEVELS = {
    weak:   { label: '弱い', short: '弱', rank: -1 },
    none:   { label: '通常', short: '－', rank: 0 },
    half:   { label: '半減', short: '半', rank: 1 },
    null:   { label: '無効', short: '無', rank: 2 },
    absorb: { label: '吸収', short: '吸', rank: 3 },
    reflect:{ label: '反射', short: '反', rank: 3 }
  };
  var GROUPS = [
    ['呪文・ブレス', ['メラ', 'ギラ', 'ヒャド', 'バギ', 'イオ', 'デイン', 'ドルマ', 'ベタン', 'ザキ', '炎ブレス', '吹雪ブレス']],
    ['状態異常', ['毒', 'マヒ', '眠り', '混乱', 'マヌーサ', 'フール', 'ボミエ', 'ダウン']],
    ['妨害・弱体', ['ルカニ', 'マホトーン', 'マホトラ', 'マインド', 'ハック', '休み']],
    ['封印', ['息封じ', '斬撃封じ', '体技封じ', '踊り封じ']]
  ];
  var ALL_TARGETS = [].concat.apply([], GROUPS.map(function (g) { return g[1]; }));

  // ---- ユーティリティ ----
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function norm(s) { // カタカナ→ひらがな、全角英数→半角、空白除去
    return s.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); })
            .replace(/[Ａ-Ｚａ-ｚ０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); })
            .replace(/[\s・･\-－]/g, '').toLowerCase();
  }
  MONS.forEach(function (m) { m._k = norm(m.n); });
  var BY_KEY = {};
  MONS.forEach(function (m) { BY_KEY[m._k] = m; });

  function traitDesc(name) {
    if (DESC[name]) return DESC[name];
    var m = name.match(/^(.+)ブレイク$/);
    if (m) return '「' + m[1] + '」への相手の耐性を下げる';
    return '';
  }

  // 耐性を解決（強化段階 tier 以下で、最も上位の段階の記述を採用）
  function resolve(mon, tier) {
    var best = {};
    mon.rs.forEach(function (r) {
      if (r[2] > tier) return;
      if (!best[r[0]] || r[2] >= best[r[0]].t) best[r[0]] = { lv: r[1], t: r[2] };
    });
    var out = {};
    Object.keys(best).forEach(function (k) { out[k] = best[k].lv; });
    return out;
  }

  // ---- 状態 ----
  var state = { sel: [null, null, null], tier: 0 };
  var slots = [];

  function loadHash() {
    var p = new URLSearchParams(location.hash.replace(/^#/, ''));
    var names = (p.get('m') || '').split(',');
    names.slice(0, 3).forEach(function (n, i) { state.sel[i] = BY_KEY[norm(n)] || null; });
    var t = parseInt(p.get('t'), 10);
    state.tier = t === 1 || t === 2 ? t : 0;
  }
  function saveHash() {
    var names = state.sel.map(function (m) { return m ? m.n : ''; });
    while (names.length && !names[names.length - 1]) names.pop();
    var p = new URLSearchParams();
    if (names.length) p.set('m', names.join(','));
    if (state.tier) p.set('t', state.tier);
    var h = p.toString();
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  }

  // ---- 入力スロット ----
  function buildSlot(root, i) {
    var input = el('input');
    input.type = 'text';
    input.placeholder = (i + 1) + '体目の名前（例: スライム）';
    input.setAttribute('aria-label', (i + 1) + '体目のモンスター名');
    input.autocomplete = 'off';
    var x = el('button', 'x', '×'); x.type = 'button'; x.title = 'クリア'; x.setAttribute('aria-label', (i + 1) + '体目をクリア');
    var ul = el('ul'); ul.hidden = true;
    var err = el('div', 'err'); err.hidden = true;
    root.append(input, x, ul, err);
    var items = [], cur = -1;

    function close() { ul.hidden = true; cur = -1; }
    function choose(m) {
      state.sel[i] = m; input.value = m.n; err.hidden = true; close(); render(); saveHash();
    }
    function suggest() {
      var q = norm(input.value);
      ul.textContent = ''; items = []; cur = -1;
      if (!q) { close(); return; }
      var hits = MONS.filter(function (m) { return m._k.indexOf(q) === 0; })
        .concat(MONS.filter(function (m) { return m._k.indexOf(q) > 0; })).slice(0, 8);
      hits.forEach(function (m) {
        var li = el('li'); li.append(el('span', null, m.n), el('small', null, m.r + ' / ' + m.f));
        li.addEventListener('mousedown', function (e) { e.preventDefault(); choose(m); });
        ul.append(li); items.push({ li: li, m: m });
      });
      ul.hidden = !hits.length;
    }
    function commit() {
      var q = norm(input.value);
      if (!q) { state.sel[i] = null; err.hidden = true; render(); saveHash(); return; }
      var m = BY_KEY[q];
      if (!m) {
        var h = MONS.filter(function (x) { return x._k.indexOf(q) === 0; });
        if (h.length === 1) m = h[0];
      }
      if (m) { choose(m); }
      else { state.sel[i] = null; err.textContent = '「' + input.value + '」は見つかりません'; err.hidden = false; render(); saveHash(); }
    }
    input.addEventListener('input', suggest);
    input.addEventListener('focus', suggest);
    input.addEventListener('blur', function () { close(); commit(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!items.length) return;
        e.preventDefault();
        cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (it, k) { it.li.classList.toggle('on', k === cur); });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (cur >= 0) choose(items[cur].m); else if (items.length) choose(items[0].m); else commit();
      } else if (e.key === 'Escape') { close(); }
    });
    x.addEventListener('click', function () {
      input.value = ''; state.sel[i] = null; err.hidden = true; close(); render(); saveHash(); input.focus();
    });
    return { input: input, err: err };
  }

  // ---- 描画 ----
  function levelRow(cls, text) {
    var r = el('div', 'lv');
    r.append(el('b', cls, LEVELS[cls].label), el('span', null, text));
    return r;
  }

  function card(m, res) {
    var c = el('div', 'card');
    c.append(el('h3', null, m.n));
    c.append(el('div', 'meta', 'ランク' + m.r + ' / ' + m.f));

    c.append(el('h4', null, '特性'));
    var tags = el('div', 'tags');
    var shown = m.tr.filter(function (t) { return t[1] <= state.tier; });
    if (!shown.length) tags.append(el('span', 'none', 'なし'));
    shown.forEach(function (t) {
      var s = el('span', 'tag' + (t[1] ? ' t' + t[1] : ''), t[0]);
      var d = traitDesc(t[0]);
      if (d) s.title = d;
      if (t[1]) s.append(el('i', null, t[1] === 1 ? '強' : '最強'));
      tags.append(s);
    });
    c.append(tags);

    c.append(el('h4', null, '耐性'));
    var any = false;
    ['weak', 'half', 'null', 'absorb', 'reflect'].forEach(function (lv) {
      var ts = ALL_TARGETS.filter(function (t) { return res[t] === lv; });
      Object.keys(res).forEach(function (t) { if (res[t] === lv && ts.indexOf(t) < 0) ts.push(t); });
      if (ts.length) { any = true; c.append(levelRow(lv, ts.join('・'))); }
    });
    if (!any) c.append(el('div', 'none', '特別な耐性・弱点なし'));
    return c;
  }

  function names(list) { return list.map(function (m) { return m.n; }).join('・'); }

  function summary(sel, resList) {
    var weak = [], danger = [], open = [];
    ALL_TARGETS.forEach(function (t) {
      var w = [], d = [], pass = true;
      sel.forEach(function (m, k) {
        var lv = resList[k][t] || 'none';
        if (lv === 'weak') w.push(m.n);
        if (lv === 'null' || lv === 'absorb' || lv === 'reflect') d.push(m.n + '(' + LEVELS[lv].label + ')');
        if (lv !== 'none' && lv !== 'weak') pass = false;
      });
      if (w.length) weak.push(t + (sel.length > 1 ? '[' + w.join('・') + ']' : ''));
      if (d.length) danger.push(t + (sel.length > 1 ? '[' + d.join('・') + ']' : ''));
      if (pass && sel.length > 1) open.push(t);
    });
    var box = el('div', 'sumbox');
    function sbox(title, cls, arr, emptyText) {
      var c = el('div', 'card');
      var h = el('h3', null, title); c.append(h);
      c.append(el('p', arr.length ? null : 'none', arr.length ? arr.join('、') : emptyText));
      return c;
    }
    box.append(sbox('弱点を突ける', 'weak', weak, 'なし'));
    box.append(sbox('無効・吸収・反射に注意', 'null', danger, 'なし'));
    if (sel.length > 1) box.append(sbox('全員に通る（半減以上なし）', 'none', open, 'なし'));
    return box;
  }

  function matrix(sel, resList) {
    var wrap = el('div', 'tablewrap');
    var tb = el('table');
    var thead = el('thead'), hr = el('tr');
    hr.append(el('th', null, '耐性'));
    sel.forEach(function (m) { hr.append(el('th', null, m.n)); });
    thead.append(hr); tb.append(thead);
    var body = el('tbody');
    GROUPS.forEach(function (g) {
      var gr = el('tr', 'grp'); var gc = el('td', null, g[0]); gc.colSpan = sel.length + 1; gr.append(gc); body.append(gr);
      g[1].forEach(function (t) {
        var tr = el('tr'); tr.append(el('td', null, t));
        sel.forEach(function (m, k) {
          var lv = resList[k][t] || 'none';
          var td = el('td', 'c ' + lv, LEVELS[lv].short);
          td.title = m.n + ': ' + t + ' ' + LEVELS[lv].label;
          td.setAttribute('aria-label', m.n + ' ' + t + ' ' + LEVELS[lv].label);
          tr.append(td);
        });
        body.append(tr);
      });
    });
    tb.append(body); wrap.append(tb);
    return wrap;
  }

  function render() {
    var out = document.getElementById('result');
    out.textContent = '';
    var sel = state.sel.filter(Boolean);
    if (!sel.length) {
      out.append(el('p', 'empty', 'モンスター名を入力してください（ひらがなでも検索できます）'));
      return;
    }
    var resList = sel.map(function (m) { return resolve(m, state.tier); });

    out.append(el('h2', null, '個別'));
    var cards = el('div', 'cards');
    sel.forEach(function (m, k) { cards.append(card(m, resList[k])); });
    out.append(cards);

    out.append(el('h2', null, 'まとめ'));
    out.append(summary(sel, resList));

    out.append(el('h2', null, '耐性一覧表'));
    out.append(matrix(sel, resList));
    out.append(el('p', 'legend', '弱＝弱い / －＝通常 / 半＝半減 / 無＝無効 / 吸＝吸収 / 反＝反射'));
  }

  // ---- 初期化 ----
  loadHash();
  document.querySelectorAll('.slot').forEach(function (root, i) {
    var s = buildSlot(root, i);
    if (state.sel[i]) s.input.value = state.sel[i].n;
    slots.push(s);
  });
  document.querySelectorAll('input[name=tier]').forEach(function (r) {
    r.checked = (+r.value === state.tier);
    r.addEventListener('change', function () { state.tier = +r.value; render(); saveHash(); });
  });
  document.getElementById('clear').addEventListener('click', function () {
    state.sel = [null, null, null];
    slots.forEach(function (s) { s.input.value = ''; s.err.hidden = true; });
    render(); saveHash();
  });
  render();
})();
