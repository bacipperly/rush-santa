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

interface Streak {
  x: number;
  y: number;
  len: number;
  life: number;
}

const ARM_REST = 0.7; // radians: arm down-forward, holding the reins

/**
 * The sleigh, Santa and 8 reindeer in 4 pairs (Section 4). The lead reindeer (front, red
 * harness) is the player; the other 7 follow in formation.
 * `y` is the team's controlled height; everything else eases toward it.
 *
 * Fake physics: speeding up makes the team surge forward on screen, Santa and the sack
 * lean back on a spring, the hat flaps, and speed lines streak past. Slowing down tips
 * them forward and they wobble back upright.
 */
export class Team {
  y: number;
  sleighY: number;
  private readonly baseX = CONFIG.sleighScreenX;
  private surge = 0; // px the team is pushed forward on screen by speed
  private sleigh: Phaser.GameObjects.Container;
  private santa: Phaser.GameObjects.Container;
  private hat: Phaser.GameObjects.Container;
  private arm: Phaser.GameObjects.Container;
  private sack: Phaser.GameObjects.Container;
  private star: Phaser.GameObjects.Star;
  private starGlow: Phaser.GameObjects.Arc;
  private reins: Phaser.GameObjects.Graphics;
  private streakGfx: Phaser.GameObjects.Graphics;
  private streaks: Streak[] = [];
  private deer: Deer[] = [];
  private t = 0;
  private lastSpeed = -1;
  private accel = 0; // smoothed px/s^2
  private lean = 0; // spring position (+ = leaning back)
  private leanV = 0;
  private throwT = 0; // 0..1 arm throw animation

  constructor(private scene: Phaser.Scene, y: number) {
    this.y = y;
    this.sleighY = y;
    this.streakGfx = scene.add.graphics().setDepth(62);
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

    this.sleigh = scene.add.container(this.baseX, y).setDepth(65);
    this.sack = this.makeSack();
    this.santa = this.makeSanta();
    this.hat = this.santa.getByName('hat') as Phaser.GameObjects.Container;
    this.arm = this.santa.getByName('arm') as Phaser.GameObjects.Container;
    const body = scene.add.image(0, 0, 'sleigh');
    // NP-07: star on the front of the sleigh, glowing the whole flight
    this.starGlow = scene.add.circle(64, -30, 30, 0xfff3a0, 0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.star = scene.add.star(64, -30, 5, 9, 20, 0xffe14d).setStrokeStyle(3, 0xffffff);
    this.sleigh.add([this.sack, this.santa, body, this.starGlow, this.star]);
    scene.tweens.add({ targets: this.starGlow, alpha: 0.7, scale: 1.3, duration: 500, yoyo: true, repeat: -1 });
    scene.tweens.add({ targets: this.star, angle: 20, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Sack of presents behind Santa. Pivot at its bottom so it can tip. */
  private makeSack(): Phaser.GameObjects.Container {
    const s = this.scene;
    const c = s.add.container(-42, -14);
    const g = s.add.graphics();
    // presents peeking out
    g.fillStyle(0x3fa34d, 1);
    g.fillRect(-20, -52, 16, 14);
    g.fillStyle(0x3f7fe0, 1);
    g.fillRect(2, -56, 15, 18);
    g.fillStyle(0xffe14d, 1);
    g.fillRect(-14, -52, 4, 14);
    g.fillRect(8, -56, 4, 18);
    // sack
    g.fillStyle(0x9a6a3f, 1);
    g.fillEllipse(0, -20, 54, 48);
    g.fillStyle(0x7d5230, 1);
    g.fillEllipse(0, -42, 36, 10);
    g.fillStyle(0xb98455, 1);
    g.fillEllipse(-10, -24, 12, 20); // highlight
    c.add(g);
    return c;
  }

  /**
   * Santa sitting in the sleigh, drawn with Graphics in local coordinates so every part
   * lines up. Container origin = his hips (pivot for leaning).
   */
  private makeSanta(): Phaser.GameObjects.Container {
    const s = this.scene;
    const c = s.add.container(6, -24);
    const g = s.add.graphics();
    const red = 0xd62e3c;
    const skin = 0xf6c9a8;

    // coat
    g.fillStyle(red, 1);
    g.fillEllipse(0, -16, 48, 44);
    g.fillStyle(0xffffff, 1);
    g.fillRect(-3, -36, 6, 28); // coat front trim
    g.fillStyle(0x222222, 1);
    g.fillRect(-23, -10, 46, 7); // belt
    g.fillStyle(0xffcc33, 1);
    g.fillRect(-5, -11, 10, 9); // buckle
    // head
    g.fillStyle(skin, 1);
    g.fillCircle(0, -48, 13);
    // beard (covers chin + neck), mustache, nose, eyes, cheeks
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(2, -36, 30, 24);
    g.fillEllipse(-4, -42, 12, 6);
    g.fillEllipse(7, -42, 12, 6);
    g.fillStyle(0xf09a9a, 1);
    g.fillCircle(-7, -46, 3);
    g.fillCircle(9, -46, 3);
    g.fillStyle(0xe08070, 1);
    g.fillCircle(2, -45, 3.5);
    g.fillStyle(0x222222, 1);
    g.fillCircle(-3, -51, 2);
    g.fillCircle(7, -51, 2);
    c.add(g);

    // hat: pivots at the brim so it can flap in the wind
    const hat = s.add.container(0, -58);
    hat.name = 'hat';
    const hg = s.add.graphics();
    hg.fillStyle(red, 1);
    hg.fillTriangle(-13, 0, 13, 0, -20, -24);
    hg.fillStyle(0xffffff, 1);
    hg.fillRoundedRect(-16, -4, 32, 9, 4);
    hg.fillCircle(-20, -24, 6);
    hat.add(hg);
    c.add(hat);

    // front arm (holds the reins, throws presents): pivots at the shoulder
    const arm = s.add.container(10, -28);
    arm.name = 'arm';
    const ag = s.add.graphics();
    ag.fillStyle(red, 1);
    ag.fillRoundedRect(0, -6, 22, 12, 6);
    ag.fillStyle(0xffffff, 1);
    ag.fillRect(18, -6, 5, 12);
    ag.fillStyle(0x222222, 1);
    ag.fillCircle(27, 0, 6);
    arm.add(ag);
    arm.rotation = ARM_REST;
    c.add(arm);
    return c;
  }

  get x(): number {
    return this.baseX + this.surge;
  }

  update(dt: number, speed: number): void {
    this.t += dt;
    if (dt <= 0) return;

    // --- fake physics from speed changes
    if (this.lastSpeed < 0) this.lastSpeed = speed;
    const rawAccel = (speed - this.lastSpeed) / dt;
    this.lastSpeed = speed;
    this.accel += (rawAccel - this.accel) * Math.min(1, dt * 10);
    const { cruise, max } = CONFIG.flySpeed;
    const fast = Phaser.Math.Clamp((speed - cruise) / (max - cruise), 0, 1);

    // spring: speeding up pushes Santa back, slowing down tips him forward, then he wobbles upright
    const target = Phaser.Math.Clamp(this.accel * CONFIG.leanPerAccel, -1, 1);
    this.leanV += ((target - this.lean) * CONFIG.leanStiffness - this.leanV * CONFIG.leanDamping) * dt;
    this.lean += this.leanV * dt;

    this.surge += (fast * CONFIG.surgePx - this.surge) * Math.min(1, dt * 2.5);

    this.santa.x = 6 - this.lean * 7;
    this.santa.rotation = -this.lean * 0.38;
    this.hat.rotation = -this.lean * 0.6 - fast * 0.35 + Math.sin(this.t * (8 + fast * 20)) * (0.04 + fast * 0.12);
    this.sack.x = -42 - this.lean * 6;
    this.sack.rotation = -this.lean * 0.35;
    this.throwT = Math.max(0, this.throwT - dt * 4);
    const throwSwing = Math.sin(this.throwT * Math.PI) * -2.6;
    this.arm.rotation = ARM_REST + this.lean * 0.5 + throwSwing;

    // --- sleigh + reindeer
    this.sleighY += (this.y - this.sleighY) * Math.min(1, dt * 5);
    this.sleigh.x = this.x;
    this.sleigh.y = this.sleighY + Math.sin(this.t * (3 + fast * 6)) * (3 + fast * 2);
    this.sleigh.rotation = Phaser.Math.Clamp((this.y - this.sleighY) * 0.004, -0.2, 0.2) - this.lean * 0.07;

    const stretch = 1 + fast * 0.08; // team stretches out at full speed
    for (const d of this.deer) {
      d.y += (this.y - d.y) * Math.min(1, dt * d.k);
      const gallop = Math.sin(this.t * (6 + fast * 6) + d.phase);
      d.img.setPosition(this.x + d.dx * stretch, d.y + d.dy + gallop * 5);
      d.img.rotation = gallop * 0.06 + Phaser.Math.Clamp((this.y - d.y) * 0.004, -0.25, 0.25) - this.lean * 0.05;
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

    this.updateStreaks(dt, speed, fast);
  }

  /** Wind streaks rushing past when going fast. */
  private updateStreaks(dt: number, speed: number, fast: number): void {
    if (fast > 0.05 && Math.random() < fast * dt * 40) {
      const lead = this.leadPos;
      this.streaks.push({
        x: lead.x + 60 + Math.random() * 200,
        y: this.sleighY - 90 + Math.random() * 140,
        len: 60 + Math.random() * 120 * fast,
        life: 1,
      });
    }
    const g = this.streakGfx;
    g.clear();
    for (let i = this.streaks.length - 1; i >= 0; i--) {
      const s = this.streaks[i];
      s.x -= speed * 3.5 * dt;
      s.life -= dt * 1.6;
      if (s.life <= 0 || s.x + s.len < -50) {
        this.streaks.splice(i, 1);
        continue;
      }
      g.lineStyle(4, 0xffffff, 0.45 * s.life);
      g.lineBetween(s.x, s.y, s.x + s.len, s.y);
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

  /** Is (x, y) on the sleigh or one of the reindeer? Generous, for small fingers. */
  containsPoint(x: number, y: number): boolean {
    const pad = CONFIG.tapTeamPadding;
    if (x > this.x - 90 - pad && x < this.x + 90 + pad && y > this.sleigh.y - 110 - pad && y < this.sleigh.y + 55 + pad) return true;
    return this.deer.some((d) => Math.abs(x - d.img.x) < 55 + pad && Math.abs(y - d.img.y) < 40 + pad);
  }

  dropPoint(): { x: number; y: number } {
    return { x: this.x - 8, y: this.sleigh.y - 50 };
  }

  throwAnim(): void {
    this.throwT = 1;
    this.scene.tweens.add({ targets: this.santa, y: -30, duration: 90, yoyo: true });
  }

  cheer(): void {
    this.scene.tweens.add({ targets: this.santa, y: -36, duration: 160, yoyo: true, repeat: 4 });
  }

  flashStar(): void {
    this.scene.tweens.add({ targets: [this.star, this.starGlow], scale: 2.2, duration: 160, yoyo: true, repeat: 4 });
  }
}
