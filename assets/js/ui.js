/* ViMuse prototype — tiện ích UI dùng chung: icon, logo, popover, dialog, toast */
(function () {
  'use strict';
  var VM = window.VM;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return Number(n).toLocaleString('vi-VN'); }
  function chars(s) { return Array.from(s || '').length; }
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  function fmtDate(ts) {
    var d = new Date(ts);
    var diff = Date.now() - ts;
    if (diff < 60 * 1000) return 'Vừa xong';
    if (diff < 3600 * 1000) return Math.round(diff / 60000) + ' phút trước';
    if (diff < 24 * 3600 * 1000) return Math.round(diff / 3600000) + ' giờ trước';
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  /* ---------- Icon (nét 1.8, round) ---------- */
  var P = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    wave: '<path d="M2 12h2M6 8v8M10 5v14M14 8v8M18 10v4M22 12h0"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    voices: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5"/><path d="M16.5 7.5a4 4 0 0 1 0 5M19 5a7.5 7.5 0 0 1 0 10"/>',
    jobs: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h2"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c.7-3 3-4.7 6-4.7s5.3 1.7 6 4.7"/><circle cx="17" cy="9" r="2.4"/><path d="M17 14.3c2 .2 3.4 1.6 4 3.7"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    menu: '<path d="M4 7h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" stroke="none"/>',
    pauseFill: '<rect x="6.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" stroke="none"/>',
    pause: '<path d="M9 6v12M15 6v12"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/>',
    clip: '<path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"/>',
    chevron: '<path d="M7 10l5 5 5-5"/>',
    chevronRight: '<path d="M10 7l5 5-5 5"/>',
    smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2c1.6 2 5.4 2 7 0M9 9.7h.01M15 9.7h.01"/>',
    wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7L19 16Z"/>',
    film: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M8 4.5v15M16 4.5v15M3.5 9.5H8M3.5 14.5H8M16 9.5h4.5M16 14.5h4.5"/>',
    bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6L13 3Z"/>',
    file: '<path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
    upload: '<path d="M12 16V4M7 8.5l5-5 5 5M5 20h14"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5Z"/>',
    text: '<path d="M5 6h14M5 12h14M5 18h9"/>',
    users2: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M2.5 19c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5M10.5 19c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    alert: '<path d="M12 4l9 16H3l9-16Z"/><path d="M12 10v4M12 17h.01"/>',
    send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
    eyeOff: '<path d="M10.58 10.58a2 2 0 0 0 2.83 2.83"/><path d="M9.88 5.09A10.94 10.94 0 0 1 12 4.9c6.5 0 9.5 7.1 9.5 7.1a15.7 15.7 0 0 1-3.06 3.8M6.61 6.61A15.7 15.7 0 0 0 2.5 12s3.5 7.1 9.5 7.1a10.94 10.94 0 0 0 5.39-1.41M3 3l18 18"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  }

  /* ---------- Logo ViMuse (giữ nguyên SVG gốc) ---------- */
  var MARK = '<svg class="brand-mark" viewBox="0 0 44 36" fill="none" stroke-linecap="round" aria-hidden="true">' +
    '<path class="m1" d="M3 17v5M9 12v14" stroke="#9e5bff" stroke-width="4"/>' +
    '<path class="m2" d="M16 28c2-6 3-20 7-20s5 22 9 20 3-13 5-14" stroke="#7b3dff" stroke-width="7"/>' +
    '<path class="m3" d="M23 8c4 0 5 22 9 20s3-13 5-14" stroke="#2563ff" stroke-width="7"/>' +
    '<path class="m4" d="M32 28c3-2 3-13 5-14M41 17v6" stroke="#00cce8" stroke-width="4"/></svg>';
  function brand(href, cls) {
    return '<a class="brand ' + (cls || '') + '" href="' + (href || '#/') + '" aria-label="ViMuse — Trang chủ">' + MARK +
      '<span class="brand-word">ViMuse<span class="brand-dot">.</span></span></a>';
  }
  function spinnerMark() { return '<span class="mark-spinner" aria-hidden="true">' + MARK + '</span>'; }

  function avatar(v, size) {
    return '<span class="avatar"' + (size ? ' style="--av:' + size + 'px"' : '') + ' aria-hidden="true">' + esc(v.initials) + '</span>';
  }

  /* ---------- Toast ---------- */
  function toast(msg, kind) {
    var root = document.getElementById('toast-root');
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = icon(kind === 'danger' ? 'alert' : kind === 'ok' ? 'check' : 'info') + '<span>' + esc(msg) + '</span>';
    root.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('in'); });
    setTimeout(function () { el.classList.remove('in'); setTimeout(function () { el.remove(); }, 300); }, 3200);
  }

  /* ---------- Focus trap ---------- */
  var FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function focusables(root) {
    return Array.prototype.filter.call(root.querySelectorAll(FOCUSABLE), function (el) {
      return el.offsetWidth || el.offsetHeight || el.getClientRects().length;
    });
  }
  function trapFocus(root, e) {
    if (e.key !== 'Tab') return;
    var f = focusables(root);
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Popover / menu kính ----------
     items: [{ value, label, sub, html, selected, locked, lockText, header }]
     opts: { title, onSelect(value), width, footer } */
  var openPop = null;
  function closePopover(returnFocus) {
    if (!openPop) return;
    var p = openPop; openPop = null;
    p.anchor.setAttribute('aria-expanded', 'false');
    p.el.classList.remove('in');
    document.removeEventListener('mousedown', p.outside, true);
    document.removeEventListener('keydown', p.key, true);
    window.removeEventListener('resize', p.reflow);
    setTimeout(function () { p.el.remove(); }, 160);
    if (returnFocus !== false) p.anchor.focus();
  }
  function popover(anchor, items, opts) {
    opts = opts || {};
    if (openPop && openPop.anchor === anchor) { closePopover(); return; }
    closePopover(false);
    var el = document.createElement('div');
    el.className = 'popover glass';
    el.setAttribute('role', 'menu');
    if (opts.width) el.style.width = opts.width + 'px';
    var html = opts.title ? '<div class="pop-title">' + esc(opts.title) + '</div>' : '';
    items.forEach(function (it, i) {
      if (it.header) { html += '<div class="pop-header">' + esc(it.header) + '</div>'; return; }
      html += '<button type="button" role="menuitemradio" aria-checked="' + (it.selected ? 'true' : 'false') + '" class="pop-item' +
        (it.selected ? ' is-selected' : '') + (it.locked ? ' is-locked' : '') + '" data-i="' + i + '"' +
        (it.locked ? ' aria-disabled="true" title="' + esc(it.lockText || 'Có ở Standard trở lên') + '"' : '') + '>' +
        (it.html || '') + '<span class="pop-label"><span>' + esc(it.label) + '</span>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span>' +
        (it.locked ? '<span class="pop-lock">' + icon('lock') + '<small>' + esc(it.lockText || 'Standard+') + '</small></span>' : (it.selected ? icon('check', 'pop-check') : '')) +
        '</button>';
    });
    if (opts.footer) html += '<div class="pop-footer">' + opts.footer + '</div>';
    el.innerHTML = html;
    document.getElementById('popover-root').appendChild(el);

    function reflow() {
      var r = anchor.getBoundingClientRect();
      var w = el.offsetWidth, h = el.offsetHeight;
      var vw = window.innerWidth, vh = window.innerHeight;
      var left = Math.min(Math.max(8, r.left), vw - w - 8);
      var top = r.bottom + 8;
      if (top + h > vh - 8) top = Math.max(8, r.top - h - 8);
      el.style.left = left + 'px';
      el.style.top = top + 'px';
    }
    reflow();
    requestAnimationFrame(function () { el.classList.add('in'); });
    anchor.setAttribute('aria-expanded', 'true');

    el.addEventListener('click', function (e) {
      var b = e.target.closest('.pop-item');
      if (!b) return;
      var it = items[+b.dataset.i];
      if (it.locked) { toast(it.lockText ? it.lockText : 'Tùy chọn này có ở Standard trở lên.'); return; }
      closePopover();
      if (opts.onSelect) opts.onSelect(it.value, it);
    });
    var outside = function (e) { if (!el.contains(e.target) && !anchor.contains(e.target)) closePopover(false); };
    var key = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePopover(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var f = Array.prototype.slice.call(el.querySelectorAll('.pop-item'));
        var i = f.indexOf(document.activeElement);
        e.preventDefault();
        i = e.key === 'ArrowDown' ? (i + 1) % f.length : (i - 1 + f.length) % f.length;
        f[i].focus();
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        var pop = openPop;
        closePopover(false);
        var order = focusables(document.body).filter(function (node) { return !pop.el.contains(node); });
        var index = order.indexOf(pop.anchor);
        var target = index < 0 ? pop.anchor : order[index + (e.shiftKey ? -1 : 1)];
        if (!target && order.length) target = e.shiftKey ? order[order.length - 1] : order[0];
        (target || pop.anchor).focus();
      }
    };
    document.addEventListener('mousedown', outside, true);
    document.addEventListener('keydown', key, true);
    window.addEventListener('resize', reflow);
    openPop = { el: el, anchor: anchor, outside: outside, key: key, reflow: reflow };
    var first = el.querySelector('.pop-item.is-selected') || el.querySelector('.pop-item');
    if (first) setTimeout(function () { first.focus(); }, 0);
  }

  /* ---------- Dialog (modal kính) ---------- */
  function dialog(opts) {
    var prev = document.activeElement;
    var wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = '<div class="modal-backdrop"></div><div class="modal glass ' + (opts.cls || '') + '" role="dialog" aria-modal="true" aria-labelledby="dlg-t">' +
      '<button class="icon-btn modal-x" type="button" aria-label="Đóng">' + icon('close') + '</button>' +
      '<h2 id="dlg-t" class="modal-title">' + esc(opts.title) + '</h2>' + (opts.body || '') + '</div>';
    document.body.appendChild(wrap);
    var modal = wrap.querySelector('.modal');
    requestAnimationFrame(function () { wrap.classList.add('in'); });
    function close() {
      wrap.classList.remove('in');
      document.removeEventListener('keydown', onKey, true);
      setTimeout(function () { wrap.remove(); }, 220);
      if (prev && prev.focus) prev.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      trapFocus(modal, e);
    }
    document.addEventListener('keydown', onKey, true);
    wrap.querySelector('.modal-backdrop').addEventListener('click', close);
    wrap.querySelector('.modal-x').addEventListener('click', close);
    if (opts.onMount) opts.onMount(modal, close);
    var f = modal.querySelector('[autofocus]') || focusables(modal)[1] || focusables(modal)[0];
    if (f) setTimeout(function () { f.focus(); }, 30);
    return { el: modal, close: close };
  }

  /* Xác nhận nguy hiểm: nhập tên để xác nhận */
  function dangerConfirm(o) {
    dialog({
      title: o.title,
      cls: 'modal-danger',
      body: '<p class="muted">' + esc(o.message) + '</p>' +
        '<label class="field"><span>Nhập <b>' + esc(o.confirmText) + '</b> để xác nhận</span>' +
        '<input class="input" type="text" autocomplete="off" autofocus></label>' +
        '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-x>Hủy</button>' +
        '<button type="button" class="btn btn-danger" data-ok disabled>' + esc(o.actionLabel) + '</button></div>',
      onMount: function (m, close) {
        var inp = m.querySelector('input'), ok = m.querySelector('[data-ok]');
        inp.addEventListener('input', function () { ok.disabled = inp.value.trim() !== o.confirmText; });
        m.querySelector('[data-x]').addEventListener('click', close);
        ok.addEventListener('click', function () { close(); o.onConfirm(); });
      }
    });
  }

  /* ---------- Vẽ ribbon mini (player) ---------- */
  function drawMiniRibbon(canvas, t, progress, level, seed) {
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var cy = h / 2, steps = Math.max(40, Math.round(w / 4));
    seed = seed || 0;
    var amp = (0.18 + 0.6 * (level || 0)) * h;
    for (var r = 0; r < 3; r++) {
      ctx.beginPath();
      for (var i = 0; i <= steps; i++) {
        var u = i / steps, x = u * w;
        var env = Math.pow(Math.sin(Math.PI * u), 1.4);
        var y = cy + Math.sin(u * Math.PI * (3 + r * 1.3) + t * (0.9 + r * 0.4) + seed + r * 2) * amp * env * (0.4 + 0.25 * r) *
          (0.7 + 0.3 * Math.sin(u * 17 + seed));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      // The purple-to-cyan ribbon is ViMuse's audio signature.
      // unslop-anything-ignore slop-gradient
      var g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(158,91,255,.0)');
      g.addColorStop(0.1, 'rgba(182,118,255,.9)');
      g.addColorStop(Math.max(0.11, Math.min(0.99, progress || 0)), r === 0 ? 'rgba(94,232,255,.95)' : 'rgba(120,150,255,.8)');
      g.addColorStop(Math.min(1, (progress || 0) + 0.001), 'rgba(255,255,255,.18)');
      g.addColorStop(1, 'rgba(255,255,255,.05)');
      ctx.strokeStyle = g;
      ctx.lineWidth = r === 0 ? 1.8 : 1;
      ctx.globalAlpha = r === 0 ? 1 : 0.6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* Tải tệp văn bản (local blob, không gửi đi đâu) */
  function downloadText(name, text, type) {
    var blob = new Blob([text], { type: type || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function storage(kind) {
    try { return kind === 'local' ? window.localStorage : window.sessionStorage; } catch (e) { return null; }
  }
  function sget(key, def) {
    try { var s = storage(); var v = s && s.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function sset(key, val) { try { var s = storage(); if (s) s.setItem(key, JSON.stringify(val)); } catch (e) { /* bỏ qua */ } }

  var THEME_KEY = 'vimuse.theme';
  function activeTheme() { return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'; }
  function themeAction(theme) { return theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'; }
  function themeGlyph(theme) { return theme === 'dark' ? 'sun' : 'moon'; }
  function themeIcon(theme) {
    var glyph = themeGlyph(theme), file = glyph === 'sun' ? 'sunny-day.png' : 'moon.png';
    return '<img class="theme-icon theme-icon-' + glyph + '" src="assets/icons/' + file + '" alt="">';
  }
  function syncThemeButtons() {
    var theme = activeTheme(), label = themeAction(theme);
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (button) {
      button.innerHTML = themeIcon(theme);
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    });
  }
  function setTheme(theme, persist) {
    theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    if (persist) { try { window.localStorage.setItem(THEME_KEY, theme); } catch (e) { /* bỏ qua */ } }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#F4F5FA' : '#05030B');
    syncThemeButtons();
  }
  function themeToggle(extraClass) {
    var theme = activeTheme(), label = themeAction(theme);
    return '<button type="button" class="icon-btn theme-toggle theme-toggle-icon' + (extraClass ? ' ' + extraClass : '') + '" data-theme-toggle aria-label="' + label + '" title="' + label + '">' +
      themeIcon(theme) + '</button>';
  }
  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-theme-toggle]')) setTheme(activeTheme() === 'dark' ? 'light' : 'dark', true);
  });
  window.addEventListener('storage', function (event) {
    if (event.key === THEME_KEY) setTheme(event.newValue, false);
  });

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  VM.ui = {
    esc: esc, fmt: fmt, chars: chars, fmtTime: fmtTime, fmtDate: fmtDate, icon: icon, brand: brand, MARK: MARK,
    spinnerMark: spinnerMark, avatar: avatar, toast: toast, popover: popover, closePopover: closePopover,
    dialog: dialog, dangerConfirm: dangerConfirm, trapFocus: trapFocus, focusables: focusables,
    drawMiniRibbon: drawMiniRibbon, downloadText: downloadText, sget: sget, sset: sset, reduced: reduced,
    themeToggle: themeToggle
  };
})();
