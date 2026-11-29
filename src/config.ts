// All tuning numbers live here (GDD Section 13). Starting values: tune after playtests.

export type Difficulty = 'easy' | 'medium' | 'hard';

export const CONFIG = {
  // Base resolution: iPad's 4:3 shape, scaled with Phaser.Scale.FIT (IPAD-01)
  width: 1366,
  height: 1024,

  deliverSeconds: 300, // 5 minutes to deliver, Amelia's rule (FLY-05)
  flyHomeSeconds: 300, // a new 5 minutes to get home, Amelia's rule (FLY-05)
  homeDistance: 27000, // px; ~2.5 min at cruise speed, tune in playtest (HOME-01)
  starPoints: 50,
  cloudSlowdown: 0.5, // speed multiplier inside a snow cloud
  minButtonPx: { main: 120, other: 88 }, // minimum on-device size (CSS px)
  // Button diameters in game coordinates. The 1366x1024 canvas is shown at ~0.75
  // scale on a standard iPad (1024x768 pt), so these stay above minButtonPx on device.
  buttonGamePx: { main: 180, other: 120 },
  presentsToLoad: 12,
  houses: { easy: 8, medium: 12, hard: 16 } as Record<Difficulty, number>,
  difficulty: 'easy' as Difficulty, // Phase 3 adds the picker (DIFF-01)
  housesAddedPerRound: 0, // future idea (Q7); keep 0 for v1
  points: { present: 100, combo2: 150, combo3Plus: 200, perSecondLeft: 10 },
  flySpeed: { min: 120, cruise: 180, max: 320 }, // px/sec
  speedChangeRate: 260, // px/sec^2, how fast speed eases toward its target
  verticalSpeed: 220, // px/sec with keyboard arrows
  presentGravity: 600,
  presentToss: -150, // upward px/sec when Santa throws
  presentForwardFactor: 0.55, // present keeps this share of sleigh speed -> visible arc
  chimneyCatchWidth: 80, // px, wider = easier (GDD starter was 48; see GDD Section 14)
  presentReturnSpeed: 6, // how fast a missed present flies back to Santa
  elfSongBpm: 120,

  // World layout
  groundY: 900,
  skyTopY: 170, // highest the sleigh can fly (below the HUD)
  sleighScreenX: 300, // where the sleigh sits on screen
  houseSpacing: 700,
  roofClearance: 50, // sleigh stays this far above roofs/chimneys (soft bounce)
  homeStarSpacing: 650,
  homeCloudSpacing: 1700,
  runwayLength: 1700,
  landingMaxAltitude: 380, // "fly low": must be this close to the ground to auto-land
  // Fake physics when speeding up / slowing down (Team.ts)
  leanPerAccel: 0.003, // lean per px/sec^2 of acceleration
  leanStiffness: 90, // spring pull back upright
  leanDamping: 9, // lower = more wobble
  surgePx: 80, // how far the team pushes forward on screen at full Zoom

  // Tap the sleigh or a reindeer to drop (FLY-02)
  tapMaxMs: 300, // longer than this is a steer, not a tap
  tapMaxMovePx: 30,
  tapTeamPadding: 20, // extra hit area around the sleigh/reindeer

  roosterAtSeconds: 60,
  introSeconds: 1.6,
};
