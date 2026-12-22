/* geometry.js: every toy part as real sewing geometry, in millimetres.
   The paper pattern and the 3D toy are both computed from the same numbers here,
   so a printed piece always matches the piece in the animation.

   Three kinds of part:
     gore   a round body made of 4 identical leaf-shaped panels
     pillow two mirrored flat pieces sewn around the edge (ears, arms, wings...)
     puff   one circle, gathered with a running stitch into a ball (muzzle, tail)
   Local axes of a finished part: opening at y=0, body grows along +y, front is +z. */
const SA = 7;                       // seam allowance, mm
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const ramp = (t, a, b) => smooth((t - a) / (b - a));

function spline(list, t) {          // Catmull-Rom through evenly spaced values
  const n = list.length - 1, f = clamp(t) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
  const p = k => list[clamp(k, 0, n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
}

/* ---------- small vector helpers on plain arrays ---------- */
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
};
/* a frame = {x,y,z,o}: three axes and an origin */
const F = {
  id: () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], o: [0, 0, 0] }),
  pt: (f, p) => [0, 1, 2].map(i => f.x[i] * p[0] + f.y[i] * p[1] + f.z[i] * p[2] + f.o[i]),
  dir: (f, p) => [0, 1, 2].map(i => f.x[i] * p[0] + f.y[i] * p[1] + f.z[i] * p[2]),
  inv: (f, p) => { const q = V.sub(p, f.o); return [V.dot(q, f.x), V.dot(q, f.y), V.dot(q, f.z)]; },
  invDir: (f, q) => [V.dot(q, f.x), V.dot(q, f.y), V.dot(q, f.z)],
  mul: (a, b) => ({ x: F.dir(a, b.x), y: F.dir(a, b.y), z: F.dir(a, b.z), o: F.pt(a, b.o) }),
  // build from a y axis and a hint for z
  yz: (y, zHint, o) => {
    y = V.norm(y); let z = V.sub(zHint, V.mul(y, V.dot(zHint, y)));
    if (Math.hypot(...z) < 1e-3) z = V.sub([0, 0, 1], V.mul(y, y[2]));
    z = V.norm(z); return { x: V.cross(y, z), y, z, o };
  }
};

/* ---------- gore body ---------- */
function makeGore(def, S) {
  const N = 160, H = def.H * S, t = [], y = [], r = [], s = [0];
  for (let i = 0; i <= N; i++) {
    const u = i / N; t.push(u);
    y.push(H * (1 - Math.cos(Math.PI * u)) / 2);
    r.push(Math.max(0, Math.sin(Math.PI * u) * spline(def.g, u) * S));
    if (i) s.push(s[i - 1] + Math.hypot(y[i] - y[i - 1], r[i] - r[i - 1]));
  }
  const L = s[N];
  const at = d => {                 // look up by arc length
    d = clamp(d, 0, L); let a = 0, b = N;
    while (b - a > 1) { const m = (a + b) >> 1; s[m] <= d ? a = m : b = m; }
    const u = (d - s[a]) / (s[b] - s[a] || 1);
    return { y: lerp(y[a], y[b], u), r: lerp(r[a], r[b], u), ty: (y[b] - y[a]) / (s[b] - s[a]), tr: (r[b] - r[a]) / (s[b] - s[a]) };
  };
  const rAtY = Y => {
    if (Y <= 0 || Y >= H) return 0; let a = 0, b = N;
    while (b - a > 1) { const m = (a + b) >> 1; y[m] <= Y ? a = m : b = m; }
    return lerp(r[a], r[b], (Y - y[a]) / (y[b] - y[a] || 1));
  };
  let vol = 0; for (let i = 1; i <= N; i++) vol += Math.PI * ((r[i] + r[i - 1]) / 2) ** 2 * (y[i] - y[i - 1]);
  const gap = clamp(L * .3, 40, 75);           // opening for turning and stuffing
  const right = []; for (let i = 0; i <= 90; i++) { const d = L * i / 90; right.push([at(d).r * Math.PI / 4, d]); }
  const outline = right.concat(right.slice(1, -1).reverse().map(p => [-p[0], p[1]]));
  const seam = seamLen(right);
  return { L, H, at, rAtY, vol, gap, R: Math.max(...r), outline, seamTotal: seam * 4 - gap, openEdge: right,
    inside: p => p[1] > 0 && p[1] < H && Math.hypot(p[0], p[2]) < rAtY(p[1]) * 1.028, mid: [0, H * .5, 0],
    section: (a, d) => { const q = at(d); return [Math.sin(a) * q.r, q.y, Math.cos(a) * q.r]; }, reach: L * .5 };
}
const seamLen = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
function resample(p, n) {            // n+1 evenly spaced points along a polyline
  const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const out = []; let j = 1;
  for (let i = 0; i <= n; i++) {
    const d = c[c.length - 1] * i / n; while (j < p.length - 1 && c[j] < d) j++;
    const u = (d - c[j - 1]) / (c[j] - c[j - 1] || 1); out.push([lerp(p[j - 1][0], p[j][0], u), lerp(p[j - 1][1], p[j][1], u)]);
  } return out;
}

/* ---------- two-piece pillow ---------- */
function makePillow(def, S, mirror) {
  let curve = [];                    // from right base corner, over the tip, to left base corner
  if (def.pts) {
    const P = def.pts, n = P.length - 1;
    for (let i = 0; i <= n * 24; i++) curve.push([spline(P.map(p => p[0]), i / n / 24) * S, spline(P.map(p => p[1]), i / n / 24) * S]);
  } else {
    const h = [];
    for (let i = 0; i <= 60; i++) { const u = i / 60; h.push([Math.cos(Math.PI / 2 * u) * spline(def.hw, u) * S, def.L * S * Math.sin(Math.PI / 2 * u)]); }
    const bend = (p, k) => [k * p[0] + (def.bend || 0) * S * (p[1] / def.L / S) ** 2, p[1]];
    curve = h.map(p => bend(p, 1)).concat(h.slice(0, -1).reverse().map(p => bend(p, -1)));
  }
  const sl = (def.slant || 0) * S; // slanted open end, so an arm hangs down and still lies flat on the body
  if (sl) { const b = Math.abs(curve[0][0]) || 1, L = def.L * S; curve = curve.map(p => [p[0], p[1] + Math.abs(sl) * clamp((1 + Math.sign(sl) * p[0] / b) / 2) * (1 - p[1] / L) ** 1.6]); }
  if (mirror) curve = curve.map(p => [-p[0], p[1]]).reverse();
  const base = Math.hypot(curve[0][0] - curve[curve.length - 1][0], curve[0][1] - curve[curve.length - 1][1]);
  const nC = 56, nB = base > 2 ? 8 : 0, pts = resample(curve, nC);
  const isBase = pts.map(() => 0);
  for (let i = 1; i < nB; i++) { pts.push(V2(pts[nC], pts[0], i / nB)); isBase.push(1 - (2 * i / nB - 1) ** 2); }
  if (!nB) { pts.pop(); isBase.pop(); }
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const c = def.c ? [def.c[0] * S * (mirror ? -1 : 1), def.c[1] * S] : [(Math.max(...xs) + Math.min(...xs)) / 2 * .6, Math.max(...ys) * .5];
  const Lp = Math.max(...ys), W = Math.max(...xs) - Math.min(...xs), T = (def.T || Math.min(W, Lp) * .3 / S) * S;
  const nrm = pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; const d = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l]; });
  const area = polyArea(pts), SH = .94;  // stuffing pulls the outline in a little
  const perimeter = seamLen(curve), op = def.open || null;
  const gapLen = op ? perimeter * (op[1] - op[0]) : base;
  const rho = (x, y) => {            // 0 at centre, 1 at the seam
    const dx = x - c[0], dy = y - c[1], l = Math.hypot(dx, dy); if (l < 1e-6) return 0;
    let best = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const k = ((a[0] - c[0]) * ey - (a[1] - c[1]) * ex) / den, u = ((a[0] - c[0]) * dy - (a[1] - c[1]) * dx) / den;
      if (k > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, k);
    } return best ? 1 / best : 9;
  };
  const inside = p => { const q = rho(p[0] / SH, p[1] / SH); return q < 1 && Math.abs(p[2]) < T * Math.sqrt(1 - q * q); };
  const hb = base / 2 * SH, cx = (curve[0][0] + curve[curve.length - 1][0]) / 2, cy = (curve[0][1] + curve[curve.length - 1][1]) / 2, kx = sl ? (curve[0][1] - curve[curve.length - 1][1]) / (curve[0][0] - curve[curve.length - 1][0]) : 0;
  return { pts, nrm, isBase, c, L: Lp, W, T, SH, base, perimeter, gapLen, area, outline: pts, curve, open: op,
    seamTotal: perimeter - (op ? gapLen : 0), vol: area * T * 1.25, inside, mid: [c[0], c[1], 0],
    baseY: cy, slope: x => cy + kx * (x - cx), section: (a, d) => [cx + Math.sin(a) * hb, cy + kx * Math.sin(a) * hb + d, Math.cos(a) * T * .78], reach: Lp * .8 };
}
const V2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const polyArea = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);

/* ---------- gathered circle ---------- */
function makePuff(def, S) {
  const R = def.R * S, th = def.th || 2.1, a = R / th, sc = def.sc || [1, 1, 1], top = a * (1 - Math.cos(th));
  const outline = []; for (let i = 0; i < 72; i++) outline.push([R * Math.cos(i / 36 * Math.PI), R * Math.sin(i / 36 * Math.PI)]);
  return { R, th, a, sc, top, outline, L: 2 * R, seamTotal: 2 * Math.PI * R * .9, vol: 4 / 3 * Math.PI * a ** 3 * sc[0] * sc[1] * sc[2] * .8, mid: [0, (top - a) * sc[1], 0],
    inside: p => p[1] > 0 && Math.hypot(p[0] / sc[0], p[1] / sc[1] - (top - a), p[2] / sc[2]) < a,
    section: (g, d) => [Math.sin(g) * a * Math.sin(th) * sc[0], d, Math.cos(g) * a * Math.sin(th) * sc[2]], reach: top * sc[1] * .9 };
}

/* cast from p along unit d until the surface is hit (outside -> inside) */
function cast(geo, p, d, max = 400) {
  let a = 0, st = max / 160;
  for (let k = st; k <= max; k += st) if (geo.inside(V.add(p, V.mul(d, k)))) {
    a = k - st; let b = k;
    for (let i = 0; i < 18; i++) { const m = (a + b) / 2; geo.inside(V.add(p, V.mul(d, m))) ? b = m : a = m; }
    return V.add(p, V.mul(d, b));
  } return null;
}
function surfaceSpot(geo, spot, S) {  // where on the parent, and which way is out
  const far = 300 * Math.max(1, S), deg = Math.PI / 180;
  const shoot = (a, b) => {
    if (spot.xy) return cast(geo, [(spot.xy[0] * S) + a, (spot.xy[1] * S) + b, far], [0, 0, -1], far * 1.4);
    const az = spot.at[0] * deg + a / 60, el = spot.at[1] * deg + b / 60, d = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
    return cast(geo, V.add(geo.mid, V.mul(d, far)), V.mul(d, -1), far * 1.2);
  };
  const h = shoot(0, 0); if (!h) throw Error('spot misses the surface ' + JSON.stringify(spot));
  const e = 2, u = shoot(e, 0) || h, v = shoot(-e, 0) || h, w = shoot(0, e) || h, q = shoot(0, -e) || h;
  let n = V.norm(V.cross(V.sub(u, v), V.sub(w, q)));
  if (V.dot(n, spot.xy ? [0, 0, 1] : V.sub(h, geo.mid)) < 0) n = V.mul(n, -1);
  return { p: h, n };
}

/* ---------- a whole toy ---------- */
function buildToy(proj, S) {
  const parts = [], by = {};
  for (const d of proj.parts) {
    for (let k = 0; k < (d.pair ? 2 : 1); k++) {
      const m = k === 1, p = { def: d, id: d.id + (d.pair ? (m ? 'R' : 'L') : ''), kind: d.kind, mirror: m };
      p.geo = d.kind === 'gore' ? makeGore(d, S) : d.kind === 'pillow' ? makePillow(d, S, m) : makePuff(d, S);
      const flip = q => m && q ? [-q[0], q[1], q[2]] : q;
      if (!d.on) p.frame = F.id();
      else {
        const par = by[d.on] || by[d.on + 'L'], up = F.invDir(par.frame, proj.up || [0, 1, 0]);
        let o, y, z = flip(d.z) || (d.kind === 'puff' ? up : [0, 0, 1]);
        if (d.pos) { o = V.mul(flip(d.pos), S); y = flip(d.dir) || [0, 1, 0]; }
        else {
          const spot = d.xy ? { xy: [m ? -d.xy[0] : d.xy[0], d.xy[1]] } : { at: [m ? -d.at[0] : d.at[0], d.at[1]] };
          const h = surfaceSpot(par.geo, spot, S); y = d.dir ? V.norm(flip(d.dir)) : h.n; o = V.sub(h.p, V.mul(y, (d.sink ?? 6) * S + (p.geo.baseY || 0))); p.out = h.n;
        }
        p.parent = par; p.local = F.yz(y, z, o); p.frame = F.mul(par.frame, p.local);
        // the open end is sewn to a round body, so the rim follows the body: how far, and which way
        const nIn = V.mul(p.out || p.local.y, -1); p.fitDir = F.invDir(p.local, nIn);
        p.fitAt = (x, z) => { let q = F.pt(p.local, [x, p.geo.slope ? p.geo.slope(x) : 0, z]), k = 0; while (k < 40 && !par.geo.inside(q)) { k += .5; q = V.add(q, V.mul(nIn, .5)); } return k ? k + 1.5 * S : 0; };
        p.ring = [];                // the line where it is sewn on
        for (let i = 0; i < 40; i++) {
          const g = i / 40 * 2 * Math.PI; const s0 = p.geo.section(g, 0); let q = F.pt(p.local, s0); if (p.kind === 'pillow') q = V.add(q, V.mul(nIn, p.fitAt(s0[0], s0[2])));
          const fit0 = V.sub(q, F.pt(p.local, s0));
          for (let j = 1; j <= 60 && par.geo.inside(q); j++) q = V.add(F.pt(p.local, p.geo.section(g, p.geo.reach * j / 60)), V.mul(fit0, (1 - j / 60) ** 2));
          p.ring.push(F.pt(par.frame, V.add(q, V.mul(V.norm(V.sub(q, F.pt(p.local, [0, p.geo.L * .2, 0]))), .6))));
        }
      }
      parts.push(p); by[p.id] = p;
    }
  }
  const face = (proj.face || []).flatMap(f => (f.pair ? [0, 1] : [0]).map(k => {
    const m = k === 1, par = by[f.on] || by[f.on + 'L'], up = F.invDir(par.frame, proj.up || [0, 1, 0]);
    const spot = f.xy ? { xy: [m ? -f.xy[0] : f.xy[0], f.xy[1]] } : { at: [m ? -f.at[0] : f.at[0], f.at[1]] };
    const h = surfaceSpot(par.geo, spot, S), fr = F.yz(V.norm(V.sub(up, V.mul(h.n, V.dot(up, h.n)))), h.n, h.p);
    const drop = (x, y, off = .5) => { // tangent-plane point -> on the fabric
      const a = F.pt(fr, [(m ? -x : x) * S, y * S, 40 * S]), q = cast(par.geo, a, V.mul(fr.z, -1), 90 * S) || F.pt(fr, [(m ? -x : x) * S, y * S, 0]);
      return F.pt(par.frame, V.add(q, V.mul(fr.z, off)));
    };
    return { def: f, id: f.id + (f.pair ? (m ? 'R' : 'L') : ''), mirror: m, drop, n: F.dir(par.frame, fr.z), o: F.pt(par.frame, h.p) };
  }));
  return { proj, S, parts, face, by };
}

/* ---------- paper pattern ---------- */
function offsetOutline(p, a) {        // grow an outline by a mm, with round corners
  const n = p.length, area = p.reduce((s, q, i) => { const b = p[(i + 1) % n]; return s + q[0] * b[1] - b[0] * q[1]; }, 0), k = area > 0 ? 1 : -1, out = [];
  for (let i = 0; i < n; i++) {
    const A = p[i], B = p[(i + 1) % n], C = p[(i + 2) % n];
    const n1 = nrm2(A, B, k), n2 = nrm2(B, C, k);
    out.push([A[0] + n1[0] * a, A[1] + n1[1] * a], [B[0] + n1[0] * a, B[1] + n1[1] * a]);
    const a1 = Math.atan2(n1[1], n1[0]); let da = Math.atan2(n2[1], n2[0]) - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    if (da * k > .15) for (let j = 1; j < 6; j++) out.push([B[0] + Math.cos(a1 + da * j / 6) * a, B[1] + Math.sin(a1 + da * j / 6) * a]);
  }
  const dist = q => { let m = 1e9; for (let i = 0; i < n; i++) { const A = p[i], B = p[(i + 1) % n], ex = B[0] - A[0], ey = B[1] - A[1], u = clamp(((q[0] - A[0]) * ex + (q[1] - A[1]) * ey) / (ex * ex + ey * ey || 1)); m = Math.min(m, Math.hypot(q[0] - A[0] - ex * u, q[1] - A[1] - ey * u)); } return m; };
  return out.filter(q => dist(q) > a - .02);
}
const nrm2 = (A, B, k) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [(B[1] - A[1]) / l * k, -(B[0] - A[0]) / l * k]; };
const bbox = p => { const x = p.map(q => q[0]), y = p.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };

function patternPieces(toy) {        // one paper template per distinct piece
  const out = [], P = toy.proj, letter = () => String.fromCharCode(65 + out.length);
  const cuts = c => Object.entries(c).map(([slot, n]) => ({ slot, n }));
  for (const d of P.parts) {
    const p = toy.parts.find(q => q.def === d), g = p.geo, k = d.pair ? 2 : 1, piece = { id: d.id, name: d.name, letter: letter(), kind: d.kind, def: d };
    if (d.kind === 'gore') {
      const c = {}; for (let i = 0; i < 4; i++) { const s = (d.panels || [])[i] || d.fab || 'main'; c[s] = (c[s] || 0) + 1; }
      Object.assign(piece, { sew: g.outline, cut: offsetOutline(g.outline, SA), cuts: cuts(c), notches: notchAt(g.openEdge, [.5]), opening: resample(g.openEdge.filter(q => q[1] <= g.gap), 12).concat(), piecesName: 'panel' });
    } else if (d.kind === 'pillow') {
      const c = {}; const f = d.fab || 'main', fr = d.front || f; c[f] = (c[f] || 0) + k; c[fr] = (c[fr] || 0) + k;
      const curve = resample(g.curve, 100), op = g.open ? curve.slice(Math.round(g.open[0] * 100), Math.round(g.open[1] * 100) + 1) : [curve[100], curve[0]];
      Object.assign(piece, { sew: g.outline, cut: offsetOutline(g.outline, SA), cuts: cuts(c), notches: notchAt(curve, [.5]), opening: op, mirrored: true });
    } else Object.assign(piece, { sew: null, cut: g.outline, cuts: cuts({ [d.fab || 'main']: k }), gather: g.outline.map(q => V.mul([q[0], q[1], 0], (g.R - 5) / g.R)), notches: [] });
    out.push(piece);
  }
  for (const f of P.face || []) if (f.kind === 'felt' && !f.stitchOnly) {
    out.push({ id: f.id, name: f.name, letter: letter(), kind: 'felt', def: f, sew: null, cut: feltShape(f).map(q => [q[0] * toy.S, q[1] * toy.S]), cuts: cuts({ [f.fab]: f.pair ? 2 : 1 }), notches: [] });
  }
  return out;
}
const feltShape = f => { const n = 40, o = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; o.push([Math.cos(a) * f.rx, Math.sin(a) * (f.ry || f.rx)]); } return o; };
function notchAt(p, fr) { const q = resample(p, 200); return fr.map(f => { const i = Math.round(f * 200), a = q[Math.max(0, i - 1)], b = q[Math.min(200, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { p: q[i], n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }; }); }

/* pack pieces on A4: best-fit free rectangles, pieces may turn 90 degrees */
const A4 = { w: 210, h: 297, x: 10, y: 20, uw: 190, uh: 265 };
function packA4(pieces) {
  const gap = 5, pages = [], items = pieces.map(p => { const b = bbox(p.cut); return { piece: p, b, w: b[2] - b[0], h: b[3] - b[1] }; }).sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h));
  for (const it of items) {
    let best = null;
    const tryPage = (pg, pi) => pg.free.forEach(r => { for (const rot of [0, 1]) {
      const w = rot ? it.h : it.w, h = rot ? it.w : it.h; if (w > r.w + .01 || h > r.h + .01) continue;
      const score = pi * 1e4 + Math.min(r.w - w, r.h - h); if (!best || score < best.score) best = { score, pg, x: r.x, y: r.y, w, h, rot };
    } });
    pages.forEach(tryPage);
    if (!best) { const pg = { free: [{ x: 0, y: 0, w: A4.uw, h: A4.uh }], items: [] }; pages.push(pg); tryPage(pg, pages.length); }
    if (!best) throw Error('Piece does not fit on A4: ' + it.piece.name + ' ' + it.w.toFixed(0) + 'x' + it.h.toFixed(0));
    const { pg, x, y, w, h, rot } = best; pg.items.push({ piece: it.piece, b: it.b, x, y, w, h, rot });
    const nf = []; const R = { x, y, w: w + gap, h: h + gap };
    for (const f of pg.free) {
      if (R.x >= f.x + f.w || R.x + R.w <= f.x || R.y >= f.y + f.h || R.y + R.h <= f.y) { nf.push(f); continue; }
      if (R.x > f.x) nf.push({ ...f, w: R.x - f.x }); if (R.x + R.w < f.x + f.w) nf.push({ ...f, x: R.x + R.w, w: f.x + f.w - R.x - R.w });
      if (R.y > f.y) nf.push({ ...f, h: R.y - f.y }); if (R.y + R.h < f.y + f.h) nf.push({ ...f, y: R.y + R.h, h: f.y + f.h - R.y - R.h });
    }
    pg.free = nf.filter((a, i) => !nf.some((b, j) => j !== i && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.w * a.h < b.w * b.h)));
  }
  // piece coordinates -> page millimetres (origin top left)
  for (const pg of pages) for (const it of pg.items) it.map = ([x, y]) => it.rot ? [A4.x + it.x + (y - it.b[1]), A4.y + it.y + (x - it.b[0])] : [A4.x + it.x + (x - it.b[0]), A4.y + it.y + (it.b[3] - y)];
  return pages;
}

/* shopping numbers */
function materials(toy, pieces) {
  const area = {}, seam = toy.parts.reduce((s, p) => s + p.geo.seamTotal, 0), vol = toy.parts.reduce((s, p) => s + p.geo.vol, 0);
  for (const p of pieces) { const b = bbox(p.cut); for (const c of p.cuts) area[c.slot] = (area[c.slot] || 0) + (b[2] - b[0] + 8) * (b[3] - b[1] + 8) * c.n; }
  const up = (x, n) => Math.ceil(x / n) * n, fabric = Object.entries(area).map(([slot, a]) => {
    const pcs = pieces.filter(p => p.cuts.some(c => c.slot === slot)), longest = Math.max(...pcs.map(p => { const b = bbox(p.cut); return Math.max(b[2] - b[0], b[3] - b[1]); })) + 10;
    const felt = pcs.every(p => p.kind === 'felt'), w = Math.max(longest, Math.min(700, Math.sqrt(a / .72 * 1.5)));
    return { slot, felt, w: up(w / 10, 5), h: up(Math.max(a / .72 / w, a > 4000 ? 60 : 30) / 10, 5) };
  });
  return { fabric, seam, stuffing: up(vol / 1e6 * 30, 10) || 10, pieces: pieces.reduce((s, p) => s + p.cuts.reduce((q, c) => q + c.n, 0), 0) };
}
if (typeof module !== 'undefined') module.exports = { SA, clamp, lerp, smooth, spline, V, F, makeGore, makePillow, makePuff, buildToy, patternPieces, packA4, materials, bbox, A4, seamLen, offsetOutline };
