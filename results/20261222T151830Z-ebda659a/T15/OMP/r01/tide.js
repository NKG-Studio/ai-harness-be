'use strict';

// Rasterize in cast space. The floating point buffer holds additive light only;
// clipping to display RGB happens once, after all the layers have met.
const drawTide = (() => {
  const canvas = document.getElementById('effect');
  const ctx = canvas.getContext('2d', { alpha: false });
  const size = canvas.width;
  const image = ctx.createImageData(size, size);
  const light = new Float32Array(size * size * 3);
  const tau = Math.PI * 2;
  const sector = tau / 3;
  const clamp = u => Math.min(1, Math.max(0, u));
  const sq = x => x * x;
  const smooth = t => (t = clamp(t), t * t * (3 - 2 * t));

  // Cubic Hermite tracks, in ms. Limit the derivative at local extrema, so a
  // fast release can't overshoot the flash size or reverse the expanding rim.
  function track(times, values) {
    const last = times.length - 1;
    const slope = i => (values[i + 1] - values[i]) / (times[i + 1] - times[i]);
    const tangent = times.map((_, i) => {
      if (i === 0 || i === last) return 0;
      const a = slope(i - 1), b = slope(i);
      return a * b <= 0 ? 0 : 2 * a * b / (a + b);
    });
    return ms => {
      if (ms <= times[0]) return values[0];
      if (ms >= times[last]) return values[last];
      let i = 0;
      while (ms > times[i + 1]) i++;
      const dt = times[i + 1] - times[i], t = (ms - times[i]) / dt;
      return values[i] + (values[i + 1] - values[i]) * smooth(t) +
        dt * t * (1 - t) * ((1 - t) * tangent[i] - t * tangent[i + 1]);
    };
  }
  const rimRadius = track([0, 120, 280, 440, 560, 720, 960, 1200],
                          [12, 36.25, 63.45, 83.96, 102.15, 117.08, 128.41, 133]);
  const flashTimes = [0, 120, 280, 350, 440, 560, 720, 960, 1200];
  const arm = track(flashTimes, [3, 12.1, 34, 46, 93, 53, 21, 20, 12]);
  const joint = track(flashTimes, [1, 6.4, 9.1, 10.4, 15.25, 10.35, 6.7, 6.5, 4]);
  const lightGain = track([0, 115, 280, 440, 560, 720, 960, 1200],
                          [0, .655, .95, .96, 1, .765, .4, 0]);
  const lineGain = track([0, 120, 280, 560, 720, 960, 1200], [0, .92, 1, 1, .96, .53, 0]);
  const starGain = track([0, 120, 280, 440, 560, 720, 960, 1200],
                         [0, .87, 1, 1, 1, .94, .51, 0]);
  const scattering = track([0, 120, 280, 360, 440, 560, 720, 960, 1200],
                           [1.49, 1, .546, .33, .45, .675, .972, 1.42, 1.7]);
  const streak = track([0, 120, 280, 355, 440, 560, 720, 960, 1200],
                       [-.23, -.17, -.09, 0, .39, .41, .198, .067, .01]);
  const particleGain = track([0, 120, 280, 440, 560, 720, 960, 1200],
                             [0, .77, 1, 1.24, 1.12, .78, .32, 0]);

  let originX, originY, scale, pixel, halo, ink, bright;
  const startX = x => Math.max(0, Math.floor(originX + x * scale));
  const startY = y => Math.max(0, Math.floor(originY + y * scale));
  const endX = x => Math.min(size, Math.ceil(originX + x * scale));
  const endY = y => Math.min(size, Math.ceil(originY + y * scale));
  const localX = i => (i + .5 - originX) * pixel;
  const localY = j => (j + .5 - originY) * pixel;
  function add(p, r, g, b) {
    light[p] += r;
    light[p + 1] += g;
    light[p + 2] += b;
  }

  // A tight luminous edge and a second, much broader skirt. Both are functions
  // of actual distance, so magnifying the cast also magnifies the bloom.
  function bloomSquared(d2) {
    return 1 / (1 + sq(d2 / 11.8)) + .44 / sq(1 + d2 / 155);
  }
  function edge(d, width) {
    const aa = .39 + .82 * pixel;
    return clamp(.5 + (width - d) / aa) * Math.min(1, 2 * width / pixel);
  }
  function cyan(p, d, ends, intensity) {
    const h = bloomSquared(d * d + sq(Math.max(0, ends))) * halo * intensity;
    const core = edge(Math.abs(d), 1.04) * clamp(.5 - ends / pixel) * ink * intensity;
    add(p, 12.8 * h + (35 + 12 * bright) * core, 72 * h + (184 - 32 * bright) * core,
      88 * h + (208 - 84 * bright) * core);
  }
  function fine(p, d, ends, gold, strength) {
    const h = bloomSquared(d * d + sq(Math.max(0, ends))) * halo * strength * (1 - .45 * smooth(ends / 6));
    const core = edge(Math.abs(d), .67) * clamp(.5 - ends / pixel) * ink * strength;
    if (gold) add(p, 48 * h + 209 * core, 37 * h + (155 + 16 * bright) * core,
      17 * h + (78 + 28 * bright) * core);
    else add(p, 9.7 * h + (42 + 12 * bright) * core, 23 * h + (107 + 30 * bright) * core,
      43 * h + (183 - 57 * bright) * core);
  }

  function pearl(x, y) {
    const x0 = startX(x - 19), x1 = endX(x + 19), y1 = endY(y + 19);
    for (let j = startY(y - 19); j < y1; j++) {
      const dy = localY(j) - y;
      for (let i = x0, p = (j * size + i) * 3; i < x1; i++, p += 3) {
        const d = Math.sqrt(sq(localX(i) - x) + dy * dy);
        const h = 55 * bloomSquared(sq(d * .94)) * halo, c = edge(d, 2.6) * 197 * ink;
        add(p, h + c, h * 1.1 + c * .89, h * 1.15 + c * .79);
      }
    }
  }

  function dial(ms) {
    const r = rimRadius(ms), spin = ms / 160;
    const band = 32 + r * .06, outer = r + band, inner = Math.max(0, r - band);
    const y1 = endY(outer);
    for (let j = startY(-outer); j < y1; j++) {
      const y = localY(j), y2 = y * y;
      const dx = Math.sqrt(Math.max(0, outer * outer - y2));
      const x1 = endX(dx);
      for (let i = startX(-dx), p = (j * size + i) * 3; i < x1; i++, p += 3) {
        const x = localX(i), r2 = x * x + y2;
        if (r2 < inner * inner) continue;
        const d = Math.sqrt(r2) - r;
        // Wrap each interval at the middle of its own gap, not at the start
        // of the arc: light from both ends still reaches into the gap.
        let a = Math.atan2(y, x) - spin;
        a -= sector * Math.floor(a / sector);
        const gap = Math.min(Math.max(a - 1.62, -a), sector - a) * r;
        cyan(p, d, gap, 1 - .52 * smooth(.5 + gap / 8));
        const blueEnd = Math.min(Math.max(-a, a - 1.14), sector - a) * r;
        const goldEnd = Math.min(Math.max(-a, a - .52), sector - a) * r;
        if (blueEnd < 28) fine(p, d + .06 * r, blueEnd, false, 1);
        if (goldEnd < 28) fine(p, d - .06 * r, goldEnd, true, 1);
        if (Math.abs(d) < 19 && Math.abs(a - 1.855) * r < 16 + .08 * r) {
          for (let k = -1; k <= 1; k++) {
            const u = Math.abs(a - 1.855 - .075 * k) * r;
            const v = Math.abs(d) - 3;
            const glow = bloomSquared((u * u + sq(Math.max(v, 0))) * sq(1.52)) * halo;
            const mark = edge(u, .69) * edge(Math.abs(d), 3.15) * ink;
            add(p, 30 * glow + 211 * mark, 21 * glow + 177 * mark, 9 * glow + 78 * mark);
          }
        }
      }
    }
    for (let k = 0; k < 3; k++) {
      const a = spin + sector * k + 1.62;
      pearl(r * Math.cos(a), r * Math.sin(a));
    }
  }

  // Closest point on a rotated ellipse, starting at the scaled polar angle.
  // Newton refinement keeps the line width uniform even at the narrow ends.
  function orbit(cx, cy, rx, ry, angle, kind, opacity) {
    if (opacity <= 0) return;
    const c = Math.cos(angle), s = Math.sin(angle);
    const w = Math.sqrt(sq(rx * c) + sq(ry * s)) + 24;
    const h = Math.sqrt(sq(rx * s) + sq(ry * c)) + 24;
    const x0 = startX(cx - w), x1 = endX(cx + w), y1 = endY(cy + h);
    for (let j = startY(cy - h); j < y1; j++) {
      const y = localY(j) - cy;
      for (let i = x0, p = (j * size + i) * 3; i < x1; i++, p += 3) {
        const x = localX(i) - cx;
        const u = x * c + y * s, v = y * c - x * s;
        const a = Math.abs(u), b = Math.abs(v);
        if (a > rx + 24 || b > ry + 24) continue;
        // Start from the closest point on the major axis for interior points.
        const focal2 = rx * rx - ry * ry;
        let ct = Math.min(1, a * rx / focal2, a * ry / (Math.sqrt(sq(a * ry) + sq(b * rx)) || 1));
        let st = Math.sqrt(1 - ct * ct);
        for (let k = 0; k < 3; k++) {
          const err = (rx * a - focal2 * ct) * st - ry * b * ct;
          const deriv = focal2 * (st * st - ct * ct) + rx * a * ct + ry * b * st;
          const step = err / Math.max(.01, deriv);
          const next = Math.max(0, ct + step * st);
          st = Math.max(0, st - step * ct);
          const norm = 1 / Math.sqrt(next * next + st * st);
          ct = next * norm;
          st *= norm;
        }
        const d = Math.sqrt(sq(a - rx * ct) + sq(b - ry * st));
        if (d > 24) continue;
        if (kind === 'wave') {
          const end = ((u < 0 ? .49 : .256) - (v < 0 ? -st : st)) * (u < 0 ? 73 : 47);
          fine(p, d, -pixel, false, opacity * (.16 + .73 * smooth(1 + end / 6)));
          if (end < 24) cyan(p, d, end, opacity);
        } else if (kind === 'gold') {
          fine(p, d, -pixel, true, opacity);
        } else {
          const g = opacity * bloomSquared(d * d) * halo, m = opacity * edge(d, .77) * ink;
          add(p, 9 * g + 40 * m, 40 * g + 165 * m, 47 * g + 194 * m);
        }
      }
    }
  }

  // Each emitter has one bearing, launch radius, and head radius. The two
  // colours share the same inrush, reversal and outward drift.
  const rays = [
    [-172.25,64,.78],[-156.7,79.8,.83],[-133.3,81.4,.92],[-130.4,64,1.05],
    [-124.55,54.5,1.38],[-106.35,69.8,1.14],[-65.5,79.7,.96],[-61.55,73,1.31],
    [-58.8,63,1.78],[-41.28,59.2,1.08],[-38.58,83.1,1.54],[-24.9,58.2,.96],
    [36.25,85.8,1.43],[43.1,90.5,1.67],[49.8,61,1.49],[51.95,64.9,1.06],
    [123.7,87.4,1.53],[127.4,51.1,1.04],[134,65.7,.8],[146.5,69.8,1.01],
    [148.6,73.3,1.11],[150.35,84.4,.93],[157.3,89.2,1.27],
    [-168.56,89.8,1.45,1],[-93.4,55.2,1.36,1],[-58.9,80.5,1.56,1],
    [-44.6,69.8,1.39,1],[-32.86,72.9,.82,1],[-20.3,90.9,1.21,1],[-4.72,79.4,1.28,1],
    [32.18,55,.8,1],[97.5,50.5,.8,1],[122.5,64.8,1.09,1],[124.3,56.4,1.49,1],[136.3,72.8,1.05,1]
  ].map(([a, d, w, gold]) => ({ c: Math.cos(a * Math.PI / 180), s: Math.sin(a * Math.PI / 180), d, w, gold }));

  function spray(ms) {
    const radius = scattering(ms), tail = streak(ms), gain = particleGain(ms);
    for (const ray of rays) {
      const r = ray.d * radius, len = r * tail;
      const x = r * ray.c, y = r * ray.s, tx = (r - len) * ray.c, ty = (r - len) * ray.s;
      const x0 = startX(Math.min(x, tx) - 13), x1 = endX(Math.max(x, tx) + 13);
      const y1 = endY(Math.max(y, ty) + 13);
      for (let j = startY(Math.min(y, ty) - 13); j < y1; j++) {
        const dy = localY(j) - y;
        for (let i = x0, p = (j * size + i) * 3; i < x1; i++, p += 3) {
          const dx = localX(i) - x, along = -dx * ray.c - dy * ray.s;
          const cross = Math.abs(dx * ray.s - dy * ray.c);
          if (cross > 13) continue;
          const d = Math.sqrt(dx * dx + dy * dy);
          const t = len ? clamp(along / len) : 0;
          const trail = clamp((.78 - cross) / pixel) * clamp((1 - t) * Math.abs(len)) * clamp(Math.abs(len) * t);
          const h = ray.w * bloomSquared(sq(d * 1.23)) * 18 + 6.6 * bloomSquared(sq(along - t * len) + cross * cross);
          const value = (edge(d, ray.w * .91) * 249 + trail * (ray.gold ? 70 : 124) + h) * gain;
          if (ray.gold) add(p, value * 1.17, value * .87, value * .4);
          else add(p, value * .18, value, value * 1.23);
        }
      }
    }
  }

  function flash(ms) {
    const length = arm(ms), cut = joint(ms), strength = starGain(ms);
    const x0 = startX(-length - 34), x1 = endX(length + 34), y1 = endY(length * 1.16 + 34);
    const big = smooth((length - 18) / 45);
    const centerGain = 41 + 12 * smooth((length - 22) / 16);
    const reach = 7 + .058 * length;
    for (let j = startY(-length * 1.65 - 34); j < y1; j++) {
      const y = localY(j), ay = Math.abs(y), vertical = (y < 0 ? 1.65 : 1.16) * length;
      for (let i = x0, p = (j * size + i) * 3; i < x1; i++, p += 3) {
        const x = Math.abs(localX(i));
        // Four tapered arms meet at (±cut, ±cut). Use the nearer segment
        // outside the concave corner, not its infinitely extended line.
        const up = ay > x;
        const u = up ? ay : x, v = up ? x : ay, tip = up ? vertical : length;
        const half = (tip - u) * cut / (tip - cut);
        let inside = half - v;
        if (inside < 0) {
          const ax = length - cut, by = vertical - cut;
          const h = clamp(((x - cut) * ax - (ay - cut) * cut) / (ax * ax + cut * cut));
          const k = clamp(((ay - cut) * by - (x - cut) * cut) / (by * by + cut * cut));
          const d1 = sq(x - cut - ax * h) + sq(ay - cut + cut * h);
          const d2 = sq(ay - cut - by * k) + sq(x - cut + cut * k);
          inside = -Math.sqrt(Math.min(d1, d2));
        }
        if (inside < -34) continue;
        const d = Math.max(0, -inside);
        const w = clamp(half / 7);
        const face = clamp(.5 + inside / (1.1 * pixel + .28));
        const spine = clamp(.5 + (half * (.26 + .2 * big) - v) / (pixel + 1));
        const hot = clamp((inside - 1) / 6);
        const core = (48 + 19 * big + 12 * w + 34 * hot + 9 * Math.max(0, inside - 3)) * face;
        const thin = clamp(1.35 - v / pixel);
        const white = spine * (48 - 18 * big) * clamp(half / 5) + thin *
          (112 - 65 * big) * smooth((half - .95) / (1.6 + 3.4 * big));
        // The tip emits much less light than the base. Use radial distance
        // near the endpoint so its glow rounds off without a flat cutoff.
        const taper = clamp(half / 4);
        const bleed = 1 / (1 + (.256 + .06 * (1 - taper)) * d + .014 * d * d);
        const tipFade = smooth((u - tip + .36 * d + reach) / (reach + 4));
        const blur = (40 + 30 * taper + 19 * w) * bleed * clamp((34 - d) / 16) *
          (1 - .93 * tipFade);
        const center = centerGain / sq(1 + (x * x + ay * ay) / sq(1.8 * cut));
        const red = (core + white + blur + center + 15 * face * smooth((length - 22) / 10) * (1 - big)) * strength;
        const blue = (blur + center) * strength;
        const transmittance = 1 - face * strength * .85;
        light[p] *= transmittance;
        light[p + 1] *= transmittance;
        light[p + 2] *= transmittance;
        add(p, red, blue * 2.19 + (core * 2.58 + white * 1.1) * strength,
          blue * 3.27 + (core * 3.6 + white * 1.6) * strength);
      }
    }
  }

  return function draw(ms, x, y, magnification) {
    if (ms <= 0 || ms >= 1200 || magnification <= 0) {
      ctx.fillStyle = '#091020';
      ctx.fillRect(0, 0, size, size);
      return;
    }
    scale = magnification;
    pixel = 1 / scale;
    originX = x + .15 * scale;
    originY = y + .15 * scale;
    halo = lightGain(ms);
    bright = smooth((halo - .75) * 5);
    ink = lineGain(ms);
    light.fill(0);
    dial(ms);
    const charge = 1 - smooth((ms - 280) / 95);
    if (charge > 0) {
      const angle = ms / 182;
      const r = 47 - ms * .063;
      const energy = charge * (1 + .11 * smooth((280 - ms) / 160));
      orbit(0, 0, r, r * .386, angle, 'cyan', energy);
      orbit(0, 0, r, r * .386, angle + Math.PI / 2, 'gold', energy);
    }
    const wave = 1 - Math.pow(1 - clamp((ms - 346) / 94), 3);
    if (wave > 0) orbit(0, 26.35 * wave, 117.5 * wave, 30.65 * wave, 0, 'wave', smooth(wave));
    spray(ms);
    flash(ms);
    const rgba = image.data;
    for (let p = 0, k = 0; p < light.length; p += 3, k += 4) {
      rgba[k] = 9 + light[p];
      rgba[k + 1] = 16 + light[p + 1];
      rgba[k + 2] = 32 + light[p + 2];
      rgba[k + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  };
})();
