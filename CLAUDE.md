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
