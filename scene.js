/* scene.js: draws a toy at any second of its timeline. Fabric, thread, needle, scissors, stuffing. */
const C3 = c => new THREE.Color(c);
const FELT = { black: '#221a22', white: '#ffffff', pink: '#ff9fb0' };
const Tex = {};
function fleeceTexture() {            // short soft fibres, used as relief
  if (Tex.fleece) return Tex.fleece;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { const x = R() * 256, y = R() * 256, a = R() * 6.28, l = 3 + R() * 7, v = 70 + R() * 150 | 0; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 1 + R(); for (const dx of [0, -256, 256]) for (const dy of [0, -256, 256]) { if (x + dx < -9 || x + dx > 265 || y + dy < -9 || y + dy > 265) continue; g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l * .6, y + dy + Math.sin(a) * l * .6, x + dx + Math.cos(a + .7) * l, y + dy + Math.sin(a + .7) * l); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return Tex.fleece = t;
}
function fabricMat(color, wrong, felt) {
  const c = C3(color), hsl = {}; c.getHSL(hsl);
  if (wrong) c.lerp(C3('#ffffff'), hsl.l > .85 ? 0 : .42).multiplyScalar(hsl.l > .85 ? .9 : 1);
  const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .95, side: wrong ? THREE.BackSide : THREE.FrontSide, bumpMap: fleeceTexture(), bumpScale: felt ? .5 : wrong ? .5 : 1.7 });
  if (!wrong) { m.sheen = felt ? .25 : .7; m.sheenRoughness = .55; m.sheenColor = c.clone().lerp(C3('#ffffff'), .45); }
  return m;
}
const MR = 36, VC = [-1, -1, -.95, -.84, -.68, -.48, -.25, 0, .25, .48, .68, .84, .95, 1, 1], RC = VC.length, FLA = VC.map((_, i, a) => +(i === 0 || i === a.length - 1)), RE = RC - 2;

class PartView {
  constructor(p, colors, toyView) {
    this.p = p; this.tv = toyView; this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; this.sheets = []; const d = p.def, col = s => colors[s] || FELT[s] || s;
    const main = d.fab || 'main';
    if (p.kind === 'gore') for (let i = 0; i < 4; i++) this.sheet(gridIndex(MR + 1, RC), (MR + 1) * RC, col((d.panels || [])[i] || main), (d.panels || [])[i] || main);
    else if (p.kind === 'pillow') { const n = p.geo.pts.length, ix = fanIndex(n, PR.length); this.sheet(ix, 1 + n * PR.length, col(d.front || main), d.front || main); this.sheet(ix.map((v, i) => i % 3 === 1 ? ix[i + 1] : i % 3 === 2 ? ix[i - 1] : v), 1 + n * PR.length, col(main), main); }
    else { const n = 48; this.sheet(fanIndex(n, 9).map((v, i, a) => i % 3 === 1 ? a[i + 1] : i % 3 === 2 ? a[i - 1] : v), 1 + n * 9, col(main), main); }
  }
  sheet(index, n, color, slot) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(index);
    const a = new THREE.Mesh(g, fabricMat(color)), b = new THREE.Mesh(g, fabricMat(color, true)); [a, b].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); });
    this.sheets.push({ g, pos: g.attributes.position.array, uv: g.attributes.uv.array, a, b, slot });
  }
  recolor(colors) { for (const s of this.sheets) { const c = colors[s.slot] || FELT[s.slot]; for (const k of ['a', 'b']) { s[k].material.dispose(); s[k].material = fabricMat(c, k === 'b'); } } }
  done() { for (const s of this.sheets) { s.g.attributes.position.needsUpdate = true; s.g.computeVertexNormals(); } if (!this.uvDone) { this.uvDone = 1; this.sheets.forEach(s => s.g.attributes.uv.needsUpdate = true); } }

  /* gore: panels fly from the mat, curl into halves, become one body */
  gore(q, B) {
    const g = this.p.geo, L = g.L, H = g.H, w2 = g.R * Math.PI / 2 + 2 * SA + 10, S = this.tv.toy.S, dMid = L / 2, m = g.at(dMid), mAng = Math.atan2(m.tr, m.ty);
    const panelMode = q.j < 1 || q.sep > 0; this.world = panelMode;
    const v = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M4 = new THREE.Matrix4();
    if (!this.rows) this.rows = Array.from({ length: MR + 1 }, (_, i) => { const d = L * i / MR, a = g.at(d); return { d, ...a, ang: Math.atan2(a.tr, a.ty) - mAng }; });
    const rows = this.rows, k = -q.j;
    let cl = null;
    if (panelMode) {
      cl = rows.map(() => [0, 0]); const mid = MR / 2, st = L / MR;
      for (let i = mid + 1; i <= MR; i++) { const a = k * (rows[i].ang + rows[i - 1].ang) / 2; cl[i] = [cl[i - 1][0] + Math.cos(a) * st, cl[i - 1][1] + Math.sin(a) * st]; }
      for (let i = mid - 1; i >= 0; i--) { const a = k * (rows[i].ang + rows[i + 1].ang) / 2; cl[i] = [cl[i + 1][0] - Math.cos(a) * st, cl[i + 1][1] - Math.sin(a) * st]; }
    }
    const sepDir = i => { const s = (i < 2 ? 1 : -1) * q.sep * g.R * .75; return [-s, 0, s]; };
    for (let i = 0; i < 4; i++) {
      const phc = Math.PI + i * Math.PI / 2, pos = this.sheets[i].pos, uv = this.sheets[i].uv; let Pp, Pq;
      if (panelMode) {
        // flat on the mat, flipped, then upright in the ring
        const xc = (i - 1.5) * w2, fl = i % 2 ? Math.PI * q.flip : 0, hx = xc - w2 / 2;
        const p0 = new THREE.Vector3(xc, 1.5, 0); if (i % 2) { p0.set(hx + Math.cos(fl) * w2 / 2, 1.5 + Math.sin(fl) * w2 / 2 + 2.2 * q.flip, 0); }
        const q0 = new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(X.set(Math.cos(fl), Math.sin(fl), 0), Y.set(0, 0, -1), Z.set(-Math.sin(fl), Math.cos(fl), 0)));
        const sd = sepDir(i), p1 = new THREE.Vector3(m.r * Math.sin(phc), -m.y, m.r * Math.cos(phc)).applyMatrix4(B);
        p1.x += sd[0]; p1.z += sd[2];
        X.set(Math.cos(phc), 0, -Math.sin(phc)).transformDirection(B); Y.set(m.tr * Math.sin(phc), -m.ty, m.tr * Math.cos(phc)).transformDirection(B); Z.crossVectors(X, Y); Y.crossVectors(Z, X);
        const q1 = new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(X, Y, Z)); const u = q.j;
        Pp = p0.lerp(p1, u); Pp.y += Math.sin(Math.PI * u) * 20 * S; Pq = q0.slerp(q1, u);
      }
      let o = 0, t = 0; const cf = panelMode ? ramp(q.j, .8, 1) : 1, sd = panelMode ? sepDir(i) : null, c = Math.max(1e-3, q.j);
      for (let r = 0; r <= MR; r++) {
        const R = rows[r];
        for (let cI = 0; cI < RC; cI++) {
          const vv = VC[cI], fa = FLA[cI] * SA, side = Math.sign(vv); let px = 0, py = 0, pz = 0;
          if (cf > 0) {
            const b = this.bodyPt(R, phc, vv, fa, q, i, g, S); px = b[0]; py = b[1]; pz = b[2];
            if (panelMode) { v.set(px, py, pz).applyMatrix4(B); px = v.x + sd[0]; py = v.y; pz = v.z + sd[2]; }
          }
          if (cf < 1) {
            const ph = vv * Math.PI / 4, lx = R.r / c * Math.sin(c * ph), dp = R.r / c * (1 - Math.cos(c * ph)), be = c * Math.PI / 4;
            v.set(lx + side * fa * Math.cos(be), cl[r][0], cl[r][1] + dp - fa * Math.sin(be)).applyQuaternion(Pq).add(Pp);
            px = lerp(v.x, px, cf); py = lerp(v.y, py, cf); pz = lerp(v.z, pz, cf);
          }
          pos[o++] = px; pos[o++] = py; pos[o++] = pz;
          if (!this.uvDone) { uv[t++] = (R.r * vv * .785 + side * fa) / 55; uv[t++] = R.d / 55; }
        }
      }
    }
    if (panelMode && q.j > 0) for (const s of [0, 2]) this.weld(s, s + 1);
    this.edge = (k, f) => { // a point on seam k, f along it
      const a = this.sheets[k].pos, b = this.sheets[(k + 1) % 4].pos, rr = clamp(f) * MR, r0 = Math.min(MR - 1, Math.floor(rr)), u = rr - r0, A = (r0 * RC + RE) * 3, Bb = (r0 * RC + 1) * 3, st = RC * 3;
      return [0, 1, 2].map(j => (lerp(a[A + j], a[A + st + j], u) + lerp(b[Bb + j], b[Bb + st + j], u)) / 2);
    };
    this.edge2 = f => { const a = this.sheets[3].pos, b = this.sheets[0].pos, rr = clamp(f) * MR, r0 = Math.min(MR - 1, Math.floor(rr)), u = rr - r0, A = (r0 * RC + RE) * 3, Bb = (r0 * RC + 1) * 3, st = RC * 3; return [[0, 1, 2].map(j => lerp(a[A + j], a[A + st + j], u)), [0, 1, 2].map(j => lerp(b[Bb + j], b[Bb + st + j], u))]; };
    this.done();
  }
  weld(i, k) {                         // keep a sewn edge together while the cloth moves
    const a = this.sheets[i].pos, b = this.sheets[k].pos, w = v => { const x = clamp((v + 1) / 2); return x * x * (3 - 2 * x); };
    for (let r = 0; r <= MR; r++) {
      const A = (r * RC + RE) * 3, Bb = (r * RC + 1) * 3, d = [0, 1, 2].map(j => (b[Bb + j] - a[A + j]) / 2);
      for (let c = 0; c < RC; c++) for (let j = 0; j < 3; j++) { a[(r * RC + c) * 3 + j] += d[j] * w(VC[c]); b[(r * RC + c) * 3 + j] -= d[j] * w(-VC[c]); }
    }
  }
  bodyPt(R, phc, v, fa, q, i, g, S) {
    const H = g.H, tau = smooth((q.turn - (1 - R.y / H) * .5) / .5), bump = Math.sin(Math.PI * tau), hole = .4 * g.R, lw = 1 - q.full, tw = Math.sin(Math.PI * clamp(q.turn));
    let ph = phc + v * Math.PI / 4, r = lerp(R.r, Math.min(R.r, hole), bump);
    if (tw > 0 && R.y < H * .3) r = Math.max(r, hole * 1.12 * tw * (1 - R.y / (H * .3)));
    r *= 1 + tau * q.full * (.028 - .075 * v ** 4);
    r += lw * g.R * .05 * Math.sin(5 * ph + R.d * .07) * Math.sin(R.d * .05 + ph * 2) * Math.min(1, R.r / g.R * 1.5);
    if (q.gap > 0 && ((i === 3 && v > 0) || (i === 0 && v < 0)) && R.d < g.gap) {
      const open = q.gap * (1 - smooth((q.close * g.gap * 1.1 - R.d) / 6 + 1)); ph -= Math.sign(v) * Math.min(.55, 9 * S * Math.sin(Math.PI * R.d / g.gap) * open / Math.max(4, R.r)) * Math.abs(v) ** 3;
    }
    fa *= lerp(1, Math.min(1, R.r / (9 * S)), tau); r += fa * (1 - 1.9 * tau); if (fa) ph -= Math.sign(v) * .7 / Math.max(6, r);
    return [Math.sin(ph) * r * (1 + .1 * lw), lerp(-R.y, R.y, tau) * (1 - .05 * lw), Math.cos(ph) * r * (1 - .5 * lw)];
  }

  /* pillow: two mirrored sheets */
  pillow(q, B) {
    const g = this.p.geo, n = g.pts.length, S = this.tv.toy.S, sh = lerp(1, g.SH, q.full), hx = this.p.hingeX || 0; this.world = false;
    const bx = (g.curve[0][0] + g.curve[g.curve.length - 1][0]) / 2, an = Math.PI * (1 - q.flip), ca = Math.cos(an), sa = Math.sin(an);
    for (let s = 0; s < 2; s++) {
      const pos = this.sheets[s].pos, uv = this.sheets[s].uv, sg = s ? -1 : 1; let o = 0, t = 0;
      const put = (x, y, ro, e, fa, nx, ny, lens) => {
        const tau = smooth((q.turn - (1 - clamp(y / g.L)) * .5) / .5), bump = Math.sin(Math.PI * tau); let X = x * sh, Y = lerp(-y, y, tau) * sh;
        X = lerp(X, bx + (X - bx) * .42, bump);
        let Zz = sg * (g.T * q.full * Math.sqrt(Math.max(0, 1 - ro * ro * (1 - .62 * e))) + lerp(.7, .04, q.full * tau) + bump * 7 * S + lens * q.gap * 6 * S);
        Zz += sg * (1 - q.full) * tau * 2.4 * (1 + Math.sin(x * .16 + y * .11)) * (1 - ro * ro);
        if (fa) { const f = fa * (1 - 1.8 * tau); X += nx * f; Y += lerp(-ny, ny, tau) * f; Zz *= .5; }
        if (!s && q.flip < 1) { const dx = X - hx, dz = Zz; X = hx + dx * ca + dz * sa; Zz = -dx * sa + dz * ca; }
        pos[o++] = X; pos[o++] = Y; pos[o++] = Zz; if (!this.uvDone) { uv[t++] = x / 55; uv[t++] = y / 55; }
      };
      put(g.c[0], g.c[1], 0, 0, 0, 0, 0, 0);
      for (let k = 0; k < PR.length; k++) for (let i = 0; i < n; i++) {
        const ro = Math.min(1, PR[k]), a = g.pts[i], f = PR[k] > 1 ? SA : 0; let lens = 0;
        if (g.open) { const u = (i / 56 - g.open[0]) / (g.open[1] - g.open[0]); if (u > 0 && u < 1) lens = Math.sin(Math.PI * u) * ro ** 8 * (1 - smooth((q.close * 1.1 - u) / .08 + 1)); }
        put(g.c[0] + (a[0] - g.c[0]) * ro, g.c[1] + (a[1] - g.c[1]) * ro, ro, g.isBase[i], f, g.nrm[i][0], g.nrm[i][1], lens);
      }
    }
    if (q.fit > 0 && this.p.fitAt) {   // sewn on: the open end follows the round body
      const p = this.p, D = p.fitDir, reach = g.L * .5; if (!this.fit) this.fit = this.sheets.map(s => { const a = new Float32Array(s.pos.length / 3); for (let i = 0; i < a.length; i++) { const x = s.pos[i * 3], y = s.pos[i * 3 + 1] - g.slope(x), z = s.pos[i * 3 + 2]; if (y < reach) a[i] = p.fitAt(x, z) * (1 - clamp(y / reach)) ** 2; } return a; });
      this.sheets.forEach((s, k) => {
        const a = this.fit[k]; for (let i = 0; i < a.length; i++) if (a[i]) for (let j = 0; j < 3; j++) s.pos[i * 3 + j] += D[j] * a[i] * q.fit;
        const f0 = (PR.length - 1) * n + 1, e0 = f0 - n; for (let i = 0; i < n; i++) { const e = (e0 + i) * 3, f = (f0 + i) * 3; const u = 1 - smooth((this.p.geo.pts[i][1] - g.slope(this.p.geo.pts[i][0])) / (reach * .8)), w = u * q.fit; if (w > 0) for (let j = 0; j < 3; j++) s.pos[f + j] = lerp(s.pos[f + j], s.pos[e + j] + D[j] * 4 * S * u ** 6, w); } // raw edge folded inside
      });
    }
    const rim = (PR.length - 2) * n + 1;
    this.edgeP = (f, s) => { const a = this.sheets[s].pos, x = clamp(f) * 56, i = Math.min(55, Math.floor(x)), u = x - i, A = (rim + i) * 3, Bb = (rim + (i + 1) % n) * 3; return [0, 1, 2].map(j => lerp(a[A + j], a[Bb + j], u)); };
    this.done();
  }
  /* puff: a circle that gathers into a ball */
  puff(q) {
    const g = this.p.geo, n = 48, pos = this.sheets[0].pos, uv = this.sheets[0].uv, k = Math.max(.02, q.curl), a = g.R / g.th / k; let o = 0, t = 0; this.world = false;
    const put = (ro, th) => {
      const al = ro * g.th * k, w = 1 + .05 * q.curl * ro ** 4 * Math.sin(16 * th), x = a * Math.sin(al) * w; const y = g.top - a * (1 - Math.cos(al));
      pos[o++] = x * Math.cos(th) * lerp(1, g.sc[0], q.curl); pos[o++] = lerp(g.top * g.sc[1] + (y - g.top), y * g.sc[1], q.curl); pos[o++] = x * Math.sin(th) * lerp(1, g.sc[2], q.curl);
      if (!this.uvDone) { uv[t++] = ro * g.R * Math.cos(th) / 55; uv[t++] = ro * g.R * Math.sin(th) / 55; }
    };
    put(0, 0); for (let r = 1; r <= 9; r++) for (let i = 0; i < n; i++) put(r / 9, i / n * 2 * Math.PI);
    this.rimP = f => { const i = Math.floor(f * n) % n, u = f * n % 1, A = (1 + 7 * n + i) * 3, Bb = (1 + 7 * n + (i + 1) % n) * 3; return [0, 1, 2].map(j => lerp(pos[A + j], pos[Bb + j], u)); };
    this.done();
  }
}
const PR = [.3, .55, .74, .87, .95, .985, 1, 1.1];
function gridIndex(rows, cols) { const x = []; for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = r * cols + c; x.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); } return x; }
function fanIndex(n, rings) { const x = []; for (let i = 0; i < n; i++) x.push(0, 1 + i, 1 + (i + 1) % n); for (let r = 0; r < rings - 1; r++) for (let i = 0; i < n; i++) { const a = 1 + r * n + i, b = 1 + r * n + (i + 1) % n; x.push(a, a + n, b, b, a + n, b + n); } return x; }

/* ---------- shared props: stitches, needles, stuffing, scissors ---------- */
class Props {
  constructor(scene) {
    this.scene = scene; const g = new THREE.CapsuleGeometry(.5, 1, 3, 7); this.N = 2600; this.st = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .6 }), this.N); this.st.frustumCulled = false; this.st.castShadow = true; scene.add(this.st);
    this.st.setColorAt(0, C3('#fff')); this.n = 0; this.up = new THREE.Vector3(0, 1, 0); this.d = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3();
    this.needles = [0, 1, 2, 3].map(() => { const n = needleMesh(); scene.add(n); return n; });
    const bg = new THREE.SphereGeometry(1, 22, 16), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { this.p.fromBufferAttribute(bp, i); const k = 1 + .1 * Math.sin(this.p.x * 5 + 1) * Math.sin(this.p.y * 5) + .06 * Math.sin(this.p.z * 9 + this.p.x * 4); bp.setXYZ(i, this.p.x * k, this.p.y * k, this.p.z * k); } { const n = bg.attributes.normal; bg.computeVertexNormals(); for (let y = 0; y <= 16; y++) { const a = y * 23, b = a + 22; n.setXYZ(b, n.getX(a), n.getY(a), n.getZ(a)); } }
    this.blobs = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), 60); this.blobs.castShadow = true; this.blobs.frustumCulled = false; scene.add(this.blobs);
    this.scissors = scissorsMesh(); scene.add(this.scissors);
  }
  begin() { this.n = 0; this.nn = 0; this.nb = 0; this.needles.forEach(n => n.visible = false); this.scissors.visible = false; }
  dash(a, b, w, color) {
    if (this.n >= this.N) return; this.d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = this.d.length(); if (l < 1e-4) return;
    this.q.setFromUnitVectors(this.up, this.d.divideScalar(l)); this.m.compose(this.p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), this.q, this.s.set(w, (l + w * .5) / 2, w)); this.st.setMatrixAt(this.n, this.m); this.st.setColorAt(this.n++, color);
  }
  needle(p, dir, u, color, k = 1) {     // tip near p, poking in and out as u runs 0..1
    const n = this.needles[this.nn++]; if (!n) return; n.visible = true; const w = Math.sin(u * 2 * Math.PI); this.d.set(dir[0], dir[1] + .55 * w + .35, dir[2]).normalize();
    n.quaternion.setFromUnitVectors(this.up, this.d); n.scale.setScalar(k); n.position.set(p[0], p[1], p[2]).addScaledVector(this.d, (6 + 5 * w) * k);
    const e = this.p.set(0, 0, 0).addScaledVector(this.d, -34 * k).add(n.position), E = [e.x, e.y, e.z], c = [E[0] - dir[0] * 16 * k, E[1] + 13 * k, E[2] - dir[2] * 16 * k + 5]; let last = E;
    for (let i = 1; i <= 9; i++) { const t = i / 9, a = (1 - t) ** 2, b = 2 * t * (1 - t), pt = [0, 1, 2].map(j => a * E[j] + b * c[j] + t * t * p[j]); this.dash(last, pt, .7 * k, color); last = pt; }
  }
  blob(p, r, rot) { if (this.nb > 59) return; this.q.setFromAxisAngle(this.d.set(.3, 1, .5).normalize(), rot); this.m.compose(this.p.set(...p), this.q, this.s.setScalar(r)); this.blobs.setMatrixAt(this.nb++, this.m); }
  finish() { this.st.count = this.n; this.st.instanceMatrix.needsUpdate = true; this.st.instanceColor.needsUpdate = true; this.blobs.count = this.nb; this.blobs.instanceMatrix.needsUpdate = true; }
}
const METAL = () => new THREE.MeshStandardMaterial({ color: '#dfe3ea', metalness: .75, roughness: .28, emissive: '#5b6070', emissiveIntensity: .35 });
function needleMesh() {
  const g = new THREE.Group(), m = METAL(), pts = [[0, 0], [.55, -5], [.95, -12], [1, -30], [1.35, -34], [1.1, -38], [0, -39]].map(p => new THREE.Vector2(p[0], p[1])).reverse(); const b = new THREE.Mesh(new THREE.LatheGeometry(pts, 10), m); b.castShadow = true; g.add(b);
  const e = new THREE.Mesh(new THREE.BoxGeometry(3, 4, .7), new THREE.MeshBasicMaterial({ color: '#40333f' })); e.position.y = -34; e.scale.set(.35, 1, 4); g.add(e); return g;
}
function scissorsMesh() {
  const g = new THREE.Group(), m = METAL(), h = new THREE.MeshStandardMaterial({ color: '#e5391f', roughness: .45 }); g.blades = [];
  for (const s of [1, -1]) {
    const b = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(48, .4); sh.quadraticCurveTo(30, 6.5, 0, 6); sh.lineTo(-10, 5); sh.lineTo(-10, 0); const bl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false }), m); bl.scale.y = s; bl.rotation.x = -Math.PI / 2; bl.position.y = s > 0 ? 1.3 : 0; if (s < 0) bl.material.side = THREE.DoubleSide; b.add(bl);
    const t = new THREE.Mesh(new THREE.TorusGeometry(9, 2.6, 10, 26), h); t.rotation.x = Math.PI / 2; t.scale.set(1.35, 1, 1.1); t.position.set(-32, 2, s * 11); b.add(t); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(2.6, 16, 4, 8), h); arm.rotation.z = Math.PI / 2; arm.rotation.y = s * .32; arm.position.set(-14, 2, s * 3); b.add(arm);
    b.traverse(o => o.castShadow = true); g.add(b); g.blades.push(b);
  }
  const sc = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 5, 14), m); sc.position.y = 1.6; g.add(sc); return g;
}

/* ---------- one toy, all its moments ---------- */
class ToyView {
  constructor(proj, sizeKey, colors, light) {
    this.proj = proj; this.colors = { ...proj.colors, ...colors }; const S = proj.sizes[sizeKey]; this.toy = buildToy(proj, S); this.group = new THREE.Group(); const toy = this.toy;
    toy.rootFrame = proj.root ? { x: V.cross(proj.root.y, proj.root.z), y: proj.root.y, z: proj.root.z, o: [0, 0, 0] } : F.id();
    this.views = toy.parts.map(p => { const v = new PartView(p, this.colors, this); this.group.add(v.group); return v; });
    this.faceViews = toy.face.map(f => this.makeFace(f));
    // finished shapes once, to know the toy's real size and stand it on the ground
    const Q = { flip: 1, j: 1, sep: 0, turn: 1, full: 1, gap: 0, close: 1, curl: 1, fit: 1 }, b = new THREE.Box3(), v = new THREE.Vector3(), R = new THREE.Matrix4();
    this.views.forEach(w => { w[w.p.kind](Q, R); const f = F.mul(toy.rootFrame, w.p.frame); w.sheets.forEach(s => { for (let i = 0; i < s.pos.length; i += 3) { const q = F.pt(f, [s.pos[i], s.pos[i + 1], s.pos[i + 2]]); b.expandByPoint(v.set(...q)); } }); w.key = null; });
    toy.rootFrame.o = [-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2]; toy.box = { w: Math.max(b.max.x - b.min.x, (b.max.z - b.min.z) * .8), h: b.max.y - b.min.y, d: b.max.z - b.min.z, x: b.max.x - b.min.x };
    this.pieces = patternPieces(toy); this.pages = packA4(this.pieces); this.mats = materials(toy, this.pieces);
    if (!light) this.tl = buildTimeline(toy, this.pieces);
    this.thread = C3(proj.id === 'bear' || proj.id === 'bunny' ? '#ff2d12' : '#ffe14d');
  }
  height() { return this.toy.box.h; }
  setColors(c) { Object.assign(this.colors, c); this.views.forEach(v => v.recolor(this.colors)); this.faceViews.forEach(f => { if (f.mesh && this.colors[f.f.def.fab]) { f.mesh.material.color = C3(this.colors[f.f.def.fab]); } }); if (this.cloth) this.cloth.forEach(m => m.material.color.set(this.colors[m.slot] || FELT[m.slot])); }

  makeFace(f) {
    const d = f.def, o = { f };
    if (d.kind === 'felt') {
      const n = 28, rings = 6, g = new THREE.BufferGeometry(), N = 1 + n * (rings + 1), fin = new Float32Array(N * 3), flat = new Float32Array(N * 3); let k = 0; const th = d.lift || 1.1;
      const put = (r, a, off) => { const x = Math.cos(a) * d.rx * r, y = Math.sin(a) * (d.ry || d.rx) * r, p = f.drop(x, y, off * Math.min(1, .5 + this.toy.S / 2)); fin.set(p, k * 3); flat.set([(f.mirror ? -x : x) * this.toy.S, y * this.toy.S, off], k * 3); k++; };
      put(0, 0, th * (d.lift > 1 ? 1.15 : 1.5)); for (let r = 1; r <= rings; r++) for (let i = 0; i < n; i++) put(r / rings, i / n * 6.2832, th * (1 + .5 * (1 - (r / rings) ** 2))); for (let i = 0; i < n; i++) put(1.0, i / n * 6.2832, -.4);
      g.setAttribute('position', new THREE.BufferAttribute(fin.slice(), 3)); let ix = fanIndex(n, rings + 1); if (f.mirror) ix = ix.map((v, i, a) => i % 3 === 1 ? a[i + 1] : i % 3 === 2 ? a[i - 1] : v); g.setIndex(ix); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 2).map((_, i) => flat[(i >> 1) * 3 + i % 2] / 30), 2)); g.computeVertexNormals();
      const m = fabricMat(this.colors[d.fab] || FELT[d.fab], false, true); if (d.fab === 'black') { m.roughness = .55; m.sheen = 0; } o.mesh = new THREE.Mesh(g, m); o.mesh.castShadow = o.mesh.receiveShadow = true; o.mesh.frustumCulled = false; o.fin = fin; o.flat = flat; this.group.add(o.mesh); o.edge = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832; o.edge.push([f.drop(Math.cos(a) * d.rx * .86, Math.sin(a) * (d.ry || d.rx) * .86, 1.7), f.drop(Math.cos(a + .1) * (d.rx + 1.6), Math.sin(a + .1) * ((d.ry || d.rx) + 1.6), .3)]); }
    } else if (d.kind === 'thread') { const n = 36, P = d.path; o.line = []; for (let i = 0; i <= n; i++) o.line.push(f.drop(spline(P.map(p => p[0]), i / n), spline(P.map(p => p[1]), i / n), .7)); o.color = C3(d.color || '#2a1a22'); }
    else { o.sat = []; const n = Math.max(7, Math.round(d.rx * 2 / .95)); for (let i = 0; i < n; i++) { const x = lerp(-d.rx, d.rx, (i + .5) / n), h = (d.ry || d.rx) * Math.sqrt(1 - (x / d.rx) ** 2), m = []; for (let j = 0; j <= 5; j++) m.push(f.drop(x, lerp(-h, h, j / 5), .9)); o.sat.push(m); } o.color = C3(d.color); }
    return o;
  }

  /* everything finished: used for the shelf, the cards and the last step */
  rootMatrix(yaw) { const f = this.toy.rootFrame, m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...f.x), new THREE.Vector3(...f.y), new THREE.Vector3(...f.z)).setPosition(...f.o); return new THREE.Matrix4().makeRotationY(yaw + (this.proj.yaw || 0) * Math.PI / 180).multiply(m); }
  finished(props, yaw = 0, base) {
    const Q = { flip: 1, j: 1, sep: 0, turn: 1, full: 1, gap: 0, close: 1, curl: 1, fit: 1 }, R = this.rootMatrix(yaw); if (base) R.premultiply(base);
    this.views.forEach(w => { if (w.key !== 'fin') { w[w.p.kind](Q, null); w.key = 'fin'; } w.group.visible = true; w.group.matrix.copy(R).multiply(frameM(w.p.frame)); });
    this.faceViews.forEach(o => { if (o.mesh) { o.mesh.visible = true; o.mesh.matrixAutoUpdate = false; o.mesh.matrix.copy(R); if (o.u !== 1) { o.mesh.geometry.attributes.position.array.set(o.fin); o.mesh.geometry.attributes.position.needsUpdate = true; o.mesh.geometry.computeVertexNormals(); o.u = 1; } } else this.faceThread(o, 1, props, R); });
  }
  faceThread(o, u, props, R) {
    const S = Math.max(.75, this.toy.S), v = new THREE.Vector3(), w = p => { v.set(...p).applyMatrix4(R); return [v.x, v.y, v.z]; };
    if (o.line) { const n = Math.floor(u * (o.line.length - 1)); for (let i = 0; i < n; i++) props.dash(w(o.line[i]), w(o.line[i + 1]), 1.7 * S, o.color); return n ? w(o.line[n]) : null; }
    const n = Math.round(u * o.sat.length); for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) props.dash(w(o.sat[i][j]), w(o.sat[i][j + 1]), 1.35 * S, o.color); return n ? w(o.sat[n - 1][n % 2 ? 5 : 0]) : null;
  }

  evaluate(T, props) {
    const tl = this.tl, toy = this.toy, S = toy.S, R = this.rootMatrix(tl.yaw.at(T)), th = this.thread, w = Math.max(.75, S) * 1.5, M = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    for (const view of this.views) {
      const p = view.p, a = tl.A[p.id], vis = a.vis.at(T); view.group.visible = vis > 0; if (!vis) continue;
      const q = {}; for (const k of ['flip', 'j', 'sep', 'turn', 'full', 'gap', 'close', 'curl']) q[k] = a[k].at(T);
      let ps = a.pose.at(T); const at = a.att.at(T); q.fit = p.parent && at === 1 ? 1 - a.hover.at(T) : 0;
      if (at > 0) { const f = p.frame, hv = a.hover.at(T) * 26 * S, d = p.parent ? F.dir(p.parent.frame, p.out || [0, 1, 0]) : [0, 0, 0]; const m = R.clone().multiply(frameM({ ...f, o: V.add(f.o, V.mul(d, hv)) })); const P = new THREE.Vector3(), Qn = new THREE.Quaternion(); m.decompose(P, Qn, new THREE.Vector3()); ps = { p: ps.p.clone().lerp(P, at), q: ps.q.clone().slerp(Qn, at) }; ps.p.y += Math.sin(Math.PI * at) * 70 * S; }
      M.compose(ps.p, ps.q, one);
      const key = p.kind === 'gore' && (q.j < 1 || q.sep > 0) ? null : Object.values(q).map(x => x.toFixed(4)).join();
      if (key === null || key !== view.key) { view[p.kind](q, M); view.key = key; }
      const Mx = view.world ? new THREE.Matrix4() : M.clone(); if (vis < 1) { const k = .001 + vis; view.group.matrix.copy(Mx).multiply(new THREE.Matrix4().makeScale(k, k, k)); } else view.group.matrix.copy(Mx);
      const W = x => { v.set(...x).applyMatrix4(Mx); return [v.x, v.y, v.z]; };
      /* stitches being made */
      const flatUp = view.world ? 2.6 * (1 - ramp(q.j, 0, .3)) : 0, run = (pt0, n, u) => { const pt = f => { const x = pt0(f); return flatUp ? [x[0], x[1] + flatUp, x[2]] : x; }; // n stitches along pt(0..1)
        const c = u * n, m = Math.floor(c); for (let i = 0; i < m; i++) props.dash(W(pt((i + .12) / n)), W(pt((i + .88) / n)), w, th);
        if (u > 0 && u < 1) { const A = W(pt(m / n)), Bb = W(pt(Math.min(1, (m + 1) / n))), fr = c % 1; props.needle(V.mix(A, Bb, fr), V.norm(V.sub(Bb, A)), fr, th, clamp(S * 1.25, .7, 1.1)); }
      };
      if (q.turn < .25) {
        if (p.kind === 'gore') { const n = Math.round(p.geo.L / 5.5), g0 = p.geo.gap / p.geo.L; for (let k = 0; k < 4; k++) { const u = a.st[k].at(T); if (u > 0) run(k === 3 ? f => view.edge(3, lerp(1, g0, f)) : f => view.edge(k, f), k === 3 ? Math.round(n * (1 - g0)) : n, u); } }
        if (p.kind === 'pillow') { const u = a.st[0].at(T), pt = f => { const x = view.edgeP(f, 0), y = view.edgeP(f, 1); return [(x[0] + y[0]) / 2, (x[1] + y[1]) / 2, Math.max(x[2], y[2]) + .7]; }, n = Math.round(p.geo.perimeter / 5.5), op = p.geo.open; if (u > 0) { if (op) run(f => pt((op[1] + f * (1 - op[1] + op[0])) % 1), Math.round(n * (1 - op[1] + op[0])), u); else run(pt, n, u); } }
      }
      if (p.kind === 'puff') { const u = a.st[0].at(T), n = 34, c = u * n; if (u > 0 && at === 0) for (let i = 0; i < Math.floor(c); i++) props.dash(W(view.rimP((i + .1) / n)), W(view.rimP((i + .6) / n)), w, th); if (u > 0 && u < 1) { const A = W(view.rimP(c / n)), Bb = W(view.rimP((c + 1) / n % 1)); props.needle(A, V.norm(V.sub(Bb, A)), c % 1, th); } }
      /* stuffing you can see in an open end */
      if (at < 1 && p.kind === 'pillow' && !p.geo.open && q.full > .55) { const g = p.geo, w2 = g.base / 2 - g.T * .55, y0 = g.T * .55 * (1.35 - .35 * q.full); for (let i = -2; i <= 2; i++) { const bx = (g.curve[0][0] + g.curve[g.curve.length - 1][0]) / 2 * .9 + w2 * i / 2 * .74; props.blob(W([bx, y0 + g.slope(bx) + (g.baseY > 1 ? g.T * .4 : 0) + Math.abs(i) * g.T * .1, 0]), g.T * (.6 - .07 * Math.abs(i)) * q.full, i * 1.7); } }
      if (p.kind === 'gore' && q.gap > 0 && q.turn >= 1 && q.full > .6) { const g = p.geo; for (let i = 0; i < 7; i++) { const f = .22 + i * .1; if (f < q.close) continue; const z = g.at(g.gap * f), ph = Math.PI * .75, br = Math.min(10.5 * S, z.r * .5), rr = Math.max(0, z.r - br * 1.32) * ramp(q.full, .6, .95); props.blob(W([Math.sin(ph) * rr, z.y + 4 * S, Math.cos(ph) * rr]), br, i * 2.1); } }
      if (at < 1 && p.kind === 'puff' && q.curl > .15) { const g = p.geo, k = q.curl; for (let i = 0; i < 6; i++) { const rr = i ? g.a * .42 : 0, x = i * 1.256; props.blob(W([Math.cos(x) * rr * g.sc[0], g.top * g.sc[1] * lerp(.8, .42, k), Math.sin(x) * rr * g.sc[2]]), g.a * .5 * ramp(k, .1, .5) * Math.min(1, g.sc[1] + .1), i); } }
      /* ladder stitch over the gap */
      const cl = a.close.at(T); if (q.gap > 0 && cl > 0 && cl < 1) {
        const n = 11; for (let i = 0; i <= cl * n; i++) { const f = (i + .5) / n; let e; if (p.kind === 'gore') e = view.edge2(f * p.geo.gap / p.geo.L); else { const o = p.geo.open, x = lerp(o[0], o[1], f); e = [view.edgeP(x, 0), view.edgeP(x, 1)]; } const A = W(e[0]), Bb = W(e[1]); const c = V.mix(A, Bb, .5), dd = V.norm(V.sub(Bb, A)), out = f > cl - .3 ? 1 : 0; if (out) props.dash(V.sub(A, V.mul(dd, 2.5)), V.add(Bb, V.mul(dd, 2.5)), w * .9, th); if (i === Math.floor(cl * n)) props.needle(i % 2 ? A : Bb, V.norm(V.add(V.mul(dd, i % 2 ? -1 : 1), [0, .1, .2])), cl * n % 1, th); }
      }
      /* sewing it onto the toy */
      const rg = a.ring.at(T); if (rg > 0 && p.ring) {
        const rn = p.ring.length, n = Math.floor(rg * rn), Rw = x => { v.set(...x).applyMatrix4(R); return [v.x, v.y, v.z]; }, fade = 1 - ramp(T, 0, 0); const live = rg < 1 || T < (a.ring.k[0].t1 + .5);
        if (live) for (let i = 0; i < n; i++) { const A = p.ring[i], Bb = p.ring[(i + 1) % rn], c = V.mix(A, Bb, .5), up = V.norm(V.sub(F.pt(p.frame, [0, p.geo.L * .5, 0]), c)), h = 3.2 * S; props.dash(Rw(V.sub(c, V.mul(up, h))), Rw(V.add(c, V.mul(up, h))), w, th); }
        if (rg < 1) { const A = Rw(p.ring[n]), Bb = Rw(p.ring[(n + 1) % rn]), cc = Rw(F.pt(p.frame, [0, 0, 0])), out = V.norm(V.sub(A, cc)); props.needle(V.add(A, V.mul(out, 2)), V.norm(V.add(V.sub(Bb, A), V.mul(out, -2))), rg * rn % 1, th, clamp(S * 1.25, .7, 1.1)); }
      }
    }
    /* face */
    for (const o of this.faceViews) {
      const u = o.f.tr ? o.f.tr.at(T) : 0;
      if (o.mesh) {
        o.mesh.visible = u > 0; if (!(u > 0)) continue; const quick = o.f.def.stitchOnly, k = quick ? 1 : ramp(u, 0, .35); o.mesh.matrixAutoUpdate = false; o.mesh.matrix.copy(R);
        if (o.u !== k) { const P = o.mesh.geometry.attributes.position.array, f = o.f, up = this.toy.S * 60 * (1 - k); for (let i = 0; i < P.length; i++) P[i] = o.fin[i] + [f.n[0], f.n[1], f.n[2]][i % 3] * up; o.mesh.geometry.attributes.position.needsUpdate = true; o.mesh.geometry.computeVertexNormals(); o.u = k; }
        if (!quick && u > .35 && (u < 1 || o.f.def.rx > 12)) { const n = Math.floor((u - .35) / .65 * o.edge.length), Rw = x => { v.set(...x).applyMatrix4(R); return [v.x, v.y, v.z]; }; for (let i = 0; i < n; i++) props.dash(Rw(o.edge[i][0]), Rw(o.edge[i][1]), .75, u < 1 ? th : C3(this.colors[o.f.def.fab] || FELT[o.f.def.fab])); if (u < 1 && o.edge[n]) { const A = Rw(o.edge[n][1]), Bb = Rw(o.edge[(n + 1) % 26][1]), nn = V.norm(v.set(...o.f.n).transformDirection(R).toArray()); props.needle(A, V.norm(V.add(V.sub(Bb, A), V.mul(nn, -1.5))), (u * 26 * 1.5) % 1, th, .75); } }
      } else if (u > 0) { const tip = this.faceThread(o, u, props, R); if (u < 1 && tip) { const nn = v.set(...o.f.n).transformDirection(R).toArray(); props.needle(tip, V.norm(V.add(V.mul(nn, -1), [.5, 0, 0])), u * 9 % 1, o.color, .75); } }
    }
    /* stuffing */
    for (const b of tl.blobs) if (T > b.t0 && T < b.t1) for (let i = 0; i < b.n; i++) { const d = (b.t1 - b.t0), u = (T - b.t0) / d * 1.5 - i / b.n * .95; if (u <= 0 || u >= .5) continue; const k = u / .5, e = smooth(k), sp = (1 - e), x = Math.sin(i * 2.4) * 34 * S, z = Math.cos(i * 2.4) * 20 * S; props.blob([lerp(b.from[0] + x, b.to[0], e), lerp(b.from[1], b.to[1], k * k), lerp(b.from[2] + z, b.to[2], e)], b.r * (1 - .35 * ramp(k, .75, 1)) * ramp(k, 0, .1), i + k * 3); }
    this.cutScene(T, props);
  }

  /* step 1: paper pages, scissors, then the fabric pieces */
  cutScene(T, props) {
    const s = this.tl.steps[0], u = T - s.t0;
    if (!this.paper) this.buildCut(); const on = T < s.t1; this.paper.visible = on; if (!on) return;
    const P = this.paper, outA = ramp(u, 7.4, 8.6);
    this.pageM.forEach((m, i) => { const a = ramp(u, .2 + i * .25, 1.3 + i * .25); m.position.y = .4 + (1 - a) * 130; m.rotation.z = (1 - a) * .5; m.material.opacity = Math.min(a, 1 - outA); m.visible = m.material.opacity > .01; });
    const prog = clamp((u - 2.2) / 5) * this.cutLen, dark = C3('#3b1235'); let acc = 0;
    for (const c of this.cuts) {
      const k = clamp((prog - acc) / c.len), n = Math.floor(k * (c.pts.length - 1)); acc += c.len; if (k > 0 && outA < .5) for (let i = 0; i < n; i++) props.dash(c.pts[i], c.pts[i + 1], 1.3, dark);
      if (k > 0 && k < 1) { const A = c.pts[n], Bb = c.pts[Math.min(n + 3, c.pts.length - 1)], sc = props.scissors; sc.visible = true; sc.position.set(A[0], 2, A[2]); sc.rotation.y = -Math.atan2(Bb[2] - A[2], Bb[0] - A[0]); const o = .16 + .15 * Math.sin(u * 16); sc.blades[0].rotation.y = o; sc.blades[1].rotation.y = -o; }
    }
    this.cloth.forEach((m, i) => { const a = ramp(u, 7.5 + m.k * .22, 8.4 + m.k * .22); m.visible = a > 0; m.position.set(m.home[0] + m.k * 4 * a, .6 + m.k * 1.5 + Math.sin(Math.PI * a) * 26, m.home[1] + m.k * 4 * a); });
  }
  buildCut() {
    const G = this.paper = new THREE.Group(); this.group.add(G); this.pageM = []; this.cuts = []; this.cloth = []; const n = this.pages.length, cols = n, gap = 14;
    this.pages.forEach((pg, i) => {
      const cx = (i - (cols - 1) / 2) * (A4.w + gap), cv = document.createElement('canvas'), k = 3.4; cv.width = A4.w * k; cv.height = A4.h * k; drawPatternPage(canvasPen(cv.getContext('2d'), k), this, pg, i);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(A4.w, A4.h), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .9 })); m.rotation.x = -Math.PI / 2; m.position.set(cx, .4, 0); m.receiveShadow = true; G.add(m); this.pageM.push(m);
      for (const it of pg.items) {
        const W = p => { const q = it.map(p); return [q[0] - A4.w / 2 + cx, 1, q[1] - A4.h / 2]; }, loop = [...it.piece.cut, it.piece.cut[0]], pts = resample(loop, clamp(Math.round(seamLen(loop) / 6), 12, 110)).map(W); this.cuts.push({ pts, len: seamLen(loop) + 40 });
        const w = it.piece.cut.map(W), c = [w.reduce((s, p) => s + p[0], 0) / w.length, w.reduce((s, p) => s + p[2], 0) / w.length], sh = new THREE.Shape(w.map(p => new THREE.Vector2(p[0] - c[0], -(p[2] - c[1])))); let z = 0;
        for (const cu of it.piece.cuts) for (let j = 0; j < cu.n; j++) { const g = new THREE.ExtrudeGeometry(sh, { depth: 1.1, bevelEnabled: false }), uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) / 55, uv.getY(q) / 55); const m = new THREE.Mesh(g, fabricMat(this.colors[cu.slot] || FELT[cu.slot], false, it.piece.kind === 'felt')); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = true; m.home = c; m.k = z++; m.slot = cu.slot; G.add(m); this.cloth.push(m); }
      }
    });
    this.cutLen = this.cuts.reduce((s, c) => s + c.len, 0);
    this.tl.cam.k[0].b = [0, 0, 0, cols * (A4.w + gap) + 20, A4.h + 16, 0, 66]; this.tl.cam.k[1] && (this.tl.cam.k[1].a = this.tl.cam.k[0].b);
  }
  dispose() { this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); }
}
const frameM = f => new THREE.Matrix4().makeBasis(new THREE.Vector3(...f.x), new THREE.Vector3(...f.y), new THREE.Vector3(...f.z)).setPosition(...f.o);
