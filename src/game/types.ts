export type ThemeMode = 'light' | 'dark';
export type DockTab = 'fortress' | 'garrison' | 'armory' | 'chronicles';
export type BuyMultiplier = 1 | 10 | 'max';

export type UpgradeId =
  | 'wall'
  | 'archers'
  | 'knights'
  | 'ballista'
  | 'trebuchet'
  | 'boiling_oil'
  | 'treasury';

export type ResearchId =
  | 'war_drums_speed'
  | 'master_masons'
  | 'forged_bolts'
  | 'extra_watchtowers'
  | 'alchemical_pitch'
  | 'supply_escorts'
  | 'siege_engineering';

export type TacticalId = 'arrow_storm' | 'trebuchet_barrage' | 'knight_charge';

export type CharterId =
  | 'garrison_might'
  | 'royal_masonry'
  | 'crown_treasury'
  | 'iron_foundry'
  | 'tactical_command'
  | 'offline_stewards';

export type ProvinceId = 'green_valley' | 'coastal_fort' | 'mountain_pass' | 'desert_citadel';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  subtitle: string;
  description: string;
  iconKey: string;
  baseCost: number;
  growth: number;
  unlockWave: number;
  startLevel: number;
  role: 'wall' | 'dps' | 'economy';
}

export interface ResearchDef {
  id: ResearchId;
  name: string;
  description: string;
  iconKey: string;
  maxLevel: number;
  baseIronCost: number;
  ironGrowth: number;
  baseDurationSec: number;
  durationGrowth: number;
  effectPerLevel: string;
}

export interface CharterDef {
  id: CharterId;
  name: string;
  description: string;
  iconKey: string;
  maxLevel: number;
  baseSealCost: number;
  sealGrowth: number;
  bonusPerLevelLabel: string;
}

export interface ProvinceDef {
  id: ProvinceId;
  index: number;
  name: string;
  subtitle: string;
  description: string;
  bgKey: string;
  difficultyMult: number;
  goldMult: number;
  ironMult: number;
  unlockWaveReq: number; // Highest wave required to expand into this province
  skyTint: string;
}

export interface ChronicleEntry {
  id: string;
  title: string;
  category: 'Fortress' | 'Garrison' | 'Invaders' | 'Boss Engines';
  spriteKey: string;
  isSheet?: boolean;
  unlockConditionLabel: string;
  lore: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  target: number;
  statKey: keyof PlayerStats;
  rewardGold: number;
  rewardIron: number;
  rewardSeals: number;
}

export interface DailyRewardDef {
  day: number;
  title: string;
  goldMultMinutes: number; // minutes of current passive/wave income
  iron: number;
  seals: number;
  label: string;
}

export interface ActiveResearch {
  id: ResearchId;
  startedAt: number;
  endsAt: number;
  targetLevel: number;
}

export interface PlayerStats {
  totalKills: number;
  bossesDefeated: number;
  highestWave: number;
  totalGoldEarned: number;
  totalIronEarned: number;
  supplyCartsClaimed: number;
  tacticalsUsed: number;
  upgradesBought: number;
  researchCompleted: number;
  prestigesCompleted: number;
  totalPlaySeconds: number;
}

export interface SettingsState {
  theme: ThemeMode;
  sfxEnabled: boolean;
  ambienceEnabled: boolean;
  sfxVolume: number;
  ambienceVolume: number;
  floatingNumbers: boolean;
  screenShake: boolean;
}

export interface SaveState {
  version: number;
  savedAt: number;
  gold: number;
  iron: number;
  seals: number;
  provinceIndex: number;
  unlockedProvinces: number; // count 1..4
  wave: number;
  wallHp: number;
  speedMult: 1 | 2 | 3;
  upgrades: Record<UpgradeId, number>;
  researchLevels: Record<ResearchId, number>;
  activeResearch: ActiveResearch | null;
  charters: Record<CharterId, number>;
  tacticalCooldowns: Record<TacticalId, number>; // seconds remaining
  unlockedChronicles: string[];
  claimedAchievements: string[];
  dailyLastClaimDate: string | null; // YYYY-MM-DD
  dailyStreakDay: number; // 0..7
  onboardingDone: boolean;
  removeAds: boolean;
  stats: PlayerStats;
  settings: SettingsState;
}

export interface OfflineReport {
  elapsedSec: number;
  cappedSec: number;
  goldEarned: number;
  ironEarned: number;
  wavesCleared: number;
  researchFinishedName: string | null;
}
