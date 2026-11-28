import Phaser from 'phaser';
import { CONFIG } from '../config';
import { FONT } from '../ui/style';

const BODY_COLORS = [0xd9534f, 0x5b8def, 0x6cc070, 0xf0ad4e, 0xb77fd6, 0xf28cb1, 0x9c7a5b, 0x4fc3c7];
const ROOF_COLORS = [0x5d2e2e, 0x34345a, 0x2e4a3b, 0x6a3f1f, 0x4a2d5e];
const LIGHT_COLORS = [0xff4d4d, 0x4dff88, 0xffe14d, 0x4db8ff, 0xff8cf0];
const CHIMNEY_W = 54;
const CHIMNEY_ABOVE_ROOF = 60;

/** A decorated house with a chimney (FLY-03). Children use absolute y; container.x = screen x. */
export class House {
  readonly townX: number;
  absX = 0; // world x once the town stops looping (home phase)
  screenX = 0;
  needs = true;
  readonly container: Phaser.GameObjects.Container;
  readonly halfRoof: number;
  readonly roofBaseY: number;
  readonly roofH: number;
  readonly chimneyDx: number;
  readonly chimneyTopY: number;
  /** Highest point of the house (chimney top). */
  readonly topY: number;
  private lights: Phaser.GameObjects.Arc[] = [];
  private bubble: Phaser.GameObjects.Container;
  private bubbleIcon: Phaser.GameObjects.Text;
  private windowGlow: Phaser.GameObjects.Rectangle;

  constructor(private scene: Phaser.Scene, townX: number, rng: Phaser.Math.RandomDataGenerator) {
    this.townX = townX;
    const ground = CONFIG.groundY;
    const bodyW = rng.between(200, 280);
    const bodyH = rng.between(140, 220);
    this.roofH = rng.pick([50, 80, 100, 120]);
    this.halfRoof = bodyW / 2 + 18;
    this.roofBaseY = ground - bodyH;
    this.chimneyDx = rng.pick([-1, 1]) * Math.round(bodyW * rng.realInRange(0.2, 0.3));
    this.chimneyTopY = this.roofYAt(this.chimneyDx) - CHIMNEY_ABOVE_ROOF;
    this.topY = this.chimneyTopY;

    const c = (this.container = scene.add.container(0, 0).setDepth(30));
    const g = scene.add.graphics();
    const bodyColor = rng.pick(BODY_COLORS);
    const roofColor = rng.pick(ROOF_COLORS);
    const apexY = this.roofBaseY - this.roofH;

    // chimney (behind roof)
    g.fillStyle(0xa0483a, 1);
    g.fillRect(this.chimneyDx - CHIMNEY_W / 2, this.chimneyTopY, CHIMNEY_W, CHIMNEY_ABOVE_ROOF + 40);
    g.fillStyle(0x7a3328, 1);
    g.fillRect(this.chimneyDx - CHIMNEY_W / 2 - 6, this.chimneyTopY - 4, CHIMNEY_W + 12, 14);
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(this.chimneyDx - CHIMNEY_W / 2 - 8, this.chimneyTopY - 12, CHIMNEY_W + 16, 12, 6);

    // body
    g.fillStyle(bodyColor, 1);
    g.fillRect(-bodyW / 2, this.roofBaseY, bodyW, bodyH);
    // roof + snow
    g.fillStyle(roofColor, 1);
    g.fillTriangle(-this.halfRoof, this.roofBaseY, this.halfRoof, this.roofBaseY, 0, apexY);
    g.lineStyle(12, 0xffffff, 1);
    g.lineBetween(-this.halfRoof, this.roofBaseY - 2, 0, apexY);
    g.lineBetween(0, apexY, this.halfRoof, this.roofBaseY - 2);

    // door + wreath
    const doorX = rng.between(-bodyW / 2 + 30, -10);
    g.fillStyle(0x5a3a22, 1);
    g.fillRoundedRect(doorX, ground - 90, 46, 90, { tl: 20, tr: 20, bl: 0, br: 0 });
    g.lineStyle(9, 0x2f8f3f, 1);
    g.strokeCircle(doorX + 23, ground - 62, 12);
    g.fillStyle(0xe53950, 1);
    g.fillCircle(doorX + 23, ground - 50, 5);

    // window with a tree
    const winX = doorX + 70;
    const winY = this.roofBaseY + 30;
    g.fillStyle(0xffe6a3, 1);
    g.fillRect(winX, winY, 70, 60);
    g.fillStyle(0x2f8f3f, 1);
    g.fillTriangle(winX + 35, winY + 6, winX + 14, winY + 54, winX + 56, winY + 54);
    g.fillStyle(0xffe14d, 1);
    g.fillCircle(winX + 35, winY + 8, 4);
    g.lineStyle(4, 0xffffff, 1);
    g.strokeRect(winX, winY, 70, 60);
    this.windowGlow = scene.add.rectangle(winX + 35, winY + 30, 90, 80, 0xfff2b0, 0).setBlendMode(Phaser.BlendModes.ADD);

    c.add([g, this.windowGlow]);

    // string lights along the roof edges
    const steps = 7;
    for (let i = 0; i <= steps * 2; i++) {
      const t = i / (steps * 2);
      const x = -this.halfRoof + t * this.halfRoof * 2;
      const y = this.roofYAt(x) + 10;
      const light = scene.add.circle(x, y, 6, LIGHT_COLORS[i % LIGHT_COLORS.length], 0.45);
      this.lights.push(light);
      c.add(light);
    }

    // "needs a present" bubble above the chimney
    this.bubble = scene.add.container(this.chimneyDx, this.chimneyTopY - 70);
    const bubbleBg = scene.add.circle(0, 0, 36, 0xffffff, 0.92);
    const tail = scene.add.triangle(0, 36, -10, 0, 10, 0, 0, 16, 0xffffff, 0.92);
    this.bubbleIcon = scene.add.text(0, 0, '🎁', { fontFamily: FONT, fontSize: '40px', padding: { x: 6, y: 6 } }).setOrigin(0.5);
    this.bubble.add([bubbleBg, tail, this.bubbleIcon]);
    c.add(this.bubble);
    scene.tweens.add({ targets: this.bubble, y: this.bubble.y - 12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Roof surface y at local x (relative to house center), or Infinity if not over the roof. */
  roofYAt(localX: number): number {
    const ax = Math.abs(localX);
    if (ax > this.halfRoof) return Infinity;
    return this.roofBaseY - this.roofH * (1 - ax / this.halfRoof);
  }

  get chimneyScreenX(): number {
    return this.screenX + this.chimneyDx;
  }

  /** FLY-04: present landed -> ✅, lights brighter and twinkling. */
  setDelivered(): void {
    this.needs = false;
    this.bubbleIcon.setText('✅');
    this.scene.tweens.add({ targets: this.bubble, scale: 1.3, duration: 150, yoyo: true });
    this.scene.tweens.add({ targets: this.bubble, alpha: 0.6, delay: 1500, duration: 600 });
    this.windowGlow.setFillStyle(0xfff2b0, 0.35);
    this.lights.forEach((l, i) => {
      l.setAlpha(1).setRadius(8);
      this.scene.tweens.add({ targets: l, alpha: 0.35, duration: 380, yoyo: true, repeat: -1, delay: (i % 3) * 180 });
    });
  }

  popup(text: string, color = '#fff27a'): void {
    const t = this.scene.add
      .text(this.chimneyDx, this.chimneyTopY - 130, text, {
        fontFamily: FONT,
        fontSize: '52px',
        color,
        stroke: '#1a1440',
        strokeThickness: 8,
        padding: { x: 6, y: 6 },
      })
      .setOrigin(0.5);
    this.container.add(t);
    this.scene.tweens.add({ targets: t, y: t.y - 90, alpha: 0, duration: 1300, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }
}
