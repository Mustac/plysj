/* pdf.js: the A4 pattern. One drawing routine, two pens: screen canvas and true-size vector PDF. */
const MM = 72 / 25.4;
function canvasPen(g, k) {             // k = pixels per mm
  g.fillStyle = '#fff'; g.fillRect(0, 0, A4.w * k, A4.h * k); g.lineJoin = g.lineCap = 'round';
  return {
    line(p, { w = .4, dash, color = '#2b1027', fill, close } = {}) { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0] * k, q[1] * k)); if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.setLineDash((dash || []).map(d => d * k)); g.lineWidth = w * k; g.strokeStyle = color; g.stroke(); } },
    text(s, x, y, { size = 3.5, bold, align = 'left', color = '#2b1027', turn } = {}) { g.save(); g.translate(x * k, y * k); if (turn) g.rotate(-Math.PI / 2); g.font = `${bold ? 700 : 400} ${size * k}px Helvetica, Arial, sans-serif`; g.fillStyle = color; g.textAlign = align; g.fillText(s, 0, 0); g.restore(); },
    image() {}
  };
}
const slotName = (tv, s) => ({ main: 1, second: 1, accent: 1 }[s] && tv.colors[s].toLowerCase() !== tv.proj.colors[s].toLowerCase() ? { main: 'Main fleece', second: 'Second fleece', accent: 'Third fleece' }[s] : tv.proj.slots[s]);
function wrap(s, max, size, bold) { const out = ['']; for (const w of s.split(' ')) { const t = (out[out.length - 1] + ' ' + w).trim(); if (textW(t, size, bold) > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = t; } return out; }

function drawPatternPage(pen, tv, pg, i) {
  const n = tv.pages.length, S = tv.sizeLabel || '';
  pen.text(`${tv.proj.name}${S ? '  ·  size ' + S : ''}`, 10, 12, { size: 4.4, bold: true }); pen.text(`Pattern page ${i + 1} of ${n}  ·  print at 100 %`, 200, 12, { size: 3.2, align: 'right' });
  for (const it of pg.items) {
    const p = it.piece, m = q => it.map(q), W = Math.min(it.w, it.h);
    pen.line(p.cut.map(m), { w: .55, close: true });
    if (p.sew) pen.line(p.sew.map(m), { w: .3, dash: [2, 1.4], close: true, color: '#e5391f' });
    if (p.gather) pen.line(p.gather.map(m), { w: .3, dash: [2, 2], close: true, color: '#e5391f' });
    if (p.opening) { pen.line(p.opening.map(m), { w: 1.5, color: '#ffffff' }); pen.line(p.opening.map(m), { w: .5, dash: [.6, 1.2], color: '#e5391f' }); for (const e of [p.opening[0], p.opening[p.opening.length - 1]]) { const c = m(e); pen.line([[c[0] - 1.6, c[1] - 1.6], [c[0] + 1.6, c[1] + 1.6]], { w: .5, color: '#e5391f' }); pen.line([[c[0] - 1.6, c[1] + 1.6], [c[0] + 1.6, c[1] - 1.6]], { w: .5, color: '#e5391f' }); } }
    for (const nt of p.notches) { const q = nt.p, d = nt.n, a = m([q[0] + d[0] * SA, q[1] + d[1] * SA]), b = m([q[0] + d[0] * (SA - 4.5) - d[1] * 0, q[1] + d[1] * (SA - 4.5)]), t = [-(b[1] - a[1]) * .45, (b[0] - a[0]) * .45]; pen.line([[a[0] + t[0], a[1] + t[1]], b, [a[0] - t[0], a[1] - t[1]]], { w: .3, fill: '#2b1027', close: true }); }
    if (p.def.slant) { const k = tv.toy.parts.find(q => q.def === p.def).geo, a = k.curve[0], b = k.curve[k.curve.length - 1], q = a[1] < b[1] ? a : b, t = m([lerp(q[0], k.c[0], .3), lerp(q[1], k.c[1], .3)]); pen.text('top', t[0], t[1] + 1, { size: 2.9, bold: true, align: 'center', color: '#c22c14' }); }
    // label
    const c = m(p.kind === 'pillow' ? tv.toy.parts.find(q => q.def === p.def).geo.c : p.kind === 'gore' ? [0, (it.b[1] + it.b[3]) / 2] : [0, 0]);
    const cut = p.cuts.map(q => `${q.n} × ${slotName(tv, q.slot)}`);
    if (W < 22) { // tiny: number inside, words beside
      pen.text(p.letter, c[0], c[1] + 1.2, { size: 3.4, bold: true, align: 'center' });
      (pg.notes = pg.notes || {})[p.letter] = `${p.letter}  ${p.name}: ${cut.join(' + ')}${p.kind === 'felt' ? ', no seam allowance' : ''}`; continue;
    }
    const lines = [[p.letter, 7, 1], [p.name, 3.8, 1], ...cut.map(s => [s, 3.2, 0])]; if (p.mirrored) lines.push(['half of them mirrored', 2.7, 0]); if (p.kind === 'puff') lines.push(['gather on the dashed line', 2.6, 0]); if (p.kind === 'felt') lines.push(['no seam allowance', 2.7, 0]);
    const room = it.rot && p.kind === 'gore' ? 60 : W - 2 * SA - (p.kind === 'pillow' ? 9 : 2), long = Math.max(...lines.map(l => textW(l[0], l[1], l[2]))), k = Math.min(1, room / long), h = lines.reduce((s, l) => s + l[1] * 1.25 * k, 0); let y = c[1] - h / 2 + (p.kind === 'gore' ? -4 : 0);
    for (const l of lines) { y += l[1] * 1.05 * k; pen.text(l[0], c[0], y, { size: l[1] * k, bold: l[2], align: 'center' }); y += l[1] * .2 * k; }
    if (p.kind === 'gore') { const a = m([0, it.b[1] + (it.b[3] - it.b[1]) * .8]), b = m([0, it.b[1] + (it.b[3] - it.b[1]) * .7]), d = V.norm([b[0] - a[0], b[1] - a[1], 0]), q = [-d[1], d[0]]; pen.line([a, b], { w: .4 }); pen.line([[b[0] - d[0] * 3 + q[0] * 1.6, b[1] - d[1] * 3 + q[1] * 1.6], b, [b[0] - d[0] * 3 - q[0] * 1.6, b[1] - d[1] * 3 - q[1] * 1.6]], { w: .4 }); const o = m([0, tv.toy.parts.find(z => z.def === p.def).geo.gap * .5]); if (W > 60) pen.text(`one seam: leave ${Math.round(tv.toy.parts.find(z => z.def === p.def).geo.gap / 10)} cm open`, o[0], o[1] + (it.rot ? 0 : 6), { size: 2.6, align: 'center', color: '#c22c14', turn: it.rot }); }
  }
  if (pg.notes) pen.text(Object.values(pg.notes).join('     '), 10, 17, { size: 2.8 });
  // a ruler on every page
  pen.line([[10, 291], [60, 291]], { w: .4 }); for (let c = 0; c <= 5; c++) pen.line([[10 + c * 10, 291], [10 + c * 10, c % 5 ? 289.4 : 288]], { w: .4 }); pen.text('This line must measure exactly 5 cm', 63, 291.6, { size: 2.9 });
  pen.text('solid = cut    red dashed = sew    dotted between crosses = leave open', 200, 291.6, { size: 2.7, align: 'right' });
}

/* ---------- PDF writer ---------- */
const HW = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number);
const textW = (s, size, bold) => [...s].reduce((w, c) => w + (HW[c.charCodeAt(0) - 32] || 556), 0) / 1000 * size * (bold ? 1.07 : 1);
class PDF {
  constructor() { this.obj = []; this.pages = []; this.imgs = []; }
  add(o) { this.obj.push(o); return this.obj.length; }
  page() {
    const c = [], f = x => (x).toFixed(3), X = x => f(x * MM), Y = y => f((A4.h - y) * MM), rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' '), pg = { c, im: [] }; this.pages.push(pg);
    const esc = s => [...s].map(ch => { const m = { '–': '\\226', '“': '\\223', '”': '\\224', '’': '\\222' }[ch]; if (m) return m; const k = ch.charCodeAt(0); return k > 126 ? '\\' + (k > 255 ? 63 : k).toString(8).padStart(3, '0') : '()\\'.includes(ch) ? '\\' + ch : ch; }).join('');
    return {
      line: (p, { w = .4, dash, color = '#2b1027', fill, close } = {}) => { c.push('q 1 J 1 j'); if (w) c.push(`${f(w * MM)} w ${rgb(color)} RG [${(dash || []).map(d => f(d * MM)).join(' ')}] 0 d`); if (fill) c.push(rgb(fill) + ' rg'); c.push(p.map((q, i) => `${X(q[0])} ${Y(q[1])} ${i ? 'l' : 'm'}`).join(' ') + (close ? ' h' : '')); c.push(fill ? (w ? 'B' : 'f') : 'S', 'Q'); },
      text: (s, x, y, { size = 3.5, bold, align = 'left', color = '#2b1027', turn } = {}) => { const wd = textW(s, size, bold), o = align === 'center' ? wd / 2 : align === 'right' ? wd : 0; c.push(`BT /F${bold ? 2 : 1} ${f(size * MM)} Tf ${rgb(color)} rg ` + (turn ? `0 1 -1 0 ${X(x)} ${Y(y + o)} Tm` : `1 0 0 1 ${X(x - o)} ${Y(y)} Tm`) + ` (${esc(s)}) Tj ET`); },
      rect: (x, y, w, h, color) => c.push(`q ${rgb(color)} rg ${X(x)} ${Y(y + h)} ${f(w * MM)} ${f(h * MM)} re f Q`),
      image: (jpg, x, y, w, h) => { const id = this.imgs.push(jpg); pg.im.push(id); c.push(`q ${f(w * MM)} 0 0 ${f(h * MM)} ${X(x)} ${Y(y + h)} cm /I${id} Do Q`); }
    };
  }
  bytes() {
    const enc = new TextEncoder(), out = []; let len = 0; const off = [], put = b => { if (typeof b === 'string') b = enc.encode(b); out.push(b); len += b.length; };
    const objs = [], add = o => objs.push(o); add('<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>'); add(null); add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'); add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
    const im0 = objs.length; for (const j of this.imgs) add({ head: `<</Type/XObject/Subtype/Image/Width ${j.w}/Height ${j.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.data.length}>>`, data: j.data });
    const kids = []; for (const p of this.pages) { const s = enc.encode(p.c.join('\n')); add({ head: `<</Length ${s.length}>>`, data: s }); const cid = objs.length; add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${(210 * MM).toFixed(3)} ${(297 * MM).toFixed(3)}]/Contents ${cid} 0 R/Resources<</Font<</F1 3 0 R/F2 4 0 R>>/XObject<<${p.im.map(i => `/I${i} ${im0 + i} 0 R`).join('')}>>>>>>`); kids.push(objs.length + ' 0 R'); }
    objs[1] = `<</Type/Pages/Count ${kids.length}/Kids[${kids.join(' ')}]>>`;
    put('%PDF-1.4\n%\u00e2\u00e3\n'); objs.forEach((o, i) => { off.push(len); put(`${i + 1} 0 obj\n`); if (typeof o === 'string') put(o); else { put(o.head + '\nstream\n'); put(o.data); put('\nendstream'); } put('\nendobj\n'); });
    const x = len; put(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    const all = new Uint8Array(len); let k = 0; for (const b of out) { all.set(b, k); k += b.length; } return all;
  }
}
/* booklet: cover with shopping list, pictures of every step, then the true-size pattern pages */
function makeBooklet(tv, shots, cover, info) {
  const pdf = new PDF(), P = tv.proj, ink = '#3b1235'; let p = pdf.page();
  p.rect(0, 0, 210, 128, '#f7b0c2'); if (cover) p.image(cover, 55, 26, 100, 100); p.text(P.name, 14, 22, { size: 11, bold: true, color: ink }); p.text(`Size ${tv.sizeLabel}  ·  ${info.cm}  ·  ${tv.mats.pieces} fabric pieces`, 196, 21, { size: 4, align: 'right', color: ink });
  let y = 142; p.text('Before you print', 14, y, { size: 5.4, bold: true }); y += 7; for (const s of [`Print the pattern pages (the last ${tv.pages.length}) on A4 at 100 %, “actual size”. Never “fit to page”.`, 'Measure the line at the bottom of a pattern page. It must be exactly 5 cm.', 'Every piece fits on one sheet, so there is nothing to tape together.']) { p.text('–', 14, y, { size: 3.8 }); p.text(s, 19, y, { size: 3.8 }); y += 6; }
  y += 6; const y0 = y; p.text('You need', 14, y, { size: 5.4, bold: true }); y += 7; for (const s of info.need) for (const [i, l] of wrap(s, 84, 3.7).entries()) { if (!i) p.text('–', 14, y, { size: 3.7 }); p.text(l, 19, y, { size: 3.7 }); y += 5.4; }
  y = y0; p.text('Pieces', 112, y, { size: 5.4, bold: true }); y += 7; for (const q of tv.pieces) { p.text(q.letter, 112, y, { size: 3.8, bold: true }); p.text(`${q.name}: ${q.cuts.map(c => c.n + ' × ' + slotName(tv, c.slot)).join(', ')}`, 119, y, { size: 3.6 }); y += 5.6; }
  p.text('For your own use and gifts. Toys for children under 3: felt and embroidery only, no small parts.', 14, 288, { size: 3.1 });
  const steps = tv.tl.steps; let row = 0; steps.forEach((s, i) => {
    const text = wrap(s.what, 100, 3.7), items = s.list.flatMap(l => wrap(l, 95, 3.5).map((t, k) => [k ? '' : '–', t])), tool = s.tool ? wrap(s.tool, 100, 3.4) : [], st = s.stitch ? 5.5 : 0, h = Math.max(62, 14 + text.length * 5 + items.length * 4.8 + tool.length * 4.8 + st + 8);
    if (!row || row + h > 284) { p = pdf.page(); row = 16; }
    p.rect(14, row, 76, 57, '#f9cdd6'); if (shots[i]) p.image(shots[i], 14, row, 76, 57); let yy = row + 5; p.text(`${i + 1}  ${s.title}`, 96, yy, { size: 5, bold: true, color: ink }); yy += 7; for (const l of text) { p.text(l, 96, yy, { size: 3.7 }); yy += 5; } yy += 1; for (const [d, l] of items) { p.text(d, 96, yy, { size: 3.5 }); p.text(l, 101, yy, { size: 3.5 }); yy += 4.8; } if (s.stitch) { yy += .8; p.text('Stitch: ' + STITCHES[s.stitch].name, 96, yy, { size: 3.6, bold: true, color: '#c22c14' }); yy += 4.8; } for (const l of tool) { p.text(l, 96, yy, { size: 3.4, color: '#6b4a64' }); yy += 4.8; } row += h;
  });
  tv.pages.forEach((pg, i) => drawPatternPage(pdf.page(), tv, pg, i));
  return pdf.bytes();
}
