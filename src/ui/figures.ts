import Phaser from 'phaser';

/** Placeholder Santa built from shapes. */
export function makeSanta(scene: Phaser.Scene, x: number, y: number, scale = 1, yawning = false): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const body = scene.add.ellipse(0, 40, 130, 140, 0xd62e3c);
  const belt = scene.add.rectangle(0, 55, 130, 18, 0x222222);
  const buckle = scene.add.rectangle(0, 55, 26, 22, 0xffcc33);
  const face = scene.add.circle(0, -40, 44, 0xf6c9a8);
  const beard = scene.add.ellipse(0, -8, 100, 80, 0xffffff);
  const eyeL = scene.add.ellipse(-15, -50, 9, yawning ? 3 : 11, 0x222222);
  const eyeR = scene.add.ellipse(15, -50, 9, yawning ? 3 : 11, 0x222222);
  const nose = scene.add.circle(0, -38, 8, 0xe79a8a);
  const mouth = scene.add.ellipse(0, -14, yawning ? 26 : 22, yawning ? 30 : 8, 0x7a2a2a);
  const hat = scene.add.triangle(0, -100, 0, 70, 92, 70, 64, 0, 0xd62e3c);
  const brim = scene.add.rectangle(0, -70, 104, 22, 0xffffff).setOrigin(0.5);
  const pom = scene.add.circle(18, -136, 14, 0xffffff);
  c.add([body, belt, buckle, face, beard, eyeL, eyeR, nose, mouth, hat, brim, pom]);
  c.setScale(scale);
  return c;
}

/** Santa's Trophy: gold cup with a star on top (WIN-01). */
export function makeTrophy(scene: Phaser.Scene, x: number, y: number, scale = 1): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const gold = 0xffc934;
  const dark = 0xd99a12;
  g.lineStyle(14, gold, 1);
  g.strokeCircle(-62, -20, 30);
  g.strokeCircle(62, -20, 30);
  g.fillStyle(gold, 1);
  g.beginPath();
  g.moveTo(-70, -70);
  g.lineTo(70, -70);
  g.lineTo(55, 10);
  g.lineTo(18, 40);
  g.lineTo(-18, 40);
  g.lineTo(-55, 10);
  g.closePath();
  g.fillPath();
  g.fillRect(-12, 40, 24, 40);
  g.fillStyle(dark, 1);
  g.fillRoundedRect(-55, 78, 110, 30, 8);
  g.fillStyle(0xffffff, 0.45);
  g.fillRect(-45, -60, 14, 55);
  const star = scene.add.star(0, -105, 5, 16, 36, 0xfff27a).setStrokeStyle(4, 0xffffff);
  c.add([g, star]);
  c.setScale(scale);
  return c;
}
