import Phaser from 'phaser';
import { CONFIG } from '../config';
import { sfx } from '../audio/sfx';
import { makeButton, makeMuteButton, pulse } from '../ui/button';
import { makeSanta, makeTrophy } from '../ui/figures';
import { drawSky, textStyle } from '../ui/style';
import { loadSave, RoundResult, roundTotal, session, updateSave } from '../state';

/** WIN-01 8.1: score screen + Santa's Trophy. */
export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('Results');
  }

  create(data: { result: RoundResult }): void {
    const W = CONFIG.width, H = CONFIG.height;
    const r = data.result;
    const roundPts = roundTotal(r);
    session.totalScore += roundPts;
    const prev = loadSave();
    const save = updateSave({ trophies: prev.trophies + 1, best: Math.max(prev.best, session.totalScore) });

    drawSky(this.add.graphics(), 0.82, W, H);
    this.add.tileSprite(0, H - 300, W, 420, 'hillsNear').setOrigin(0, 0);
    this.cameras.main.fadeIn(400, 255, 255, 255);

    // Santa hands over the trophy
    const santa = makeSanta(this, 220, 520, 1.3);
    this.tweens.add({ targets: santa, y: 500, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const trophy = makeTrophy(this, 300, 520, 0.4).setAlpha(0);
    this.tweens.add({ targets: trophy, alpha: 1, x: 500, y: 330, scale: 1.1, delay: 400, duration: 900, ease: 'Back.easeOut' });
    this.tweens.add({ targets: trophy, angle: 6, duration: 700, yoyo: true, repeat: -1, delay: 1300, ease: 'Sine.easeInOut' });
    this.time.delayedCall(400, () => sfx.hoHo());

    // score rows (icons, so no reading is needed)
    const rows: [string, number][] = [
      [`🎁 × ${r.delivered}`, r.presentPts],
      ['🔥', r.comboBonus],
      ['⏱️🎁', r.deliverBonus],
      ['⏱️🏠', r.homeBonus],
      [`⭐ × ${r.stars}`, r.starPts],
    ];
    const x0 = 760, x1 = 1220;
    let y = 120;
    let delay = 900;
    const countUp = (label: string, value: number, yy: number, size: number, color: string, prefix = '+') => {
      this.add.text(x0, yy, label, textStyle(size)).setOrigin(0, 0.5);
      const num = this.add.text(x1, yy, `${prefix}0`, textStyle(size, color)).setOrigin(1, 0.5);
      this.time.delayedCall(delay, () => {
        this.tweens.addCounter({
          from: 0,
          to: value,
          duration: Math.min(900, 200 + value),
          onUpdate: (tw) => {
            num.setText(`${prefix}${Math.round(tw.getValue() ?? 0)}`);
            if (Math.random() < 0.3) sfx.countTick();
          },
        });
      });
      delay += 650;
    };
    for (const [label, value] of rows) {
      countUp(label, value, y, 54, '#fff27a');
      y += 90;
    }
    this.add.rectangle(x0, y - 30, x1 - x0, 6, 0xffffff, 0.7).setOrigin(0, 0.5);
    countUp('★', roundPts, y + 20, 64, '#ffe14d', '');
    countUp('🏆', session.totalScore, y + 120, 64, '#ffffff', '');
    this.time.delayedCall(delay, () => sfx.jingle());

    // trophy shelf: one per round won
    const shelfY = 860;
    this.add.rectangle(W / 2, shelfY + 40, 900, 16, 0x8b5e3c);
    const show = Math.min(save.trophies, 12);
    for (let i = 0; i < show; i++) {
      makeTrophy(this, W / 2 - ((show - 1) * 70) / 2 + i * 70, shelfY, 0.25);
    }
    if (save.trophies > 12) this.add.text(W / 2 + 470, shelfY, `×${save.trophies}`, textStyle(40)).setOrigin(0, 0.5);

    // buttons
    const next = makeButton(this, W - 170, H - 170, 200, '▶️', 0x2fa84f, () => {
      session.round++;
      this.scene.start('Flight');
    });
    pulse(this, next.container);
    makeButton(this, 150, H - 140, CONFIG.buttonGamePx.other, '🏠', 0x3b4b8f, () => this.scene.start('Title'));
    makeMuteButton(this);
  }
}
