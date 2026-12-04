/* ViMuse prototype — router theo hash
   #/                       → landing
   #nen-tang|#giong-doc|#bang-gia|#developer → landing + popup tab
   #/login #/register #/verify-email #/onboarding → auth
   #/app/<trang>            → Studio */
(function () {
  'use strict';
  var VM = window.VM;
  var app = document.getElementById('app');
  var current = null; // 'landing' | 'auth' | 'studio'
  var POPUPS = VM.landing.TABS.map(function (t) { return t.id; });
  var AUTH = ['login', 'register', 'verify-email', 'onboarding'];

  function leave(next) {
    if (current === next) return;
    VM.ui.closePopover(false);
    if (current === 'landing') VM.landing.unmount();
    if (current === 'studio') VM.studio.unmount();
    current = next;
  }

  function route() {
    var h = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (!h || h === '/' || POPUPS.indexOf(h) >= 0) {
      var tab = POPUPS.indexOf(h) >= 0 ? h : null;
      if (current === 'landing' && VM.landing.isMounted()) { VM.landing.syncPopup(tab); return; }
      leave('landing');
      document.title = 'ViMuse — Build with voice.';
      VM.landing.mount(app, tab);
      return;
    }
    var m;
    if ((m = h.match(/^\/([\w-]+)$/)) && AUTH.indexOf(m[1]) >= 0) {
      if ((m[1] === 'login' || m[1] === 'register') && VM.session.current()) { location.replace('#/app/overview'); return; }
      leave('auth');
      document.title = ({ login: 'Đăng nhập', register: 'Tạo tài khoản', 'verify-email': 'Xác minh email', onboarding: 'Bắt đầu' })[m[1]] + ' — ViMuse';
      VM.auth.mount(app, m[1]);
      focusMain();
      return;
    }
    if ((m = h.match(/^\/app(?:\/([\w-]+))?/))) {
      if (!VM.session.current()) {
        VM.session.setNext('#' + h);
        VM.ui.toast('Đăng nhập để mở ViMuse Studio.');
        location.replace('#/login');
        return;
      }
      leave('studio');
      VM.studio.mount(app, m[1] || 'overview');
      focusMain();
      return;
    }
    location.replace('#/');
  }

  function focusMain() {
    var main = document.getElementById('main');
    if (main && document.activeElement === document.body) main.focus({ preventScroll: true });
  }

  window.addEventListener('hashchange', route);
  route();
})();
