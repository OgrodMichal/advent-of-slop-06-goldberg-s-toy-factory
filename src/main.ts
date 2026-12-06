// The page: the factory floor on a canvas, and the panels for building on it.
import './style.css';
import { drawElf, drawItem, drawKindIcon, drawMachine } from './draw';
import {
  BELT_SPEED,
  BUILDINGS,
  DX,
  DY,
  GIFTS,
  ITEM_NAMES,
  KINDS,
  TOYS,
  WAREHOUSE_SIZE,
  World,
  goldbergPreset,
  hasElf,
  opp,
  simplePreset,
  type Dir,
  type Ent,
  type EntDef,
  type ItemId,
  type Kind,
  type Slot,
} from './sim';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const GRID_W = 96;
const GRID_H = 48;
const STORE = 'goldberg-toy-factory-v1';
const ELVES = [
  'Pip', 'Nutmeg', 'Twinkle', 'Bramble', 'Figgy', 'Jingle', 'Clove', 'Sprocket', 'Tinsel', 'Mittens', 'Cobble',
  'Juniper', 'Pepper', 'Widget', 'Snowdrop', 'Barnaby', 'Holly', 'Gizmo', 'Marzipan', 'Thimble', 'Frost', 'Cinder',
  'Poppet', 'Ratchet',
];

type Tool = Kind | 'select' | 'erase';

app.innerHTML = `
<canvas id="floor"></canvas>
<header class="top">
  <div class="brand">
    <h1>Goldberg’s Toy Factory</h1>
    <p>Santa asked for toys. Goldberg built this.</p>
  </div>
  <div class="group" id="presets">
    <button data-preset="empty" title="Clear the floor and build your own">Empty lot</button>
    <button data-preset="simple" title="Three short lines, one per toy">Simple workshop</button>
    <button data-preset="goldberg" title="Six blocks of three lines each, thirty warehouses, six spirals, three sleighs">Goldberg’s masterpiece</button>
  </div>
  <div class="group" id="speed">
    <button data-speed="0" title="Pause (space)">❚❚</button>
    <button data-speed="1">1×</button>
    <button data-speed="2">2×</button>
    <button data-speed="4">4×</button>
  </div>
  <div class="group">
    <button id="fit" title="Show the whole factory (F)">Fit</button>
    <button id="bookBtn" title="How every toy is made">Recipes</button>
    <button id="boardBtn" title="Who is busy, who is waiting, what is in stock">Foreman</button>
  </div>
</header>
<aside class="panel stats" id="stats"></aside>
<aside class="panel inspector" id="inspector" hidden></aside>
<aside class="panel book" id="book" hidden></aside>
<aside class="panel book" id="board" hidden></aside>
<footer class="build">
  <div class="recipes" id="recipes"></div>
  <div class="palette" id="palette"></div>
  <p class="hint" id="hint"></p>
</footer>
<div class="tip" id="tip" hidden></div>
`;

const $ = <T extends HTMLElement>(sel: string): T => {
  const el = app.querySelector<T>(sel);
  if (el === null) throw new Error(`Missing ${sel}`);
  return el;
};
const canvas = $<HTMLCanvasElement>('#floor');
const ctx = canvas.getContext('2d')!;
const statsEl = $('#stats');
const inspectorEl = $('#inspector');
const bookEl = $('#book');
const boardEl = $('#board');
const paletteEl = $('#palette');
const recipesEl = $('#recipes');
const hintEl = $('#hint');
const tipEl = $('#tip');

const world = new World(GRID_W, GRID_H);
let tool: Tool = 'select';
let dir: Dir = 0;
const recipeFor: Partial<Record<Kind, number>> = {};
let selected: Ent | null = null;
let speed = 1;
let edited = false;
let savedVersion = -1;
let hover: { x: number; y: number } | null = null;
const cam = { s: 32, ox: 0, oy: 0 };

// ---- Small helpers ---------------------------------------------------------------------------------------------

function itemIcon(id: ItemId, size = 22): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size * 2;
  cv.style.width = cv.style.height = `${size}px`;
  drawItem(cv.getContext('2d')!, id, size, size, size * 1.7);
  cv.title = ITEM_NAMES[id];
  return cv;
}

function kindIcon(kind: Kind, size: number, recipe = 0): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size * 2;
  cv.style.width = cv.style.height = `${size}px`;
  drawKindIcon(cv.getContext('2d')!, kind, size * 2, recipe);
  return cv;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls !== '') node.className = cls;
  if (text !== '') node.textContent = text;
  return node;
}

const elfName = (e: Ent): string => ELVES[(e.x * 7 + e.y * 13) % ELVES.length]!;

function recipeRow(kind: Kind, index: number): HTMLElement {
  const rec = BUILDINGS[kind].recipes[index]!;
  const row = el('span', 'recipe');
  rec.in.forEach((t, i) => {
    if (i > 0) row.append(el('span', 'op', '+'));
    row.append(itemIcon(t));
  });
  if (rec.in.length > 0) row.append(el('span', 'op', '→'));
  if (rec.n > 1) row.append(el('span', 'op', `${rec.n}×`));
  row.append(itemIcon(rec.out), el('span', 'name', ITEM_NAMES[rec.out]));
  return row;
}

// ---- Saving ----------------------------------------------------------------------------------------------------

function save(): void {
  savedVersion = world.version;
  try {
    localStorage.setItem(STORE, JSON.stringify({ ents: world.serialize(), edited }));
  } catch {
    // Private windows and full disks: the factory still works, it is just not kept.
  }
}

function restore(): boolean {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw === null) return false;
    const data = JSON.parse(raw) as { ents?: EntDef[]; edited?: boolean };
    if (!Array.isArray(data.ents)) return false;
    world.load(data.ents);
    edited = data.edited === true;
    return true;
  } catch {
    return false;
  }
}

function loadPreset(name: string): void {
  if (edited && world.ents.length > 0 && !confirm('Replace the factory you built with this one?')) return;
  world.load(name === 'simple' ? simplePreset() : name === 'goldberg' ? goldbergPreset() : []);
  if (name !== 'empty') world.warmUp(name === 'goldberg' ? 200 : 40);
  edited = false;
  select(null);
  setTool(name === 'empty' ? 'supply' : 'select');
  fit();
  save();
}

// ---- Camera ----------------------------------------------------------------------------------------------------

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}

function fit(): void {
  let x0 = 0;
  let y0 = 0;
  let x1 = GRID_W;
  let y1 = GRID_H;
  if (world.ents.length > 0) {
    x0 = y0 = Infinity;
    x1 = y1 = -Infinity;
    for (const e of world.ents) {
      x0 = Math.min(x0, e.x);
      y0 = Math.min(y0, e.y);
      x1 = Math.max(x1, e.x + 1);
      y1 = Math.max(y1, e.y + 1);
    }
    x0 -= 1.5;
    y0 -= 1.5;
    x1 += 1.5;
    y1 += 1.5;
  } else {
    // An empty lot: start close enough to build comfortably.
    x0 = 37;
    x1 = 59;
    y0 = 17;
    y1 = 31;
  }
  // Keep clear of the panels, wherever they ended up at this window size.
  const wide = window.innerWidth > 900;
  const top = app!.querySelector('.top')!.getBoundingClientRect().bottom + 8;
  const low = (wide ? app!.querySelector('.build')! : statsEl).getBoundingClientRect().top - 8;
  const side = wide ? 230 : 8;
  const w = Math.max(200, window.innerWidth - side - 16);
  const h = Math.max(160, low - top);
  cam.s = Math.min(64, Math.max(5, Math.min(w / (x1 - x0), h / (y1 - y0))));
  cam.ox = side + (w - (x1 - x0) * cam.s) / 2 - x0 * cam.s;
  cam.oy = top + (h - (y1 - y0) * cam.s) / 2 - y0 * cam.s;
}

function zoomAt(px: number, py: number, factor: number): void {
  const s = Math.min(90, Math.max(5, cam.s * factor));
  const k = s / cam.s;
  cam.ox = px - (px - cam.ox) * k;
  cam.oy = py - (py - cam.oy) * k;
  cam.s = s;
}

const tileAt = (px: number, py: number): { x: number; y: number } => ({
  x: Math.floor((px - cam.ox) / cam.s),
  y: Math.floor((py - cam.oy) / cam.s),
});

// ---- Tools -----------------------------------------------------------------------------------------------------

function setTool(next: Tool): void {
  tool = next;
  if (tool !== 'select' && selected !== null) select(null);
  for (const b of paletteEl.querySelectorAll<HTMLButtonElement>('button')) b.classList.toggle('on', b.dataset.tool === tool);
  recipesEl.replaceChildren();
  if (tool !== 'select' && tool !== 'erase') {
    const kind = tool;
    BUILDINGS[kind].recipes.forEach((_, i) => {
      const b = el('button', (recipeFor[kind] ?? 0) === i ? 'on' : '');
      b.append(recipeRow(kind, i));
      b.addEventListener('click', () => {
        recipeFor[kind] = i;
        setTool(kind);
      });
      recipesEl.append(b);
    });
  }
  recipesEl.hidden = recipesEl.childElementCount < 2;
  hintEl.textContent =
    tool === 'select'
      ? 'Drag to move around, scroll to zoom. Click a machine to see its elf and change what it makes.'
      : tool === 'erase'
        ? 'Click or drag over things to remove them. Right-click removes with any tool.'
        : tool === 'belt'
          ? 'Drag to lay a belt; it follows your hand. Drag straight across another belt to bridge over it.'
          : `${BUILDINGS[tool].desc} R turns it. It takes parts from any side and pushes out where the arrow points.`;
  canvas.style.cursor = tool === 'select' ? 'grab' : 'crosshair';
}

function buildPalette(): void {
  const add = (id: Tool, label: string, icon: Node, title: string): void => {
    const b = el('button');
    b.dataset.tool = id;
    b.title = title;
    b.append(icon, el('span', '', label));
    b.addEventListener('click', () => setTool(id));
    paletteEl.append(b);
  };
  add('select', 'Look', el('span', 'glyph', '✥'), 'Look around and inspect (Esc)');
  add('erase', 'Remove', el('span', 'glyph', '✕'), 'Remove things (X)');
  paletteEl.append(el('span', 'sep'));
  const logistics: Kind[] = ['belt', 'bridge', 'splitter', 'warehouse'];
  for (const kind of logistics) add(kind, BUILDINGS[kind].name, kindIcon(kind, 34), BUILDINGS[kind].desc);
  paletteEl.append(el('span', 'sep'));
  for (const kind of KINDS) {
    if (!logistics.includes(kind)) add(kind, BUILDINGS[kind].name, kindIcon(kind, 34), BUILDINGS[kind].desc);
  }
}

function buildBook(): void {
  bookEl.replaceChildren();
  const head = el('div', 'head');
  const close = el('button', 'x', '✕');
  close.addEventListener('click', () => (bookEl.hidden = true));
  head.append(el('h2', '', 'How toys are made'), close);
  bookEl.append(head);
  bookEl.append(
    el(
      'p',
      'note',
      'Every toy needs two parts: one painted, one not. Start with supply sleds, end at the sleigh. Wrapping is optional, and Goldberg insists on it. A warehouse between two steps keeps stock, so a slow moment upstream does not stop the bench after it.',
    ),
  );
  for (const kind of KINDS) {
    const b = BUILDINGS[kind];
    if (b.recipes.length === 0) continue;
    const sec = el('section');
    const title = el('h3');
    title.append(kindIcon(kind, 22), document.createTextNode(b.name));
    sec.append(title);
    b.recipes.forEach((_, i) => sec.append(recipeRow(kind, i)));
    bookEl.append(sec);
  }
}

function select(e: Ent | null): void {
  selected = e;
  inspectorEl.hidden = e === null;
  inspectorEl.replaceChildren();
  if (e === null) return;
  const b = BUILDINGS[e.kind];
  const head = el('div', 'head');
  const close = el('button', 'x', '✕');
  close.addEventListener('click', () => select(null));
  head.append(el('h2', '', b.name), close);
  inspectorEl.append(head, el('p', 'note', b.desc));
  if (hasElf(e.kind)) inspectorEl.append(el('p', 'status'));
  if (b.recipes.length > 1) {
    const list = el('div', 'choices');
    b.recipes.forEach((_, i) => {
      const btn = el('button', e.recipe === i ? 'on' : '');
      btn.append(recipeRow(e.kind, i));
      btn.addEventListener('click', () => {
        world.setRecipe(e, i);
        edited = true;
        select(e);
      });
      list.append(btn);
    });
    inspectorEl.append(list);
  }
  const actions = el('div', 'actions');
  const turn = el('button', '', 'Turn (R)');
  turn.addEventListener('click', () => rotate(e));
  const gone = el('button', '', 'Remove');
  gone.addEventListener('click', () => {
    world.remove(e.x, e.y);
    edited = true;
    select(null);
  });
  if (e.kind !== 'sleigh' && e.kind !== 'bridge') actions.append(turn);
  actions.append(gone);
  inspectorEl.append(actions);
  updateStatus();
}

function statusOf(e: Ent): string {
  if (e.kind === 'warehouse') {
    const next = e.store[0];
    return next === undefined
      ? 'has empty shelves'
      : `has ${e.store.length} of ${WAREHOUSE_SIZE} shelves full; next out is a ${ITEM_NAMES[next.t].toLowerCase()}`;
  }
  const rec = world.recipeOf(e);
  if (rec === null) return '';
  if (e.made !== null) return `is making ${rec.n > 1 ? `${rec.n} × ` : ITEM_NAMES[rec.out].endsWith('s') ? '' : 'a '}${ITEM_NAMES[rec.out].toLowerCase()}`;
  if (e.outq.length > rec.n) return `is resting: there is nowhere to put more ${ITEM_NAMES[rec.out].toLowerCase()}`;
  const missing = world.missing(e);
  if (missing.length > 0) return `is waiting for ${missing.map((t) => ITEM_NAMES[t].toLowerCase()).join(' and ')}`;
  return 'is busy';
}

function updateStatus(): void {
  if (selected === null) return;
  const p = inspectorEl.querySelector('.status');
  if (p !== null) p.textContent = `${elfName(selected)} the elf ${statusOf(selected)}.`;
}

function rotate(e: Ent): void {
  e.dir = ((e.dir + 1) % 4) as Dir;
  world.touch();
  edited = true;
}

function placeAt(x: number, y: number): void {
  if (tool === 'select' || tool === 'erase' || !world.inside(x, y)) return;
  const old = world.at(x, y);
  if (old !== null && old.kind === tool && old.dir === dir && old.recipe === (recipeFor[tool] ?? 0)) return;
  world.place(tool, x, y, dir, recipeFor[tool] ?? 0);
  edited = true;
}

function eraseAt(x: number, y: number): void {
  const e = world.at(x, y);
  if (e === null) return;
  if (e === selected) select(null);
  world.remove(x, y);
  edited = true;
}

// Laying a belt by dragging: each tile points at the next one the pointer goes to.
interface BeltDrag {
  x: number;
  y: number;
  enter: number; // the way we came into the current tile, -1 at the start
  crossing: boolean; // the current tile is someone else's belt, running across our path
  ours: boolean; // the current tile is a belt we may turn
}
let beltDrag: BeltDrag | null = null;

function beltEnter(x: number, y: number, d: number): void {
  const e = world.at(x, y);
  const st: BeltDrag = { x, y, enter: d, crossing: false, ours: false };
  if (world.inside(x, y)) {
    if (e === null) {
      world.place('belt', x, y, d < 0 ? dir : d);
      st.ours = true;
      edited = true;
    } else if (e.kind === 'belt') {
      if (d >= 0 && e.dir % 2 !== d % 2) st.crossing = true;
      else {
        if (d >= 0 && e.dir !== d) {
          e.dir = d as Dir;
          world.touch();
        }
        st.ours = true;
      }
    }
  }
  beltDrag = st;
}

function beltTo(tx: number, ty: number): void {
  let guard = 200;
  while (beltDrag !== null && (beltDrag.x !== tx || beltDrag.y !== ty) && guard-- > 0) {
    const st = beltDrag;
    const ddx = tx - st.x;
    const ddy = ty - st.y;
    const d = Math.abs(ddx) >= Math.abs(ddy) ? (ddx > 0 ? 0 : 2) : ddy > 0 ? 1 : 3;
    const e = world.at(st.x, st.y);
    if (e !== null && e.kind === 'belt') {
      if (st.crossing) {
        if (d === st.enter) world.place('bridge', st.x, st.y, 0);
        else {
          e.dir = d as Dir;
          world.touch();
        }
        edited = true;
      } else if (st.ours && e.dir !== d) {
        e.dir = d as Dir;
        world.touch();
        edited = true;
      }
    }
    dir = d as Dir;
    beltEnter(st.x + DX[d]!, st.y + DY[d]!, d);
  }
}

// ---- Pointer and keys ------------------------------------------------------------------------------------------

type Mode = 'none' | 'pan' | 'belt' | 'erase' | 'place' | 'pinch';
let mode: Mode = 'none';
let moved = 0;
const pointers = new Map<number, { x: number; y: number }>();
let pinchDist = 0;

canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

canvas.addEventListener('pointerdown', (ev) => {
  canvas.setPointerCapture(ev.pointerId);
  pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  moved = 0;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchDist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
    mode = 'pinch';
    beltDrag = null;
    return;
  }
  const t = tileAt(ev.clientX, ev.clientY);
  if (ev.button === 2) {
    mode = 'erase';
    eraseAt(t.x, t.y);
  } else if (ev.button === 1 || tool === 'select') {
    mode = 'pan';
    canvas.style.cursor = 'grabbing';
  } else if (tool === 'erase') {
    mode = 'erase';
    eraseAt(t.x, t.y);
  } else if (tool === 'belt') {
    mode = 'belt';
    beltEnter(t.x, t.y, -1);
  } else {
    mode = 'place';
    placeAt(t.x, t.y);
  }
});

canvas.addEventListener('pointermove', (ev) => {
  const prev = pointers.get(ev.pointerId);
  const t = tileAt(ev.clientX, ev.clientY);
  hover = ev.pointerType === 'touch' && mode === 'none' ? null : t;
  if (prev === undefined) {
    showTip(ev.clientX, ev.clientY);
    return;
  }
  const mx = ev.clientX - prev.x;
  const my = ev.clientY - prev.y;
  moved += Math.abs(mx) + Math.abs(my);
  prev.x = ev.clientX;
  prev.y = ev.clientY;
  if (mode === 'pinch' && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
    cam.ox += mx / 2;
    cam.oy += my / 2;
    if (pinchDist > 0) zoomAt((a!.x + b!.x) / 2, (a!.y + b!.y) / 2, dist / pinchDist);
    pinchDist = dist;
  } else if (mode === 'pan') {
    cam.ox += mx;
    cam.oy += my;
  } else if (mode === 'erase') eraseAt(t.x, t.y);
  else if (mode === 'belt') beltTo(t.x, t.y);
  tipEl.hidden = true;
});

function pointerEnd(ev: PointerEvent): void {
  pointers.delete(ev.pointerId);
  if (mode === 'pan' && moved < 5 && tool === 'select' && ev.button === 0) {
    const t = tileAt(ev.clientX, ev.clientY);
    const e = world.at(t.x, t.y);
    select(e !== null && e.kind !== 'belt' ? e : null);
  }
  if (pointers.size === 0) {
    mode = 'none';
    beltDrag = null;
    canvas.style.cursor = tool === 'select' ? 'grab' : 'crosshair';
  }
}
canvas.addEventListener('pointerup', pointerEnd);
canvas.addEventListener('pointercancel', pointerEnd);
canvas.addEventListener('pointerleave', () => {
  hover = null;
  tipEl.hidden = true;
});

canvas.addEventListener(
  'wheel',
  (ev) => {
    ev.preventDefault();
    zoomAt(ev.clientX, ev.clientY, Math.exp(-ev.deltaY * 0.0015));
  },
  { passive: false },
);

function showTip(px: number, py: number): void {
  const t = tileAt(px, py);
  const e = world.at(t.x, t.y);
  if (e === null || e.kind === 'belt' || tool !== 'select') {
    tipEl.hidden = true;
    return;
  }
  tipEl.textContent = hasElf(e.kind)
    ? `${BUILDINGS[e.kind].name}: ${elfName(e)} ${statusOf(e)}`
    : BUILDINGS[e.kind].name;
  tipEl.hidden = false;
  tipEl.style.left = `${Math.min(px + 14, window.innerWidth - 260)}px`;
  tipEl.style.top = `${py + 16}px`;
}

function setSpeed(next: number): void {
  speed = next;
  for (const b of app!.querySelectorAll<HTMLButtonElement>('#speed button'))
    b.classList.toggle('on', Number(b.dataset.speed) === speed);
}

window.addEventListener('keydown', (ev) => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const key = ev.key.toLowerCase();
  if (key === 'r') {
    const under = hover === null ? null : world.at(hover.x, hover.y);
    if (tool === 'select' && (selected ?? under) !== null) rotate((selected ?? under)!);
    else dir = ((dir + 1) % 4) as Dir;
  } else if (key === 'escape') {
    setTool('select');
    select(null);
  } else if (key === 'x') setTool('erase');
  else if (key === 'delete' || key === 'backspace') {
    if (selected !== null) eraseAt(selected.x, selected.y);
  } else if (key === 'f') fit();
  else if (key === 'q') {
    // Pick up whatever is under the pointer as the thing to build next.
    const under = hover === null ? null : world.at(hover.x, hover.y);
    if (under !== null) {
      recipeFor[under.kind] = under.recipe;
      dir = under.dir;
      setTool(under.kind);
    }
  } else if (key === ' ') {
    ev.preventDefault();
    setSpeed(speed === 0 ? 1 : 0);
  }
});

// ---- Drawing the floor -----------------------------------------------------------------------------------------

let feedVersion = -1;
let feeds = new Map<Ent, Dir[]>();
let machines: Ent[] = [];

/** For each belt, the ways things come into it, so corners and joins are drawn where they really are. */
function computeFeeds(): void {
  feeds = new Map();
  machines = world.ents.filter((e) => e.kind !== 'belt' && e.kind !== 'bridge').sort((a, b) => a.y - b.y || a.x - b.x);
  for (const e of world.ents) {
    if (e.kind !== 'belt') continue;
    const list: Dir[] = [];
    for (let d = 0 as number; d < 4; d++) {
      if (d === opp(e.dir)) continue;
      const n = world.at(e.x - DX[d]!, e.y - DY[d]!);
      if (n === null) continue;
      const feedsUs =
        n.kind === 'bridge'
          ? d === e.dir
          : n.kind === 'splitter' || n.kind === 'warehouse'
            ? d !== opp(n.dir)
            : n.kind === 'sleigh'
              ? false
              : n.dir === d;
      if (feedsUs) list.push(d as Dir);
    }
    if (list.length === 0) {
      const behind = world.at(e.x - DX[e.dir], e.y - DY[e.dir]);
      const side = [1, 3].map((k) => ((e.dir + k) % 4) as Dir).find((d) => world.at(e.x - DX[d], e.y - DY[d])?.kind === 'bridge');
      list.push(behind === null && side !== undefined ? side : e.dir);
    }
    feeds.set(e, list);
  }
  feedVersion = world.version;
}

function beltPath(x: number, y: number, from: number, to: number): void {
  const cx = x + 0.5;
  const cy = y + 0.5;
  ctx.moveTo(cx - DX[from]! * 0.5, cy - DY[from]! * 0.5);
  if (from !== to) ctx.lineTo(cx, cy);
  ctx.lineTo(cx + DX[to]! * 0.5, cy + DY[to]! * 0.5);
}

function slotPos(e: Ent, s: Slot, to: number): [number, number] {
  const cx = e.x + 0.5;
  const cy = e.y + 0.5;
  if (s.p < 0.5) {
    const k = 0.5 - s.p;
    return [cx - DX[s.from] * k, cy - DY[s.from] * k];
  }
  const k = s.p - 0.5;
  return [cx + DX[to]! * k, cy + DY[to]! * k];
}

function strokeBelts(paths: () => void, lift: boolean): void {
  const dash = 0.25;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  ctx.setLineDash([]);
  if (lift) {
    ctx.strokeStyle = 'rgba(20,30,50,0.35)';
    ctx.lineWidth = 0.86;
    ctx.beginPath();
    paths();
    ctx.stroke();
  }
  ctx.strokeStyle = lift ? '#8b1e2d' : '#1f252e';
  ctx.lineWidth = lift ? 0.74 : 0.7;
  ctx.beginPath();
  paths();
  ctx.stroke();
  ctx.strokeStyle = '#465061';
  ctx.lineWidth = 0.56;
  ctx.beginPath();
  paths();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.setLineDash([0.07, dash - 0.07]);
  ctx.lineDashOffset = -((world.time * BELT_SPEED) % dash);
  ctx.beginPath();
  paths();
  ctx.stroke();
  ctx.setLineDash([]);
}

function draw(): void {
  if (feedVersion !== world.version) computeFeeds();
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.width;
  const H = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#16332c';
  ctx.fillRect(0, 0, W, H);
  ctx.setTransform(cam.s * dpr, 0, 0, cam.s * dpr, cam.ox * dpr, cam.oy * dpr);

  // The snowy floor.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.roundRect(-0.2, 0, GRID_W + 0.6, GRID_H + 0.6, 0.8);
  ctx.fill();
  ctx.fillStyle = '#e9f1f7';
  ctx.beginPath();
  ctx.roundRect(-0.3, -0.3, GRID_W + 0.6, GRID_H + 0.6, 0.8);
  ctx.fill();
  if (cam.s > 13) {
    ctx.fillStyle = '#cbd9e6';
    const r = 0.045;
    for (let y = 0; y <= GRID_H; y++) for (let x = 0; x <= GRID_W; x++) ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Belts on the ground, bridges' lower halves included.
  strokeBelts(() => {
    for (const e of world.ents) {
      if (e.kind === 'belt') for (const f of feeds.get(e) ?? [e.dir]) beltPath(e.x, e.y, f, e.dir);
      else if (e.kind === 'bridge') beltPath(e.x, e.y, 0, 0);
    }
  }, false);

  // Direction marks.
  ctx.fillStyle = 'rgba(244,211,94,0.75)';
  if (cam.s > 16) {
    for (const e of world.ents) {
      if (e.kind !== 'belt' || e.slot !== null) continue;
      ctx.save();
      ctx.translate(e.x + 0.5, e.y + 0.5);
      ctx.rotate((e.dir * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(-0.08, -0.13);
      ctx.lineTo(0.1, 0);
      ctx.lineTo(-0.08, 0.13);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  const size = 0.5;
  for (const e of world.ents) {
    if (e.kind === 'belt' && e.slot !== null) {
      const [x, y] = slotPos(e, e.slot, e.dir);
      drawItem(ctx, e.slot.it.t, x, y, size);
    } else if (e.kind === 'bridge' && e.cross[0] !== null) {
      const s = e.cross[0];
      const [x, y] = slotPos(e, s, s.from);
      drawItem(ctx, s.it.t, x, y, size);
    }
  }

  // Bridges' upper halves, and what rides over them.
  strokeBelts(() => {
    for (const e of world.ents) if (e.kind === 'bridge') beltPath(e.x, e.y, 1, 1);
  }, true);
  for (const e of world.ents) {
    const s = e.kind === 'bridge' ? e.cross[1] : null;
    if (s === null) continue;
    const [x, y] = slotPos(e, s, s.from);
    drawItem(ctx, s.it.t, x, y, size);
  }

  // Machines, top row first so elves overlap the row behind them.
  for (const e of machines) {
    drawMachine(
      ctx,
      {
        kind: e.kind,
        dir: e.dir,
        recipe: e.recipe,
        working: e.made !== null,
        prog: e.kind === 'sleigh' ? (world.last === null ? 9 : world.time - world.last.at) : e.prog,
        time: world.time + e.x * 0.37 + e.y * 0.61,
        lamp: e.made !== null ? 1 : e.busy > 0.5 ? 1 : e.waiting >= e.resting ? 2 : 3,
        fill: e.store.length / WAREHOUSE_SIZE,
        item: e.store[0]?.t,
      },
      e.x,
      e.y,
      1,
    );
  }

  if (selected !== null) {
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 0.08;
    ctx.setLineDash([0.2, 0.12]);
    ctx.lineDashOffset = -performance.now() / 400;
    ctx.strokeRect(selected.x - 0.04, selected.y - 0.04, 1.08, 1.08);
    ctx.setLineDash([]);
  }

  // What the current tool would do here.
  if (hover !== null && world.inside(hover.x, hover.y) && mode !== 'pan' && mode !== 'pinch') {
    if (tool === 'erase') {
      ctx.fillStyle = 'rgba(210,58,58,0.35)';
      ctx.fillRect(hover.x, hover.y, 1, 1);
    } else if (tool !== 'select') {
      ctx.globalAlpha = 0.6;
      if (tool === 'belt' || tool === 'bridge') {
        ctx.strokeStyle = '#465061';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        beltPath(hover.x, hover.y, dir, dir);
        if (tool === 'bridge') beltPath(hover.x, hover.y, dir + 1 & 3, dir + 1 & 3);
        ctx.stroke();
        ctx.fillStyle = '#f4d35e';
        ctx.save();
        ctx.translate(hover.x + 0.5, hover.y + 0.5);
        ctx.rotate((dir * Math.PI) / 2);
        ctx.beginPath();
        ctx.moveTo(-0.1, -0.16);
        ctx.lineTo(0.14, 0);
        ctx.lineTo(-0.1, 0.16);
        ctx.fill();
        ctx.restore();
      } else {
        drawMachine(
          ctx,
          { kind: tool, dir, recipe: recipeFor[tool] ?? 0, working: false, prog: 9, time: 0 },
          hover.x,
          hover.y,
          1,
        );
      }
      ctx.globalAlpha = 1;
    }
  }
}

// ---- The numbers -----------------------------------------------------------------------------------------------

function verdict(avg: number): string {
  if (world.total === 0) return 'Nothing delivered yet';
  if (avg < 25) return 'Suspiciously sensible';
  if (avg < 60) return 'Mildly fussy';
  if (avg < 120) return 'Properly convoluted';
  if (avg < 300) return 'Goldberg-certified';
  return 'Goldberg wept with pride';
}

let statRows: { count: HTMLElement; wrapped: HTMLElement }[] = [];
let statBits: Record<string, HTMLElement> = {};

function buildStats(): void {
  statsEl.replaceChildren(el('h2', '', 'On the sleigh'));
  statRows = TOYS.map((toy, i) => {
    const row = el('div', 'row');
    const count = el('b', '', '0');
    const wrapped = el('small');
    row.append(itemIcon(toy, 26), el('span', '', `${ITEM_NAMES[toy]}s`), count, wrapped);
    wrapped.append(document.createTextNode(''), itemIcon(GIFTS[i]!, 16));
    statsEl.append(row);
    return { count, wrapped };
  });
  const bit = (key: string, label: string): void => {
    const row = el('div', 'fact');
    const value = el('b');
    row.append(el('span', '', label), value);
    statsEl.append(row);
    statBits[key] = value;
  };
  statsEl.append(el('h2', '', 'Goldberg meter'));
  const meter = el('div', 'meter');
  const fill = el('i');
  meter.append(fill);
  const label = el('p', 'verdict');
  statsEl.append(meter, label);
  statBits.fill = fill;
  statBits.verdict = label;
  bit('rate', 'Toys per minute');
  bit('belt', 'Belt ridden per toy');
  bit('hands', 'Elves per toy');
  bit('staff', 'Elves on shift');
  bit('belts', 'Belt laid');
}

function updateStats(): void {
  TOYS.forEach((toy, i) => {
    const plain = world.delivered[toy] ?? 0;
    const gift = world.delivered[GIFTS[i]!] ?? 0;
    const row = statRows[i]!;
    row.count.textContent = String(plain + gift);
    row.wrapped.firstChild!.textContent = `${gift} `;
    row.wrapped.style.visibility = gift > 0 ? 'visible' : 'hidden';
  });
  const avg = world.total === 0 ? 0 : world.sumD / world.total;
  statBits.fill!.style.width = `${Math.min(100, (avg / 400) * 100)}%`;
  statBits.verdict!.textContent = verdict(avg);
  statBits.rate!.textContent = String(world.perMinute());
  statBits.belt!.textContent = world.total === 0 ? '–' : `${avg.toFixed(0)} tiles`;
  statBits.hands!.textContent = world.total === 0 ? '–' : (world.sumE / world.total).toFixed(1);
  statBits.staff!.textContent = String(world.ents.filter((e) => hasElf(e.kind)).length);
  statBits.belts!.textContent = `${world.ents.filter((e) => e.kind === 'belt' || e.kind === 'bridge').length} tiles`;
}

// ---- The foreman's board ---------------------------------------------------------------------------------------

const iconCache = new Map<ItemId, string>();
function itemImg(id: ItemId): HTMLImageElement {
  let url = iconCache.get(id);
  if (url === undefined) {
    url = itemIcon(id, 20).toDataURL();
    iconCache.set(id, url);
  }
  const img = el('img');
  img.src = url;
  img.width = img.height = 20;
  img.alt = '';
  return img;
}

function bar(parts: [number, string][]): HTMLElement {
  const wrap = el('div', 'bar');
  for (const [share, cls] of parts) {
    const seg = el('i', cls);
    seg.style.width = `${Math.max(0, Math.min(1, share)) * 100}%`;
    wrap.append(seg);
  }
  return wrap;
}

/** Every kind of work in the factory: how many elves do it and how their time goes. And every stock. */
function updateBoard(): void {
  if (boardEl.hidden) return;
  interface Group {
    kind: Kind;
    out: ItemId;
    count: number;
    busy: number;
    waiting: number;
    resting: number;
    lack: Map<ItemId, number>;
  }
  const groups = new Map<string, Group>();
  const stock = new Map<ItemId | 'empty', { count: number; held: number }>();
  for (const e of world.ents) {
    if (e.kind === 'warehouse') {
      const key = e.store[0]?.t ?? 'empty';
      const s = stock.get(key) ?? { count: 0, held: 0 };
      s.count++;
      s.held += e.store.length;
      stock.set(key, s);
      continue;
    }
    const rec = world.recipeOf(e);
    if (rec === null) continue;
    const key = `${e.kind}:${e.recipe}`;
    let g = groups.get(key);
    if (g === undefined) {
      g = { kind: e.kind, out: rec.out, count: 0, busy: 0, waiting: 0, resting: 0, lack: new Map() };
      groups.set(key, g);
    }
    g.count++;
    g.busy += e.busy;
    g.waiting += e.waiting;
    g.resting += e.resting;
    if (e.waiting > 0.15 && e.lack !== null) g.lack.set(e.lack, (g.lack.get(e.lack) ?? 0) + 1);
  }
  const list = [...groups.values()].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));
  const short = list.filter((g) => g.waiting / g.count > 0.15 && g.kind !== 'supply');

  const head = el('div', 'head');
  const close = el('button', 'x', '✕');
  close.addEventListener('click', () => (boardEl.hidden = true));
  head.append(el('h2', '', 'Foreman’s board'), close);
  const verdictEl = el('p', short.length === 0 ? 'verdict' : 'verdict bad');
  if (list.length === 0) verdictEl.textContent = 'Nobody works here yet.';
  else if (short.length === 0) verdictEl.textContent = 'No bottleneck: nobody is kept waiting.';
  else {
    const worst = short.sort((a, b) => b.waiting / b.count - a.waiting / a.count)[0]!;
    const what = [...worst.lack.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    verdictEl.textContent = `Bottleneck: ${BUILDINGS[worst.kind].name.toLowerCase()}s making ${ITEM_NAMES[worst.out].toLowerCase()} wait ${Math.round((worst.waiting / worst.count) * 100)}% of the time${what === undefined ? '' : ` for ${ITEM_NAMES[what].toLowerCase()}`}.`;
  }
  const legend = el('p', 'legend');
  legend.append(el('i', 'busy'), 'working ', el('i', 'waiting'), 'waiting for parts ', el('i', 'resting'), 'resting, stock is full');
  const kids: Node[] = [head, verdictEl, legend];

  if (stock.size > 0) {
    kids.push(el('h3', '', 'In stock'));
    for (const [key, s] of stock) {
      const row = el('div', 'work');
      const label = el('span', 'who');
      if (key !== 'empty') label.append(itemImg(key));
      label.append(`${key === 'empty' ? 'Empty' : ITEM_NAMES[key]}${s.count > 1 ? ` (${s.count} warehouses)` : ''}`);
      row.append(label, el('b', '', `${s.held}/${s.count * WAREHOUSE_SIZE}`), bar([[s.held / (s.count * WAREHOUSE_SIZE), 'stock']]));
      kids.push(row);
    }
  }
  if (list.length > 0) kids.push(el('h3', '', 'At work'));
  for (const g of list) {
    const row = el('div', 'work');
    const label = el('span', 'who');
    label.append(itemImg(g.out), `${g.count} × ${BUILDINGS[g.kind].name}`, el('small', '', ITEM_NAMES[g.out].toLowerCase()));
    row.append(
      label,
      el('b', '', `${Math.round((g.busy / g.count) * 100)}%`),
      bar([
        [g.busy / g.count, 'busy'],
        [g.waiting / g.count, 'waiting'],
        [g.resting / g.count, 'resting'],
      ]),
    );
    row.title = `${BUILDINGS[g.kind].name} making ${ITEM_NAMES[g.out].toLowerCase()}`;
    kids.push(row);
  }
  const scroll = boardEl.scrollTop;
  boardEl.replaceChildren(...kids);
  boardEl.scrollTop = scroll;
}

// ---- Start -----------------------------------------------------------------------------------------------------

buildPalette();
buildBook();
buildStats();
setTool('select');
setSpeed(1);
resize();

for (const b of app.querySelectorAll<HTMLButtonElement>('#presets button'))
  b.addEventListener('click', () => loadPreset(b.dataset.preset ?? 'empty'));
for (const b of app.querySelectorAll<HTMLButtonElement>('#speed button'))
  b.addEventListener('click', () => setSpeed(Number(b.dataset.speed)));
$('#fit').addEventListener('click', fit);
$('#bookBtn').addEventListener('click', () => {
  bookEl.hidden = !bookEl.hidden;
  boardEl.hidden = true;
});
$('#boardBtn').addEventListener('click', () => {
  boardEl.hidden = !boardEl.hidden;
  bookEl.hidden = true;
  updateBoard();
});
window.addEventListener('resize', () => {
  resize();
  fit();
});

// ?preset=goldberg (or simple, empty) opens that factory whatever was saved, so a link can show one.
const asked = new URLSearchParams(location.search).get('preset');
if (asked === 'simple' || asked === 'goldberg' || asked === 'empty') {
  edited = false;
  loadPreset(asked);
} else if (restore()) {
  world.warmUp(world.ents.length > 0 ? 30 : 0);
  fit();
  savedVersion = world.version;
} else loadPreset('simple');
updateStats();

// For poking at the factory from the browser console.
Object.assign(window, { factory: { world, cam } });

// The page icon: an elf.
{
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  drawElf(cv.getContext('2d')!, 32, 40, 62, 0, false);
  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = cv.toDataURL();
  document.head.append(link);
}

let lastFrame = performance.now();
let carry = 0;
let lastStats = 0;
let boardTick = 0;
const STEP = 1 / 60;

function frame(now: number): void {
  const elapsed = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  carry += elapsed * speed;
  while (carry >= STEP) {
    world.step(STEP);
    carry -= STEP;
  }
  draw();
  if (now - lastStats > 250) {
    lastStats = now;
    updateStats();
    updateStatus();
    if (++boardTick % 2 === 0) updateBoard();
    if (world.version !== savedVersion) save();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
