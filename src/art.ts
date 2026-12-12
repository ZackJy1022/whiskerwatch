// Garden, creature and weapon illustrations in logical world units.
type Brush = CanvasRenderingContext2D;
import type {Cat as CatKind} from './rules';
type RatKind = 'nibbler' | 'skitter' | 'slinger' | 'guard' | 'bellcap' | 'regent';
type Island = { x: number; y: number; r: number };
const tau = Math.PI * 2;
const ink = '#253238';
const warmInk = '#493c35';

function oval(c: Brush, x: number, y: number, rx: number, ry: number, fill: string, rotation = 0, stroke?: string, width = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rotation, 0, tau);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
}

function shape(c: Brush, path: string, fill?: string, stroke?: string, width = 1) {
  const p = vector(path);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
}

const paths = new Map<string, Path2D>();
function vector(data: string) {
  let path = paths.get(data);
  if (!path) { path = new Path2D(data); paths.set(data, path); }
  return path;
}

function line(c: Brush, x1: number, y1: number, x2: number, y2: number, color: string, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

function sheet(width: number, height: number) {
  const el = document.createElement('canvas');
  el.width = Math.ceil(width);
  el.height = Math.ceil(height);
  return el;
}

function random(seed: number) {
  let n = seed | 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0;
    return (n >>> 0) / 4294967296;
  };
}

function star(c: Brush, x: number, y: number, radius: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(radius, radius);
  shape(c, 'M0 -1 Q.13 -.18 .82 0 Q.15 .12 0 1 Q-.15 .13 -.82 0 Q-.13 -.16 0 -1Z', color);
  c.restore();
}

const fur = {
  ember: { coat: '#e8904f', light: '#ffc58a', shadow: '#b66036', chin: '#ffdfae', cloak: '#665d88', shade: '#403c60', eye: '#528976' },
  mochi: { coat: '#e8e2d2', light: '#fff7e2', shadow: '#a9b6b0', chin: '#fff6e5', cloak: '#78916a', shade: '#435f55', eye: '#749c92' },
  pepper: { coat: '#49505c', light: '#6d727d', shadow: '#343d49', chin: '#838692', cloak: '#cb7953', shade: '#885446', eye: '#e6ba67' },
  lyra: { coat: '#c7c5ce', light: '#e3dfdb', shadow: '#525b74', chin: '#f0e7dc', cloak: '#374777', shade: '#252e54', eye: '#8edcff' },
  clover: { coat: '#ffebc9', light: '#fff8e6', shadow: '#503c36', chin: '#fff7e3', cloak: '#659342', shade: '#365d36', eye: '#b9dd58' },
  briar: { coat: '#a4a1a3', light: '#dbd1c5', shadow: '#413e48', chin: '#e9daca', cloak: '#a45c36', shade: '#623627', eye: '#ffbd43' },
};

/** angle is aim in radians, phase is elapsed seconds, stride and attackPulse are 0..1. */
export function drawCat(c: Brush, cat: CatKind, x: number, y: number, angle: number, phase: number, stride: number, attackPulse: number) {
  const p = fur[cat];
  const walk = Math.sin(phase * 14) * Math.max(0, Math.min(1, stride));
  const facing = Math.cos(angle) < 0 ? -1 : 1;
  c.save();
  c.translate(x, y);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  oval(c, 0, 9, 16, 5.1, 'rgba(9,20,26,.36)');
  c.scale(facing, 1);
  c.translate(0, -Math.abs(walk) * 1.5 + Math.sin(phase * 3) * .35);

  // The tabby's striped tail and embroidered cape sit behind its haunches.
  c.save();
  c.translate(-8, 4);
  c.rotate(Math.sin(phase * 4) * .10);
  const tail = 'M0 2 C-10 7 -17 4 -16 -4 C-15 -11 -19 -12 -20 -8';
  shape(c, tail, undefined, ink, 6.8);
  shape(c, tail, undefined, p.coat, 4.7);
  if (cat === 'ember' || cat === 'briar' || cat === 'clover') {
    line(c, -16, 2, -12.8, 1, p.shadow, 2.6);
    line(c, -18.3, -6.6, -15, -6.2, p.shadow, 2.4);
  }
  c.restore();
  oval(c, -3, 2, 10.8, 10, p.coat, 0, ink, 1.25);
  oval(c, -7.5, 10 + walk * 1.5, 5.4, 3, p.light, -.12, ink, 1.2);
  oval(c, 5, 10 - walk * 1.5, 5.5, 3.1, p.chin, .04, ink, 1.2);
  shape(c, 'M-10 -7 Q-4 -5 6 -8 Q5 -1 9 5 Q4 9 -1 8 L-4 10 L-5 7 Q-11 9 -15 5 Q-11 0 -10 -7Z', p.cloak, ink, 1.1);
  shape(c, 'M-12 4 Q-5 9 -2 4 Q3 6 7 3', undefined, '#dab980', .75);
  shape(c, 'M-7 -5 Q-11 2 -10 5 M-4 -4 Q-5 2 -4 5', undefined, p.shade, 1);
  if (cat === 'lyra') {
    shape(c, 'M-12 4 L-8 1 L-5 4 L-2 2', undefined, '#bc994e', .65);
    star(c, -8, 1, 1.7, '#f8d986');
    star(c, -5, 4, 1.2, '#f8d986');
  }

  // Slightly three-quarter head with inset ear fur, cheek tufts and whiskers.
  shape(c, 'M-13 -14 Q-14 -18 -13 -27 Q-7 -26 -4 -21 Q0 -23 6 -21 Q10 -26 15 -26 L14 -15 Q17 -12 16 -8 L18 -7 L14 -5 Q10 -1 2 0 Q-6 1 -10 -3 L-15 -4 L-13 -6 L-17 -8 L-14 -10Z', p.coat, ink, 1.45);
  shape(c, 'M-12 -25 Q-9 -24 -6 -21 L-11 -18Z M9 -21 L13 -24 L12 -18Z', '#d49b91');
  shape(c, 'M-10 -17 Q-7 -20 -3 -20 M7 -20 L10 -21', undefined, p.light, 1.7);
  shape(c, 'M-13 -9 Q-8 -6 -4 -7 Q0 -11 3 -8 Q6 -9 9 -7 L14 -9 Q14 -5 10 -4 Q5 -.8 -.5 -1.7 Q-8 -1 -13 -9Z', p.chin);
  if (cat === 'clover') {
    shape(c, 'M-13 -16L-13 -26L-5 -20Q0 -23 2 -19L-3 -14L-8 -9L-14 -10Z M7 -21L14 -25L14 -17L10 -15Z', p.shadow);
    shape(c, 'M-14 -12Q-7 -21 -2 -17L-1 -11L-11 -7Z M4 -21L10 -19L12 -12L7 -13Z', '#ec8c40');
    shape(c, 'M-12 -24L-7 -21L-11 -19Z M10 -21L13 -23L12 -20Z', '#efaa96');
  } else if (cat === 'ember' || cat === 'briar') {
    shape(c, 'M-4 -21 L-.5 -15.6 L.6 -21 M2 -21 L4.8 -16 L6 -21 M-12 -15 L-8 -12 L-13 -13 M14 -15 L10 -12 L14 -13Z', p.shadow);
  } else if (cat === 'pepper') {
    shape(c, 'M-.5 -20 Q2 -21 4 -20 L2 -16Z', p.light);
  } else if (cat === 'lyra') {
    shape(c, 'M-12 -13 Q-7 -20 -2 -17 L2 -15 L6 -17 Q11 -19 14 -14 L14 -11 Q9 -7 4 -7 Q1 -10 -3 -8 Q-9 -8 -12 -12Z', p.shadow);
    shape(c, 'M-13 -26 Q-9 -25 -6 -21 L-12 -18Z M9 -21 L14 -25 L13 -18Z', p.shadow);
    shape(c, 'M-12 -24 L-8 -21 L-11 -20Z M10 -21 L13 -23 L12 -20Z', '#a18b99');
  } else {
    shape(c, 'M-11 -15 Q-9 -17 -7 -17 M10 -16 L12 -17', undefined, p.shadow, 1);
  }
  oval(c, -3.2, -11.8, 2.05, 2.9, ink, -.10);
  oval(c, 8.1, -12.3, 1.9, 2.65, ink, .06);
  oval(c, -3.1, -10.7, 1.1, .8, p.eye);
  oval(c, 8.05, -11.3, 1, .8, p.eye);
  oval(c, -3.75, -13.1, .65, .75, '#fff6dd');
  oval(c, 7.65, -13.35, .58, .66, '#fff6dd');
  shape(c, 'M1.2 -8.9 Q3.3 -10 5 -8.7 Q3.4 -6 2.8 -6.8Z', '#9b665e');
  shape(c, 'M3 -7 Q2.5 -5 .5 -5.5 M3 -7 Q4 -5.2 5.8 -6', undefined, warmInk, .65);
  shape(c, 'M-8 -7 L-16 -8 M-8 -5.5 L-15 -4 M11 -7 L18 -9 M11 -5.5 L18 -5.3', undefined, p.light, .8);
  shape(c, 'M-10 -2 Q-2 1 7 -2 L8 1 Q-1 5 -10 1Z', p.shade, ink, .7);
  oval(c, 3.5, 2, 1.95, 1.95, '#eace83', 0, '#886e4a', .65);
  if (cat === 'clover') {
    for(let i=0;i<5;i++) oval(c, -8+2*Math.cos(tau*i/5), 1+2*Math.sin(tau*i/5), 1.4, 1.5, '#ff9abb');
    oval(c, -8, 1, 1.2, 1.2, '#ffdf83');
    shape(c,'M-5 4Q-2 0 0 3Q-2 6 -5 4Z','#afcc68');
  } else if (cat === 'briar') {
    shape(c,'M-13 -16Q-1 -23 14 -19',undefined,'#674030',3.4);
    for(const x of [-5,6]){
      oval(c,x,-21,5,4.6,'#ce843d',-.2,ink,1.1);
      oval(c,x,-21,3.5,3.1,'#304158',-.2,'#f8cb69',.7);
      line(c,x-2,-21,x,-23,'#bfe3e5',1);
    }
  }
  if (cat === 'mochi') {
    shape(c, 'M-12 -19 Q-10 -24 -5 -23 L2 -24 L8 -22 L12 -19 Q10 -22 5 -19 Q-3 -21 -12 -17Z', p.cloak, ink, .8);
    shape(c, 'M-8 -22 Q-14 -29 -18 -28 Q-16 -21 -8 -22Z', '#a0ae73', ink, .8);
  }
  if (cat === 'lyra') {
    shape(c, 'M-12 -20 Q-11 -29 -4 -31 Q-14 -32 -19 -24 Q-18 -31 -12 -34 Q-5 -37 1 -31 L8 -23Z', p.cloak, ink, 1.1);
    shape(c, 'M-15 -18.5 Q-7 -24 7 -25.2 L10 -23.7 Q-5 -21.4 -13.8 -17Z', '#dab972', ink, .7);
    star(c, -4, -29, 1.9, '#ffdc82');
    star(c, 3.5, 2, 2.7, '#f9dfa1');
    oval(c, -19, -23.5, 1.3, 1.65, '#eac472', .1);
  }

  // Weapons recoil independently of walking. Each has an identifiable head.
  c.save();
  c.translate(9, 2);
  const pulse = Math.max(0, Math.min(1, attackPulse));
  if (cat === 'ember') {
    c.rotate(-.09 + Math.sin(angle) * .20 - pulse * .35);
    line(c, 1, 6, 8, -16, warmInk, 3.8);
    line(c, 1, 6, 8, -16, '#c49361', 2);
    shape(c, 'M6 -15 Q1 -19 5 -23 Q8 -27 12 -24 Q7 -25 7 -21 Q7 -17 13 -18 Q11 -14 6 -15Z', '#f4d27f', '#84603c', .9);
    star(c, 10.7, -21.9, 2.15, '#abefd8');
  } else if (cat === 'mochi') {
    c.rotate(Math.sin(angle) * .55 - pulse * .15);
    c.translate(-pulse * 2, 0);
    shape(c, 'M-2 -2 L6 -3 L10 -5 L18 -4 L20 .5 L7 2 L1 4 L-3 3Z', '#966b45', ink, 1.15);
    shape(c, 'M7 -3 L18 -4 L19 -1 L8 0Z', '#c7ae6e');
    shape(c, 'M7 -.5 L7 5 L4 5 L3 .5Z', '#b48155', ink, .8);
    oval(c, 7, -5, 3, 3.6, '#d4af68', .25, ink, .8);
    shape(c, 'M3.5 -6 Q5.8 -10 10 -8 L11 -6 L4.4 -4Z', '#795a39', ink, .7);
  } else if (cat === 'lyra') {
    // Open brass rings and a spinning pointer distinguish the astrolabe in silhouette.
    c.translate(9 + pulse * 2.4, -3 - pulse * 2);
    c.rotate(-.18 + Math.sin(phase * 3) * .06);
    oval(c, -7.2, -.8, 2.25, 2.25, 'transparent', 0, '#e4bc69', 1.1);
    oval(c, 0, 0, 7.4, 7.4, '#303959', 0, ink, 2.15);
    oval(c, 0, 0, 6.8, 6.8, 'transparent', 0, '#e5b95d', 1.6);
    oval(c, 0, 0, 7.6, 2.65, 'transparent', -.48, '#ffe29a', 1.0);
    c.rotate(phase * 1.2 + pulse * .8);
    shape(c, 'M0 -5.9 L1.7 -1 L4.4 0 L1.2 1 L0 5.2 L-1.5 1 L-4 0 L-1.2 -1Z', '#efca75');
    star(c, 0, 0, 2.8 + pulse, '#a6efff');
  } else if (cat === 'clover') {
    c.translate(13 + pulse*2, -2 - pulse*4 + Math.sin(phase*4));
    line(c,-12,0,-3,-10,'#daa450',2);
    oval(c,0,-9,3,4,'transparent',0,'#ffda76',1.5);
    oval(c,0,0,11+pulse*3,11+pulse*3,'#afff8144');
    shape(c,'M-3 -6Q-11 4 -2 6L2 6Q11 4 3 -6Z','#94e26f',ink,1.1);
    oval(c,0,1,3,4,'#efffcc');
    shape(c,'M-6 -5L0 -8L6 -5Z M-5 5L0 9L5 5Z','#edbd55','#916032',.8);
  } else if (cat === 'briar') {
    c.translate(11 + pulse*2,-3);
    c.rotate(.35 - pulse*.55);
    line(c,0,-5,0,10,'#89532c',3);
    shape(c,'M-5 -6H5V6H-5Z','#5f812e',ink,1);
    for(const y of [-6,6])oval(c,0,y,7.6,2.3,'#c0844d',0,ink,1);
    shape(c,'M-6 3L5 0L-5 -2L5 -4Q9 -5 7 -12Q5 -15 4 -12',undefined,'#ffe05f',1.7);
    shape(c,'M-5 0L-9 -4L-5 -3Z M5 1L9 -1L5 4Z','#ffda75');
  } else {
    c.rotate(-.55 + pulse * 1.15 + Math.sin(angle) * .23);
    line(c, 0, 6, 7, -10, warmInk, 4.1);
    line(c, 0, 6, 7, -10, '#ce945d', 2.3);
    shape(c, 'M4 -10 Q1 -12 2 -16 Q3 -21 8 -20 Q12 -20 13 -17 L15 -12 L17 -10 L16 -8 L2 -8Z', '#c4a15b', '#574c3d', 1.2);
    shape(c, 'M5 -17 Q5 -19 8 -19 M3 -11 Q9 -9 15 -12', undefined, '#f0d89a', 1.35);
    oval(c, 9, -7.8, 1.7, 1.3, '#8a724b');
  }
  c.restore();
  oval(c, 8, 2, 3.6, 2.9, cat === 'lyra' ? p.shadow : p.light, -.45, ink, .85);
  c.restore();
}

const ratPalettes: Record<RatKind, [string, string, string, number]> = {
  nibbler: ['#8e8686', '#b6a8a0', '#986f74', .93],
  skitter: ['#a17667', '#cda58a', '#9c6c69', .80],
  slinger: ['#8c9592', '#b5bcb0', '#a48680', 1.03],
  guard: ['#78767c', '#b5a4a2', '#9e7e82', 1.46],
  bellcap: ['#ae8873', '#d7b799', '#b18c79', 1.80],
  regent: ['#7c7488', '#b7a8b2', '#a2808b', 2.12],
};

function ratPortrait(c: Brush, kind: RatKind, gait: number) {
  const [coat, light, ear] = ratPalettes[kind];
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Garden pests seen from above and the side, with two round ears and a long nose.
  c.save();
  c.translate(-10, 2);
  c.rotate(gait * .08);
  shape(c, 'M2 1 C-4 6 -10 8 -16 5 C-23 2 -24 7 -22 9', undefined, '#4c454b', 3.2);
  shape(c, 'M2 1 C-4 6 -10 8 -16 5 C-23 2 -24 7 -22 9', undefined, ear, 1.9);
  c.restore();
  oval(c, -8, 7.4 + gait * 1.4, 4.3, 1.9, ear, -.1, ink, .8);
  oval(c, 6, 7.5 - gait * 1.2, 3.7, 1.8, ear, .07, ink, .8);
  shape(c, 'M-14 4 Q-18 -1 -13 -8 Q-9 -14 -1 -12 Q6 -12 10 -8 Q12 -7 15 -4 L19 -1 Q18 2.3 14 3 Q8 5 3 5 Q-2 10 -10 7Z', coat, ink, 1.35);
  shape(c, 'M-14 -4 Q-11 -11 -5 -11 Q-9 -9 -10 -5 L-12 -4 L-12 -2Z', light);
  shape(c, 'M-12 4 Q-7 6 -3 4 Q0 3 2 2 Q8 3.7 12 2 L16 .8 Q14 5 4 5 Q-1 9 -8 7Z', light);
  oval(c, 8, -9.5, 3.8, 4.1, coat, .15, ink, 1);
  oval(c, 8.5, -9.8, 2.1, 2.6, ear);
  oval(c, 1.9, -9.0, 4.3, 4.8, coat, -.22, ink, 1.05);
  oval(c, 2.0, -9, 2.55, 3.0, ear, -.18);
  shape(c, 'M.8 -8 Q1 -10.9 3 -10', undefined, light, .65);
  shape(c, 'M6 -6 Q10 -8 12 -6', undefined, ink, 1);
  oval(c, 10.2, -4.6, 1.6, 1.8, '#24282d');
  oval(c, 10.6, -5.2, .6, .65, '#f9e5bc');
  shape(c, 'M14 .5 Q16 2 18 .7 M13 -1 L21 -3 M14 0 L22 .6', undefined, '#4d4a4d', .6);
  oval(c, 18.4, -.7, 1.7, 1.3, '#6f555a', -.12);
  shape(c, 'M14 2 L15.6 2 L15 4Z', '#ebe1c2');
  if (kind === 'skitter') {
    shape(c, 'M-5 -9 L.5 -5 L-3 0 L-7 -2 L-5 -4 L-9 -6Z', '#b56955', '#65504b', .7);
    shape(c, 'M-5 -6 Q-13 -3 -17 -7 L-15 -3 L-19 -3 Q-13 0 -5 -3Z', '#c68961', '#6e5950', .7);
  }
  if (kind === 'slinger') {
    shape(c, 'M-12 -9 Q-9 -15 -3 -13 L0 -9 L-3 -4 L-12 -4Z', '#768561', ink, .9);
    shape(c, 'M-12 -8 Q-9 -7 -2 -10 M-9 -5 L-8 4', undefined, '#c2ab77', 1.3);
    shape(c, 'M1 7 L8 1 L9 -5 M8 1 L14 -4', undefined, '#5a4c3d', 3);
    shape(c, 'M1 7 L8 1 L9 -5 M8 1 L14 -4', undefined, '#b99b68', 1.7);
    line(c, 9, -5, 14, -4, '#e1cb9b', .75);
    oval(c, 1, 5, 2.6, 1.8, ear);
  }
  if (kind === 'guard') {
    shape(c, 'M-15 0 Q-17 -10 -9 -13 Q-4 -15 0 -12 L1 -7 L-3 -4 L-8 -1 L-12 1Z', '#718384', ink, 1.2);
    shape(c, 'M-14 -7 Q-8 -12 -3 -11 M-13 -4 L-7 -4 L-2 -8', undefined, '#abb6a5', 1.05);
    shape(c, 'M4 -8 Q3 -16 9 -15 Q14 -14 14 -9 L15 -7 L7 -7Z', '#899594', ink, .9);
    shape(c, 'M8 -14 L8 -9 L13 -9', undefined, '#cfbc87', 1.3);
    shape(c, 'M-4 -2 L.5 -4 L5 -1 L5 3 L1 6 L-3 4Z', '#7e8d8b', '#465b60', 1);
    oval(c, 1, .6, 1.1, 1.1, '#d0b284');
  }
  if (kind === 'bellcap') {
    shape(c, 'M-14 -8 Q-10 -12 -3 -11 L1 -5 Q-2 -1 -13 0Z', '#936754', ink, .85);
    shape(c, 'M-15 -10 Q-14 -14 -12 -14 Q-11 -21 -4 -21 Q2 -22 5 -15 Q9 -15 11 -10 Q6 -7 -2 -8 Q-10 -7 -15 -10Z', '#ad6652', '#654940', 1.2);
    shape(c, 'M-15 -10 Q-7 -14 2 -12 Q8 -11 11 -10 Q6 -7 -3 -8 Q-11 -7 -15 -10Z', '#cbb38a', '#796550', .6);
    oval(c, -7.3, -17.5, 2.2, 1.25, '#e4c595', -.3);
    oval(c, -.1, -16.6, 1.6, 1, '#e8c99b', .2);
    oval(c, -4, 2.1, 3.4, 3.6, '#d8b774', 0, '#7e674a', .8);
    shape(c, 'M-6 3 Q-4 4 -2 2.8 M-4 3.5 L-4 5.2', undefined, '#8f7147', .8);
  }
  if (kind === 'regent') {
    shape(c, 'M-11 -12 Q-5 -12 2 -9 L0 -4 Q-6 3 -17 5 L-21 4 L-16 1 L-21 1 Q-15 -5 -11 -12Z', '#78546c', ink, 1.1);
    shape(c, 'M-19 3 Q-10 0 -5 -6 M-10 -11 Q-6 -13 1 -9 L.5 -6 Q-6 -9 -11 -7Z', undefined, '#dabd84', 1.1);
    shape(c, 'M-.5 -13 L-2 -19 L2 -17 L4 -23 L7 -17 L11 -20 L10 -13 Q6 -11 -.5 -13Z', '#d6ac64', '#675242', .9);
    shape(c, 'M0 -14.8 L9 -15', undefined, '#f5d08b', .85);
    oval(c, 4.6, -15.4, 1.0, 1.25, '#779e98');
    line(c, 5, 7, 16, -7, '#ac8b5c', 1.8);
    star(c, 16, -7, 2.6, '#e6bf77');
  }
}

const rats = new Map<string, HTMLCanvasElement>();
/** phase is an elapsed-seconds animation clock. flash is a 0..1 hit highlight. */
export function drawRat(c: Brush, type: RatKind, x: number, y: number, angle: number, phase: number, flash: number) {
  const frame = ((Math.floor(phase * 9) % 6) + 6) % 6;
  const key = type + frame;
  let image = rats.get(key);
  if (!image) {
    image = sheet(144, 120);
    const brush = image.getContext('2d')!;
    brush.translate(72, 64);
    brush.scale(2, 2);
    ratPortrait(brush, type, Math.sin(frame * tau / 6));
    rats.set(key, image);
  }
  const size = ratPalettes[type][3];
  c.save();
  c.translate(x, y);
  c.scale(Math.cos(angle) < 0 ? -size : size, size);
  oval(c, -1.2, 7.2, 16, 4.3, 'rgba(9,18,24,.29)');
  c.rotate(Math.sin(angle) * .17);
  c.drawImage(image, -36, -32, 72, 60);
  if (flash > 0) {
    c.globalAlpha *= Math.min(1, flash * 3) * .68;
    c.globalCompositeOperation = 'lighter';
    c.drawImage(image, -36, -32, 72, 60);
  }
  c.restore();
}

const jewels = new Map<number, HTMLCanvasElement>();
export function drawGem(c: Brush, x: number, y: number, value: number, phase: number) {
  const tier = value >= 15 ? 2 : value >= 5 ? 1 : 0;
  let image = jewels.get(tier);
  if (!image) {
    image = sheet(40, 44);
    const b = image.getContext('2d')!;
    b.translate(20, 22);
    b.scale(1.45 + tier * .22, 1.45 + tier * .22);
    const halo = b.createRadialGradient(0, 0, 1, 0, 0, 9);
    halo.addColorStop(0, 'rgba(101,248,185,.35)');
    halo.addColorStop(1, 'rgba(98,238,187,0)');
    b.fillStyle = halo;
    b.fillRect(-10, -10, 20, 20);
    shape(b, 'M0 -5.2 L4.1 -1.9 L2.5 2.7 L-.6 5.2 L-3.6 1.2 L-3.5 -2.2Z', '#76d8b2', '#315a53', .65);
    shape(b, 'M0 -5 L.8 -.8 L-3.3 -2Z', '#dcf8d7');
    shape(b, 'M.8 -.8 L4 -1.9 L2.5 2.7 L-.6 5Z', '#55bba4');
    if (tier > 0) star(b, -.65, -2.4, 1.7, '#fff2b1');
    jewels.set(tier, image);
  }
  const bob = Math.sin(phase * 2.6 + x * .13 + y * .07);
  c.drawImage(image, x - 14, y - 15 + bob * .65, 28, 30.8);
}

const worldW = 3600, worldH = 2600;
const grassTones = ['#526568', '#5b6e6d', '#59666d', '#576771', '#52696b', '#586c6a'];
const leaves = ['#455e60', '#536e69', '#617773', '#677c70', '#728274', '#516867'];

function grass(c: Brush, x: number, y: number, size: number, hue: string) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  shape(c, 'M-6 0 Q-8 -4 -9 -5 Q-4 -4 -1 -.5 Q-3 -7 -1 -10 Q-1 -5 1 -1 Q3 -6 6 -7 Q4 -4 3 -.3 L6 -2 L4 .2Z', hue);
  c.restore();
}

function flower(c: Brush, x: number, y: number, size: number, petals: string, core: string) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  for (let k = 0; k < 5; k++) {
    c.rotate(tau / 5);
    oval(c, 0, -1.35, .91, 1.28, petals);
  }
  oval(c, 0, 0, .72, .69, core);
  c.restore();
}

function pebble(c: Brush, x: number, y: number, size: number, shade: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const fills = ['#72807e', '#778383', '#69777b'];
  shape(c, 'M-3 .2 Q-3 -.9 -1.7 -1.5 Q-.3 -2.4 1.7 -1.2 L3 .2 L2.4 1.3 L-1.6 1.6Z', fills[shade % 3], '#505f62', .4);
  shape(c, 'M-2.1 -.3 L-.7 -1.2 L.8 -1', undefined, '#8a9290', .5);
  c.restore();
}

function stone(c: Brush, x: number, y: number, width: number, height: number, rotation: number, rng: () => number) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.scale(width / 28, height / 16);
  const stoneColor = ['#717d7f', '#6b797c', '#798380', '#708083'][Math.floor(rng() * 4)];
  shape(c, 'M-13 -3 L-8 -7 L1 -7 L11 -5 L14 0 L10 6 L.4 7.5 L-10 6 L-14 2Z', '#46565c');
  shape(c, 'M-13 -4 L-8 -8 L1 -8 L11 -6 L14 -1 L10 4 L0 5.7 L-10 4.4 L-14 1Z', stoneColor);
  shape(c, 'M-12 -3.5 L-7.6 -7.1 L-.5 -7.3 M5 4.8 L9 3.7', undefined, '#90958c', .65);
  if (rng() < .22) shape(c, 'M-3 -7 L-.9 -3 L-2 -1 L1 1', undefined, '#5f6c70', .7);
  c.restore();
}

function mossBed(c: Brush, x: number, y: number, w: number, h: number, shade: string) {
  c.save();
  c.translate(x, y);
  c.scale(w / 24, h / 12);
  shape(c, 'M-21 0 Q-26 -2 -18 -3 Q-22 -6 -9 -5 Q-11 -8 -1 -7 Q5 -9 10 -6 Q25 -7 21 -4 Q29 -3 23 0 Q29 .6 22 2 Q20 7 11 5 Q7 8 -.5 6 Q-8 8 -12 4 Q-24 5 -20 3 Q-30 1 -21 0Z', shade);
  c.restore();
}

// The small central pavement is painted flush with the lawn and is walkable.
function moonCourt(c: Brush, rng: () => number) {
  c.save();
  c.translate(1800, 1300);
  c.scale(1, .72);
  for (const [r, width, color] of [
    [108, 1.3, '#71817e'], [103, 1, '#6f807d'], [79, .9, '#71837e'],
  ] as const) {
    c.beginPath(); c.arc(0, 0, r, 0, tau); c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  for (let j = 0; j < 26; j++) {
    const a = tau * j / 26;
    c.save();
    c.rotate(a);
    stone(c, 0, -92, 18 + rng() * 3, 9 + rng() * 3, rng() * .08, rng);
    c.restore();
  }
  shape(c, 'M-25 -39 C-59 -11 -40 41 -4 43 C17 46 37 32 43 13 C29 30 3 27 -12 17 C-32 5 -34 -18 -25 -39Z', '#798984', '#657977', 1.3);
  star(c, 14, -19, 14, '#7c8c87');
  star(c, 30, -4, 5, '#7b8a84');
  star(c, -4, -35, 4, '#7c8987');
  c.restore();
}

function boundary(c: Brush, rng: () => number) {
  // A low continuous garden wall with inset masonry, iron capstones and ivy.
  const side = (length: number) => {
    c.fillStyle = '#323f4a'; c.fillRect(0, 0, length, 23);
    c.fillStyle = '#46565d'; c.fillRect(0, 0, length, 19);
    c.fillStyle = '#76817c'; c.fillRect(0, 1, length, 2.2);
    c.fillStyle = '#53646a'; c.fillRect(0, 5, length, 9);
    for (let k = 1; k < length; k += 41) {
      line(c, k, 4, k + 2, 13.2, '#3e4d55', 1.5);
      line(c, k + 19, 15, k + 19, 18, '#35444d', 1);
      if (rng() > .42) {
        const dx = k + rng() * 28;
        for (let j = 0; j < 6; j++)
          oval(c, dx + j * 1.4, 4 + j * 2.5, 3.3, 1.8, leaves[(j + k) % leaves.length], j % 2 ? -.7 : .7);
      }
    }
    for (let k = 55; k < length - 34; k += 235) {
      c.save(); c.translate(k, 1);
      shape(c, 'M-8 0 L8 0 L8 20 L5 24 L-7 24 L-9 20Z', '#59686b', '#384950', 1);
      shape(c, 'M-11 0 L-8 -4 L8 -4 L11 0 L10 4 L-10 4Z', '#84918a', '#46555a', 1);
      shape(c, 'M-7 9 L5 9 M-7 18 L5 18', undefined, '#75807e', .9);
      c.restore();
    }
  };
  c.save(); side(worldW); c.restore();
  c.save(); c.translate(worldW, worldH); c.rotate(Math.PI); side(worldW); c.restore();
  c.save(); c.translate(worldW, 0); c.rotate(Math.PI / 2); side(worldH); c.restore();
  c.save(); c.translate(0, worldH); c.rotate(-Math.PI / 2); side(worldH); c.restore();
}

let garden: HTMLCanvasElement | undefined;
function paintGarden() {
  const ground = sheet(worldW, worldH);
  const c = ground.getContext('2d')!;
  const rng = random(0x77711328);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = '#465c63';
  c.fillRect(0, 0, worldW, worldH);
  // Watered-in areas across the lawn, then progressively smaller dry brush marks.
  for (let k = 0; k < 2500; k++) {
    c.globalAlpha = .10 + rng() * .18;
    const s = 30 + rng() * 110;
    mossBed(c, rng() * worldW, rng() * worldH, s, s * .35, grassTones[k % 6]);
  }
  c.globalAlpha = 1;
  const curve = (x: number) => worldH * .51 + 318 * Math.sin(x / 446 + 2.4) + 110 * Math.sin(x / 302);
  for (let x = -38; x < worldW + 38; x += 34) {
    const y = curve(x);
    c.globalAlpha = .27;
    mossBed(c, x, y, 62, 28, '#7e827c');
    c.globalAlpha = .70;
    stone(c, x, y + rng() * 10, 20 + rng() * 14, 9 + rng() * 6, rng() * .55 - .3, rng);
    if (rng() < .41) stone(c, x - 12, y - 14, 10 + rng() * 6, 7, rng() * .6, rng);
  }
  c.globalAlpha = 1;
  for (let k = 0; k < 3100; k++) {
    const x = rng() * worldW, y = rng() * worldH, s = .35 + rng() * .68;
    const tone = leaves[Math.floor(rng() * leaves.length)];
    grass(c, x, y, s, tone);
    if (k % 2 === 0) grass(c, x + 4 + rng() * 8, y + rng() * 4, s * .62, tone);
    if (k % 9 === 1) {
      for (let j = 0; j < 3; j++)
        flower(c, x + rng() * 14 - 7, y + rng() * 8 - 7, .55 + rng() * .29, j % 2 ? '#92929a' : '#87949a', '#b6ad91');
    } else if (k % 7 === 0) {
      pebble(c, x + 5, y + 1, 1 + rng() * .8, k);
      pebble(c, x + 10, y + 3, .55, k + 1);
    }
  }
  for (let k = 0; k < 18000; k++) {
    const x = rng() * worldW, y = rng() * worldH;
    c.fillStyle = k % 2 ? 'rgba(173,180,158,.09)' : 'rgba(32,50,58,.08)';
    c.fillRect(x, y, 1.3 + rng() * 4, .5 + rng());
  }
  moonCourt(c, rng);
  // Broken pools of moonlight leave the ground quiet around bright combat effects.
  for (let n = 0; n < 72; n++) {
    const cx = rng() * worldW, cy = rng() * worldH, radius = 115 + rng() * 280;
    c.save();
    c.translate(cx, cy); c.scale(1.3, .82);
    const wash = c.createRadialGradient(0, 0, 0, 0, 0, radius);
    const cool = n % 3 !== 0;
    wash.addColorStop(0, cool ? 'rgba(24,41,58,.17)' : 'rgba(167,172,151,.12)');
    wash.addColorStop(1, cool ? 'rgba(24,41,58,0)' : 'rgba(167,172,151,0)');
    c.fillStyle = wash; c.fillRect(-radius, -radius, 2 * radius, 2 * radius);
    c.restore();
  }
  boundary(c, rng);
  return ground;
}

function boulder(c: Brush, x: number, y: number, r: number, rng: () => number) {
  c.save();
  c.translate(x, y);
  c.scale(r / 22, r / 22);
  oval(c, 2, 4, 22, 10, '#414f54');
  shape(c, 'M-21 1 L-17 -11 L-6 -17 L6 -17 L17 -11 L22 -1 L17 8 L5 12 L-10 9Z', '#767f85', '#43515b', 1);
  shape(c, 'M-20 .5 L-15 -10 L-4 -15 L7 -15 L12 -10 L4 -6 L-9 -3Z', '#939a98');
  shape(c, 'M-9 -3 L4 -6 L12 -10 L18 -9 L20 -.5 L16 6 L5 9Z', '#64727a');
  shape(c, 'M-12 -10 L-4 -14 L2 -14 M4 -5 L10 -7', undefined, '#b1b3a7', 1.1);
  shape(c, 'M-4 -3 L0 1 L-1 4 L4 8', undefined, '#5e6b72', .8);
  for (let j = 0; j < 9; j++) {
    const dx = rng() * 17 - 12, dy = rng() * 5 - 11;
    oval(c, dx, dy, 2 + rng() * 2, 1.3, j % 3 ? '#798c7b' : '#8d9a81', -.2);
  }
  c.restore();
}

function bush(c: Brush, x: number, y: number, rx: number, ry: number, rng: () => number, bloom: boolean) {
  oval(c, x + 2, y + 3, rx, ry, '#394c50');
  const shrub = ['#344f53', '#405e5a', '#4c6960', '#5d7a65', '#7d8e73'];
  for (let j = 0; j < 110; j++) {
    const a = rng() * tau, radial = Math.sqrt(rng());
    const dx = Math.cos(a) * rx * radial, dy = Math.sin(a) * ry * radial;
    const z = Math.min(4, Math.max(0, Math.floor(2.4 - dy / ry + rng() * 1.7 - .8)));
    c.save(); c.translate(x + dx, y + dy - 3);
    c.rotate(-.3 + .75 * dx / rx + rng() * 2 - 1);
    c.scale(.5 + rx * .012, .58 + ry * .014);
    shape(c, 'M-5.5 -2.2 Q-1.7 -5 2.7 -2.3 Q5.1 -.4 6 3 Q2.1 3.5 -1.2 1.6 Q-4 .4 -5.5 -2.2Z', shrub[z]);
    if (j % 4 === 0) shape(c, 'M-4 -1.9 Q-.4 -1.1 3.4 1.3', undefined, '#738673', .56);
    c.restore();
  }
  if (bloom) {
    for (let j = 0; j < 12; j++) {
      const a = rng() * tau, d = Math.sqrt(rng()) * .86;
      const fx = x + Math.cos(a) * rx * d, fy = y + Math.sin(a) * ry * d - 4;
      flower(c, fx, fy, .72 + rng() * .60, j % 3 ? '#9f91a0' : '#b5a0a6', '#d1bd93');
    }
  }
}

function islandPicture(o: Island) {
  const r = o.r;
  const pad = r + 22;
  const image = sheet(pad * 2, pad * 2);
  const c = image.getContext('2d')!;
  c.translate(pad, pad);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const rng = random(Math.round(o.x * 13 + o.y * 73));
  const type = Math.floor(rng() * 3);
  oval(c, 4.2, 6, r + 3, r - 1, 'rgba(34,50,53,.31)');
  if (type === 0) {
    mossBed(c, 0, 0, r * .92, r * 1.23, '#4a605b');
    bush(c, -r * .22, -r * .25, r * .49, r * .54, rng, true);
    boulder(c, r * .18, -r * .17, r * .66, rng);
    boulder(c, -r * .40, r * .22, r * .46, rng);
    boulder(c, r * .32, r * .47, r * .29, rng);
    bush(c, -.03 * r, .56 * r, .46 * r, .29 * r, rng, false);
  } else {
    oval(c, 0, 3, r, r * .97, '#48575a', 0, '#35494c', 1.5);
    oval(c, 0, -.8, r, r * .94, '#8b9185');
    oval(c, 0, -.8, r - 5.7, r * .94 - 5.7, '#4b5b58', 0, '#606d69', 1.1);
    const blocks = Math.max(11, Math.floor(tau * r / 17));
    for (let k = 0; k < blocks; k++) {
      const a = k * tau / blocks;
      line(c, Math.cos(a) * r, Math.sin(a) * r * .94 - .8, Math.cos(a + .012) * (r - 5.7), Math.sin(a + .012) * (r * .94 - 5.7) - .8, '#5f6d69', 1.2);
    }
    bush(c, 0, -2, r * .86, r * .81, rng, type === 1);
    for (let k = 0; k < 4; k++) {
      const a = (k + .3) * tau / 4;
      bush(c, Math.cos(a) * r * .51, Math.sin(a) * r * .46, r * .36, r * .33, rng, k % 2 === 1);
    }
    if (type === 2) {
      // A little oil lamp peeking above the corolla.
      c.save();
      c.translate(r * .15, -r * .14);
      const glow = c.createRadialGradient(0, -8, 2, 0, -8, 32);
      glow.addColorStop(0, 'rgba(238,197,114,.30)'); glow.addColorStop(1, 'rgba(238,197,114,0)');
      c.fillStyle = glow; c.fillRect(-33, -42, 66, 66);
      shape(c, 'M-3 5 L-2 -2 L2 -2 L3 5Z M-8 5 L8 5 L8 8 L-8 8Z', '#48585b', '#36464b', .9);
      shape(c, 'M-6 -18 L6 -18 L4.5 -3 L-4.5 -3Z', '#e6c58a', '#4a5350', 1.5);
      shape(c, 'M-7 -18 L-3 -22 L-1 -24 L1 -24 L3 -22 L7 -18Z', '#727d76', '#414e4d', 1);
      line(c, -.2, -16, -.2, -3, '#9b9d7e', 1.1);
      c.restore();
    }
  }
  for (let k = 0; k < 15; k++) {
    const a = rng() * tau;
    grass(c, Math.cos(a) * (r + 2), Math.sin(a) * (r + 2), .5 + rng() * .45, '#6d8273');
  }
  return image;
}

const islands = new Map<string, HTMLCanvasElement>();
/** Camera top-left and dimensions are in world units. Context already uses world coordinates. */
export function drawGarden(c: Brush, cameraX: number, cameraY: number, viewW: number, viewH: number, obstacles: Island[]) {
  garden ??= paintGarden();
  c.fillStyle = '#34464d';
  c.fillRect(cameraX, cameraY, viewW, viewH);
  const x = Math.max(0, Math.floor(cameraX)), y = Math.max(0, Math.floor(cameraY));
  const width = Math.min(worldW, Math.ceil(cameraX + viewW)) - x;
  const height = Math.min(worldH, Math.ceil(cameraY + viewH)) - y;
  if (width > 0 && height > 0) c.drawImage(garden, x, y, width, height, x, y, width, height);
  for (const o of obstacles) {
    const reach = o.r + 22;
    if (o.x + reach < cameraX || o.y + reach < cameraY || o.x - reach > cameraX + viewW || o.y - reach > cameraY + viewH) continue;
    const key = [o.x, o.y, o.r].join(',');
    let art = islands.get(key);
    if (!art) { art = islandPicture(o); islands.set(key, art); }
    c.drawImage(art, o.x - reach, o.y - reach);
  }
}
