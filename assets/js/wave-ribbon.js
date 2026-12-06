/* Shared canvas waveform: translucent violet silk and fine spectral strands. */
(function () {
  'use strict';
  var VM = window.VM;
  var tau = Math.PI * 2;
  var palettes = {
    silk: [[0, [124, 74, 226]], [0.34, [181, 122, 255]], [0.59, [170, 135, 255]], [1, [116, 72, 224]]],
    spectrum: [[0, [139, 77, 255]], [0.30, [208, 126, 255]], [0.50, [172, 123, 255]], [0.71, [95, 192, 255]], [1, [121, 232, 247]]]
  };
  var sheets = [
    { frequency: 1.72, phase: 0.85, speed: 0.53, height: 0.92, thickness: 0.24, opacity: 1 },
    { frequency: 1.48, phase: 3.70, speed: -0.41, height: 0.76, thickness: 0.27, opacity: 0.83 },
    { frequency: 2.08, phase: 5.42, speed: 0.45, height: 0.56, thickness: 0.16, opacity: 0.78 }
  ];
  var strands = [
    { frequency: 1.82, phase: 0.42, speed: 0.59, height: 1, thickness: 0, opacity: 1 },
    { frequency: 1.65, phase: 2.52, speed: -0.47, height: 0.87, thickness: 0, opacity: 0.82 },
    { frequency: 2.16, phase: 4.02, speed: 0.42, height: 0.65, thickness: 0, opacity: 0.72 },
    { frequency: 2.48, phase: 1.20, speed: -0.32, height: 0.48, thickness: 0, opacity: 0.64 }
  ];

  function clamp01(value) { return Math.max(0, Math.min(1, value)); }
  function bell(value) { return Math.exp(-value * value); }
  function color(rgb, alpha, light) {
    var shade = light ? 0.72 : 1;
    return 'rgba(' + rgb.map(function (v) { return Math.round(v * shade); }).join(',') + ',' + clamp01(alpha) + ')';
  }
  function gradient(ctx, spec, palette, alpha, fade) {
    var paint = ctx.createLinearGradient(spec.left, 0, spec.left + spec.width, 0);
    for (var i = 0; i < palette.length; i++) {
      var stop = palette[i];
      var edge = fade && (i === 0 || i === palette.length - 1) ? 0.20 : 1;
      paint.addColorStop(stop[0], color(stop[1], alpha * edge, spec.light));
    }
    return paint;
  }
  function stroke(ctx, path, paint, width) {
    ctx.strokeStyle = paint;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }

  function paths(profile, spec, samples, index) {
    var center = new Path2D();
    var ribbon = profile.thickness ? { top: new Path2D(), bottom: new Path2D(), surface: new Path2D() } : null;
    var lower = [];
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      var phase = s.u * tau * profile.frequency - spec.time * profile.speed + profile.phase + spec.seed * 0.66;
      var wave = Math.sin(phase) + 0.19 * Math.sin(phase * 2 + index * 1.13 + spec.time * 0.21);
      var y = spec.center + s.shift + wave * spec.amplitude * profile.height * s.envelope;
      var method = i === 0 ? 'moveTo' : 'lineTo';
      center[method](s.x, y);
      if (!ribbon) continue;
      var twist = 0.26 + 0.74 * Math.abs(Math.cos(phase * 0.72 + index * 0.9));
      var thickness = spec.amplitude * profile.thickness * twist * s.envelope;
      var high = y - thickness, low = y + thickness;
      ribbon.top[method](s.x, high);
      ribbon.bottom[method](s.x, low);
      ribbon.surface[method](s.x, high);
      lower.push(low);
    }
    if (ribbon) {
      for (var j = lower.length - 1; j >= 0; j--) ribbon.surface.lineTo(samples[j].x, lower[j]);
      ribbon.surface.closePath();
      ribbon.center = center;
      return ribbon;
    }
    return { center: center };
  }

  function draw(ctx, spec) {
    if (spec.width <= 0 || spec.amplitude <= 0) return;
    var samples = [], baseline = new Path2D();
    for (var i = 0; i <= spec.steps; i++) {
      var u = i / spec.steps, x = spec.left + u * spec.width;
      var taper = Math.pow(Math.sin(Math.PI * u), 1.75);
      var lobes = 0.50 + 0.38 * bell((u - 0.35) / 0.19) + 0.30 * bell((u - 0.68) / 0.15);
      var point = { u: u, x: x, envelope: taper * lobes, shift: 0 };
      if (spec.influence) spec.influence(point, taper);
      samples.push(point);
      if (i === 0) baseline.moveTo(x, spec.center + point.shift);
      else baseline.lineTo(x, spec.center + point.shift);
    }
    var mini = spec.mini, glow = spec.glow;
    // unslop-anything-ignore slop-gradient
    stroke(ctx, baseline, gradient(ctx, spec, palettes.spectrum, mini ? 0.48 : 0.30, !mini), mini ? 1 : 1.05);

    sheets.forEach(function (profile, index) {
      var path = paths(profile, spec, samples, index);
      var opacity = profile.opacity;
      ctx.fillStyle = gradient(ctx, spec, palettes.silk, 0.15 * opacity, true);
      ctx.fill(path.surface);
      var edge = gradient(ctx, spec, palettes.silk, 0.48 * opacity, true);
      stroke(ctx, path.top, edge, mini ? 0.72 : 0.95);
      stroke(ctx, path.bottom, edge, mini ? 0.72 : 0.95);
      stroke(ctx, path.center, gradient(ctx, spec, palettes.silk, 0.13 * opacity, true), mini ? 1.8 : 2.4);
      if (glow) {
        glow.fillStyle = gradient(glow, spec, palettes.silk, 0.28 * opacity, true);
        glow.fill(path.surface);
      }
    });
    // The prism lines thread through the filled layers and merge at both ends.
    strands.slice(0, mini ? 3 : strands.length).forEach(function (profile, index) {
      var line = paths(profile, spec, samples, index).center;
      stroke(ctx, line, gradient(ctx, spec, palettes.spectrum, 0.14 * profile.opacity, true), mini ? 2.7 : 3.2);
      stroke(ctx, line, gradient(ctx, spec, palettes.spectrum, 0.84 * profile.opacity, true), mini ? 0.90 : 1.22);
      if (glow) stroke(glow, line, gradient(glow, spec, palettes.spectrum, 0.23 * profile.opacity, true), 6);
    });

    if (spec.progress > 0) {
      var edge = spec.left + spec.width * clamp01(spec.progress);
      var played = new Path2D();
      played.moveTo(spec.left, spec.center);
      played.lineTo(edge, spec.center);
      stroke(ctx, played, gradient(ctx, spec, palettes.spectrum, 0.78, false), 1.25);
    }
  }

  VM.ribbon = { draw: draw };
})();
