import Phaser from 'phaser';
import { CONFIG } from './config';
import { suspendAudio, unlockAudio } from './audio/sfx';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { FlightScene } from './scenes/FlightScene';
import { ResultsScene } from './scenes/ResultsScene';
import { StartOverScene } from './scenes/StartOverScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: CONFIG.width,
  height: CONFIG.height,
  backgroundColor: '#070d2e',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // FLY-02: two fingers at once (steer + Drop) -> 3 touch pointers, same as input.addPointer(2)
  input: { activePointers: 3 },
  disableContextMenu: true,
  scene: [BootScene, TitleScene, FlightScene, ResultsScene, StartOverScene],
});

// Dev only: lets automated playtests inspect the game from the console.
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;

// SFX-01: Safari needs a real tap before sound plays. Keep trying on every touch until it's running.
for (const ev of ['touchend', 'pointerup', 'keydown']) {
  document.addEventListener(ev, () => unlockAudio(), { passive: true });
}

// IPAD-01: pause timers when the app goes to the background.
// (Phaser also pauses its loop on 'hidden'; timers only advance in update(), so they stop too.)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspendAudio();
  else unlockAudio();
});

// IPAD-01: held upright -> show "turn me sideways" and pause the game.
const rotate = document.getElementById('rotate');
const portrait = window.matchMedia('(orientation: portrait)');
const isTouch = navigator.maxTouchPoints > 0;
function applyOrientation(): void {
  const show = isTouch && portrait.matches;
  rotate?.classList.toggle('show', show);
  if (show) game.loop.sleep();
  else game.loop.wake();
}
portrait.addEventListener('change', applyOrientation);
applyOrientation();

// Block iOS gesture zoom / double-tap zoom that ignores user-scalable=no.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
