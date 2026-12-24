[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/bins6265/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/bins6265/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

# 🔥 Emberfall Vale 3D — 星火谷大冒险

An original low-poly 3D open-world browser game built for the
[make.fun "Make the best open world game" bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).

The wind scattered the five Star Shards that light the vale. You are
**小满 (Xiaoman)**, the young keeper: cross the village, river, forest and
lake on foot or in your Ember Buggy, gather the shards from Windmill Hill,
the Ancient Arch, Mirror Lake, Sunny Farm and Rainbow Falls, then relight
the Crystal Tower beacon.

星火被风吹散了。走遍山谷、收集 5 块星火碎片，重新点亮水晶塔。

## How to play 怎么玩

Open `game/index.html` in a desktop browser (Chrome recommended). It plays
fully offline from static files — no network requests.

| Key | Action |
| --- | --- |
| WASD / arrows | Move 移动 |
| Shift | Run 奔跑 |
| Mouse drag / wheel | Orbit camera / zoom 转镜头/缩放 |
| Click ground | Walk there 点击前往 |
| E | Talk · enter/exit buggy · light the tower 互动/上下车 |
| M | Full map 大地图 |
| N / R | Fast-forward time / toggle rain 昼夜快进/天气 |
| H | Horn 鸣笛 |
| P / 0 | Pause / mute 暂停/静音 |

## The world 世界

Ember Village with its fountain and market, a turning windmill, an arched
stone bridge over the river, Mirror Lake with a lantern dock and boat,
Sunny Farm, the Ancient Arch, Mushroom Grove, Rainbow Falls and the Crystal
Tower on its hill — ringed by snow-capped mountains. Named NPCs to talk to,
sheep, deer, rabbits, ducks, butterflies and birds, coins along the roads,
a lost-lantern side quest, a day/night cycle with lamps and headlights,
rain, golden objective beacon with a dashed route, minimap + full map, and
synthesized WebAudio sound (no audio files).

## Layout 结构

- `game/index.html` — page, HUD and start/win screens
- `game/world.js` — terrain, sky, water, roads, buildings, landmarks, nature
- `game/actors.js` — player figure, NPCs, animals, pickups
- `game/quest.js` — quest chain, dialogue, objective beacon and route
- `game/vehicle.js` — the Ember Buggy: model, driving, headlights, dust
- `game/hud.js` — minimap, full map, banners, toasts
- `game/main.js` — renderer, input, player controller, day cycle, game loop
- `game/vendor/three.min.js` — three.js r149 (MIT), vendored unmodified
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in (kit starter)
- `screenshots/` — four real renders of the game (`?shot=1..4` staging)

## License

MIT — see `LICENSE`. three.js is MIT-licensed by its authors.
