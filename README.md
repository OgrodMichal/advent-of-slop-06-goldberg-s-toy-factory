# Goldberg’s Toy Factory

My entry for day 6 of [Advent of AI Slop](https://advent-of-slop.quesma.com/day/6/), "Goldberg’s toy factory".

**Play it: https://ogrodmichal.github.io/advent-of-slop-06-goldberg-s-toy-factory/**

A small factory-building game. Elves in green hats run the machines, conveyor belts carry the parts, and Santa's
sleigh takes the finished toy soldiers, dolls and toy cars.

- **Build from scratch** on an empty lot: supply sleds, sawmills, smelters, looms, paint kettles, lathes, presses,
  sewing tables, paint booths, assembly benches and wrapping stations, joined by belts, splitters, belt bridges and
  warehouses.
- **Two ready factories**: a simple workshop with one short line per toy, and Goldberg's masterpiece: six blocks of
  three production lines each (two blocks per toy, facing each other), thirty warehouses keeping stock between the
  steps, a spiral for every block's presents, and a sleigh per toy in the middle.
- **Warehouses** keep up to 48 things in stock and deal them out three ways, so a line never waits for a part.
- **The foreman's board** shows what is in stock and how every group of elves spends its time (working, waiting
  for parts, resting because stock is full), and names the bottleneck if there is one. Each machine has a lamp in
  the same colours.
- **The Goldberg meter** counts how much belt each toy rode and how many elves handled it.

Drag to lay belts, `R` turns a machine, right-click removes, `Q` copies what is under the pointer, scroll zooms.
"Recipes" in the page lists every step. The factory is kept in the browser between visits; add `?preset=goldberg`,
`?preset=simple` or `?preset=empty` to the address to open one of the ready ones.

## Sources

None from outside. Every picture is drawn in code on a canvas (`src/draw.ts`); there are no images, fonts, sounds
or data files, and no libraries beyond Vite and TypeScript. The factory genre (belts, splitters, machines with
recipes) is borrowed from factory-building games such as Satisfactory; nothing of theirs is used.

## How it was made

- Model: Claude Fable 5.2.
- Agent: Claude Code, in one session: the day's setup, then the game from one prompt.
- Tokens: not recorded.

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck and build to dist/
```

Details for agents: [AGENTS.md](AGENTS.md).
