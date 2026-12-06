/* ViMuse prototype — Landing một màn hình: composer, hội thoại, popup nội dung */
(function () {
  'use strict';
  var VM = window.VM, D = VM.data, ui = VM.ui, icon = ui.icon, esc = ui.esc;

  var MAX = 300;
  var MAX_TURNS = 20;
  var STORE = 'vimuse.landing.chat';
  var DEFAULT_TEXT = 'Chào mừng bạn đến với ViMuse. Mỗi ý tưởng đều có một giọng nói riêng.';
  var TABS = [
    { id: 'nen-tang', label: 'Nền tảng' },
    { id: 'giong-doc', label: 'Giọng đọc' },
    { id: 'bang-gia', label: 'Bảng giá' },
    { id: 'developer', label: 'Developer' }
  ];

  var root = null, els = {}, msgs = [], firstMount = true, popup = null, popupPushed = false, opener = null;
  var voiceFilter = 'ALL';
  var vvHandler = null;

  function demoVoices() { return D.VOICES.filter(function (v) { return v.demo; }); }
  function cstate() { return VM.state.composer; }

  /* ---------------- Render khung ---------------- */
  function navLinks() {
    return TABS.map(function (t) {
      return '<button type="button" data-popup="' + t.id + '" aria-haspopup="dialog">' + t.label + '</button>';
    }).join('');
  }

  function composerHTML() {
    return '<form class="composer glass a-panel" id="composer" novalidate>' +
      '<label class="sr-only" for="composer-text">Văn bản cần đọc</label>' +
      '<textarea id="composer-text" class="composer-text scroll a-pop1" rows="1" maxlength="600" ' +
      'aria-describedby="composer-count" placeholder="Gõ một câu tiếng Việt hoặc tiếng Anh…">' + esc(DEFAULT_TEXT) + '</textarea>' +
      '<div class="composer-count-row"><span class="counter" id="composer-count" aria-live="polite"></span></div>' +
      '<div class="composer-tools">' +
        '<div class="composer-chips a-pop2">' +
          '<button type="button" class="chip" data-act="voice" aria-haspopup="menu" aria-expanded="false"></button>' +
          '<button type="button" class="chip" data-act="emotion" aria-haspopup="menu" aria-expanded="false"></button>' +
          '<button type="button" class="chip" data-act="pause" title="Chèn [pause=500ms] tại con trỏ"><span>Chèn ngắt</span></button>' +
        '</div>' +
        '<div class="composer-right a-pop3">' +
          '<button type="button" class="tier-select" data-act="tier" aria-haspopup="menu" aria-expanded="false" aria-label="Chọn tier"></button>' +
          '<a class="chip composer-transcribe" href="#/app/stt">Chép lời tệp</a>' +
          '<button type="submit" class="send send-text a-send" id="send" aria-label="Nghe thử"><span class="send-label">Nghe thử</span></button>' +
        '</div>' +
      '</div></form>';
  }

  function render() {
    return '<div class="landing" id="landing">' +
      '<header class="nav">' +
        '<span class="a-brand">' + ui.brand('#/') + '</span>' +
        '<nav class="nav-links a-nav" aria-label="Chính">' + navLinks() + '</nav>' +
        '<div class="nav-right a-cta">' + ui.themeToggle('nav-theme-desktop') + (VM.session.current()
          ? '<a class="btn btn-dark nav-cta" href="#/app/overview">Mở Studio</a></div>'
          : '<a class="nav-login" href="#/login">Đăng nhập</a><a class="btn btn-dark nav-cta" href="#/register">Bắt đầu</a></div>') +
        '<div class="nav-mobile-actions">' + ui.themeToggle('nav-theme-mobile') +
          '<button type="button" class="burger" id="burger" aria-label="Mở menu" aria-expanded="false" aria-controls="sheet">Menu</button></div>' +
      '</header>' +
      '<div class="sheet" id="sheet"><div><nav class="sheet-panel glass" aria-label="Menu di động">' +
        TABS.map(function (t) { return '<button type="button" data-popup="' + t.id + '">' + t.label + '</button>'; }).join('') +
        (VM.session.current() ? '<a class="btn btn-primary" href="#/app/overview">Mở Studio</a>' : '<a href="#/login">Đăng nhập</a><a class="btn btn-primary" href="#/register">Bắt đầu</a>') +
      '</nav></div></div>' +
      '<main class="l-main" id="main" tabindex="-1">' +
        '<div class="hero"><h1 class="h1 a-h1">Gõ một câu. ViMuse sẽ đọc nó.</h1></div>' +
        '<div class="msgs-wrap"><div class="msgs scroll" id="msgs" role="log" aria-label="Hội thoại nghe thử" aria-live="polite">' +
          '<div class="msgs-inner" id="msgs-inner"></div></div>' +
          '<button type="button" class="new-msg" id="new-msg">Tin mới</button></div>' +
      '</main>' +
      '<div class="l-dock">' + composerHTML() +
        '<p class="dock-note a-pop3">Nghe thử dùng giọng trên thiết bị; nếu không có giọng phù hợp, waveform chỉ mô phỏng. · <a href="#/app/tts">Mở Studio</a> để tạo bản thu đầy đủ →</p></div>' +
      '<footer class="l-foot">' +
        '<div class="proof"><span class="a-foot1">Tiếng Việt 3 miền</span><span class="a-foot2">English</span><span class="a-foot3">Studio &amp; API</span></div>' +
        '<p class="foot-compact">Giọng hệ thống trên thiết bị · Waveform có thể mô phỏng · Chưa có tệp tải xuống · <a href="#/app/tts">Mở Studio →</a></p>' +
      '</footer>' +
    '</div>';
  }

  /* ---------------- Composer ---------------- */
  function syncChips() {
    var c = cstate(), v = D.voice(c.voice), tier = D.TIERS[c.tier];
    var vb = root.querySelector('[data-act="voice"]');
    vb.innerHTML = '<span>' + esc(v.name) + ' · ' + esc(v.regionShort) + '</span>' + icon('chevron', 'chev');
    vb.setAttribute('aria-label', 'Giọng: ' + v.name + ', ' + v.regionLabel);
    var eb = root.querySelector('[data-act="emotion"]');
    var locked = !tier.caps.emotion;
    var emo = D.EMOTIONS.filter(function (e) { return e.id === c.emotion; })[0];
    eb.classList.toggle('is-locked', locked);
    eb.classList.toggle('is-active', !locked && c.emotion !== 'default');
    eb.innerHTML = '<span>' + (c.emotion !== 'default' && !locked ? esc(emo.label) : 'Cảm xúc') + '</span>' + icon('chevron', 'chev');
    eb.setAttribute('aria-label', 'Cảm xúc: ' + emo.label + (locked ? ' (khóa ở tier Fast)' : ''));
    var tb = root.querySelector('[data-act="tier"]');
    tb.innerHTML = '<span>' + tier.label + '</span>' + icon('chevron');
    tb.setAttribute('aria-label', 'Tier: ' + tier.label + ', ' + tier.rate + ' credit mỗi ký tự');
    fitLandingSelect(vb, D.VOICES.map(function (voice) { return voice.name + ' · ' + voice.regionShort; }));
    fitLandingSelect(eb, D.EMOTIONS.map(function (emotion) { return emotion.label; }));
    fitLandingSelect(tb, Object.keys(D.TIERS).map(function (key) { return D.TIERS[key].label; }), true);
  }

  function fitLandingSelect(button, labels, tierSelect) {
    var canvas = fitLandingSelect.canvas || (fitLandingSelect.canvas = document.createElement('canvas'));
    var context = canvas.getContext('2d');
    context.font = getComputedStyle(button).font;
    var widest = Math.max.apply(null, labels.map(function (label) { return context.measureText(String(label)).width; }));
    button.style.width = Math.ceil(widest + (tierSelect ? 35 : 41)) + 'px';
  }

  function autosize() {
    var ta = els.text;
    ta.style.height = 'auto';
    var max = Math.min(window.innerHeight * 0.4, 8 * 15.5 * 1.55 + 4);
    ta.style.height = Math.min(ta.scrollHeight, max) + 'px';
  }
  function syncCount() {
    var n = ui.chars(els.text.value);
    var focused = document.activeElement === els.text;
    els.count.textContent = n + ' / ' + MAX;
    els.count.classList.toggle('show', focused || n > MAX * 0.8);
    els.count.classList.toggle('over', n > MAX);
    els.form.classList.toggle('is-over', n > MAX);
    if (!VM.audio.isPlaying()) els.send.disabled = n > MAX;
  }

  function insertAtCaret(ta, str) {
    var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
    var pre = v.slice(0, s), post = v.slice(e);
    var pad1 = pre && !/\s$/.test(pre) ? ' ' : '', pad2 = post && !/^\s/.test(post) ? ' ' : '';
    ta.value = pre + pad1 + str + pad2 + post;
    var pos = (pre + pad1 + str + pad2).length;
    ta.focus(); ta.setSelectionRange(pos, pos);
    ta.dispatchEvent(new Event('input'));
  }

  function voiceItems(selected) {
    return demoVoices().map(function (v) {
      return { value: v.id, label: v.name, sub: v.regionLabel, selected: v.id === selected };
    });
  }
  function tierItems(selected) {
    return ['FAST', 'STANDARD', 'PREMIUM'].map(function (id) {
      var t = D.TIERS[id];
      return { value: id, label: t.label, sub: t.rate + ' credit / ký tự · ' + t.desc, selected: id === selected };
    });
  }

  function onComposerClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var c = cstate(), act = b.dataset.act;
    if (act === 'voice') {
      ui.popover(b, voiceItems(c.voice), { title: 'Giọng nghe thử', onSelect: function (v) { c.voice = v; syncChips(); } , width: 280 });
    } else if (act === 'emotion') {
      var locked = !D.TIERS[c.tier].caps.emotion;
      ui.popover(b, D.EMOTIONS.map(function (em) {
        return { value: em.id, label: em.label, selected: em.id === c.emotion, locked: locked && em.id !== 'default', lockText: 'Standard+' };
      }), {
        title: 'Cảm xúc', width: 240,
        footer: locked ? 'Tier Fast chỉ hỗ trợ giọng mặc định. Chọn Standard để mở cảm xúc.' : null,
        onSelect: function (v) { c.emotion = v; syncChips(); }
      });
    } else if (act === 'pause') {
      insertAtCaret(els.text, '[pause=500ms]');
    } else if (act === 'tier') {
      ui.popover(b, tierItems(c.tier), { title: 'Tier chất lượng', width: 300, onSelect: setTier });
    }
  }
  function setTier(id) {
    var c = cstate();
    c.tier = id;
    if (!D.TIERS[id].caps.emotion && c.emotion !== 'default') { c.emotion = 'default'; ui.toast('Tier Fast không hỗ trợ cảm xúc — đã về Mặc định.'); }
    syncChips();
  }

  /* ---------------- Hội thoại ---------------- */
  function save() { ui.sset(STORE, msgs.slice(-MAX_TURNS * 2)); }
  function userTurns() { return msgs.filter(function (m) { return m.role === 'user'; }).length; }
  function setChat(on) {
    root.classList.toggle('is-chat', on);
    document.body.dataset.chat = on ? '1' : '0';
    els.text.placeholder = on ? 'Nhập câu tiếp theo…' : 'Gõ một câu tiếng Việt hoặc tiếng Anh…';
  }

  function metaLine(m) {
    var v = D.voice(m.voice), t = D.TIERS[m.tier];
    var emo = D.EMOTIONS.filter(function (e) { return e.id === m.emotion; })[0];
    return esc(v.name) + ' · ' + t.label + (m.emotion && m.emotion !== 'default' ? ' · ' + esc(emo.label) : '');
  }

  function playLabel(playing) { return playing ? 'Dừng' : 'Phát'; }
  function playIcon(playing) { return icon(playing ? 'pauseFill' : 'play'); }

  function msgHTML(m) {
    if (m.role === 'user') {
      return '<div class="msg-user" data-id="' + m.id + '"><div class="bubble clamped">' + esc(m.text) + '</div>' +
        '<div class="msg-meta"><button type="button" class="more-btn" hidden data-more>Xem thêm</button><span>' + metaLine(m) + '</span></div></div>';
    }
    var head = '<div class="reply-head"><b>' + esc(D.voice(m.voice).name) + '</b><span>· Bản nghe thử</span></div>';
    if (m.status === 'loading') {
      return '<div class="msg-bot" data-id="' + m.id + '"><div class="reply glass" aria-busy="true">' + head.replace('Bản nghe thử', 'Đang tạo giọng…') +
        '<div class="rplayer is-loading"><span class="rplayer-status">Đang tạo…</span><canvas data-rib="' + m.id + '"></canvas><span class="rplayer-time">—:—</span></div>' +
        '<div class="skeleton-line" style="width:46%"></div></div></div>';
    }
    if (m.status === 'error') {
      return '<div class="msg-bot" data-id="' + m.id + '"><div class="reply glass is-error" role="alert">' +
        '<div class="reply-head"><b>Không tạo được bản nghe thử</b></div>' +
        '<p class="muted" style="font-size:14px">Lỗi mô phỏng: máy chủ demo không phản hồi. Văn bản của bạn vẫn được giữ nguyên.</p>' +
        '<div class="reply-actions"><button type="button" class="btn btn-ghost btn-sm" data-retry="' + m.id + '">Thử lại</button></div></div></div>';
    }
    var playing = VM.audio.isPlaying(m.id);
    return '<div class="msg-bot" data-id="' + m.id + '"><div class="reply glass">' + head +
      '<div class="rplayer"><button type="button" class="rplayer-btn" data-play="' + m.id + '" aria-label="' + playLabel(playing) + '">' + playIcon(playing) + '</button>' +
      '<canvas data-rib="' + m.id + '" aria-hidden="true"></canvas><span class="rplayer-time" data-time="' + m.id + '">0:00 / ' + ui.fmtTime(m.dur) + '</span></div>' +
      '<div class="reply-actions">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-dl="' + m.id + '">' + icon('download') + 'Tải xuống</button>' +
        '<button type="button" class="btn btn-text" data-reuse="' + m.id + '">' + icon('refresh') + ' Dùng lại văn bản</button>' +
      '</div><div class="reply-actions">' +
        '<a class="link" href="#/app/tts" data-studio="' + m.id + '">Mở trong Studio</a>' +
        '<small class="prototype-note">Prototype: chưa có tệp tải xuống.</small>' +
      '</div></div></div>';
  }

  function renderMsgs() {
    var html = msgs.length ? '<span class="day-label">Hôm nay</span>' : '';
    msgs.forEach(function (m) { html += msgHTML(m); });
    if (userTurns() >= MAX_TURNS) {
      html += '<div class="note" style="align-self:center"><span>Bạn đã nghe thử ' + MAX_TURNS + ' lượt. <a class="link" href="#/register">Đăng ký để lưu lịch sử trong Studio →</a></span></div>';
    }
    els.inner.innerHTML = html;
    // "Xem thêm" cho văn bản dài > 6 dòng
    Array.prototype.forEach.call(els.inner.querySelectorAll('.msg-user'), function (n) {
      var b = n.querySelector('.bubble');
      if (b.scrollHeight > b.clientHeight + 2) n.querySelector('[data-more]').hidden = false;
      else b.classList.remove('clamped');
    });
    drawStatic();
  }

  function drawStatic() {
    Array.prototype.forEach.call(els.inner.querySelectorAll('canvas[data-rib]'), function (cv) {
      var m = find(cv.dataset.rib);
      if (!m) return;
      ui.drawMiniRibbon(cv, m.status === 'loading' ? performance.now() / 1400 : 0, m.status === 'loading' ? 0 : (m.played || 0), m.status === 'loading' ? 0.15 : 0.08, m.seed);
    });
  }
  var loadRaf = 0;
  function loadingLoop() {
    cancelAnimationFrame(loadRaf);
    if (!msgs.some(function (m) { return m.status === 'loading'; }) || !root) return;
    var cvs = els.inner.querySelectorAll('.rplayer.is-loading canvas');
    Array.prototype.forEach.call(cvs, function (cv) { ui.drawMiniRibbon(cv, performance.now() / 1400, 0, 0.15, 1); });
    if (!ui.reduced) loadRaf = requestAnimationFrame(loadingLoop);
  }

  function find(id) { for (var i = 0; i < msgs.length; i++) if (msgs[i].id === id) return msgs[i]; return null; }
  function nearBottom() { var s = els.msgs; return s.scrollHeight - s.scrollTop - s.clientHeight < 120; }
  function toBottom(smooth) {
    els.msgs.scrollTo({ top: els.msgs.scrollHeight, behavior: smooth && !ui.reduced ? 'smooth' : 'auto' });
    els.newBtn.classList.remove('show');
  }

  function submit(e) {
    if (e) e.preventDefault();
    if (VM.audio.isPlaying()) { VM.audio.stop(); return; }
    var text = els.text.value.trim();
    if (!text) { ui.toast('Hãy gõ một câu để ViMuse đọc.'); els.text.focus(); return; }
    if (ui.chars(text) > MAX) { ui.toast('Tối đa ' + MAX + ' ký tự cho bản nghe thử.', 'danger'); return; }
    if (userTurns() >= MAX_TURNS) { ui.toast('Đã đạt ' + MAX_TURNS + ' lượt nghe thử. Đăng ký để tiếp tục trong Studio.'); return; }
    var c = cstate();
    var u = { id: 'u' + Date.now(), role: 'user', text: text, voice: c.voice, tier: c.tier, emotion: c.emotion, at: Date.now() };
    msgs.push(u);
    els.text.value = ''; autosize(); syncCount();
    generate(text, c.voice, c.tier, c.emotion);
  }

  function generate(text, voice, tier, emotion, replaceId) {
    var b;
    if (replaceId) { b = find(replaceId); b.status = 'loading'; }
    else { b = { id: 'b' + Date.now(), role: 'bot', text: text, voice: voice, tier: tier, emotion: emotion, status: 'loading', seed: Math.random() * 10, at: Date.now() }; msgs.push(b); }
    setChat(true);
    renderMsgs(); save();
    toBottom(true);
    loadingLoop();
    var fail = /#lỗi|#loi/i.test(text);
    setTimeout(function () {
      if (!root) return;
      var stick = nearBottom();
      if (fail && !b.retried) { b.status = 'error'; }
      else { b.status = 'done'; b.dur = VM.audio.estimate(text, 1); b.played = 0; }
      renderMsgs(); save();
      if (stick) toBottom(true); else els.newBtn.classList.add('show');
      if (b.status === 'done') playBot(b.id);
    }, 900 + Math.random() * 500);
  }

  function setSendState(playing, p) {
    els.send.querySelector('.send-label').textContent = playing ? 'Dừng' : 'Nghe thử';
    els.send.setAttribute('aria-label', playing ? 'Dừng phát' : 'Nghe thử');
    if (playing) els.send.disabled = false; else syncCount();
  }

  function syncPlayButton(id) {
    var button = els.inner.querySelector('[data-play="' + id + '"]');
    if (!button) return;
    var playing = VM.audio.isPlaying(id);
    button.innerHTML = playIcon(playing);
    button.setAttribute('aria-label', playLabel(playing));
  }

  function playBot(id) {
    var m = find(id);
    if (!m || m.status !== 'done') return;
    if (VM.audio.isPlaying(id)) { VM.audio.stop(); return; }
    var v = D.voice(m.voice);
    var t0 = performance.now();
    VM.audio.play({
      id: id, text: m.text, lang: v.lang, pitch: v.pitch, duration: m.dur, seed: m.seed,
      onProgress: function (p, el, lv) {
        m.played = p;
        var cv = els.inner.querySelector('canvas[data-rib="' + id + '"]');
        if (cv) ui.drawMiniRibbon(cv, (performance.now() - t0) / 600, p, lv, m.seed);
        var tm = els.inner.querySelector('[data-time="' + id + '"]');
        if (tm) tm.textContent = ui.fmtTime(el) + ' / ' + ui.fmtTime(m.dur);
        setSendState(true, p);
      },
      onStop: function () {
        if (!root) return;
        syncPlayButton(id);
        if (m.played >= 1) m.played = 0;
        setSendState(false);
        drawStatic();
      }
    });
    syncPlayButton(id);
    setSendState(true, 0);
  }

  function onMsgsClick(e) {
    var t;
    if ((t = e.target.closest('[data-play]'))) return playBot(t.dataset.play);
    if ((t = e.target.closest('[data-more]'))) {
      var bub = t.closest('.msg-user').querySelector('.bubble');
      var open = bub.classList.toggle('clamped');
      t.textContent = open ? 'Xem thêm' : 'Thu gọn';
      return;
    }
    if ((t = e.target.closest('[data-retry]'))) { var r = find(t.dataset.retry); r.retried = true; return generate(r.text, r.voice, r.tier, r.emotion, r.id); }
    if ((t = e.target.closest('[data-dl]'))) { ui.toast('Prototype: có thể phát giọng thiết bị hoặc waveform mô phỏng; hiện chưa có tệp tải xuống.'); return; }
    if ((t = e.target.closest('[data-reuse]'))) {
      var result = find(t.dataset.reuse);
      if (!result) return;
      els.text.value = result.text;
      autosize();
      els.text.focus();
      els.text.setSelectionRange(els.text.value.length, els.text.value.length);
      syncCount();
      return;
    }
    if ((t = e.target.closest('[data-studio]'))) {
      var sm = find(t.dataset.studio);
      VM.state.tts.text = sm.text; VM.state.tts.voice = sm.voice; VM.state.tts.tier = sm.tier; VM.state.tts.emotion = sm.emotion;
    }
  }

  /* ---------------- Popup nội dung ---------------- */
  function paneFeatures() {
    var features = [
      {
        icon: 'wave',
        title: 'Viết một lần.<br>Kể theo cách riêng.',
        description: 'Chọn giọng đọc, điều chỉnh tốc độ và xem credit ước tính trước khi tạo âm thanh.',
        href: '#/app/tts',
        label: 'Tạo giọng nói'
      },
      {
        icon: 'mic',
        title: 'Giữ lại từng lời<br>quan trọng.',
        description: 'Đưa tệp âm thanh vào Studio để nhận bản chép lời và theo dõi tiến trình xử lý.',
        href: '#/app/stt',
        label: 'Chép lời âm thanh'
      },
      {
        icon: 'code',
        title: 'Đưa giọng nói<br>vào sản phẩm.',
        description: 'Quản lý API key theo workspace, dùng chung credit và theo dõi tác vụ của bạn.',
        href: '#/app/api-keys',
        label: 'Quản lý API key'
      }
    ];
    return '<section class="landing-platform" aria-labelledby="platform-title">' +
      '<h2 class="pane-title" id="platform-title">Từ câu chữ đến âm thanh.<br>Và ngược lại.</h2>' +
      '<p class="pane-lead">Mọi công cụ cần thiết, trong cùng một workspace. Bắt đầu từ điều bạn muốn tạo ra.</p>' +
      '<div class="platform-grid">' + features.map(function (feature) {
        return '<article class="platform-feature">' + icon(feature.icon, 'platform-icon platform-icon-' + feature.icon) +
          '<h3>' + feature.title + '</h3><p>' + feature.description + '</p>' +
          '<a class="link" href="' + feature.href + '">' + feature.label + icon('arrow') + '</a></article>';
      }).join('') + '</div></section>';
  }

  function voiceCard(v, opts) {
    opts = opts || {};
    return '<article class="vcard" data-vcard="' + v.id + '">' +
      '<div class="vcard-top"><div><div class="vcard-name">' + esc(v.name) + '</div><div class="vcard-region">' + esc(v.regionLabel) + '</div></div>' +
      '<span class="badge badge-tier-' + v.tier + '">' + D.TIERS[v.tier].label + '</span></div>' +
      '<div class="vtags">' + v.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<p class="vquote">“' + esc(v.quote) + '”</p>' +
      '<div class="vcard-actions"><button type="button" class="btn btn-ghost btn-sm vplay" data-vplay="' + v.id + '" aria-label="Nghe thử ' + esc(v.name) + '">Nghe thử</button>' +
      '<canvas data-vrib="' + v.id + '" aria-hidden="true"></canvas>' +
      '<button type="button" class="link" data-use-voice="' + v.id + '">' + (opts.useLabel || 'Dùng giọng này') + '</button></div></article>';
  }
  function paneVoices() {
    var list = demoVoices().concat(D.VOICES.filter(function (v) { return !v.demo; }));
    var shown = list.filter(function (v) { return voiceFilter === 'ALL' || v.region === voiceFilter; });
    return '<h2 class="pane-title">Giọng đọc cho từng vùng miền.</h2>' +
      '<p class="pane-lead">Nghe thử miễn phí. Chọn một giọng để gán vào ô soạn thảo.</p>' +
      '<div class="filter-row" role="group" aria-label="Lọc theo vùng">' +
      [{ id: 'ALL', label: 'Tất cả' }].concat(D.REGIONS).map(function (r) {
        return '<button type="button" class="chip" aria-pressed="' + (voiceFilter === r.id) + '" data-vfilter="' + r.id + '">' + r.label + '</button>';
      }).join('') + '</div>' +
      '<div class="vgrid">' + shown.map(function (v) { return voiceCard(v); }).join('') + '</div>' +
      '<p style="margin-top:18px"><a class="link" href="#/app/voices">Xem toàn bộ thư viện trong Studio</a></p>';
  }
  function tierCards() {
    var feats = {
      FAST: [['Giọng mặc định, đọc nhanh', 1], ['Chèn ngắt nghỉ', 1], ['Cảm xúc & phong cách', 0], ['Tách người nói (STT)', 0]],
      STANDARD: [['Giọng tự nhiên 3 miền', 1], ['Chèn ngắt nghỉ & thẻ biểu cảm', 1], ['Cảm xúc & phong cách', 1], ['Tách người nói (STT)', 0]],
      PREMIUM: [['Biểu cảm cao nhất', 1], ['Mọi thẻ biểu cảm', 1], ['Cảm xúc & phong cách', 1], ['Tách người nói (STT)', 1]]
    };
    return '<div class="tiers">' + ['FAST', 'STANDARD', 'PREMIUM'].map(function (id) {
      var t = D.TIERS[id];
      return '<article class="tier' + (id === 'STANDARD' ? ' is-featured' : '') + '">' +
        '<div class="tier-name">' + t.label + (id === 'STANDARD' ? '<span class="badge">Phổ biến</span>' : '') + '</div>' +
        '<div class="tier-price"><b>' + t.rate + '</b><span>credit / ký tự</span></div>' +
        '<p class="muted" style="font-size:14px">' + t.desc + '</p>' +
        '<ul>' + feats[id].map(function (f) { return '<li class="' + (f[1] ? '' : 'off') + '"><span class="feature-state">' + (f[1] ? 'Có' : 'Chưa có') + '</span><span>' + f[0] + '</span></li>'; }).join('') + '</ul>' +
        '<button type="button" class="btn ' + (id === VM.state.tts.tier ? 'btn-primary' : 'btn-ghost') + '" data-studio-tier="' + id + '">' + (id === VM.state.tts.tier ? 'Đang dùng mặc định' : 'Đặt làm mặc định') + '</button>' +
        '</article>';
    }).join('') + '</div>';
  }
  function paneTiers() {
    var plans = [
      {
        id: 'FAST',
        tagline: 'Bắt đầu từ một bản nháp.',
        description: 'Cho thông báo, nội dung ngắn và thử nghiệm ý tưởng.',
        features: ['Giọng đọc mặc định', 'Chèn ngắt nghỉ và chỉnh tốc độ', 'Xuất WAV hoặc MP3 trong Studio']
      },
      {
        id: 'STANDARD',
        tagline: 'Thêm sắc thái cho câu chuyện.',
        description: 'Cho thuyết minh, bài giảng và nội dung sáng tạo.',
        features: ['Giọng đọc tự nhiên 3 miền', 'Chèn ngắt nghỉ và thẻ biểu cảm', 'Tùy chọn cảm xúc và phong cách']
      },
      {
        id: 'PREMIUM',
        tagline: 'Chăm chút từng lời kể.',
        description: 'Cho nội dung cần kiểm soát cách thể hiện chi tiết hơn.',
        features: ['Các tùy chọn của Standard', 'Giọng đọc giàu biểu cảm', 'Tách người nói khi chép lời']
      }
    ];
    return '<section class="landing-pricing" aria-labelledby="pricing-title">' +
      '<h2 class="pane-title" id="pricing-title">Chọn cách bạn muốn kể.</h2>' +
      '<p class="pane-lead">Ba cấp dịch vụ, cùng một đơn vị credit.<br>Ước tính credit hiển thị trước mỗi tác vụ tạo giọng trong Studio.</p>' +
      '<div class="pricing-grid">' + plans.map(function (plan) {
        var tier = D.TIERS[plan.id];
        return '<article class="pricing-plan">' +
          '<div><h3>' + tier.label + '</h3><p class="pricing-tagline">' + plan.tagline + '</p></div>' +
          '<div class="pricing-rate"><strong>' + tier.rate + '</strong> <span>credit / ký tự TTS</span></div>' +
          '<p class="pricing-description">' + plan.description + '</p>' +
          '<ul class="pricing-features" role="list">' + plan.features.map(function (feature) {
            return '<li>' + icon('check') + '<span>' + feature + '</span></li>';
          }).join('') + '</ul>' +
          '<button type="button" class="btn btn-ghost" data-use-tier="' + plan.id + '">Dùng ' + tier.label + '</button>' +
          '</article>';
      }).join('') + '</div>' +
      '<p class="pricing-note">Nghe thử trên trang này không tốn credit. Trong Studio, credit được tạm giữ khi gửi tác vụ và hoàn lại nếu thất bại hoặc bị hủy. Credit nạp thêm không hết hạn, còn credit gói tháng làm mới mỗi chu kỳ.</p>' +
      '</section>';
  }
  function paneDev() {
    return '<div class="dev-cols"><div><h2 class="pane-title">API theo workspace.</h2>' +
      '<p class="pane-lead">Cùng năng lực của Studio, gọi từ ứng dụng của bạn. Tác vụ chạy bất đồng bộ, theo dõi trạng thái qua job id.</p>' +
      '<ul class="dev-list"><li>API key riêng cho từng workspace, thu hồi bất cứ lúc nào</li>' +
      '<li>Credit tạm giữ khi tạo job, hoàn lại khi thất bại</li>' +
      '<li>Lịch sử tác vụ dùng chung với Studio</li></ul>' +
      '<p style="margin-top:22px"><a class="btn btn-primary" href="#/app/api-keys">Quản lý API key</a></p>' +
      '<p class="muted" style="font-size:13px;margin-top:10px">Cần đăng nhập.</p></div>' +
      '<div class="codeblock"><div class="codeblock-head"><span>curl · tạo giọng nói</span><button type="button" class="btn btn-ghost btn-sm" data-copy-code aria-label="Sao chép đoạn mã">Sao chép</button></div>' +
      '<pre id="curl-sample">curl -X POST "$VIMUSE_API/v1/workspaces/$WS/tts/jobs" \\\n  -H <span class="s">"Authorization: Bearer $VIMUSE_KEY"</span> \\\n  -H <span class="s">"Content-Type: application/json"</span> \\\n  -d <span class="s">\'{\n    "text": "Xin chào, đây là ViMuse.[pause=500ms]",\n    "voice_id": "ngoc-minh",\n    "tier": "STANDARD",\n    "emotion": "calm",\n    "format": "wav"\n  }\'</span>\n\n<span class="c"># → { "job_id": "job_…", "status": "QUEUED",\n#     "credits_held": 74 }</span></pre></div></div>';
  }
  var PANES = { 'nen-tang': paneFeatures, 'giong-doc': paneVoices, 'bang-gia': paneTiers, 'developer': paneDev };

  function openPopup(tab, fromEl) {
    opener = fromEl || opener;
    if (location.hash.slice(1) !== tab) { popupPushed = true; location.hash = tab; }
    else syncPopup(tab);
  }

  function syncPopup(tab) {
    if (!root) return;
    if (!tab) { teardownPopup(); return; }
    if (!popup) buildPopup();
    renderTab(tab);
  }

  function buildPopup() {
    var wrap = document.createElement('div');
    wrap.className = 'popup-wrap';
    wrap.innerHTML = '<div class="popup-backdrop"></div>' +
      '<div class="popup glass" role="dialog" aria-modal="true" aria-label="Thông tin ViMuse">' +
      '<div class="popup-head"><span class="popup-grip" aria-hidden="true"></span><div class="tabs" role="tablist">' +
      TABS.map(function (t) { return '<button type="button" class="tab" role="tab" id="tab-' + t.id + '" aria-controls="tabpanel" data-tab="' + t.id + '">' + t.label + '</button>'; }).join('') +
      '</div><button type="button" class="btn btn-ghost btn-sm popup-close" data-close aria-label="Đóng">Đóng</button></div>' +
      '<div class="popup-body scroll" id="tabpanel" role="tabpanel" tabindex="0"></div></div>';
    document.body.appendChild(wrap);
    document.body.classList.add('popup-open');
    root.setAttribute('inert', '');
    popup = { wrap: wrap, body: wrap.querySelector('.popup-body') };
    requestAnimationFrame(function () { wrap.classList.add('in'); });

    wrap.querySelector('.popup-backdrop').addEventListener('click', closePopup);
    wrap.querySelector('[data-close]').addEventListener('click', closePopup);
    wrap.querySelector('.tabs').addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]'); if (!t) return;
      history.replaceState(null, '', '#' + t.dataset.tab);
      renderTab(t.dataset.tab);
    });
    wrap.querySelector('.tabs').addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var ids = TABS.map(function (t) { return t.id; });
      var i = ids.indexOf(popup.tab) + (e.key === 'ArrowRight' ? 1 : -1);
      var id = ids[(i + ids.length) % ids.length];
      history.replaceState(null, '', '#' + id);
      renderTab(id);
      wrap.querySelector('#tab-' + id).focus();
    });
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !document.querySelector('.popover')) { e.preventDefault(); closePopup(); }
      ui.trapFocus(wrap.querySelector('.popup'), e);
    });
    popup.body.addEventListener('click', onPopupClick);
    // Vuốt xuống thanh kéo để đóng (bottom sheet)
    var grip = wrap.querySelector('.popup-head'), y0 = null;
    grip.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; }, { passive: true });
    grip.addEventListener('touchend', function (e) { if (y0 != null && e.changedTouches[0].clientY - y0 > 70) closePopup(); y0 = null; });
  }

  function renderTab(tab) {
    popup.tab = tab;
    Array.prototype.forEach.call(popup.wrap.querySelectorAll('[data-tab]'), function (b) {
      var on = b.dataset.tab === tab;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
    });
    popup.body.setAttribute('aria-labelledby', 'tab-' + tab);
    popup.body.innerHTML = '<div class="tab-panel">' + PANES[tab]() + '</div>';
    popup.body.scrollTop = 0;
    drawVoiceRibbons();
    Array.prototype.forEach.call(root.querySelectorAll('.nav-links [data-popup]'), function (b) {
      if (b.dataset.popup === tab) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    var sel = popup.wrap.querySelector('[aria-selected="true"]');
    if (!popup.wrap.contains(document.activeElement)) setTimeout(function () { sel.focus(); }, 40);
  }

  function drawVoiceRibbons() {
    if (!popup) return;
    Array.prototype.forEach.call(popup.body.querySelectorAll('canvas[data-vrib]'), function (cv) { ui.drawMiniRibbon(cv, 0, 0, 0.05, 3); });
  }

  function previewVoice(btn, v, scope) {
    if (VM.audio.isPlaying('v-' + v.id)) { VM.audio.stop(); return; }
    var card = btn.closest('.vcard'), cv = card.querySelector('canvas'), t0 = performance.now();
    VM.audio.play({
      id: 'v-' + v.id, text: v.quote, lang: v.lang, pitch: v.pitch, seed: 2,
      onProgress: function (p, el, lv) { ui.drawMiniRibbon(cv, (performance.now() - t0) / 600, p, lv, 2); },
      onStop: function () { btn.textContent = 'Nghe thử'; card.classList.remove('is-playing'); ui.drawMiniRibbon(cv, 0, 0, 0.05, 3); }
    });
    btn.textContent = 'Dừng'; card.classList.add('is-playing');
  }

  function onPopupClick(e) {
    var t;
    if ((t = e.target.closest('[data-vfilter]'))) { voiceFilter = t.dataset.vfilter; VM.audio.stop(); renderTab('giong-doc'); return; }
    if ((t = e.target.closest('[data-vplay]'))) { previewVoice(t, D.voice(t.dataset.vplay)); return; }
    if ((t = e.target.closest('[data-use-voice]'))) {
      var v = D.voice(t.dataset.useVoice);
      cstate().voice = v.id;
      if (!v.demo) ui.toast('Đã chọn ' + v.name + ' cho ô soạn thảo.', 'ok');
      VM.audio.stop(); closePopup(); syncChips();
      setTimeout(function () { els.text.focus(); }, 260);
      return;
    }
    if ((t = e.target.closest('[data-use-tier]'))) { setTier(t.dataset.useTier); closePopup(); ui.toast('Đã đặt tier ' + D.TIERS[t.dataset.useTier].label + '.', 'ok'); return; }
    if ((t = e.target.closest('[data-copy-code]'))) {
      var txt = popup.body.querySelector('#curl-sample').textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { ui.toast('Đã sao chép đoạn mã.', 'ok'); }, function () { ui.toast('Không sao chép được.'); });
      return;
    }
    if (e.target.closest('a[href^="#/"]')) { teardownPopup(true); }
  }

  function closePopup() {
    if (!popup) return;
    if (popupPushed) { popupPushed = false; history.back(); }
    else { history.replaceState(null, '', location.pathname + location.search); teardownPopup(); }
  }

  function teardownPopup(skipFocus) {
    if (!popup) return;
    var p = popup; popup = null;
    if (VM.audio.currentId() && String(VM.audio.currentId()).indexOf('v-') === 0) VM.audio.stop();
    p.wrap.classList.remove('in');
    document.body.classList.remove('popup-open');
    setTimeout(function () { p.wrap.remove(); }, 220);
    if (root) {
      root.removeAttribute('inert');
      Array.prototype.forEach.call(root.querySelectorAll('[aria-current]'), function (b) { b.removeAttribute('aria-current'); });
      if (!skipFocus && opener && document.contains(opener)) { var o = opener; setTimeout(function () { o.focus(); }, 30); }
    }
    opener = null;
  }

  /* ---------------- Mount ---------------- */
  function mount(container, tab) {
    container.innerHTML = render();
    root = container.querySelector('#landing');
    if (firstMount) {
      root.classList.add('anim');
      setTimeout(function () { if (root) root.classList.remove('anim'); }, 2600);
      firstMount = false;
    }
    els = {
      form: root.querySelector('#composer'), text: root.querySelector('#composer-text'), count: root.querySelector('#composer-count'),
      send: root.querySelector('#send'), msgs: root.querySelector('#msgs'), inner: root.querySelector('#msgs-inner'),
      newBtn: root.querySelector('#new-msg'), sheet: root.querySelector('#sheet'), burger: root.querySelector('#burger')
    };
    VM.stage.setMode('landing');
    syncChips(); autosize(); syncCount();

    els.form.addEventListener('submit', submit);
    els.form.addEventListener('click', onComposerClick);
    els.text.addEventListener('input', function () { autosize(); syncCount(); });
    els.text.addEventListener('focus', syncCount);
    els.text.addEventListener('blur', syncCount);
    els.text.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
    });
    els.msgs.addEventListener('scroll', function () { if (nearBottom()) els.newBtn.classList.remove('show'); }, { passive: true });
    els.newBtn.addEventListener('click', function () { toBottom(true); });
    els.inner.addEventListener('click', onMsgsClick);

    root.addEventListener('click', function (e) {
      var p = e.target.closest('[data-popup]');
      if (!p) return;
      var fromSheet = !!p.closest('.sheet');
      if (fromSheet) { toggleSheet(false); opener = els.burger; } else opener = p;
      openPopup(p.dataset.popup, opener);
    });
    els.burger.addEventListener('click', function () { toggleSheet(!els.sheet.classList.contains('open')); });

    // Bàn phím ảo: giữ composer ngay trên bàn phím
    if (window.visualViewport) {
      vvHandler = function () {
        if (!root) return;
        var vv = window.visualViewport;
        root.style.height = vv.height + 'px';
        root.style.transform = vv.offsetTop ? 'translateY(' + vv.offsetTop + 'px)' : '';
      };
      window.visualViewport.addEventListener('resize', vvHandler);
      window.visualViewport.addEventListener('scroll', vvHandler);
    }

    msgs = ui.sget(STORE, []).filter(function (m) { return m.status !== 'loading'; });
    msgs.forEach(function (m) { if (m.role === 'bot') m.played = 0; });
    if (msgs.length) { els.text.value = ''; autosize(); syncCount(); setChat(true); renderMsgs(); toBottom(false); } else setChat(false);

    if (tab) syncPopup(tab);
  }

  function toggleSheet(open) {
    els.sheet.classList.toggle('open', open);
    els.burger.setAttribute('aria-expanded', open);
    els.burger.textContent = open ? 'Đóng' : 'Menu';
    els.burger.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  }

  function unmount() {
    VM.audio.stop(true);
    teardownPopup(true);
    cancelAnimationFrame(loadRaf);
    if (vvHandler && window.visualViewport) {
      window.visualViewport.removeEventListener('resize', vvHandler);
      window.visualViewport.removeEventListener('scroll', vvHandler);
    }
    document.body.dataset.chat = '0';
    root = null;
  }

  VM.landing = {
    mount: mount, unmount: unmount, syncPopup: syncPopup, TABS: TABS,
    isMounted: function () { return !!root; },
    voiceCard: voiceCard, tierCards: tierCards,
    clearChat: function () { msgs = []; save(); }
  };
})();
