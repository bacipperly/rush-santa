// Session state + saved data (WIN-01, GDD 8.3).

const SAVE_KEY = 'rushSanta.save.v1';

export interface SaveData {
  best: number;
  trophies: number;
  muted: boolean;
}

const defaults: SaveData = { best: 0, trophies: 0, muted: false };

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...defaults };
    return { ...defaults, ...(JSON.parse(raw) as Partial<SaveData>) };
  } catch {
    return { ...defaults };
  }
}

export function updateSave(patch: Partial<SaveData>): SaveData {
  const next = { ...loadSave(), ...patch };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    // storage blocked (private mode): the game still works
  }
  return next;
}

/** Lives for one play session (title screen resets it). */
export const session = {
  round: 1,
  /** Points from rounds already won. A lost round never adds to this. */
  totalScore: 0,
};

export interface RoundResult {
  delivered: number;
  presentPts: number;
  comboBonus: number;
  deliverBonus: number;
  homeBonus: number;
  stars: number;
  starPts: number;
}

export function roundTotal(r: RoundResult): number {
  return r.presentPts + r.comboBonus + r.deliverBonus + r.homeBonus + r.starPts;
}
