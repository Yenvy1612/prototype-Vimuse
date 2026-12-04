/* ViMuse prototype — Đăng nhập / Đăng ký / Xác minh email / Onboarding (mô phỏng, không gửi dữ liệu đi đâu) */
(function () {
  'use strict';
  var VM = window.VM, ui = VM.ui, icon = ui.icon;
  var hiddenPasswordIcon = '<img class="password-toggle-icon" src="assets/icons/hide.png" alt="">';
  var visiblePasswordIcon = '<img class="password-toggle-icon" src="assets/icons/view.png" alt="">';

  var VIEWS = {
    login: function () {
      return '<h1>Chào mừng trở lại</h1><p class="lead">Đăng nhập để mở ViMuse Studio.</p>' +
        '<form data-form="login" novalidate>' +
        '<label class="field"><span>Email</span><input class="input" type="email" name="email" autocomplete="email" placeholder="ban@congty.vn" required></label>' +
        '<div class="field"><span class="field-row"><label for="auth-password">Mật khẩu</label><a href="#/login" data-forgot>Quên mật khẩu?</a></span>' +
        '<span class="password-control"><input class="input" id="auth-password" type="password" name="password" autocomplete="current-password" required minlength="8">' +
        '<button class="password-toggle" type="button" data-password-toggle aria-label="Hiện mật khẩu" aria-controls="auth-password">' + hiddenPasswordIcon + '</button></span></div>' +
        '<p class="form-err" role="alert" style="color:var(--danger);font-size:13.5px;margin-top:10px" hidden></p>' +
        '<button class="btn btn-primary btn-block" type="submit">Đăng nhập</button></form>' +
        '<p class="auth-alt">Chưa có tài khoản? <a class="link" href="#/register">Tạo tài khoản</a></p>' +
        '<div class="note" style="margin-top:18px">' + icon('info') + '<span>Tài khoản dùng thử: <b>demo@vimuse.test</b> / <b>ViMuse@2026</b>' +
        '<br><button type="button" class="link" data-fill-demo style="margin-top:4px">Điền sẵn tài khoản dùng thử</button></span></div>';
    },
    register: function () {
      return '<h1>Tạo tài khoản ViMuse</h1><p class="lead">Mỗi ý tưởng đều có một giọng nói riêng.</p>' +
        '<form data-form="register" novalidate>' +
        '<label class="field"><span>Họ và tên</span><input class="input" type="text" name="name" autocomplete="name" required></label>' +
        '<label class="field"><span>Email</span><input class="input" type="email" name="email" autocomplete="email" placeholder="ban@congty.vn" required></label>' +
        '<div class="field"><label for="auth-password">Mật khẩu</label><span class="password-control">' +
        '<input class="input" id="auth-password" type="password" name="password" autocomplete="new-password" required minlength="8" placeholder="Tối thiểu 8 ký tự">' +
        '<button class="password-toggle" type="button" data-password-toggle aria-label="Hiện mật khẩu" aria-controls="auth-password">' + hiddenPasswordIcon + '</button></span></div>' +
        '<label class="check"><input type="checkbox" name="terms" required><span>Tôi đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư.</span></label>' +
        '<p class="form-err" role="alert" style="color:var(--danger);font-size:13.5px;margin-top:10px" hidden></p>' +
        '<button class="btn btn-primary btn-block" type="submit">Tạo tài khoản</button></form>' +
        '<p class="auth-alt">Đã có tài khoản? <a class="link" href="#/login">Đăng nhập</a></p>';
    },
    'verify-email': function () {
      return '<h1>Xác minh email</h1><p class="lead">Nhập mã 6 số đã gửi tới email của bạn.<br><small>(Prototype: nhập 6 số bất kỳ)</small></p>' +
        '<form data-form="verify" novalidate><div class="otp">' +
        [0, 1, 2, 3, 4, 5].map(function (i) { return '<input class="input" inputmode="numeric" maxlength="1" aria-label="Chữ số ' + (i + 1) + '">'; }).join('') +
        '</div><button class="btn btn-primary btn-block" type="submit">Xác minh</button></form>' +
        '<p class="auth-alt"><button type="button" class="link" data-resend>Gửi lại mã</button></p>';
    },
    onboarding: function () {
      return '<h1>Bạn sẽ dùng ViMuse cho việc gì?</h1><p class="lead">Chúng tôi gợi ý giọng và tier phù hợp.</p>' +
        '<form data-form="onboarding"><div class="filter-row" style="justify-content:center;margin-top:0">' +
        ['Video & quảng cáo', 'Sách nói', 'Bài giảng', 'Podcast', 'Chép lời cuộc họp', 'Tích hợp API'].map(function (x) {
          return '<button type="button" class="chip" aria-pressed="false" data-toggle>' + x + '</button>';
        }).join('') + '</div>' +
        '<label class="field" style="margin-top:20px"><span>Tên workspace</span><input class="input" name="ws" value="Cá nhân"></label>' +
        '<button class="btn btn-primary btn-block" type="submit">Vào Studio' + icon('arrow') + '</button></form>';
    }
  };

  function mount(container, view) {
    if ((view === 'verify-email' || view === 'onboarding') && !VM.session.pending()) { location.replace('#/register'); return; }
    VM.stage.setMode('auth');
    container.innerHTML = '<main class="auth anim" id="main" tabindex="-1">' +
      ui.themeToggle('auth-theme-toggle') +
      '<span class="a-brand">' + ui.brand('#/') + '</span>' +
      '<section class="auth-card glass a-panel">' + VIEWS[view]() + '</section>' +
      '</main>';
    var main = container.querySelector('.auth');
    setTimeout(function () { main.classList.remove('anim'); }, 2000);
    var form = main.querySelector('form');
    var first = form.querySelector('input');
    if (first && window.innerWidth > 600) setTimeout(function () { first.focus(); }, 500);

    main.addEventListener('click', function (e) {
      var t = e.target.closest('[data-toggle]');
      if (t) t.setAttribute('aria-pressed', t.getAttribute('aria-pressed') !== 'true');
      var passwordToggle = e.target.closest('[data-password-toggle]');
      if (passwordToggle) {
        var passwordInput = form.querySelector('[name="password"]');
        var revealPassword = passwordInput.type === 'password';
        passwordInput.type = revealPassword ? 'text' : 'password';
        passwordToggle.innerHTML = revealPassword ? visiblePasswordIcon : hiddenPasswordIcon;
        passwordToggle.setAttribute('aria-label', revealPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      }
      if (e.target.closest('[data-forgot]')) { e.preventDefault(); ui.toast('Prototype: luồng quên mật khẩu chưa có.'); }
      if (e.target.closest('[data-resend]')) ui.toast('Đã gửi lại mã (mô phỏng).', 'ok');
      if (e.target.closest('[data-fill-demo]')) {
        var d = VM.data.DEMO_ACCOUNTS[0];
        form.querySelector('[name="email"]').value = d.email;
        form.querySelector('[name="password"]').value = d.password;
        form.querySelector('[type="submit"]').focus();
      }
    });

    if (view === 'verify-email') {
      var boxes = form.querySelectorAll('.otp input');
      Array.prototype.forEach.call(boxes, function (b, i) {
        b.addEventListener('input', function () { b.value = b.value.replace(/\D/g, ''); if (b.value && boxes[i + 1]) boxes[i + 1].focus(); });
        b.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !b.value && boxes[i - 1]) boxes[i - 1].focus(); });
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = form.querySelector('.form-err');
      if (view === 'login' || view === 'register') {
        var bad = Array.prototype.filter.call(form.querySelectorAll('input[required]'), function (i) { return !i.checkValidity(); })[0];
        if (bad) {
          err.hidden = false;
          err.textContent = bad.type === 'email' ? 'Email chưa đúng định dạng.' : bad.type === 'password' ? 'Mật khẩu cần tối thiểu 8 ký tự.' : bad.type === 'checkbox' ? 'Vui lòng đồng ý với điều khoản.' : 'Vui lòng điền đầy đủ thông tin.';
          bad.focus(); return;
        }
      }
      if (view === 'verify-email') {
        var code = Array.prototype.map.call(form.querySelectorAll('.otp input'), function (i) { return i.value; }).join('');
        if (code.length < 6) { ui.toast('Nhập đủ 6 chữ số.'); return; }
      }
      var fd = function (n) { var el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
      if (view === 'login' && !VM.session.login(fd('email'), form.querySelector('[name="password"]').value)) {
        err.hidden = false; err.textContent = 'Email hoặc mật khẩu không đúng.';
        form.querySelector('[name="password"]').select(); return;
      }
      if (view === 'register') {
        if (VM.session.find(fd('email'))) { err.hidden = false; err.textContent = 'Email này đã có tài khoản. Hãy đăng nhập.'; return; }
        var nm = fd('name');
        VM.session.register({ email: fd('email'), password: form.querySelector('[name="password"]').value, name: nm, role: 'Chủ sở hữu',
          initials: nm.split(/\s+/).map(function (w) { return w.charAt(0); }).slice(-2).join('').toUpperCase() || 'U' });
      }
      var btn = form.querySelector('[type="submit"]');
      btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Đang xử lý…';
      setTimeout(function () {
        if (view === 'register') location.hash = '#/verify-email';
        else if (view === 'verify-email') location.hash = '#/onboarding';
        else if (view === 'onboarding') {
          VM.session.activatePending();
          var wsName = fd('ws'); if (wsName) VM.data.WORKSPACES[0].name = wsName;
          location.hash = '#/app/overview';
        }
        else { var c = VM.session.current(); ui.toast('Xin chào, ' + c.name + '!', 'ok'); location.hash = VM.session.takeNext() || '#/app/overview'; }
      }, 650);
    });
  }

  VM.auth = { mount: mount, VIEWS: VIEWS };
})();
