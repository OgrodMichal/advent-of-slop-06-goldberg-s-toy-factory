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
] as const;
export type Kind = (typeof KINDS)[number];

export interface Building {
  name: string;
  desc: string;
  color: string;
  recipes: Recipe[];
}

const r = (out: ItemId, time: number, ...ins: ItemId[]): Recipe => ({ in: ins, out, time });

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
  sawmill: { name: 'Sawmill', desc: 'Saws logs into planks.', color: '#b9824a', recipes: [r('plank', 1.4, 'log')] },
  smelter: {
    name: 'Tin smelter',
    desc: 'Melts tin ore into ingots.',
    color: '#c2552d',
    recipes: [r('ingot', 1.6, 'ore')],
  },
  loom: { name: 'Loom', desc: 'Weaves wool into cloth.', color: '#7d6bb5', recipes: [r('cloth', 1.4, 'wool')] },
  mixer: {
    name: 'Paint kettle',
    desc: 'Boils holly berries into red paint.',
    color: '#b83250',
    recipes: [r('paint', 1.4, 'berries')],
  },
  lathe: {
    name: 'Lathe',
    desc: 'Turns planks into wooden parts.',
    color: '#d19a3f',
    recipes: [r('dollBody', 2, 'plank'), r('wheels', 1.8, 'plank'), r('rifle', 1.6, 'plank')],
  },
  press: {
    name: 'Tin press',
    desc: 'Stamps ingots into tin parts.',
    color: '#7f8c9b',
    recipes: [r('soldierBlank', 2, 'ingot'), r('carBody', 2, 'ingot')],
  },
  sewing: {
    name: 'Sewing table',
    desc: 'Cuts and sews cloth.',
    color: '#d06aa3',
    recipes: [r('dress', 2, 'cloth'), r('ribbon', 1.4, 'cloth')],
  },
  painter: {
    name: 'Paint booth',
    desc: 'Paints a bare part red.',
    color: '#3f8fc4',
    recipes: [
      r('soldierPainted', 2.2, 'soldierBlank', 'paint'),
      r('dollPainted', 2.2, 'dollBody', 'paint'),
      r('carPainted', 2.2, 'carBody', 'paint'),
    ],
  },
  assembler: {
    name: 'Assembly bench',
    desc: 'Puts two parts together into a finished toy.',
    color: '#2f9e6b',
    recipes: [
      r('soldier', 2.6, 'soldierPainted', 'rifle'),
      r('doll', 2.6, 'dollPainted', 'dress'),
      r('car', 2.6, 'carPainted', 'wheels'),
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
};

export const hasElf = (k: Kind): boolean => BUILDINGS[k].recipes.length > 0;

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
  out: Item | null;
  made: Item | null; // what is being worked on
  prog: number;
  rr: number; // splitter: which way goes next
  blocked: number; // seconds the output has been stuck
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
      out: null,
      made: null,
      prog: 0,
      rr: 0,
      blocked: 0,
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
    e.out = null;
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
        e.kind === 'bridge' ? [0, 1, 2, 3] : e.kind === 'splitter' ? [e.dir, e.dir + 1, e.dir + 3] : [e.dir];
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
        default: {
          const rec = this.recipeOf(e);
          if (rec === null) break;
          if (e.made === null && e.out === null) {
            if (rec.in.every((t) => (e.inbuf[t]?.length ?? 0) > 0)) {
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
          }
          if (e.made !== null) {
            e.prog += dt / rec.time;
            if (e.prog >= 1) {
              e.out = e.made;
              e.made = null;
              e.prog = 0;
            }
          }
          if (e.out !== null) {
            if (this.push(e, e.out, e.dir)) {
              e.out = null;
              e.blocked = 0;
            } else e.blocked += dt;
          }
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

  put(kind: Kind, x: number, y: number, dir: number, out?: ItemId): void {
    const recipe = out === undefined ? 0 : BUILDINGS[kind].recipes.findIndex((rc) => rc.out === out);
    this.cells.set(`${x},${y}`, [KINDS.indexOf(kind), x, y, dir, Math.max(recipe, 0)]);
  }

  /** Lay belts from a start tile: "E5 S3" is five tiles east, then three south. A belt crossing another becomes a bridge. */
  run(x: number, y: number, path: string): void {
    for (const leg of path.split(' ')) {
      const dir = 'ESWN'.indexOf(leg[0]!);
      const n = Number(leg.slice(1));
      for (let i = 0; i < n; i++) {
        const old = this.cells.get(`${x},${y}`);
        if (old !== undefined && KINDS[old[0]] === 'belt' && old[3] % 2 !== dir % 2) this.put('bridge', x, y, 0);
        else if (old === undefined) this.put('belt', x, y, dir);
        else throw new Error(`Preset: tile ${x},${y} is taken`);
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
  const ox = 13;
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
  line(8, 'ore', ['smelter', 'ingot'], ['press', 'soldierBlank'], 'soldierPainted', 'soldier', 'log', ['sawmill', 'plank'], ['lathe', 'rifle']);
  line(14, 'log', ['sawmill', 'plank'], ['lathe', 'dollBody'], 'dollPainted', 'doll', 'wool', ['loom', 'cloth'], ['sewing', 'dress']);
  line(20, 'ore', ['smelter', 'ingot'], ['press', 'carBody'], 'carPainted', 'car', 'log', ['sawmill', 'plank'], ['lathe', 'wheels']);
  p.run(ox + 13, 8, 'E2 S6');
  p.run(ox + 13, 20, 'E2 N6');
  p.run(ox + 13, 14, 'E4');
  p.put('sleigh', ox + 17, 14, E);
  return p.defs();
}

/** One sled of each raw material, shared by everything through splitters and bridges, and every toy wrapped. */
export function goldbergPreset(): EntDef[] {
  const p = new Plan();

  // Tin: one smelter for the soldier press (north) and the car press (south).
  p.put('supply', 1, 8, E, 'ore');
  p.run(2, 8, 'E2');
  p.put('smelter', 4, 8, E, 'ingot');
  p.run(5, 8, 'E1');
  p.put('splitter', 6, 8, E);
  p.run(6, 7, 'N1 E6');
  p.run(6, 9, 'S13 E6');
  p.put('press', 12, 6, E, 'soldierBlank');
  p.put('press', 12, 22, E, 'carBody');

  // Wood: one sawmill for rifles, doll bodies and wheels.
  p.put('supply', 1, 16, E, 'log');
  p.run(2, 16, 'E2');
  p.put('sawmill', 4, 16, E, 'plank');
  p.run(5, 16, 'E3');
  p.put('splitter', 8, 16, E);
  p.run(8, 15, 'N12 E4');
  p.run(9, 16, 'E1 N2 E2');
  p.run(8, 17, 'S2 E4');
  p.put('lathe', 12, 3, E, 'rifle');
  p.put('lathe', 12, 14, E, 'dollBody');
  p.put('lathe', 12, 19, E, 'wheels');

  // Wool: one loom for dresses, and for ribbon that goes all the way round the top.
  p.put('supply', 1, 11, E, 'wool');
  p.run(2, 11, 'E2');
  p.put('loom', 4, 11, E, 'cloth');
  p.run(5, 11, 'E4');
  p.put('splitter', 9, 11, E);
  p.run(10, 11, 'E2');
  p.put('sewing', 12, 11, E, 'dress');
  p.run(9, 10, 'N9 E17');
  p.put('sewing', 26, 1, E, 'ribbon');

  // Each toy's own row: part, paint booth, assembly bench, wrapping station.
  const rows: [number, ItemId, ItemId, ItemId][] = [
    [6, 'soldierPainted', 'soldier', 'giftSoldier'],
    [14, 'dollPainted', 'doll', 'giftDoll'],
    [22, 'carPainted', 'car', 'giftCar'],
  ];
  for (const [y, painted, toy, gift] of rows) {
    p.run(13, y, 'E5');
    p.put('painter', 18, y, E, painted);
    p.run(19, y, 'E5');
    p.put('assembler', 24, y, E, toy);
    p.run(25, y, 'E5');
    p.put('wrapper', 30, y, E, gift);
  }

  // The second part of each toy comes along the row above and drops in from the north.
  p.run(13, 3, 'E11 S3');
  p.run(13, 11, 'E11 S3');
  p.run(13, 19, 'E11 S3');

  // Paint: one kettle at the bottom, a trunk going north past all three booths.
  p.put('supply', 14, 27, E, 'berries');
  p.run(15, 27, 'E1');
  p.put('mixer', 16, 27, N, 'paint');
  p.run(16, 26, 'N2');
  p.put('splitter', 16, 24, N);
  p.run(17, 24, 'E1 N2');
  p.run(16, 23, 'N7');
  p.put('splitter', 16, 16, N);
  p.run(17, 16, 'E1 N2');
  p.run(16, 15, 'N7 E2 N2');

  // Ribbon: a trunk going south past all three wrapping stations.
  p.run(27, 1, 'E1 S3');
  p.put('splitter', 28, 4, S);
  p.run(29, 4, 'E1 S2');
  p.run(28, 5, 'S7');
  p.put('splitter', 28, 12, S);
  p.run(29, 12, 'E1 S2');
  p.run(28, 13, 'S7 E2 S2');

  // The scenic routes to the sleigh.
  p.run(31, 6, 'E6 N4 E3 S12 E2');
  p.run(31, 14, 'E2 S3 E2 N6 E2 S3 E3');
  p.run(31, 22, 'E4 N3 E4 S5 E3 N10');
  p.put('sleigh', 42, 14, E);
  return p.defs();
}
