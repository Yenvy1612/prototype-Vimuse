/* ViMuse prototype — nền "dải lụa âm thanh"
   Dựa trên ảnh/video Wave: một gói sóng gồm nhiều dải lụa tím → cyan xoắn quanh
   đường chân trời mảnh chạy hết chiều ngang, nền gần như đen.
   - Lớp glow: vẽ ở 1/4 độ phân giải rồi phóng to (tạo độ nhòe rẻ).
   - Lớp sắc nét: mặt dải mờ + mép sáng 1px.
   - Phản ứng chuột: khi con trỏ tới gần đường sóng, dải sóng lan tới vị trí chuột,
     phồng lên và uốn về phía con trỏ; rê nhanh tạo gợn sóng lan ra hai bên.
   - Âm thanh: setLevel(0–1) làm biên độ tăng theo âm lượng. */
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

  /* Dải lụa: k = số chu kỳ trên chiều rộng gói, sp = tốc độ pha, tw = độ xoắn,
     wid = bề rộng tối đa (theo h), hue = 0 tím-hồng → 1 cyan */
  var RIBBONS = [
    { amp: 1.00, k: 2.1, sp: 0.85, ph: 0.0, tw: 0.55, wid: 0.030, hue: 0.15, a: 0.95 },
    { amp: 0.86, k: 2.6, sp: -0.62, ph: 1.7, tw: 0.70, wid: 0.022, hue: 0.45, a: 0.85 },
    { amp: 0.74, k: 1.7, sp: 0.48, ph: 3.1, tw: 0.40, wid: 0.036, hue: 0.05, a: 0.75 },
    { amp: 0.62, k: 3.1, sp: -0.95, ph: 4.4, tw: 0.90, wid: 0.016, hue: 0.80, a: 0.90 },
    { amp: 0.92, k: 2.35, sp: 0.70, ph: 5.6, tw: 0.62, wid: 0.020, hue: 0.60, a: 0.70 },
    { amp: 0.50, k: 1.35, sp: -0.38, ph: 2.4, tw: 0.35, wid: 0.044, hue: 0.30, a: 0.55 }
  ];

  /* Bảng màu: tím-hồng → tím ViMuse → xanh → cyan */
  var PAL = [[196, 92, 255], [150, 78, 255], [112, 92, 255], [70, 170, 255], [94, 232, 255]];
  function col(t, a) {
    t = Math.max(0, Math.min(0.9999, t)) * (PAL.length - 1);
    var i = Math.floor(t), f = t - i, c0 = PAL[i], c1 = PAL[i + 1];
    return 'rgba(' + Math.round(c0[0] + (c1[0] - c0[0]) * f) + ',' + Math.round(c0[1] + (c1[1] - c0[1]) * f) + ',' +
      Math.round(c0[2] + (c1[2] - c0[2]) * f) + ',' + a.toFixed(3) + ')';
  }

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
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    level += (target - level) * (1 - Math.exp(-dt / 0.12));
    T += reduced ? 0 : dt * speedBoost * (1 + level * 1.4);

    var g = geom(), x0 = g.x0, ww = g.ww, cy = g.cy;
    var steps = Math.max(90, Math.min(220, Math.round(ww / 7)));

    // ảnh hưởng của con trỏ: gần đường sóng theo chiều dọc
    var near = ptr.inside ? Math.max(0, 1 - Math.abs(ptr.y - cy) / (h * 0.30)) : 0;
    if (reduced) near = 0;
    ptr.infl += (near - ptr.infl) * (1 - Math.exp(-dt / 0.22));
    if (ptr.infl < 0.001 && !ptr.inside) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt / 0.10));
    ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt / 0.14));
    var R = Math.max(130, ww * 0.10);
    var pull = Math.max(-h * 0.16, Math.min(h * 0.16, ptr.sy - cy));

    ripples = ripples.filter(function (r) { return T - r.t < 2.4; });

    var A = h * 0.072 * baseScale * (1 + level * 1.7);
    var W = h * baseScale;
    var center = 0.46, sigma = 0.21;

    // chuẩn bị hình bao, độ lệch dọc, cường độ sáng cho từng điểm
    var xs = new Float32Array(steps + 1), env = new Float32Array(steps + 1), off = new Float32Array(steps + 1), lit = new Float32Array(steps + 1);
    for (var i = 0; i <= steps; i++) {
      var u = i / steps, x = x0 + u * ww;
      var base = Math.exp(-Math.pow((u - center) / sigma, 2)) * Math.pow(Math.sin(Math.PI * u), 0.6);
      var bump = ptr.infl * Math.exp(-Math.pow((x - ptr.sx) / R, 2));
      var e = base + bump * (1.05 - 0.55 * base);
      var rip = 0;
      for (var q = 0; q < ripples.length; q++) {
        var rp = ripples[q], age = T - rp.t, front = 460 * age, dxr = Math.abs(x - rp.x) - front;
        rip += rp.a * Math.exp(-age * 1.5) * Math.sin(dxr / 34) * Math.exp(-Math.pow(dxr / 130, 2));
      }
      xs[i] = x;
      env[i] = e * (1 + 0.45 * bump);
      off[i] = pull * 0.42 * bump + rip * h * 0.045;
      lit[i] = 1 + bump * 0.9;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    gctx.setTransform(GS, 0, 0, GS, 0, 0);
    gctx.clearRect(0, 0, w, h);
    if (mode === 'app') return;

    ctx.globalCompositeOperation = 'lighter';
    gctx.globalCompositeOperation = 'lighter';

    var up = new Float32Array(steps + 1), lo = new Float32Array(steps + 1), mid = new Float32Array(steps + 1);
    for (var r = 0; r < RIBBONS.length; r++) {
      var rb = RIBBONS[r];
      for (var j = 0; j <= steps; j++) {
        var uu = j / steps;
        var th = uu * Math.PI * 2 * rb.k - T * rb.sp + rb.ph;
        var c = cy + off[j] + Math.sin(th) * A * rb.amp * env[j] + Math.sin(th * 0.5 + T * 0.4 + r) * A * 0.18 * env[j];
        var hw = W * rb.wid * env[j] * (0.15 + 0.85 * Math.abs(Math.sin(th * 0.5 + rb.tw * 3 + T * 0.3)));
        mid[j] = c; up[j] = c - hw; lo[j] = c + hw;
      }

      // gradient ngang theo sắc độ của dải
      var gf = ctx.createLinearGradient(x0, 0, w, 0), ge = ctx.createLinearGradient(x0, 0, w, 0), gg = ctx.createLinearGradient(x0, 0, w, 0);
      for (var s = 0; s <= 4; s++) {
        var p = s / 4, hue = Math.min(1, Math.max(0, p * 0.85 + rb.hue * 0.35 - 0.05));
        gf.addColorStop(p, col(hue, 0.13 * rb.a));
        ge.addColorStop(p, col(hue, 0.62 * rb.a));
        gg.addColorStop(p, col(hue, 0.34 * rb.a));
      }

      // mặt dải (sắc nét) + bản glow
      [ctx, gctx].forEach(function (cx, isGlow) {
        cx.beginPath(); cx.moveTo(xs[0], up[0]);
        for (var a = 1; a <= steps; a++) cx.lineTo(xs[a], up[a]);
        for (var b = steps; b >= 0; b--) cx.lineTo(xs[b], lo[b]);
        cx.closePath();
        cx.fillStyle = isGlow ? gg : gf;
        cx.fill();
      });

      // mép sáng
      ctx.strokeStyle = ge; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(xs[0], up[0]);
      for (var m = 1; m <= steps; m++) ctx.lineTo(xs[m], up[m]);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xs[0], lo[0]);
      for (var n = 1; n <= steps; n++) ctx.lineTo(xs[n], lo[n]);
      ctx.stroke();

      // lõi sáng ở dải nổi bật (điểm cyan/trắng trên đỉnh sóng như trong ảnh)
      if (r === 0 || r === 3) {
        ctx.lineWidth = r === 0 ? 1.4 : 1.1;
        ctx.strokeStyle = r === 0 ? 'rgba(230,214,255,.55)' : 'rgba(150,236,255,.6)';
        ctx.beginPath();
        for (var k2 = 0; k2 <= steps; k2++) {
          var yk = mid[k2] - (r === 0 ? 0 : (up[k2] - mid[k2]) * -0.6);
          if (k2 === 0) ctx.moveTo(xs[k2], yk); else ctx.lineTo(xs[k2], yk);
        }
        ctx.globalAlpha = 0.85;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    // vệt sáng quanh con trỏ (trên lớp glow)
    if (ptr.infl > 0.02) {
      var gy = cy + pull * 0.35;
      var rg = gctx.createRadialGradient(ptr.sx, gy, 0, ptr.sx, gy, R * 1.1);
      rg.addColorStop(0, 'rgba(170,120,255,' + (0.42 * ptr.infl).toFixed(3) + ')');
      rg.addColorStop(0.5, 'rgba(90,150,255,' + (0.14 * ptr.infl).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      gctx.fillStyle = rg;
      gctx.fillRect(ptr.sx - R * 1.2, gy - R * 1.2, R * 2.4, R * 2.4);
    }

    // đường chân trời chạy hết chiều ngang
    var hl = ctx.createLinearGradient(x0, 0, w, 0);
    hl.addColorStop(0, 'rgba(176,92,255,.28)');
    hl.addColorStop(0.3, 'rgba(196,120,255,.75)');
    hl.addColorStop(0.55, 'rgba(200,180,255,.70)');
    hl.addColorStop(0.8, 'rgba(94,222,255,.72)');
    hl.addColorStop(1, 'rgba(94,222,255,.30)');
    ctx.strokeStyle = hl; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (var z = 0; z <= steps; z++) { var yz = cy + off[z] * 0.6; if (z === 0) ctx.moveTo(xs[z], yz); else ctx.lineTo(xs[z], yz); }
    ctx.stroke();
    gctx.strokeStyle = hl; gctx.lineWidth = 7;
    gctx.beginPath(); gctx.moveTo(x0, cy); gctx.lineTo(w, cy); gctx.stroke();

    // ghép lớp glow (phóng to → nhòe tự nhiên)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(glow, 0, 0, glow.width, glow.height, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function tick(now) {
    draw(now);
    raf = 0;
    if (!document.hidden && (!reduced)) raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf && !document.hidden && !reduced) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  resize();
  draw(performance.now());
  kick();
  window.addEventListener('resize', function () { resize(); draw(performance.now()); });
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
    },
    setLevel: function (v) { target = Math.max(0, Math.min(1, v || 0)); },
    setSpeed: function (s) { speedBoost = s || 1; }
  };
})();
