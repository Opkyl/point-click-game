# The Clockwork Garden

![bounty](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)
![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Opkyl/point-click-game/rank.svg)
![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Opkyl/point-click-game/reward.svg)

A tiny point-and-click adventure for the make.fun bounty
**[Make the best point and click game](https://make.fun/bounty/best-point-and-click-game-20261206-2000)**.

Pip, a small clockwork gardener robot, must wake a sleeping garden before
dusk. One painted scene, five hotspots, one puzzle chain: find the brass
key, take the watering can, water the drooping sunflower, feed its
sun-seed to the sleeping fox, and turn the crank the fox was guarding to
open the rusted gate. The garden wakes — if you are quick enough.

## How to play

- **Click** a glowing ✦ spot to look at it, pick it up, or use it.
- **Click an item in the inventory strip** to select it, then click the
  place you want to use it on (can → sunflower, seed → fox, key → crank).
- **Esc** deselects. Clicking anywhere on the win screen plays again.
- Mouse and keyboard only; no install, no network, no account.

## Run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Or build the submission dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Tests

```sh
node tests/playthrough.mjs    # headless puzzle-chain test
node tests/clickthrough.mjs   # browser-handler test via a DOM shim
```

## Screenshots

`shots.json` lists the four shots (`?shot=start|play|puzzle|end`) rendered
at 1280×720 into `screenshots/`.

## Referral

Made with make.fun — referral code `mtym59tx`.
