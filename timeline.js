/* timeline.js: turns a toy into sewing steps, and says where every part is at every second. */
class Track {                        // a value that eases between keys; numbers, arrays or poses
  constructor(v) { this.v = v; this.k = []; }
  end() { return this.k.length ? this.k[this.k.length - 1].b : this.v; }
  to(t0, t1, b, arc = 0) { this.k.push({ t0, t1, a: this.end(), b, arc }); return this; }
  at(t) {
    for (let i = this.k.length - 1; i >= 0; i--) { const s = this.k[i]; if (t >= s.t1) return s.b; if (t >= s.t0) return mixAny(s.a, s.b, smooth((t - s.t0) / (s.t1 - s.t0)), s.arc); }
    return this.v;
  }
}
function mixAny(a, b, u, arc) {
  if (typeof a === 'number') return lerp(a, b, u);
  if (Array.isArray(a)) return a.map((x, i) => lerp(x, b[i], u));
  const p = a.p.clone().lerp(b.p, u); p.y += arc * Math.sin(Math.PI * u);
  return { p, q: a.q.clone().slerp(b.q, u) };
}
const pose = (f) => ({ p: new THREE.Vector3(...f.o), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...f.x), new THREE.Vector3(...f.y), new THREE.Vector3(...f.z))) });
const FLIPPED = o => ({ x: [1, 0, 0], y: [0, -1, 0], z: [0, 0, -1], o });      // opening down before turning, up after
const LYING = o => ({ x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0], o });
const UP = o => ({ ...F.id(), o });
const plural = d => d.pair ? (d.name === 'Foot' ? 'feet' : d.name.toLowerCase() + 's') : d.name.toLowerCase().replace(' panel', '');
const listOf = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const cap1 = s => s[0].toUpperCase() + s.slice(1);

function buildTimeline(toy, pieces) {
  const steps = [], A = {}, cam = new Track([0, 0, 0, 300, 200, 0, 50]), yaw = new Track(0), P = toy.proj;   // cam: target xyz, width, height, turn, lift
  let T = 0;
  const letterOf = d => (pieces.find(p => p.def === d) || {}).letter;
  for (const p of toy.parts) A[p.id] = { vis: new Track(0), flip: new Track(0), j: new Track(0), sep: new Track(1), st: [0, 1, 2, 3].map(() => new Track(0)), turn: new Track(0), full: new Track(1), gap: new Track(0), close: new Track(0), curl: new Track(0), pose: new Track(pose(UP([0, 0, 0]))), att: new Track(0), hover: new Track(1), ring: new Track(0), stuff: null };
  const S = toy.S, root = toy.parts[0], blobs = [], needles = [];
  // where finished parts wait: a row behind the work
  const widths = toy.parts.map(p => (p.kind === 'gore' ? p.geo.R * 2 : p.kind === 'pillow' ? p.geo.W : p.geo.a * 2) + 16), total = widths.reduce((a, b) => a + b, 0);
  let x = -total / 2; const zBack = -330 * S; toy.parts.forEach((p, i) => { p.shelf = pose(UP([x + widths[i] / 2, 0, zBack])); x += widths[i]; });

  const step = (id, title, dur, phases, text, extra = {}) => { const s = { id, title, t0: T, t1: T + dur, phases: phases.map(([a, cap, stitch]) => ({ t: T + a, cap, stitch })), ...text, ...extra }; steps.push(s); return s; };
  const camTo = (t, v, d = 1.6) => cam.to(t, t + d, v);

  /* 1. print and cut */
  camTo(T, [0, 0, 10, 460, 330, 0, 62], .01);
  step('cut', 'Print and cut out', 11, [[0, 'Print the pages at 100 % and lay them out'], [2.2, 'Cut the paper along the solid line'], [7.6, 'Pin the paper to the fabric and cut the fabric pieces']], {
    what: `Print the pattern, check the 5 cm line with a ruler, then cut out the ${pieces.length} paper shapes. Pin each one to the fabric and cut as many as it says on the paper.`,
    list: ['The arrow on the big panels follows the soft direction of the fabric. Stroke the fleece: one way is smooth, the other is rough. Lay the smaller pieces the same way, straight end up.', 'For pieces that say “mirrored”, turn the paper over for half of them, or cut through folded fabric.', 'Mark the little triangles and the “leave open” lines on the back of the fabric with a pen.'],
    tool: 'Fabric scissors for fabric, other scissors for paper. Paper makes fabric scissors dull.' });
  T += 11;

  const pop = (a, t) => a.vis.to(t, t + .5, 1), put = (p, t) => { A[p.id].pose.to(t, t + 1.2, p.shelf, 60 * S); };
  const stuffing = (t0, t1, from, to, n = 9, r = 9) => blobs.push({ t0, t1, from, to, n, r: r * S });

  function gorePart(p, short) {
    const a = A[p.id], g = p.geo, d = p.def, nm = plural(d), L = g.L, H = g.H, w2 = g.R * Math.PI / 2 + 2 * SA + 10, view = [0, 0, 0, w2 * 4 + 20, L + 40, 0, 58];
    a.pose.to(T, T + .01, pose(FLIPPED([0, 0, 0])));
    const k = short ? .72 : 1, t = v => T + v * k;
    camTo(T, view); pop(a, t(.3));
    a.flip.to(t(1.4), t(3), 1); a.st[0].to(t(3.3), t(6.3), 1); a.st[2].to(t(3.3), t(6.3), 1);
    camTo(t(6.4), [0, H * .5, 0, g.R * 5.4, H * 1.7, -24, 26], 1.8 * k);
    a.j.to(t(6.6), t(8.6), 1); a.sep.to(t(8.8), t(10), 0);
    a.st[1].to(t(10.2), t(12.8), 1); a.st[3].to(t(10.2), t(12.8), 1);
    const s1 = step(d.id + '-sew', `Sew the ${nm}`, 13.6 * k, [[.3 * k, `Lay out the 4 panels, piece ${letterOf(d)}`], [1.4 * k, 'Flip one panel onto another, soft sides facing each other', 'pin'], [3.3 * k, 'Sew one long edge of each pair', 'back'], [6.6 * k, 'Open each pair: now you have two halves'], [8.8 * k, 'Put the halves together, soft sides still inside', 'pin'], [10.2 * k, 'Sew all the way round, but leave the gap open', 'back']], {
      what: `Pair up the four panels with the soft sides facing each other and sew one long edge of each pair. Then join the two halves the same way. The ${nm} looks inside out now, and that is right.`,
      list: [`Sew ${SA} mm from the edge, on the dashed line.`, `Leave ${Math.round(g.gap / 10)} cm open at the bottom of one seam. You need it for turning and stuffing.`, 'Start and stop each seam with 3 small stitches on the same spot, so it cannot open.'],
      stitch: 'back', tool: 'By hand: sharp needle no. 7, doubled thread. Machine: straight stitch 3 mm, stretch or ballpoint needle 90/14.' });
    T = s1.t1;
    // turn, stuff, close
    const q = v => T + v * k; a.pose.to(q(0), q(1), pose(FLIPPED([0, H, 0]))); camTo(q(0), [0, H * .72, 0, g.R * 5, H * 2.1, -18, 16]);
    a.full.to(q(.2), q(1), .5); a.gap.to(q(.4), q(1), 1); a.turn.to(q(1.1), q(4.4), 1);
    camTo(q(4), [0, H * .66, 0, g.R * 4.4, H * 1.75, 22, 30]);
    stuffing(q(4.8), q(8.6), [0, H + 150 * S, 10], [0, H * .97, g.R * .12], 12, 11); a.full.to(q(5.2), q(8.8), 1);
    camTo(q(8.8), [g.R * .28, H * .84, g.R * .28, g.R * 2.3, H * .72, 42, 38]); a.close.to(q(9.4), q(12.4), 1); a.gap.to(q(12.4), q(12.5), 0);
    a.pose.to(q(12.7), q(13.8), pose(UP([0, 0, 0])), 40 * S); camTo(q(12.6), [0, H * .5, 0, g.R * 5, H * 1.7, 0, 14], 1.4); 
    const s2 = step(d.id + '-stuff', `Turn, stuff and close the ${nm}`, 15.2 * k, [[.6 * k, 'Pull everything out through the gap'], [4.8 * k, 'Push in small tufts of stuffing, the far end first'], [9.4 * k, 'Close the gap with an invisible stitch', 'ladder'], [12.7 * k, `The ${nm} is ready`]], {
      what: `Pull the ${nm} right side out through the gap, stuff it, and close the gap with ladder stitch. When you pull the thread tight, the stitches disappear.`,
      list: ['Use the back of a pencil to push out the ends. Never the scissors.', 'Small tufts give a smooth toy. Big lumps stay lumps.', d.id === 'head' || p === root ? 'Stuff firmly. It should spring back when you squeeze it.' : 'Stuff softly.'],
      stitch: 'ladder', tool: 'Strong polyester thread, doubled. Pull tight after every 3 or 4 stitches.' });
    T = s2.t1; put(p, T - .9);
  }

  function pillowPart(list) {
    const p0 = list[0], g = p0.geo, d = p0.def, nm = plural(d), isRoot = p0 === root, sew = list.length > 1 ? 'both' : 'it', gapX = g.W + 2 * SA + 12, cell = gapX * 2, n = list.length;
    camTo(T, [0, 0, 0, cell * n + 20, Math.max(g.L * 1.9, 90 * S), 0, 58]);
    list.forEach((p, i) => {
      const a = A[p.id], X = (i - (n - 1) / 2) * cell - gapX / 2 * (n > 1 ? 1 : 1);
      a.pose.to(T, T + .01, pose(LYING([X, 1, -g.L / 2]))); a.full.to(T, T + .01, 0); pop(a, T + .3); p.hingeX = gapX / 2;
      a.flip.to(T + 1.2, T + 2.6, 1); a.pose.to(T + 1.4, T + 2.8, pose(LYING([X + gapX / 2, 1, -g.L / 2])));
      a.st[0].to(T + 3, T + 6, 1); a.gap.to(T + 6.2, T + 6.6, 1);
      a.turn.to(T + 6.6, T + 9, 1); a.pose.to(T + 6.6, T + 9, pose(LYING([X + gapX / 2, 3, g.L / 2])), 8);
      if (!i) camTo(T + 2.6, [0, 0, 0, cell * (n - 1) + g.W + 60 * S + 20, Math.max(g.L * 1.9, 80 * S), 0, 56], 1.2);
      const o = [X + gapX / 2, g.T + 2, g.L / 2], from = isRoot ? [o[0] + 130 * S, 60 * S, o[2] + 40 * S] : [o[0], 50 * S, o[2] + 90 * S], hole = isRoot ? [o[0] + g.W * .28, 12, o[2] - g.L * .3] : o;
      stuffing(T + 9.2, T + 11.6, from, hole, isRoot ? 12 : 5, isRoot ? 10 : 6); a.full.to(T + 9.4, T + 11.8, 1); a.pose.to(T + 9.4, T + 11.8, pose(LYING([X + gapX / 2, g.T, g.L / 2])));
      if (!isRoot) { a.gap.to(T + 11.8, T + 12, 0); p.shelf && a.pose.to(T + 12.4, T + 13.4, p.shelf, 50 * S); }
      else {
        camTo(T + 11.8, [g.W * .24, g.T, g.L * .18, g.W * .9, g.L * .6, 22, 40]); a.close.to(T + 12.6, T + 15.6, 1); a.gap.to(T + 15.6, T + 15.7, 0);
        a.pose.to(T + 15.8, T + 17.2, pose({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], o: [0, 2, 0] }), 30); camTo(T + 15.8, [0, g.L * .5, 0, g.W * 1.7, g.L * 1.5, 0, 12]);
      }
    });
    const front = d.front && d.front !== (d.fab || 'main');
    const phases = [[.3, `Take piece ${letterOf(d)}: two for each ${d.name.toLowerCase()}`], [1.2, 'Flip one onto the other, soft sides facing each other', 'pin'], [3, isRoot ? 'Sew around the edge, but leave the gap open' : `Sew around the curve, leave the ${d.slant ? 'slanted' : 'straight'} end open`, 'back'], [6.6, `Turn ${isRoot ? 'it' : 'through the open end'}`], [9.2, isRoot ? 'Stuff, starting with the two round tops' : 'Stuff']];
    if (isRoot) phases.push([12.6, 'Close the gap with an invisible stitch', 'ladder'], [15.8, 'Ready for a face']);
    const s = step(d.id, `Make the ${nm}`, isRoot ? 17.6 : 13.2, phases, {
      what: isRoot ? 'Sew the two hearts together inside out, turn, stuff and close. This is the whole secret of soft toys.' : `Lay two pieces with the soft sides facing each other, sew around the curve and leave the ${d.slant ? 'slanted' : 'straight'} end open. Turn and stuff ${sew}.`,
      list: [d.slant ? 'The slanted end sits flat against the body, so the arm hangs down naturally. The long corner, marked “top”, goes up towards the neck.' : null, front ? 'Each one has two colours: one outside piece and one inside piece.' : null, isRoot ? 'Snip into the notch at the top, almost to the seam, so the heart can open up.' : 'Snip small cuts into the seam allowance on the curve, 2 mm from the stitches. Then the curve turns smooth.', isRoot ? 'Fill the two round tops first, then the point, then the middle.' : 'Leave the last centimetre empty. That makes it easy to sew on.', d.id === 'ear' || d.id === 'wing' ? 'Only a thin layer of stuffing here, or none at all.' : null].filter(Boolean),
      stitch: 'back', tool: 'By hand: sharp needle no. 7. Machine: straight stitch 3 mm, and go slowly round the curve.' });
    T = s.t1;
  }

  function puffPart(p) {
    const a = A[p.id], g = p.geo, d = p.def, nm = plural(d);
    a.pose.to(T, T + .01, pose(FLIPPED([0, g.top * g.sc[1] + 1, 0]))); pop(a, T + .3); camTo(T, [0, 10, 0, g.R * 3.6, g.R * 2.8, 0, 48]);
    a.st[0].to(T + 1, T + 4, 1); stuffing(T + 4.2, T + 5.8, [0, 90 * S, 0], [0, 12 * S, 0], 5, 8); a.curl.to(T + 4.6, T + 7, 1); a.pose.to(T + 7.4, T + 8.4, p.shelf, 40 * S);
    const s = step(d.id, `Gather the ${nm}`, 8.4, [[.3, `Take the circle, piece ${letterOf(d)}, soft side down`], [1, 'Sew small in-and-out stitches all round, 5 mm from the edge', 'gather'], [4.2, 'Put stuffing in the middle'], [5.2, 'Pull the thread: the circle closes to a ball', 'gather']], {
      what: `Sew once around the circle with a running stitch, put stuffing in the middle and pull the thread. The circle closes to a little ball, and that is the ${nm}.`,
      list: ['Do not cut the thread before you have pulled it tight and made a knot.', 'The gathered side goes against the toy, so nobody sees it.'], stitch: 'gather', tool: 'Strong doubled thread, about 60 cm. Ordinary thread can snap when you pull.' });
    T = s.t1;
  }

  const defs = P.parts; gorePartOrPillow(root);
  function gorePartOrPillow(p) { p.kind === 'gore' ? gorePart(p, p !== root) : p.kind === 'pillow' ? pillowPart(toy.parts.filter(q => q.def === p.def)) : puffPart(p); }
  for (const d of defs.slice(1)) gorePartOrPillow(toy.parts.find(p => p.def === d));

  const ya = (P.yaw || 0) * Math.PI / 180, turnY = p => [p[0] * Math.cos(ya) + p[2] * Math.sin(ya), p[1], p[2] * Math.cos(ya) - p[0] * Math.sin(ya)];
  /* assembly: root goes to the middle, children are sewn on parent by parent */
  const B = toy.box, W = B.w * 1.35, H = B.h * 1.3, mid = [0, B.h * .5, 0];
  const attTo = (id, t) => A[id].att.to(t, t + 1.3, 1);
  const groups = []; for (const d of defs.slice(1)) { let g = groups.find(q => q.on === d.on && !(d.pos && d.kind === 'gore')); if (!g || g.head) groups.push(g = { on: d.on, defs: [], head: d.kind === 'gore' }); g.defs.push(d); }
  attTo(root.id, T); if (groups.length) A[root.id].hover.to(T, T + .01, 0);
  groups.forEach((g, gi) => {
    const lead = gi ? .2 : 1.2, per = 4.6, dur = lead + per * g.defs.length + .6, phases = [];
    camTo(T, [...mid, W, H, 0, 14]);
    g.defs.forEach((d, i) => {
      const t = T + lead + i * per; phases.push([lead + i * per, `Place the ${plural(d)}`, 'pin'], [lead + i * per + 1.7, `Sew all the way round`, 'ladder']);
      const ps = toy.parts.filter(p => p.def === d), o = ps[0].at || ps[0].frame, back = d.at && F.dir(toy.rootFrame, ps[0].out || [0, 0, 1]); 
      const outW = turnY(V.norm(F.dir(toy.rootFrame, F.dir(ps[0].parent.frame, ps[0].out || [0, 0, .4])))), behind = outW[2] < -.35;
      camTo(t + .2, [...mid, W * .86, H * .86, behind ? 150 : d.pair ? 0 : 24, behind ? 20 : 14], 1.4);
      ps.forEach(p => { A[p.id].att.to(t, t + 1.1, 1); A[p.id].hover.to(t + 1, t + 1.6, 0); A[p.id].ring.to(t + 1.8, t + per - .3, 1); });
    });
    const names = listOf(g.defs.map(plural)); step('on-' + g.defs[0].id, `Sew on the ${names}`, dur, phases, {
      what: `Pin the ${names} in place and look at the toy from the front before you sew. Then sew all the way round with ladder stitch, one bite in the toy, one bite in the part.`,
      list: [...(g.defs.some(d => d.slant) ? ['Arms: the long corner of the slanted end points up, towards the neck.'] : []), g.head ? 'Go round the neck twice. This is the seam that gets the most pulling.' : g.defs.some(d => d.pair) ? 'Pin left and right at the same time and check that they are level.' : 'Check from both sides that it sits in the middle.', 'Fold the raw edge inwards as you go, so no cut fabric is visible.', 'Finish with a knot, push the needle through the toy and cut. The thread end stays inside.'],
      stitch: 'ladder', tool: 'Strong doubled thread and a long needle, 6 to 8 cm.' });
    T += dur;
  });

  /* face */
  const face = toy.face; let fs = null;
  if (face.length) {
    const phases = [], defsF = [...new Set(face.map(f => f.def))], anchor = face.find(f => f.def.id === 'eye'), c = turnY(F.pt(toy.rootFrame, anchor.o)), nW = turnY(F.dir(toy.rootFrame, anchor.n)), pairMid = P.root ? c : [0, c[1], c[2]];
    const az = P.root ? Math.atan2(nW[0], nW[2]) * 57.3 : 0; let t = 1.4;
    camTo(T, [...pairMid, B.w * .72, B.h * .62, az, 8]);
    for (const d of defsF) {
      if (d.id === 'belly') { t = 1.2; cam.k.pop(); camTo(T, [...mid, W * .8, H * .8, 0, 8]); camTo(T + 3.4, [...pairMid, B.w * .72, B.h * .62, az, 8], 1.2); }
      const dur = d.stitchOnly ? .9 : 2.3, verb = d.kind === 'thread' ? ['Sew the ' + plural(d) + ' as one line', 'back'] : d.kind === 'satin' ? ['Fill the ' + plural(d) + ' with stitches side by side', 'satin'] : d.stitchOnly ? ['Two white stitches make the eyes shine', 'satin'] : ['Sew on the ' + (d.fab === 'second' ? '' : 'felt ') + plural(d), 'whip'];
      phases.push([t, ...verb]);
      face.filter(f => f.def === d).forEach(f => { f.tr = new Track(0).to(T + t, T + t + dur - .2, 1); }); t += dur;
    }
    const s = step('face', 'Give it a face', t + .6, phases, {
      what: 'Pin the felt pieces on first and step back. Moving the eyes a few millimetres changes the whole character: low and wide looks like a baby, high and close looks grown up.',
      list: ['Sew felt on with whip stitch, small stitches over the edge.', 'Start and end your thread under a felt piece or inside a seam.', 'For a child under 3, use only felt and embroidery. No buttons, beads or plastic eyes that can come loose.'],
      stitch: 'whip', tool: 'Embroidery thread, 2 or 3 strands, and an embroidery needle no. 7.' });
    T = s.t1;
  }
  camTo(T, [...mid, W * .95, H * .95, P.yaw ? 0 : 0, 10], 1.6); yaw.to(T + .4, T + 6.4, Math.PI * 2);
  step('done', 'Finished', 7, [[0, `${P.name} is ready to hug`]], {
    what: 'Pull hard on every ear, arm and leg. If something moves, sew round it once more.', list: ['Brush the seams with a soft brush. The fluff hides the stitches.', 'Wash by hand or in a laundry bag at 30 °C and let it dry flat.', 'Sew a small tag with the year into the next one.'] });
  T += 7;
  return { steps, A, cam, yaw, dur: T, blobs, lastWork: steps[steps.length - 1].t0 };
}
