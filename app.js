/* app.js: pages, player, downloads. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], store = { get(k) { try { return JSON.parse(localStorage.getItem('plysj-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('plysj-' + k, JSON.stringify(v)); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, LEVEL = ['', 'First project', 'Easy', 'Takes patience'];
const SWATCH = [['#e5463c', 'Tomato'], ['#ff8f6b', 'Coral'], ['#f39a2d', 'Orange'], ['#f0b440', 'Mustard'], ['#b9763c', 'Brown'], ['#7a5240', 'Cocoa'], ['#e9ddcf', 'Oat'], ['#ffffff', 'White'], ['#f4deb9', 'Cream'], ['#ffedbd', 'Butter'], ['#f39bb0', 'Pink'], ['#b23f6c', 'Berry'], ['#8d79c9', 'Lilac'], ['#3d86c6', 'Blue'], ['#33406b', 'Navy'], ['#5fae9b', 'Sage'], ['#c4ecdd', 'Mint'], ['#8b8f98', 'Grey'], ['#3a343c', 'Charcoal']];
let renderer, W = 0, H = 0;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false }); } catch (e) { document.body.classList.add('no3d'); }
if (renderer) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0, 0); renderer.domElement.className = 'gl'; }

/* ---------- scenes ---------- */
const cam = new THREE.PerspectiveCamera(30, 1, 5, 9000);
const aim = (c, tx, ty, tz, w, h, az, el, asp) => { const t = Math.tan(c.fov * Math.PI / 360), d = Math.max(h / 2 / t, w / 2 / t / asp) * 1.06, a = az * Math.PI / 180, e = el * Math.PI / 180; c.aspect = asp; c.position.set(tx + Math.sin(a) * Math.cos(e) * d, ty + Math.sin(e) * d, tz + Math.cos(a) * Math.cos(e) * d); c.near = d * .05; c.far = d * 8; c.lookAt(tx, ty, tz); c.updateProjectionMatrix(); };
function matTexture() { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#f7b9c8'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(255,255,255,.42)'; for (let i = 0; i < 10; i++) { g.lineWidth = i % 5 ? 1.6 : 4; const p = i * 51.2 + 1; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.moveTo(0, p); g.lineTo(512, p); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; }
const work = new THREE.Scene(); work.background = C3('#f9c6d2'); work.fog = new THREE.Fog('#f9c6d2', 1400, 3200); addLights(work, 420); { const m = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ map: matTexture(), roughness: 1 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; work.add(m); }
const workProps = new Props(work), shelf = new THREE.Scene(); addLights(shelf, 420); const shelfProps = new Props(shelf); { const m = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ color: '#7a1d42', opacity: .26 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; shelf.add(m); }
const stitchS = new StitchScene(); stitchS.scene.background = C3('#f9c6d2'); { const m = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshStandardMaterial({ map: matTexture(), roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = -16; m.receiveShadow = true; stitchS.scene.add(m); }

function size(w, h, pr) { if (w !== W || h !== H || pr !== renderer.getPixelRatio()) { W = w; H = h; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); } }
function snap(scene, w, h, type = 'image/png', q) { size(w, h, 1); renderer.render(scene, cam); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(renderer.domElement, 0, 0); W = 0; return c.toDataURL(type, q); }

/* ---------- hero: all toys on one shelf ---------- */
const crowd = PROJECTS.map(p => { const t = new ToyView(p, 'M', store.get('col-' + p.id), true); shelf.add(t.group); t.hop = 0; return t; });
const byId = Object.fromEntries(crowd.map(t => [t.proj.id, t])), heights = { heart: .92, whale: .8 };
let heroSpan = [900, 300], heroKey = '';
function placeCrowd(narrow, now) {
  const rows = narrow ? [['bunny', 'bear', 'dragon'], ['heart', 'whale', 'penguin']] : [['bunny', 'heart', 'bear', 'whale', 'penguin', 'dragon']]; shelfProps.begin(); let wMax = 0;
  rows.forEach((r, ri) => { const ts = r.map(i => byId[i]), g = narrow ? 14 : 22, tot = ts.reduce((s, t) => s + t.toy.box.x + g, -g); wMax = Math.max(wMax, tot); let x = -tot / 2; ts.forEach((t, i) => { const w = t.toy.box.x; const b = new THREE.Matrix4().makeTranslation(x + w / 2, 0, narrow ? ri * 210 - 100 : (i % 2 ? 46 : 0)); if (t.hop > 0) { const k = t.hop, y = Math.sin(Math.PI * k) * 34, s = 1 - .12 * Math.sin(k * Math.PI * 3) * (1 - k); b.multiply(new THREE.Matrix4().makeTranslation(0, y, 0)).multiply(new THREE.Matrix4().makeScale(1 / Math.sqrt(s), s, 1 / Math.sqrt(s))); } t.group.visible = true; t.finished(shelfProps, (t.proj.id === 'whale' ? 0 : [.18, .1, 0, 0, -.1, -.2][i] || 0), b); x += w + g; }); }); shelfProps.finish(); heroSpan = [wMax + 40, narrow ? 470 : 345];
}
const only = t => crowd.forEach(c => c.group.visible = c === t);
function portrait(t, w, h, type, q) { shelfProps.begin(); only(t); t.finished(shelfProps, t.proj.id === 'whale' ? .1 : -.32); shelfProps.finish(); const b = t.toy.box; aim(cam, 0, b.h * .48, 0, b.x * 1.22, b.h * 1.22, 0, 12, w / h); const u = snap(shelf, w, h, type, q); heroKey = ''; return u; }

/* ---------- stage: whichever canvas host is on screen ---------- */
const S = { mode: '', host: null, t: 0, play: true, speed: 1, tv: null, az: 0, el: 0, zoom: 1, stitch: null, st: 0, dirty: true };
function mount(host, mode) { if (S.host !== host) { S.host = host; host.prepend(renderer.domElement); } S.mode = mode; S.dirty = true; W = 0; }
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!renderer || !S.host || document.hidden || window.__hold) return;
  const r = S.host.getBoundingClientRect(); if (r.bottom < -40 || r.top > innerHeight + 40 || r.width < 2) return; draw(dt, r.width, r.height);
}
function draw(dt, w, h) {
  size(Math.round(w), Math.round(h), Math.min(devicePixelRatio || 1, 2)); const asp = w / h;
  if (S.mode === 'hero') {
    const narrow = asp < 1.35; let mv = false; for (const t of crowd) if (t.hop > 0) { t.hop = Math.min(1, t.hop + dt * 1.6); mv = true; if (t.hop >= 1) t.hop = 0; } const key = narrow + '|' + Math.round(w) + '|' + Math.round(h);
    if (mv || key !== heroKey || S.dirty) { placeCrowd(narrow); heroKey = key; aim(cam, 0, heroSpan[1] * (narrow ? .28 : .39), 0, heroSpan[0], heroSpan[1], 0, narrow ? 22 : 9, asp); renderer.render(shelf, cam); S.dirty = false; }
  } else if (S.mode === 'stitch' || S.stitch) {
    if (S.play) S.st += dt * S.speed; const id = S.stitch || S.guide; stitchS.set(id); stitchS.evaluate(S.st); const v = STITCHES[id].view; aim(cam, 0, 0, v === 'cut' ? -4 : 0, 124, 76, S.az + (v === 'cut' ? -14 : -10), clamp((v === 'cut' ? 22 : 48) + S.el, 4, 86), asp); renderer.render(stitchS.scene, cam); 
  } else if (S.mode === 'toy' && S.tv) {
    const tl = S.tv.tl; if (S.play && !S.drag) { S.t += dt * S.speed; const s = tl.steps[S.i]; if (s && S.t >= s.t1 - .01) { if (S.loop) S.t = s.t0; else if (S.i === tl.steps.length - 1) { S.t = tl.dur - .01; S.play = false; sync(); } } } renderToy(asp); tick();
  }
}
function renderToy(asp) {
  const tl = S.tv.tl; workProps.begin(); S.tv.evaluate(S.t, workProps); workProps.finish(); const c = tl.cam.at(S.t); let [x, y, z, w, h, az, el] = c;
  aim(cam, x, y, z, w / S.zoom, h / S.zoom, az + S.az, clamp(el + S.el, 3, 88), asp); renderer.render(work, cam);
}

/* ---------- drag to look round ---------- */
function orbit(host) {
  let id = null, px, py; const pts = new Map(); let d0 = 0, z0 = 1;
  host.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; pts.set(e.pointerId, e); if (pts.size === 1) { id = e.pointerId; px = e.clientX; py = e.clientY; } else { const [a, b] = [...pts.values()]; d0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); z0 = S.zoom; } host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e); if (pts.size > 1) { const [a, b] = [...pts.values()]; S.zoom = clamp(z0 * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / (d0 || 1), .6, 3.5); return; } if (e.pointerId !== id) return; S.az -= (e.clientX - px) * .45; S.el = clamp(S.el + (e.clientY - py) * .35, -80, 80); px = e.clientX; py = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) host.addEventListener(n, e => { pts.delete(e.pointerId); id = pts.size ? [...pts.keys()][0] : null; if (id !== null) { const q = pts.get(id); px = q.clientX; py = q.clientY; } });
  host.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); S.zoom = clamp(S.zoom * Math.exp(-e.deltaY * .003), .6, 3.5); }, { passive: false });
}
const ICON = { play: '<path d="M7 4.5v15l13-7.5z"/>', pause: '<path d="M6 4.5h4.5v15H6zM13.5 4.5H18v15h-4.5z"/>', prev: '<path d="M15.5 5v14L6 12zM4 5h2v14H4z" transform="translate(1)"/>', next: '<path d="M8.5 5v14l9.5-7zM18 5h2v14h-2z" transform="translate(-1)"/>', loop: '<path d="M12 5a7 7 0 1 1-6.6 4.7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M13 1.2v7.6L7.6 5z"/>' };
const svg = n => `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- project page ---------- */
const len = tv => tv.proj.root ? tv.toy.box.d : tv.height(), cm = tv => Math.round(len(tv) / 10), way = tv => tv.proj.root ? 'long' : 'tall', hours = m => { const h = m.seam / 1000 / 1.5 + m.pieces * .06 + .4; return h < 1.3 ? 'about 1 hour' : `about ${Math.round(h)} hours`; };
let sizeKey = 'M';
function needList(tv) {
  const out = tv.mats.fabric.filter(f => f.slot !== 'white').map(f => `${slotName(tv, f.slot)}: ${f.w} × ${f.h} cm`); out.push(`Toy stuffing (polyester or wool): about ${tv.mats.stuffing} g`, 'Strong polyester sewing thread', tv.proj.face.some(f => f.kind !== 'felt') ? 'Embroidery thread: dark and white' : 'Embroidery thread: white', 'Needles: sharp no. 7, embroidery no. 7, and one long needle', 'Pins or clips, fabric scissors, ruler, a pen that washes out'); return out;
}
function openToy(id) {
  const P = PROJECTS.find(p => p.id === id), saved = store.get('size-' + id); sizeKey = saved && P.sizes[saved] ? saved : 'M'; loadToy(P); const v = $('#toy');
  $('#t-name').textContent = P.name; $('#t-blurb').textContent = P.blurb; S.az = S.el = 0; S.zoom = 1; S.t = 0; S.i = -1; S.stitch = null; S.play = !calm; S.loop = false; sync(); mount($('#stage'), 'toy'); renderOptions(P); tick(true); void v;
}
function loadToy(P) {
  if (S.tv) { work.remove(S.tv.group); S.tv.dispose(); } const tv = S.tv = new ToyView(P, sizeKey, store.get('col-' + P.id)); tv.sizeLabel = sizeKey; work.add(tv.group);
  const R = 420 * Math.max(.7, P.sizes[sizeKey]); void R; $('#ticks').innerHTML = tv.tl.steps.map((s, i) => `<button type="button" data-i="${i}" style="flex:${(s.t1 - s.t0).toFixed(1)}" aria-label="Step ${i + 1}: ${s.title}"><i></i></button>`).join('');
  $('#steps').innerHTML = tv.tl.steps.map((s, i) => `<li><button type="button" data-i="${i}"><b>${i + 1}</b><span>${s.title}</span></button></li>`).join('');
  $('#pages').innerHTML = ''; tv.pages.forEach((pg, i) => { const c = document.createElement('canvas'), k = 3; c.width = A4.w * k; c.height = A4.h * k; drawPatternPage(canvasPen(c.getContext('2d'), k), tv, pg, i); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Pattern page ${i + 1} of ${tv.pages.length}`); $('#pages').append(c); });
  const m = tv.mats; $('#need').innerHTML = needList(tv).map(s => { const [a, b] = s.split(/: (.+)/); return `<li>${b ? `<b>${a}</b> ${b}` : a}</li>`; }).join('');
  $('#facts').innerHTML = [[cm(tv) + ' cm', way(tv)], [m.pieces, 'fabric pieces'], [(m.seam / 1000).toFixed(1) + ' m', 'to sew'], [hours(m).replace('about ', '~ '), 'by hand, rough guess']].map(f => `<div><dt>${f[1]}</dt><dd>${f[0]}</dd></div>`).join(''); $('#pagecount').textContent = tv.pages.length === 1 ? 'One A4 sheet' : tv.pages.length + ' A4 sheets';
  markDone();
}
function renderOptions(P) {
  $('#sizes').innerHTML = Object.keys(P.sizes).map(k => `<label><input type="radio" name="size" id="size-${k}" value="${k}" ${k === sizeKey ? 'checked' : ''}><span><b>${k}</b>${Math.round(len(S.tv) / P.sizes[sizeKey] * P.sizes[k] / 10)} cm</span></label>`).join('');
  $('#colors').innerHTML = Object.keys(P.colors).filter(s => P.parts.some(p => p.fab === s || p.front === s || (p.panels || []).includes(s) || (s === 'main' && !p.fab)) || P.face.some(f => f.fab === s)).map(s => `<fieldset><legend>${{ main: 'Main colour', second: 'Second colour', accent: 'Third colour' }[s]}</legend>${SWATCH.map(([c, n]) => `<label title="${n}"><input type="radio" name="col-${s}" id="col-${s}-${n}" value="${c}" ${S.tv.colors[s].toLowerCase() === c ? 'checked' : ''} aria-label="${n}"><span style="background:${c}"></span></label>`).join('')}</fieldset>`).join('');
}
$('#sizes').addEventListener('change', e => { const P = S.tv.proj, i = S.i, f = (S.t - S.tv.tl.steps[i].t0); sizeKey = e.target.value; store.set('size-' + P.id, sizeKey); loadToy(P); S.i = -1; S.t = S.tv.tl.steps[i].t0 + f; tick(true); });
$('#colors').addEventListener('change', e => { const s = e.target.name.slice(4), P = S.tv.proj; S.tv.setColors({ [s]: e.target.value }); store.set('col-' + P.id, S.tv.colors); byId[P.id].setColors(S.tv.colors); heroKey = ''; const t = S.t; loadOnlyText(); S.t = t; const im = $(`.card[href="#${P.id}"] img`); if (im) im.src = portrait(byId[P.id], 640, 520); });
function loadOnlyText() { const tv = S.tv; $('#need').innerHTML = needList(tv).map(s => { const [a, b] = s.split(/: (.+)/); return `<li>${b ? `<b>${a}</b> ${b}` : a}</li>`; }).join(''); $$('#pages canvas').forEach((c, i) => drawPatternPage(canvasPen(c.getContext('2d'), 3), tv, tv.pages[i], i)); }

/* player state -> text */
function tick(force) {
  const tl = S.tv.tl; let i = tl.steps.findIndex(s => S.t < s.t1 - .01); if (i < 0) i = tl.steps.length - 1; const s = tl.steps[i];
  if (i !== S.i || force) {
    S.i = i; if (!force) { S.az *= .0; S.el *= 0; S.zoom = 1; } $('#s-n').textContent = `Step ${i + 1} of ${tl.steps.length}`; $('#s-title').textContent = s.title; $('#s-what').textContent = s.what; $('#s-list').innerHTML = s.list.map(x => `<li>${x}</li>`).join(''); $('#s-tool').textContent = s.tool || ''; $('#s-tool').hidden = !s.tool;
    const st = s.stitch && STITCHES[s.stitch]; $('#s-stitch').hidden = !st; if (st) { $('#s-stitch b').textContent = st.name; $('#s-stitch p').textContent = st.short; $('#s-stitch').dataset.id = s.stitch; }
    $$('#ticks button').forEach((b, k) => b.toggleAttribute('aria-current', k === i)); $$('#steps button').forEach((b, k) => { b.toggleAttribute('aria-current', k === i); if (k === i) { const o = $('#steps'); o.scrollTo({ left: b.offsetLeft - o.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); } }); markDone();
  }
  const ph = [...s.phases].reverse().find(p => S.t >= p.t) || s.phases[0]; if (S.ph !== ph || force) { S.ph = ph; const st = STITCHES[ph.stitch]; $('#caption').textContent = ph.cap; $('#badge').hidden = !st; if (st) { $('#badge').textContent = st.name; $('#badge').dataset.id = ph.stitch; } }
  $$('#ticks i').forEach((e, k) => { const q = tl.steps[k]; e.style.width = clamp((S.t - q.t0) / (q.t1 - q.t0)) * 100 + '%'; });
}
function sync() { $('#play').innerHTML = svg(S.play ? 'pause' : 'play'); $('#play').setAttribute('aria-label', S.play ? 'Pause' : 'Play'); $('#loop').setAttribute('aria-pressed', !!S.loop); $('#g-play').innerHTML = svg(S.play ? 'pause' : 'play'); $('#g-play').setAttribute('aria-label', S.play ? 'Pause' : 'Play'); }
function go(i) { const n = S.tv.tl.steps.length; i = clamp(i, 0, n - 1); closeStitch(); S.t = S.tv.tl.steps[i].t0 + .001; S.i = -1; S.az = S.el = 0; S.zoom = 1; if (!calm) S.play = true; sync(); tick(true); if (calm) S.t = S.tv.tl.steps[i].t1 - .5; }
$('#play').onclick = () => { if (S.t >= S.tv.tl.dur - .1) S.t = 0; S.play = !S.play; sync(); }; $('#prev').onclick = () => go(S.t - S.tv.tl.steps[S.i].t0 > 1.5 ? S.i : S.i - 1); $('#next').onclick = () => go(S.i + 1); $('#loop').onclick = () => { S.loop = !S.loop; sync(); };
$('#speed').onchange = e => S.speed = +e.target.value;
const pick = e => { const b = e.target.closest('[data-i]'); return b && +b.dataset.i; };
$('#steps').onclick = e => { const i = pick(e); if (i != null) go(i); };
{ const tk = $('#ticks'); const seek = e => { for (const b of $$('button', tk)) { const r = b.getBoundingClientRect(); if (e.clientX <= r.right || b === tk.lastChild) { const s = S.tv.tl.steps[+b.dataset.i]; S.t = clamp(lerp(s.t0, s.t1, clamp((e.clientX - r.left) / r.width)), 0, S.tv.tl.dur - .02); closeStitch(); tick(); return; } } };
  tk.addEventListener('pointerdown', e => { S.drag = true; tk.setPointerCapture(e.pointerId); seek(e); }); tk.addEventListener('pointermove', e => S.drag && seek(e)); for (const n of ['pointerup', 'pointercancel']) tk.addEventListener(n, () => S.drag = false); tk.addEventListener('keydown', e => { const i = pick(e); if (i != null && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(i); } }); }
addEventListener('keydown', e => { if ($('#toy').hidden || e.target.closest('input,select,button,a')) return; if (e.key === ' ') { e.preventDefault(); $('#play').click(); } if (e.key === 'ArrowRight') $('#next').click(); if (e.key === 'ArrowLeft') $('#prev').click(); });
function openStitch(id) { S.stitch = id; S.st = 0; S.az = S.el = 0; S.play = true; sync(); $('#stage').classList.add('close'); $('#caption').textContent = STITCHES[id].name + ', much enlarged'; $('#badge').hidden = true; $('#back').hidden = false; }
function closeStitch() { if (!S.stitch) return; S.stitch = null; S.az = S.el = 0; $('#stage').classList.remove('close'); $('#back').hidden = true; S.ph = null; tick(true); }
$('#badge').onclick = e => openStitch(e.currentTarget.dataset.id); $('#s-look').onclick = () => { openStitch($('#s-stitch').dataset.id); if (innerWidth < 900) $('#stage').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }; $('#back').onclick = closeStitch;
/* ticking off finished steps, remembered in this browser */
function markDone() { const d = store.get('done-' + S.tv.proj.id) || []; $$('#steps li').forEach((l, k) => l.classList.toggle('done', d.includes(S.tv.tl.steps[k].id))); const s = S.tv.tl.steps[S.i]; if (s) $('#s-done').checked = d.includes(s.id); }
$('#s-done').onchange = e => { const k = 'done-' + S.tv.proj.id, d = new Set(store.get(k) || []), id = S.tv.tl.steps[S.i].id; e.target.checked ? d.add(id) : d.delete(id); store.set(k, [...d]); markDone(); };

/* ---------- PDF ---------- */
const jpg = u => { const b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
async function makePDF(progress = () => {}) {
  const tv = S.tv, hold = S.t, shots = []; const keep = window.__hold; window.__hold = true; const w = 760, h = 570;
  for (const [i, s] of tv.tl.steps.entries()) { S.t = shotTime(s); const a = S.az, e = S.el, z = S.zoom; S.az = S.el = 0; S.zoom = 1; size(w, h, 1); renderToy(w / h); shots.push({ w, h, data: jpg(snap(work, w, h, 'image/jpeg', .86)) }); S.az = a; S.el = e; S.zoom = z; progress((i + 1) / (tv.tl.steps.length + 1)); await new Promise(r => setTimeout(r)); }
  S.t = hold; const t = byId[tv.proj.id]; const bg = shelf.background; shelf.background = C3('#f7b0c2'); const cover = { w: 900, h: 900, data: jpg(portrait(t, 900, 900, 'image/jpeg', .9)) }; shelf.background = bg; window.__hold = keep; W = 0;
  return makeBooklet(tv, shots, cover, { cm: cm(tv) + ' cm ' + way(tv), need: needList(tv) });
}
const shotTime = s => { const d = s.t1 - s.t0; return s.id === 'cut' ? s.t0 + 5 : s.id === 'done' ? s.t1 - .3 : s.id.endsWith('-sew') ? s.t0 + d * .86 : s.id.endsWith('-stuff') ? s.t0 + d * .5 : s.id.startsWith('on-') ? s.t1 - 1.2 : s.id === 'face' ? s.t1 - .1 : s.t0 + d * .36; };
$('#pdf').onclick = async e => {
  const b = e.currentTarget, m = $('#pdfmsg'); if (b.disabled) return; b.disabled = true; m.textContent = 'Drawing the pictures…';
  try { const data = await makePDF(p => m.textContent = `Drawing the pictures… ${Math.round(p * 100)} %`), name = `${S.tv.proj.name.replace(/[^\w ]/g, '')} ${sizeKey} pattern.pdf`, blob = new Blob([data], { type: 'application/pdf' });
    if (window.claude && claude.use) { const d = await claude.use('downloads'); if (!d) { m.textContent = 'This view does not allow saving files. Open the page in its own tab and try again.'; return; } await d.save({ filename: name, data: blob }); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
    m.textContent = 'Saved. Print the last ' + (S.tv.pages.length > 1 ? S.tv.pages.length + ' pages' : 'page') + ' at 100 %.';
  } catch (x) { m.textContent = 'The PDF was not saved. Press the button to try again.'; console.warn(x); } finally { b.disabled = false; }
};

/* ---------- stitch guide ---------- */
function showGuide(id) { S.guide = id; S.st = 0; S.az = S.el = 0; const s = STITCHES[id]; $$('#g-list button').forEach(b => b.toggleAttribute('aria-current', b.dataset.id === id)); $('#g-name').textContent = s.name; $('#g-short').textContent = s.short; $('#g-how').innerHTML = s.how.map(h => `<li>${h}</li>`).join(''); $('#g-spec').innerHTML = [['Used for', s.use], ['Stitch length', s.len], ['Needle', s.needle], ['Thread', s.thread], ['With a machine', s.machine]].map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join(''); }
$('#g-list').innerHTML = Object.entries(STITCHES).map(([k, s]) => `<button type="button" data-id="${k}">${s.name}</button>`).join(''); $('#g-list').onclick = e => { const b = e.target.closest('button'); if (b) { showGuide(b.dataset.id); S.play = true; sync(); } }; $('#g-play').onclick = () => { S.play = !S.play; sync(); };

/* ---------- home ---------- */
$('#cards').innerHTML = [...PROJECTS].sort((a, b) => a.level - b.level).map(p => { const t = byId[p.id]; return `<a class="card" href="#${p.id}" data-level="${p.level}"><figure><img alt="${p.name}, finished toy" width="640" height="520"></figure><div><h3>${p.name}</h3><p>${p.blurb}</p><p class="meta"><b>${LEVEL[p.level]}</b><span>${t.mats.pieces} pieces</span><span>${cm(t)} cm ${way(t)}</span></p></div></a>`; }).join('');
$('#filter').onchange = e => { const v = e.target.value; $$('.card').forEach(c => c.hidden = v !== '0' && c.dataset.level !== v); };
$('#stitchcards').innerHTML = Object.entries(STITCHES).map(([k, s]) => `<a href="#stitches" data-id="${k}"><img alt="" width="480" height="300"><b>${s.name}</b><span>${s.use}</span></a>`).join(''); $('#stitchcards').onclick = e => { const a = e.target.closest('a'); if (a) S.guide = a.dataset.id; };
const later = f => new Promise(r => setTimeout(() => { try { f(); } catch (e) { console.warn(e); } r(); }, 20));
async function pictures() {
  if (!renderer) return; for (const c of $$('.card')) await later(() => { $('img', c).src = portrait(byId[c.hash.slice(1)], 640, 520); });
  for (const a of $$('#stitchcards a')) await later(() => { const s = STITCHES[a.dataset.id]; stitchS.set(a.dataset.id); stitchS.evaluate(s.pull ? 6.9 : 7.6); aim(cam, 0, 0, 0, 100, 62, s.view === 'cut' ? -14 : -10, s.view === 'cut' ? 22 : 48, 1.6); $('img', a).src = snap(stitchS.scene, 480, 300, 'image/jpeg', .9); });
  const tv = new ToyView(PROJECTS.find(p => p.id === 'bear'), 'M'); await later(() => { if (S.tv) S.tv.group.visible = false; work.add(tv.group); const g = tv.tl.steps, at = [g[0].t0 + 4.6, g[1].t0 + 11.4, g[2].t0 + 7, g[g.length - 1].t1 - .4]; $$('#how img').forEach((im, i) => { const k = { t: S.t, tv: S.tv, az: S.az, el: S.el, z: S.zoom }; S.tv = tv; S.t = at[i]; S.az = S.el = 0; S.zoom = 1; size(560, 420, 1); renderToy(4 / 3); im.src = snap(work, 560, 420, 'image/jpeg', .9); Object.assign(S, { t: k.t, tv: k.tv, az: k.az, el: k.el, zoom: k.z }); }); work.remove(tv.group); tv.dispose(); if (S.tv) S.tv.group.visible = true; });
  S.dirty = true; heroKey = ''; window.__ready = true;
}
/* click a toy on the shelf */
{ const h = $('#hero-stage'), ray = new THREE.Raycaster(), hit = e => { const r = h.getBoundingClientRect(); aim(cam, 0, heroSpan[1] * (r.width / r.height < 1.35 ? .28 : .39), 0, heroSpan[0], heroSpan[1], 0, r.width / r.height < 1.35 ? 22 : 9, r.width / r.height); cam.updateMatrixWorld(); shelf.updateMatrixWorld(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); let b = null; for (const t of crowd) { t.views.forEach(v => v.sheets.forEach(s => s.g.computeBoundingSphere())); const x = ray.intersectObject(t.group, true)[0]; if (x && (!b || x.distance < b.d)) b = { d: x.distance, t }; } return b && b.t; }; let over = null;
  h.addEventListener('click', e => { const t = hit(e); if (t) location.hash = t.proj.id; }); if (matchMedia('(hover:hover)').matches) h.addEventListener('pointermove', e => { const t = hit(e); h.style.cursor = t ? 'pointer' : ''; $('#hero-tip').textContent = t ? t.proj.name : 'Click a toy to start'; if (t !== over) { over = t; if (t && !calm && !t.hop) t.hop = .001; } }); }

/* ---------- routing ---------- */
const titles = { '': 'Plysj, soft toys to sew' };
function route() {
  const h = location.hash.slice(1), P = PROJECTS.find(p => p.id === h), page = P ? 'toy' : h === 'stitches' ? 'guide' : 'home'; const was = ['home', 'toy', 'guide'].find(k => !$('#' + k).hidden); for (const k of ['home', 'toy', 'guide']) $('#' + k).hidden = k !== page;
  if (!renderer) return; closeStitch2(); if (P) openToy(h); else if (page === 'guide') { showGuide(S.guide || 'back'); S.play = true; sync(); mount($('#g-stage'), 'stitch'); } else { crowd.forEach(t => t.group.visible = true); heroKey = ''; mount($('#hero-stage'), 'hero'); }
  if (page !== 'home' || (was && was !== 'home')) { const el = page === 'home' && document.getElementById(h); el ? el.scrollIntoView() : scrollTo(0, 0); }
}
function closeStitch2() { S.stitch = null; $('#stage').classList.remove('close'); $('#back').hidden = true; }
for (const [k, n] of [['prev', 'prev'], ['next', 'next'], ['loop', 'loop']]) $('#' + k).innerHTML = svg(n); orbit($('#stage')); orbit($('#g-stage')); addEventListener('hashchange', route); route(); requestAnimationFrame(frame); pictures();
window.plysj = { sz: (w, h) => size(w, h, 1), S, draw, makePDF, renderToy, go, route, crowd, snap, work, shelf, stitchS, cam };
}
