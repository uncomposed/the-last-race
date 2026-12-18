# The Last Race: Pacing the Frontier

A side-scrolling race between four AI labs, played in portrait. You split your lab's effort between **Run** (moving) and **Build** (sight, height and top speed), stop at boxes to wall them off for those behind you, and avoid falls: a fall rolls dice, and a bad roll ends the world for every lab. A nine-map campaign in three acts, plus a daily map that is the same for everyone. Finish the campaign to unlock free play on generated tracks. Every generated track has a six-character track code; anyone can enter a friend's code from the start card to race the same track, rivals and dice, and a first-try win offers a share card with the code.

It is a cartoon made for intuition, not evidence or a prediction.

## Code structure

- `index.html` loads `game.js` only.
- `game.js` defines `run(mode)`: it mounts the game, loads the player's save, installs the shell, and boots the race.
- `src/legacy.js` (generated): the shipped web game's scripts, unchanged apart from the platform bridge (`PFP`) and `localStorage` pointing at the save slot. Simulation, maps, bots, sound, recap and awards live here, plus the tutorial and free play.
- `src/style.js` and `src/markup.js` (generated): the shipped game's CSS and markup, with its phone layout fixed on, then the Astrocade layout.
- `src/platform.js`: the 720 x 1280 frame. The game lays out as a 400 x 711 phone scaled 1.8x; storage is in memory and saved with `lib.saveUserGameState`.
- `src/shell.js`: the start card, leaderboard (wins: campaign maps plus dailies won, posted only once the player chooses to), the share card (`lib.share`), About, and edit mode (shows the game, disables play; there are no tunables).

The generated files are built from the game's repository by `experiments/pacing-the-frontier/astrocade/build.mjs` (github.com/uncomposed/the-last-race).
