// How everything looks: parts and toys, elves, machines. All drawn with canvas paths, no pictures.
import { BUILDINGS, type ItemId, type Kind } from './sim';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

const SKIN = '#f3c9a0';
const TIN = '#b9c3cf';
const TIN_DARK = '#7d8896';
const WOOD = '#d9a865';
const WOOD_DARK = '#8f5f2e';
const RED = '#d23a3a';
const INK = '#2a2530';

function circle(c: Ctx, x: number, y: number, rad: number, fill: string, stroke?: string): void {
  c.beginPath();
  c.arc(x, y, rad, 0, TAU);
  c.fillStyle = fill;
  c.fill();
  if (stroke !== undefined) {
    c.strokeStyle = stroke;
    c.stroke();
  }
}

function poly(c: Ctx, pts: number[], fill: string, stroke?: string): void {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    if (i === 0) c.moveTo(pts[i]!, pts[i + 1]!);
    else c.lineTo(pts[i]!, pts[i + 1]!);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke !== undefined) {
    c.strokeStyle = stroke;
    c.stroke();
  }
}

function box(c: Ctx, x: number, y: number, w: number, h: number, rad: number, fill: string, stroke?: string): void {
  c.beginPath();
  c.roundRect(x, y, w, h, rad);
  c.fillStyle = fill;
  c.fill();
  if (stroke !== undefined) {
    c.strokeStyle = stroke;
    c.stroke();
  }
}

function soldierShape(c: Ctx, coat: string, legs: string, hat: string, face: string, painted: boolean): void {
  box(c, -0.22, 0.3, 0.44, 0.6, 0.06, legs, INK);
  box(c, -0.28, -0.25, 0.56, 0.6, 0.08, coat, INK);
  circle(c, 0, -0.42, 0.22, face, INK);
  box(c, -0.22, -1, 0.44, 0.46, 0.08, hat, INK);
  if (painted) {
    c.fillStyle = '#f4d35e';
    c.fillRect(-0.05, -0.18, 0.1, 0.44);
    circle(c, -0.08, -0.43, 0.035, INK);
    circle(c, 0.08, -0.43, 0.035, INK);
  }
}

function dollShape(c: Ctx, body: string, painted: boolean): void {
  poly(c, [-0.22, -0.28, 0.22, -0.28, 0.46, 0.9, -0.46, 0.9], body, INK);
  circle(c, 0, -0.5, 0.3, painted ? SKIN : WOOD, INK);
  if (painted) {
    c.beginPath();
    c.arc(0, -0.54, 0.3, Math.PI * 1.02, Math.PI * 1.98);
    c.closePath();
    c.fillStyle = '#7a4a22';
    c.fill();
    circle(c, -0.11, -0.46, 0.04, INK);
    circle(c, 0.11, -0.46, 0.04, INK);
    circle(c, 0, -0.34, 0.035, RED);
  }
}

function carShape(c: Ctx, color: string, wheels: boolean): void {
  poly(c, [-0.5, -0.08, -0.3, -0.52, 0.32, -0.52, 0.55, -0.08], color, INK);
  box(c, -0.92, -0.1, 1.84, 0.48, 0.14, color, INK);
  poly(c, [-0.3, -0.12, -0.2, -0.4, 0.02, -0.4, 0.02, -0.12], '#dff1ff');
  poly(c, [0.12, -0.12, 0.12, -0.4, 0.26, -0.4, 0.4, -0.12], '#dff1ff');
  if (wheels) {
    for (const x of [-0.5, 0.5]) {
      circle(c, x, 0.42, 0.25, '#2b2b33', INK);
      circle(c, x, 0.42, 0.09, WOOD);
    }
  }
}

function giftShape(c: Ctx, paper: string): void {
  box(c, -0.72, -0.35, 1.44, 1.2, 0.1, paper, INK);
  c.fillStyle = '#f4d35e';
  c.fillRect(-0.13, -0.35, 0.26, 1.2);
  c.fillRect(-0.72, 0.12, 1.44, 0.24);
  poly(c, [0, -0.38, -0.5, -0.85, -0.55, -0.4], '#f4d35e', INK);
  poly(c, [0, -0.38, 0.5, -0.85, 0.55, -0.4], '#f4d35e', INK);
  circle(c, 0, -0.42, 0.13, '#e0b030', INK);
}

const ITEM_DRAW: Record<ItemId, (c: Ctx) => void> = {
  log: (c) => {
    box(c, -0.9, -0.36, 1.7, 0.72, 0.3, WOOD_DARK, INK);
    c.beginPath();
    c.ellipse(0.62, 0, 0.24, 0.36, 0, 0, TAU);
    c.fillStyle = WOOD;
    c.fill();
    c.strokeStyle = INK;
    c.stroke();
    circle(c, 0.62, 0, 0.09, WOOD_DARK);
  },
  ore: (c) => {
    poly(c, [-0.8, 0.5, -0.55, -0.35, 0.05, -0.7, 0.75, -0.2, 0.8, 0.5], '#6f7783', INK);
    poly(c, [-0.3, -0.1, 0.05, -0.5, 0.3, -0.05, -0.05, 0.15], '#dfe6ee');
    poly(c, [0.3, 0.1, 0.55, 0, 0.6, 0.3, 0.35, 0.35], '#c3ccd6');
  },
  wool: (c) => {
    for (const [x, y, rad] of [
      [-0.4, 0.15, 0.42],
      [0.4, 0.15, 0.42],
      [0, -0.25, 0.46],
      [0, 0.3, 0.4],
    ] as const)
      circle(c, x, y, rad, '#ffffff', '#9aa3b5');
    circle(c, 0, 0.05, 0.36, '#ffffff');
  },
  berries: (c) => {
    poly(c, [0, -0.3, -0.75, -0.75, -0.3, -0.15], '#2f8f4e', INK);
    poly(c, [0, -0.3, 0.75, -0.75, 0.3, -0.15], '#2f8f4e', INK);
    circle(c, -0.32, 0.25, 0.34, RED, INK);
    circle(c, 0.34, 0.2, 0.34, RED, INK);
    circle(c, 0.02, 0.5, 0.34, '#e24b4b', INK);
  },
  plank: (c) => {
    c.rotate(-0.25);
    box(c, -0.9, -0.3, 1.8, 0.6, 0.06, WOOD, INK);
    c.strokeStyle = WOOD_DARK;
    c.beginPath();
    c.moveTo(-0.6, -0.08);
    c.lineTo(0.5, -0.08);
    c.moveTo(-0.4, 0.1);
    c.lineTo(0.7, 0.1);
    c.stroke();
  },
  ingot: (c) => {
    poly(c, [-0.9, 0.4, -0.6, -0.3, 0.6, -0.3, 0.9, 0.4], TIN, INK);
    poly(c, [-0.5, -0.18, 0.5, -0.18, 0.6, 0.02, -0.6, 0.02], '#e6edf4');
  },
  cloth: (c) => {
    box(c, -0.8, -0.6, 1.6, 1.2, 0.12, '#a99be0', INK);
    poly(c, [0.8, 0, 0.8, 0.6, 0.2, 0.6], '#8475c4', INK);
    c.strokeStyle = '#d2c9f5';
    c.beginPath();
    c.moveTo(-0.55, -0.3);
    c.lineTo(0.5, -0.3);
    c.moveTo(-0.55, 0);
    c.lineTo(0.3, 0);
    c.stroke();
  },
  paint: (c) => {
    c.strokeStyle = INK;
    c.beginPath();
    c.arc(0, -0.25, 0.62, Math.PI, 0);
    c.stroke();
    poly(c, [-0.68, -0.3, 0.68, -0.3, 0.52, 0.8, -0.52, 0.8], '#c8d0da', INK);
    c.beginPath();
    c.ellipse(0, -0.3, 0.68, 0.22, 0, 0, TAU);
    c.fillStyle = RED;
    c.fill();
    c.stroke();
  },
  dollBody: (c) => dollShape(c, WOOD, false),
  wheels: (c) => {
    for (const x of [-0.45, 0.45]) {
      circle(c, x, 0, 0.42, '#2b2b33', INK);
      circle(c, x, 0, 0.15, WOOD);
    }
  },
  rifle: (c) => {
    c.rotate(-0.7);
    box(c, -0.9, -0.1, 1.1, 0.26, 0.05, WOOD_DARK, INK);
    box(c, 0.1, -0.08, 0.85, 0.13, 0.03, TIN_DARK, INK);
    poly(c, [-0.9, -0.1, -0.55, -0.1, -0.7, 0.4, -0.95, 0.35], WOOD_DARK, INK);
  },
  soldierBlank: (c) => soldierShape(c, TIN, TIN, TIN, TIN, false),
  carBody: (c) => carShape(c, TIN, false),
  dress: (c) => {
    poly(c, [-0.3, -0.75, 0.3, -0.75, 0.8, 0.8, -0.8, 0.8], '#f08bb8', INK);
    poly(c, [-0.3, -0.75, 0, -0.35, 0.3, -0.75], '#ffffff', INK);
    c.fillStyle = '#ffffff';
    c.fillRect(-0.7, 0.5, 1.4, 0.12);
  },
  ribbon: (c) => {
    poly(c, [0, 0, -0.85, -0.55, -0.85, 0.55], '#f4d35e', INK);
    poly(c, [0, 0, 0.85, -0.55, 0.85, 0.55], '#f4d35e', INK);
    poly(c, [-0.1, 0.1, -0.45, 0.9, -0.1, 0.7], '#e0b030', INK);
    poly(c, [0.1, 0.1, 0.45, 0.9, 0.1, 0.7], '#e0b030', INK);
    circle(c, 0, 0, 0.22, '#e0b030', INK);
  },
  soldierPainted: (c) => soldierShape(c, RED, '#2d4f9e', '#22222a', SKIN, true),
  dollPainted: (c) => dollShape(c, RED, true),
  carPainted: (c) => carShape(c, RED, false),
  soldier: (c) => {
    soldierShape(c, RED, '#2d4f9e', '#22222a', SKIN, true);
    c.strokeStyle = WOOD_DARK;
    c.lineWidth = 0.13;
    c.beginPath();
    c.moveTo(0.42, 0.5);
    c.lineTo(0.42, -0.85);
    c.stroke();
  },
  doll: (c) => {
    dollShape(c, '#f08bb8', true);
    c.fillStyle = '#ffffff';
    c.fillRect(-0.4, 0.62, 0.8, 0.1);
    poly(c, [-0.28, -0.82, -0.02, -0.72, -0.28, -0.6], '#f4d35e', INK);
    poly(c, [0.28, -0.82, 0.02, -0.72, 0.28, -0.6], '#f4d35e', INK);
  },
  car: (c) => carShape(c, RED, true),
  giftSoldier: (c) => giftShape(c, '#3d7fd0'),
  giftDoll: (c) => giftShape(c, '#e56aa5'),
  giftCar: (c) => giftShape(c, '#2f9e6b'),
};

/** One part or toy, centred on x,y and fitting a square of the given size. */
export function drawItem(c: Ctx, id: ItemId, x: number, y: number, size: number): void {
  c.save();
  c.translate(x, y);
  c.scale(size / 2, size / 2);
  c.lineWidth = 0.09;
  c.lineJoin = 'round';
  ITEM_DRAW[id](c);
  c.restore();
}

/** An elf in a green hat. `bob` is 0..1 while at work; a resting elf nods off. */
export function drawElf(c: Ctx, x: number, y: number, size: number, bob: number, asleep: boolean): void {
  c.save();
  c.translate(x, y - bob * size * 0.12);
  c.scale(size, size);
  c.lineWidth = 0.05;
  c.lineJoin = 'round';
  box(c, -0.24, 0.12, 0.48, 0.4, 0.14, '#2f9e4f', INK);
  c.fillStyle = '#d23a3a';
  c.fillRect(-0.24, 0.3, 0.48, 0.07);
  poly(c, [-0.24, -0.08, -0.42, -0.2, -0.22, 0.04], SKIN, INK);
  poly(c, [0.24, -0.08, 0.42, -0.2, 0.22, 0.04], SKIN, INK);
  circle(c, 0, -0.06, 0.25, SKIN, INK);
  poly(c, [-0.3, -0.18, 0.3, -0.18, asleep ? 0.34 : 0.14, asleep ? -0.5 : -0.82], '#2f9e4f', INK);
  box(c, -0.32, -0.25, 0.64, 0.12, 0.05, '#f5f5f0', INK);
  circle(c, asleep ? 0.36 : 0.14, asleep ? -0.48 : -0.82, 0.09, '#f5f5f0', INK);
  if (asleep) {
    c.strokeStyle = INK;
    c.beginPath();
    c.moveTo(-0.14, -0.02);
    c.lineTo(-0.05, -0.02);
    c.moveTo(0.05, -0.02);
    c.lineTo(0.14, -0.02);
    c.stroke();
  } else {
    circle(c, -0.09, -0.04, 0.035, INK);
    circle(c, 0.09, -0.04, 0.035, INK);
  }
  c.restore();
}

export interface MachineLook {
  kind: Kind;
  dir: number;
  recipe: number;
  working: boolean;
  prog: number;
  time: number;
  /** A lamp in the corner: 1 busy, 2 waiting for a part, 3 resting because its output has nowhere to go. */
  lamp?: 0 | 1 | 2 | 3;
  /** Warehouse: how full, 0..1, and what is next out. */
  fill?: number;
  item?: ItemId;
}

const LAMPS = ['', '#4ed06f', '#ffb629', '#8fa3b8'];

function arrow(c: Ctx, dir: number, color: string): void {
  c.save();
  c.translate(0.5, 0.5);
  c.rotate((dir * Math.PI) / 2);
  poly(c, [0.4, -0.15, 0.53, 0, 0.4, 0.15], color, INK);
  c.restore();
}

/** A machine, a splitter or the sleigh, in the tile whose top left corner is x,y. */
export function drawMachine(c: Ctx, m: MachineLook, x: number, y: number, tile: number): void {
  const b = BUILDINGS[m.kind];
  c.save();
  c.translate(x, y);
  c.scale(tile, tile);
  c.lineWidth = 0.035;
  c.lineJoin = 'round';

  if (m.kind === 'sleigh') {
    const hop = Math.max(0, 1 - m.prog * 4) * 0.06;
    c.translate(0.5, 0.5 - hop);
    c.scale(1.5, 1.5);
    c.strokeStyle = '#e0b030';
    c.lineWidth = 0.05;
    c.beginPath();
    c.moveTo(-0.55, 0.38);
    c.lineTo(0.5, 0.38);
    c.quadraticCurveTo(0.72, 0.36, 0.7, 0.14);
    c.moveTo(-0.3, 0.38);
    c.lineTo(-0.3, 0.22);
    c.moveTo(0.3, 0.38);
    c.lineTo(0.3, 0.22);
    c.stroke();
    c.lineWidth = 0.03;
    circle(c, -0.18, -0.2, 0.26, '#9a6b3c', INK);
    box(c, -0.02, -0.3, 0.2, 0.2, 0.03, '#3d7fd0', INK);
    box(c, 0.14, -0.22, 0.18, 0.16, 0.03, '#2f9e6b', INK);
    c.beginPath();
    c.moveTo(-0.6, -0.3);
    c.quadraticCurveTo(-0.52, 0, -0.3, -0.02);
    c.lineTo(0.3, -0.02);
    c.quadraticCurveTo(0.5, -0.02, 0.56, -0.26);
    c.quadraticCurveTo(0.66, 0.24, 0.4, 0.26);
    c.lineTo(-0.4, 0.26);
    c.quadraticCurveTo(-0.66, 0.2, -0.6, -0.3);
    c.closePath();
    c.fillStyle = b.color;
    c.fill();
    c.strokeStyle = INK;
    c.stroke();
    c.strokeStyle = '#f4d35e';
    c.beginPath();
    c.moveTo(-0.42, 0.12);
    c.lineTo(0.42, 0.12);
    c.stroke();
    c.restore();
    return;
  }

  if (m.kind === 'splitter') {
    box(c, 0.14, 0.14, 0.72, 0.72, 0.2, b.color, INK);
    box(c, 0.3, 0.3, 0.4, 0.4, 0.2, '#fff3c4', INK);
    for (const d of [m.dir, m.dir + 1, m.dir + 3]) arrow(c, d, '#fff3c4');
    c.restore();
    return;
  }

  // Machines are drawn bigger than their tile, so the elves can be seen from far away.
  c.translate(0.5, 0.5);
  c.scale(1.36, 1.36);
  c.translate(-0.5, -0.5);
  const pulse = m.working ? Math.sin(m.time * 14) * 0.012 : 0;
  c.fillStyle = 'rgba(20,30,50,0.22)';
  c.beginPath();
  c.roundRect(0.08, 0.12, 0.88, 0.88, 0.16);
  c.fill();
  arrow(c, m.dir, '#fff3c4');
  box(c, 0.06 - pulse, 0.06 - pulse, 0.88 + pulse * 2, 0.88 + pulse * 2, 0.16, b.color, INK);
  c.fillStyle = 'rgba(255,255,255,0.18)';
  c.beginPath();
  c.roundRect(0.1, 0.1, 0.8, 0.2, 0.1);
  c.fill();

  if ((m.kind === 'smelter' || m.kind === 'mixer') && m.working) {
    for (let i = 0; i < 3; i++) {
      const t = (m.time * 0.9 + i / 3) % 1;
      c.globalAlpha = (1 - t) * 0.7;
      circle(c, 0.82 + Math.sin(t * 5 + i) * 0.05, 0.1 - t * 0.4, 0.06 + t * 0.07, '#f2f2f2');
    }
    c.globalAlpha = 1;
  }

  if (m.kind === 'warehouse') {
    for (const d of [m.dir + 1, m.dir + 3]) arrow(c, d, '#fff3c4');
    // A crate with a plate showing what is next out, and a gauge of how full it is.
    box(c, 0.36, 0.18, 0.5, 0.5, 0.06, '#c9975a', INK);
    c.strokeStyle = '#8f5f2e';
    c.beginPath();
    c.moveTo(0.36, 0.35);
    c.lineTo(0.86, 0.35);
    c.moveTo(0.36, 0.52);
    c.lineTo(0.86, 0.52);
    c.stroke();
    if (m.item !== undefined) {
      circle(c, 0.61, 0.43, 0.2, '#fffaf0', INK);
      drawItem(c, m.item, 0.61, 0.43, 0.27);
    }
    const fill = Math.min(1, Math.max(0, m.fill ?? 0));
    box(c, 0.36, 0.74, 0.5, 0.11, 0.05, '#16332c', INK);
    if (fill > 0) box(c, 0.38, 0.76, 0.46 * fill, 0.07, 0.03, fill > 0.95 ? '#f4d35e' : '#4ed06f');
    drawElf(c, 0.22, 0.7, 0.56, 0, false);
    c.restore();
    return;
  }

  // What it makes, on a plate in the middle, with the work so far around it.
  const out = b.recipes[m.recipe]?.out;
  circle(c, 0.58, 0.44, 0.27, '#fffaf0', INK);
  if (m.working) {
    c.strokeStyle = '#2f9e4f';
    c.lineWidth = 0.06;
    c.beginPath();
    c.arc(0.58, 0.44, 0.27, -Math.PI / 2, -Math.PI / 2 + TAU * m.prog);
    c.stroke();
    c.lineWidth = 0.035;
  }
  if (out !== undefined) drawItem(c, out, 0.58, 0.44, 0.34);
  drawElf(c, 0.22, 0.7, 0.56, m.working ? Math.abs(Math.sin(m.time * 9)) : 0, !m.working);
  if (m.lamp) circle(c, 0.86, 0.14, 0.075, LAMPS[m.lamp]!, INK);
  c.restore();
}

/** A small picture of a building for the buttons. */
export function drawKindIcon(c: Ctx, kind: Kind, size: number, recipe = 0): void {
  c.clearRect(0, 0, size, size);
  if (kind === 'belt' || kind === 'bridge') {
    c.save();
    c.scale(size, size);
    c.lineCap = 'butt';
    const strip = (x0: number, y0: number, x1: number, y1: number): void => {
      c.strokeStyle = '#1f252e';
      c.lineWidth = 0.56;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      c.strokeStyle = '#4a5464';
      c.lineWidth = 0.44;
      c.stroke();
    };
    strip(0, 0.5, 1, 0.5);
    if (kind === 'bridge') strip(0.5, 0, 0.5, 1);
    c.lineWidth = 0.04;
    poly(c, [0.38, 0.36, 0.64, 0.5, 0.38, 0.64], '#f4d35e');
    c.restore();
    return;
  }
  const pad = size * (kind === 'sleigh' ? 0.2 : kind === 'splitter' ? 0.04 : 0.16);
  drawMachine(
    c,
    { kind, dir: 0, recipe, working: true, prog: kind === 'sleigh' ? 1 : 0, time: 0.1, fill: 0.6, item: 'plank' },
    pad * (kind === 'sleigh' ? 0.6 : 1),
    pad,
    size - pad * 2,
  );
}
