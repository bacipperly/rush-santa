import Phaser from 'phaser';

export const FONT =
  '"Arial Rounded MT Bold", "Trebuchet MS", "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

export function textStyle(size: number, color = '#ffffff', stroke = '#1a1440'): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: FONT,
    fontSize: `${size}px`,
    color,
    stroke,
    strokeThickness: Math.max(2, Math.round(size / 9)),
    padding: { x: 8, y: 8 },
  };
}

// Sky colors over the night: dark navy -> purple -> pink/orange -> light blue (FLY-05)
const STOPS = [
  { t: 0, top: 0x060b2a, bot: 0x18266a },
  { t: 0.5, top: 0x2a1652, bot: 0x6b3a8f },
  { t: 0.8, top: 0x7a3d7a, bot: 0xf2955a },
  { t: 1, top: 0x7fc4f5, bot: 0xffe3a3 },
];

function lerpColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}

export function skyAt(night: number): { top: number; bot: number } {
  const n = Phaser.Math.Clamp(night, 0, 1);
  for (let i = 0; i < STOPS.length - 1; i++) {
    const a = STOPS[i], b = STOPS[i + 1];
    if (n <= b.t) {
      const t = (n - a.t) / (b.t - a.t);
      return { top: lerpColor(a.top, b.top, t), bot: lerpColor(a.bot, b.bot, t) };
    }
  }
  return { top: STOPS[3].top, bot: STOPS[3].bot };
}

export function drawSky(g: Phaser.GameObjects.Graphics, night: number, w: number, h: number): void {
  const { top, bot } = skyAt(night);
  g.clear();
  g.fillGradientStyle(top, top, bot, bot, 1);
  g.fillRect(0, 0, w, h);
}
