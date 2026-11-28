import Phaser from 'phaser';

/** Makes all placeholder textures from shapes (ART-01: shapes until Phase 4). */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.makeReindeer('reindeer', 0x3d7be0);
    this.makeReindeer('reindeerLead', 0xff3355);
    this.makeSleigh();
    [0xe53950, 0x3fa34d, 0x3f7fe0, 0xb05ad6].forEach((c, i) => this.makePresent(`present${i}`, c));
    this.makeDot('snow', 5, 0xffffff);
    this.makeDot('spark', 7, 0xffffff);
    this.makeHills('hillsFar', 0x2b3d7a, 260, 60, 1);
    this.makeHills('hillsNear', 0xcfdcf5, 200, 45, 2);
    this.makeMountains();
    this.scene.start('Title');
  }

  private gfx(): Phaser.GameObjects.Graphics {
    return this.make.graphics({}, false);
  }

  private makeReindeer(key: string, harness: number): void {
    const g = this.gfx();
    const brown = 0x9a6233;
    // antlers
    g.lineStyle(5, 0x5a3a1a, 1);
    g.lineBetween(84, 22, 78, 4);
    g.lineBetween(78, 4, 70, 0);
    g.lineBetween(80, 10, 88, 2);
    g.lineBetween(92, 22, 96, 4);
    g.lineBetween(96, 4, 104, 0);
    // legs stretched out (flying pose)
    g.lineStyle(7, 0x6e4322, 1);
    g.lineBetween(30, 52, 10, 66);
    g.lineBetween(38, 54, 22, 72);
    g.lineBetween(62, 54, 82, 70);
    g.lineBetween(70, 52, 94, 62);
    // body
    g.fillStyle(brown, 1);
    g.fillEllipse(50, 44, 74, 32);
    // neck + head
    g.fillEllipse(80, 34, 22, 30);
    g.fillEllipse(92, 26, 30, 20);
    g.fillStyle(0x222222, 1);
    g.fillCircle(106, 26, 5); // nose
    g.fillCircle(90, 22, 3); // eye
    // tail + belly
    g.fillStyle(0xf5e6d3, 1);
    g.fillCircle(14, 38, 7);
    g.fillEllipse(50, 54, 46, 10);
    // harness + bell
    g.fillStyle(harness, 1);
    g.fillRect(56, 28, 10, 32);
    g.fillStyle(0xffcc33, 1);
    g.fillCircle(61, 62, 6);
    g.generateTexture(key, 112, 80);
    g.destroy();
  }

  private makeSleigh(): void {
    const g = this.gfx();
    // runner
    g.lineStyle(7, 0xffcc33, 1);
    g.beginPath();
    g.moveTo(8, 88);
    g.lineTo(140, 88);
    g.arc(140, 72, 16, Math.PI / 2, -Math.PI / 2, true);
    g.strokePath();
    g.lineBetween(40, 70, 40, 88);
    g.lineBetween(110, 70, 110, 88);
    // body
    g.fillStyle(0xd62e3c, 1);
    g.fillRoundedRect(8, 30, 130, 44, 16);
    g.fillRoundedRect(0, 14, 40, 50, 14);
    g.fillStyle(0xa81f2c, 1);
    g.fillRoundedRect(20, 40, 100, 10, 5);
    g.lineStyle(4, 0xffcc33, 1);
    g.strokeRoundedRect(8, 30, 130, 44, 16);
    g.generateTexture('sleigh', 164, 100);
    g.destroy();
  }

  private makePresent(key: string, color: number): void {
    const g = this.gfx();
    g.fillStyle(color, 1);
    g.fillRect(2, 12, 34, 28);
    g.fillStyle(0xffe14d, 1);
    g.fillRect(15, 12, 8, 28);
    g.fillRect(2, 22, 34, 8);
    g.fillCircle(13, 8, 7);
    g.fillCircle(25, 8, 7);
    g.generateTexture(key, 38, 42);
    g.destroy();
  }

  private makeDot(key: string, r: number, color: number): void {
    const g = this.gfx();
    g.fillStyle(color, 1);
    g.fillCircle(r, r, r);
    g.generateTexture(key, r * 2, r * 2);
    g.destroy();
  }

  /** Seamless rolling hills (integer sine periods so it tiles). */
  private makeHills(key: string, color: number, base: number, amp: number, periods: number): void {
    const w = 1200, h = 420;
    const g = this.gfx();
    g.fillStyle(color, 1);
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const a = (x / w) * Math.PI * 2;
      const y = h - base - amp * Math.sin(a * periods + 0.7) - amp * 0.5 * Math.sin(a * (periods + 2) + 1.9);
      g.lineTo(x, y);
    }
    g.lineTo(w, h);
    g.closePath();
    g.fillPath();
    g.generateTexture(key, w, h);
    g.destroy();
  }

  /** Snowy mountains for the trip home (HOME-01). */
  private makeMountains(): void {
    const w = 1400, h = 520;
    const g = this.gfx();
    const peaks: { x: number; y: number }[] = [];
    const ys = [420, 120, 380, 60, 340, 170, 400, 90, 360, 420];
    ys.forEach((y, i) => peaks.push({ x: (i / (ys.length - 1)) * w, y }));
    g.fillStyle(0x4a5a9a, 1);
    g.beginPath();
    g.moveTo(0, h);
    peaks.forEach((p) => g.lineTo(p.x, p.y));
    g.lineTo(w, h);
    g.closePath();
    g.fillPath();
    g.fillStyle(0xf4f8ff, 1);
    for (let i = 1; i < peaks.length - 1; i++) {
      const p = peaks[i], l = peaks[i - 1], r = peaks[i + 1];
      if (p.y > l.y || p.y > r.y) continue; // only real peaks
      const f = 0.28;
      g.fillTriangle(p.x, p.y, p.x + (l.x - p.x) * f, p.y + (l.y - p.y) * f, p.x + (r.x - p.x) * f, p.y + (r.y - p.y) * f);
    }
    g.generateTexture('mountains', w, h);
    g.destroy();
  }
}
