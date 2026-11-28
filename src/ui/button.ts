import Phaser from 'phaser';
import { CONFIG } from '../config';
import { isMuted, setMuted, sfx, unlockAudio } from '../audio/sfx';
import { updateSave } from '../state';
import { FONT } from './style';

export interface RoundButton {
  container: Phaser.GameObjects.Container;
  circle: Phaser.GameObjects.Arc;
  halo: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
}

/**
 * Big round picture button (FLY-02): flashes and ticks when pressed.
 * Fires on pointer DOWN so it feels instant and works while another finger steers.
 */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  diameter: number,
  icon: string,
  color: number,
  onDown: (p: Phaser.Input.Pointer) => void,
): RoundButton {
  const r = diameter / 2;
  const container = scene.add.container(x, y).setDepth(200);
  const halo = scene.add.circle(0, 0, r + 22, 0xfff27a, 0.55).setVisible(false);
  const shadow = scene.add.circle(0, 8, r, 0x000000, 0.3);
  const circle = scene.add.circle(0, 0, r, color).setStrokeStyle(7, 0xffffff, 0.95);
  const label = scene.add
    .text(0, 0, icon, { fontFamily: FONT, fontSize: `${Math.round(diameter * 0.48)}px`, padding: { x: 10, y: 10 } })
    .setOrigin(0.5);
  container.add([halo, shadow, circle, label]);
  circle.setInteractive({ useHandCursor: true });
  circle.on('pointerdown', (p: Phaser.Input.Pointer) => {
    unlockAudio();
    sfx.tick();
    circle.setFillStyle(0xffffff);
    scene.time.delayedCall(90, () => circle.setFillStyle(color));
    scene.tweens.add({ targets: container, scale: 0.88, duration: 70, yoyo: true });
    onDown(p);
  });
  return { container, circle, halo, label };
}

/** Mute button, always top right (SFX-01). Remembered in localStorage. */
export function makeMuteButton(scene: Phaser.Scene): RoundButton {
  const size = CONFIG.buttonGamePx.other;
  const btn = makeButton(scene, CONFIG.width - size / 2 - 30, size / 2 + 26, size, isMuted() ? '🔇' : '🔊', 0x3b4b8f, () => {
    const m = !isMuted();
    setMuted(m);
    updateSave({ muted: m });
    btn.label.setText(m ? '🔇' : '🔊');
  });
  return btn;
}

export function pulse(scene: Phaser.Scene, target: Phaser.GameObjects.Container, amount = 1.08): void {
  scene.tweens.add({ targets: target, scale: amount, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}
