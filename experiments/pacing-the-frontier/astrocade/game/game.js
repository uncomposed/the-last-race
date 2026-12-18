// The Last Race: Pacing the Frontier, on Astrocade.
// A side-scrolling race between four AI labs. You split effort between Run (moving) and Build (sight, height, top speed), stop at
// boxes to wall them off for those behind, and avoid falls: a fall rolls dice, and a bad roll ends the world for every lab.
// The race is the shipped web game's code, unchanged (src/legacy.js, generated); src/platform.js fits it to the 720 x 1280 frame and
// Astrocade's save slot, and src/shell.js adds the start card, the leaderboard, About and edit mode.
import {mountRoot, loadState} from './src/platform.js';
import css from './src/style.js';
import markup from './src/markup.js';
import {boot} from './src/legacy.js';
import {installShell, setMode} from './src/shell.js';

let booted = null;
async function run(mode) {
  if (!booted) {
    booted = (async () => {
      mountRoot(css, markup);
      await loadState();
      installShell();
      boot();
    })();
  }
  await booted;
  setMode(mode);
}

window.run = run;
