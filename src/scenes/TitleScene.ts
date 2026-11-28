import Phaser from 'phaser';
import { CONFIG } from '../config';
import { unlockAudio, sfx } from '../audio/sfx';
import { makeButton, makeMuteButton, pulse } from '../ui/button';
import { drawSky, FONT, textStyle } from '../ui/style';
import { loadSave, session } from '../state';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const W = CONFIG.width, H = CONFIG.height;
    drawSky(this.add.graphics(), 0.05, W, H);
    for (let i = 0; i < 70; i++) {
      const s = this.add.circle(Phaser.Math.Between(0, W), Phaser.Math.Between(0, 650), Phaser.Math.FloatBetween(1, 3), 0xffffff);
      this.tweens.add({ targets: s, alpha: 0.2, duration: Phaser.Math.Between(500, 1600), yoyo: true, repeat: -1 });
    }
    this.add.tileSprite(0, H - 420, W, 420, 'hillsNear').setOrigin(0, 0).setAlpha(0.9);

    this.add.text(W / 2, 200, 'RUSH SANTA', textStyle(130, '#ffe14d', '#7a1020')).setOrigin(0.5);

    // flying sleigh across the sky
    const sleigh = this.add.container(-300, 420);
    sleigh.add([this.add.image(0, 0, 'sleigh'), this.add.star(64, -30, 5, 9, 20, 0xffe14d)]);
    for (let i = 0; i < 4; i++) sleigh.add(this.add.image(150 + i * 74, 0, i === 3 ? 'reindeerLead' : 'reindeer'));
    this.tweens.add({ targets: sleigh, x: W + 500, duration: 7000, repeat: -1 });
    this.tweens.add({ targets: sleigh, y: 380, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.add.particles(0, 0, 'snow', {
      x: { min: 0, max: W }, y: -10, lifespan: 9000, speedY: { min: 40, max: 90 }, speedX: { min: -30, max: 10 },
      scale: { min: 0.4, max: 1.1 }, frequency: 120,
    });

    // Play: the first tap also unlocks audio on iPad (SFX-01)
    const play = makeButton(this, W / 2, 680, 240, '▶️', 0x2fa84f, () => {
      unlockAudio();
      sfx.jingle();
      session.round = 1;
      session.totalScore = 0;
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Flight'));
    });
    pulse(this, play.container);

    const save = loadSave();
    this.add.text(60, H - 110, `🏆 ${save.trophies}`, { ...textStyle(56), fontFamily: FONT });
    this.add.text(W - 60, H - 110, `⭐ ${save.best}`, textStyle(56, '#fff27a')).setOrigin(1, 0);
    makeMuteButton(this);
    this.cameras.main.fadeIn(300);
  }
}
