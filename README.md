[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/bins6265/emberfall-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/bins6265/emberfall-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

# 🔥 Emberfall Vale — 星火谷大冒险

An original open-world browser game built for the
[make.fun "Make the best open world game" bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).

On the eve of the Starfire Festival, the five Star Shards that light the vale
have been scattered by the wind. You are **小满 (Xiaoman)**, the young keeper:
cross the village, river, forest and lake on foot or in your Ember Buggy,
gather the shards, climb the Crystal Tower, and relight the beacon.

星火节前夜，五枚星火碎片被风吹散。穿过村庄、河流与森林，驾驶星火小车收集碎片，
登上水晶塔，重新点亮山谷的灯火！

## How to play 怎么玩

Open `game/index.html` in a desktop browser (Chrome recommended).
No server, no network, no build step — everything is one self-contained file.
直接用桌面浏览器打开 `game/index.html` 即可，完全离线。

| Key 按键 | Action 作用 |
|---|---|
| `WASD` / arrow keys | Move / drive 移动·驾驶 |
| `Shift` | Run 奔跑 |
| `E` | Talk, enter/exit the buggy 交谈·上下车 |
| Mouse click | Walk/drive to that point 点击前往 |
| `M` | Full map 大地图 |
| `N` | Advance day/night 昼夜快进 |
| `R` | Cycle weather 天气 |
| `H` | Horn 鸣笛 |
| `P` | Pause 暂停 |
| `0` | Mute 静音 |

## The world 世界

- 🗺 A 3400×2550 open vale: Ember Village, Windmill Hill, Stone Bridge,
  Ancient Arch, Mirror Lake, Sunny Farm, Lantern Dock, Crystal Tower
- ⭐ Main quest chain with a golden route line, quest markers and a live minimap
- 🚗 Enterable Ember Buggy with driving physics — cross the whole map by car or on foot
- 🧑‍🤝‍🧑 Villagers to talk to, rabbits, deer and birds wandering the vale
- 🌅 Full day/night cycle with fireflies, plus rain and snow weather
- 🪙 Coins to collect, synthesized sound effects (WebAudio, no audio files)
- 🏮 Side quest: find the 3 lost festival lanterns; coin milestones at 10/25
- 🦋 Butterflies, ducks on the lake, sheep on the farm, chimney smoke, market stalls
- 🌈 Rainbow after rain, shooting stars at night, festival fireworks after the ending
- 🚗 Driving feel: camera lookahead, dynamic zoom, skid marks, exhaust, engine hum, horn (H)
- 🎆 A real ending: light the beacon and celebrate the Starfire Festival

## Repository layout

- `game/index.html` — the complete game (inline CSS/JS, canvas art, no external assets)
- `main.ts` — Node 22 entry program that copies the game to `out/` and writes the dossier
- `vendor/makefun-game.ts` — make.fun kit library, copied unchanged from the kit (see SUBMISSION_NOTES.md)
- `screenshots/` — real renders of the game
- `LICENSE` — MIT

Run the entry program with Node 22.18+:

```sh
node main.ts
```

## License

MIT — see `LICENSE`. All art, names, story and sounds are original.
