// The factory itself: what can be built, what each machine makes, and how things move. No drawing in here.

export type Dir = 0 | 1 | 2 | 3; // east, south, west, north
export const DX = [1, 0, -1, 0] as const;
export const DY = [0, 1, 0, -1] as const;
export const opp = (d: number): Dir => ((d + 2) % 4) as Dir;

export const ITEM_NAMES = {
  log: 'Log',
  ore: 'Tin ore',
  wool: 'Wool',
  berries: 'Holly berries',
  plank: 'Plank',
  ingot: 'Tin ingot',
  cloth: 'Cloth',
  paint: 'Red paint',
  dollBody: 'Doll body',
  wheels: 'Wheels',
  rifle: 'Tiny rifle',
  soldierBlank: 'Tin soldier (bare)',
  carBody: 'Car body (bare)',
  dress: 'Doll dress',
  ribbon: 'Ribbon',
  soldierPainted: 'Painted soldier',
  dollPainted: 'Painted doll',
  carPainted: 'Painted car body',
  soldier: 'Toy soldier',
  doll: 'Doll',
  car: 'Toy car',
  giftSoldier: 'Wrapped toy soldier',
  giftDoll: 'Wrapped doll',
  giftCar: 'Wrapped toy car',
} as const;
export type ItemId = keyof typeof ITEM_NAMES;

export const TOYS: readonly ItemId[] = ['soldier', 'doll', 'car'];
export const GIFTS: readonly ItemId[] = ['giftSoldier', 'giftDoll', 'giftCar'];
const DELIVERABLE = new Set<ItemId>([...TOYS, ...GIFTS]);

export interface Recipe {
  in: ItemId[];
  out: ItemId;
  n: number; // how many come out of one go
  time: number; // seconds of elf work
}

export const KINDS = [
  'belt',
  'bridge',
  'splitter',
  'supply',
  'sawmill',
  'smelter',
  'loom',
  'mixer',
  'lathe',
  'press',
  'sewing',
  'painter',
  'assembler',
  'wrapper',
  'sleigh',
  'warehouse', // new kinds go at the end: saved factories store a kind as its place in this list
] as const;
export type Kind = (typeof KINDS)[number];

export interface Building {
  name: string;
  desc: string;
  color: string;
  recipes: Recipe[];
}

const r = (out: ItemId, time: number, ...ins: ItemId[]): Recipe => ({ in: ins, out, n: 1, time });
const batch = (n: number, out: ItemId, time: number, ...ins: ItemId[]): Recipe => ({ in: ins, out, n, time });

export const BUILDINGS: Record<Kind, Building> = {
  belt: { name: 'Conveyor belt', desc: 'Carries things one way. Drag to lay a line.', color: '#3b4452', recipes: [] },
  bridge: { name: 'Belt bridge', desc: 'Lets two belts cross without mixing.', color: '#5a6677', recipes: [] },
  splitter: {
    name: 'Splitter',
    desc: 'Deals what comes in from behind out to the front and both sides in turn.',
    color: '#c9a227',
    recipes: [],
  },
  supply: {
    name: 'Supply sled',
    desc: 'An elf unloads raw material from the forest.',
    color: '#8a6a4a',
    recipes: [r('log', 1.2), r('ore', 1.2), r('wool', 1.2), r('berries', 1.2)],
  },
  sawmill: {
    name: 'Sawmill',
    desc: 'Saws each log into two planks.',
    color: '#b9824a',
    recipes: [batch(2, 'plank', 1.2, 'log')],
  },
  smelter: {
    name: 'Tin smelter',
    desc: 'Melts each lump of tin ore into two ingots.',
    color: '#c2552d',
    recipes: [batch(2, 'ingot', 1.2, 'ore')],
  },
  loom: {
    name: 'Loom',
    desc: 'Weaves each bale of wool into two cloths.',
    color: '#7d6bb5',
    recipes: [batch(2, 'cloth', 1.2, 'wool')],
  },
  mixer: {
    name: 'Paint kettle',
    desc: 'Boils holly berries into red paint, four pots at a time.',
    color: '#b83250',
    recipes: [batch(4, 'paint', 1.4, 'berries')],
  },
  lathe: {
    name: 'Lathe',
    desc: 'Turns planks into wooden parts.',
    color: '#d19a3f',
    recipes: [r('dollBody', 2, 'plank'), r('wheels', 2, 'plank'), r('rifle', 2, 'plank')],
  },
  press: {
    name: 'Tin press',
    desc: 'Stamps ingots into tin parts.',
    color: '#7f8c9b',
    recipes: [r('soldierBlank', 2, 'ingot'), r('carBody', 2, 'ingot')],
  },
  sewing: {
    name: 'Sewing table',
    desc: 'Sews a dress from a cloth, or cuts a cloth into four ribbons.',
    color: '#d06aa3',
    recipes: [r('dress', 2, 'cloth'), batch(4, 'ribbon', 1.4, 'cloth')],
  },
  painter: {
    name: 'Paint booth',
    desc: 'Paints a bare part red.',
    color: '#3f8fc4',
    recipes: [
      r('soldierPainted', 2, 'soldierBlank', 'paint'),
      r('dollPainted', 2, 'dollBody', 'paint'),
      r('carPainted', 2, 'carBody', 'paint'),
    ],
  },
  assembler: {
    name: 'Assembly bench',
    desc: 'Puts two parts together into a finished toy.',
    color: '#2f9e6b',
    recipes: [
      r('soldier', 2, 'soldierPainted', 'rifle'),
      r('doll', 2, 'dollPainted', 'dress'),
      r('car', 2, 'carPainted', 'wheels'),
    ],
  },
  wrapper: {
    name: 'Wrapping station',
    desc: 'Wraps a finished toy and ties a ribbon on it.',
    color: '#d9a441',
    recipes: [
      r('giftSoldier', 2, 'soldier', 'ribbon'),
      r('giftDoll', 2, 'doll', 'ribbon'),
      r('giftCar', 2, 'car', 'ribbon'),
    ],
  },
  sleigh: {
    name: "Santa's sleigh",
    desc: 'Takes finished toys and wrapped presents, from any side.',
    color: '#c22f2f',
    recipes: [],
  },
  warehouse: {
    name: 'Warehouse',
    desc: 'Keeps up to 48 things in stock and deals them out to the front and both sides, so nothing downstream runs dry.',
    color: '#2f8c8c',
    recipes: [],
  },
};

export const WAREHOUSE_SIZE = 48;

export const hasElf = (k: Kind): boolean => BUILDINGS[k].recipes.length > 0 || k === 'warehouse';

export interface Item {
  t: ItemId;
  d: number; // belt tiles travelled, counting everything that went into it
  e: number; // elves who worked on it
}

export interface Slot {
  it: Item;
  p: number; // 0 at the edge it came in by, 1 at the edge it leaves by
  from: Dir; // the way it was moving when it came in
}

export interface Ent {
  kind: Kind;
  x: number;
  y: number;
  dir: Dir;
  recipe: number;
  slot: Slot | null; // belt, splitter
  cross: [Slot | null, Slot | null]; // bridge: east-west, north-south
  inbuf: Partial<Record<ItemId, Item[]>>;
  outq: Item[]; // finished, waiting to leave
  store: Item[]; // warehouse: what is in stock, oldest first
  made: Item | null; // what is being worked on
  prog: number;
  rr: number; // splitter, warehouse: which way goes next
  blocked: number; // seconds the output has been stuck
  // How the last quarter of a minute or so was spent, each 0..1, for the foreman's board.
  busy: number; // working
  waiting: number; // idle for lack of a part
  resting: number; // idle because there is nowhere to put more
  lack: ItemId | null; // the part last found missing
}

export type EntDef = [kind: number, x: number, y: number, dir: number, recipe: number];

export const BELT_SPEED = 2.5; // tiles per second
const BUF = 2;

export interface Delivery {
  t: ItemId;
  d: number;
  e: number;
  at: number;
}

export class World {
  readonly w: number;
  readonly h: number;
  grid: (Ent | null)[];
  ents: Ent[] = [];
  order: Ent[] = [];
  dirty = true;
  version = 0; // goes up whenever something is built or removed
  time = 0;
  delivered: Partial<Record<ItemId, number>> = {};
  total = 0;
  sumD = 0;
  sumE = 0;
  last: Delivery | null = null;
  recent: number[] = [];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.grid = new Array<Ent | null>(w * h).fill(null);
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  at(x: number, y: number): Ent | null {
    if (!this.inside(x, y)) return null;
    return this.grid[y * this.w + x] ?? null;
  }

  place(kind: Kind, x: number, y: number, dir: number, recipe = 0): Ent | null {
    if (!this.inside(x, y)) return null;
    this.remove(x, y);
    const n = BUILDINGS[kind].recipes.length;
    const e: Ent = {
      kind,
      x,
      y,
      dir: (((dir % 4) + 4) % 4) as Dir,
      recipe: n > 0 ? Math.min(Math.max(recipe, 0), n - 1) : 0,
      slot: null,
      cross: [null, null],
      inbuf: {},
      outq: [],
      store: [],
      made: null,
      prog: 0,
      rr: 0,
      blocked: 0,
      busy: 0,
      waiting: 0,
      resting: 0,
      lack: null,
    };
    this.grid[y * this.w + x] = e;
    this.ents.push(e);
    this.touch();
    return e;
  }

  remove(x: number, y: number): boolean {
    const e = this.at(x, y);
    if (e === null) return false;
    this.grid[y * this.w + x] = null;
    this.ents.splice(this.ents.indexOf(e), 1);
    this.touch();
    return true;
  }

  touch(): void {
    this.dirty = true;
    this.version++;
  }

  setRecipe(e: Ent, recipe: number): void {
    if (e.recipe === recipe) return;
    e.recipe = recipe;
    e.inbuf = {};
    e.outq = [];
    e.made = null;
    e.prog = 0;
    this.version++;
  }

  clear(): void {
    this.grid.fill(null);
    this.ents = [];
    this.touch();
    this.resetStats();
  }

  resetStats(): void {
    this.delivered = {};
    this.total = 0;
    this.sumD = 0;
    this.sumE = 0;
    this.last = null;
    this.recent = [];
  }

  load(defs: EntDef[]): void {
    this.clear();
    for (const [k, x, y, dir, recipe] of defs) {
      const kind = KINDS[k];
      if (kind !== undefined) this.place(kind, x, y, dir, recipe);
    }
  }

  serialize(): EntDef[] {
    return this.ents.map((e) => [KINDS.indexOf(e.kind), e.x, e.y, e.dir, e.recipe]);
  }

  recipeOf(e: Ent): Recipe | null {
    return BUILDINGS[e.kind].recipes[e.recipe] ?? null;
  }

  /** What a machine is still waiting for, if anything. */
  missing(e: Ent): ItemId[] {
    const rec = this.recipeOf(e);
    if (rec === null) return [];
    return rec.in.filter((t) => (e.inbuf[t]?.length ?? 0) === 0);
  }

  perMinute(): number {
    return this.recent.length;
  }

  private accept(target: Ent, it: Item, dir: Dir): boolean {
    switch (target.kind) {
      case 'belt':
      case 'splitter':
        if (target.slot !== null || dir === opp(target.dir)) return false;
        target.slot = { it, p: 0, from: dir };
        return true;
      case 'bridge': {
        const axis = dir % 2;
        if (target.cross[axis] !== null) return false;
        target.cross[axis] = { it, p: 0, from: dir };
        return true;
      }
      case 'sleigh':
        if (!DELIVERABLE.has(it.t)) return false;
        this.deliver(it);
        return true;
      case 'warehouse':
        if (target.store.length >= WAREHOUSE_SIZE) return false;
        target.store.push(it);
        return true;
      default: {
        const rec = this.recipeOf(target);
        if (rec === null || !rec.in.includes(it.t)) return false;
        const buf = (target.inbuf[it.t] ??= []);
        if (buf.length >= BUF) return false;
        buf.push(it);
        return true;
      }
    }
  }

  private deliver(it: Item): void {
    this.delivered[it.t] = (this.delivered[it.t] ?? 0) + 1;
    this.total++;
    this.sumD += it.d;
    this.sumE += it.e;
    this.last = { ...it, at: this.time };
    this.recent.push(this.time);
  }

  private push(e: Ent, it: Item, dir: Dir): boolean {
    const target = this.at(e.x + DX[dir], e.y + DY[dir]);
    return target !== null && this.accept(target, it, dir);
  }

  /** Downstream first, so a full belt moves as one. */
  private sort(): void {
    const seen = new Set<Ent>();
    const order: Ent[] = [];
    const visit = (e: Ent): void => {
      if (seen.has(e)) return;
      seen.add(e);
      const dirs: number[] =
        e.kind === 'bridge'
          ? [0, 1, 2, 3]
          : e.kind === 'splitter' || e.kind === 'warehouse'
            ? [e.dir, e.dir + 1, e.dir + 3]
            : [e.dir];
      for (const d of dirs) {
        const n = this.at(e.x + DX[d % 4]!, e.y + DY[d % 4]!);
        if (n !== null) visit(n);
      }
      order.push(e);
    };
    for (const e of this.ents) visit(e);
    this.order = order;
    this.dirty = false;
  }

  step(dt: number): void {
    if (this.dirty) this.sort();
    this.time += dt;
    while (this.recent.length > 0 && this.recent[0]! < this.time - 60) this.recent.shift();
    const move = BELT_SPEED * dt;
    for (const e of this.order) {
      switch (e.kind) {
        case 'belt': {
          const s = e.slot;
          if (s === null) break;
          s.p += move;
          if (s.p >= 1) {
            if (this.push(e, s.it, e.dir)) {
              s.it.d++;
              e.slot = null;
            } else s.p = 1;
          }
          break;
        }
        case 'bridge':
          for (let a = 0; a < 2; a++) {
            const s = e.cross[a];
            if (s == null) continue;
            s.p += move;
            if (s.p >= 1) {
              if (this.push(e, s.it, s.from)) {
                s.it.d++;
                e.cross[a] = null;
              } else s.p = 1;
            }
          }
          break;
        case 'splitter': {
          const s = e.slot;
          if (s === null) break;
          s.p += move;
          if (s.p < 1) break;
          s.p = 1;
          const ways = [e.dir, e.dir + 1, e.dir + 3];
          for (let i = 0; i < 3; i++) {
            const k = (e.rr + i) % 3;
            if (this.push(e, s.it, (ways[k]! % 4) as Dir)) {
              s.it.d++;
              e.slot = null;
              e.rr = (k + 1) % 3;
              break;
            }
          }
          break;
        }
        case 'sleigh':
          break;
        case 'warehouse': {
          // One thing a tick to each way out that will take it, starting with a different way each time.
          const ways = [e.dir, e.dir + 1, e.dir + 3];
          for (let i = 0; i < 3 && e.store.length > 0; i++) {
            const it = e.store[0]!;
            if (this.push(e, it, (ways[(e.rr + i) % 3]! % 4) as Dir)) e.store.shift();
          }
          e.rr = (e.rr + 1) % 3;
          break;
        }
        default: {
          const rec = this.recipeOf(e);
          if (rec === null) break;
          // Room for one finished batch besides the one being made, so work and loading the belt overlap.
          const room = e.outq.length <= rec.n;
          if (e.made === null && room && rec.in.every((t) => (e.inbuf[t]?.length ?? 0) > 0)) {
            let d = 0;
            let elves = 1;
            for (const t of rec.in) {
              const used = e.inbuf[t]!.shift()!;
              d += used.d;
              elves += used.e;
            }
            e.made = { t: rec.out, d, e: elves };
            e.prog = 0;
          }
          const state = e.made !== null ? 0 : room ? 1 : 2;
          if (state === 1) e.lack = rec.in.find((t) => (e.inbuf[t]?.length ?? 0) === 0) ?? e.lack;
          if (e.made !== null) {
            e.prog += dt / rec.time;
            if (e.prog >= 1) {
              for (let i = 0; i < rec.n; i++) e.outq.push({ ...e.made });
              e.made = null;
              e.prog = 0;
            }
          }
          if (e.outq.length > 0) {
            if (this.push(e, e.outq[0]!, e.dir)) {
              e.outq.shift();
              e.blocked = 0;
            } else e.blocked += dt;
          }
          const k = Math.min(1, dt / 15);
          e.busy += ((state === 0 ? 1 : 0) - e.busy) * k;
          e.waiting += ((state === 1 ? 1 : 0) - e.waiting) * k;
          e.resting += ((state === 2 ? 1 : 0) - e.resting) * k;
        }
      }
    }
  }

  /** Run the factory for a while unseen, so a preset is already busy when it appears. */
  warmUp(seconds: number): void {
    const dt = 1 / 30;
    for (let t = 0; t < seconds; t += dt) this.step(dt);
    this.resetStats();
  }
}

// ---- Presets -------------------------------------------------------------------------------------------------

const E = 0;
const S = 1;
const N = 3;

class Plan {
  private cells = new Map<string, EntDef>();
  /** Where x = 0 is, and whether x runs backwards from there (east and west swapped), to mirror a block. */
  ox = 0;
  mirror = false;

  private gx(x: number): number {
    return this.mirror ? this.ox - x : this.ox + x;
  }

  private gd(dir: number): number {
    return this.mirror && dir % 2 === 0 ? 2 - dir : dir;
  }

  put(kind: Kind, x: number, y: number, dir: number, out?: ItemId): void {
    const recipe = out === undefined ? 0 : BUILDINGS[kind].recipes.findIndex((rc) => rc.out === out);
    const X = this.gx(x);
    if (this.cells.has(`${X},${y}`) && kind !== 'bridge') throw new Error(`Preset: tile ${X},${y} is taken`);
    this.cells.set(`${X},${y}`, [KINDS.indexOf(kind), X, y, this.gd(dir), Math.max(recipe, 0)]);
  }

  /** Lay belts from a start tile: "E5 S3" is five tiles east, then three south. A belt crossing another becomes a bridge. */
  run(x: number, y: number, path: string): void {
    for (const leg of path.split(' ')) {
      const dir = 'ESWN'.indexOf(leg[0]!);
      const n = Number(leg.slice(1));
      for (let i = 0; i < n; i++) {
        const old = this.cells.get(`${this.gx(x)},${y}`);
        if (old !== undefined && KINDS[old[0]] === 'belt' && old[3] % 2 !== dir % 2) this.put('bridge', x, y, 0);
        else if (old === undefined) this.put('belt', x, y, dir);
        else throw new Error(`Preset: tile ${this.gx(x)},${y} is taken`);
        x += DX[dir]!;
        y += DY[dir]!;
      }
    }
  }

  defs(): EntDef[] {
    return [...this.cells.values()];
  }
}

/** One straight line per toy, each with a paint line below and a second part from above. */
export function simplePreset(): EntDef[] {
  const p = new Plan();
  const ox = 38;
  const line = (
    y: number,
    raw: ItemId,
    first: [Kind, ItemId],
    part: [Kind, ItemId],
    painted: ItemId,
    toy: ItemId,
    raw2: ItemId,
    first2: [Kind, ItemId],
    part2: [Kind, ItemId],
  ): void => {
    p.put('supply', ox, y, E, raw);
    p.put(first[0], ox + 3, y, E, first[1]);
    p.put(part[0], ox + 6, y, E, part[1]);
    p.put('painter', ox + 9, y, E, painted);
    p.put('assembler', ox + 12, y, E, toy);
    for (const x of [1, 4, 7, 10]) p.run(ox + x, y, 'E2');
    // the second part, from above
    p.put('supply', ox + 6, y - 2, E, raw2);
    p.run(ox + 7, y - 2, 'E2');
    p.put(first2[0], ox + 9, y - 2, E, first2[1]);
    p.run(ox + 10, y - 2, 'E2');
    p.put(part2[0], ox + 12, y - 2, S, part2[1]);
    p.run(ox + 12, y - 1, 'S1');
    // paint, from below
    p.put('supply', ox + 6, y + 2, E, 'berries');
    p.run(ox + 7, y + 2, 'E2');
    p.put('mixer', ox + 9, y + 2, N, 'paint');
    p.run(ox + 9, y + 1, 'N1');
  };
  line(18, 'ore', ['smelter', 'ingot'], ['press', 'soldierBlank'], 'soldierPainted', 'soldier', 'log', ['sawmill', 'plank'], ['lathe', 'rifle']);
  line(24, 'log', ['sawmill', 'plank'], ['lathe', 'dollBody'], 'dollPainted', 'doll', 'wool', ['loom', 'cloth'], ['sewing', 'dress']);
  line(30, 'ore', ['smelter', 'ingot'], ['press', 'carBody'], 'carPainted', 'car', 'log', ['sawmill', 'plank'], ['lathe', 'wheels']);
  p.run(ox + 13, 18, 'E2 S6');
  p.run(ox + 13, 30, 'E2 N6');
  p.run(ox + 13, 24, 'E4');
  p.put('sleigh', ox + 17, 24, E);
  return p.defs();
}

interface ToyPlan {
  raw: ItemId; // what the main part starts as
  stock: [Kind, ItemId]; // what it is turned into before it is stored
  part: [Kind, ItemId];
  painted: ItemId;
  raw2: ItemId;
  stock2: [Kind, ItemId];
  part2: [Kind, ItemId];
  toy: ItemId;
  gift: ItemId;
}

/**
 * Everything one kind of toy needs, around the row `c`: three lines side by side (part, paint booth, assembly
 * bench, wrapping station), and five warehouses. Four keep stock of what the lines use (the main material, the
 * second material, paint and ribbon) and deal it out to the three lines; the fifth collects the presents.
 * Each store is filled a little faster than three lines can empty it, so no bench ever waits.
 */
function toyBlock(p: Plan, c: number, t: ToyPlan): void {
  const rows = [c - 4, c, c + 4];

  // Main material: sled, first machine, warehouse, and from there one belt to each line.
  p.put('supply', 0, c, E, t.raw);
  p.run(1, c, 'E1');
  p.put(t.stock[0], 2, c, E, t.stock[1]);
  p.run(3, c, 'E1');
  p.put('warehouse', 4, c, E);
  p.run(5, c, 'E3');
  p.run(4, c - 1, 'N3 E4');
  p.run(4, c + 1, 'S3 E4');

  for (const y of rows) {
    p.put(t.part[0], 8, y, E, t.part[1]);
    p.run(9, y, 'E5');
    p.put('painter', 14, y, E, t.painted);
    p.run(15, y, 'E5');
    p.put('assembler', 20, y, E, t.toy);
    p.run(21, y, 'E5');
    p.put('wrapper', 26, y, E, t.gift);
  }

  // Paint and ribbon come up from the south, each into a warehouse between the lines.
  const fromSouth = (x: number): void => {
    p.run(x, c + 6, 'N4');
    p.put('warehouse', x, c + 2, N);
    p.run(x, c + 1, 'N4 E2 N1');
    p.run(x + 1, c + 2, 'E1 N2');
    p.run(x - 1, c + 2, 'W1 S4 E4 N2');
  };
  p.put('supply', 10, c + 7, E, 'berries');
  p.run(11, c + 7, 'E1');
  p.put('mixer', 12, c + 7, N, 'paint');
  fromSouth(12);
  p.put('supply', 20, c + 7, E, 'wool');
  p.run(21, c + 7, 'E1');
  p.put('loom', 22, c + 7, E, 'cloth');
  p.run(23, c + 7, 'E1');
  p.put('sewing', 24, c + 7, N, 'ribbon');
  fromSouth(24);

  // The second part: material from the north into a warehouse, then one maker per line, dropping in from above.
  p.put('supply', 9, c - 6, E, t.raw2);
  p.run(10, c - 6, 'E1');
  p.put(t.stock2[0], 11, c - 6, E, t.stock2[1]);
  p.run(12, c - 6, 'E3 S4 E1');
  p.put('warehouse', 16, c - 2, E);
  p.run(17, c - 2, 'E1');
  p.run(16, c - 3, 'N3 E2');
  p.run(16, c - 1, 'S3 E2');
  for (const y of rows) {
    p.put(t.part2[0], 18, y - 2, E, t.part2[1]);
    p.run(19, y - 2, 'E1 S2');
  }

  // Presents from all three lines into the dispatch warehouse, then round a spiral and off to the sleigh.
  p.run(27, c - 4, 'E3 S4');
  p.run(27, c, 'E3');
  p.run(27, c + 4, 'E3 N4');
  p.put('warehouse', 30, c, E);
  p.run(31, c, 'N6 E13 S12 W12 N10 E10 S8 W8 N6 E6 S4 W4 N2 E10');
}

/**
 * Goldberg's answer to "it is a bit slow": three production lines for every toy, each toy with its own sleds,
 * five warehouses and a spiral. Then he built all of it twice, facing each other, with a sleigh per toy between.
 */
export function goldbergPreset(): EntDef[] {
  const p = new Plan();
  const soldier: ToyPlan = {
    raw: 'ore', stock: ['smelter', 'ingot'], part: ['press', 'soldierBlank'], painted: 'soldierPainted',
    raw2: 'log', stock2: ['sawmill', 'plank'], part2: ['lathe', 'rifle'], toy: 'soldier', gift: 'giftSoldier',
  };
  const doll: ToyPlan = {
    raw: 'log', stock: ['sawmill', 'plank'], part: ['lathe', 'dollBody'], painted: 'dollPainted',
    raw2: 'wool', stock2: ['loom', 'cloth'], part2: ['sewing', 'dress'], toy: 'doll', gift: 'giftDoll',
  };
  const car: ToyPlan = {
    raw: 'ore', stock: ['smelter', 'ingot'], part: ['press', 'carBody'], painted: 'carPainted',
    raw2: 'log', stock2: ['sawmill', 'plank'], part2: ['lathe', 'wheels'], toy: 'car', gift: 'giftCar',
  };
  [soldier, doll, car].forEach((toy, i) => {
    const c = 8 + i * 15;
    p.mirror = false;
    p.ox = 1;
    toyBlock(p, c, toy);
    p.put('sleigh', 46, c, E);
    p.mirror = true;
    p.ox = 93;
    toyBlock(p, c, toy);
  });
  return p.defs();
}
