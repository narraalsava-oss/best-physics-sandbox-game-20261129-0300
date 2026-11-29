# TUMBLEWORKS

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/narraalsava-oss/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/narraalsava-oss/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

A gravity sandbox: build it, break it, get the Orb home. Drag planks, stack crates, string ropes and weld wheels into a contraption — then hit Run and watch physics decide whether it holds. **Motor wheels drive on their own**: weld them to a cart and steer with **A / D**, and your machines roll under their own power instead of waiting for gravity. Roll the golden Orb into the Beacon, raise a tower to the Star Line, fling the Orb as far as it will fly, or drive a motor cart home through Motor Valley. A custom Verlet physics engine (points, sticks, breakable joints, actuated motors), four challenge levels plus free play, bombs for demolition, and synthesized sound effects — all offline, no network, no libraries.

## Run it

Serve `game/` with any static server and open `index.html`, for example:

```sh
cd game && python3 -m http.server 8080
```

## How to play

- **0–9** pick a tool (Plank, Crate, Ball, Wheel, Motor, Rope, Weld, Bomb, Erase, Grab) · **Space** run / pause · **R** reset · **M** mute
- **A / D** steer the motors while the simulation runs · click a motor with the Motor tool to flip its drive direction.
- Build while physics is paused, then press **Run** to test your contraption.
- Planks snap when they bend too far — brace them, or weld the joints.
- Each level has a parts budget; finishing under par and without breaks earns more stars.

---

<sub>Entered on [make.fun](https://make.fun/?ref=gfeqjfrp&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
