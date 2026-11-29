# Rush Santa — Game Design Document

> **Status:** v1, ready to build  
> **Game idea:** Amelia · **Producer:** Brett  
> **Built by:** Claude Code  
> **Last updated:** Nov 28, 2026 (v1.3: iPad touch controls, separate 5:00 fly home timer, Q1–Q5 defaults confirmed)

---

## 0. How to use this doc (for Claude Code)

This file is the source of truth for the game. Read all of it before writing code.

- **Build in phases (Section 12).** Finish one phase, get it playable in the browser, then stop and ask Brett to playtest with Amelia before starting the next one.
- **Use placeholder art first:** colored rectangles and circles. Replace them with real art only in Phase 4.
- **Requirements use IDs** (e.g. `FLY-02`). Cite the ID in commit messages and comments so changes can be traced back to this doc.
- **Tuning numbers live in one config file** (`src/config.ts`). They are starting values and will change after playtests.
- **When this doc doesn't say:** pick the simplest option that is fun for a young kid, write it down under "Decisions made during build" (Section 14), and keep going.
- **Never add:** ads, logins, chat, data collection, or links that leave the game.

---

## 1. One-line pitch

You're one of Santa's flying reindeer. Get the elves' toys loaded at the North Pole, then pull Santa's sleigh across town and drop every present down every chimney in **5 minutes, before the sun comes up.**

## 2. Design pillars

1. **Race the sunrise.** The 5-minute clock is the whole game. The sky gets lighter as time runs out, so you can *see* time passing without reading numbers.
2. **Christmas Eve magic.** Snow, twinkling lights, a glowing star on the sleigh, a jingly elf song. It should feel cozy, not stressful.
3. **Easy for a kid to play.** A child who can't read yet should be able to play using arrow keys/touch and pictures. No text is required to understand what to do.
4. **Lots to look at.** The North Pole workshop is a place to explore, not just a menu.

## 3. Audience and platform

| Item | Decision |
| --- | --- |
| Players | Amelia (young child) and family/friends |
| Platform | Web browser, hosted on GitHub Pages |
| Devices | **iPad first, touch only**, landscape. Safari, and "Add to Home Screen" for full screen. Keyboard works too, but only for testing on a laptop. |
| Session length | Up to about 13 minutes a round: ~2 min at the North Pole + up to 5 min delivering + up to 5 min flying home + score |
| Reading needed | None. All instructions use icons, arrows and a voice-free animated demo. |

## 4. Roles: who plays what

| Character | Who controls it |
| --- | --- |
| **Reindeer** (lead of the team) | The player |
| **Other reindeer** | Up to 8 reindeer pull the sleigh in total. Extra human players control extra reindeer (see Section 9). Any reindeer without a player is controlled by the computer and just follows in formation. |
| **Santa** | The computer. He rides in the sleigh, cheers, points to the next house, and throws presents when you tell him to. |
| **Elves** | Work in the workshop. You tell them what to do (Section 6). |

> **Amelia's words:** "The computer is gonna play as Santa, and the person that is playing, you have to play as a reindeer. It can be 1, 2, 8."  
> **Interpretation used here:** 1 to 8 reindeer. Default is 1 human player with 7 computer reindeer. Confirmed Nov 28 (Q1).

## 5. The game loop

```
TITLE SCREEN
   ↓
NORTH POLE (Ice Pole) — about 2 minutes, no timer pressure
   • Walk around outside: reindeer stable, the workshop building
   • Go inside the workshop: elves make toys, you tell them what to do
   • Toys get wrapped and loaded into the sleigh
   • Reindeer line up, get harnessed, the star on the sleigh lights up
   ↓
TAKEOFF — short animation, reindeer run and lift into the sky
   ↓
TIMER 1 — DELIVER (5:00)
   • Fly over town, find houses, drop presents down chimneys (+points each)
   • Deliver every present on Santa's list before 0:00
   • Not done in time → START OVER
   ↓ (all delivered)
TIMER 2 — FLY HOME (a new 5:00)
   • Fly back over the snowy mountains to the North Pole and land
   • Not landed in time → START OVER
   ↓
LANDED IN TIME → SCORE + SANTA'S TROPHY → reindeer back in the stable
              → NEXT ROUND (new night, both timers reset)

START OVER = "The sun came up!" → replay the same round; that round's points are reset
```

> **Amelia's rules (Nov 27–28):** Delivering the presents isn't enough. You have to deliver the whole night's list in 5 minutes, then you get a **new 5 minutes to get back to the North Pole**. If you're not back in time, you start over.

---

## 6. The North Pole ("Ice Pole")

Amelia calls it the **Ice Pole**. Keep that name in the game (sign over the gate: "ICE POLE").

### 6.1 Outside area (`NP-01`)
- Small side-view snowy area the reindeer walks around in. **Tap a spot and the reindeer walks there.** Tap a door to walk to it and go in.
- Places: **Reindeer Stable** (other reindeer waiting, stamping, breath puffs), **Santa's Workshop** (big building with glowing windows and a door), **The Sleigh** (parked on the launch runway), a tall striped **Ice Pole** in the middle.
- A big pulsing arrow points at the next place to go, so a kid always knows what to tap.

### 6.2 Inside the workshop (`NP-02`)
- You can see inside: elves at workbenches hammering, painting, sewing. Toys pop out (teddy bear, train, doll, ball, robot, drum, rocking horse, kite).
- Conveyor belt carries toys toward the wrapping station.
- Santa is inside too, checking his list, waving at you. ("You can look inside of the ice pole building for Santa.")

### 6.3 Telling the elves what to do (`NP-03`) — the "Elf Boss" minigame
> **Amelia's words:** "You have to tell the elves what to do with the toys."

- Toys roll down the conveyor one at a time.
- Each toy stops in front of you, and you pick what the elves do with it, using 3 big picture buttons:
  - 🎁 **Wrap it** (elf wraps it in paper with a bow)
  - 🎨 **Paint it** (elf paints it a bright color; it then comes back to be wrapped)
  - 🛷 **Load it** (only allowed on wrapped presents; elf carries it to the sleigh)
- There is no wrong answer that loses the game. A toy loaded unwrapped gets sent back with a silly "boing" and an elf shaking his head.
- When **12 presents** are loaded, the sleigh bag is full, Santa says "Ho ho ho! Let's go!" and the game moves to takeoff.
- **Skip option:** a "Ready to fly" button appears after the first 3 presents, auto-filling the rest. This is for repeat plays.
- The number of presents loaded = the number of presents you can deliver (`NP-04`). Default 12. Tune in config.

### 6.4 The Elf Song (`NP-05`)
> **Amelia's words:** "There can be a song about the elves doing it."

- An original, short, looping song plays in the workshop while the elves work. Make it with the Web Audio API (no copyrighted music, no outside audio files needed for v1).
- Tempo: bouncy, about 120 BPM, sleigh-bell jingles on the beat, hammer "tink" sounds on the off-beat.
- Elves bob in time to the beat.
- Starter lyrics (original; shown as bouncing text bubbles over the elves, optional text-to-speech or just the melody in v1):

  > *Hammer, paint and wrap it tight,*  
  > *Elves are working through the night!*  
  > *Tie a bow and load it on,*  
  > *Get it there before the dawn!*

- Each time you choose an action, the elves sing one "La la la!" (a small melody hit). Amelia can add more verses later.

### 6.5 Reindeer waiting and harnessing (`NP-06`)
> **Amelia's words:** "There's reindeers waiting to go to their flying."

- Reindeer wait in the stable stalls. When the sleigh is loaded, they trot out and line up in pairs in front of the sleigh.
- The **star on the sleigh** lights up (`NP-07`). It's on the front of the sleigh and glows/twinkles the whole flight. If the star is lit, the sleigh can fly.

---

## 7. The delivery run

### 7.1 View and camera (`FLY-01`)
- **2D side-scrolling**, sleigh flying left to right over a town at night.
- The town is a long, looping strip of houses. When you reach the end, you loop back to the start so you can catch missed houses.
- Camera follows the reindeer team, smoothly.

### 7.2 Flying controls: touch first (`FLY-02`)

The game is played on an iPad with fingers. Every control has to work with touch. The keyboard keys are only for testing on a laptop.

```
┌──────────────────────────────────────────────────────┐
│ ⏱ clock  ★ score       mini-map              🔇      │
│                                                      │
│   LEFT 2/3: STEER ZONE                      [ 🚀 ]   │
│   drag finger up/down                       Zoom     │
│   anywhere here                                      │
│                                             [ 🎁 ]   │
│                                             DROP     │
└──────────────────────────────────────────────────────┘
```

| Action | Touch (main) | Keyboard (testing only) |
| --- | --- | --- |
| Fly up / down | Put a finger anywhere in the left two-thirds of the screen and drag up or down. The sleigh moves the same distance your finger moves, so you don't have to touch the sleigh itself. | ↑ / ↓ |
| Go faster | Hold the 🚀 **Zoom** button | → |
| Slow down (for landing) | Let go of everything. The sleigh slows to its cruise speed by itself. | ← |
| Tell Santa "Drop!" | Tap the big 🎁 **Drop** button | Space |

- The sleigh always flies forward on its own. You only steer up and down.
- Gentle, floaty movement. No crashing. Bumping a roof or the top of the screen just bounces you softly.
- **Button size:** Drop and Zoom are at least 120 px across (a kid's thumb), with a big gap between them. Every other button is at least 88 px.
- **Two fingers at once must work:** one steering, one tapping Drop (use Phaser multi-touch: `input.addPointer(2)`).
- Buttons flash and the iPad makes a small "tick" sound when pressed, so kids know the tap worked.
- No hover, no double-tap, no pinch, no long-press menus anywhere in the game.

### 7.3 Houses and chimneys (`FLY-03`)
- Every house has a **chimney** and **Christmas decorations**: string lights along the roof, a wreath on the door, a tree in the window, snow on the roof. Mix of house shapes and colors so they look different.
- A house that still needs a present has a little floating 🎁 bubble above its chimney.
- Default: **12 houses** in town, matching 12 presents.

### 7.4 Dropping presents (`FLY-04`)
- Press Drop: Santa throws a present from the sleigh. It falls with an arc.
- **Lands in the chimney:** "Whoosh!" sparkle puff out of the chimney, the 🎁 bubble turns to a ✅, and the house's lights get brighter and start twinkling. +1 delivered.
- **Misses:** the present bounces on the roof and comes back up to Santa with a funny "boop," so presents are never lost. (Kid-friendly: no permanent penalties.)
- A faint dotted guide line shows where the present will fall (can be turned off on Hard mode).

### 7.5 The two 5-minute timers (`FLY-05`)

There are **2 timers per round**, and each one is 5:00:
1. **Deliver timer:** starts at takeoff. You must deliver every present before it hits 0.
2. **Fly home timer:** starts the moment the last present lands. It's a new 5:00, and you must land at the North Pole before it hits 0.

Together they make one night that ends at sunrise. The sky goes from dark to purple during the deliver timer, then from purple to sunrise during the fly home timer. The clock icon also changes: 🎁 while delivering, 🏠 while flying home.

The original rules for the sunrise timer, which now apply to each timer:
> **Amelia's words:** "We actually need to get all the presents in 5 minutes before the sun comes up."

- Each timer starts at **5:00**.
- Shown 2 ways: a big clock in the corner **and** a sun icon that slowly rises along the bottom edge.
- The sky changes color over time: dark navy → purple → pink/orange → light blue at 0:00.
- Stars in the sky fade out as the sun gets closer.
- At **1:00 left**: a rooster crows quietly and the music speeds up a little.
- If the deliver timer hits **0:00** with presents left, or the fly home timer hits **0:00** before landing: the sun pops up over the hills and you start over (see Section 8.2).

### 7.6 Helpers during flight (`FLY-06`)
- Santa points (arrow above the sleigh) toward the closest house that still needs a present.
- Mini-map strip at the top shows all 12 houses as dots: gray = needs a present, green = done. The North Pole is an icon at the end of the strip.

### 7.7 Points (`PTS-01`)
- **+100** for every present that lands in a chimney. A "+100" pops up over the house.
- **Combo:** 2 chimneys in a row without a miss = +150 for the second, 3+ in a row = +200 each. A miss resets the combo (the present still comes back).
- **Time bonus:** +10 points for every second left on the deliver timer when the last present lands, and +10 for every second left on the fly home timer when you land.
- **Magic stars** on the way home: +50 each (Section 7.8).
- Score shows in the top-left corner the whole flight.
- Score adds up across rounds. Starting over (Section 8) resets only the points from the round you lost.

### 7.8 Flying home (`HOME-01`)
- Santa's list = every house in town for that round. The North Pole **landing runway stays locked** (dark, with a "X more" present icon on it) until every house on the list has a present.
- When the last present lands: Santa shouts "Home, reindeer!", the star on the sleigh flashes, the **fly home timer starts at 5:00**, and a big arrow points the way home. The music switches to a faster "race home" version.
- **The trip home is its own stretch of world:** after the town, you fly over snowy hills, frozen lakes and mountains to the North Pole. Its runway lights blink when you get close.
- **Things to do on the way home**, so 5 minutes isn't empty:
  - **Magic stars** float in the sky: fly through them for +50 points.
  - **Snow clouds** slow the sleigh down when you fly into them. Fly around them.
  - **Wind gusts** (light) push the sleigh up or down a little.
- **Length:** at cruise speed, flying straight home takes about **2½ minutes**. Bumping into clouds and grabbing stars uses up the rest. Tune `homeDistance` after playtesting so that a kid who flies OK lands with 1–2 minutes left.
- **Landing:** fly low over the runway and let go of the screen. The sleigh slows down and touches down on its own. No precise landing is needed.

> **Design risk:** 5 minutes is a long time to fly home. If it feels boring in playtesting, add more stars and clouds before making the trip shorter. The 5:00 timer is Amelia's rule, so keep it.

---

## 8. Ending a round (`WIN-01`)

### 8.1 Landed at the North Pole in time: you win the round
1. Sleigh lands, the reindeer trot back into the stable, the elves run out cheering.
2. **Score screen:** presents delivered, combo bonus, time bonus, round total and total score. Numbers count up with a jingle.
3. **Santa's Trophy:** Santa hands the reindeer a gold trophy with a star on top. The trophy goes on a shelf in the workshop, one per round won, so you can go and look at them.
4. Buttons: **Next round** (big, pulsing) and **Title**.
5. Next round: a new night. The timer resets to 5:00 and the elves load the sleigh again (the "Ready to fly" skip is available).
   - For now, every round has the same number of houses (set by the difficulty, Section 10). Rounds getting harder is a future idea (Q7). Don't build it yet.

### 8.2 Either timer hit 0:00: start over
This happens if presents are still left when the deliver timer ends, or the sleigh hasn't landed when the fly home timer ends.
1. The sun pops up, the sky turns bright, Santa yawns: "The sun came up! Let's try that night again."
2. No trophy. That round's points are taken away (the total from earlier rounds stays).
3. One button: **Try again**. It restarts the **same round** from takeoff, with the sleigh already loaded.

### 8.3 Saving
- Best total score and the number of trophies are saved in the browser (`localStorage`, wrapped in try/catch).

## 9. Multiplayer: 1 to 8 reindeer (`MP-01`)

Start simple and add players later (see Phase 3).

- **1 player (default):** you are the lead reindeer and steer the whole sleigh team.
- **2 players on one iPad:** Player 1 sits on the left and steers in the steer zone. Player 2 sits on the right and is "Santa's helper": they tap Drop and hold Zoom. The two have to work together.
- **3–8 players (later, optional):** each extra player joins with a Bluetooth game controller connected to the iPad (Gamepad API). Each player's reindeer has a different colored harness. All the players' up/down inputs are averaged, so the team has to fly together. Any reindeer slot without a player is controlled by the computer. Only build this if Brett confirms there are controllers (B2).
- Reindeer names on the harness tags (original, not the classic song names): Confirmed Nov 28 (Q4): Sparkle, Comet Jr., Frosty Hooves, Jingle, Snowball, Twinkle, Pinecone, Blizzard.

## 10. Difficulty (`DIFF-01`)

| Setting | Houses | Timer | Drop guide line | Wind |
| --- | --- | --- | --- | --- |
| Easy (default) | 8 | 5:00 | On | None |
| Medium | 12 | 5:00 | On | Light gusts |
| Hard | 16 | 5:00 | Off | Gusts + some chimneys have smoke you must wait for |

The timer is always 5 minutes, because that's Amelia's rule. Difficulty changes the number of houses instead.

## 11. Art, sound and feel

### 11.1 Visual style (`ART-01`)
- Soft, rounded, storybook-cartoon look. Bright colors on a dark blue night.
- Big, readable shapes; nothing tiny that a kid can't see.
- Everything original: no characters from movies, TV or other games.
- Phase 1–3: colored shapes. Phase 4: proper sprites (SVG or generated pixel art, made in code or drawn by Brett/Amelia).

### 11.2 Content list (`ART-02`)

| Area | Things to make |
| --- | --- |
| North Pole | Snow ground, the striped Ice Pole, workshop building (outside + inside), stable, launch runway, snow falling |
| Characters | Reindeer (walk, wait, run, fly), Santa (sit, wave, throw, cheer), elves (hammer, paint, wrap, carry, dance) |
| Toys | Teddy bear, train, doll, ball, robot, drum, rocking horse, kite; wrapped present in 4 colors |
| Sleigh | Red sleigh, sack of presents, glowing star on the front |
| Town | 6+ house shapes, chimneys, roof lights, wreaths, window trees, snow on roofs, hills, moon, stars |
| Sky | Night → sunrise gradient, the sun, fading stars |
| UI | Clock, rising sun bar, mini-map, Drop button, 3-button elf choices, score counter, "+100" pop-ups, locked/unlocked runway, Santa's Trophy and trophy shelf |

### 11.3 Sound (`SFX-01`)
- Sleigh bells while flying (louder when going fast).
- Present drop "whoosh," chimney "poof," miss "boing."
- Elf hammer taps, wrapping-paper crinkle.
- Santa "Ho ho ho!" (synthesized or a short original recording by Brett).
- The Elf Song in the workshop; a calmer flying tune during the run.
- Mute button always visible, top right.
- **iPad audio:** Safari won't play sound until the first tap. The title screen's big "Play" button unlocks audio (resume the Web Audio context on that tap).

---

## 12. Build plan (phases)

**Stop after each phase for a playtest.**

### Phase 1 — The flight (core fun) 
- iPad setup: landscape, full screen, touch input, no page scroll or zoom (`IPAD-01`)
- Side-scrolling flight with placeholder shapes and **touch controls** (`FLY-01`, `FLY-02`)
- 8 houses with chimneys, present drop and chimney detection (`FLY-03`, `FLY-04`)
- Deliver timer and fly home timer, 5:00 each, with the sky color change (`FLY-05`)
- Points (`PTS-01`), the trip home with stars and clouds, and landing at a placeholder North Pole runway (`HOME-01`)
- Score screen with Santa's Trophy, next round, and start over (`WIN-01`)
- **Done when:** Amelia can play it on the iPad with her fingers, deliver presents, race home, and either win a trophy or have to start over.

### Phase 2 — The North Pole
- Outside area, workshop interior, stable (`NP-01`, `NP-02`, `NP-06`)
- Elf Boss minigame and loading presents (`NP-03`, `NP-04`)
- Elf Song (`NP-05`), star lights up, takeoff animation (`NP-07`)
- **Done when:** a full game runs from the title screen to results.

### Phase 3 — Players and difficulty
- 2 players on one iPad (`MP-01`)
- Easy / Medium / Hard (`DIFF-01`)
- Helper arrow and mini-map (`FLY-06`)
- Optional: 3–8 players with gamepads

### Phase 4 — Make it pretty
- Real art, decorations, animations (`ART-01`, `ART-02`)
- All sound effects and music (`SFX-01`)
- App icon and splash screen for "Add to Home Screen"
- Fireworks ending, polish

## 13. Technical spec

| Item | Choice |
| --- | --- |
| Engine | **Phaser 3** |
| Language | TypeScript |
| Build tool | Vite |
| Audio | Web Audio API (procedural music and SFX in v1) |
| Hosting | GitHub Pages (static build from `dist/`, deployed by GitHub Actions) |
| Save data | `localStorage` for best result and settings only, in try/catch |
| Target | **iPad Safari**, landscape, 60 fps on a recent standard iPad. Base resolution 1366×1024 (iPad's 4:3 shape), `Phaser.Scale.FIT`, centered. |

**iPad setup requirements (`IPAD-01`)**
- `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">`
- Web app manifest with `"display": "fullscreen"` and `"orientation": "landscape"`, plus `apple-mobile-web-app-capable` meta tags, so "Add to Home Screen" opens it full screen without the Safari bar.
- CSS on the page: `touch-action: none; overscroll-behavior: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;` so dragging never scrolls, zooms, bounces or selects text.
- Keep buttons out of the screen edges' safe areas (`env(safe-area-inset-*)`), and away from the bottom edge, where swiping up opens the iPad home bar.
- When the iPad is held upright, show a "turn me sideways" picture and pause the game.
- Pause the timers when the app goes to the background (`visibilitychange`).
- Test on a real iPad over the local network (`vite --host`) every phase. The desktop browser's device emulator isn't enough.

**Suggested folder layout**

```
rush-santa/
  CLAUDE.md            ← short build rules (see Section 15)
  docs/RUSH-SANTA-GDD.md
  src/
    main.ts
    config.ts          ← all tuning numbers
    scenes/
      TitleScene.ts
      NorthPoleScene.ts
      WorkshopScene.ts
      TakeoffScene.ts
      FlightScene.ts
      ResultsScene.ts
    objects/  (Reindeer, Sleigh, Santa, Elf, House, Present)
    audio/    (elfSong.ts, sfx.ts)
    data/     (toys.json, houses.json)
  public/assets/
```

**Starter tuning values (`config.ts`)**

```ts
export const CONFIG = {
  deliverSeconds: 300,      // 5 minutes to deliver, Amelia's rule
  flyHomeSeconds: 300,      // a new 5 minutes to get home, Amelia's rule
  homeDistance: 27000,      // px; ~2.5 min at cruise speed, tune in playtest
  starPoints: 50,
  cloudSlowdown: 0.5,       // speed multiplier inside a snow cloud
  minButtonPx: { main: 120, other: 88 },
  presentsToLoad: 12,
  houses: { easy: 8, medium: 12, hard: 16 },
  housesAddedPerRound: 0,   // future idea (Q7); keep 0 for v1
  points: { present: 100, combo2: 150, combo3Plus: 200, perSecondLeft: 10 },
  flySpeed: { min: 120, cruise: 180, max: 320 }, // px/sec
  verticalSpeed: 220,
  presentGravity: 600,
  chimneyCatchWidth: 48,    // px, wider = easier
  elfSongBpm: 120,
};
```

**Testing checklist each phase**
- Game runs with `npm run dev` and builds with `npm run build` with no errors.
- A full play-through from start to finish works without a reload.
- Works on a real iPad: steer with one finger while tapping Drop with another; nothing scrolls or zooms; sound plays after the first tap.
- Neither timer can go below 0; the fly home timer starts only after the last present; a round always ends with the score screen or the start-over screen.
- The runway stays locked until every house on the list has a present.
- A missed present always comes back (presents can't be lost).
- Mute works and is remembered.

## 14. Open questions

### For Amelia
| # | Question | Default used until answered |
| --- | --- | --- |
| ~~Q1~~ | ~~"It can be 1, 2, 8": is that how many **people** can play, or how many **reindeer** pull the sleigh?~~ **Confirmed Nov 28:** use the default. | 8 reindeer; 1 or 2 people to start |
| ~~Q2~~ | ~~Do the houses already have decorations, or do **you** put the decorations on?~~ **Confirmed Nov 28:** use the default. | Already decorated; they light up brighter when they get a present |
| ~~Q3~~ | ~~What toys do the elves make?~~ **Confirmed Nov 28:** use the default. | Teddy bear, train, doll, ball, robot, drum, rocking horse, kite |
| ~~Q4~~ | ~~What are the reindeer's names? Which one are you?~~ **Confirmed Nov 28:** use the default. | Names in Section 9 |
| ~~Q5~~ | ~~Should the elf song have more words?~~ **Confirmed Nov 28:** use the default. | The 4 lines in Section 6.4 |
| ~~Q6~~ | ~~What happens when the timer hits 0?~~ **Answered Nov 27:** you get points for each present; you must deliver the night's list in 5:00, then land back at the North Pole within a new 5:00 (see Q8); landing gives a score and Santa's Trophy, then a new round; not back in time = start over. | — |
| Q7 | Does each new round get harder (more houses)? **Future idea, Nov 28:** not in v1. | Same houses every round |
| ~~Q8~~ | ~~One timer or a new 5 minutes for the trip home?~~ **Answered Nov 28:** a new 5:00 timer just for getting home. | — |

### For Brett
| # | Question | Default |
| --- | --- | --- |
| ~~B1~~ | ~~Main device?~~ **Answered Nov 28:** iPad, touch controls. | — |
| B2 | Gamepads available for 3+ players? | Skip 3–8 players until confirmed |
| B3 | Record a real "Ho ho ho" and Amelia singing the elf song? | Synthesized sounds |

### Decisions made during build
*(Claude Code adds entries here: date, requirement ID, what was decided, why.)*

| Date | ID | Decision | Why |
| --- | --- | --- | --- |
| Nov 28 | FLY-02 | Buttons are sized in game coordinates (`buttonGamePx`: Drop/Zoom 180, others 120) because the 1366×1024 canvas shows at ~0.75 scale on a standard iPad. That keeps them above 120 / 88 px on the device. | GDD sizes are what a thumb feels on the iPad, not canvas pixels. |
| Nov 28 | FLY-02 | Multi-touch uses `input.activePointers: 3` in the game config (same result as `addPointer(2)`). Drop and Zoom fire on finger-down. | Instant response, works while the other finger steers. |
| Nov 28 | FLY-04 | `chimneyCatchWidth` starts at 80 px, not 48. Present keeps 55% of sleigh speed so it falls in a forward arc. The dotted guide line shows where it lands on the houses now on screen. | 48 px felt too hard for a young kid in testing. Tune after playtest. |
| Nov 28 | FLY-04 | The Drop button glows when a drop right now would land in a chimney that still needs a present. Hitting a chimney that already has a present counts as a miss (present comes back). | Picture-only hint for a kid who can't read. |
| Nov 28 | FLY-02 | Roof "bounce": the team is pushed softly up to stay 50 px above any roof or chimney under it. | No crashing; simplest soft bounce. |
| Nov 28 | HOME-01 | The locked runway is shown in the HUD as a row of presents left plus a 🔒 that turns to 🔓 when all are delivered. The runway itself only appears on the trip home. | The town loops during delivery, so there's no fixed place to show a runway. Mini-map is Phase 3. |
| Nov 28 | HOME-01 | Landing: over the runway, low (within 380 px of the ground) and not touching anything → auto-land. If the kid keeps holding on, the sleigh lands anyway near the end of the runway. A big ⬇️ arrow shows over the runway. | "No precise landing is needed." Never fly past home. |
| Nov 28 | HOME-01 | Wind gusts are not in Phase 1. Easy (the only difficulty in Phase 1) has no wind; gusts come with Medium in Phase 3. | Section 10 says Easy = no wind. |
| Nov 28 | FLY-06 | Santa's pointing arrow and the mini-map are left for Phase 3, as the build plan says. | Stay in phase. |
| Nov 28 | FLY-05 | Phase 1 has sound effects (ticks, whoosh, poof, boing, rooster at 1:00, ho ho ho) but no background music yet, so there is no music to speed up at 1:00. The clock turns orange and pulses at 1:00 instead. | Music is Phase 4 (SFX-01). |
| Nov 28 | FLY-05 | If presents are delivered early, the sky continues from where it was (it doesn't jump to purple) and goes to full sunrise at the end of the fly home timer. | Smooth, readable sky. |
| Nov 28 | FLY-03 | Each round's town is random but seeded by round number, so "Try again" replays the same houses. | 8.2 says replay the same round. |
| Nov 28 | WIN-01 | The trophy shelf is shown on the score screen for now (the workshop doesn't exist until Phase 2). | Kids can still see their trophies pile up. |
| Nov 28 | NP-01 | Phase 1 starts with a short lift-off from the snow and a finger-drag demo (first round only) instead of the North Pole. | North Pole is Phase 2. |
| Nov 28 | FLY-02 | Brett asked for a second way to drop: a quick tap on the sleigh or any reindeer also drops a present. It's a tap (finger up within 300 ms, moved under 30 px), so a drag that starts on the sleigh still steers instead. The 🎁 button stays. | Kids naturally tap the sleigh; dragging must keep working. |
| Nov 28 | ART-01 | Santa in the sleigh redrawn (Graphics, local coordinates): hat on his head with the pom on the tip, face, beard, mustache, belt, an arm holding the reins that swings when he throws, and a sack with presents peeking out. | The first placeholder's hat floated off his head. |
| Nov 28 | FLY-02 | Fake physics on Zoom: the team surges forward on screen (`surgePx`), Santa and the sack lean back on a spring, Santa's hat flaps, the sleigh's nose lifts, the reindeer stretch out and gallop faster, and wind streaks rush past. Letting go tips Santa forward, then he wobbles upright. Tuning is in `config.ts` (`lean*`, `surgePx`). | Brett asked for the illusion of acceleration. |
| Nov 28 | 13 | Dev server runs on port 5180 (5173 was in use by another project). | Avoid clashing with other local projects. |

## 15. Suggested `CLAUDE.md` for the repo

```md
# Rush Santa

Kids' browser game designed by Amelia. Full spec: @docs/RUSH-SANTA-GDD.md

## Rules
- Phaser 3 + TypeScript + Vite. Deploy to GitHub Pages.
- iPad Safari, landscape, touch only. Keyboard is for dev testing only.
- Big touch targets (120 px main, 88 px other). Multi-touch must work.
- Test every phase on a real iPad via `npm run dev -- --host`.
- Build one phase at a time (GDD Section 12). Stop after each phase for a playtest.
- All tuning numbers go in src/config.ts.
- Placeholder shapes until Phase 4. Original art and music only.
- No text is required to play: use icons and animation.
- Presents can never be lost; no harsh failure states.
- Log any decision the GDD doesn't cover in GDD Section 14.
- Run `npm run build` before saying a phase is done.
```
