/* projects.js: the toys. Numbers are millimetres at the largest size.
   To add a toy, add an entry here: pattern, PDF, 3D animation and shopping list follow by themselves.
   gore   H height, g radius control values from bottom to top, panels [back, right, front, left] fabric
   pillow L length, hw half-widths from base to tip, or pts for a free outline
   puff   R circle radius
   on = parent part, xy = spot seen from the front, at = [turn, lift] degrees, dir = which way it points */
const EYES = (on, x, y, r = 6) => [
  { id: 'eye', name: 'Eye', kind: 'felt', on, xy: [x, y], rx: r, ry: r * 1.12, fab: 'black', pair: true },
  { id: 'spark', name: 'Eye highlight', kind: 'felt', on, xy: [x + r * .28, y + r * .4], rx: r * .3, fab: 'white', pair: true, stitchOnly: true, same: true, lift: 1.4 }
];
const PROJECTS = [
{ id: 'heart', name: 'Hug heart', level: 1, tag: 'Your first cushion', blurb: 'Two pieces and one seam. It teaches the whole craft: sew inside out, turn, stuff, close.',
  colors: { main: '#e5463c', second: '#f3a7b5' }, slots: { main: 'Heart fleece', black: 'Black felt', white: 'White thread', pink: 'Pink felt' }, sizes: { S: .62, M: .8, L: 1 }, dist: 1, up: [0, 1, 0],
  parts: [{ id: 'body', name: 'Heart', kind: 'pillow', T: 40, c: [0, 88], open: [.1, .27],
    pts: [[0, 0], [38, 34], [72, 76], [84, 116], [70, 150], [38, 160], [10, 146], [0, 128], [-10, 146], [-38, 160], [-70, 150], [-84, 116], [-72, 76], [-38, 34], [0, 0]] }],
  face: [...EYES('body', 25, 96, 6.5), { id: 'cheek', name: 'Cheek', kind: 'felt', on: 'body', xy: [43, 80], rx: 9, ry: 6.5, fab: 'pink', pair: true },
    { id: 'smile', name: 'Smile', kind: 'thread', on: 'body', xy: [0, 82], path: [[-11, 3], [-6, -4], [0, -6.5], [6, -4], [11, 3]] }] },

{ id: 'whale', name: 'Fjord whale', level: 2, tag: 'Few parts, big result', blurb: 'One round body with a white belly, two flippers and a tail. The best second project.',
  colors: { main: '#3d86c6', second: '#ffffff' }, slots: { main: 'Blue fleece', second: 'White fleece', black: 'Black felt', white: 'White thread', pink: 'Pink felt' }, sizes: { S: .7, M: .85, L: 1 }, up: [0, 0, -1], root: { y: [0, 0, 1], z: [0, -1, 0] }, yaw: -52,
  parts: [{ id: 'body', name: 'Body panel', kind: 'gore', H: 196, g: [26, 30, 52, 66, 62, 56], panels: ['main', 'main', 'second', 'main'] },
    { id: 'flipper', name: 'Flipper', kind: 'pillow', L: 62, hw: [14, 18, 18, 13], bend: 8, T: 7, pair: true, on: 'body', at: [66, 2], dir: [.86, -.34, .28], z: [-.2, 0, -1] },
    { id: 'tail', name: 'Tail', kind: 'pillow', T: 9, c: [0, 26], pts: [[13, 0], [16, 16], [36, 26], [64, 46], [58, 60], [30, 56], [0, 42], [-30, 56], [-58, 60], [-64, 46], [-36, 26], [-16, 16], [-13, 0]], on: 'body', pos: [0, 11, 0], dir: [0, -1, -.22], z: [0, 0, -1] }],
  face: [{ id: 'eye', name: 'Eye', kind: 'felt', on: 'body', at: [100, 43], rx: 5.6, ry: 6.4, fab: 'black', pair: true },
    { id: 'spark', name: 'Eye highlight', kind: 'felt', on: 'body', at: [102.6, 44.6], rx: 1.8, fab: 'white', pair: true, stitchOnly: true, lift: 1.4 },
    { id: 'cheek', name: 'Cheek', kind: 'felt', on: 'body', at: [80, 41], rx: 7, ry: 5, fab: 'pink', pair: true },
    { id: 'smile', name: 'Smile', kind: 'thread', on: 'body', at: [78, 58], path: [[-9, 3], [-4, -2], [1, -3.4], [6, -2], [10, 2]], pair: true }] },

{ id: 'penguin', name: 'Pocket penguin', level: 2, tag: 'No separate head', blurb: 'Body and head are one egg shape, so there is no neck to sew. Wings, feet and beak go on last.',
  colors: { main: '#33406b', second: '#ffffff', accent: '#f39a2d' }, slots: { main: 'Navy fleece', second: 'White fleece', accent: 'Orange fleece', black: 'Black felt', white: 'White thread', pink: 'Pink felt' }, sizes: { S: .7, M: .85, L: 1 },
  parts: [{ id: 'body', name: 'Body panel', kind: 'gore', H: 182, g: [61, 69, 67, 61, 57, 49], panels: ['main', 'main', 'second', 'main'] },
    { id: 'wing', name: 'Wing', kind: 'pillow', L: 88, hw: [14, 23, 23, 15], bend: 8, T: 8, pair: true, on: 'body', at: [90, 27], sink: 15, dir: [.58, -.81, .05], z: [1, .6, 0] },
    { id: 'foot', name: 'Foot', kind: 'pillow', L: 50, hw: [15, 20, 24, 23], T: 9, pair: true, fab: 'accent', on: 'body', at: [30, -70], dir: [.32, -.02, 1], z: [0, 1, 0], sink: 10 },
    { id: 'beak', name: 'Beak', kind: 'pillow', L: 24, hw: [14, 13, 9, 6], T: 7, fab: 'accent', on: 'body', xy: [0, 126], dir: [0, -.12, 1], z: [0, 1, 0], sink: 3 }],
  face: [...EYES('body', 23, 140, 6), { id: 'cheek', name: 'Cheek', kind: 'felt', on: 'body', xy: [31, 122], rx: 7, ry: 5, fab: 'pink', pair: true }] },

{ id: 'bunny', name: 'Clover bunny', level: 3, tag: 'Floppy two-colour ears', blurb: 'Long ears with a pink inside, and a round tail made from one gathered circle.',
  colors: { main: '#e9ddcf', second: '#f39bb0', accent: '#ffffff' }, slots: { main: 'Oat fleece', second: 'Pink fleece', accent: 'White fleece', black: 'Black felt', white: 'White thread', pink: 'Pink felt' }, sizes: { S: .7, M: .85, L: 1 },
  parts: [{ id: 'body', name: 'Body panel', kind: 'gore', H: 132, g: [50, 58, 54, 46, 40] },
    { id: 'head', name: 'Head panel', kind: 'gore', H: 106, g: [50, 60, 60, 54, 46], on: 'body', pos: [0, 118, 4] },
    { id: 'ear', name: 'Ear', kind: 'pillow', L: 122, hw: [14, 21, 24, 18], bend: 10, T: 8, pair: true, front: 'second', on: 'head', at: [90, 62], dir: [.3, 1, -.06], z: [-.1, 0, 1] },
    { id: 'arm', name: 'Arm', kind: 'pillow', L: 78, hw: [14, 16, 17, 16], bend: 6, slant: 28, T: 13, pair: true, on: 'body', at: [78, 27], sink: 9, dir: [.8, -.48, .38], z: [0, .5, 1] },
    { id: 'leg', name: 'Leg', kind: 'pillow', L: 80, hw: [18, 21, 24, 24], T: 16, pair: true, on: 'body', at: [40, -49], dir: [.42, -.1, 1], z: [0, 1, 0], sink: 12 },
    { id: 'tail', name: 'Tail', kind: 'puff', R: 46, th: 2.35, fab: 'accent', on: 'body', at: [180, -24], sink: 5 },
    { id: 'muzzle', name: 'Muzzle', kind: 'puff', R: 31, sc: [1.3, .75, .95], fab: 'accent', on: 'head', xy: [0, 42], sink: 8 }],
  face: [...EYES('head', 24, 60, 6), { id: 'cheek', name: 'Cheek', kind: 'felt', on: 'head', xy: [36, 44], rx: 7, ry: 5, fab: 'pink', pair: true },
    { id: 'nose', name: 'Nose', kind: 'satin', on: 'muzzle', at: [0, 62], rx: 5, ry: 3.4, color: '#e0677f' },
    { id: 'smile', name: 'Mouth', kind: 'thread', on: 'muzzle', at: [180, 82], path: [[-7, -1], [-4, -4], [0, -1], [4, -4], [7, -1]] }] },

{ id: 'dragon', name: 'Fern the dragon', level: 3, tag: 'Our own little monster', blurb: 'A sitting dragon with wings, horns and a tail. All the techniques in one creature.',
  colors: { main: '#5fae9b', second: '#ffedbd', accent: '#ff8f6b' }, slots: { main: 'Sage fleece', second: 'Butter fleece', accent: 'Coral fleece', black: 'Black felt', white: 'White thread', pink: 'Pink felt' }, sizes: { S: .7, M: .85, L: 1 },
  parts: [{ id: 'body', name: 'Body panel', kind: 'gore', H: 138, g: [54, 62, 58, 48, 42], panels: ['main', 'main', 'second', 'main'] },
    { id: 'head', name: 'Head panel', kind: 'gore', H: 104, g: [48, 60, 64, 58, 50], on: 'body', pos: [0, 123, 5] },
    { id: 'snout', name: 'Snout', kind: 'puff', R: 44, sc: [1.35, .85, .9], on: 'head', xy: [0, 38], sink: 8 },
    { id: 'horn', name: 'Horn', kind: 'pillow', L: 40, hw: [11, 11, 9, 6], bend: 7, T: 7, pair: true, fab: 'second', on: 'head', at: [90, 56], dir: [.42, 1, 0], sink: 4 },
    { id: 'wing', name: 'Wing', kind: 'pillow', T: 7, c: [-3, 36], pts: [[10, 0], [20, 22], [40, 44], [30, 56], [26, 74], [6, 68], [-10, 84], [-22, 60], [-20, 30], [-10, 0]], pair: true, fab: 'accent', on: 'body', at: [138, 26], dir: [.82, .52, -.42], z: [.3, 0, 1] },
    { id: 'arm', name: 'Arm', kind: 'pillow', L: 60, hw: [13, 15, 16, 15], bend: 5, slant: 18, T: 12, pair: true, on: 'body', at: [72, 26], sink: 10, dir: [.76, -.36, .56], z: [0, .6, 1] },
    { id: 'leg', name: 'Leg', kind: 'pillow', L: 66, hw: [19, 22, 25, 25], T: 16, pair: true, on: 'body', at: [42, -51], dir: [.45, -.08, 1], z: [0, 1, 0], sink: 12 },
    { id: 'tail', name: 'Tail', kind: 'pillow', L: 104, hw: [24, 22, 16, 9], bend: 26, T: 15, on: 'body', at: [180, -53], dir: [.25, -.03, -1], z: [0, 1, 0], sink: 12 }],
  face: [...EYES('head', 26, 60, 6.5), { id: 'cheek', name: 'Cheek', kind: 'felt', on: 'head', xy: [42, 44], rx: 7, ry: 5, fab: 'pink', pair: true },
    { id: 'nostril', name: 'Nostril', kind: 'satin', on: 'snout', at: [48, 52], rx: 1.8, ry: 2.3, color: '#1f4a40', pair: true },
    { id: 'smile', name: 'Mouth', kind: 'thread', on: 'snout', at: [180, 84], path: [[-15, 1], [-8, -4], [0, -6], [8, -4], [15, 1]] }] },

{ id: 'bear', name: 'Classic teddy bear', level: 3, tag: 'The one everybody wants', blurb: 'A sitting teddy with a round muzzle and an embroidered nose. Take it part by part.',
  colors: { main: '#b9763c', second: '#f4deb9' }, slots: { main: 'Brown fleece', second: 'Cream fleece', black: 'Black felt', white: 'White thread' }, sizes: { S: .7, M: .85, L: 1 },
  parts: [{ id: 'body', name: 'Body panel', kind: 'gore', H: 150, g: [58, 66, 62, 52, 46] },
    { id: 'head', name: 'Head panel', kind: 'gore', H: 112, g: [54, 64, 66, 60, 52], on: 'body', pos: [0, 133, 5] },
    { id: 'muzzle', name: 'Muzzle', kind: 'puff', R: 46, sc: [1.15, .9, .92], fab: 'second', on: 'head', xy: [0, 41], sink: 8 },
    { id: 'ear', name: 'Ear', kind: 'pillow', L: 38, hw: [20, 24, 25, 24], T: 7, pair: true, front: 'second', on: 'head', at: [90, 47], sink: 5 },
    { id: 'arm', name: 'Arm', kind: 'pillow', L: 96, hw: [17, 19, 21, 21], bend: 8, slant: 34, T: 16, pair: true, on: 'body', at: [78, 27], sink: 9, dir: [.82, -.48, .34], z: [0, .5, 1] },
    { id: 'leg', name: 'Leg', kind: 'pillow', L: 88, hw: [21, 24, 28, 28], T: 19, pair: true, on: 'body', at: [40, -49], dir: [.45, -.08, 1], z: [0, 1, 0], sink: 13 }],
  face: [{ id: 'belly', name: 'Belly patch', kind: 'felt', on: 'body', xy: [0, 72], rx: 32, ry: 38, fab: 'second', lift: .9 }, ...EYES('head', 25, 65, 6),
    { id: 'nose', name: 'Nose', kind: 'satin', on: 'muzzle', at: [0, 58], rx: 8, ry: 5.4, color: '#2a1a16' },
    { id: 'smile', name: 'Mouth', kind: 'thread', on: 'muzzle', at: [180, 82], path: [[-10, -1], [-5, -5], [0, -1], [5, -5], [10, -1]] }] }
];
if (typeof module !== 'undefined') module.exports = { PROJECTS };
