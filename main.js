/* Global Spirituality: home page behavior.
   1. Hero globe: grows from one seed point into a sphere, the three 2008
      doorways light first, then the four added ones.
   2. Tensions: eight triangles (two poles and the place that holds both).
   3. Ecology: lines grow from one point, part, travel together, part again,
      and all reach the arc of now.
   Colors are read from the product layer, so the page has one palette. */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const rootStyle = getComputedStyle(document.documentElement);

// Turn any CSS color (oklch included) into [r, g, b] through a 1px canvas.
const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
function rgb(cssColor) {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = cssColor;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;
const seed = (name) => rgb(rootStyle.getPropertyValue(`--seed-own-${name}`).trim() || "#888");

const DOORS = ["i", "thou", "it", "we", "here", "body", "making"].map((k) => ({
  key: k,
  name: { i: "I", thou: "Thou", it: "It", we: "We", here: "Here", body: "Body", making: "Making" }[k],
  c: seed(k),
}));
const DOOR = Object.fromEntries(DOORS.map((d) => [d.key, d]));
// roles are light-dark() expressions on :root, so read them resolved, off the body
const bodyStyle = getComputedStyle(document.body);
const INK = rgb(bodyStyle.color || "#1c1a17");
const PAPER = rgb(bodyStyle.backgroundColor || "#f7f4ee");

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------------- 1. Globe ---------------- */
(function globe() {
  const canvas = document.getElementById("globe");
  if (!canvas) return;
  const hero = canvas.parentElement;
  const ctx = canvas.getContext("2d");

  const N = 1000;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const pts = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = golden * i;
    pts.push([Math.cos(t) * r, y, Math.sin(t) * r]);
  }
  // The 2008 doorways first, then the four added in 2026
  const ARRIVE = [0.42, 0.48, 0.54, 0.68, 0.73, 0.78, 0.83];
  const doors = DOORS.map((d, i) => {
    const lat = Math.sin(i * 2.1) * 0.85;
    const lon = (i / DOORS.length) * Math.PI * 2;
    return { ...d, at: ARRIVE[i], p: [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)] };
  });

  let w, h, dpr, R, cx, cy;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(w, h) * 0.42;
    cx = w / 2; cy = h / 2;
  }

  function rot([x, y, z], a, tilt) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const X = x * ca + z * sa;
    let Z = -x * sa + z * ca;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const Y = y * ct - Z * st;
    Z = y * st + Z * ct;
    return [X, Y, Z];
  }

  const INTRO = 5200;
  let t0 = null;

  function draw(now) {
    if (t0 === null) t0 = now;
    const p = reduceMotion ? 1 : clamp01((now - t0) / INTRO);
    const settle = easeOut(clamp01((p - 0.1) / 0.75));
    // spin unwinds as the sphere forms, then turns slowly for good
    const a = now * 0.00005 + (1 - settle) * 3.2;
    const tilt = 0.35;
    ctx.clearRect(0, 0, w, h);

    // the seed: one point that swells and gives way to the sphere
    if (p < 0.3) {
      const s = clamp01(p / 0.1);
      const fade = 1 - clamp01((p - 0.16) / 0.14);
      ctx.fillStyle = rgba(INK, 0.85 * fade);
      ctx.beginPath(); ctx.arc(cx, cy, 2 + s * 3 + Math.sin(now / 160) * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba(INK, 0.25 * fade);
      ctx.beginPath(); ctx.arc(cx, cy, 8 + s * 26, 0, Math.PI * 2); ctx.stroke();
    }

    // points unfurl from the seed along the spiral that placed them
    for (let i = 0; i < N; i++) {
      const q = easeOut(clamp01((p - 0.1 - (i / N) * 0.45) / 0.3));
      if (q <= 0) continue;
      const src = pts[i];
      const k = 0.08 + 0.92 * q;
      const [x, y, z] = rot([src[0] * k, src[1] * k, src[2] * k], a + (1 - q) * 1.5, tilt);
      const depth = (z + 1) / 2;
      ctx.fillStyle = rgba(INK, (0.1 + depth * 0.5) * q);
      const s = 1 + depth * 1.6;
      ctx.fillRect(cx + x * R - s / 2, cy - y * R - s / 2, s, s);
    }

    // threads between neighboring doorways, drawn once all have arrived
    const proj = doors.map((d) => ({ ...d, q: rot(d.p, a, tilt) }));
    const threads = easeInOut(clamp01((p - 0.86) / 0.14));
    if (threads > 0) {
      ctx.lineWidth = 1;
      for (let i = 0; i < doors.length; i++) {
        const A = doors[i].p, B = doors[(i + 1) % doors.length].p;
        const steps = Math.max(1, Math.round(24 * threads));
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const u = (s / 24);
          let v = [A[0] * (1 - u) + B[0] * u, A[1] * (1 - u) + B[1] * u, A[2] * (1 - u) + B[2] * u];
          const len = Math.hypot(...v) || 1;
          v = v.map((n) => (n / len) * 1.02);
          const [x, y] = rot(v, a, tilt);
          s === 0 ? ctx.moveTo(cx + x * R, cy - y * R) : ctx.lineTo(cx + x * R, cy - y * R);
        }
        ctx.strokeStyle = rgba(INK, 0.16);
        ctx.stroke();
      }
    }

    // doorway lights, back to front; each blooms with a ring as it arrives
    proj.sort((m, n) => m.q[2] - n.q[2]);
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    for (const d of proj) {
      const g = clamp01((p - d.at) / 0.08);
      if (g <= 0) continue;
      const [x, y, z] = d.q;
      const depth = (z + 1) / 2;
      const px = cx + x * R, py = cy - y * R;
      const r = (4 + depth * 7) * easeOut(g);
      const alpha = 0.25 + depth * 0.75;
      const glow = ctx.createRadialGradient(px, py, 0, px, py, r * 3.2);
      glow.addColorStop(0, rgba(d.c, alpha));
      glow.addColorStop(1, rgba(d.c, 0));
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(px, py, r * 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgba(d.c, alpha);
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      const ring = clamp01((p - d.at) / 0.12);
      if (ring < 1) {
        ctx.strokeStyle = rgba(d.c, 0.6 * (1 - ring));
        ctx.beginPath(); ctx.arc(px, py, 6 + ring * 46, 0, Math.PI * 2); ctx.stroke();
      }
      if (depth > 0.45) {
        ctx.fillStyle = rgba(INK, (depth - 0.45) * 1.6 * g);
        ctx.fillText(d.name.toUpperCase(), px, py - r - 8);
      }
    }

    hero.style.setProperty("--gs-intro", easeOut(clamp01((p - 0.5) / 0.35)).toFixed(3));
  }

  let running = false, raf = 0, visible = true;
  function loop(t) { draw(t); raf = requestAnimationFrame(loop); }
  function start() { if (!running) { running = true; raf = requestAnimationFrame(loop); } }
  function stop() { running = false; cancelAnimationFrame(raf); }

  resize();
  window.addEventListener("resize", () => { resize(); if (!running) draw(performance.now()); });
  if (reduceMotion) {
    draw(performance.now());
    document.fonts && document.fonts.ready.then(() => draw(performance.now()));
    return;
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : visible && start()));
})();

/* ---------------- 2. Tensions ---------------- */
(function tensions() {
  const svg = document.getElementById("tri");
  const minis = document.getElementById("minis");
  if (!svg || !minis) return;
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };

  // a: left pole, b: right pole, c: the place that holds both (top)
  const T = [
    { a: "Unity", b: "Diversity", c: "Unity in diversity", col: ["i", "it", "here"],
      ta: "You look first for what joins people and paths: one ground under many names.",
      tb: "You look first for what makes each path its own. Difference is how life stays alive.",
      tc: "You hold the one and the many together. Each path is distinct, and all of them belong to one world." },
    { a: "Absolute", b: "Relative", c: "Two truths", col: ["i", "here", "it"],
      ta: "You rest in what doesn’t change: the ground of being, the silence behind everything.",
      tb: "You live in the particulars: this body, this family, this moment in history.",
      tc: "Ultimate and everyday truth at once. The sacred turns up in ordinary life, and ordinary life is enough." },
    { a: "Essence", b: "Expression", c: "Embodiment", col: ["thou", "making", "body"],
      ta: "You care most about what’s at the core, beneath the forms each tradition takes.",
      tb: "You care most about the forms: the rituals, stories, songs and laws that carry a tradition.",
      tc: "Essence lives in its expressions. You honor the core by honoring the form." },
    { a: "Individual", b: "Communal", c: "Relational", col: ["i", "we", "thou"],
      ta: "Your path is your own: inner practice, personal insight, your own conscience.",
      tb: "Your path is shared: the congregation, the circle, the people you belong to.",
      tc: "You grow through relationship, and you come to know yourself with others." },
    { a: "Mind", b: "Body", c: "Whole person", col: ["it", "body", "here"],
      ta: "You come to the sacred through thought, study and contemplation.",
      tb: "You come to the sacred through breath, movement, the senses and work.",
      tc: "Thinking and sensing, study and practice, as one way of knowing." },
    { a: "Transcendent", b: "Immanent", c: "Within and beyond", col: ["thou", "here", "i"],
      ta: "The sacred is beyond the world, greater than anything we can see.",
      tb: "The sacred is here in the world: in land, bodies, creatures and seasons.",
      tc: "The sacred is in everything, and it’s also more than everything." },
    { a: "Empirical", b: "Intuitive", c: "Discernment", col: ["it", "we", "making"],
      ta: "You trust what can be tested, measured and shared as evidence.",
      tb: "You trust inner knowing: dreams, the body’s sense, the heart’s sense of what’s true.",
      tc: "You test your intuitions, and you listen for what the evidence can’t hold yet." },
    { a: "Masculine", b: "Feminine", c: "Union", col: ["making", "body", "thou"],
      ta: "Qualities many traditions call masculine: direction, structure, the clear line.",
      tb: "Qualities many traditions call feminine: receptivity, nurture, cycles.",
      tc: "Both sets of qualities in one person or one community, whatever anyone’s gender." },
  ];
  // everyone starts a little below the center: the top is not a goal either
  const state = T.map(() => [0.36, 0.36, 0.28]);
  let cur = 0;

  const V = { a: [70, 470], b: [530, 470], c: [300, 72] };
  const toXY = ([wa, wb, wc]) => [
    wa * V.a[0] + wb * V.b[0] + wc * V.c[0],
    wa * V.a[1] + wb * V.b[1] + wc * V.c[1],
  ];
  function toBary([x, y]) {
    const [x1, y1] = V.a, [x2, y2] = V.b, [x3, y3] = V.c;
    const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
    let wa = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / d;
    let wb = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / d;
    let wc = 1 - wa - wb;
    wa = Math.max(0, wa); wb = Math.max(0, wb); wc = Math.max(0, wc);
    const s = wa + wb + wc;
    return [wa / s, wb / s, wc / s];
  }

  // ---- the large triangle
  const defs = el("defs", {}, svg);
  const clip = el("clipPath", { id: "tri-clip" }, defs);
  const triPts = `${V.a.join(",")} ${V.b.join(",")} ${V.c.join(",")}`;
  el("polygon", { points: triPts }, clip);
  const grads = ["a", "b", "c"].map((k) => {
    const g = el("radialGradient", { id: `tri-g-${k}`, cx: V[k][0], cy: V[k][1], r: 420, gradientUnits: "userSpaceOnUse" }, defs);
    const s0 = el("stop", { offset: "0" }, g);
    const s1 = el("stop", { offset: "1", "stop-opacity": "0" }, g);
    return [s0, s1];
  });
  const wash = el("g", { "clip-path": "url(#tri-clip)" }, svg);
  el("polygon", { points: triPts, fill: rgba(PAPER, 1) }, wash);
  ["a", "b", "c"].forEach((k) => el("polygon", { points: triPts, fill: `url(#tri-g-${k})` }, wash));
  el("polygon", { points: triPts, class: "gs-tri-edge", "stroke-width": 1.5 }, svg);
  const pulls = ["a", "b", "c"].map(() => el("line", { class: "gs-tri-pull" }, svg));
  const vdots = ["a", "b", "c"].map((k) => el("circle", { cx: V[k][0], cy: V[k][1], r: 7 }, svg));
  const labels = {
    a: el("text", { x: V.a[0], y: V.a[1] + 40, "text-anchor": "start", "font-size": 15, "letter-spacing": 1.5 }, svg),
    b: el("text", { x: V.b[0], y: V.b[1] + 40, "text-anchor": "end", "font-size": 15, "letter-spacing": 1.5 }, svg),
    c: el("text", { x: V.c[0], y: V.c[1] - 30, "text-anchor": "middle", "font-size": 15, "letter-spacing": 1.5 }, svg),
  };
  const halo = el("circle", { r: 30, opacity: 0.3 }, svg);
  const point = el("circle", { r: 12, class: "gs-tri-point", "stroke-width": 2 }, svg);

  // ---- the eight small ones
  const miniBtns = T.map((t, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "gs-mini u-state t-xs";
    b.setAttribute("aria-pressed", i === cur ? "true" : "false");
    b.setAttribute("aria-label", `${t.a} and ${t.b}`);
    const s = el("svg", { viewBox: "0 0 60 56", "aria-hidden": "true" });
    const m = ([x, y]) => [x / 10, y / 10 + 0.6];
    el("polygon", { points: [V.a, V.b, V.c].map((v) => m(v).join(",")).join(" "), class: "gs-tri-edge", "stroke-width": 1 }, s);
    const dot = el("circle", { r: 3.6 }, s);
    b.append(s);
    const lab = document.createElement("span");
    const la = document.createElement("span"), lb = document.createElement("span");
    la.textContent = t.a; lb.textContent = t.b;
    lab.append(la, lb);
    b.append(lab);
    b.addEventListener("click", () => select(i));
    minis.append(b);
    return { b, dot, m };
  });

  const mix = (w, cols) => cols[0].map((_, ch) => Math.round(w[0] * cols[0][ch] + w[1] * cols[1][ch] + w[2] * cols[2][ch]));

  function reading(t, w) {
    const anchors = [
      { at: [1, 0, 0], h: t.a, p: t.ta },
      { at: [0, 1, 0], h: t.b, p: t.tb },
      { at: [0, 0, 1], h: t.c, p: t.tc },
      { at: [0.5, 0.5, 0], h: `Between ${t.a.toLowerCase()} and ${t.b.toLowerCase()}`, p: `You move between the two, leaning on one or the other as the day asks. The place above, ${t.c.toLowerCase()}, is where they meet.` },
      { at: [0.5, 0, 0.5], h: `${t.a}, held with ${t.b.toLowerCase()}`, p: `${t.tc} ${t.a} is still your home ground.` },
      { at: [0, 0.5, 0.5], h: `${t.b}, held with ${t.a.toLowerCase()}`, p: `${t.tc} ${t.b} is still your home ground.` },
      { at: [1 / 3, 1 / 3, 1 / 3], h: "Near the center", p: `All three are in play: ${t.a.toLowerCase()}, ${t.b.toLowerCase()} and ${t.c.toLowerCase()}. Each place in this triangle has its gifts. Where you stand today isn't where you have to stay.` },
    ];
    let best = anchors[0], bd = Infinity;
    for (const an of anchors) {
      const d = (an.at[0] - w[0]) ** 2 + (an.at[1] - w[1]) ** 2 + (an.at[2] - w[2]) ** 2;
      if (d < bd) { bd = d; best = an; }
    }
    return best;
  }

  const rk = document.getElementById("reading-k");
  const rh = document.getElementById("reading-h");
  const rp = document.getElementById("reading-p");
  let lastHeading = "";

  function render() {
    const t = T[cur];
    const cols = t.col.map((k) => DOOR[k].c);
    grads.forEach(([s0], i) => { s0.setAttribute("stop-color", rgba(cols[i], 1)); s0.setAttribute("stop-opacity", "0.38"); });
    grads.forEach(([, s1], i) => s1.setAttribute("stop-color", rgba(cols[i], 1)));
    labels.a.textContent = t.a.toUpperCase();
    labels.b.textContent = t.b.toUpperCase();
    labels.c.textContent = t.c.toUpperCase();
    vdots.forEach((d, i) => d.setAttribute("fill", rgba(cols[i], 1)));

    const w = state[cur];
    const [x, y] = toXY(w);
    ["a", "b", "c"].forEach((k, i) => {
      const l = pulls[i];
      l.setAttribute("x1", x); l.setAttribute("y1", y);
      l.setAttribute("x2", V[k][0]); l.setAttribute("y2", V[k][1]);
      l.setAttribute("stroke", rgba(cols[i], 0.25 + 0.65 * w[i]));
      l.setAttribute("stroke-width", (1 + 7 * w[i]).toFixed(2));
    });
    const c = mix(w, cols);
    halo.setAttribute("cx", x); halo.setAttribute("cy", y); halo.setAttribute("fill", rgba(c, 1));
    point.setAttribute("cx", x); point.setAttribute("cy", y);
    svg.setAttribute("aria-label", `${t.a}, ${t.b} and ${t.c}. Your point: ${Math.round(w[0] * 100)}% ${t.a}, ${Math.round(w[1] * 100)}% ${t.b}, ${Math.round(w[2] * 100)}% ${t.c}.`);

    miniBtns.forEach(({ b, dot, m }, i) => {
      const [mx, my] = m(toXY(state[i]));
      dot.setAttribute("cx", mx); dot.setAttribute("cy", my);
      const mc = T[i].col.map((k) => DOOR[k].c);
      dot.setAttribute("fill", rgba(mix(state[i], mc), 1));
      b.setAttribute("aria-pressed", i === cur ? "true" : "false");
    });

    const r = reading(t, w);
    rk.textContent = `${cur + 1} of ${T.length} · ${t.a} and ${t.b}`;
    if (r.h !== lastHeading) { rh.textContent = r.h; rp.textContent = r.p; lastHeading = r.h; }
  }

  function select(i) { cur = i; lastHeading = ""; render(); }

  function svgPoint(e) {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [p.x, p.y];
  }
  let dragging = false;
  svg.addEventListener("pointerdown", (e) => {
    svg.dataset.pointer = "";
    dragging = true;
    svg.setPointerCapture(e.pointerId);
    state[cur] = toBary(svgPoint(e));
    render();
  });
  svg.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    state[cur] = toBary(svgPoint(e));
    render();
  });
  svg.addEventListener("pointerup", () => (dragging = false));
  svg.addEventListener("pointercancel", () => (dragging = false));
  svg.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 40 : 14;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    delete svg.dataset.pointer;
    const [x, y] = toXY(state[cur]);
    state[cur] = toBary([x + d[0], y + d[1]]);
    render();
  });

  render();
})();

/* ---------------- 3. Ecology ---------------- */
(function ecology() {
  const svg = document.getElementById("eco");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const W = 640, ROOT = [320, 592], TOP = 70, SAG = 46, ROWS = 16;

  // seeded random: everyone sees the same drawing
  let s = 2008;
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  // the tips sit on the arc of now
  const NT = 21;
  const tips = Array.from({ length: NT }, (_, i) => {
    const x = 40 + (i / (NT - 1)) * (W - 80);
    const u = (x - W / 2) / (W / 2 - 40);
    return [x, TOP + SAG * u * u];
  });

  // a family tree over the tips: each group splits off at a row
  const groups = [];
  (function build(lo, hi, start, color, depth) {
    groups.push({ lo, hi, start, color });
    if (hi - lo <= 1) return;
    const parts = hi - lo >= 6 && rand() < 0.35 ? 3 : 2;
    // a tall trunk, then splits that come closer together toward the crown
    const at = depth === 0 ? 5 : Math.min(ROWS - 1, start + 1 + Math.floor(rand() * (depth < 3 ? 3 : 2)));
    let cut = lo;
    for (let k = 0; k < parts; k++) {
      const left = hi - cut, remain = parts - k;
      const size = k === parts - 1 ? left : Math.max(1, Math.round((left / remain) * (0.7 + rand() * 0.6)));
      const c = depth < 1 ? DOORS[(k * 2 + 1) % DOORS.length].c : depth < 3 && rand() < 0.35 ? DOORS[Math.floor(rand() * DOORS.length)].c : color;
      build(cut, cut + size, at, c, depth + 1);
      cut += size;
    }
  })(0, NT, 0, DOORS[0].c, 0);

  const center = (g) => g.start === 0 ? ROOT[0] : tips.slice(g.lo, g.hi).reduce((a, t) => a + t[0], 0) / (g.hi - g.lo);
  // x of line i at row r: the deepest group holding i that has split off by r
  const xs = Array.from({ length: NT }, () => new Array(ROWS + 1));
  const color = new Array(NT);
  for (let i = 0; i < NT; i++) {
    for (let r = 0; r <= ROWS; r++) {
      let best = groups[0];
      for (const g of groups) if (g.lo <= i && i < g.hi && g.start <= r && g.hi - g.lo <= best.hi - best.lo) best = g;
      xs[i][r] = r === ROWS ? tips[i][0] : center(best);
      if (r === ROWS) color[i] = best.color;
    }
  }

  // meetings: neighbors from different families travel together for a while
  for (let m = 0; m < 8; m++) {
    const i = Math.floor(rand() * (NT - 1));
    const r1 = 8 + Math.floor(rand() * (ROWS - 11));
    const r2 = Math.min(ROWS - 2, r1 + 1 + Math.floor(rand() * 2));
    if (Math.abs(xs[i][r1] - xs[i + 1][r1]) < 1) continue; // already together
    for (let r = r1; r <= r2; r++) {
      const mid = (xs[i][r] + xs[i + 1][r]) / 2;
      // pull in the whole family on each side, so lines stay bundled
      for (let j = 0; j < NT; j++) {
        if (Math.abs(xs[j][r] - xs[i][r]) < 0.5 || Math.abs(xs[j][r] - xs[i + 1][r]) < 0.5) xs[j][r] = mid;
      }
    }
  }

  const yAt = (i, r) => (r === ROWS ? tips[i][1] : ROOT[1] - (ROOT[1] - TOP - SAG * 0.2) * (r / ROWS));

  const g = document.createElementNS(NS, "g");
  g.setAttribute("fill", "none");
  g.setAttribute("stroke-linecap", "round");
  g.setAttribute("stroke-linejoin", "round");
  const paths = [];
  for (let i = 0; i < NT; i++) {
    let d = `M${ROOT[0]},${ROOT[1]}`;
    for (let r = 1; r <= ROWS; r++) {
      const x0 = xs[i][r - 1], y0 = yAt(i, r - 1), x1 = xs[i][r], y1 = yAt(i, r);
      const my = (y0 + y1) / 2;
      d += ` C${x0},${my} ${x1},${my} ${x1},${y1}`;
    }
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("stroke", rgba(color[i], 0.55));
    p.setAttribute("stroke-width", 1.8);
    g.appendChild(p);
    paths.push(p);
  }

  // the arc of now
  const arc = document.createElementNS(NS, "path");
  arc.setAttribute("d", `M20,${TOP + SAG * 1.15} Q${W / 2},${TOP - SAG * 1.15} ${W - 20},${TOP + SAG * 1.15}`);
  arc.setAttribute("fill", "none");
  arc.setAttribute("stroke", rgba(INK, 0.35));
  arc.setAttribute("stroke-dasharray", "2 6");
  svg.appendChild(arc);
  svg.appendChild(g);

  const dots = tips.map(([x, y], i) => {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", 4.5);
    c.setAttribute("fill", rgba(color[i], 1));
    svg.appendChild(c);
    return c;
  });
  const root = document.createElementNS(NS, "circle");
  root.setAttribute("cx", ROOT[0]); root.setAttribute("cy", ROOT[1]); root.setAttribute("r", 5);
  root.setAttribute("fill", rgba(INK, 0.8));
  svg.appendChild(root);
  // the label sits on the arc's left end, turned to follow it
  const A0 = [20, TOP + SAG * 1.15], AC = [W / 2, TOP - SAG * 1.15], A1 = [W - 20, TOP + SAG * 1.15];
  const tl = 0.05;
  const bz = (k) => (1 - tl) ** 2 * A0[k] + 2 * (1 - tl) * tl * AC[k] + tl * tl * A1[k];
  const dz = (k) => 2 * (1 - tl) * (AC[k] - A0[k]) + 2 * tl * (A1[k] - AC[k]);
  const ang = (Math.atan2(dz(1), dz(0)) * 180) / Math.PI;
  const label = document.createElementNS(NS, "text");
  label.setAttribute("x", bz(0)); label.setAttribute("y", bz(1) - 9);
  label.setAttribute("transform", `rotate(${ang.toFixed(1)} ${bz(0).toFixed(1)} ${bz(1).toFixed(1)})`);
  label.setAttribute("font-size", 12); label.setAttribute("letter-spacing", 2);
  label.textContent = "NOW";
  svg.appendChild(label);

  if (reduceMotion) return;
  // grow: every line leaves the root together and reaches now together
  paths.forEach((p) => p.style.setProperty("--len", p.getTotalLength().toFixed(1)));
  svg.classList.add("cc-grow");
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    svg.classList.add("cc-grown");
  }, { threshold: 0.35 });
  io.observe(svg);
})();
