/* Splitly orb. A few hundred dots that think as an orb and finish as the Splitly S.
   <splitly-orb state="reading" size="176"></splitly-orb>
   States: ready reading checking splitting sending waiting | done failed
   el.state = "done" moves the same dots into the next shape. el.share = 0.59 fills the orb while waiting. */
(function () {
  const PIECES = ["M16.81 2.66L31.29 2.66L31.29 10.86L16.76 10.86C16.13 10.86 14.6 11.14 13.9 13.04L5.44 13.04C6.45 6.14 11.87 2.66 16.81 2.66Z", "M33.91 2.66L42.13 2.66L42.13 15.52L33.91 15.52Z", "M5.28 15.75L13.54 15.75C13.68 19.45 15.96 19.91 16.76 19.91L18.86 19.91L18.86 28.13L16.81 28.13C11.41 28.13 5.45 23.98 5.28 15.75Z", "M21.47 19.91L31.3 19.91C37.19 19.91 42.7 24.32 42.7 32.63C42.7 40.94 37.19 45.34 31.3 45.34L5.34 45.34L5.34 32.43L13.64 32.43L13.64 37.1L31.03 37.1C33.2 37.1 34.44 35.7 34.44 32.62C34.44 29.54 33.2 28.13 31.03 28.13L21.47 28.13Z"];
  const LIME = [224, 243, 96], BLUE = [90, 165, 255], INK = [244, 244, 241], TAU = Math.PI * 2, R = 0.42;
  const BANDS = [[-1.05, [44, 104, 96]], [-0.72, [120, 214, 184]], [-0.42, [150, 240, 204]], [-0.2, [214, 236, 92]], [0.02, [222, 242, 92]], [0.2, [84, 152, 252]], [0.46, [77, 138, 250]], [0.74, [66, 78, 206]], [1.05, [58, 62, 168]]];
  const DIM = [84, 86, 102];
  const band = (x, y, T) => {
    const v = y + 0.13 * Math.sin(x * 1.7 + T * 0.7) + 0.07 * Math.sin(x * 3.3 - T * 0.5);
    let k = 1; while (k < BANDS.length - 1 && v > BANDS[k][0]) k++;
    const [a, A] = BANDS[k - 1], [b, B] = BANDS[k], m = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return A.map((c, j) => c + (B[j] - c) * m);
  };
  const SOFT = [[-1.1, [64, 168, 160]], [-0.68, [140, 238, 204]], [-0.2, [222, 242, 96]], [0.2, [116, 214, 214]], [0.6, [82, 148, 252]], [1.1, [74, 70, 206]]];
  const lean = (T) => 0.55 + 0.3 * Math.sin(T * 0.5), slide = (T) => 0.14 * Math.sin(T * 0.8);
  const soft = (x, y, T) => {
    const f = lean(T), v = Math.min(1.1, Math.max(-1.1, x * Math.sin(f) + y * Math.cos(f) + slide(T)));
    let k = 1; while (k < SOFT.length - 1 && v > SOFT[k][0]) k++;
    const [a, A] = SOFT[k - 1], [b, B] = SOFT[k], m = (v - a) / (b - a);
    return A.map((c, j) => c + (B[j] - c) * m);
  };
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const io = (v) => ((v = clamp(v)), v * v * (3 - 2 * v));
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

  // n dots spread evenly inside the S, top to bottom
  const cache = {};
  function logo(n) {
    if (cache[n]) return cache[n];
    const c = document.createElement("canvas").getContext("2d"), P = PIECES.map((d) => new Path2D(d));
    const grid = (g) => { const o = []; let r = 0; for (let y = 2.6 + g * 0.5; y < 45.4; y += g * 0.866, r++) for (let x = 5.2 + (r % 2 ? g / 2 : 0) + g * 0.3; x < 43; x += g) { const k = P.findIndex((p) => c.isPointInPath(p, x, y)); if (k >= 0) o.push([x, y, k]); } return o; };
    let lo = 0.5, hi = 9; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (grid(m).length >= n) lo = m; else hi = m; }
    const a = grid(lo), out = []; for (let i = 0; i < n; i++) { const [x, y, k] = a[Math.floor((i * a.length) / n)] || a[0]; out.push([(x - 24) / (56 * R), -(y - 24) / (56 * R), k]); }
    out.gap = lo; return (cache[n] = out);
  }

  // Each shape says where dot i of n belongs. view: already facing you, so it is not turned.
  const ball = (i, n) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, a: 1, s: 1 }; };
  // the S is written from top to bottom: dot i sets off a little after dot i-1
  const mark = (i, n, o, t) => { const p = o.logo[i]; return { x: p[0], y: p[1], z: 0, a: 1, s: o.dotS, c: LIME, view: 1, k: p[2], go: clamp((t - (0.55 * i) / n) / 0.12) }; };
  const ARC = [[0, [160, 240, 206]], [0.3, [222, 242, 96]], [0.6, [92, 160, 255]], [1, [92, 96, 226]]];
  const CHECK = []; for (let u = 0; u < 10; u++) for (let v = -3; v < 3; v++) if (v >= 0 || u < 3) CHECK.push([u, v]);
  const SHAPES = {
    ready: (i, n) => ball(i, n),
    reading(i, n, t) {
      const K = n > 150 ? 11 : 7, w = []; let sum = 0; for (let k = 0; k < K; k++) { const c = Math.cos(((k + 0.5) / K - 0.5) * Math.PI); w.push(c); sum += c; }
      let k = 0, acc = 0, f = (i + 0.5) / n; while (k < K - 1 && f > (acc + w[k]) / sum) acc += w[k++];
      const lat = (0.5 - (k + 0.5) / K) * Math.PI, a = ((f * sum - acc) / w[k]) * TAU, r = Math.cos(lat), y = Math.sin(lat);
      const band = Math.exp(-Math.pow((y - (1.35 - ((t % 1.9) / 1.9) * 2.7)) * 4.2, 2));
      return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, a: 0.68 + 0.32 * band, s: 0.95 + band * 0.75, c: band > 0.3 ? LIME : null };
    },
    checking(i, n, t, o) {
      const u = t % 4.2; if (u > 1.1 && u < 3.7) return mark(i, n, o, u - 1.1);
      const V = Math.min(n, 40), k = i % V, p = ball(k, V), big = k % 5 === 0, on = i < V;
      return { x: p.x, y: p.y, z: p.z, a: on ? 1 : 0, s: on ? (big ? 2 : 1.4) : 0.4, c: big ? LIME : INK, link: on };
    },
    splitting(i, n, t) {
      const u = t % 3.4; if (u < 0.35 || u > 2.6) return ball(i, n);
      const g = i % 4, p = ball(Math.floor(i / 4), Math.ceil(n / 4)), q = 0.41, a = t * 1.1 + g, c = Math.cos(a), s = Math.sin(a);
      const x = p.x * c + p.z * s, z = -p.x * s + p.z * c;
      return { x: (g % 2 ? 0.53 : -0.53) + x * q, y: (g < 2 ? 0.53 : -0.53) + p.y * q, z: z * 0.3, a: 1, s: 0.95, d: (z + 1) / 2, view: 1 };
    },
    people(i, n, t, o) {
      const N = Math.max(1, +(o.getAttribute("people") || 4)), g = i % N, sn = Math.sin(Math.PI / N), q = N === 1 ? 1 : (sn / (1 + sn)) * 0.96, R1 = N === 1 ? 0 : 1 - q / 0.96;
      const p = ball(Math.floor(i / N), Math.ceil(n / N)), a = t * 0.9 + g, c = Math.cos(a), s = Math.sin(a), x = p.x * c + p.z * s, z = -p.x * s + p.z * c;
      const th = (N === 2 ? Math.PI : N === 4 ? Math.PI * 0.75 : Math.PI / 2) - (g / N) * TAU, b = 1 + 0.03 * Math.sin(t * 1.6 + g * 1.7);
      return { x: Math.cos(th) * R1 + x * q * b, y: Math.sin(th) * R1 + p.y * q * b, z: z * 0.3, a: 1, s: N > 9 ? 0.75 : 0.95, d: (z + 1) / 2, view: 1 };
    },
    sending(i, n, t) {
      const K = Math.min(n, 12), k = i % K, a = Math.PI / 2 - (k / K) * TAU, lag = (((t * 0.95 - k / K) % 1) + 1) % 1;
      return { x: Math.cos(a) * 0.8, y: Math.sin(a) * 0.8, z: 0, a: i < K ? 0.22 + 0.78 * Math.pow(1 - lag, 1.5) : 0, s: i < K ? 1.35 : 0.3, c: LIME, view: 1, d: 0.8 };
    },
    waiting(i, n, t, o) {
      const p = ball(i, n), on = p.y < -1 + 2 * o.fill + 0.05 * Math.sin(Math.atan2(p.z, p.x) * 3 + t * 1.6), b = 1 + 0.035 * Math.sin(t * 1.9);
      return { x: p.x * b, y: p.y * b, z: p.z * b, a: on ? 1 : 0.5, s: on ? 1.2 : 0.8, c: on ? LIME : BLUE };
    },
    // a loading ring: two rows of still dots, and a bright arc that runs round them clockwise
    spinning(i, n, t) {
      const M = 22, k = i % M, row = Math.floor(i / M), on = row < 2, a = Math.PI / 2 - ((k + (row % 2) / 2) / M) * TAU, q = row % 2 ? 0.7 : 0.9;
      const lag = (((t * 0.95 - (k + (row % 2) / 2) / M) % 1) + 1) % 1;
      const p = lag / 0.46, lit = p < 1; let j = 1; while (j < ARC.length - 1 && p > ARC[j][0]) j++;
      const [v0, A] = ARC[j - 1], [v1, B] = ARC[j], m = clamp((p - v0) / (v1 - v0));
      return { x: Math.cos(a) * q, y: Math.sin(a) * q, z: 0, a: on ? (lit ? 1 - 0.35 * p * p : 0.34) : 0, s: 1.12, view: 1, col: lit ? A.map((c, k) => c + (B[k] - c) * m) : DIM };
    },
    // a dot-matrix check: 3 rows of dots, drawn from the short arm to the tip; spare dots share a place
    check(i, n, t) {
      const [u, v] = CHECK[i % CHECK.length], g = 0.17 / Math.SQRT2;
      return { x: (u + v - 4) * g, y: (u - v - 3.5) * g, z: 0, a: 1, s: 0.92, c: LIME, view: 1, go: clamp((t - 0.5 * (u + v + 3) / 14) / 0.12) };
    },
    // the dotted S at work: written once, then a light keeps running down it
    signing(i, n, t, o) {
      const p = mark(i, n, o, t), g = Math.exp(-Math.pow((p.y - 1.3 + ((t * 0.85) % 1) * 2.6) * 2.6, 2));
      p.a = t < 0.7 ? 1 : 0.7 + 0.3 * g; p.s *= 0.8 + 0.2 * g; p.col = soft(p.x, p.y, t).map((v) => v + (255 - v) * 0.28 * g); return p;
    },
    done: (i, n, t, o) => mark(i, n, o, t),
    failed(i, n, t, o) {
      const p = mark(i, n, o, 9), k = io((t - 0.95) / 0.5), sh = Math.sin(t * 38) * 0.045 * clamp((t - 0.55) * 8) * (1 - clamp((t - 0.75) / 0.35));
      p.x += sh + (p.k === 3 ? 0.13 : -0.13) * k; p.a = 1 - 0.45 * k; return p;
    },
  };
  const SPIN = { ready: 0.42, reading: 0.34, checking: 0.5, splitting: 0.3, waiting: 0.26 };
  const solidAt = () => false; // always dots, never a flat S

  const live = new Set(), reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0;
  const tick = (now) => { const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; live.forEach((o) => o.step(dt)); raf = live.size ? requestAnimationFrame(tick) : 0; };

  class SplitlyOrb extends HTMLElement {
    static observedAttributes = ["state"];
    get state() { return this.getAttribute("state") || "ready"; }
    set state(v) { this.setAttribute("state", v); }
    connectedCallback() {
      if (!this.cv) this.build();
      this.seen = new IntersectionObserver((e) => { if (e[0].isIntersecting) { live.add(this); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } } else live.delete(this); });
      this.seen.observe(this);
    }
    disconnectedCallback() { live.delete(this); this.seen.disconnect(); }
    attributeChangedCallback() { this.replay(); }
    replay() { this.t = 0; }
    build() {
      const s = +(this.getAttribute("size") || 64); this.W = Math.round(s * Math.min(3, window.devicePixelRatio || 1));
      this.n = s < 24 ? 16 : s < 40 ? 90 : s < 70 ? 110 : s < 110 ? 230 : s < 190 ? 460 : 620;
      this.style.cssText += `;display:block;position:relative;width:${s}px;height:${s}px`;
      this.innerHTML = `<canvas width="${this.W}" height="${this.W}" style="display:block;width:100%;height:100%"></canvas><svg viewBox="-4 -4 56 56" fill="currentColor" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;opacity:0">${PIECES.map((d) => `<path d="${d}"/>`).join("")}</svg>`;
      [this.cv, this.svg] = this.children; this.x = this.cv.getContext("2d");
      this.ink = this.getAttribute("ink") && this.getAttribute("ink").split(" ").map(Number);
      this.rb = this.W * (s < 40 ? 0.021 : s < 70 ? 0.016 : s < 110 ? 0.0125 : s < 160 ? 0.0095 : 0.0094);
      if (this.hasAttribute("dots")) this.n = +this.getAttribute("dots"); this.smooth = this.hasAttribute("smooth"); if (this.smooth) this.n = s < 40 ? 130 : 300; this.logo = logo(this.n); this.dotS = (this.logo.gap * (this.smooth ? 0.36 : s < 40 ? 0.34 : 0.27) * this.W) / 56 / (this.rb * 0.85);
      this.t = this.t || 0; this.rot = 0.6; this.solid = 0; this.share = +(this.getAttribute("share") || 0.59); this.fill = this.share;
      this.dots = Array.from({ length: this.n }, (_, i) => ({ ...ball(i, this.n), a: 0, v: 4.6 + 4 * rnd(i, 2), col: [...BLUE] }));
      for (let i = 0; i < 30; i++) this.step(0.05, this.state !== "done" && this.state !== "failed" ? 0 : 1);
      if (this.state !== "done" && this.state !== "failed") this.t = 0;
    }
    step(dt, keep = 1) {
      if (reduced.matches) { this.t = { splitting: 1.4, checking: 0.9, done: 9, failed: 9, check: 9 }[this.state] || 0.8; dt = 1; } else this.t += dt * keep;
      const T = (this.T = (this.T || 0) + (reduced.matches ? 0 : dt)), t = this.t, f = SHAPES[this.state] || SHAPES.ready, x = this.x, W = this.W, n = this.n;
      this.rot += reduced.matches ? 0 : dt * (SPIN[this.state] || 0); this.fill += (this.share - this.fill) * (1 - Math.exp(-dt * 2.4));
      const sm = this.smooth, want = sm && this.state === "done" && t > 1.15 ? 1 : 0; this.solid += (want - this.solid) * (1 - Math.exp(-dt * (want ? 9 : 16)));
      const cr = Math.cos(this.rot), sr = Math.sin(this.rot), ct = Math.cos(0.36), st = Math.sin(0.36), pts = [];
      for (let i = 0; i < n; i++) {
        const q = f(i, n, t, this), d = this.dots[i]; let { x: X, y: Y, z: Z } = q;
        if (q.go != null && sm) {} else if (q.go != null) { const w = 0.34 * Math.sin(T * 0.9), x0 = X + 0.018 * Math.sin(T * 1.7 + Y * 4); X = x0 * Math.cos(w); Z = x0 * Math.sin(w); } // the dotted S keeps swaying
        else if (q.d == null) { const w = 1 + 0.02 * Math.sin(T * 1.5 + Y * 3.6) + 0.014 * Math.sin(T * 1.1 + X * 4); X *= w; Y *= w; Z *= w; } // the surface keeps moving
        if (!q.view) { const a = X * cr + Z * sr, b = -X * sr + Z * cr; X = a; Z = Y * st + b * ct; Y = Y * ct - b * st; }
        const k = (1 - Math.exp(-dt * d.v * (q.go == null ? 1 : 1.6))) * (q.go == null ? 1 : q.go), kc = 1 - Math.exp(-dt * (q.col ? 22 : 7));
        d.x += (X - d.x) * k; d.y += (Y - d.y) * k; d.z += (Z - d.z) * k; d.a += (q.a - d.a) * kc; d.s += (q.s - d.s) * k;
        const depth = q.d == null ? clamp((d.z + 1) / 2) : q.d, m = Math.pow(depth, 1.2), hot = q.c === LIME && this.state === "reading", c = this.ink || q.col || (this.state === "waiting" && q.c === BLUE ? DIM : (sm ? soft : band)(X, Y, T).map((v) => (hot ? v + (255 - v) * 0.45 : v)));
        for (let j = 0; j < 3; j++) d.col[j] += ((c ? c[j] : BLUE[j] + (LIME[j] - BLUE[j]) * m) - d.col[j]) * kc;
        pts.push([d, q.view && q.d == null ? 1 : depth, q.link]);
      }
      x.clearRect(0, 0, W, W); const C = W / 2, S = W * R, F = 3.4, far = 1 - this.solid;
      const L = pts.filter((p) => p[2]);
      if (L.length) { x.lineWidth = Math.max(1, W / 300); const gone = io((t % 4.2) / 0.6);
        for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const A = L[a][0], B = L[b][0], q = Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z); if (q > 0.68) continue;
          const sa = F / (F - A.z), sb = F / (F - B.z); x.strokeStyle = `rgba(${A.col.map((v, j) => ((v + B.col[j]) / 2) | 0).join()},${((1 - q / 0.68) * 0.9 * gone * (0.25 + 0.75 * (A.z + B.z + 2) / 4)).toFixed(3)})`; x.beginPath(); x.moveTo(C + A.x * S * sa, C - A.y * S * sa); x.lineTo(C + B.x * S * sb, C - B.y * S * sb); x.stroke(); } }
      pts.sort((a, b) => a[0].z - b[0].z);
      for (const [d, depth] of pts) { const al = Math.min(1, d.a * (0.34 + 0.72 * depth)) * far; if (al < 0.02) continue; const p = F / (F - d.z);
        x.fillStyle = `rgba(${d.col[0] | 0},${d.col[1] | 0},${d.col[2] | 0},${al.toFixed(3)})`; x.beginPath(); x.arc(C + d.x * S * p, C - d.y * S * p, this.rb * d.s * p * (0.5 + 0.7 * Math.min(depth, 0.5 + depth / 2)), 0, TAU); x.fill(); }
      if (this.solid > 0.01) {
        const k = W / 56, f = lean(T), o = slide(T), u = 56 * R, at = (v) => [24 + Math.sin(f) * (v - o) * u, 24 - Math.cos(f) * (v - o) * u], g = x.createLinearGradient(...at(1.1), ...at(-1.1));
        SOFT.slice().reverse().forEach(([v, c]) => g.addColorStop((1.1 - v) / 2.2, `rgb(${c})`));
        x.save(); x.globalAlpha = this.solid; x.setTransform(k, 0, 0, k, 4 * k, 4 * k); x.fillStyle = g; PIECES.forEach((d) => x.fill(new Path2D(d))); x.restore();
      }
    }
  }
  customElements.define("splitly-orb", SplitlyOrb);
})();
