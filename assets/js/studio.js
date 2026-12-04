/* ViMuse prototype — Studio shell và các trang */
(function () {
  'use strict';
  var VM = window.VM, D = VM.data, ui = VM.ui, icon = ui.icon, esc = ui.esc, S = VM.state;

  var PAGES = {
    overview: { title: 'Tổng quan', icon: 'grid', group: null, render: pOverview },
    tts: { title: 'Tạo giọng nói', icon: 'wave', group: 'Sáng tạo', render: pTts, mount: mTts, ribbon: true },
    stt: { title: 'Chép lời âm thanh', icon: 'mic', group: 'Sáng tạo', render: pStt, mount: mStt, ribbon: true },
    voices: { title: 'Thư viện giọng', icon: 'voices', group: 'Sáng tạo', render: pVoices, mount: mVoices },
    jobs: { title: 'Lịch sử tác vụ', icon: 'jobs', group: 'Sáng tạo', render: pJobs, mount: mJobs },
    'api-keys': { title: 'API keys', icon: 'code', group: 'Workspace', render: pKeys, mount: mKeys },
    billing: { title: 'Gói dịch vụ & credit', icon: 'wallet', group: 'Workspace', render: pBilling, mount: mBilling },
    members: { title: 'Thành viên', icon: 'users', group: 'Workspace', render: pMembers, mount: mMembers }
  };
  var ORDER = ['overview', 'tts', 'stt', 'voices', 'jobs', 'api-keys', 'billing', 'members'];

  var shell = null, content = null, page = null, held = 0, creditsLoaded = false, focusPageAfterNav = false;
  var TTS_MAX = 5000;
  var job = null;          // tác vụ đang chạy trên trang TTS/STT
  var sticky = null;

  function ws() { return D.WORKSPACES.filter(function (w) { return w.id === S.workspace; })[0]; }
  function $(sel) { return shell.querySelector(sel); }

  /* ======================= SHELL ======================= */
  function navHTML() {
    var html = '', group = undefined;
    ORDER.forEach(function (id) {
      var p = PAGES[id];
      if (p.group !== group) { group = p.group; if (group) html += '<div class="snav-group">' + group + '</div>'; }
      html += '<a href="#/app/' + id + '" data-nav="' + id + '">' + icon(p.icon) + '<span>' + p.title + '</span></a>';
    });
    return html;
  }
  function shellHTML() {
    return '<div class="studio" id="studio">' +
      '<aside class="sidebar scroll" id="sidebar" aria-label="Điều hướng Studio">' + ui.brand('#/') +
        '<button type="button" class="ws-switch" data-ws aria-haspopup="menu" aria-expanded="false"></button>' +
        '<nav class="snav" aria-label="Studio">' + navHTML() + '</nav>' +
      '</aside>' +
      '<div class="drawer-scrim" data-drawer-close></div>' +
      '<div class="s-main" id="s-main">' +
        '<header class="topbar" id="topbar">' +
          '<button type="button" class="icon-btn menu-btn" data-drawer aria-label="Mở menu" aria-controls="sidebar" aria-expanded="false">' + icon('menu') + '</button>' +
          '<div class="crumbs"><span class="ws-crumb"></span><span class="sep">/</span><b id="crumb-page"></b></div>' +
          '<div class="top-right">' + ui.themeToggle() + '<a class="credit-pill" href="#/app/billing" id="credit-pill" aria-live="polite"><span class="sk skeleton-line"></span></a>' +
          '<button type="button" class="me-btn" data-me aria-haspopup="menu" aria-expanded="false" aria-label="Tài khoản"></button></div>' +
        '</header>' +
        '<div class="s-content scroll" id="s-content"></div>' +
      '</div>' +
      '<div class="sticky-player glass" id="sticky" aria-label="Trình phát"></div>' +
    '</div>';
  }

  function syncMe() {
    var c = VM.session.current() || { initials: '?', name: '', email: '' };
    var initials = c.initials || String(c.name || c.email || 'U').split(/\s+/).map(function (part) { return part.charAt(0); }).slice(0, 2).join('').toUpperCase();
    var profile = { initials: initials };
    var b = $('[data-me]'); b.innerHTML = ui.avatar(profile, 30); b.setAttribute('aria-label', c.name ? 'Hồ sơ: ' + c.name : 'Hồ sơ tài khoản');
    b.setAttribute('title', c.name || 'Hồ sơ tài khoản');
  }
  function syncWs() {
    var w = ws();
    $('[data-ws]').innerHTML = '<span class="ws-av">' + esc(w.initials) + '</span><span class="ws-name">' + esc(w.name) + '<small>Workspace · Standard</small></span>' + icon('chevron');
    $('.ws-crumb').textContent = w.name;
  }
  function syncCredits(flash) {
    if (!shell || !creditsLoaded) return;
    var pill = $('#credit-pill');
    pill.innerHTML = '<b>' + ui.fmt(S.credits) + '</b><span class="lbl">credit</span>';
    pill.setAttribute('aria-label', 'Số dư: ' + ui.fmt(S.credits) + ' credit');
    if (flash) { pill.classList.remove('flash'); void pill.offsetWidth; pill.classList.add('flash'); }
  }
  function changeCredits(delta) { S.credits += delta; syncCredits(true); var b = shell && shell.querySelector('[data-buckets]'); if (b) b.innerHTML = bucketsHTML(); }

  function buildShell(container) {
    container.innerHTML = shellHTML();
    shell = container.querySelector('#studio');
    content = shell.querySelector('#s-content');
    sticky = shell.querySelector('#sticky');
    syncWs(); syncMe();
    if (!creditsLoaded) setTimeout(function () { creditsLoaded = true; if (shell) syncCredits(); }, 700); else syncCredits();

    shell.addEventListener('click', onShellClick);
    content.addEventListener('scroll', function () { $('#topbar').classList.toggle('scrolled', content.scrollTop > 4); }, { passive: true });
    shell.addEventListener('keydown', function (e) {
      if (!shell.classList.contains('drawer-open')) return;
      if (e.key === 'Escape') { setDrawer(false); return; }
      ui.trapFocus($('#sidebar'), e);
    });
  }

  function setDrawer(open) {
    shell.classList.toggle('drawer-open', open);
    var btn = $('[data-drawer]');
    btn.setAttribute('aria-expanded', open);
    var main = $('#s-main');
    if (open) { main.setAttribute('inert', ''); setTimeout(function () { var a = $('.snav a[aria-current="page"]') || $('.snav a'); a.focus(); }, 50); }
    else { main.removeAttribute('inert'); if (window.innerWidth <= 900) btn.focus(); }
  }

  function onShellClick(e) {
    var t;
    if (e.target.closest('[data-drawer]')) { setDrawer(true); return; }
    if (e.target.closest('[data-drawer-close]')) { setDrawer(false); return; }
    var navLink = e.target.closest('.snav a');
    if (navLink) {
      focusPageAfterNav = !!(page && navLink.dataset.nav !== page.id);
      if (shell.classList.contains('drawer-open')) setDrawer(false);
    }
    if ((t = e.target.closest('[data-ws]'))) {
      ui.popover(t, D.WORKSPACES.map(function (w) {
        return { value: w.id, label: w.name, html: '<span class="ws-av">' + esc(w.initials) + '</span>', selected: w.id === S.workspace };
      }).concat([{ value: '_new', label: 'Tạo workspace mới', html: '<span class="ws-av" style="background:rgba(255,255,255,.08)">' + icon('plus') + '</span>' }]), {
        title: 'Workspace', width: 260,
        onSelect: function (v) {
          if (v === '_new') { ui.toast('Prototype: tạo workspace chưa có.'); return; }
          S.workspace = v; syncWs(); ui.toast('Đã chuyển sang workspace ' + ws().name + '.', 'ok');
        }
      });
      return;
    }
    if ((t = e.target.closest('[data-me]'))) {
      ui.popover(t, [
        { value: 'profile', label: 'Hồ sơ thanh toán', html: icon('wallet') },
        { value: 'home', label: 'Về trang chủ', html: icon('globe') },
        { value: 'logout', label: 'Đăng xuất', html: icon('logout') }
      ], {
        title: (VM.session.current() || {}).email || '', width: 240,
        onSelect: function (v) {
          if (v === 'logout') { VM.session.logout(); ui.toast('Đã đăng xuất.'); location.hash = '#/'; }
          else if (v === 'home') location.hash = '#/';
          else location.hash = '#/app/billing';
        }
      });
      return;
    }
    if (page && page.onClick) page.onClick(e);
  }

  /* ======================= MOUNT ======================= */
  function mount(container, id) {
    if (!PAGES[id]) id = 'overview';
    if (!shell || !document.contains(shell)) buildShell(container);
    var fromStudioNav = focusPageAfterNav || (document.activeElement && document.activeElement.matches && document.activeElement.matches('.snav a'));
    focusPageAfterNav = false;
    if (page && page.unmount) page.unmount();
    VM.audio.stop(true);
    hideSticky();
    var P = PAGES[id];
    page = { id: id };
    VM.stage.setMode(P.ribbon ? 'app-ribbon' : 'app');
    Array.prototype.forEach.call(shell.querySelectorAll('.snav a'), function (a) {
      if (a.dataset.nav === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $('#crumb-page').textContent = P.title;
    document.title = P.title + ' — ViMuse Studio';
    content.innerHTML = '<main class="page" id="main" tabindex="-1">' + P.render() + '</main>';
    content.scrollTop = 0;
    P.mount(content.querySelector('#main'));
    if (fromStudioNav) content.querySelector('#main').focus({ preventScroll: true });
  }
  function unmount() {
    if (page && page.unmount) page.unmount();
    VM.audio.stop(true);
    hideSticky();
    shell = null; page = null;
  }

  /* ======================= COMPONENTS ======================= */
  function head(title, sub, right) {
    return '<div class="page-head"><div><h1 class="page-title">' + title + '</h1>' + (sub ? '<p class="page-sub">' + sub + '</p>' : '') + '</div>' + (right || '') + '</div>';
  }
  function statusPill(st) { var s = D.JOB_STATUS[st]; return '<span class="status ' + s.cls + '">' + s.label + '</span>'; }
  function svc(s) { return '<span class="svc">' + icon(s === 'TTS' ? 'wave' : 'mic') + (s === 'TTS' ? 'Tạo giọng nói' : 'Chép lời') + '</span>'; }

  function rplayer(id, dur) {
    return '<div class="rplayer"><button type="button" class="rplayer-btn" data-rplay="' + id + '" aria-label="Phát">' + icon('play') + '</button>' +
      '<canvas data-rrib="' + id + '" aria-hidden="true"></canvas><span class="rplayer-time" data-rtime="' + id + '">0:00 / ' + ui.fmtTime(dur) + '</span></div>';
  }
  function drawStaticRibbons(root) {
    Array.prototype.forEach.call(root.querySelectorAll('canvas[data-rrib]'), function (cv) { ui.drawMiniRibbon(cv, 0, 0, 0.08, cv.dataset.rrib.length); });
  }

  /* Phát một kết quả: cập nhật player trong trang + sticky player */
  function playResult(id, o) {
    if (VM.audio.isPlaying(id)) { VM.audio.stop(); return; }
    var t0 = performance.now();
    var seed = String(id).length + (o.seed || 0);
    function els() {
      return { cv: content.querySelectorAll('canvas[data-rrib="' + id + '"]'), tm: content.querySelectorAll('[data-rtime="' + id + '"]'), bt: shell.querySelectorAll('[data-rplay="' + id + '"]') };
    }
    showSticky(id, o.name, o.dur);
    VM.audio.play({
      id: id, text: o.text, lang: o.lang, pitch: o.pitch, duration: o.dur, seed: seed, speed: o.speed,
      onProgress: function (p, el, lv) {
        if (!shell) return;
        var e = els(), tt = (performance.now() - t0) / 600;
        Array.prototype.forEach.call(e.cv, function (cv) { ui.drawMiniRibbon(cv, tt, p, lv, seed); });
        var sc = sticky.querySelector('canvas'); if (sc) ui.drawMiniRibbon(sc, tt, p, lv, seed);
        Array.prototype.forEach.call(e.tm, function (n) { n.textContent = ui.fmtTime(el) + ' / ' + ui.fmtTime(o.dur); });
        var st = sticky.querySelector('.rplayer-time'); if (st) st.textContent = ui.fmtTime(el) + ' / ' + ui.fmtTime(o.dur);
      },
      onStop: function () {
        if (!shell) return;
        var e = els();
        Array.prototype.forEach.call(e.bt, function (b) { b.innerHTML = icon('play'); b.setAttribute('aria-label', 'Phát'); });
        Array.prototype.forEach.call(e.cv, function (cv) { ui.drawMiniRibbon(cv, 0, 0, 0.08, seed); });
        hideSticky();
      }
    });
    Array.prototype.forEach.call(els().bt, function (b) { b.innerHTML = icon('pauseFill'); b.setAttribute('aria-label', 'Dừng'); });
  }

  var stickyObs = null;
  function showSticky(id, name, dur) {
    sticky.innerHTML = '<span class="sp-name">' + esc(name) + '</span>' + rplayer(id, dur) +
      '<button type="button" class="icon-btn" data-sticky-close aria-label="Dừng và đóng trình phát">' + icon('close') + '</button>';
    sticky.querySelector('[data-rplay]').innerHTML = icon('pauseFill');
    sticky.querySelector('[data-sticky-close]').addEventListener('click', function () { VM.audio.stop(); });
    if (stickyObs) stickyObs.disconnect();
    var card = content.querySelector('[data-result="' + id + '"]');
    if (!card || !('IntersectionObserver' in window)) { sticky.classList.add('show'); return; }
    stickyObs = new IntersectionObserver(function (en) { sticky.classList.toggle('show', !en[0].isIntersecting && VM.audio.isPlaying(id)); }, { root: content, threshold: 0.2 });
    stickyObs.observe(card);
  }
  function hideSticky() { if (!sticky) return; sticky.classList.remove('show'); if (stickyObs) { stickyObs.disconnect(); stickyObs = null; } }

  function voiceChipLabel(v) { return '<span>' + esc(v.name) + ' · ' + v.lang + '</span>' + icon('chevron', 'chev'); }
  function voicePopoverItems(selected) {
    var items = [];
    [['vi', 'Tiếng Việt'], ['en', 'English']].forEach(function (l) {
      items.push({ header: l[1] });
      D.VOICES.filter(function (v) { return v.lang === l[0]; }).forEach(function (v) {
        items.push({ value: v.id, label: v.name, sub: v.regionLabel + ' · ' + D.TIERS[v.tier].label, selected: v.id === selected });
      });
    });
    return items;
  }
  function tierItems(selected) {
    return ['FAST', 'STANDARD', 'PREMIUM'].map(function (id) {
      var t = D.TIERS[id];
      return { value: id, label: t.label, sub: t.rate + ' credit / ký tự · ' + t.desc, selected: id === selected };
    });
  }

  function fitDropdownWidth(button, labels, kind) {
    if (!button || !labels.length) return;
    var canvas = fitDropdownWidth.canvas || (fitDropdownWidth.canvas = document.createElement('canvas'));
    var context = canvas.getContext('2d');
    context.font = getComputedStyle(button).font;
    var textWidth = Math.max.apply(null, labels.map(function (label) { return context.measureText(String(label)).width; }));
    var width;
    if (kind === 'tier') {
      width = textWidth + 16 + 6 + 13;
    } else {
      var suffixWidth = button.classList.contains('is-locked') ? 13 : 10;
      width = textWidth + 24 + 7 + suffixWidth;
    }
    button.style.width = Math.ceil(width) + 'px';
  }

  function fitTtsDropdowns(root) {
    var settings = root.querySelector('#tts-settings');
    var labelsByKey = {
      voice: D.VOICES.map(function (voice) { return voice.name + ' · ' + voice.lang; }),
      emotion: D.EMOTIONS.map(function (emotion) { return emotion.label; }),
      style: D.STYLES.map(function (style) { return style.label; }),
      speed: D.SPEEDS.map(function (speed) { return speed + '×'; }),
      format: D.FORMATS.slice()
    };
    Object.keys(labelsByKey).forEach(function (key) {
      fitDropdownWidth(settings.querySelector('[data-tts="' + key + '"]'), labelsByKey[key]);
    });
    var tierLabels = Object.keys(D.TIERS).map(function (key) { return D.TIERS[key].label; });
    fitDropdownWidth(root.querySelector('[data-tts="tier"]'), tierLabels, 'tier');
  }

  /* ======================= TỔNG QUAN ======================= */
  function bucketsHTML() {
    var topup = 3000, monthly = Math.max(0, S.credits - topup);
    return [
      { l: 'Credit gói tháng', v: monthly, max: 10000, f: ['Làm mới', '01/12/2026'] },
      { l: 'Credit nạp thêm', v: topup, max: 3000, f: ['Không hết hạn', ''] },
      { l: 'Đang tạm giữ', v: held, max: Math.max(held, 1000), f: ['Cho tác vụ đang chạy', ''] }
    ].map(function (b) {
      return '<div class="bucket"><small>' + b.l + '</small><b>' + ui.fmt(b.v) + '</b><div class="bar"><i style="width:' + Math.min(100, Math.round(b.v / b.max * 100)) + '%"></i></div>' +
        '<div class="foot"><span>' + b.f[0] + '</span><span>' + b.f[1] + '</span></div></div>';
    }).join('');
  }
  function ledgerTable() {
    return '<div class="table-card"><div class="table-scroll"><table class="dt"><thead><tr><th>Thời gian</th><th>Mô tả</th><th>Nguồn</th><th class="num">Credit</th></tr></thead><tbody>' +
      D.LEDGER.map(function (r) {
        return '<tr><td>' + ui.fmtDate(r.at) + '</td><td class="t-main">' + esc(r.desc) + '</td><td>' + r.bucket + '</td><td class="num ' + (r.amount > 0 ? 'pos' : 'neg') + '">' + (r.amount > 0 ? '+' : '') + ui.fmt(r.amount) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function pOverview() {
    return '<section class="ov-hero"><h1 class="h1">Hôm nay, bạn muốn tạo điều gì?</h1></section>' +
      '<div class="quick"><a href="#/app/tts"><span class="gicon">' + icon('wave') + '</span><span><h3>Cho câu chữ một giọng nói.</h3><p>Tạo giọng nói từ kịch bản</p></span>' + icon('chevronRight', 'chevr') + '</a>' +
      '<a href="#/app/stt"><span class="gicon">' + icon('mic') + '</span><span><h3>Biến lời nói thành câu chữ.</h3><p>Chép lời tệp âm thanh</p></span>' + icon('chevronRight', 'chevr') + '</a></div>' +
      '<h2 class="section-title">Credit</h2><div class="buckets" data-buckets>' + bucketsHTML() + '</div>' +
      '<h2 class="section-title">Biến động credit gần đây <a class="link" href="#/app/billing" style="font-size:14px">Xem tất cả' + icon('arrow') + '</a></h2>' + ledgerTable();
  }

  /* ======================= TTS ======================= */
  function ttsCost() { return ui.chars(VM.audio.cleanText(S.tts.text)) * D.TIERS[S.tts.tier].rate; }
  function pTts() {
    return '<h1 class="sr-only">Tạo giọng nói</h1>' +
      '<section class="studio-composer glass" aria-label="Bản thu mới" style="margin-top:18px">' +
        '<div class="sc-head"><b>Bản thu mới</b><span id="tts-est" aria-live="polite"></span></div>' +
        '<label class="sr-only" for="tts-text">Kịch bản</label>' +
        '<textarea id="tts-text" class="sc-text scroll" placeholder="Dán hoặc gõ kịch bản của bạn. Dùng các thẻ bên dưới để chèn ngắt nghỉ và biểu cảm…">' + esc(S.tts.text) + '</textarea>' +
        '<div class="sc-count" id="tts-count"></div>' +
        '<div class="sc-dock">' +
          '<div class="chip-row" role="group" aria-label="Chèn thẻ"><span class="row-label">Chèn</span>' +
            D.TAGS.map(function (t) { return '<button type="button" class="chip" data-tag="' + esc(t.insert) + '" title="Chèn ' + esc(t.insert) + '"><span>' + t.label + '</span></button>'; }).join('') + '</div>' +
          '<div class="sc-actions"><div class="grow" id="tts-settings"></div>' +
            '<div class="end"><button type="button" class="tier-select" data-tts="tier" aria-haspopup="menu" aria-expanded="false"></button>' +
            '<button type="button" class="btn btn-primary pill-send" id="tts-send"></button></div></div>' +
        '</div>' +
      '</section>' +
      '<div id="tts-job" aria-live="polite"></div>' +
      '<div class="results" id="tts-results"></div>';
  }
  function settingsHTML() {
    var t = S.tts, tier = D.TIERS[t.tier];
    var emo = D.EMOTIONS.filter(function (e) { return e.id === t.emotion; })[0];
    var sty = D.STYLES.filter(function (e) { return e.id === t.style; })[0];
    function lockedChip(key, label, locked, active) {
      return '<button type="button" class="chip' + (locked ? ' is-locked' : '') + (active ? ' is-active' : '') + '" data-tts="' + key + '" aria-haspopup="menu" aria-expanded="false"' +
        (locked ? ' title="Có ở Standard trở lên"' : '') + '><span>' + label + '</span>' + (locked ? icon('lock', 'lock') : icon('chevron', 'chev')) + '</button>';
    }
    return '<button type="button" class="chip" data-tts="voice" aria-haspopup="menu" aria-expanded="false">' + voiceChipLabel(D.voice(t.voice)) + '</button>' +
      lockedChip('emotion', tier.caps.emotion && t.emotion !== 'default' ? emo.label : 'Cảm xúc', !tier.caps.emotion, tier.caps.emotion && t.emotion !== 'default') +
      lockedChip('style', tier.caps.style ? sty.label : 'Phong cách', !tier.caps.style, false) +
      '<button type="button" class="chip" data-tts="speed" aria-haspopup="menu" aria-expanded="false"><span>' + (t.speed % 1 ? String(t.speed) : t.speed.toFixed(1)) + '×</span>' + icon('chevron', 'chev') + '</button>' +
      '<button type="button" class="chip" data-tts="format" aria-haspopup="menu" aria-expanded="false"><span>' + t.format + '</span>' + icon('chevron', 'chev') + '</button>';
  }
  function syncTts(root) {
    var t = S.tts, n = ui.chars(t.text), cost = ttsCost(), tier = D.TIERS[t.tier];
    root.querySelector('#tts-settings').innerHTML = settingsHTML();
    root.querySelector('[data-tts="tier"]').innerHTML = '<span>' + tier.label + '</span>' + icon('chevron');
    fitTtsDropdowns(root);
    root.querySelector('#tts-est').innerHTML = 'Ước tính: <b style="color:var(--text);font-size:13px">' + ui.fmt(cost) + '</b> credit';
    var c = root.querySelector('#tts-count');
    c.textContent = ui.fmt(n) + ' / ' + ui.fmt(TTS_MAX);
    c.classList.toggle('over', n > TTS_MAX);
    root.querySelector('.studio-composer').classList.toggle('is-over', n > TTS_MAX);
    syncSendBtn(root);
  }
  function syncSendBtn(root) {
    var b = root.querySelector('#tts-send'), cost = ttsCost(), n = ui.chars(S.tts.text);
    if (job && job.kind === 'tts' && job.phase === 'submitting') {
      b.disabled = true; b.innerHTML = '<span class="spin"></span><span>Đang gửi…</span>'; return;
    }
    var busy = job && job.kind === 'tts' && (job.phase === 'queued' || job.phase === 'running');
    b.disabled = busy || !n || n > TTS_MAX || cost > S.credits;
    b.innerHTML = '<span>' + (busy ? 'Đang tạo…' : 'Tạo giọng nói') + '</span><span class="cost">' + ui.fmt(cost) + ' credits</span>';
    b.setAttribute('aria-label', 'Tạo giọng nói, ' + cost + ' credits');
    b.title = cost > S.credits ? 'Không đủ credit' : '';
  }
  function autosizeTts(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight + 2, window.innerHeight * 0.6) + 'px';
  }
  function resultsHTML() {
    if (!S.tts.results.length) return '';
    return '<h2 class="section-title" style="margin:6px 0 0">Bản thu gần đây</h2>' + S.tts.results.map(function (r, i) {
      var v = D.voice(r.voice);
      return '<article class="result' + (r.fresh ? ' is-new' : '') + '" data-result="' + r.id + '">' +
        '<div class="result-head">' + ui.avatar(v, 22) + '<b>' + esc(v.name) + '</b><span>· ' + D.TIERS[r.tier].label + ' · ' + r.format + ' · ' + ui.fmt(r.cost) + ' credit · ' + ui.fmtDate(r.at) + '</span></div>' +
        '<p class="result-text">' + esc(r.text) + '</p>' + rplayer(r.id, r.dur) +
        '<div class="reply-actions"><button type="button" class="btn btn-ghost btn-sm" data-rdl="' + r.id + '">' + icon('download') + 'Tải xuống</button>' +
        '<button type="button" class="btn btn-text" data-reuse="' + r.id + '">' + icon('refresh') + ' Dùng lại văn bản</button>' +
        '<small class="prototype-note">Prototype: chưa có tệp tải xuống.</small></div></article>';
    }).join('');
  }
  function mTts(root) {
    var ta = root.querySelector('#tts-text');
    var resEl = root.querySelector('#tts-results');
    function renderResults() { resEl.innerHTML = resultsHTML(); drawStaticRibbons(resEl); S.tts.results.forEach(function (r) { r.fresh = false; }); }
    syncTts(root); autosizeTts(ta); renderResults(); renderJob(root);
    if (S.tts.text) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }

    ta.addEventListener('input', function () { S.tts.text = ta.value; autosizeTts(ta); syncTts(root); });

    page.onClick = function (e) {
      var t;
      if ((t = e.target.closest('[data-tag]'))) { insertAt(ta, t.dataset.tag); return; }
      if ((t = e.target.closest('[data-tts]'))) {
        var k = t.dataset.tts, s = S.tts, tier = D.TIERS[s.tier];
        var done = function () { syncTts(root); };
        if (k === 'voice') ui.popover(t, voicePopoverItems(s.voice), { title: 'Giọng & ngôn ngữ', width: 300, onSelect: function (v) { s.voice = v; done(); } });
        if (k === 'emotion') ui.popover(t, D.EMOTIONS.map(function (em) { return { value: em.id, label: em.label, selected: em.id === s.emotion, locked: !tier.caps.emotion && em.id !== 'default', lockText: 'Standard+' }; }), { title: 'Cảm xúc', width: 240, footer: !tier.caps.emotion ? 'Có ở Standard trở lên.' : null, onSelect: function (v) { s.emotion = v; done(); } });
        if (k === 'style') ui.popover(t, D.STYLES.map(function (st) { return { value: st.id, label: st.label, selected: st.id === s.style, locked: !tier.caps.style, lockText: 'Standard+' }; }), { title: 'Phong cách', width: 240, footer: !tier.caps.style ? 'Có ở Standard trở lên.' : null, onSelect: function (v) { s.style = v; done(); } });
        if (k === 'speed') ui.popover(t, D.SPEEDS.map(function (sp) { return { value: sp, label: sp + '×', selected: sp === s.speed }; }), { title: 'Tốc độ', width: 180, onSelect: function (v) { s.speed = v; done(); } });
        if (k === 'format') ui.popover(t, D.FORMATS.map(function (f) { return { value: f, label: f, sub: f === 'WAV' ? 'Không nén, chất lượng gốc' : 'Nhẹ, dễ chia sẻ', selected: f === s.format }; }), { title: 'Định dạng', width: 240, onSelect: function (v) { s.format = v; done(); } });
        if (k === 'tier') ui.popover(t, tierItems(s.tier), { title: 'Tier chất lượng', width: 300, onSelect: function (v) {
          s.tier = v;
          if (!D.TIERS[v].caps.emotion && s.emotion !== 'default') { s.emotion = 'default'; ui.toast('Tier Fast không hỗ trợ cảm xúc — đã về Mặc định.'); }
          done();
        } });
        return;
      }
      if (e.target.closest('#tts-send')) { submitTts(root, renderResults); return; }
      if (e.target.closest('[data-cancel]')) { cancelJob(root); return; }
      if (e.target.closest('[data-retry-job]')) { job = null; renderJob(root); submitTts(root, renderResults); return; }
      if ((t = e.target.closest('[data-rplay]'))) {
        var r = S.tts.results.filter(function (x) { return x.id === t.dataset.rplay; })[0];
        if (r) { var v = D.voice(r.voice); playResult(r.id, { text: r.text, lang: v.lang, pitch: v.pitch, dur: r.dur, name: v.name + ' · ' + r.format, speed: r.speed }); }
        return;
      }
      if ((t = e.target.closest('[data-rdl]'))) { ui.toast('Prototype: có thể phát giọng hệ thống hoặc mô phỏng; hiện chưa có tệp tải xuống.'); return; }
      if ((t = e.target.closest('[data-reuse]'))) {
        var rr = S.tts.results.filter(function (x) { return x.id === t.dataset.reuse; })[0];
        S.tts.text = rr.text; ta.value = rr.text; autosizeTts(ta); syncTts(root); content.scrollTo({ top: 0, behavior: ui.reduced ? 'auto' : 'smooth' }); ta.focus();
      }
    };
    page.unmount = function () { /* job tiếp tục chạy nền; renderJob vẽ lại khi quay về */ };
  }
  function insertAt(ta, str) {
    var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
    var pre = v.slice(0, s), post = v.slice(e);
    var p1 = pre && !/\s$/.test(pre) ? ' ' : '', p2 = post && !/^\s/.test(post) ? ' ' : '';
    ta.value = pre + p1 + str + p2 + post;
    var pos = (pre + p1 + str + p2).length;
    ta.focus(); ta.setSelectionRange(pos, pos);
    ta.dispatchEvent(new Event('input'));
  }

  var jobTimers = [];
  function clearJobTimers() { jobTimers.forEach(clearTimeout); jobTimers = []; if (job && job.raf) cancelAnimationFrame(job.raf); }
  function later(fn, ms) { jobTimers.push(setTimeout(fn, ms)); }

  function submitTts(root, renderResults) {
    var s = S.tts, text = s.text.trim(), cost = ttsCost();
    if (!text) { ui.toast('Kịch bản đang trống.'); return; }
    if (cost > S.credits) { ui.toast('Không đủ credit cho bản thu này.', 'danger'); return; }
    var v = D.voice(s.voice);
    job = { kind: 'tts', phase: 'submitting', cost: cost, id: 'job_' + Math.random().toString(16).slice(2, 6), text: text, title: text.slice(0, 40) + (text.length > 40 ? '…' : '') + ' — ' + v.name, progress: 0, fail: /#lỗi|#loi/i.test(text) };
    var j = job;
    syncSendBtn(root); renderJob(root);
    later(function () {
      if (job !== j) return;
      held += cost; changeCredits(-cost);
      j.phase = 'queued';
      D.JOBS.unshift({ id: j.id, service: 'TTS', title: j.title, status: 'QUEUED', est: cost, used: 0, at: Date.now() });
      renderJobIfHere();
      later(function () {
        if (job !== j) return;
        j.phase = 'running'; setJobStatus(j.id, 'RUNNING'); renderJobIfHere();
        var start = performance.now(), dur = 2600 + Math.min(3000, text.length * 6);
        VM.stage.setSpeed(0.5);
        (function step(now) {
          if (job !== j) return;
          j.progress = Math.min(1, (now - start) / dur);
          var bar = shell && shell.querySelector('#job-bar');
          if (bar) { bar.style.width = Math.round(j.progress * 100) + '%'; shell.querySelector('#job-pct').textContent = Math.round(j.progress * 100) + '%'; }
          if (j.fail && j.progress > 0.55) return finish(false);
          if (j.progress >= 1) return finish(true);
          j.raf = requestAnimationFrame(step);
        })(performance.now());
      }, 900);
    }, 650);

    function finish(ok) {
      VM.stage.setSpeed(1);
      held -= cost;
      if (ok) {
        j.phase = 'done'; setJobStatus(j.id, 'DONE', cost);
        D.LEDGER.unshift({ at: Date.now(), desc: 'Tạo giọng nói · ' + j.id, amount: -cost, bucket: 'Gói tháng' });
        S.tts.results.unshift({ id: j.id, text: j.text, voice: s.voice, tier: s.tier, format: s.format, speed: s.speed, cost: cost, dur: VM.audio.estimate(j.text, s.speed), at: Date.now(), fresh: true });
        changeCredits(0);
        if (page && page.id === 'tts') { renderResults && renderResults(); ui.toast('Bản thu đã sẵn sàng.', 'ok'); }
        job = null;
      } else {
        j.phase = 'failed'; setJobStatus(j.id, 'FAILED');
        changeCredits(cost);
        D.LEDGER.unshift({ at: Date.now(), desc: 'Hoàn credit tạm giữ · ' + j.id + ' thất bại', amount: cost, bucket: 'Gói tháng' });
      }
      renderJobIfHere();
    }
    function renderJobIfHere() { if (shell && page && page.id === 'tts') { var r = content.querySelector('#main'); renderJob(r); syncSendBtn(r); } }
  }
  function setJobStatus(id, st, used) {
    D.JOBS.forEach(function (x) { if (x.id === id) { x.status = st; if (used != null) x.used = used; } });
  }
  function cancelJob(root) {
    if (!job) return;
    var j = job; job = null; clearJobTimers(); VM.stage.setSpeed(1);
    if (j.phase === 'queued' || j.phase === 'running') { held -= j.cost; changeCredits(j.cost); setJobStatus(j.id, 'CANCELED'); D.LEDGER.unshift({ at: Date.now(), desc: 'Hoàn credit tạm giữ · ' + j.id + ' đã hủy', amount: j.cost, bucket: 'Gói tháng' }); }
    renderJob(root); syncSendBtn(root);
    ui.toast('Đã hủy tác vụ và hoàn ' + ui.fmt(j.cost) + ' credit tạm giữ.', 'ok');
  }
  function renderJob(root) {
    var box = root.querySelector('#tts-job');
    if (!box) return;
    if (!job || job.kind !== 'tts' || job.phase === 'submitting') { box.innerHTML = ''; return; }
    var j = job;
    if (j.phase === 'failed') {
      box.innerHTML = '<div class="job-status glass is-failed" role="alert"><div class="job-status-row">' + statusPill('FAILED') +
        '<div class="grow"><div class="t">Không tạo được bản thu</div><div class="s">Đã hoàn ' + ui.fmt(j.cost) + ' credit tạm giữ. Văn bản của bạn vẫn còn nguyên.</div></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-retry-job>' + icon('refresh') + 'Thử lại</button></div></div>';
      return;
    }
    var running = j.phase === 'running';
    box.innerHTML = '<div class="job-status glass"><div class="job-status-row">' + statusPill(running ? 'RUNNING' : 'QUEUED') +
      '<div class="grow"><div class="t">' + (running ? 'Đang tạo giọng nói…' : 'Đang chờ trong hàng đợi…') + '</div>' +
      '<div class="s"><span class="mono">' + j.id + '</span> · tạm giữ ' + ui.fmt(j.cost) + ' credit' + (running ? ' · <span id="job-pct">' + Math.round(j.progress * 100) + '%</span>' : '') + '</div></div>' +
      '<button type="button" class="btn btn-text btn-cancel" data-cancel>Hủy &amp; hoàn credit tạm giữ</button></div>' +
      '<div class="indeterminate' + (running ? ' det' : '') + '"><i id="job-bar" style="' + (running ? 'width:' + Math.round(j.progress * 100) + '%' : '') + '"></i></div></div>';
  }

  /* ======================= STT ======================= */
  var sttFile = null, sttResult = null, sttJob = null;
  function sttCost() { return sttFile ? Math.ceil(sttFile.dur) * D.TIERS[S.stt.tier].rate : 0; }
  function pStt() {
    return '<h1 class="sr-only">Chép lời âm thanh</h1>' +
      '<section class="studio-composer glass" style="margin-top:18px" aria-label="Tệp âm thanh của bạn">' +
      '<div class="sc-head"><b>Tệp âm thanh của bạn</b><span>MP3, WAV, M4A · tối đa 60 phút</span></div>' +
      '<div id="stt-file"></div>' +
      '<div class="sc-dock" style="margin-top:10px"><div class="sc-actions"><div class="grow" id="stt-settings"></div>' +
      '<div class="end"><button type="button" class="tier-select" data-stt="tier" aria-haspopup="menu" aria-expanded="false"></button>' +
      '<button type="button" class="btn btn-primary pill-send" id="stt-send"></button></div></div></div></section>' +
      '<div id="stt-job" aria-live="polite"></div><div id="stt-result"></div>';
  }
  function sttFileHTML() {
    if (!sttFile) {
      return '<label class="dropzone" id="dropzone"><input type="file" accept="audio/*,.mp3,.wav,.m4a" class="sr-only" id="stt-input">' +
        '<span class="gicon">' + icon('clip') + '</span><b>Kéo thả tệp âm thanh hoặc chọn tệp</b><small>Tệp chỉ được đọc trong trình duyệt của bạn (prototype)</small></label>' +
        '<p style="text-align:center;margin:-2px 0 4px"><button type="button" class="btn btn-text" data-sample>' + icon('file') + ' Dùng tệp mẫu</button></p>';
    }
    return '<div class="filecard"><span class="gicon">' + icon('mic') + '</span><div class="meta"><b>' + esc(sttFile.name) + '</b>' +
      '<small>' + ui.fmtTime(sttFile.dur) + ' · ' + (sttFile.size / 1048576).toFixed(1) + ' MB</small><canvas data-rrib="stt-file" aria-hidden="true"></canvas></div>' +
      '<button type="button" class="icon-btn" data-remove-file aria-label="Bỏ tệp">' + icon('close') + '</button></div>';
  }
  function sttSettingsHTML() {
    var s = S.stt, tier = D.TIERS[s.tier];
    var langs = { vi: 'Tiếng Việt', en: 'English', auto: 'Tự nhận diện' };
    return '<button type="button" class="chip" data-stt="lang" aria-haspopup="menu" aria-expanded="false">' + icon('globe') + '<span>' + langs[s.lang] + '</span>' + icon('chevron', 'chev') + '</button>' +
      '<button type="button" class="chip" data-stt="punct" aria-pressed="' + s.punct + '">' + icon('text') + '<span>Dấu câu</span></button>' +
      '<button type="button" class="chip' + (tier.caps.diarize ? '' : ' is-locked') + '" data-stt="diarize" aria-pressed="' + (tier.caps.diarize && s.diarize) + '"' + (tier.caps.diarize ? '' : ' title="Có ở Premium"') + '>' +
      icon('users2') + '<span>Tách người nói</span>' + (tier.caps.diarize ? '' : icon('lock', 'lock')) + '</button>';
  }
  function syncStt(root) {
    root.querySelector('#stt-settings').innerHTML = sttSettingsHTML();
    root.querySelector('[data-stt="tier"]').innerHTML = '<span>' + D.TIERS[S.stt.tier].label + '</span>' + icon('chevron');
    var b = root.querySelector('#stt-send'), busy = !!sttJob;
    b.disabled = !sttFile || busy;
    b.innerHTML = '<span>' + (busy ? 'Đang chép lời…' : 'Chép lời') + '</span><span class="cost">~' + ui.fmt(sttCost()) + ' credits</span>';
  }
  function renderSttFile(root) {
    root.querySelector('#stt-file').innerHTML = sttFileHTML();
    var cv = root.querySelector('canvas[data-rrib="stt-file"]'); if (cv) ui.drawMiniRibbon(cv, 0, 1, 0.5, 4);
    var dz = root.querySelector('#dropzone');
    if (dz) {
      var inp = dz.querySelector('input');
      inp.addEventListener('change', function () { if (inp.files[0]) takeFile(inp.files[0], root); });
      ['dragenter', 'dragover'].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('drag'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { dz.addEventListener(ev, function () { dz.classList.remove('drag'); }); });
      dz.addEventListener('drop', function (e) { e.preventDefault(); var f = e.dataTransfer.files[0]; if (f) takeFile(f, root); });
    }
    syncStt(root);
  }
  function takeFile(f, root) {
    if (!/^audio\//.test(f.type) && !/\.(mp3|wav|m4a|ogg|flac)$/i.test(f.name)) { ui.toast('Tệp này không phải âm thanh.', 'danger'); return; }
    var url = URL.createObjectURL(f), a = new Audio();
    a.preload = 'metadata';
    var set = function (d) { sttFile = { name: f.name, size: f.size, dur: isFinite(d) && d > 0 ? d : 60 }; URL.revokeObjectURL(url); sttResult = null; renderSttFile(root); renderSttResult(root); };
    a.onloadedmetadata = function () { set(a.duration); };
    a.onerror = function () { set(60); };
    a.src = url;
  }
  var SAMPLE_SEGS = [
    { t: 0, spk: 'Người nói 1', text: 'Xin chào anh, cảm ơn anh đã dành thời gian cho buổi phỏng vấn hôm nay.' },
    { t: 6, spk: 'Người nói 2', text: 'Dạ không có gì, tôi rất vui được chia sẻ về trải nghiệm sử dụng sản phẩm.' },
    { t: 13, spk: 'Người nói 1', text: 'Anh có thể kể một chút về lần đầu tiên anh dùng tính năng tạo giọng nói không?' },
    { t: 20, spk: 'Người nói 2', text: 'Lần đầu tôi dùng để làm video giới thiệu cho cửa hàng. Giọng miền Nam nghe khá tự nhiên, tôi chỉ cần chèn thêm vài chỗ ngắt nghỉ.' },
    { t: 31, spk: 'Người nói 1', text: 'Vậy điều anh mong muốn cải thiện nhất là gì?' },
    { t: 35, spk: 'Người nói 2', text: 'Tôi mong có thêm nhiều giọng miền Trung và khả năng điều chỉnh cảm xúc chi tiết hơn.' }
  ];
  function srtTime(s) { var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = Math.floor(s % 60); return [h, m, x].map(function (n) { return String(n).padStart(2, '0'); }).join(':') + ',000'; }
  function renderSttResult(root) {
    var box = root.querySelector('#stt-result');
    if (!sttResult) { box.innerHTML = ''; return; }
    var diar = sttResult.diarize;
    box.innerHTML = '<section class="transcript glass" aria-label="Kết quả chép lời"><div class="transcript-head"><div><b style="font-size:16px">Kết quả chép lời</b>' +
      '<div class="muted" style="font-size:13px">' + esc(sttResult.name) + ' · ' + ui.fmt(sttResult.cost) + ' credit · ' + statusPill('DONE') + '</div></div>' +
      '<div class="reply-actions"><button type="button" class="btn btn-ghost btn-sm" data-stt-copy>' + icon('copy') + 'Sao chép</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-stt-dl="txt">' + icon('download') + '.txt</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-stt-dl="srt">' + icon('download') + '.srt</button></div></div>' +
      '<div class="transcript-body">' + SAMPLE_SEGS.map(function (s) {
        return '<div class="seg"><time>' + ui.fmtTime(s.t) + '</time><p>' + (diar ? '<span class="spk">' + s.spk + '</span>' : '') + esc(s.text) + '</p></div>';
      }).join('') + '</div></section>';
  }
  function mStt(root) {
    renderSttFile(root); renderSttResult(root);
    if (sttJob) renderSttJob(root);
    page.onClick = function (e) {
      var t;
      if (e.target.closest('[data-sample]')) { sttFile = { name: 'phong-van-mau.mp3', size: 2.4 * 1048576, dur: 134 }; sttResult = null; renderSttFile(root); renderSttResult(root); return; }
      if (e.target.closest('[data-remove-file]')) { sttFile = null; renderSttFile(root); return; }
      if ((t = e.target.closest('[data-stt]'))) {
        var k = t.dataset.stt, s = S.stt;
        if (k === 'lang') ui.popover(t, [{ value: 'vi', label: 'Tiếng Việt' }, { value: 'en', label: 'English' }, { value: 'auto', label: 'Tự nhận diện' }].map(function (x) { x.selected = x.value === s.lang; return x; }), { title: 'Ngôn ngữ', width: 220, onSelect: function (v) { s.lang = v; syncStt(root); } });
        if (k === 'punct') { s.punct = !s.punct; syncStt(root); }
        if (k === 'diarize') { if (!D.TIERS[s.tier].caps.diarize) { ui.toast('Tách người nói có ở tier Premium.'); return; } s.diarize = !s.diarize; syncStt(root); }
        if (k === 'tier') ui.popover(t, tierItems(s.tier), { title: 'Tier chất lượng', width: 300, onSelect: function (v) { s.tier = v; if (!D.TIERS[v].caps.diarize) s.diarize = false; syncStt(root); } });
        return;
      }
      if (e.target.closest('#stt-send')) {
        var cost = sttCost();
        if (cost > S.credits) { ui.toast('Không đủ credit.', 'danger'); return; }
        sttJob = { id: 'job_' + Math.random().toString(16).slice(2, 6), cost: cost, name: sttFile.name };
        held += cost; changeCredits(-cost);
        D.JOBS.unshift({ id: sttJob.id, service: 'STT', title: sttFile.name, status: 'RUNNING', est: cost, used: 0, at: Date.now() });
        syncStt(root); renderSttJob(root);
        var j = sttJob;
        later(function () {
          if (sttJob !== j) return;
          var used = Math.round(cost * 0.93);
          held -= cost; changeCredits(cost - used);
          setJobStatus(j.id, 'DONE', used);
          D.LEDGER.unshift({ at: Date.now(), desc: 'Chép lời · ' + j.id + ' (hoàn ' + (cost - used) + ' credit dư)', amount: -used, bucket: 'Gói tháng' });
          sttResult = { name: j.name, cost: used, diarize: S.stt.diarize };
          sttJob = null;
          if (page && page.id === 'stt') { var r = content.querySelector('#main'); syncStt(r); renderSttJob(r); renderSttResult(r); ui.toast('Đã chép lời xong.', 'ok'); }
        }, 2800);
        return;
      }
      if (e.target.closest('[data-stt-cancel]')) {
        var jj = sttJob; sttJob = null; clearJobTimers();
        held -= jj.cost; changeCredits(jj.cost); setJobStatus(jj.id, 'CANCELED');
        syncStt(root); renderSttJob(root); ui.toast('Đã hủy và hoàn ' + ui.fmt(jj.cost) + ' credit.', 'ok'); return;
      }
      var plain = SAMPLE_SEGS.map(function (s) { return (sttResult && sttResult.diarize ? s.spk + ': ' : '') + s.text; }).join('\n');
      if (e.target.closest('[data-stt-copy]')) { if (navigator.clipboard) navigator.clipboard.writeText(plain).then(function () { ui.toast('Đã sao chép.', 'ok'); }); return; }
      if ((t = e.target.closest('[data-stt-dl]'))) {
        var base = (sttResult.name || 'transcript').replace(/\.[^.]+$/, '');
        if (t.dataset.sttDl === 'txt') ui.downloadText(base + '.txt', plain);
        else ui.downloadText(base + '.srt', SAMPLE_SEGS.map(function (s, i) {
          var end = SAMPLE_SEGS[i + 1] ? SAMPLE_SEGS[i + 1].t : s.t + 6;
          return (i + 1) + '\n' + srtTime(s.t) + ' --> ' + srtTime(end) + '\n' + s.text + '\n';
        }).join('\n'), 'application/x-subrip');
      }
    };
  }
  function renderSttJob(root) {
    var box = root.querySelector('#stt-job');
    if (!sttJob) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="job-status glass"><div class="job-status-row">' + statusPill('RUNNING') +
      '<div class="grow"><div class="t">Đang chép lời…</div><div class="s"><span class="mono">' + sttJob.id + '</span> · tạm giữ ' + ui.fmt(sttJob.cost) + ' credit</div></div>' +
      '<button type="button" class="btn btn-text btn-cancel" data-stt-cancel>Hủy &amp; hoàn credit tạm giữ</button></div><div class="indeterminate"><i></i></div></div>';
  }

  /* ======================= THƯ VIỆN GIỌNG ======================= */
  var vf = { region: null, gender: null, purpose: null, q: '' };
  function pVoices() {
    return head('Thư viện giọng', 'Giọng đọc tiếng Việt 3 miền và tiếng Anh. Nghe thử không tốn credit.') +
      '<div class="stats"><div class="stat"><b>' + D.VOICES.length + '</b><small>giọng đọc</small></div><div class="stat"><b>3</b><small>miền + English</small></div><div class="stat"><b>' + D.EMOTIONS.length + '</b><small>sắc thái cảm xúc</small></div></div>' +
      '<div class="lib-filters" id="vfilters"></div><div class="vgrid" id="vgrid" style="margin-top:18px"></div>';
  }
  function filterChip(key, label, list) {
    var sel = vf[key], item = list.filter(function (x) { return x.id === sel; })[0];
    return '<button type="button" class="chip' + (sel ? ' is-active' : '') + '" data-vf="' + key + '" aria-haspopup="menu" aria-expanded="false">' +
      '<span>' + (item ? label + ': ' + item.label : label) + '</span>' + icon('chevron', 'chev') + '</button>';
  }
  function mVoices(root) {
    var lists = { region: D.REGIONS, gender: D.GENDERS, purpose: D.PURPOSES };
    var labels = { region: 'Vùng miền', gender: 'Giới tính', purpose: 'Mục đích' };
    function draw() {
      root.querySelector('#vfilters').innerHTML = '<div class="group">' + filterChip('region', 'Vùng miền', D.REGIONS) + filterChip('gender', 'Giới tính', D.GENDERS) + filterChip('purpose', 'Mục đích', D.PURPOSES) +
        ((vf.region || vf.gender || vf.purpose || vf.q) ? '<button type="button" class="btn btn-text" data-vf-clear>Xóa lọc</button>' : '') + '</div>' +
        '<label class="search">' + icon('search') + '<span class="sr-only">Tìm giọng</span><input class="input" type="search" id="vsearch" placeholder="Tìm theo tên, sắc thái…" value="' + esc(vf.q) + '"></label>';
      grid();
      var s = root.querySelector('#vsearch');
      s.addEventListener('input', function () { vf.q = s.value; grid(); });
    }
    function grid() {
      var q = vf.q.trim().toLowerCase();
      var list = D.VOICES.filter(function (v) {
        return (!vf.region || v.region === vf.region) && (!vf.gender || v.gender === vf.gender) && (!vf.purpose || v.purpose.indexOf(vf.purpose) >= 0) &&
          (!q || (v.name + ' ' + v.tags.join(' ') + ' ' + v.regionLabel).toLowerCase().indexOf(q) >= 0);
      });
      var g = root.querySelector('#vgrid');
      g.innerHTML = list.length ? list.map(function (v) { return VM.landing.voiceCard(v); }).join('') :
        '<div class="empty" style="grid-column:1/-1"><b>Không có giọng phù hợp</b>Thử bỏ bớt bộ lọc.</div>';
      Array.prototype.forEach.call(g.querySelectorAll('canvas[data-vrib]'), function (cv) { ui.drawMiniRibbon(cv, 0, 0, 0.05, 3); });
    }
    draw();
    page.onClick = function (e) {
      var t;
      if ((t = e.target.closest('[data-vf]'))) {
        var k = t.dataset.vf;
        ui.popover(t, [{ value: null, label: 'Tất cả', selected: !vf[k] }].concat(lists[k].map(function (x) { return { value: x.id, label: x.label, selected: vf[k] === x.id }; })),
          { title: labels[k], width: 220, onSelect: function (v) { vf[k] = v; draw(); } });
        return;
      }
      if (e.target.closest('[data-vf-clear]')) { vf = { region: null, gender: null, purpose: null, q: '' }; draw(); return; }
      if ((t = e.target.closest('[data-vplay]'))) {
        var v = D.voice(t.dataset.vplay), card = t.closest('.vcard'), cv = card.querySelector('canvas'), t0 = performance.now();
        if (VM.audio.isPlaying('v-' + v.id)) { VM.audio.stop(); return; }
        VM.audio.play({ id: 'v-' + v.id, text: v.quote, lang: v.lang, pitch: v.pitch, seed: 2,
          onProgress: function (p, el, lv) { ui.drawMiniRibbon(cv, (performance.now() - t0) / 600, p, lv, 2); },
          onStop: function () { t.innerHTML = icon('play'); card.classList.remove('is-playing'); ui.drawMiniRibbon(cv, 0, 0, 0.05, 3); } });
        t.innerHTML = icon('pauseFill'); card.classList.add('is-playing');
        return;
      }
      if ((t = e.target.closest('[data-use-voice]'))) {
        var vv = D.voice(t.dataset.useVoice);
        S.tts.voice = vv.id;
        if (D.TIERS[vv.tier].rate > D.TIERS[S.tts.tier].rate) S.tts.tier = vv.tier;
        ui.toast('Đã chọn giọng ' + vv.name + '.', 'ok');
        location.hash = '#/app/tts';
      }
    };
  }

  /* ======================= LỊCH SỬ ======================= */
  var jf = { service: 'ALL', status: null };
  function pJobs() {
    return head('Lịch sử tác vụ', 'Mọi tác vụ tạo giọng nói và chép lời trong workspace này.') +
      '<div class="toolbar" id="jtool"></div><div class="table-card responsive" id="jtable"></div>';
  }
  function jobRowActions(j) {
    if (j.status === 'DONE') return j.service === 'TTS' ? '<a class="link" href="#/app/tts">Nghe' + icon('arrow') + '</a>' : '<a class="link" href="#/app/stt">Xem' + icon('arrow') + '</a>';
    if (j.status === 'FAILED') return '<a class="link" href="#/app/' + (j.service === 'TTS' ? 'tts' : 'stt') + '">Thử lại</a>';
    return '<span class="muted">—</span>';
  }
  function mJobs(root) {
    function draw() {
      var st = jf.status ? D.JOB_STATUS[jf.status].label : 'Mọi trạng thái';
      root.querySelector('#jtool').innerHTML = '<div class="chip-row" role="group" aria-label="Dịch vụ">' +
        [['ALL', 'Tất cả'], ['TTS', 'Tạo giọng nói'], ['STT', 'Chép lời']].map(function (s) { return '<button type="button" class="chip" aria-pressed="' + (jf.service === s[0]) + '" data-jsvc="' + s[0] + '">' + s[1] + '</button>'; }).join('') +
        '</div><button type="button" class="chip' + (jf.status ? ' is-active' : '') + '" data-jst aria-haspopup="menu" aria-expanded="false"><span>' + st + '</span>' + icon('chevron', 'chev') + '</button>';
      var list = D.JOBS.filter(function (j) { return (jf.service === 'ALL' || j.service === jf.service) && (!jf.status || j.status === jf.status); });
      var tbl = root.querySelector('#jtable');
      if (!list.length) { tbl.innerHTML = '<div class="empty"><b>Chưa có tác vụ</b>Không có tác vụ nào khớp bộ lọc.</div>'; return; }
      tbl.innerHTML = '<div class="table-scroll"><table class="dt"><thead><tr><th>Tác vụ</th><th>Trạng thái</th><th class="num">Credit ước tính</th><th class="num">Đã sử dụng</th><th>Ngày tạo</th><th>Kết quả</th></tr></thead><tbody>' +
        list.map(function (j) {
          return '<tr><td><span class="t-main">' + esc(j.title) + '</span><span class="t-sub">' + svc(j.service) + ' · <span class="mono">' + j.id + '</span></span></td><td>' + statusPill(j.status) + '</td>' +
            '<td class="num">' + ui.fmt(j.est) + '</td><td class="num">' + (j.used ? ui.fmt(j.used) : '—') + '</td><td>' + ui.fmtDate(j.at) + '</td><td>' + jobRowActions(j) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="mcards">' + list.map(function (j) {
          return '<div class="mcard"><div class="mcard-top"><span class="t-main" style="font-weight:550">' + esc(j.title) + '</span>' + statusPill(j.status) + '</div>' +
            '<div class="mcard-grid"><span>Dịch vụ<b>' + (j.service === 'TTS' ? 'Tạo giọng nói' : 'Chép lời') + '</b></span><span>Ngày tạo<b>' + ui.fmtDate(j.at) + '</b></span>' +
            '<span>Credit ước tính<b>' + ui.fmt(j.est) + '</b></span><span>Đã sử dụng<b>' + (j.used ? ui.fmt(j.used) : '—') + '</b></span></div>' + jobRowActions(j) + '</div>';
        }).join('') + '</div>';
    }
    draw();
    page.onClick = function (e) {
      var t;
      if ((t = e.target.closest('[data-jsvc]'))) { jf.service = t.dataset.jsvc; draw(); return; }
      if ((t = e.target.closest('[data-jst]'))) {
        ui.popover(t, [{ value: null, label: 'Mọi trạng thái', selected: !jf.status }].concat(Object.keys(D.JOB_STATUS).map(function (k) { return { value: k, label: D.JOB_STATUS[k].label, selected: jf.status === k }; })),
          { title: 'Trạng thái', width: 220, onSelect: function (v) { jf.status = v; draw(); } });
      }
    };
    var iv = setInterval(function () { if (page && page.id === 'jobs') draw(); }, 4000);
    page.unmount = function () { clearInterval(iv); };
  }

  /* ======================= BILLING ======================= */
  function pBilling() {
    var max = Math.max.apply(null, D.USAGE_30D), W = 600, H = 160, bw = W / D.USAGE_30D.length;
    var bars = D.USAGE_30D.map(function (v, i) {
      var h = Math.max(2, v / max * (H - 10));
      return '<rect x="' + (i * bw + 2).toFixed(1) + '" y="' + (H - h).toFixed(1) + '" width="' + (bw - 4).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="var(--brand-purple)"><title>Ngày ' + (i + 1) + ': ' + v + ' credit</title></rect>';
    }).join('');
    var total = D.USAGE_30D.reduce(function (a, b) { return a + b; }, 0);
    return head('Gói dịch vụ & credit', 'Workspace ' + esc(ws().name) + ' · gói Standard') +
      '<div class="bill-grid"><section class="panel-soft"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><h2 style="font-size:16px;font-weight:600">Credit đã sử dụng trong tháng</h2><span class="muted" style="font-size:13px">Tổng ' + ui.fmt(total) + ' credit</span></div>' +
      '<div class="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Biểu đồ credit sử dụng 30 ngày, tổng ' + total + ' credit">' +
      '<line x1="0" x2="' + W + '" y1="' + (H - 0.5) + '" y2="' + (H - 0.5) + '" stroke="rgba(255,255,255,.1)"/>' + bars + '</svg>' +
      '<div class="chart-legend"><span>01/11</span><span>15/11</span><span>Hôm nay</span></div></div></section>' +
      '<section class="panel-soft"><h2 style="font-size:16px;font-weight:600">Nạp thêm credit</h2><p class="muted" style="font-size:13.5px">Credit nạp thêm không hết hạn.</p>' +
      '<div class="topup-opts" role="group" aria-label="Gói nạp">' + [[5000, '50.000₫'], [20000, '180.000₫'], [100000, '800.000₫']].map(function (o, i) {
        return '<button type="button" aria-pressed="' + (i === 1) + '" data-topup><b>' + ui.fmt(o[0]) + '</b><small>' + o[1] + '</small></button>';
      }).join('') + '</div><button type="button" class="btn btn-primary btn-block" data-checkout>Nạp credit</button></section></div>' +
      '<h2 class="section-title">Chọn gói</h2>' + VM.landing.tierCards('studio') +
      '<h2 class="section-title">Credit</h2><div class="buckets" data-buckets>' + bucketsHTML() + '</div>' +
      '<h2 class="section-title">Biến động credit</h2>' + ledgerTable() +
      '<h2 class="section-title">Lịch sử thanh toán</h2><div class="empty"><b>Chưa có giao dịch</b>Các lần nạp credit sẽ hiển thị ở đây.</div>';
  }
  function mBilling(root) {
    page.onClick = function (e) {
      var t;
      if (e.target.closest('[data-checkout]')) { ui.toast('Prototype: chưa kết nối cổng thanh toán.'); return; }
      if ((t = e.target.closest('[data-topup]'))) { Array.prototype.forEach.call(root.querySelectorAll('[data-topup]'), function (b) { b.setAttribute('aria-pressed', b === t); }); return; }
      if ((t = e.target.closest('[data-studio-tier]'))) { S.tts.tier = t.dataset.studioTier; ui.toast('Đã đặt ' + D.TIERS[S.tts.tier].label + ' làm tier mặc định khi tạo giọng nói.', 'ok'); mount(null, 'billing'); }
    };
  }

  /* ======================= API KEYS ======================= */
  function pKeys() {
    return head('API keys', 'Key dùng để gọi API của workspace ' + esc(ws().name) + '. Chỉ hiển thị đầy đủ một lần khi tạo.', VM.session.isOwner() ? '<button type="button" class="btn btn-primary" data-newkey>' + icon('plus') + 'Tạo API key</button>' : '') +
      (VM.session.isOwner() ? '' : '<div class="note" style="margin:0 0 14px">' + icon('lock') + '<span>Vai trò <b>Biên tập</b> chỉ xem được API key. Chủ sở hữu workspace mới tạo hoặc thu hồi key.</span></div>') +
      '<div class="table-card responsive" id="ktable"></div>' +
      '<div class="note">' + icon('info') + '<span>Gọi API theo hướng dẫn trong tab <a class="link" href="#developer">Developer</a> của trang chủ.</span></div>';
  }
  function mKeys(root) {
    function draw() {
      var t = root.querySelector('#ktable');
      if (!D.API_KEYS.length) { t.innerHTML = '<div class="empty"><b>Chưa có API key</b>Tạo key đầu tiên để gọi API.</div>'; return; }
      t.innerHTML = '<div class="table-scroll"><table class="dt"><thead><tr><th>Tên</th><th>Key</th><th>Quyền</th><th>Tạo lúc</th><th>Dùng lần cuối</th><th></th></tr></thead><tbody>' +
        D.API_KEYS.map(function (k) {
          return '<tr><td class="t-main">' + esc(k.name) + '</td><td class="mono">' + esc(k.prefix) + '••••••••</td><td>' + k.scope + '</td><td>' + ui.fmtDate(k.created) + '</td><td>' + (k.lastUsed ? ui.fmtDate(k.lastUsed) : 'Chưa dùng') + '</td>' +
            '<td class="num">' + (VM.session.isOwner() ? '<button type="button" class="btn btn-text btn-cancel" data-revoke="' + k.id + '">Thu hồi</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="mcards">' + D.API_KEYS.map(function (k) {
          return '<div class="mcard"><div class="mcard-top"><span class="t-main" style="font-weight:550">' + esc(k.name) + '</span>' + (VM.session.isOwner() ? '<button type="button" class="btn btn-text btn-cancel" data-revoke="' + k.id + '">Thu hồi</button>' : '') + '</div>' +
            '<div class="mcard-grid"><span>Key<b class="mono">' + esc(k.prefix) + '••••</b></span><span>Quyền<b>' + k.scope + '</b></span><span>Tạo lúc<b>' + ui.fmtDate(k.created) + '</b></span><span>Dùng lần cuối<b>' + (k.lastUsed ? ui.fmtDate(k.lastUsed) : 'Chưa dùng') + '</b></span></div></div>';
        }).join('') + '</div>';
    }
    draw();
    page.onClick = function (e) {
      var t;
      if (e.target.closest('[data-newkey]')) {
        ui.dialog({
          title: 'Tạo API key',
          body: '<form data-f><label class="field"><span>Tên key</span><input class="input" name="n" required placeholder="Ví dụ: Website chính" autofocus></label>' +
            '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-x>Hủy</button><button class="btn btn-primary" type="submit">Tạo key</button></div></form>',
          onMount: function (m, close) {
            m.querySelector('[data-x]').addEventListener('click', close);
            m.querySelector('[data-f]').addEventListener('submit', function (ev) {
              ev.preventDefault();
              var name = m.querySelector('input').value.trim(); if (!name) return;
              var rnd = Array.from({ length: 32 }, function () { return 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 56)]; }).join('');
              var full = 'vm_test_' + rnd;
              D.API_KEYS.unshift({ id: 'k' + Date.now(), name: name, prefix: full.slice(0, 12), created: Date.now(), lastUsed: null, scope: 'tts, stt' });
              close(); draw();
              ui.dialog({
                title: 'Lưu key của bạn',
                body: '<p class="muted">Key chỉ hiển thị một lần. Hãy lưu ở nơi an toàn.</p><div class="code-once">' + full + '</div>' +
                  '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-copy>' + icon('copy') + 'Sao chép</button><button type="button" class="btn btn-primary" data-x>Tôi đã lưu</button></div>',
                onMount: function (m2, close2) {
                  m2.querySelector('[data-x]').addEventListener('click', close2);
                  m2.querySelector('[data-copy]').addEventListener('click', function () { if (navigator.clipboard) navigator.clipboard.writeText(full).then(function () { ui.toast('Đã sao chép key.', 'ok'); }); });
                }
              });
            });
          }
        });
        return;
      }
      if ((t = e.target.closest('[data-revoke]'))) {
        var k = D.API_KEYS.filter(function (x) { return x.id === t.dataset.revoke; })[0];
        ui.dangerConfirm({
          title: 'Thu hồi API key?', message: 'Ứng dụng đang dùng key "' + k.name + '" sẽ ngừng hoạt động ngay. Không thể hoàn tác.',
          confirmText: k.name, actionLabel: 'Thu hồi key',
          onConfirm: function () { D.API_KEYS.splice(D.API_KEYS.indexOf(k), 1); draw(); ui.toast('Đã thu hồi key ' + k.name + '.', 'ok'); }
        });
      }
    };
  }

  /* ======================= THÀNH VIÊN ======================= */
  function pMembers() {
    return head('Thành viên', 'Người có quyền truy cập workspace ' + esc(ws().name) + '.', VM.session.isOwner() ? '<button type="button" class="btn btn-primary" data-invite>' + icon('plus') + 'Mời thành viên</button>' : '') +
      (VM.session.isOwner() ? '' : '<div class="note" style="margin:0 0 14px">' + icon('lock') + '<span>Vai trò <b>Biên tập</b> chỉ xem danh sách. Chủ sở hữu workspace mới mời hoặc xóa thành viên.</span></div>') +
      '<div class="table-card responsive" id="mtable"></div>';
  }
  function mMembers(root) {
    function draw() {
      var me = (VM.session.current() || {}).email, owner = VM.session.isOwner();
      D.MEMBERS.forEach(function (m) { m.you = m.email === me; m.canRemove = owner && !m.you; });
      root.querySelector('#mtable').innerHTML = '<div class="table-scroll"><table class="dt"><thead><tr><th>Thành viên</th><th>Vai trò</th><th>Trạng thái</th><th></th></tr></thead><tbody>' +
        D.MEMBERS.map(function (m) {
          return '<tr><td><div style="display:flex;gap:12px;align-items:center"><span class="avatar" style="--av:34px;background:var(--action-grad)">' + esc(m.initials) + '</span><span><span class="t-main">' + esc(m.name) + (m.you ? ' (bạn)' : '') + '</span><span class="t-sub">' + esc(m.email) + '</span></span></div></td>' +
            '<td>' + m.role + '</td><td>' + (m.pending ? '<span class="status queued">Đã mời</span>' : '<span class="status done">Hoạt động</span>') + '</td>' +
            '<td class="num">' + (m.canRemove ? '<button type="button" class="btn btn-text btn-cancel" data-remove="' + m.id + '">Xóa</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="mcards">' + D.MEMBERS.map(function (m) {
          return '<div class="mcard"><div class="mcard-top"><span><span class="t-main" style="font-weight:550">' + esc(m.name) + (m.you ? ' (bạn)' : '') + '</span><span class="t-sub">' + esc(m.email) + '</span></span>' +
            (m.canRemove ? '<button type="button" class="btn btn-text btn-cancel" data-remove="' + m.id + '">Xóa</button>' : '') + '</div><div class="mcard-grid"><span>Vai trò<b>' + m.role + '</b></span><span>Trạng thái<b>' + (m.pending ? 'Đã mời' : 'Hoạt động') + '</b></span></div></div>';
        }).join('') + '</div>';
    }
    draw();
    page.onClick = function (e) {
      var t;
      if (e.target.closest('[data-invite]')) {
        ui.dialog({
          title: 'Mời thành viên',
          body: '<form data-f><label class="field"><span>Email</span><input class="input" type="email" required autofocus placeholder="ten@congty.vn"></label>' +
            '<label class="field"><span>Vai trò</span><select class="input"><option>Biên tập</option><option>Xem</option><option>Quản trị</option></select></label>' +
            '<p class="muted" style="font-size:13px;margin-top:12px">Prototype: không gửi email thật.</p>' +
            '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-x>Hủy</button><button class="btn btn-primary" type="submit">Gửi lời mời</button></div></form>',
          onMount: function (m, close) {
            m.querySelector('[data-x]').addEventListener('click', close);
            m.querySelector('[data-f]').addEventListener('submit', function (ev) {
              ev.preventDefault();
              var em = m.querySelector('input'); if (!em.checkValidity()) { em.focus(); return; }
              D.MEMBERS.push({ id: 'm' + Date.now(), name: em.value.split('@')[0], email: em.value, role: m.querySelector('select').value, pending: true, initials: em.value.slice(0, 1).toUpperCase() });
              close(); draw(); ui.toast('Đã mời ' + em.value + ' (mô phỏng).', 'ok');
            });
          }
        });
        return;
      }
      if ((t = e.target.closest('[data-remove]'))) {
        var mm = D.MEMBERS.filter(function (x) { return x.id === t.dataset.remove; })[0];
        ui.dangerConfirm({
          title: 'Xóa thành viên?', message: mm.name + ' sẽ mất quyền truy cập workspace ' + ws().name + '.',
          confirmText: mm.name, actionLabel: 'Xóa thành viên',
          onConfirm: function () { D.MEMBERS.splice(D.MEMBERS.indexOf(mm), 1); draw(); ui.toast('Đã xóa ' + mm.name + '.', 'ok'); }
        });
      }
    };
  }

  VM.studio = { mount: mount, unmount: unmount, PAGES: PAGES, isMounted: function () { return !!shell && document.contains(shell); } };
})();
