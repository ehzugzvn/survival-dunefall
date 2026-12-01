# Dunefall — Survive the Thirsting Oasis

[![Dunefall](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/ehzugzvn/survival-dunefall/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/ehzugzvn/survival-dunefall/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A desert-oasis survival game for the make.fun bounty **best-survival-game-20261130-2200**.
Zara, a stranded caravan guide, must live through the dune sea: gather dates, cactus
fruit, sandstone, bone and palm fiber; craft a shade tent, an oasis well, a sun still,
a dune spear, a reed torch and fiber bandages; drink at the oasis before the scorching
noon drains her thirst dry; and survive the night, when the dune viper and the sand
scorpions hunt.

## Play

Serve `game/` with any static server and open `index.html` in a desktop browser:

```sh
cd game && python3 -m http.server 8080
```

- **WASD / arrows** — move
- **E** — gather the nearest node, or drink at the oasis / well
- **Click** — gather a node, or attack the nearest creature in range
- **1–5** — hotbar: dates, cactus fruit, drink, torch, bandage
- **C** — craft panel (six recipes, each showing READY or what it still NEEDs)
- **R** — restart after game over

Day lasts ~150 seconds, night ~90. Heat peaks at noon and drains thirst fast;
a shade tent slows the drain. The sun still drips water while the sun is up,
and the well stores water for the night.

## Layout

`game/src/` is split into twelve modules with one clear job each:

- `main.js` — boot and the game loop
- `config.js` — tuning and recipes
- `random.js` — seeded RNG
- `input.js` — keyboard and mouse
- `world.js` — terrain, day/night, heat, weather
- `player.js` — Zara: movement, health, hunger, thirst
- `resources.js` — gatherables and drops
- `crafting.js` — recipes and structures
- `creatures.js` — viper and scorpion AI
- `render.js` — canvas and lighting
- `hud.js` — the HUD
- `shots.js` — staged screenshot states (`?shot=day|night|gather|build&seed=N`)

`main.ts` at the repository root hands the game in with the vendored
make.fun library (`vendor/makefun-game.ts`).

## License

MIT — see `LICENSE`.
