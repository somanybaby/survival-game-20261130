# Emberwild — a survival game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/somanybaby/survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/somanybaby/survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Entry for the [make.fun bounty "Make the best survival game"](https://make.fun/bounty/best-survival-game-20261130-2200): a complete, original survival game that plays offline in a desktop browser from static files.

## The game

You wake on a wild island with an axe, an empty stomach and one day of
light. Gather by day, build a fire, endure the night.

- **A living island** — a seeded wilderness of pines, oaks, granite rocks,
  berry bushes and a still pond, with a full day/night cycle: golden
  mornings, amber dusks and dark nights lit only by your fire.
- **Survival** — health and hunger readouts; hunger drains as you work and
  starvation hurts. Eat berries from the bushes or meat from the wolves.
- **Gathering** — chop trees for wood, mine rocks for stone, pick berries.
  Every node takes real swings and pays out real resources.
- **Building** — raise a campfire (5 wood + 3 stone) for light, warmth and
  safety, and wooden walls (3 wood) that wolves cannot pass.
- **The threat** — wolves prowl after dark, hunting in packs that grow each
  night. Fight them off with your axe, or keep a fire between you and them.
- **Complete** — title screen, pause, day counter with a sun/moon clock,
  a small inventory hotbar, floating pickups, synthesized WebAudio sounds
  (no audio files), and a game-over screen that scores your run in days
  survived, wolves slain and resources gathered.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Click / Space | Swing the axe (chop, mine, pick, fight) |
| Q | Eat berries (+30 hunger) |
| F | Eat meat (+40 hunger) |
| 1 | Build a campfire at the mouse (5 wood + 3 stone) |
| 2 | Build a wall at the mouse (3 wood) |
| P / Esc | Pause |
| R | Restart after death |
| M | Mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080/
```

No build step, no network requests: `game/` is plain static files.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` into the output directory and writes `dossier.json` there
with `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
