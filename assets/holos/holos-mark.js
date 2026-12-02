/* <holos-mark>, the animated Holos dot mark. Built by weft/patches/holos-dots/build.js:
   change the look or the motions there, not here. */
(function () {
// The Holos dot mark as it stands: James's look of 2026-11-24 ("Gold core"), six rings since Nov 25.
// The bench's default and the motion page both read it from here.
// Rings by size (geometry.js, ringsAt): 7 from 160px, 5 under 40px, 6 between.
// core is the center dot's own color.
var HOLOS_LOOK = {
  shape: { rings: 6, ringsLarge: 7, ringsSmall: 5, dot: 69, center: 108, plateau: 2.22, falloff: 1.61, edge: 11, dome: 81, round: 0, rotate: 0, smallRings: 0, smallBoost: 108 },
  dark: { stops: [{ p: 20, c: '#f59e0b', a: 100 }, { p: 44.4, c: '#279daf', a: 100 }, { p: 61.8, c: '#146d7a', a: 100 }, { p: 100, c: '#279daf', a: 100 }],
    core: '#f47a00', reach: 1, weight: 100, ground: '#02080a', tile: '#082028', name: '#fffcfb' },
  light: { stops: [{ p: 20, c: '#f59e0b', a: 100 }, { p: 44.4, c: '#279daf', a: 100 }, { p: 61.8, c: '#146d7a', a: 100 }, { p: 100, c: '#8ccbd5', a: 100 }],
    core: '#f47a00', reach: 1, weight: 100, ground: '#fffcfb', tile: '#e1ebed', name: '#011012' },
  name: { stack: { size: 15.5, gap: 12, track: 12 }, side: { size: 48, gap: 27, track: 12 } }
};

// Holos dot-dome mark and lockup: pure geometry and color, no DOM.
// The mark is a hexagonal lattice of dots seen on a dome: `rings` lattice steps
// from the center to the edge, projected by `dome` (0 flat, 100 a full half
// sphere). Dots shrink outward. Mark units: centered on (0, 0), edge at 100.
// `round` slides the hexagonal shells into concentric circles. The ring count
// follows the size drawn; looks with smallRings simplify at 48px and under
// instead (fully rounded, with fewer rings).
var LARGE_FROM = 160, SMALL_UNDER = 40;
function ringsAt(S, px) { return (px >= LARGE_FROM ? S.ringsLarge : px < SMALL_UNDER ? S.ringsSmall : 0) || S.rings; }
function dotPoints(S, px) {
  var small = px && px <= 48 && S.smallRings > 0;
  var N = small ? S.smallRings + 1 : ringsAt(S, px), round = small ? 1 : S.round / 100;
  var A = Math.max(0.001, S.dome / 100 * (small ? 0.72 : 1) * Math.PI / 2);
  var spacing = 100 * A / (N * Math.sin(A));
  var r0 = spacing * S.dot / 200 * (small ? S.smallBoost / 100 : 1);
  var rot = (S.rotate || 0) * Math.PI / 180, edge = S.edge / 100, out = [];
  var H3 = Math.PI / 3;
  for (var k = 0; k <= Math.ceil(N / 0.866) + 1; k++) {
    for (var m = 0; m < (k ? 6 * k : 1); m++) {
      var side = k ? Math.floor(m / k) : 0, f = k ? (m % k) / k : 0;
      var a0 = side * H3, a1 = a0 + H3;
      var x = k * (Math.sin(a0) * (1 - f) + Math.sin(a1) * f), y = -k * (Math.cos(a0) * (1 - f) + Math.cos(a1) * f);
      var d = Math.sqrt(x * x + y * y), ang = k ? Math.atan2(x, -y) : 0;
      if (k) {
        var ra = (m + (k % 2 === 0 ? 0.5 : 0)) * H3 / k, da = ra - ang;
        while (da > Math.PI) da -= 2 * Math.PI;
        while (da < -Math.PI) da += 2 * Math.PI;
        ang += da * round;
        d += (k - d) * round;
      }
      if (d >= N - 0.01) continue;
      var t = d / N, rho = 100 * Math.sin(A * t) / Math.sin(A);
      // few rings: hold the center's colors and sizes a little longer
      if (small) t = Math.pow(t, 1.5);
      var s = edge + (1 - edge) * Math.pow(1 - Math.pow(t, S.plateau), S.falloff);
      out.push({ x: Math.sin(ang + rot) * rho, y: -Math.cos(ang + rot) * rho, r: r0 * s * (k ? 1 : S.center / 100 * (small ? 0.84 : 1)), t: t });
    }
  }
  return out;
}

/* color: sRGB hex <-> OKLab / OKLCH */
function hexRgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbHex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(Math.min(255, Math.max(0, v || 0))).toString(16)).slice(-2); }).join(''); }
function hexLab(h) {
  var c = hexRgb(h).map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  var l = Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]);
  var m = Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]);
  var s = Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function labHex(L) {
  var l = Math.pow(L[0] + 0.3963377774 * L[1] + 0.2158037573 * L[2], 3), m = Math.pow(L[0] - 0.1055613458 * L[1] - 0.0638541728 * L[2], 3), s = Math.pow(L[0] - 0.0894841775 * L[1] - 1.291485548 * L[2], 3);
  return rgbHex([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map(function (v) { return 255 * (v <= 0.0031308 ? 12.92 * Math.max(0, v) : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }));
}
function hexLch(h) { var L = hexLab(h), c = Math.sqrt(L[1] * L[1] + L[2] * L[2]); return [L[0] * 100, c * 100, c < 0.0005 ? 0 : (Math.atan2(L[2], L[1]) * 180 / Math.PI + 360) % 360]; }
function lchHex(q) { var a = q[2] * Math.PI / 180; return labHex([q[0] / 100, q[1] / 100 * Math.cos(a), q[1] / 100 * Math.sin(a)]); }

// The gradient at t (0 center .. 1 edge). Stops { p 0..100, c hex, a 0..100 }
// blend in OKLab; `reach` above 1 carries the center colors further out.
function gradAt(M, t) {
  var st = M.stops.slice().sort(function (a, b) { return a.p - b.p; });
  var p = 100 * Math.pow(t, M.reach || 1);
  if (p <= st[0].p) return { c: st[0].c, a: st[0].a / 100 };
  for (var i = 1; i < st.length; i++) if (p <= st[i].p) {
    var A = st[i - 1], B = st[i], u = B.p > A.p ? (p - A.p) / (B.p - A.p) : 1, x = hexLab(A.c), y = hexLab(B.c);
    return { c: labHex([0, 1, 2].map(function (k) { return x[k] + (y[k] - x[k]) * u; })), a: (A.a + (B.a - A.a) * u) / 100 };
  }
  var z = st[st.length - 1];
  return { c: z.c, a: z.a / 100 };
}

function n2(v) { return +(+v).toFixed(2); }
// The mark as SVG circles. px: how wide it will be drawn (small sizes simplify).
function markInner(look, mode, px) {
  var M = look[mode], cache = {};
  return dotPoints(look.shape, px).map(function (d) {
    var key = d.t.toFixed(4), g = cache[key] || (cache[key] = d.t === 0 && M.core ? { c: M.core, a: 1 } : gradAt(M, d.t));
    return '<circle cx="' + n2(d.x) + '" cy="' + n2(d.y) + '" r="' + n2(d.r * M.weight / 100) + '" fill="' + g.c + '"' + (g.a < 1 ? ' fill-opacity="' + n2(g.a) + '"' : '') + '/>';
  }).join('');
}
// HOLOS with its cap height `cap`, left ink edge at 0, baseline at 0.
// track is percent of an em, the way Figma counts letter spacing.
function nameShape(cap, track) {
  var k = cap / 700, tr = track * 10, G = HOLOS_GLYPHS, last = G.length - 1;
  return {
    w: k * (G[last].x + G[last].w + tr * last),
    svg: function (x, y, fill) {
      return '<g fill="' + fill + '" transform="translate(' + n2(x) + ' ' + n2(y) + ') scale(' + (+k.toFixed(5)) + ')">' +
        G.map(function (g, i) { return '<path transform="translate(' + n2(g.x + tr * i) + ' 0)" d="' + g.d + '"/>'; }).join('') + '</g>';
    }
  };
}
// A lockup in mark units (the mark is 200 across). kind: mark | stack | side.
function lockup(look, mode, kind, px) {
  var mk = markInner(look, mode, px), M = look[mode];
  if (kind === 'mark') return { w: 200, h: 200, svg: '<g transform="translate(100 100)">' + mk + '</g>' };
  var P = look.name[kind], cap = P.size * 2, gap = P.gap * 2, nm = nameShape(cap, P.track);
  if (kind === 'stack') {
    var w = Math.max(200, nm.w);
    return { w: w, h: 200 + gap + cap, svg: '<g transform="translate(' + n2(w / 2) + ' 100)">' + mk + '</g>' + nm.svg((w - nm.w) / 2, 200 + gap + cap, M.name) };
  }
  var h = Math.max(200, cap);
  return { w: 200 + gap + nm.w, h: h, svg: '<g transform="translate(100 ' + n2(h / 2) + ')">' + mk + '</g>' + nm.svg(200 + gap, h / 2 + cap / 2, M.name) };
}

// How the Holos dot mark moves: pure functions of time, no page. A motion is
// at(T, ...) -> fx(dot, o, F); fx sets o.x o.y o.s size, o.a alpha, o.ct color
// position, o.g toward gold, o.h toward highlight. Needs look.js, geometry.js.
var HolosMotion = (function () {
  const L = HOLOS_LOOK, TAU = Math.PI * 2
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
  const mix = (a, b, k) => a + (b - a) * k
  const outCubic = (u) => 1 - Math.pow(1 - u, 3)
  const outQuint = (u) => 1 - Math.pow(1 - u, 5)
  const inOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)
  const outBack = (u, s = 1.4) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2)
  const bell = (x, w) => Math.exp(-(x * x) / (w * w))
  // 0 at rest, up fast, down slow
  const flash = (t, up, down) => (t <= 0 ? 0 : t < up ? outCubic(t / up) : t < up + down ? 1 - inOut((t - up) / down) : 0)
  // 0 at both ends, smooth, over len seconds
  const hump = (T, len) => (T <= 0 || T >= len ? 0 : Math.sin((Math.PI * T) / len) ** 2)
  const frac = (v) => ((v % 1) + 1) % 1
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

  /* ── the dots, with what each motion needs to know about them ── */
  let fields = 0
  function field(px, S = L.shape) {
    const small = px <= 48 && S.smallRings > 0
    const A = (S.dome / 100) * (small ? 0.72 : 1) * Math.PI / 2, R = 100 / Math.sin(A)
    const dots = dotPoints(S, px).map((d, i) => {
      const rho = Math.hypot(d.x, d.y)
      return { i, x: d.x, y: d.y, r: d.r, t: d.t, rho, ang: Math.atan2(d.x, -d.y), z: Math.sqrt(R * R - rho * rho) - R * Math.cos(A), n: hash(i + 1), m: hash(i + 57) }
    })
    const order = dots.slice().sort((a, b) => Math.round(a.rho * 4) - Math.round(b.rho * 4) || a.ang - b.ang)
    order.forEach((d, k) => { d.order = k / Math.max(1, dots.length - 1) })
    // five steps: whole rings, or a fifth of the dots where there are too few rings
    const radii = [...new Set(order.map((d) => Math.round(d.rho)))].slice(1)
    for (const d of dots) d.step = Math.min(4, Math.max(0, Math.floor((small ? d.order * 1.0277 - 0.0277 : radii.indexOf(Math.round(d.rho)) / radii.length) * 5)))
    // golden-angle seats, each lattice dot taking the nearest free one
    const seats = dots.map((_, k) => { const r = 97 * Math.sqrt((k + 0.35) / dots.length), a = k * 2.399963; return { x: Math.sin(a) * r, y: -Math.cos(a) * r, k } })
    for (const d of order) {
      let best = 0, bd = 1e9
      seats.forEach((s, k) => { const q = (s.x - d.x) ** 2 + (s.y - d.y) ** 2; if (q < bd) { bd = q; best = k } })
      const s = seats.splice(best, 1)[0]
      d.sx = s.x; d.sy = s.y; d.sk = s.k / dots.length
    }
    // one: how far out the first ring sits
    return { id: ++fields, rings: ringsAt(S, px), dots, small, R, A, one: Math.min(...dots.filter((d) => d.rho > 1).map((d) => d.rho)) }
  }
  // 7, 6 and 5 rings, as the look has them
  const FULL = field(999), MID = field(100), SMALL = field(24)
  const fieldAt = (px) => (px >= LARGE_FROM ? FULL : px < SMALL_UNDER ? SMALL : MID)
  const withRings = (n) => [FULL, MID, SMALL].find((F) => F.rings === +n) || MID

  /* ── color ── */
  const GOLD = hexRgb('#f59e0b'), CORE = { dark: L.dark.core && hexRgb(L.dark.core), light: L.light.core && hexRgb(L.light.core) }, LUT = {}
  for (const m of ['dark', 'light']) LUT[m] = Array.from({ length: 101 }, (_, i) => hexRgb(gradAt(L[m], i / 100).c))
  const HI = { dark: hexRgb('#d6f1f5'), light: hexRgb('#042025') }
  // mid: the center dot, which has its own color wherever it stands in the gold
  function paint(m, ct, g, h, mid) {
    const c = LUT[m][Math.round(clamp(ct) * 100)]
    let r = c[0], gg = c[1], b = c[2], G = GOLD
    if (mid && CORE[m]) { G = CORE[m]; const k = clamp(1 - ct / 0.2); r = mix(r, G[0], k); gg = mix(gg, G[1], k); b = mix(b, G[2], k) }
    if (h > 0) { const k = clamp(h); r = mix(r, HI[m][0], k); gg = mix(gg, HI[m][1], k); b = mix(b, HI[m][2], k) }
    if (g > 0) { const k = clamp(g); r = mix(r, G[0], k); gg = mix(gg, G[1], k); b = mix(b, G[2], k) }
    return `rgb(${r | 0},${gg | 0},${b | 0})`
  }
  // One frame of the mark, px wide, centered on cx cy.
  const o = {}
  function drawMark(c, F, m, cx, cy, px, fxs, alpha = 1) {
    const k = px / 200
    for (const d of F.dots) {
      o.x = d.x; o.y = d.y; o.z = d.z; o.s = 1; o.a = 1; o.ct = d.t; o.g = 0; o.h = 0
      for (const fx of fxs) if (fx) fx(d, o, F)
      const r = d.r * o.s * k
      if (o.a <= 0.004 || r <= 0.02) continue
      c.globalAlpha = clamp(o.a) * alpha
      c.fillStyle = paint(m, o.ct, o.g, o.h, d.t === 0)
      c.beginPath(); c.arc(cx + o.x * k, cy + o.y * k, r, 0, TAU); c.fill()
    }
    c.globalAlpha = 1
  }
  // fx, k of the way from however the dot already stands
  const blend = (fx, k) => (k >= 1 || !fx ? fx : (d, o, F) => {
    const a = { ...o }
    fx(d, o, F)
    for (const q of ['x', 'y', 's', 'a', 'ct', 'g', 'h']) o[q] = mix(a[q], o[q], k)
  })

  // dim and cool until the light reaches this ring, led by gold
  function dawn(d, o, T, fade, p) {
    const u = clamp((T - d.t * 0.8) / 0.6), e = outCubic(u), f = bell(T - 0.2 - d.t * 0.8, 0.22)
    o.a = fade * mix(0.42, 1, e); o.s = (mix(0.66, 1, e) + 0.26 * f) * p; o.ct = mix(0.64, d.t, e); o.g = 0.75 * f
  }

  /* ── arrivals: at(T) is the fx T seconds in; `name` is when HOLOS starts ── */
  const ARRIVE = [
    { id: 'gdawn', label: 'Gathering dawn', rec: true, dur: 2.9, name: 1.9, note: 'Dim dots gather into a tipped sheet, the sheet swells into the dome, and light dawns from the center.',
      at: (T) => {
        const sw = inOut(clamp((T - 0.8) / 1.3)), tilt = (1 - sw) * 1.1, bulge = sw + 0.09 * Math.sin(Math.PI * clamp((T - 1.5) / 1))
        return (d, o) => {
          const g = inOut(clamp((T - d.n * 0.4) / 1.2)), far = 120 + 80 * d.m, a = d.ang + (1 - g) * (0.55 + 0.9 * (d.n - 0.5))
          const flat = d.rho ? (d.t * 100) / d.rho : 0, k = mix(flat, 1, bulge)
          const x = mix(Math.sin(a) * far, d.x * k, g), y = mix(-Math.cos(a) * far, d.y * k, g), z = (1 - g) * (d.m - 0.5) * 150 + (d.z - 45) * sw
          const p = 1 + 0.0022 * (y * Math.sin(tilt) + z * Math.cos(tilt)) * (1 - sw)
          o.x = x * p; o.y = (y * Math.cos(tilt) - z * Math.sin(tilt)) * p
          dawn(d, o, T - 1.3, clamp((T - d.n * 0.3) * 3), p)
        }
      } },
    { id: 'gdawn3', label: 'Gathering dawn, one move', dur: 2.5, name: 1.5, note: 'The same three at once: a turning cloud closes into the dome as the light comes up.',
      at: (T) => {
        const q = 1 - outCubic(clamp(T / 2)), ay = q * 1.25, ax = q * 0.7, ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay)
        return (d, o) => {
          const e = inOut(clamp((T - d.n * 0.25 - (1 - d.t) * 0.2) / 1.45)), far = 95 + 85 * d.m
          const x = mix(Math.sin(d.ang) * far, d.x, e), y = mix(-Math.cos(d.ang) * far, d.y, e), z = mix((d.n - 0.5) * 220, d.z - 42, e)
          const y1 = y * ca - z * sa, z1 = y * sa + z * ca, x2 = x * cb + z1 * sb, z2 = z1 * cb - x * sb, p = 1 + 0.0022 * z2 * q
          o.x = x2 * p; o.y = y1 * p
          dawn(d, o, T - 0.85, clamp((T - d.n * 0.3) * 3), p)
        }
      } },
    { id: 'unfold', label: 'Unfold', dur: 2, name: 1, note: 'Every dot leaves the center gold and cools into its place.',
      at: (T) => (d, o) => {
        const u = clamp((T - 0.1 - d.t * 0.5) / 0.95), e = outQuint(u) * (1 + 0.05 * Math.sin(Math.PI * u))
        o.x *= e; o.y *= e; o.s = d.rho < 1 ? outBack(clamp(T / 0.5)) : outBack(clamp(u * 1.6), 1.1); o.a = d.rho < 1 ? clamp(T / 0.25) : clamp(u * 5)
        o.ct = d.t * inOut(clamp(u * 1.25 - 0.15))
      } },
    { id: 'ripple', label: 'Ripple', dur: 1.5, name: 0.75, note: 'The lattice appears in place, one ring at a time from the center.',
      at: (T) => (d, o) => { const u = clamp((T - 0.05 - d.t * 0.75) / 0.5); o.s = u <= 0 ? 0 : outBack(u, 2); o.a = clamp(u * 3); o.h = 0.5 * (1 - u) } },
    { id: 'gather', label: 'Gather', dur: 2.2, name: 1.35, note: 'Scattered dots drift in and find their seats. Many becoming one.',
      at: (T) => (d, o) => {
        const u = clamp((T - d.n * 0.45) / 1.35), e = inOut(u), far = 118 + 70 * d.m, a = d.ang + (1 - e) * (0.9 * (d.n - 0.5)) + (1 - e) * 0.5
        o.x = mix(Math.sin(a) * far, d.x, e); o.y = mix(-Math.cos(a) * far, d.y, e)
        o.a = clamp(u * 4); o.s = mix(0.7, 1, e); o.ct = mix(1, d.t, inOut(clamp((T - 1.2) / 0.7)))
      } },
    { id: 'dome', label: 'Dome', dur: 1.9, name: 1.05, note: 'A flat sheet tips toward you and swells into the dome.',
      at: (T) => { const u = outCubic(clamp(T / 1.6)), tilt = (1 - u) * 1.25; return (d, o) => { const flat = d.t * 100 / (d.rho || 1), k = mix(flat, 1, u); let x = d.x * k, y = d.y * k, z = (d.z - 45) * u; const y2 = y * Math.cos(tilt) - z * Math.sin(tilt); const p = 1 + 0.002 * (y * Math.sin(tilt) + z * Math.cos(tilt)) * (1 - u); o.x = x * p; o.y = y2 * p; o.s = p * mix(0.6, 1, u); o.a = clamp(T / 0.5) } } },
    { id: 'dawn', label: 'Dawn', dur: 2, name: 0.9, note: 'The whole mark is there, barely lit. Light spreads out from the center.',
      at: (T) => (d, o) => { const u = clamp((T - 0.25 - d.t * 0.85) / 0.6), e = outCubic(u), f = bell(T - 0.45 - d.t * 0.85, 0.22); o.a = mix(0.16, 1, e) * clamp(T / 0.3); o.s = mix(0.62, 1, e) + 0.28 * f; o.ct = mix(0.65, d.t, e); o.g = 0.75 * f } },
    { id: 'seed', label: 'Seed to lattice', dur: 2.5, name: 1.6, note: 'Dots bloom in a sunflower spiral, then settle into the lattice.',
      at: (T) => (d, o) => { const u = clamp((T - d.sk * 0.9) / 0.4), e = inOut(clamp((T - 1.05 - d.t * 0.2) / 0.9)); o.x = mix(d.sx, d.x, e); o.y = mix(d.sy, d.y, e); o.s = outBack(u, 1.6) * (u > 0 ? 1 : 0); o.a = clamp(u * 3); o.ct = mix(Math.hypot(d.sx, d.sy) / 100, d.t, e) } },
    { id: 'fade', label: 'Fade', dur: 1, name: 0.35, note: 'The quiet one, and what people who prefer reduced motion get.',
      at: (T) => (d, o) => { const u = outCubic(clamp(T / 0.8)); o.a = u } },
  ]

  /* ── all the time: k is amount, mx the parts of Living light ── */
  const IDLE = [
    { id: 'living', label: 'Living light', rec: true, note: 'Tide, Warm and cool, and Shimmer together. Each wave carries a little of the center’s gold out with it.',
      at: (T, k, mx = {}) => {
        const A = k * (mx.tide ?? 1), B = k * (mx.warm ?? 1), C = k * (mx.shimmer ?? 1)
        const w = ((T / 6) % 1) * 1.8 - 0.28, e = Math.max(0.3, 1 + 0.3 * B * Math.sin(T * 0.43)), pull = 0.14 * Math.min(1.6, B)
        return (d, o) => {
          const b = bell(d.t - w, 0.17) * clamp(1.25 - w) * Math.min(1, A * 4)
          o.ct = Math.pow(d.t, e) * (1 - pull * b)
          o.s *= (1 + 0.17 * A * b) * (1 + 0.1 * C * Math.sin(T * (0.6 + 0.9 * d.n) + d.m * TAU))
          if (d.t > 0.25) o.h = Math.max(o.h, 0.14 * A * b, 0.2 * C * Math.pow(Math.max(0, Math.sin(T * (0.35 + 0.4 * d.m) + d.n * TAU)), 6))
        }
      } },
    { id: 'still', label: 'Still', note: 'No motion.', at: () => null },
    { id: 'sway', label: 'Sway', note: 'The dome tilts a few degrees and back, very slowly.',
      at: (T, k) => { const ax = 0.13 * k * Math.sin(T * 0.47), ay = 0.17 * k * Math.sin(T * 0.34 + 1), ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay); return (d, o) => { const z = d.z - 42, y = d.y * ca - z * sa, z2 = d.y * sa + z * ca; o.x = d.x * cb + z2 * sb; o.y = y } } },
    { id: 'breathe', label: 'Breathe', note: 'The dots swell and rest, the center a little ahead of the edge.',
      at: (T, k) => (d, o) => { const s = Math.sin(TAU * (T / 7 - d.t * 0.17)); o.s *= 1 + 0.08 * k * s; o.x *= 1 + 0.014 * k * s; o.y *= 1 + 0.014 * k * s } },
    { id: 'tide', label: 'Tide', note: 'A low wave leaves the center every five seconds and fades at the edge.',
      at: (T, k) => { const w = ((T / 5) % 1) * 1.7 - 0.25; return (d, o) => { const b = bell(d.t - w, 0.15) * clamp(1.25 - w); o.s *= 1 + 0.2 * k * b; o.h = Math.max(o.h, 0.16 * k * b) } } },
    { id: 'light', label: 'Warm and cool', note: 'Nothing moves. The gold reaches out and draws back.',
      at: (T, k) => { const e = 1 + 0.38 * k * Math.sin(T * 0.75); return (d, o) => { o.ct = Math.pow(d.t, Math.max(0.3, e)) } } },
    { id: 'shimmer', label: 'Shimmer', note: 'Each dot keeps its own slow time, like light on water.',
      at: (T, k) => (d, o) => { o.s *= 1 + 0.13 * k * Math.sin(T * (0.6 + 0.9 * d.n) + d.m * TAU) } },
  ]

  /* ── moments: T since it began, n which one it is ── */
  const inner = (F) => F.dots.filter((d) => d.t > 0.3 && d.t < 0.86)
  const rimOf = (F) => { const edge = Math.max(...F.dots.map((d) => d.rho)); return F.dots.filter((d) => d.rho > edge * 0.94) }
  const pathFrom = (F, from) => {
    const out = [from]
    for (let g = 0; g < 14 && out[out.length - 1].rho > 1; g++) {
      const p = out[out.length - 1], q = F.dots.filter((d) => d.rho < p.rho - 4).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]
      if (!q) break
      out.push(q)
    }
    return out
  }
  const pathOf = (F, n) => { const rim = rimOf(F); return pathFrom(F, rim[Math.floor(hash(n * 3.7 + 2) * rim.length)]) }
  const memo = new Map()
  const once = (key, f) => { if (!memo.has(key)) { if (memo.size > 300) memo.clear(); memo.set(key, f()) } return memo.get(key) }
  // the center receiving, and a light stepping along a path (its last dot is left to the beat)
  const beat = (T, d, o) => { const c = flash(T - d.t * 0.35, 0.2, 0.6) * (1 - d.t); o.s *= 1 + 0.22 * c; if (d.t < 0.4) o.h = Math.max(o.h, 0.25 * c) }
  const pace = (path) => Math.min(0.13, 0.65 / path.length)
  const stepped = (T, path, d, o) => { const i = path.indexOf(d); if (i >= 0) { const f = flash(T - i * pace(path), 0.12, 0.6); o.g = Math.max(o.g, f); o.s *= 1 + 0.4 * f } }
  // kind 'light': size and light only, free to play at random. kind 'sign': gold
  // moves, so it is kept for something that happened.
  const EVENT = [
    { id: 'sweep', kind: 'light', label: 'Passing light', rec: true, dur: 2, note: 'A band of light crosses once, corner to corner.',
      at: (T) => { const w = mix(-150, 150, inOut(clamp(T / 1.8))), f = T > 0 && T < 1.8 ? 1 : 0; return (d, o) => { const b = f * bell((d.x + d.y) * 0.707 - w, 26); o.h = Math.max(o.h, 0.65 * b); o.s *= 1 + 0.16 * b } } },
    { id: 'wave', kind: 'light', label: 'One tide', dur: 2.6, note: 'A single soft wave leaves the center and fades at the edge.',
      at: (T) => { const w = mix(-0.3, 1.35, clamp(T / 2.4)); return (d, o) => { const b = bell(d.t - w, 0.16) * clamp((1.35 - w) * 3); o.s *= 1 + 0.26 * b; if (d.t > 0.2) o.h = Math.max(o.h, 0.3 * b) } } },
    { id: 'glimmer', kind: 'light', label: 'Glimmer', dur: 3.4, note: 'A few seconds of shimmer, then still again.',
      at: (T) => { const e = hump(T, 3.4); return (d, o) => { if (!e) return; const q = Math.sin(T * (3 + 3 * d.n) + d.m * TAU); o.s *= 1 + 0.17 * e * q; if (d.t > 0.25) o.h = Math.max(o.h, 0.5 * e * Math.pow(Math.max(0, q), 3)) } } },
    { id: 'warm', kind: 'light', label: 'Warm breath', dur: 3.8, note: 'The gold reaches out one ring and draws back.',
      at: (T) => { const e = 1 + 0.95 * hump(T, 3.8); return (d, o) => { if (e > 1) o.ct = Math.pow(o.ct, e) } } },
    { id: 'round', kind: 'light', label: 'Around the six', dur: 2, note: 'The six gold dots lift in turn, once around the center.',
      at: (T) => (d, o, F) => { if (d.t > 0.01 && d.rho < F.one * 1.3) { const i = frac(d.ang / TAU) * 6, f = flash(T - i * 0.16, 0.2, 0.5); o.s *= 1 + 0.26 * f; const k = 1 + 0.1 * f; o.x *= k; o.y *= k } } },
    { id: 'spark', kind: 'sign', label: 'Spark', dur: 2.2, note: 'One dot turns gold, its neighbors answer, then the center does.',
      at: (T, n, F) => { const list = inner(F), p = list[Math.floor(hash(n + 0.3) * list.length)]; return (d, o) => { const q = Math.hypot(d.x - p.x, d.y - p.y), f = d === p ? flash(T, 0.35, 1.5) : q < F.one * (F.small ? 1.68 : 1.3) ? 0.5 * flash(T - 0.22, 0.3, 0.9) : 0, c = d.t < 0.01 ? flash(T - 0.75, 0.3, 0.9) : 0; o.g = Math.max(o.g, d === p ? f : f * 0.45); o.s *= 1 + (d === p ? 0.5 : 0.35) * f + 0.2 * c } } },
    { id: 'message', kind: 'sign', label: 'Message in', dur: 2.2, note: 'A gold light steps from the rim to the center, and the center receives it.',
      at: (T, n, F) => { const path = once('p' + n + '-' + F.id, () => pathOf(F, n).slice(0, -1)); return (d, o) => { stepped(T, path, d, o); beat(T - path.length * pace(path), d, o) } } },
    { id: 'out', kind: 'sign', label: 'Message out', dur: 2.2, note: 'The center beats and a gold light steps out to the rim.',
      at: (T, n, F) => { const path = once('o' + n + '-' + F.id, () => pathOf(F, n).slice(0, -1).reverse()); return (d, o) => { beat(T, d, o); stepped(T - 0.25, path, d, o) } } },
    { id: 'meet', kind: 'sign', label: 'Two meet', dur: 2.4, note: 'Two lights come in from opposite sides and meet at the center.',
      at: (T, n, F) => { const p = once('m' + n + '-' + F.id, () => { const a = pathOf(F, n), z = a[0], far = rimOf(F).sort((u, v) => Math.hypot(u.x + z.x, u.y + z.y) - Math.hypot(v.x + z.x, v.y + z.y))[0]; return [a.slice(0, -1), pathFrom(F, far).slice(0, -1)] }); return (d, o) => { stepped(T, p[0], d, o); stepped(T, p[1], d, o); beat(T - Math.max(...p.map((q) => q.length * pace(q))), d, o) } } },
    { id: 'heart', kind: 'sign', label: 'Heartbeat', dur: 1.7, note: 'Two soft beats move through the rings.',
      at: (T) => (d, o) => { const f = flash(T - d.t * 0.5, 0.16, 0.36) + 0.65 * flash(T - 0.34 - d.t * 0.5, 0.16, 0.5); o.s *= 1 + 0.2 * f; if (d.t > 0.25) o.h = Math.max(o.h, 0.14 * f) } },
    { id: 'bloom', kind: 'sign', label: 'Bloom', dur: 3, note: 'Gold spreads through the whole mark and settles back.',
      at: (T) => (d, o) => { const f = flash(T - d.t * 0.7, 0.35, 1.5); o.g = Math.max(o.g, 0.9 * f); o.s *= 1 + 0.2 * f } },
    { id: 'none', label: 'Nothing', dur: 0, note: 'No moments.', at: () => null },
  ]
  // What happens in the app, and the moment that answers it.
  const SIGNALS = {
    message: ['message', 'A message arrives'], sent: ['out', 'You send or save something'], joined: ['spark', 'Someone joins a holon of yours'],
    connected: ['meet', 'A connection is accepted'], call: ['heart', 'A call starts'], soon: ['round', 'An event is about to begin'],
    milestone: ['bloom', 'Setup finished, first post'], page: ['sweep', 'You change page'],
  }

  /* ── loaders: T runs, p is progress 0..1 where there is one ── */
  // u lit, head how gold
  const lit = (o, u, head) => { o.a *= mix(0.2, 1, Math.max(u, head)); o.s *= mix(0.6, 1, u) + 0.28 * head; o.g = Math.max(o.g, head) }
  const LOAD = [
    { id: 'spread', gold: true, rec: true, progress: true, label: 'Gold spreading', use: 'Uploads, imports, exports', note: 'Dot by dot from the center, led by gold. For anything with a percentage.',
      at: (T, p) => (d, o) => { const e = p * 1.07, u = clamp((e - d.order) / 0.06); lit(o, u, bell(e - d.order - 0.03, 0.05) * (p < 0.995 ? 1 : 0)) } },
    { id: 'flow', gold: true, label: 'Gold flowing', use: 'Pages and lists', note: 'Gold washes outward and leaves the rings lit, then they dim before the next wash. The everyday wait.',
      at: (T) => (d, o) => { const q = frac(T / 2.2 - d.t * 0.45); if (d.t < 0.01) { o.s *= 1 + 0.1 * bell(q - 0.05, 0.09); return } lit(o, clamp(q / 0.06) * (1 - inOut(clamp((q - 0.36) / 0.5))), 0.85 * (bell(q - 0.06, 0.075) + bell(q - 1.06, 0.075))) } },
    { id: 'inward', gold: true, label: 'Gold gathering', use: 'Search, finding matches', note: 'Gold travels from the rim to the center, again and again. Bringing things in.',
      at: (T) => (d, o) => { const q = frac(T / 2.1 - (1 - d.t) * 0.55); if (d.t < 0.01) { o.s *= 1 + 0.2 * bell(q - 0.1, 0.12); return } lit(o, clamp(q / 0.06) * (1 - inOut(clamp((q - 0.2) / 0.62))), 0.9 * (bell(q - 0.06, 0.08) + bell(q - 1.06, 0.08))) } },
    { id: 'spiral', gold: true, label: 'Gold spiraling', use: 'Writing with AI', note: 'Three gold arms turn slowly outward. For waits that are thinking rather than fetching.',
      at: (T) => (d, o) => { if (d.t < 0.01) { o.s *= 1 + 0.07 * Math.sin(T * 2.4); return } const a = frac((d.ang / TAU) * 3 + d.t * 1.5 - T * 0.5), b = Math.pow(0.5 + 0.5 * Math.cos(TAU * a), 3); lit(o, 0.25 + 0.75 * b, 0.8 * b * b * clamp(1.15 - d.t * 0.5)) } },
    { id: 'rays', gold: true, label: 'Gold along six', use: 'Joining a call, connecting people', note: 'Gold runs out the six lines, and the fields between fill in behind it.',
      at: (T) => { const q = frac(T / 2.4); return (d, o) => { if (d.t < 0.01) return; const s = frac((d.ang / TAU) * 6), off = Math.min(s, 1 - s) * 2, x = q * 1.9 - 0.1 - d.t * 0.75 - off * 0.35; lit(o, clamp(x / 0.15 + 0.5) * (1 - inOut(clamp((q - 0.74) / 0.22))), bell(x, 0.12) * (1 - off)) } } },
    { id: 'stepped', gold: true, progress: true, label: 'Gold by steps', use: 'Setup and onboarding', note: 'One ring for each of five steps, the current one waiting in gold.',
      at: (T, p) => { const n = p * 5, cur = Math.floor(n + 0.001), f = n - cur; return (d, o) => { if (d.t < 0.01) return; const here = d.step === cur && p < 0.999; lit(o, d.step < cur ? 1 : here ? 0.5 + 0.5 * f : 0, here ? 0.55 + 0.3 * Math.sin(T * 3) : 0) } } },
    { id: 'pulse', label: 'Pulse', use: 'Buttons, tiny waits', note: 'Rings brighten outward from the gold center. Reads best at the smallest sizes.',
      at: (T) => { const w = ((T / 1.5) % 1) * 1.5 - 0.2; return (d, o, F) => { const b = bell(d.t - w, 0.2); if (d.t < 0.01) { const c = bell(((T / 1.5) % 1) - 0.1, 0.16); o.s *= 0.9 + 0.2 * c; return } o.s *= mix(F.small ? 0.8 : 0.62, 1.15, b); o.a *= mix(F.small ? 0.45 : 0.35, 1, b) } } },
    { id: 'fill', label: 'Ring by ring', note: 'Rings switch on one after another, hold, then let go together.',
      at: (T) => { const q = (T / 2) % 1; return (d, o) => { const u = outCubic(clamp((q - d.t * 0.5) / 0.14)), out = 1 - inOut(clamp((q - 0.78) / 0.2)), k = d.t < 0.01 ? 1 : u * out; o.a *= mix(0.18, 1, k); o.s *= mix(0.6, 1, k) } } },
    { id: 'comet', label: 'Comet', note: 'A light circles the rings and trails off. Closest to a spinner.',
      at: (T) => (d, o) => { if (d.t < 0.01) { o.s *= 1 + 0.08 * Math.sin(T * 4); return } const a = frac(T * 0.75 - d.ang / TAU), b = Math.pow(1 - a, 2.2) * clamp(a / 0.04); o.a *= 0.25 + 0.75 * b; o.s *= 0.68 + 0.42 * b } },
    { id: 'inout', label: 'Gather and release', note: 'The mark folds into its center and opens again.',
      at: (T) => (d, o) => { const q = frac(T / 2.3 - d.t * 0.06), e = 0.5 - 0.5 * Math.cos(TAU * q), k = mix(0.28, 1, e); o.x *= k; o.y *= k; o.s *= mix(0.55, 1, e); o.ct = d.t * mix(0.1, 1, e) } },
    { id: 'stars', label: 'Constellation', note: 'Dots wake and sleep in no order, gold where they wake.',
      at: (T) => (d, o) => { const b = Math.pow(0.5 + 0.5 * Math.sin(T * (1.6 + 1.6 * d.n) + d.m * TAU), 3); if (d.t < 0.01) return; o.a *= 0.25 + 0.75 * b; o.s *= 0.65 + 0.45 * b; o.g = Math.max(o.g, 0.55 * Math.pow(b, 4)) } },
  ]
  // the loader letting go into the finished mark
  const settle = (fx, T) => { const u = inOut(clamp(T / 0.5)); return (d, o, F) => { if (fx) fx(d, o, F); o.x = mix(o.x, d.x, u); o.y = mix(o.y, d.y, u); o.s = mix(o.s, 1, u); o.a = mix(o.a, 1, u); o.ct = mix(o.ct, d.t, u); o.g *= 1 - u; o.h *= 1 - u; o.s *= 1 + 0.22 * flash(T - 0.3 - d.t * 0.45, 0.16, 0.45) } }

  const find = (list, id) => list.find((x) => x.id === id) || list[0]
  return { TAU, clamp, mix, outCubic, inOut, bell, flash, hash, field, fieldAt, withRings, FULL, MID, SMALL, drawMark, blend, ARRIVE, IDLE, EVENT, SIGNALS, LOAD, settle, find }
})();

// <holos-mark>: the animated mark as one element. CSS sizes it; attributes drive it.
//   idle      still (default) | living | sway | breathe | tide | light | shimmer
//   amount    how strong the idle is, 1 by default
//   moments   random (plays at random, and answers signals) | signals | none (default)
//   every     seconds between random moments, "20 45" by default
//   pool      which moments may play at random: "sweep wave glimmer warm"
//   hover     answers the pointer on the link or button around it
//   arrive    plays an entrance when added: gdawn | gdawn3 | unfold | …
//   once      with arrive: plays once per browser session, under this name
//   loading   spread | flow | inward | spiral | rays | stepped | pulse | …
//   progress  0..1, for spread and stepped
//   rings     5 | 6 | 7; otherwise by size: 7 from 160px, 5 under 40px, 6 between.
//             In CSS, --holos-rings does the same, for a media query
//   ground    dark | light; otherwise the nearest data-theme, then the device
//   label     read aloud; without it the mark is decorative
// It writes back `phase` (mark, name, done while arriving) and `busy`.
// HolosMark.signal('message') plays the moment for something that happened.
(function () {
  if (customElements.get('holos-mark')) return
  const M = HolosMotion, { clamp, mix, find } = M
  const CSS = ':host{display:inline-block;position:relative;inline-size:36px;block-size:36px;vertical-align:middle;flex:none}:host([hidden]){display:none}canvas{position:absolute;inset:-15%;inline-size:130%;block-size:130%;pointer-events:none}:host([phase=mark]) canvas,:host([phase=name]) canvas{inset:-60%;inline-size:220%;block-size:220%}'
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const night = matchMedia('(prefers-color-scheme: dark)')
  const all = new Set()
  let count = 0

  class HolosMark extends HTMLElement {
    static observedAttributes = ['idle', 'moments', 'every', 'pool', 'loading', 'progress', 'ground', 'label', 'hover', 'rings']
    constructor() {
      super()
      const s = this.attachShadow({ mode: 'open' })
      s.innerHTML = '<style>' + CSS + '</style><canvas part="canvas"></canvas>'
      this._cv = s.querySelector('canvas')
      this._c = this._cv.getContext('2d')
      this._now = 0; this._last = 0; this._raf = 0; this._w = 0
      this._moment = null; this._queue = []; this._recent = {}
      this._load = null; this._p = 0; this._arrive = null
      this._tick = this._tick.bind(this)
      this._in = () => { if (this.hasAttribute('hover') && !this._moment && !this._load && !this._arrive) this._start('wave', 1.25) }
    }
    connectedCallback() {
      all.add(this)
      this._ro = new ResizeObserver(() => this._fit())
      this._ro.observe(this); this._ro.observe(this._cv)
      this._io = new IntersectionObserver((e) => { this._seen = e[e.length - 1].isIntersecting; if (!this._seen) this._drop(); this._wake() })
      this._seen = true
      this._io.observe(this)
      this._link = this.closest('a, button') || this
      this._link.addEventListener('pointerenter', this._in)
      this._aria()
      this._fit()
      const a = this.getAttribute('arrive'), key = this.getAttribute('once')
      let skip = false
      if (key) try { skip = sessionStorage.getItem('holos-mark:' + key) === '1'; sessionStorage.setItem('holos-mark:' + key, '1') } catch {}
      if (a !== null && !skip) this.arrive(a || undefined)
      else if (a !== null) this.setAttribute('phase', 'done')
      this._loadChange(this.getAttribute('loading'))
      this._schedule()
    }
    disconnectedCallback() {
      all.delete(this)
      this._ro.disconnect(); this._io.disconnect()
      this._link.removeEventListener('pointerenter', this._in)
      clearTimeout(this._timer); cancelAnimationFrame(this._raf); this._raf = 0
    }
    attributeChangedCallback(name, was, v) {
      if (!this._ro || was === v) return
      if (name === 'loading') this._loadChange(v)
      else if (name === 'label') this._aria()
      else if (name === 'rings') this._fit()
      else if (name === 'full') this._fit()
      else if (name === 'moments' || name === 'every') this._schedule()
      this._wake()
    }
    /* ── what it can be asked to do ── */
    // Play one moment now (light moments give way to it; signs wait their turn).
    play(id) {
      const e = M.EVENT.find((x) => x.id === id)
      if (!e || !e.dur || this._load || this._arrive) return false
      const cur = this._moment
      if (!cur) this._start(id)
      else if (cur.e.kind === 'light') { if (e.kind === 'sign') { cur.out = cur.out || this._now; this._queue.unshift(id) } }
      else if (this._queue.length < 2 && cur.e.id !== id) this._queue.push(id)
      return true
    }
    // Something happened. The same thing again within four seconds is one moment.
    signal(kind) {
      const s = M.SIGNALS[kind], t = performance.now()
      if (!s || t - (this._recent[kind] || -1e9) < 4000) return false
      this._recent[kind] = t
      return this.play(s[0])
    }
    arrive(id) {
      const a = reduce.matches ? find(M.ARRIVE, 'fade') : find(M.ARRIVE, id || 'gdawn')
      this._moment = null; this._queue = []
      this._arrive = { a, t: this._now }
      this.setAttribute('phase', 'mark')
      this._fit(); this._wake()
      return new Promise((ok) => { this._arrived = ok })
    }
    get progress() { return +(this.getAttribute('progress') || 0) }
    set progress(v) { this.setAttribute('progress', clamp(+v || 0)) }

    /* ── inside ── */
    _aria() { const l = this.getAttribute('label'); if (l) { this.setAttribute('role', 'img'); this.setAttribute('aria-label', l); this.removeAttribute('aria-hidden') } else { this.setAttribute('aria-hidden', 'true'); this.removeAttribute('role'); this.removeAttribute('aria-label') } }
    _ground() {
      const g = this.getAttribute('ground')
      if (g === 'dark' || g === 'light') return g
      const t = this.closest('[data-theme]'), v = t && t.dataset.theme
      return v === 'dark' || v === 'light' ? v : night.matches ? 'dark' : 'light'
    }
    _fit() {
      const w = this.clientWidth, cw = this._cv.clientWidth, ch = this._cv.clientHeight, dpr = Math.min(3, devicePixelRatio || 1)
      if (!w || !cw) return
      this._w = Math.min(w, this.clientHeight || w); this._cw = cw; this._ch = ch
      this._cv.width = Math.round(cw * dpr); this._cv.height = Math.round(ch * dpr)
      this._c.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = this.getAttribute('rings') || getComputedStyle(this).getPropertyValue('--holos-rings').trim()
      this._F = n ? M.withRings(n) : M.fieldAt(this._w)
      this._draw()
    }
    _loadChange(id) {
      const had = this._load
      if (id !== null && id !== undefined) {
        let l = find(M.LOAD, id || 'flow')
        if (l.progress && !this.hasAttribute('progress')) l = find(M.LOAD, 'flow')   // no number to show
        this._moment = null; this._queue = []
        this._load = { l, t: this._now, k: had ? had.k : 0 }
        this._p = this.progress
        this.setAttribute('busy', '')
      } else if (had && !had.end) { had.end = this._now; this._p = 1; this.removeAttribute('busy') }
      this._wake()
    }
    _start(id, speed = 1) { this._moment = { e: find(M.EVENT, id), t: this._now, n: ++count * 7 + Math.floor(Math.random() * 1000), speed, out: 0 }; this._wake() }
    _schedule() {
      clearTimeout(this._timer)
      if (this.getAttribute('moments') !== 'random') return
      const [a, b] = (this.getAttribute('every') || '20 45').split(/[\s,]+/).map(Number), lo = Math.max(1, a || 20), hi = Math.max(lo, b || lo)
      this._timer = setTimeout(() => {
        this._schedule()
        if (document.hidden || !this._seen || reduce.matches || this._moment || this._load || this._arrive) return
        const pool = (this.getAttribute('pool') || 'sweep wave glimmer warm').split(/[\s,]+/).filter((x) => M.EVENT.some((e) => e.id === x && e.dur))
        const fresh = pool.filter((x) => x !== this._lastLight), pick = fresh.length ? fresh : pool
        if (!pick.length) return
        this._lastLight = pick[Math.floor(Math.random() * pick.length)]
        this._start(this._lastLight)
      }, (lo + Math.random() * (hi - lo)) * 1000)
    }
    // Off screen: moments and finished loaders are let go; an entrance waits to be seen
    _drop() { this._moment = null; this._queue = []; if (this._load && this._load.end) this._load = null }
    _idle() { const id = this.getAttribute('idle'); return id && id !== 'still' && !reduce.matches ? find(M.IDLE, id) : null }
    _active() { return !!(this._moment || this._load || this._arrive || this._idle()) }
    _wake() { if (!this._raf && this.isConnected) { this._last = 0; this._raf = requestAnimationFrame(this._tick) } }
    _tick(ms) {
      this._raf = 0
      const dt = this._last ? Math.min(0.05, (ms - this._last) / 1000) : 0
      this._last = ms
      this._now += dt
      const T = this._now, a = this._arrive
      if (a) {
        const t = T - a.t
        if (t > a.a.name && this.getAttribute('phase') === 'mark') this.setAttribute('phase', 'name')
        if (t > Math.max(a.a.dur, a.a.name + 0.9)) { this._arrive = null; this.setAttribute('phase', 'done'); if (this._arrived) this._arrived(); this.dispatchEvent(new CustomEvent('arrived', { bubbles: true })); this._fit() }
      }
      const m = this._moment
      if (m && ((T - m.t) * m.speed > m.e.dur || (m.out && T - m.out > 0.25))) {
        this._moment = null
        if (this._queue.length) this._start(this._queue.shift())
      }
      const L = this._load
      if (L) {
        this._p += ((L.end ? 1 : this.progress) - this._p) * Math.min(1, dt * 6)
        L.k = Math.min(1, L.k + dt / 0.35)
        if (L.end && T - L.end > 1.3) this._load = null
      }
      this._draw()
      if (this._active() && this._seen) this._raf = requestAnimationFrame(this._tick)
    }
    _fxs() {
      const T = this._now, a = this._arrive, m = this._moment, L = this._load, out = []
      if (a) return [a.a.at(T - a.t)]
      const idle = this._idle()
      if (idle) out.push(M.blend(idle.at(T, +(this.getAttribute('amount') || 1)), L ? 1 - L.k : clamp(T / 0.8)))
      if (m) {
        if (reduce.matches) { const f = M.flash(T - m.t, 0.3, 1.2); out.push((d, o) => { o.h = Math.max(o.h, 0.3 * f) }) }
        else out.push(M.blend(m.e.at((T - m.t) * m.speed, m.n, this._F), m.out ? 1 - clamp((T - m.out) / 0.25) : 1))
      }
      if (L) {
        const t = T - L.t, fx = reduce.matches ? ((s) => (d, o) => { o.a *= s })(L.l.progress ? mix(0.35, 1, this._p) : 0.7 + 0.3 * Math.cos(t * 2)) : L.l.at(t, this._p)
        out.push(L.end ? M.settle(fx, T - L.end) : M.blend(fx, L.k))
      }
      return out
    }
    _draw() {
      if (!this._w) return
      this._c.clearRect(0, 0, this._cw, this._ch)
      M.drawMark(this._c, this._F, this._ground(), this._cw / 2, this._ch / 2, this._w, this._fxs())
    }
  }
  const redraw = () => { for (const x of all) x._wake() }
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-theme'] })
  night.addEventListener('change', redraw)
  addEventListener('resize', () => { for (const x of all) x._fit() })
  reduce.addEventListener('change', redraw)
  document.addEventListener('visibilitychange', redraw)
  customElements.define('holos-mark', HolosMark)
  // Every mark on the page that listens (moments="random" or "signals") answers.
  HolosMark.signal = (kind) => { for (const x of all) if (/random|signals/.test(x.getAttribute('moments') || '')) x.signal(kind) }
  HolosMark.motions = M
  addEventListener('holos:signal', (e) => HolosMark.signal(e.detail && e.detail.kind))
  window.HolosMark = HolosMark
})();
})();
