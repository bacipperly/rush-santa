import Phaser from 'phaser';
import { CONFIG } from '../config';
import { sfx } from '../audio/sfx';
import { makeButton, makeMuteButton, pulse } from '../ui/button';
import { makeSanta } from '../ui/figures';
import { drawSky, textStyle } from '../ui/style';

/** WIN-01 8.2: "The sun came up!" Replay the same round; that round's points are dropped. */
export class StartOverScene extends Phaser.Scene {
  constructor() {
    super('StartOver');
  }

  create(): void {
    const W = CONFIG.width, H = CONFIG.height;
    drawSky(this.add.graphics(), 1, W, H);
    const sun = this.add.circle(W / 2 + 250, H - 200, 150, 0xffd54d);
    this.add.circle(W / 2 + 250, H - 200, 200, 0xffe9a0, 0.3);
    this.tweens.add({ targets: sun, scale: 1.08, duration: 900, yoyo: true, repeat: -1 });
    this.add.tileSprite(0, H - 330, W, 420, 'hillsNear').setOrigin(0, 0);
    this.cameras.main.fadeIn(500, 255, 240, 200);

    const santa = makeSanta(this, 330, 560, 1.5, true);
    this.tweens.add({ targets: santa, scaleY: 1.56, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const z = this.add.text(440, 300, 'z z z', textStyle(60)).setOrigin(0.5);
    this.tweens.add({ targets: z, y: 260, alpha: 0.4, duration: 1200, yoyo: true, repeat: -1 });

    // Text is a bonus for grown-ups; the sun + Santa yawning tell the story.
    this.add.text(W / 2, 120, 'The sun came up!', textStyle(80, '#ffffff', '#c0392b')).setOrigin(0.5);
    this.add.text(W / 2, 210, "Let's try that night again.", textStyle(46, '#ffffff', '#c0392b')).setOrigin(0.5);

    const again = makeButton(this, W / 2 + 120, 560, 230, '🔄', 0x2fa84f, () => this.scene.start('Flight'));
    pulse(this, again.container);
    makeMuteButton(this);
    this.time.delayedCall(300, () => sfx.hoHo());
  }
}
