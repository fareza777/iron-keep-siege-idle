import {
  createInitialSave,
  getGoldMult,
  getIronMult,
  getMaxWallHp,
  getOfflineCapSeconds,
  getPassiveGoldPerSec,
  getTotalGarrisonDps,
  getWaveEnemyHp,
  RESEARCH_DEFS,
} from './config';
import { OfflineReport, SaveState } from './types';

const PRIMARY_KEY = 'ironkeep_siege_save_v1';
const BACKUP_KEY = 'ironkeep_siege_save_backup_v1';

interface Envelope {
  checksum: number;
  payload: string;
}

function quickHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function parseEnvelope(raw: string | null): SaveState | null {
  if (!raw) return null;
  try {
    const env = JSON.parse(raw) as Envelope;
    if (typeof env.payload !== 'string' || typeof env.checksum !== 'number') return null;
    if (quickHash(env.payload) !== env.checksum) return null;
    const parsed = JSON.parse(env.payload) as Partial<SaveState>;
    if (!parsed || typeof parsed.wave !== 'number') return null;
    return mergeWithDefaults(parsed);
  } catch {
    return null;
  }
}

function mergeWithDefaults(partial: Partial<SaveState>): SaveState {
  const base = createInitialSave();
  return {
    ...base,
    ...partial,
    upgrades: { ...base.upgrades, ...(partial.upgrades || {}) },
    researchLevels: { ...base.researchLevels, ...(partial.researchLevels || {}) },
    charters: { ...base.charters, ...(partial.charters || {}) },
    tacticalCooldowns: { ...base.tacticalCooldowns, ...(partial.tacticalCooldowns || {}) },
    stats: { ...base.stats, ...(partial.stats || {}) },
    settings: { ...base.settings, ...(partial.settings || {}) },
    unlockedChronicles: Array.isArray(partial.unlockedChronicles)
      ? Array.from(new Set([...base.unlockedChronicles, ...partial.unlockedChronicles]))
      : base.unlockedChronicles,
    claimedAchievements: Array.isArray(partial.claimedAchievements) ? partial.claimedAchievements : [],
  };
}

export function saveGameState(state: SaveState): void {
  try {
    const toSave: SaveState = { ...state, savedAt: Date.now() };
    const payload = JSON.stringify(toSave);
    const env: Envelope = { checksum: quickHash(payload), payload };
    const serialized = JSON.stringify(env);

    // Move previous primary to backup before writing new primary (corruption guard)
    const prev = localStorage.getItem(PRIMARY_KEY);
    if (prev) {
      localStorage.setItem(BACKUP_KEY, prev);
    }
    localStorage.setItem(PRIMARY_KEY, serialized);
  } catch {
    // Ignore storage quota issues safely
  }
}

export function loadGameState(): { state: SaveState; offline: OfflineReport | null } {
  const loaded = parseEnvelope(localStorage.getItem(PRIMARY_KEY)) || parseEnvelope(localStorage.getItem(BACKUP_KEY));
  if (!loaded) {
    return { state: createInitialSave(), offline: null };
  }

  const now = Date.now();
  const elapsedSec = Math.max(0, Math.floor((now - loaded.savedAt) / 1000));
  let offline: OfflineReport | null = null;

  // Always check & advance active research lab timer offline!
  let researchFinishedName: string | null = null;
  if (loaded.activeResearch && now >= loaded.activeResearch.endsAt) {
    const rId = loaded.activeResearch.id;
    const def = RESEARCH_DEFS.find((r) => r.id === rId);
    loaded.researchLevels[rId] = Math.min(def ? def.maxLevel : 10, loaded.activeResearch.targetLevel);
    loaded.stats.researchCompleted += 1;
    researchFinishedName = def ? def.name : rId;
    loaded.activeResearch = null;
  }

  // Only show offline popup if away >= 90 seconds
  if (elapsedSec >= 90) {
    const cap = getOfflineCapSeconds(loaded);
    const cappedSec = Math.min(elapsedSec, cap);
    const stewardBonus = 1 + loaded.charters.offline_stewards * 0.15;

    // Estimate realistic offline kills + passive treasury income
    const dps = Math.max(8, getTotalGarrisonDps(loaded));
    const avgHp = getWaveEnemyHp(loaded.wave, loaded.provinceIndex, 1.3);
    const killsPerSec = Math.min(1.4, (dps / avgHp) * 0.42);
    const offlineKills = Math.floor(killsPerSec * cappedSec);
    const goldPerKill = 7.5 * Math.pow(1.152, loaded.wave - 1) * getGoldMult(loaded);
    const passiveGold = getPassiveGoldPerSec(loaded) * cappedSec;

    const goldEarned = Math.max(15, Math.round((offlineKills * goldPerKill * 0.55 + passiveGold) * stewardBonus));
    const ironEarned = Math.max(1, Math.round((offlineKills * 0.12) * getIronMult(loaded) * stewardBonus));
    const wavesCleared = Math.min(5, Math.floor(offlineKills / 14));

    loaded.stats.totalKills += offlineKills;
    loaded.wallHp = getMaxWallHp(loaded);
    // Reduce cooldowns while away
    loaded.tacticalCooldowns.arrow_storm = Math.max(0, loaded.tacticalCooldowns.arrow_storm - elapsedSec);
    loaded.tacticalCooldowns.trebuchet_barrage = Math.max(0, loaded.tacticalCooldowns.trebuchet_barrage - elapsedSec);
    loaded.tacticalCooldowns.knight_charge = Math.max(0, loaded.tacticalCooldowns.knight_charge - elapsedSec);

    offline = {
      elapsedSec,
      cappedSec,
      goldEarned,
      ironEarned,
      wavesCleared,
      researchFinishedName,
    };
  }

  return { state: loaded, offline };
}

export function resetSaveState(): SaveState {
  try {
    localStorage.removeItem(PRIMARY_KEY);
    localStorage.removeItem(BACKUP_KEY);
  } catch {
    // ignore
  }
  const fresh = createInitialSave();
  fresh.onboardingDone = true;
  saveGameState(fresh);
  return fresh;
}
