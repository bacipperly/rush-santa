import Phaser from 'phaser';
import { CONFIG } from '../config';
import { sfx } from '../audio/sfx';
import { House } from '../objects/House';
import { Team } from '../objects/Team';
import { makeButton, makeMuteButton, RoundButton } from '../ui/button';
import { drawSky, FONT, textStyle } from '../ui/style';
import { RoundResult, session } from '../state';

type Phase = 'intro' | 'deliver' | 'home' | 'landing' | 'over';

interface Present {
  img: Phaser.GameObjects.Image;
  mode: 'fall' | 'bounce' | 'return';
  wx: number; // world x while falling
  x: number; // screen x while bouncing / returning
  y: number;
  vx: number;
  vy: number;
  t: number;
}

interface Pickup {
  obj: Phaser.GameObjects.Container | Phaser.GameObjects.Star;
  wx: number;
  y: number;
  r: number;
  taken: boolean;
}

const W = CONFIG.width;
const H = CONFIG.height;
const MARGIN = 500; // houses are kept within [-MARGIN, townLen-MARGIN] of screen space

/**
 * FLY-01..05, PTS-01, HOME-01: the whole night in one scene.
 * Deliver phase: the town loops. Home phase: town stops looping, hills/stars/clouds, runway.
 */
export class FlightScene extends Phaser.Scene {
  private phase: Phase = 'intro';
  private camX = 0;
  private speed = 0;
  private team!: Team;
  private houses: House[] = [];
  private townLen = 0;
  private presents: Present[] = [];
  private delivered = 0;
  private streak = 0;
  private result!: RoundResult;
  private deliverLeft = 0;
  private homeLeft = 0;
  private night = 0;
  private nightAtHome = 0.5;
  private roosterDone = false;
  private elapsed = 0;

  // input (FLY-02)
  private steerId = -1;
  private steerLastY = 0;
  private steerDelta = 0;
  private zoomId = -1;
  private taps = new Map<number, { x: number; y: number; at: number }>();
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  // home stretch (HOME-01)
  private homeStartX = 0;
  private runwayX = 0;
  private pickupsStars: Pickup[] = [];
  private pickupsClouds: Pickup[] = [];
  private inCloud = false;
  private runway?: Phaser.GameObjects.Container;
  private runwayLights: Phaser.GameObjects.Arc[] = [];

  // visuals
  private sky!: Phaser.GameObjects.Graphics;
  private skyStars!: Phaser.GameObjects.Container;
  private moon!: Phaser.GameObjects.Container;
  private mountains!: Phaser.GameObjects.TileSprite;
  private hillsFar!: Phaser.GameObjects.TileSprite;
  private hillsNear!: Phaser.GameObjects.TileSprite;
  private guide!: Phaser.GameObjects.Graphics;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private bigSun!: Phaser.GameObjects.Arc;

  // HUD
  private clockText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private presentIcons: Phaser.GameObjects.Image[] = [];
  private lockIcon!: Phaser.GameObjects.Text;
  private sunTrack!: Phaser.GameObjects.Graphics;
  private sunDot!: Phaser.GameObjects.Arc;
  private dropBtn!: RoundButton;
  private zoomBtn!: RoundButton;
  private homeArrow!: Phaser.GameObjects.Container;
  private landArrow!: Phaser.GameObjects.Text;

  constructor() {
    super('Flight');
  }

  create(): void {
    // Scenes are reused: reset everything here, not in field initializers.
    this.phase = 'intro';
    this.camX = 0;
    this.speed = CONFIG.flySpeed.cruise;
    this.houses = [];
    this.presents = [];
    this.delivered = 0;
    this.streak = 0;
    this.result = { delivered: 0, presentPts: 0, comboBonus: 0, deliverBonus: 0, homeBonus: 0, stars: 0, starPts: 0 };
    this.deliverLeft = CONFIG.deliverSeconds;
    this.homeLeft = CONFIG.flyHomeSeconds;
    this.night = 0;
    this.roosterDone = false;
    this.elapsed = 0;
    this.steerId = -1;
    this.steerDelta = 0;
    this.zoomId = -1;
    this.pickupsStars = [];
    this.pickupsClouds = [];
    this.inCloud = false;
    this.runway = undefined;
    this.runwayLights = [];
    this.presentIcons = [];

    this.buildBackground();
    this.buildTown();
    this.team = new Team(this, CONFIG.groundY - 60);
    this.guide = this.add.graphics().setDepth(55);
    this.sparks = this.add
      .particles(0, 0, 'spark', {
        speed: { min: 80, max: 280 },
        angle: { min: 200, max: 340 },
        lifespan: 800,
        scale: { start: 1.2, end: 0 },
        gravityY: 250,
        tint: [0xffffff, 0xfff07a, 0xffb3e6, 0xa0f0ff],
        emitting: false,
      })
      .setDepth(70);
    this.buildHud();
    this.setupInput();

    // Intro: team lifts off from the snow (driven in update()), then the deliver timer starts.
    sfx.jingle();
    if (session.round === 1) this.showSteerDemo();
  }

  // ---------------------------------------------------------------- building

  private buildBackground(): void {
    this.sky = this.add.graphics().setDepth(0);
    drawSky(this.sky, 0, W, CONFIG.groundY + 40);

    this.skyStars = this.add.container(0, 0).setDepth(1);
    const rng = new Phaser.Math.RandomDataGenerator(['sky']);
    for (let i = 0; i < 90; i++) {
      const s = this.add.circle(rng.between(0, W), rng.between(10, 620), rng.realInRange(1.2, 3.2), 0xffffff, rng.realInRange(0.5, 1));
      this.skyStars.add(s);
      this.tweens.add({ targets: s, alpha: 0.2, duration: rng.between(600, 1800), yoyo: true, repeat: -1, delay: rng.between(0, 1500) });
    }
    this.moon = this.add.container(1080, 190).setDepth(1);
    this.moon.add([this.add.circle(0, 0, 70, 0xfff6d5, 0.2), this.add.circle(0, 0, 52, 0xfff6d5)]);

    this.bigSun = this.add.circle(W / 2, CONFIG.groundY + 140, 120, 0xffd54d).setDepth(2);

    this.mountains = this.add.tileSprite(0, CONFIG.groundY - 470, W, 520, 'mountains').setOrigin(0, 0).setDepth(3).setAlpha(0);
    this.hillsFar = this.add.tileSprite(0, CONFIG.groundY - 380, W, 420, 'hillsFar').setOrigin(0, 0).setDepth(4);
    this.hillsNear = this.add.tileSprite(0, CONFIG.groundY - 300, W, 420, 'hillsNear').setOrigin(0, 0).setDepth(5).setAlpha(0.55);
    this.add.rectangle(0, CONFIG.groundY, W, H - CONFIG.groundY, 0xeaf2ff).setOrigin(0, 0).setDepth(40);
    this.add.rectangle(0, CONFIG.groundY, W, 8, 0xb9cdf0).setOrigin(0, 0).setDepth(41);

    // falling snow
    this.add
      .particles(0, 0, 'snow', {
        x: { min: 0, max: W + 300 },
        y: -10,
        lifespan: 9000,
        speedY: { min: 40, max: 100 },
        speedX: { min: -90, max: -30 },
        scale: { min: 0.4, max: 1.2 },
        alpha: { min: 0.5, max: 0.9 },
        frequency: 90,
      })
      .setDepth(90);
  }

  private buildTown(): void {
    const n = CONFIG.houses[CONFIG.difficulty] + CONFIG.housesAddedPerRound * (session.round - 1);
    const rng = new Phaser.Math.RandomDataGenerator([`town-${session.round}`]);
    this.townLen = Math.max(n * CONFIG.houseSpacing, W + MARGIN * 2);
    for (let i = 0; i < n; i++) {
      const x = 900 + i * CONFIG.houseSpacing + rng.between(-80, 80);
      this.houses.push(new House(this, x, rng));
    }
  }

  private buildHud(): void {
    const n = this.houses.length;
    // clock (FLY-05)
    this.add.rectangle(24, 22, 330, 110, 0x0b1033, 0.55).setOrigin(0, 0).setDepth(150).setStrokeStyle(4, 0xffffff, 0.4);
    this.clockText = this.add.text(44, 40, '', textStyle(64)).setDepth(151);
    // score (PTS-01)
    this.scoreText = this.add.text(380, 42, '', textStyle(56, '#fff27a')).setDepth(151);

    // presents left + locked North Pole (HOME-01)
    const startX = W / 2 - ((n - 1) * 38) / 2 + 40;
    for (let i = 0; i < n; i++) {
      this.presentIcons.push(this.add.image(startX + i * 38, 160, `present${i % 4}`).setDepth(151).setScale(0.85));
    }
    this.lockIcon = this.add.text(startX + n * 38 + 20, 160, '🔒', { fontFamily: FONT, fontSize: '40px', padding: { x: 6, y: 6 } })
      .setOrigin(0.5)
      .setDepth(151);

    // rising sun along the bottom edge (FLY-05)
    this.sunTrack = this.add.graphics().setDepth(150);
    this.sunTrack.lineStyle(10, 0xffffff, 0.3);
    this.sunTrack.lineBetween(70, H - 50, 900, H - 50);
    this.add.circle(70, H - 50, 16, 0xfff6d5).setDepth(150); // moon end
    this.sunDot = this.add.circle(70, H - 50, 26, 0xffd54d).setDepth(151).setStrokeStyle(4, 0xffffff);

    // buttons (FLY-02): right side, away from the bottom edge
    const main = CONFIG.buttonGamePx.main;
    const bx = W - main / 2 - 60;
    this.zoomBtn = makeButton(this, bx, 470, main, '🚀', 0x2f6fd6, (p) => {
      this.zoomId = p.id;
      this.zoomBtn.halo.setVisible(true);
    });
    this.dropBtn = makeButton(this, bx, 760, main, '🎁', 0xd62e3c, () => this.tryDrop());
    makeMuteButton(this);

    // "go home" arrow, shown when the last present lands
    this.homeArrow = this.add.container(W - 300, 300).setDepth(160).setVisible(false);
    this.homeArrow.add([
      this.add.text(0, 0, '🏠', { fontFamily: FONT, fontSize: '90px', padding: { x: 8, y: 8 } }).setOrigin(0.5),
      this.add.text(110, 0, '➡️', { fontFamily: FONT, fontSize: '90px', padding: { x: 8, y: 8 } }).setOrigin(0.5),
    ]);
    this.landArrow = this.add.text(0, 0, '⬇️', { fontFamily: FONT, fontSize: '90px', padding: { x: 8, y: 8 } })
      .setOrigin(0.5)
      .setDepth(160)
      .setVisible(false);
    this.tweens.add({ targets: this.landArrow, scale: 1.2, duration: 400, yoyo: true, repeat: -1 });
  }

  /** Voice-free animated demo: a finger dragging up and down in the steer zone. */
  private showSteerDemo(): void {
    const hand = this.add.text(W * 0.33, 520, '👆', { fontFamily: FONT, fontSize: '110px', padding: { x: 8, y: 8 } })
      .setOrigin(0.5)
      .setDepth(170);
    const arrows = this.add.text(W * 0.33 - 110, 520, '↕', textStyle(120)).setOrigin(0.5).setDepth(170);
    this.tweens.add({ targets: hand, y: 380, duration: 700, yoyo: true, repeat: 3, ease: 'Sine.easeInOut' });
    this.tweens.add({
      targets: [hand, arrows],
      alpha: 0,
      delay: 5200,
      duration: 500,
      onComplete: () => {
        hand.destroy();
        arrows.destroy();
      },
    });
  }

  private setupInput(): void {
    // Multi-touch: 3 touch pointers are set in the game config (input.activePointers).
    this.taps.clear();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      // A quick tap on the sleigh or a reindeer = Drop (checked on release, so dragging
      // from the sleigh still steers instead of throwing presents).
      if (this.team.containsPoint(p.x, p.y)) this.taps.set(p.id, { x: p.x, y: p.y, at: this.time.now });
      if (p.x < W * (2 / 3) && this.steerId === -1) {
        this.steerId = p.id;
        this.steerLastY = p.y;
      }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id === this.steerId) {
        this.steerDelta += p.y - this.steerLastY;
        this.steerLastY = p.y;
      }
    });
    const release = (p: Phaser.Input.Pointer) => {
      const tap = this.taps.get(p.id);
      if (tap) {
        this.taps.delete(p.id);
        const quick = this.time.now - tap.at <= CONFIG.tapMaxMs;
        const still = Phaser.Math.Distance.Between(tap.x, tap.y, p.x, p.y) <= CONFIG.tapMaxMovePx;
        if (quick && still) this.tryDrop();
      }
      if (p.id === this.steerId) this.steerId = -1;
      if (p.id === this.zoomId) {
        this.zoomId = -1;
        this.zoomBtn.halo.setVisible(false);
      }
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    this.input.on('gameout', () => {
      this.steerId = -1;
      this.zoomId = -1;
      this.zoomBtn.halo.setVisible(false);
    });

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }
  }

  // ---------------------------------------------------------------- update

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.1);
    this.elapsed += dt;

    this.updateSpeed(dt);
    this.camX += this.speed * dt;
    this.updateVertical(dt);
    this.updateTimers(dt);
    this.updateHouses();
    this.updatePresents(dt);
    if (this.phase === 'home' || this.phase === 'landing') this.updateHome();
    this.team.update(dt, this.speed);
    this.updateSky();
    this.updateHud();

    if (this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey)) this.tryDrop();
  }

  private get isZooming(): boolean {
    return this.zoomId !== -1 || !!this.cursors?.right.isDown;
  }

  private get isTouchingControls(): boolean {
    return this.steerId !== -1 || this.isZooming || !!this.cursors?.up.isDown || !!this.cursors?.down.isDown;
  }

  private updateSpeed(dt: number): void {
    if (this.phase === 'landing' || this.phase === 'over') return; // tweens drive speed
    let target = CONFIG.flySpeed.cruise;
    if (this.phase !== 'intro') {
      if (this.isZooming) target = CONFIG.flySpeed.max;
      else if (this.cursors?.left.isDown) target = CONFIG.flySpeed.min;
    }
    if (this.inCloud) target *= CONFIG.cloudSlowdown;
    const rate = this.inCloud ? CONFIG.speedChangeRate * 3 : CONFIG.speedChangeRate;
    if (this.speed < target) this.speed = Math.min(target, this.speed + rate * dt);
    else this.speed = Math.max(target, this.speed - rate * dt);
  }

  private updateVertical(dt: number): void {
    if (this.phase === 'intro') {
      const p = Math.min(1, this.elapsed / CONFIG.introSeconds);
      const start = CONFIG.groundY - 60;
      this.team.y = start + (420 - start) * Math.sin((p * Math.PI) / 2);
      if (p >= 1) this.phase = 'deliver';
    }
    if (this.phase !== 'deliver' && this.phase !== 'home') {
      this.steerDelta = 0;
      return;
    }
    // FLY-02: the sleigh moves the same distance your finger moves
    let y = this.team.y + this.steerDelta;
    this.steerDelta = 0;
    if (this.cursors?.up.isDown) y -= CONFIG.verticalSpeed * dt;
    if (this.cursors?.down.isDown) y += CONFIG.verticalSpeed * dt;

    // No crashing: the top of the screen and the roofs bounce you softly.
    if (y < CONFIG.skyTopY) y = CONFIG.skyTopY + (y - CONFIG.skyTopY) * 0.2;
    const limit = this.lowestAllowedY();
    if (y > limit) y += (limit - y) * Math.min(1, dt * 12);
    this.team.y = Phaser.Math.Clamp(y, CONFIG.skyTopY - 20, CONFIG.groundY - 70);
  }

  private lowestAllowedY(): number {
    let limit = CONFIG.groundY - 110;
    const left = this.team.x - 90;
    const right = this.team.leadPos.x + 50;
    for (const h of this.houses) {
      if (!h.container.visible) continue;
      if (h.screenX + h.halfRoof > left && h.screenX - h.halfRoof < right) {
        limit = Math.min(limit, h.topY - CONFIG.roofClearance);
      }
    }
    return limit;
  }

  private updateTimers(dt: number): void {
    if (this.phase === 'deliver') {
      this.deliverLeft = Math.max(0, this.deliverLeft - dt);
      if (this.deliverLeft <= CONFIG.roosterAtSeconds && !this.roosterDone) this.oneMinuteWarning();
      if (this.deliverLeft <= 0) this.sunCameUp();
    } else if (this.phase === 'home') {
      this.homeLeft = Math.max(0, this.homeLeft - dt);
      if (this.homeLeft <= CONFIG.roosterAtSeconds && !this.roosterDone) this.oneMinuteWarning();
      if (this.homeLeft <= 0) this.sunCameUp();
    }
  }

  private oneMinuteWarning(): void {
    this.roosterDone = true;
    sfx.rooster();
    this.clockText.setColor('#ffb347');
    this.tweens.add({ targets: this.clockText, scale: 1.15, duration: 300, yoyo: true, repeat: 5 });
  }

  /** Screen x of a house. Deliver phase: the town loops (FLY-01). */
  private updateHouses(): void {
    const looping = this.phase === 'intro' || this.phase === 'deliver';
    for (const h of this.houses) {
      if (looping) {
        h.screenX = Phaser.Math.Wrap(h.townX - this.camX + MARGIN, 0, this.townLen) - MARGIN;
        h.container.setVisible(h.screenX > -400 && h.screenX < W + 400);
      } else {
        h.screenX = h.absX - this.camX;
        h.container.setVisible(h.absX < this.homeStartX - 150 && h.screenX > -400 && h.screenX < W + 400);
      }
      h.container.x = h.screenX;
    }
    const looped = this.camX;
    this.hillsFar.tilePositionX = looped * 0.15;
    this.hillsNear.tilePositionX = looped * 0.35;
    this.mountains.tilePositionX = looped * 0.08;
  }

  // ---------------------------------------------------------------- presents (FLY-04)

  private presentsInSleigh(): number {
    return this.houses.length - this.delivered - this.presents.length;
  }

  private tryDrop(): void {
    if (this.phase !== 'deliver') return;
    if (this.presentsInSleigh() <= 0) {
      sfx.boop();
      return;
    }
    const p = this.team.dropPoint();
    const img = this.add.image(p.x, p.y, `present${this.presents.length % 4}`).setDepth(60);
    this.presents.push({
      img,
      mode: 'fall',
      wx: this.camX + p.x,
      x: p.x,
      y: p.y,
      vx: this.speed * CONFIG.presentForwardFactor,
      vy: CONFIG.presentToss,
      t: 0,
    });
    this.team.throwAnim();
    sfx.whoosh();
  }

  private updatePresents(dt: number): void {
    const g = CONFIG.presentGravity;
    for (let i = this.presents.length - 1; i >= 0; i--) {
      const pr = this.presents[i];
      pr.t += dt;
      if (pr.mode === 'fall') {
        const prevY = pr.y;
        pr.wx += pr.vx * dt;
        pr.vy += g * dt;
        pr.y += pr.vy * dt;
        pr.x = pr.wx - this.camX;
        pr.img.rotation += dt * 3;
        this.checkPresentHit(pr, prevY);
      } else if (pr.mode === 'bounce') {
        pr.vy += g * dt;
        pr.y += pr.vy * dt;
        pr.x += pr.vx * dt;
        pr.img.rotation -= dt * 8;
        if (pr.t > 0.45) {
          pr.mode = 'return';
          pr.t = 0;
        }
      } else {
        // Presents can never be lost: fly back to Santa.
        const target = this.team.dropPoint();
        const k = Math.min(1, dt * CONFIG.presentReturnSpeed);
        pr.x += (target.x - pr.x) * k;
        pr.y += (target.y - pr.y) * k;
        pr.img.setScale(Math.max(0.5, pr.img.scale - dt * 0.4));
        if (Phaser.Math.Distance.Between(pr.x, pr.y, target.x, target.y) < 30 || pr.t > 2.5) {
          pr.img.destroy();
          this.presents.splice(i, 1);
          sfx.boop();
          continue;
        }
      }
      pr.img.setPosition(pr.x, pr.y);
    }
  }

  private checkPresentHit(pr: Present, prevY: number): void {
    const half = CONFIG.chimneyCatchWidth / 2;
    for (const h of this.houses) {
      if (!h.container.visible) continue;
      // into the chimney?
      if (prevY < h.chimneyTopY && pr.y >= h.chimneyTopY && Math.abs(pr.x - h.chimneyScreenX) <= half) {
        if (h.needs) this.deliverTo(h, pr);
        else this.miss(pr, h.chimneyTopY);
        return;
      }
      // onto the roof?
      const roofY = h.roofYAt(pr.x - h.screenX);
      if (pr.y >= roofY) {
        this.miss(pr, roofY);
        return;
      }
    }
    if (pr.y >= CONFIG.groundY - 12) this.miss(pr, CONFIG.groundY - 12);
  }

  private miss(pr: Present, y: number): void {
    pr.mode = 'bounce';
    pr.t = 0;
    pr.y = y;
    pr.vy = -420;
    pr.vx = -60;
    this.streak = 0; // PTS-01: a miss resets the combo
    sfx.boing();
  }

  private deliverTo(h: House, pr: Present): void {
    const idx = this.presents.indexOf(pr);
    if (idx >= 0) this.presents.splice(idx, 1);
    pr.img.destroy();

    h.setDelivered();
    this.delivered++;
    this.streak++;
    const pts = this.streak >= 3 ? CONFIG.points.combo3Plus : this.streak === 2 ? CONFIG.points.combo2 : CONFIG.points.present;
    this.result.delivered = this.delivered;
    this.result.presentPts += CONFIG.points.present;
    this.result.comboBonus += pts - CONFIG.points.present;
    h.popup(`+${pts}`);
    this.sparks.explode(22, h.chimneyScreenX, h.chimneyTopY - 10);
    sfx.poof();

    const icon = this.presentIcons[this.delivered - 1];
    if (icon) this.tweens.add({ targets: icon, alpha: 0.2, scale: 0.6, duration: 300 });

    if (this.delivered >= this.houses.length) this.startHome();
  }

  // ---------------------------------------------------------------- home (HOME-01)

  private startHome(): void {
    this.result.deliverBonus = Math.floor(this.deliverLeft) * CONFIG.points.perSecondLeft;
    this.phase = 'home';
    this.homeLeft = CONFIG.flyHomeSeconds;
    this.roosterDone = false;
    this.nightAtHome = Math.max(this.night, 0.5 * (1 - this.deliverLeft / CONFIG.deliverSeconds));
    this.clockText.setColor('#ffffff');

    // Freeze the town where it is on screen; it stops looping.
    for (const h of this.houses) h.absX = this.camX + h.screenX;
    this.homeStartX = this.camX + W + 150;
    const sleighWorldX = this.camX + this.team.x;
    this.runwayX = sleighWorldX + CONFIG.homeDistance;

    this.spawnHomeStretch();
    this.buildRunway();

    sfx.hoHo();
    this.time.delayedCall(900, () => sfx.jingle());
    this.team.flashStar();
    this.team.cheer();
    this.lockIcon.setText('🔓');
    this.tweens.add({ targets: this.lockIcon, scale: 1.6, duration: 250, yoyo: true, repeat: 2 });
    this.tweens.add({ targets: [this.dropBtn.container], alpha: 0, duration: 400, onComplete: () => this.dropBtn.container.setVisible(false) });
    this.homeArrow.setVisible(true).setAlpha(1);
    this.tweens.add({ targets: this.homeArrow, x: this.homeArrow.x + 40, duration: 350, yoyo: true, repeat: 8 });
    this.tweens.add({
      targets: this.homeArrow,
      delay: 6000,
      duration: 600,
      scale: 0.55,
      x: W - 170,
      y: 300,
      alpha: 0.85,
    });
    this.tweens.add({ targets: this.mountains, alpha: 1, duration: 4000 });
  }

  private spawnHomeStretch(): void {
    const rng = new Phaser.Math.RandomDataGenerator([`home-${session.round}`]);
    const end = this.runwayX - 900;
    for (let x = this.homeStartX + 300; x < end; x += CONFIG.homeStarSpacing + rng.between(-150, 150)) {
      const y = rng.between(CONFIG.skyTopY + 40, CONFIG.groundY - 260);
      const star = this.add.star(-500, y, 5, 18, 40, 0xffe14d).setStrokeStyle(4, 0xffffff).setDepth(50);
      this.tweens.add({ targets: star, angle: 360, duration: 3000, repeat: -1 });
      this.tweens.add({ targets: star, scale: 1.2, duration: 500, yoyo: true, repeat: -1 });
      this.pickupsStars.push({ obj: star, wx: x, y, r: 70, taken: false });
    }
    for (let x = this.homeStartX + 1200; x < end; x += CONFIG.homeCloudSpacing + rng.between(-300, 300)) {
      const y = rng.between(CONFIG.skyTopY + 80, CONFIG.groundY - 260);
      const c = this.add.container(-500, y).setDepth(75);
      const puffs: [number, number, number][] = [[-70, 15, 60], [0, -15, 80], [70, 10, 62], [-20, 35, 60], [40, 35, 55]];
      puffs.forEach(([px, py, r]) => c.add(this.add.circle(px, py, r, 0xdfe6f3, 0.88)));
      c.add(this.add.text(0, 0, '❄️', { fontFamily: FONT, fontSize: '44px', padding: { x: 6, y: 6 } }).setOrigin(0.5));
      this.tweens.add({ targets: c, y: y + 18, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.pickupsClouds.push({ obj: c, wx: x, y, r: 105, taken: false });
    }
  }

  private buildRunway(): void {
    const c = (this.runway = this.add.container(-5000, 0).setDepth(42));
    const g = this.add.graphics();
    const len = CONFIG.runwayLength;
    const y = CONFIG.groundY;
    // placeholder North Pole beside the runway (where the sleigh stops): workshop + striped Ice Pole
    const wx = 1050;
    g.fillStyle(0x8a3b2a, 1);
    g.fillRect(wx, y - 240, 360, 240);
    g.fillStyle(0x3a2a4a, 1);
    g.fillTriangle(wx - 30, y - 240, wx + 390, y - 240, wx + 180, y - 380);
    g.fillStyle(0xffe6a3, 1);
    g.fillRect(wx + 40, y - 190, 70, 60);
    g.fillRect(wx + 250, y - 190, 70, 60);
    g.fillStyle(0x5a3a22, 1);
    g.fillRoundedRect(wx + 140, y - 120, 80, 120, { tl: 30, tr: 30, bl: 0, br: 0 });
    const poleX = 900;
    g.fillStyle(0xffffff, 1);
    g.fillRect(poleX - 14, y - 360, 28, 360);
    g.fillStyle(0xe53950, 1);
    for (let yy = y - 360; yy < y; yy += 50) g.fillRect(poleX - 14, yy, 28, 22);
    g.fillStyle(0xffe14d, 1);
    g.fillCircle(poleX, y - 372, 22);
    // runway strip
    g.fillStyle(0x6f7fa8, 1);
    g.fillRect(0, y - 6, len, 34);
    g.fillStyle(0xffffff, 1);
    for (let x = 40; x < len; x += 140) g.fillRect(x, y + 6, 70, 8);
    c.add(g);
    c.add(this.add.text(poleX, y - 440, 'ICE POLE', textStyle(40, '#ffffff')).setOrigin(0.5));
    for (let x = 0; x <= len; x += 100) {
      const l = this.add.circle(x, y - 14, 9, x % 200 === 0 ? 0x4dff88 : 0xffe14d, 0.25);
      this.runwayLights.push(l);
      c.add(l);
    }
  }

  private updateHome(): void {
    const sx = (wx: number) => wx - this.camX;
    const hits = this.team.hitPoints();

    for (const s of this.pickupsStars) {
      const x = sx(s.wx);
      s.obj.setVisible(!s.taken && x > -100 && x < W + 100);
      if (!s.obj.visible) continue;
      s.obj.x = x;
      if (this.phase === 'home' && hits.some((p) => Phaser.Math.Distance.Between(p.x, p.y, x, s.obj.y) < s.r)) {
        s.taken = true;
        this.result.stars++;
        this.result.starPts += CONFIG.starPoints;
        this.sparks.explode(16, x, s.obj.y);
        sfx.star();
        this.screenPopup(x, s.obj.y - 60, `+${CONFIG.starPoints}`);
      }
    }

    let inCloud = false;
    for (const c of this.pickupsClouds) {
      const x = sx(c.wx);
      c.obj.setVisible(x > -250 && x < W + 250);
      if (!c.obj.visible) continue;
      c.obj.x = x;
      if (hits.some((p) => Phaser.Math.Distance.Between(p.x, p.y, x, c.obj.y) < c.r)) inCloud = true;
    }
    if (inCloud && !this.inCloud) sfx.cloud();
    this.inCloud = inCloud && this.phase === 'home';

    if (!this.runway) return;
    const rx = sx(this.runwayX);
    this.runway.x = rx;
    const near = rx < W + 2500;
    const blinkOn = Math.floor(this.elapsed * 3) % 2 === 0;
    this.runwayLights.forEach((l, i) => l.setAlpha(near ? ((i % 2 === 0) === blinkOn ? 1 : 0.35) : 0.25));

    if (this.phase !== 'home') return;
    const sleighWorldX = this.camX + this.team.x;
    const overRunway = sleighWorldX > this.runwayX + 100;
    // hint: big down arrow over the runway
    this.landArrow.setVisible(rx < W - 100 && rx > -CONFIG.runwayLength + 400);
    this.landArrow.setPosition(Phaser.Math.Clamp(rx + 300, this.team.leadPos.x + 140, W - 320), CONFIG.groundY - 200);

    const low = this.team.y > CONFIG.groundY - CONFIG.landingMaxAltitude;
    const forced = sleighWorldX > this.runwayX + CONFIG.runwayLength - 800;
    if ((overRunway && low && !this.isTouchingControls) || forced) this.land();
  }

  /** HOME-01: let go over the runway and the sleigh touches down on its own. */
  private land(): void {
    this.phase = 'landing';
    this.result.homeBonus = Math.floor(this.homeLeft) * CONFIG.points.perSecondLeft;
    this.landArrow.setVisible(false);
    this.homeArrow.setVisible(false);
    this.tweens.add({ targets: this.team, y: CONFIG.groundY - 70, duration: 1500, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: this, speed: 0, duration: 2200, ease: 'Sine.easeOut' });
    this.time.delayedCall(1500, () => {
      sfx.land();
      this.team.cheer();
    });
    this.time.delayedCall(2600, () => sfx.cheer());
    this.time.delayedCall(3400, () => {
      this.cameras.main.fadeOut(400, 255, 255, 255);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Results', { result: this.result }));
    });
  }

  /** Either timer hit 0:00 (WIN-01 8.2). */
  private sunCameUp(): void {
    if (this.phase === 'over') return;
    this.phase = 'over';
    this.guide.clear();
    sfx.sunrise();
    this.tweens.add({ targets: this.bigSun, y: CONFIG.groundY - 260, scale: 1.4, duration: 1400, ease: 'Back.easeOut' });
    this.tweens.add({ targets: this, night: 1.0, duration: 800 });
    this.tweens.add({ targets: this, speed: 60, duration: 1200 });
    this.time.delayedCall(2200, () => {
      this.cameras.main.fadeOut(500, 255, 240, 200);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('StartOver'));
    });
  }

  // ---------------------------------------------------------------- sky + HUD

  private updateSky(): void {
    if (this.phase === 'deliver' || this.phase === 'intro') {
      this.night = 0.5 * (1 - this.deliverLeft / CONFIG.deliverSeconds);
    } else if (this.phase === 'home' || this.phase === 'landing') {
      const p = 1 - this.homeLeft / CONFIG.flyHomeSeconds;
      this.night = this.nightAtHome + (1 - this.nightAtHome) * p;
    }
    drawSky(this.sky, this.night, W, CONFIG.groundY + 40);
    const starsAlpha = Phaser.Math.Clamp(1 - this.night * 1.15, 0, 1);
    this.skyStars.setAlpha(starsAlpha);
    this.moon.setAlpha(Phaser.Math.Clamp(1 - this.night * 0.9, 0.15, 1));
    if (this.phase !== 'over') {
      // the real sun peeks up behind the hills near the end of the night
      this.bigSun.y = CONFIG.groundY + 140 - Math.max(0, this.night - 0.75) * 4 * 160;
    }
  }

  private updateHud(): void {
    const homeTime = this.phase === 'home' || this.phase === 'landing' || (this.phase === 'over' && this.delivered >= this.houses.length);
    const left = homeTime ? this.homeLeft : this.deliverLeft;
    const total = homeTime ? CONFIG.flyHomeSeconds : CONFIG.deliverSeconds;
    const s = Math.ceil(left);
    this.clockText.setText(`${homeTime ? '🏠' : '🎁'} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    this.scoreText.setText(`⭐ ${session.totalScore + this.liveRoundPoints()}`);

    const p = 1 - left / total;
    this.sunDot.x = 70 + p * 830;
    this.sunDot.setFillStyle(homeTime ? 0xffa94d : 0xffd54d);

    this.updateGuide();
  }

  private liveRoundPoints(): number {
    const r = this.result;
    return r.presentPts + r.comboBonus + r.deliverBonus + r.homeBonus + r.starPts;
  }

  /** Faint dotted line showing where a present will fall + Drop glow when it's lined up. */
  private updateGuide(): void {
    this.guide.clear();
    if (this.phase !== 'deliver' || this.presentsInSleigh() <= 0) {
      this.dropBtn.halo.setVisible(false);
      return;
    }
    const start = this.team.dropPoint();
    // Drawn relative to the houses (which scroll at `speed`), so the line ends where the
    // present will actually land on what's on screen now.
    const relVx = CONFIG.presentForwardFactor * this.speed;
    const g = CONFIG.presentGravity;
    const v0 = CONFIG.presentToss;

    this.guide.fillStyle(0xffffff, 0.45);
    for (let t = 0.12; t < 3; t += 0.08) {
      const x = start.x + relVx * t;
      const y = start.y + v0 * t + 0.5 * g * t * t;
      if (y > CONFIG.groundY) break;
      this.guide.fillCircle(x, y, 4);
    }

    let lined = false;
    for (const h of this.houses) {
      if (!h.needs || !h.container.visible) continue;
      const dy = h.chimneyTopY - start.y;
      const t = (-v0 + Math.sqrt(v0 * v0 + 2 * g * dy)) / g;
      if (!Number.isFinite(t) || t <= 0) continue;
      const landX = start.x + relVx * t;
      if (Math.abs(landX - h.chimneyScreenX) < CONFIG.chimneyCatchWidth / 2) lined = true;
    }
    this.dropBtn.halo.setVisible(lined);
  }

  private screenPopup(x: number, y: number, text: string): void {
    const t = this.add.text(x, y, text, textStyle(48, '#fff27a')).setOrigin(0.5).setDepth(120);
    this.tweens.add({ targets: t, y: y - 80, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }
}
