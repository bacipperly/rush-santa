import Phaser from 'phaser';
import { CONFIG } from '../config';

interface Deer {
  img: Phaser.GameObjects.Image;
  dx: number;
  dy: number;
  y: number;
  k: number;
  phase: number;
}

/**
 * The sleigh, Santa and 8 reindeer in 4 pairs (Section 4). The lead reindeer (front, red
 * harness) is the player; the other 7 follow in formation.
 * `y` is the team's controlled height; everything else eases toward it.
 */
export class Team {
  y: number;
  sleighY: number;
  readonly x = CONFIG.sleighScreenX;
  private sleigh: Phaser.GameObjects.Container;
  private santa: Phaser.GameObjects.Container;
  private star: Phaser.GameObjects.Star;
  private starGlow: Phaser.GameObjects.Arc;
  private reins: Phaser.GameObjects.Graphics;
  private deer: Deer[] = [];
  private t = 0;

  constructor(private scene: Phaser.Scene, y: number) {
    this.y = y;
    this.sleighY = y;
    this.reins = scene.add.graphics().setDepth(64);

    for (let pair = 0; pair < 4; pair++) {
      for (let side = 0; side < 2; side++) {
        const isLead = pair === 3 && side === 1;
        const img = scene.add.image(0, y, isLead ? 'reindeerLead' : 'reindeer');
        if (side === 0) img.setScale(0.86).setTint(0xc9bdb3).setDepth(63);
        else img.setDepth(66);
        this.deer.push({
          img,
          dx: 150 + pair * 74 + (side === 0 ? 16 : 0),
          dy: side === 0 ? -18 : 6,
          y,
          k: isLead ? 30 : 5 + pair * 2.5,
          phase: pair * 0.9 + side * 0.5,
        });
      }
    }

    this.sleigh = scene.add.container(this.x, y).setDepth(65);
    const sack = scene.add.circle(-44, -34, 28, 0x8b5e3c);
    const sackTie = scene.add.rectangle(-44, -60, 16, 8, 0xffcc33);
    this.santa = scene.add.container(0, -36);
    this.santa.add([
      scene.add.ellipse(0, 6, 44, 40, 0xd62e3c),
      scene.add.circle(0, -20, 14, 0xf6c9a8),
      scene.add.ellipse(0, -10, 28, 20, 0xffffff),
      scene.add.triangle(0, -38, -14, 8, 14, 8, 8, -14, 0xd62e3c),
      scene.add.circle(8, -50, 5, 0xffffff),
      scene.add.circle(-4, -23, 2, 0x222222),
      scene.add.circle(4, -23, 2, 0x222222),
    ]);
    const body = scene.add.image(0, 0, 'sleigh');
    // NP-07: star on the front of the sleigh, glowing the whole flight
    this.starGlow = scene.add.circle(64, -30, 30, 0xfff3a0, 0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.star = scene.add.star(64, -30, 5, 9, 20, 0xffe14d).setStrokeStyle(3, 0xffffff);
    this.sleigh.add([sack, sackTie, this.santa, body, this.starGlow, this.star]);
    scene.tweens.add({ targets: this.starGlow, alpha: 0.7, scale: 1.3, duration: 500, yoyo: true, repeat: -1 });
    scene.tweens.add({ targets: this.star, angle: 20, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  update(dt: number): void {
    this.t += dt;
    this.sleighY += (this.y - this.sleighY) * Math.min(1, dt * 5);
    this.sleigh.y = this.sleighY + Math.sin(this.t * 3) * 3;
    this.sleigh.rotation = Phaser.Math.Clamp((this.y - this.sleighY) * 0.004, -0.2, 0.2);

    for (const d of this.deer) {
      d.y += (this.y - d.y) * Math.min(1, dt * d.k);
      d.img.setPosition(this.x + d.dx, d.y + d.dy + Math.sin(this.t * 6 + d.phase) * 5);
      d.img.rotation = Math.sin(this.t * 6 + d.phase) * 0.06 + Phaser.Math.Clamp((this.y - d.y) * 0.004, -0.25, 0.25);
    }

    // reins: sleigh front -> each pair
    const g = this.reins;
    g.clear();
    g.lineStyle(3, 0x6b3b1f, 1);
    const front = this.deer.filter((_, i) => i % 2 === 1);
    let px = this.x + 70, py = this.sleigh.y - 10;
    for (const d of front) {
      g.lineBetween(px, py, d.img.x - 30, d.img.y + 4);
      px = d.img.x + 10;
      py = d.img.y + 4;
    }
  }

  get leadPos(): { x: number; y: number } {
    const lead = this.deer[this.deer.length - 1].img;
    return { x: lead.x, y: lead.y };
  }

  /** Points used to touch stars / clouds. */
  hitPoints(): { x: number; y: number }[] {
    const mid = this.deer[3].img;
    return [{ x: this.x, y: this.sleigh.y }, { x: mid.x, y: mid.y }, this.leadPos];
  }

  dropPoint(): { x: number; y: number } {
    return { x: this.x - 8, y: this.sleigh.y - 50 };
  }

  throwAnim(): void {
    this.scene.tweens.add({ targets: this.santa, y: -46, angle: -15, duration: 90, yoyo: true });
  }

  cheer(): void {
    this.scene.tweens.add({ targets: this.santa, y: -50, duration: 160, yoyo: true, repeat: 4 });
  }

  flashStar(): void {
    this.scene.tweens.add({ targets: [this.star, this.starGlow], scale: 2.2, duration: 160, yoyo: true, repeat: 4 });
  }
}
