/* ViMuse prototype — phát âm thanh MÔ PHỎNG.
   Không gọi backend. Nếu trình duyệt có giọng đọc hệ thống đúng ngôn ngữ (vi-VN / en)
   thì dùng speechSynthesis để nghe thử; luôn sinh "mức âm lượng" giả lập theo âm tiết
   để ribbon nền và player phản ứng (bản thật dùng AnalyserNode). */
(function () {
  'use strict';
  var VM = window.VM;
  var current = null;

  function cleanText(text) { return String(text || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function estimate(text, speed) {
    var pauses = 0;
    String(text || '').replace(/\[pause=(\d+)ms\]/g, function (_, ms) { pauses += (+ms) / 1000; return ''; });
    var n = Array.from(cleanText(text)).length;
    return Math.max(1.6, n * 0.064 / (speed || 1) + pauses);
  }

  function pickVoice(lang) {
    if (!('speechSynthesis' in window)) return null;
    var list = window.speechSynthesis.getVoices() || [];
    var want = lang === 'en' ? /^en/i : /^vi/i;
    for (var i = 0; i < list.length; i++) if (want.test(list[i].lang)) return list[i];
    return null;
  }
  if ('speechSynthesis' in window) { try { window.speechSynthesis.getVoices(); } catch (e) { /* noop */ } }

  /* Hàm "âm lượng" giả lập: âm tiết ~ 5.5/giây, có khoảng lặng ở dấu câu */
  function levelAt(t, seed) {
    var syl = Math.abs(Math.sin(t * Math.PI * 5.5 + seed));
    var phrase = 0.55 + 0.45 * Math.sin(t * 1.3 + seed * 0.7);
    var gap = (Math.sin(t * 0.9 + seed) > 0.93) ? 0.15 : 1;
    return Math.max(0, Math.min(1, (0.25 + 0.75 * syl) * phrase * gap));
  }

  function stop(silent) {
    if (!current) return;
    var c = current; current = null;
    cancelAnimationFrame(c.raf);
    if (c.utter && 'speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) { /* noop */ } }
    VM.stage.setLevel(0);
    if (!silent && c.onEnd) c.onEnd(false);
    if (c.onStop) c.onStop();
  }

  function play(o) {
    stop();
    var dur = o.duration || estimate(o.text, o.speed);
    var seed = (o.seed != null ? o.seed : Math.random() * 10);
    var startAt = performance.now();
    var c = { id: o.id, onEnd: o.onEnd, onStop: o.onStop, dur: dur, raf: 0, utter: null, spokenDone: false };
    current = c;

    var v = o.speak === false ? null : pickVoice(o.lang);
    if (v) {
      try {
        var u = new SpeechSynthesisUtterance(cleanText(o.text));
        u.voice = v; u.lang = v.lang; u.rate = o.speed || 1; u.pitch = o.pitch || 1;
        u.onend = function () { c.spokenDone = true; };
        c.utter = u;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      } catch (e) { c.utter = null; }
    }

    function frame(now) {
      if (current !== c) return;
      // All callbacks in a frame share a timestamp, which can precede startAt.
      var el = Math.max(0, (now - startAt) / 1000);
      var p = Math.min(1, el / dur);
      var lv = levelAt(el, seed) * (p < 0.04 ? p / 0.04 : 1) * (p > 0.96 ? (1 - p) / 0.04 : 1);
      VM.stage.setLevel(lv * (o.gain || 0.9));
      if (o.onProgress) o.onProgress(p, el, lv);
      var done = p >= 1 && (!c.utter || c.spokenDone || el > dur + 4);
      if (done) {
        current = null;
        VM.stage.setLevel(0);
        if (o.onProgress) o.onProgress(1, dur, 0);
        if (o.onEnd) o.onEnd(true);
        if (o.onStop) o.onStop();
        return;
      }
      c.raf = requestAnimationFrame(frame);
    }
    c.raf = requestAnimationFrame(frame);
    return c;
  }

  VM.audio = {
    play: play, stop: stop, estimate: estimate, cleanText: cleanText,
    isPlaying: function (id) { return !!current && (id == null || current.id === id); },
    currentId: function () { return current ? current.id : null; }
  };
})();
