/* ViMuse prototype — audio-driven backdrop and pointer interaction. */
(function () {
  'use strict';
  var VM = window.VM;
  var canvas = document.querySelector('.stage-canvas');
  var ctx = canvas && canvas.getContext('2d');
  if (!ctx) { VM.stage = { setMode: function () {}, setLevel: function () {}, setSpeed: function () {} }; return; }

  var reduced = VM.ui.reduced;
  var glow = document.createElement('canvas');
  var gctx = glow.getContext('2d');
  var GS = 0.25;                       // tỉ lệ lớp glow

  var w = 0, h = 0, dpr = 1, raf = 0, last = performance.now(), T = 0;
  var mode = 'landing', baseScale = 1;
  var target = 0, level = 0, speedBoost = 1;

  /* Con trỏ (đã làm mượt) */
  var ptr = { x: -9999, y: -9999, sx: 0, sy: 0, inside: false, infl: 0, lastSpawnX: null, lastT: 0, lastX: 0 };
  var ripples = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    glow.width = Math.max(1, Math.round(w * GS)); glow.height = Math.max(1, Math.round(h * GS));
  }

  function geom() {
    var x0 = mode === 'app-ribbon' && w > 900 ? 248 : 0;
    return { x0: x0, ww: w - x0, cy: h * (mode === 'app-ribbon' ? 0.88 : 0.40) };
  }

  /* ---------- con trỏ ---------- */
  function onMove(e) {
    var now = performance.now();
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.inside = true;
    var g = geom();
    var near = 1 - Math.abs(ptr.y - g.cy) / (h * 0.22);
    var dx = Math.abs(ptr.x - (ptr.lastSpawnX == null ? ptr.x : ptr.lastSpawnX));
    var v = Math.abs(ptr.x - ptr.lastX) / Math.max(1, now - ptr.lastT) * 1000; // px/s
    ptr.lastX = ptr.x; ptr.lastT = now;
    if (near > 0.15 && !reduced && (ptr.lastSpawnX == null || dx > 70) && v > 250) {
      ripples.push({ x: ptr.x, t: T, a: Math.min(1, v / 1600) * near });
      if (ripples.length > 7) ripples.shift();
      ptr.lastSpawnX = ptr.x;
    }
    kick();
  }
  function onLeave() { ptr.inside = false; ptr.lastSpawnX = null; }
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);
  document.documentElement.addEventListener('mouseleave', onLeave);

  /* ---------- vẽ ---------- */
  function draw(now) {
    var dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (mode === 'app') return;

    level += (target - level) * (1 - Math.exp(-dt / 0.12));
    T += reduced ? 0 : dt * speedBoost * (1 + level * 0.95);

    var g = geom();
    var near = !reduced && ptr.inside ? Math.max(0, 1 - Math.abs(ptr.y - g.cy) / (h * 0.30)) : 0;
    ptr.infl += (near - ptr.infl) * (1 - Math.exp(-dt / 0.22));
    if (ptr.infl < 0.001 && !ptr.inside) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt / 0.10));
    ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt / 0.14));
    var radius = Math.max(110, g.ww * 0.10);
    var pull = Math.max(-h * 0.10, Math.min(h * 0.10, ptr.sy - g.cy));
    var light = document.documentElement.dataset.theme === 'light';

    ripples = ripples.filter(function (r) { return T - r.t < 2.4; });
    gctx.setTransform(GS, 0, 0, GS, 0, 0);
    gctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = light ? 'source-over' : 'screen';
    gctx.globalCompositeOperation = ctx.globalCompositeOperation;

    VM.ribbon.draw(ctx, {
      left: g.x0,
      width: g.ww,
      center: g.cy,
      amplitude: Math.min(h * 0.092, g.ww * 0.16) * baseScale * (1 + level * 0.95),
      steps: Math.max(76, Math.min(164, Math.round(g.ww / 9))),
      seed: 0,
      time: T,
      glow: gctx,
      light: light,
      influence: function (point, taper) {
        var bump = ptr.infl * Math.exp(-Math.pow((point.x - ptr.sx) / radius, 2)) * taper;
        var ripple = 0;
        for (var i = 0; i < ripples.length; i++) {
          var wave = ripples[i], age = T - wave.t;
          var front = Math.abs(point.x - wave.x) - 385 * age;
          ripple += wave.a * Math.exp(-age * 1.7) * Math.sin(front / 37) * Math.exp(-Math.pow(front / 115, 2));
        }
        point.envelope += bump * 0.37;
        point.shift = pull * 0.54 * bump + ripple * taper * h * 0.025;
      }
    });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = light ? 0.46 : 0.85;
    ctx.drawImage(glow, 0, 0, glow.width, glow.height, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function tick(now) {
    draw(now);
    raf = 0;
    if (!document.hidden && !reduced && mode !== 'app') raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf && !document.hidden && !reduced && mode !== 'app') { last = performance.now(); raf = requestAnimationFrame(tick); } }

  resize();
  draw(performance.now());
  kick();
  window.addEventListener('resize', function () { resize(); draw(performance.now()); });
  if (reduced) {
    new MutationObserver(function () { draw(performance.now()); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick();
  });

  VM.stage = {
    /* landing: đủ; auth: biên độ thấp; app-ribbon: dải sóng thấp ở đáy (TTS/STT); app: tắt */
    setMode: function (m) {
      mode = m;
      baseScale = m === 'auth' ? 0.55 : m === 'app-ribbon' ? 0.6 : 1;
      document.body.dataset.stage = m;
      ripples = [];
      draw(performance.now());
      kick();
    },
    setLevel: function (v) { target = Math.max(0, Math.min(1, v || 0)); },
    setSpeed: function (s) { speedBoost = s || 1; }
  };
})();
