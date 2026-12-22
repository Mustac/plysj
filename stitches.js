/* stitches.js: the stitch guide. Each stitch is a thread path drawn in 3D, with the needle leading. */
const L0 = 15;                         // one enlarged stitch
const STITCHES = {
  back: { name: 'Backstitch', use: 'All the main seams', short: 'The strongest hand seam. Used for every seam that holds stuffing.', view: 'cut',
    how: ['Come up one stitch length ahead of where the last stitch ended.', 'Go back and down exactly where the last stitch ended.', 'Travel two lengths forward underneath, and come up again.'], len: '3 mm', needle: 'Sharp, no. 7', thread: 'Polyester, doubled', machine: 'Straight stitch, 3 mm long',
    path() { const p = [[-3 * L0 + L0, -9]]; for (let i = -2; i < 4; i++) p.push([(i + 0) * L0, -4.6], [(i + 0) * L0, 4.6], [(i - 1) * L0, 4.6], [(i - 1) * L0, -4.6]); return p.map(q => [q[0] - 8, q[1], 1]); } },
  ladder: { name: 'Ladder stitch', use: 'Closing the gap, sewing parts on', short: 'The invisible one. Looks like a ladder until you pull, then it disappears.', view: 'ladder', pull: true,
    how: ['Hide the knot inside the fold.', 'Take a small bite along one folded edge, then cross straight over and take the same bite on the other side.', 'After 3 or 4 steps, pull the thread gently. The two edges close like a zip.'], len: '4 mm bites', needle: 'Long needle, 6 to 8 cm', thread: 'Strong polyester, doubled', machine: 'Hand sewing only',
    path(k) { const g = lerp(7.5, .2, k), p = []; let s = 1; for (let i = 0; i <= 8; i++) { const x = -52 + i * 11.5; p.push([x, 1.4, s * g], [x + 1, 2.6 - k * 3, s * (g + 2.4)], [x + 10.5, 2.6 - k * 3, s * (g + 2.4)], [x + 11.5, 1.4, s * g]); s = -s; } return p; } },
  gather: { name: 'Running stitch', use: 'Gathering circles, holding layers for a moment', short: 'In and out, in and out. Pull the thread and the fabric gathers.', view: 'strip', pull: true,
    how: ['Go in and out with even stitches, 5 mm from the edge.', 'Leave the thread end long. Do not make a knot at the end yet.', 'Pull the thread: the fabric wrinkles together. Now make the knot.'], len: '4 to 5 mm', needle: 'Sharp, no. 7', thread: 'Strong polyester, doubled', machine: 'Longest straight stitch, loose tension',
    path(k) { const p = [], sq = lerp(1, .5, k), A = k * 6; for (let i = -4; i < 5; i++) { const s = i % 2 ? -1 : 1, x0 = (i - .5) * 12.5 * sq, x1 = (i + .5) * 12.5 * sq; p.push([x0 + .6, s * 3 + 0, 13], [x1 - .6, s * 3 + 0, 13]); } return p; } },
  whip: { name: 'Whip stitch', use: 'Felt eyes, cheeks and patches', short: 'Small stitches over the edge. Felt does not fray, so there is nothing to fold.', view: 'patch',
    how: ['Come up through the felt, 2 mm from its edge.', 'Go down just outside the edge, into the toy.', 'Move a little along underneath and come up through the felt again.'], len: '2 mm apart', needle: 'Embroidery needle, no. 7', thread: '2 strands embroidery thread, same colour as the felt', machine: 'Narrow zigzag, before you sew the body together',
    path() { const p = []; for (let i = 0; i < 10; i++) { const x = -50 + i * 10; p.push([x, -4.5, -5], [x, 3.4, -6], [x + 2.5, 3.6, -1.5], [x + 4, 1, 4.2], [x + 4, -4.5, 4.2]); } return p; } },
  satin: { name: 'Satin stitch', use: 'Noses and small filled shapes', short: 'Stitches side by side until the shape is full.', view: 'plain',
    how: ['Draw the shape with a pen that washes out.', 'Go up at one edge and down at the opposite edge, straight across.', 'Put the next stitch right beside it, with no fabric showing between.'], len: 'Across the whole shape', needle: 'Embroidery needle, no. 7', thread: '3 strands embroidery thread', machine: 'Dense zigzag',
    path() { const p = [], n = 24; for (let i = 0; i < n; i++) { const x = lerp(-29, 29, i / (n - 1)), h = 19 * Math.sqrt(Math.max(.03, 1 - (x / 30.5) ** 2)); p.push([x, -4.5, h], [x, 1.6, h], [x, 2.6, 0], [x, 1.6, -h], [x, -4.5, -h]); } return p; } }
};
class StitchScene {
  constructor() {
    this.scene = new THREE.Scene(); addLights(this.scene, 160); this.props = { needle: needleMesh() }; this.scene.add(this.props.needle); this.tube = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#e5391f', roughness: .5 })); this.tube.castShadow = true; this.tube.frustumCulled = false; this.scene.add(this.tube); this.cloth = new THREE.Group(); this.scene.add(this.cloth);
  }
  slab(w, h, d, color, x, y, z, round) {
    let g; if (round) { const s = new THREE.Shape(), r = h / 2; s.moveTo(0, -r); s.lineTo(d - r, -r); s.absarc(d - r, 0, r, -Math.PI / 2, Math.PI / 2); s.lineTo(0, r); s.lineTo(0, -r); g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2 * round); }
    else g = new THREE.BoxGeometry(w, h, d, 90, 1, 10);
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 40, (p.getZ(i) + p.getY(i)) / 40); const m = new THREE.Mesh(g, fabricMat(color)); m.material.side = THREE.DoubleSide; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.cloth.add(m); return m;
  }
  set(id) {
    if (this.id === id) return; this.id = id; const s = this.s = STITCHES[id]; while (this.cloth.children.length) { const c = this.cloth.children.pop(); c.geometry.dispose(); c.material.dispose(); } this.halves = null; this.strip = null;
    const pink = '#ffd9b8', cream = '#fff6ea', blue = '#8fb8e8';
    if (s.view === 'cut') { this.slab(130, 3.6, 46, blue, 0, 1.9, -23); this.slab(130, 3.6, 46, cream, 0, -1.9, -23); }
    if (s.view === 'ladder') { this.halves = [this.slab(130, 6, 50, blue, 0, 0, 0, 1), this.slab(130, 6, 50, blue, 0, 0, 0, -1)]; }
    if (s.view === 'strip') { this.strip = this.slab(125, 1.8, 60, blue, 0, 0, -8); this.home = this.strip.geometry.attributes.position.array.slice(); }
    if (s.view === 'patch') { this.slab(130, 3.4, 78, cream, 0, -1.7, 4); this.slab(130, 2, 38, '#3a2c3c', 0, 1.1, -19); }
    if (s.view === 'plain') { this.slab(130, 3.4, 78, cream, 0, -1.7, 0); const pts = []; for (let i = 0; i <= 60; i++) pts.push(new THREE.Vector3(Math.cos(i / 30 * Math.PI) * 31, .3, Math.sin(i / 30 * Math.PI) * 20)); const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .35, 6), new THREE.MeshBasicMaterial({ color: '#7a6fd0' })); this.cloth.add(o); }
  }
  dur() { return 11; }
  evaluate(t) {                        // t in seconds, loops
    const s = this.s, u = (t % 11) / 11, sew = clamp(u / (s.pull ? .7 : .88)), k = s.pull ? ramp(u, .73, .9) : 0, P = s.path(k); let c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(...V.sub(P[i], P[i - 1]))); const D = c[c.length - 1] * Math.max(.02, sew);
    if (this.halves) { const g = lerp(7.5, .2, k); this.halves[0].position.z = -g - 50 ; this.halves[1].position.z = g + 50; }
    if (this.strip) { const p = this.strip.geometry.attributes.position, h = this.home; for (let i = 0; i < p.count; i++) { const x = h[i * 3], z = h[i * 3 + 2], w = 1 - clamp((21 - z) / 60) * .55; p.setXYZ(i, x * lerp(1, .5, k * w), h[i * 3 + 1] + k * 7 * w * Math.cos(x / 12.5 * Math.PI) * 1 * -1 * (Math.abs(z - 21) < 12 ? .55 : 1), z); } p.needsUpdate = true; this.strip.geometry.computeVertexNormals(); }
    const pts = []; for (let i = 0; i < P.length && c[i] < D; i++) pts.push(new THREE.Vector3(...P[i])); let j = 1; while (j < P.length - 1 && c[j] < D) j++; const h = V.mix(P[j - 1], P[j], clamp((D - c[j - 1]) / (c[j] - c[j - 1] || 1))), head = new THREE.Vector3(...h); if (!pts.length || pts[pts.length - 1].distanceTo(head) > .3) pts.push(head); if (pts.length < 2) pts.push(head.clone().add(new THREE.Vector3(.4, 0, 0)));
    const curve = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) curve.add(new THREE.LineCurve3(pts[i - 1], pts[i])); this.tube.geometry.dispose(); this.tube.geometry = roundTube(pts, s.view === 'plain' ? 1.25 : 1);
    const n = this.props.needle, dir = new THREE.Vector3(...V.sub(P[j], P[j - 1])).normalize(), nx = P[Math.min(P.length - 1, j + 1)]; if (nx !== P[j]) { const f = clamp((D - c[j - 1]) / (c[j] - c[j - 1] || 1)); dir.lerp(new THREE.Vector3(...V.sub(nx, P[j])).normalize(), f * .45).normalize(); }
    n.visible = sew < 1; n.scale.setScalar(.62); n.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); n.position.copy(head).addScaledVector(dir, 34 * .62);
    return u < (s.pull ? .73 : .88) ? 0 : 1;
  }
}
function roundTube(pts, r) {           // polyline with softened corners
  const o = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], k1 = Math.min(1.4, a.distanceTo(b) * .4), k2 = Math.min(1.4, b.distanceTo(c) * .4), p = b.clone().lerp(a, k1 / (a.distanceTo(b) || 1)), q = b.clone().lerp(c, k2 / (b.distanceTo(c) || 1)); o.push(p, p.clone().add(q).multiplyScalar(.25).addScaledVector(b, .5), q); } o.push(pts[pts.length - 1]);
  class Poly extends THREE.Curve { getPoint(t, v = new THREE.Vector3()) { const x = t * (o.length - 1), i = Math.min(o.length - 2, Math.floor(x)); return v.lerpVectors(o[i], o[i + 1], x - i); } getPointAt(t, v) { return this.getPoint(t, v); } getTangentAt(t, v) { return this.getTangent(t, v); } }
  return new THREE.TubeGeometry(new Poly(), (o.length - 1), r, 8, false);
}
function addLights(scene, R) {
  scene.add(new THREE.HemisphereLight('#fffaf6', '#e6a9bd', 2.0)); const k = new THREE.DirectionalLight('#fff3e2', 2.05); k.position.set(-R * .9, R * 1.7, R * 1.1); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.radius = 5; k.shadow.bias = -.0006; k.shadow.normalBias = 1.2; Object.assign(k.shadow.camera, { left: -R * 1.5, right: R * 1.5, top: R * 1.5, bottom: -R * 1.5, near: 1, far: R * 5 }); scene.add(k); scene.key = k; const f = new THREE.DirectionalLight('#cfe0ff', .55); f.position.set(R, R * .6, -R); scene.add(f);
}
