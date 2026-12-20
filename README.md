# winchline-rescue-flight-entry

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/wingxxh11/emberwing-courier-flight-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/wingxxh11/emberwing-courier-flight-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Winchline Rescue** — a helicopter hoist sortie over a cliff, a river
gorge and a rescue ship's deck. Hover physics, not fixed-wing flight:
collective trades lift against gravity, cyclic tilts the disc, ground
effect cushions the last metres and translational lift rewards speed.
The winch load is a true pendulum on a variable-length cable, so every
hoist is a swing-damping problem in gusting wind. Winch the first
survivor off the cliff ledge, carry the stretcher east and lower it to
the deck, drop into the gorge for the second survivor, deliver again,
then land the helicopter itself on the moving deck before fuel or hull
gives out. The sortie board tracks legs, cable, sway, wind and score.

## Controls

- Arrow keys work cyclic and collective; drag the mouse to steer
- W / S reel the winch cable in and out
- Space hooks or releases the stretcher, A / D pedal-turn
- C swaps camera zoom, P pauses, M mutes, R restarts

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Static files under `game/`, no build step, no network requests.
