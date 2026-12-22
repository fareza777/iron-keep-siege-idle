import {
  AchievementDef,
  CharterDef,
  CharterId,
  ChronicleEntry,
  DailyRewardDef,
  ProvinceDef,
  ResearchDef,
  ResearchId,
  SaveState,
  TacticalId,
  UpgradeDef,
  UpgradeId,
} from './types';

export const MILESTONES = [
  { level: 10, mult: 2.0 },
  { level: 25, mult: 2.5 },
  { level: 50, mult: 3.0 },
  { level: 100, mult: 3.5 },
  { level: 150, mult: 4.0 },
  { level: 200, mult: 5.0 },
];

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'wall',
    name: 'Wall Fortification',
    subtitle: 'Reinforce ramparts & evolve Keep',
    description: 'Increases Wall Integrity and auto-masonry recovery. Evolves your Wooden Palisade into a Stone Bastion (Lv 15) and Grand Citadel (Lv 45).',
    iconKey: 'wall',
    baseCost: 15,
    growth: 1.15,
    unlockWave: 1,
    startLevel: 1,
    role: 'wall',
  },
  {
    id: 'archers',
    name: 'Archer Volley',
    subtitle: 'Battlement longbowmen',
    description: 'Rapid-fire sunlit battlement archers loosing arcing iron-tipped arrows across the siege road. Adds extra archers at milestone levels.',
    iconKey: 'bow',
    baseCost: 12,
    growth: 1.145,
    unlockWave: 1,
    startLevel: 1,
    role: 'dps',
  },
  {
    id: 'knights',
    name: 'Gate Knights',
    subtitle: 'Armored vanguard interceptors',
    description: 'Dispatches heavy armored Gate Knights to hold the approach, clashing steel with invaders and shielding your fortress gate.',
    iconKey: 'knight',
    baseCost: 38,
    growth: 1.155,
    unlockWave: 1,
    startLevel: 0,
    role: 'dps',
  },
  {
    id: 'treasury',
    name: 'Treasury & Ironworks',
    subtitle: 'Siege bounty & passive coin',
    description: 'Expands royal coin minting and battlefield salvage, boosting all Gold bounties, passive tax income, and Iron recovery.',
    iconKey: 'gold',
    baseCost: 52,
    growth: 1.175,
    unlockWave: 1,
    startLevel: 1,
    role: 'economy',
  },
  {
    id: 'ballista',
    name: 'Heavy Ballista',
    subtitle: 'Armor-piercing steel bolts',
    description: 'Mounted swivel torsion ballista firing high-velocity bolts that pierce through Shield Bearers and armored Siege Rams (+60% armor damage).',
    iconKey: 'bow',
    baseCost: 110,
    growth: 1.16,
    unlockWave: 3,
    startLevel: 0,
    role: 'dps',
  },
  {
    id: 'trebuchet',
    name: 'Counterweight Trebuchet',
    subtitle: 'Flaming boulder AoE barrage',
    description: 'Monumental timber siege engine hurling flaming boulders that shatter clusters of invaders with ground-shaking shockwaves.',
    iconKey: 'trebuchet',
    baseCost: 310,
    growth: 1.165,
    unlockWave: 5,
    startLevel: 0,
    role: 'dps',
  },
  {
    id: 'boiling_oil',
    name: 'Boiling Oil Cauldron',
    subtitle: 'Gatehouse defensive scald',
    description: 'Forged iron parapet cauldron that periodically unleashes scalding pitch over invaders crowding the fortress portcullis.',
    iconKey: 'iron',
    baseCost: 860,
    growth: 1.17,
    unlockWave: 8,
    startLevel: 0,
    role: 'dps',
  },
];

export const RESEARCH_DEFS: ResearchDef[] = [
  {
    id: 'war_drums_speed',
    name: 'War Tempo Cadence',
    description: 'Trains disciplined garrison signals to unlock permanent 2x (Lv 1) and 3x (Lv 2) battle speed controls.',
    iconKey: 'gear',
    maxLevel: 2,
    baseIronCost: 8,
    ironGrowth: 3.0,
    baseDurationSec: 45,
    durationGrowth: 2.6,
    effectPerLevel: 'Unlocks 2x / 3x Speed',
  },
  {
    id: 'master_masons',
    name: 'Auto-Repair Masons',
    description: 'Stations stonework repair crews along the ramparts, steadily restoring Wall Integrity every second during active sieges.',
    iconKey: 'wall',
    maxLevel: 10,
    baseIronCost: 6,
    ironGrowth: 1.65,
    baseDurationSec: 60,
    durationGrowth: 1.55,
    effectPerLevel: '+1.2% Max Wall HP/sec',
  },
  {
    id: 'forged_bolts',
    name: 'Tempered Steel Bolts',
    description: 'Upgrades the royal forge to temper arrowheads and ballista bolts, increasing all garrison ranged damage and critical chance.',
    iconKey: 'bow',
    maxLevel: 10,
    baseIronCost: 10,
    ironGrowth: 1.7,
    baseDurationSec: 90,
    durationGrowth: 1.6,
    effectPerLevel: '+22% Ranged DMG & +2% Crit',
  },
  {
    id: 'extra_watchtowers',
    name: 'Extra Watchtower Slots',
    description: 'Constructs flanking wooden and stone crow-nests along the wall, adding extra simultaneous arrows to every Archer Volley.',
    iconKey: 'trebuchet',
    maxLevel: 5,
    baseIronCost: 16,
    ironGrowth: 2.1,
    baseDurationSec: 120,
    durationGrowth: 1.75,
    effectPerLevel: '+1 Extra Archer Arrow per Volley',
  },
  {
    id: 'alchemical_pitch',
    name: 'Blazing Pitch Formula',
    description: 'Refines pine resin and tallow mixtures (historical medieval siege craft) to widen Trebuchet and Boiling Oil blast radius and damage.',
    iconKey: 'iron',
    maxLevel: 8,
    baseIronCost: 18,
    ironGrowth: 1.75,
    baseDurationSec: 150,
    durationGrowth: 1.6,
    effectPerLevel: '+28% Siege AoE Power',
  },
  {
    id: 'supply_escorts',
    name: 'Supply Convoy Escorts',
    description: 'Strengthens regional trade roads so passing Supply Carts arrive more frequently and carry heavier Gold & Iron coffers.',
    iconKey: 'gold',
    maxLevel: 8,
    baseIronCost: 14,
    ironGrowth: 1.7,
    baseDurationSec: 110,
    durationGrowth: 1.55,
    effectPerLevel: '+30% Supply Cart Rewards',
  },
  {
    id: 'siege_engineering',
    name: 'Master Siegecraft',
    description: 'Standardizes wooden gears, counterweights, and drill manuals across your stronghold, multiplying all fortress DPS.',
    iconKey: 'gear',
    maxLevel: 10,
    baseIronCost: 24,
    ironGrowth: 1.85,
    baseDurationSec: 180,
    durationGrowth: 1.65,
    effectPerLevel: '+25% Global Garrison DPS',
  },
];

export const TACTICAL_DEFS: Record<
  TacticalId,
  { id: TacticalId; name: string; shortName: string; desc: string; cooldownSec: number; iconKey: string }
> = {
  arrow_storm: {
    id: 'arrow_storm',
    name: 'Arrow Storm',
    shortName: 'Volley',
    desc: 'Unleashes 24 high-arcing steel arrows across the entire siege road.',
    cooldownSec: 22,
    iconKey: 'bow',
  },
  trebuchet_barrage: {
    id: 'trebuchet_barrage',
    name: 'Trebuchet Barrage',
    shortName: 'Barrage',
    desc: 'Hurls 5 massive flaming siege boulders with heavy AoE shockwaves.',
    cooldownSec: 36,
    iconKey: 'trebuchet',
  },
  knight_charge: {
    id: 'knight_charge',
    name: 'Knight Charge',
    shortName: 'Charge',
    desc: 'Rallies Gate Knights to slam invaders back and mend 18% Wall Integrity.',
    cooldownSec: 30,
    iconKey: 'knight',
  },
};

export const PROVINCE_DEFS: ProvinceDef[] = [
  {
    id: 'green_valley',
    index: 0,
    name: 'Green Valley Keep',
    subtitle: 'Province I — Sunlit Frontier',
    description: 'Fertile rolling hills guarding the kingdom heartland. Ideal proving ground to raise your palisade into a grand limestone citadel.',
    bgKey: 'green_valley',
    difficultyMult: 1.0,
    goldMult: 1.0,
    ironMult: 1.0,
    unlockWaveReq: 1,
    skyTint: '#59a6e8',
  },
  {
    id: 'coastal_fort',
    index: 1,
    name: 'Azure Coastal Fort',
    subtitle: 'Province II — Sea-Cliff Causeway',
    description: 'Sun-drenched harbor bastion overlooking sparkling sea cliffs. Seaborne raiding columns march harder but carry triple bullion.',
    bgKey: 'coastal_fort',
    difficultyMult: 4.8,
    goldMult: 3.4,
    ironMult: 2.2,
    unlockWaveReq: 20,
    skyTint: '#4bb2f0',
  },
  {
    id: 'mountain_pass',
    index: 2,
    name: 'Highland Mountain Pass',
    subtitle: 'Province III — Granite Gorge',
    description: 'Crisp alpine citadel commanding the narrow trade gorge. Iron-clad mountain legions test your trebuchets and ballistas to their limit.',
    bgKey: 'mountain_pass',
    difficultyMult: 16.5,
    goldMult: 10.5,
    ironMult: 4.5,
    unlockWaveReq: 35,
    skyTint: '#6c97d8',
  },
  {
    id: 'desert_citadel',
    index: 3,
    name: 'Sunstone Desert Citadel',
    subtitle: 'Province IV — Golden Frontier',
    description: 'Majestic sandstone fortress guarding the caravan oasis. Warlord siege trains converge from across the dunes for royal glory.',
    bgKey: 'desert_citadel',
    difficultyMult: 52.0,
    goldMult: 32.0,
    ironMult: 9.0,
    unlockWaveReq: 55,
    skyTint: '#e8b36b',
  },
];

export const CHARTER_DEFS: CharterDef[] = [
  {
    id: 'garrison_might',
    name: 'Charter of Valor',
    description: 'Permanent Royal Decree empowering every archer, knight, ballista, and trebuchet across all provinces.',
    iconKey: 'knight',
    maxLevel: 25,
    baseSealCost: 2,
    sealGrowth: 1.55,
    bonusPerLevelLabel: '+35% All Garrison DPS',
  },
  {
    id: 'royal_masonry',
    name: 'Charter of Masonry',
    description: 'Master guild blueprints permanently fortifying wall stone thickness and structural integrity.',
    iconKey: 'wall',
    maxLevel: 20,
    baseSealCost: 2,
    sealGrowth: 1.5,
    bonusPerLevelLabel: '+40% Max Wall HP',
  },
  {
    id: 'crown_treasury',
    name: 'Charter of the Mint',
    description: 'Establishes royal gold tariffs that permanently multiply Gold earned from invaders and passive tax.',
    iconKey: 'gold',
    maxLevel: 25,
    baseSealCost: 2,
    sealGrowth: 1.55,
    bonusPerLevelLabel: '+40% Gold Earnings',
  },
  {
    id: 'iron_foundry',
    name: 'Charter of Ironworks',
    description: 'Improves battlefield iron salvage so Boss chests and siege wreckage yield far more Iron Ingots.',
    iconKey: 'iron',
    maxLevel: 15,
    baseSealCost: 3,
    sealGrowth: 1.65,
    bonusPerLevelLabel: '+35% Iron Drops',
  },
  {
    id: 'tactical_command',
    name: 'Charter of Command',
    description: 'Drills battlefield captains to shorten cooldowns on Arrow Storm, Trebuchet Barrage, and Knight Charge.',
    iconKey: 'bow',
    maxLevel: 10,
    baseSealCost: 4,
    sealGrowth: 1.7,
    bonusPerLevelLabel: '-6% Tactical Cooldowns',
  },
  {
    id: 'offline_stewards',
    name: 'Charter of Stewards',
    description: 'Appoints trusted castle stewards to extend maximum Offline Treasury storage from 8 hours up to 12 hours and boost offline yield.',
    iconKey: 'seal',
    maxLevel: 4,
    baseSealCost: 3,
    sealGrowth: 1.8,
    bonusPerLevelLabel: '+1h Offline Cap & +15% Yield',
  },
];

export const CHRONICLE_ENTRIES: ChronicleEntry[] = [
  {
    id: 'fortress_tier1',
    title: 'Wooden Palisade Outpost',
    category: 'Fortress',
    spriteKey: 'fortress_tier1',
    unlockConditionLabel: 'Starting Stronghold',
    lore: 'Raised from seasoned valley oak and lashed iron brackets, the frontier palisade is the first line of defense against raiding warbands.',
  },
  {
    id: 'fortress_tier2',
    title: 'Limestone Stone Bastion',
    category: 'Fortress',
    spriteKey: 'fortress_tier2',
    unlockConditionLabel: 'Reach Wall Fortification Lv 15',
    lore: 'Quarried sunlit limestone blocks and a heavy forged portcullis transform the outpost into a resilient medieval bastion capable of withstanding heavy rams.',
  },
  {
    id: 'fortress_tier3',
    title: 'Grand Multi-Tower Citadel',
    category: 'Fortress',
    spriteKey: 'fortress_tier3',
    unlockConditionLabel: 'Reach Wall Fortification Lv 45',
    lore: 'Twin crenellated keeps with elevated machicolations and royal heraldic banners command the entire valley horizon.',
  },
  {
    id: 'unit_archer',
    title: 'Battlement Longbowmen',
    category: 'Garrison',
    spriteKey: 'archer',
    isSheet: true,
    unlockConditionLabel: 'Unlocked at Wave 1',
    lore: 'Clad in kettle helms and chainmail, castle archers loose disciplined high-arc volleys that thin enemy columns long before they reach the gate.',
  },
  {
    id: 'unit_knight',
    title: 'Royal Gate Knights',
    category: 'Garrison',
    spriteKey: 'knight',
    isSheet: true,
    unlockConditionLabel: 'Recruit Gate Knights Lv 1',
    lore: 'Armored in full steel bascinets and mail, Gate Knights sortie through the portcullis to blunt battering crews with sword and heater shield.',
  },
  {
    id: 'enemy_footman',
    title: 'Invader Axe Footman',
    category: 'Invaders',
    spriteKey: 'footman',
    isSheet: true,
    unlockConditionLabel: 'Encountered at Wave 1',
    lore: 'Swift raiders clad in crimson brigandine who rush the timber gate with heavy bearded battleaxes.',
  },
  {
    id: 'enemy_shield',
    title: 'Heavy Shield Bearer',
    category: 'Invaders',
    spriteKey: 'shield',
    isSheet: true,
    unlockConditionLabel: 'Encountered at Wave 3',
    lore: 'Advancing behind iron-banded oak tower shields, these disciplined veterans shrug off glancing arrows unless pierced by heavy Ballista bolts.',
  },
  {
    id: 'enemy_ram',
    title: 'Covered Battering Ram',
    category: 'Invaders',
    spriteKey: 'ram',
    isSheet: true,
    unlockConditionLabel: 'Encountered at Wave 6',
    lore: 'A wheeled timber canopy sheltering a heavy iron-capped oak log swung rhythmically against castle gates.',
  },
  {
    id: 'boss_war_ram',
    title: 'Ironclad War Ram (Boss)',
    category: 'Boss Engines',
    spriteKey: 'boss_war_ram',
    unlockConditionLabel: 'Defeat Wave 10 Boss',
    lore: 'An armored juggernaut riveted with forged steel plates and a massive iron beak designed to shatter stone gates in thunderous blows.',
  },
  {
    id: 'boss_siege_tower',
    title: 'Towering Siege Belfry (Boss)',
    category: 'Boss Engines',
    spriteKey: 'boss_siege_tower',
    unlockConditionLabel: 'Defeat Wave 20 Boss',
    lore: 'A multi-story rolling timber assault tower draped in wet hides against blazing pitch, lowering an iron-chained drawbridge onto the ramparts.',
  },
  {
    id: 'boss_war_catapult',
    title: 'Warlord Heavy Mangonel (Boss)',
    category: 'Boss Engines',
    spriteKey: 'boss_war_catapult',
    unlockConditionLabel: 'Defeat Wave 30 Boss',
    lore: 'A colossal wheeled torsion catapult manned by veteran siege engineers, hurling quarried boulders from afar at your stronghold.',
  },
];

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: 'kills_25', title: 'First Watch', description: 'Repel 25 invaders from the gates.', target: 25, statKey: 'totalKills', rewardGold: 200, rewardIron: 5, rewardSeals: 0 },
  { id: 'kills_250', title: 'Seasoned Garrison', description: 'Repel 250 invading soldiers and siege engines.', target: 250, statKey: 'totalKills', rewardGold: 2500, rewardIron: 15, rewardSeals: 1 },
  { id: 'kills_1500', title: 'Bulwark of the Realm', description: 'Repel 1,500 invaders across your campaigns.', target: 1500, statKey: 'totalKills', rewardGold: 25000, rewardIron: 40, rewardSeals: 2 },
  { id: 'wave_10', title: 'Ram Breaker', description: 'Reach and survive to Wave 10.', target: 10, statKey: 'highestWave', rewardGold: 800, rewardIron: 12, rewardSeals: 1 },
  { id: 'wave_25', title: 'Citadel Warden', description: 'Push your stronghold defense to Wave 25.', target: 25, statKey: 'highestWave', rewardGold: 12000, rewardIron: 30, rewardSeals: 2 },
  { id: 'wave_50', title: 'Unbroken Fortress', description: 'Reach Wave 50 in any stronghold province.', target: 50, statKey: 'highestWave', rewardGold: 150000, rewardIron: 80, rewardSeals: 4 },
  { id: 'boss_1', title: 'Siege Breaker', description: 'Destroy your first Boss Siege Engine.', target: 1, statKey: 'bossesDefeated', rewardGold: 1200, rewardIron: 15, rewardSeals: 1 },
  { id: 'boss_5', title: 'Engine Crusher', description: 'Destroy 5 Boss Siege Engines.', target: 5, statKey: 'bossesDefeated', rewardGold: 18000, rewardIron: 45, rewardSeals: 3 },
  { id: 'carts_5', title: 'Royal Quartermaster', description: 'Claim 5 passing Supply Carts on the road.', target: 5, statKey: 'supplyCartsClaimed', rewardGold: 1500, rewardIron: 12, rewardSeals: 0 },
  { id: 'tactical_10', title: 'Field Commander', description: 'Issue 10 manual Tactical Commands.', target: 10, statKey: 'tacticalsUsed', rewardGold: 2000, rewardIron: 14, rewardSeals: 1 },
  { id: 'research_3', title: 'Master Engineer', description: 'Complete 3 Armory Lab engineering projects.', target: 3, statKey: 'researchCompleted', rewardGold: 4500, rewardIron: 20, rewardSeals: 1 },
  { id: 'prestige_1', title: 'Provincial Lord', description: 'Expand your campaign into a new Stronghold Province.', target: 1, statKey: 'prestigesCompleted', rewardGold: 5000, rewardIron: 35, rewardSeals: 3 },
];

export const DAILY_REWARDS: DailyRewardDef[] = [
  { day: 1, title: 'Day 1', goldMultMinutes: 15, iron: 10, seals: 0, label: '15m Gold + 10 Iron' },
  { day: 2, title: 'Day 2', goldMultMinutes: 25, iron: 18, seals: 0, label: '25m Gold + 18 Iron' },
  { day: 3, title: 'Day 3', goldMultMinutes: 35, iron: 25, seals: 1, label: '35m Gold + 25 Iron + 1 Seal' },
  { day: 4, title: 'Day 4', goldMultMinutes: 45, iron: 35, seals: 1, label: '45m Gold + 35 Iron + 1 Seal' },
  { day: 5, title: 'Day 5', goldMultMinutes: 60, iron: 50, seals: 2, label: '1h Gold + 50 Iron + 2 Seals' },
  { day: 6, title: 'Day 6', goldMultMinutes: 90, iron: 75, seals: 2, label: '1.5h Gold + 75 Iron + 2 Seals' },
  { day: 7, title: 'Day 7 Royal Chest', goldMultMinutes: 150, iron: 120, seals: 5, label: '2.5h Gold + 120 Iron + 5 Seals' },
];

export function createInitialSave(): SaveState {
  const upgrades: Record<UpgradeId, number> = {
    wall: 1,
    archers: 1,
    knights: 0,
    ballista: 0,
    trebuchet: 0,
    boiling_oil: 0,
    treasury: 1,
  };
  const researchLevels: Record<ResearchId, number> = {
    war_drums_speed: 0,
    master_masons: 0,
    forged_bolts: 0,
    extra_watchtowers: 0,
    alchemical_pitch: 0,
    supply_escorts: 0,
    siege_engineering: 0,
  };
  const charters: Record<CharterId, number> = {
    garrison_might: 0,
    royal_masonry: 0,
    crown_treasury: 0,
    iron_foundry: 0,
    tactical_command: 0,
    offline_stewards: 0,
  };
  return {
    version: 1,
    savedAt: Date.now(),
    gold: 30,
    iron: 6,
    seals: 0,
    provinceIndex: 0,
    unlockedProvinces: 1,
    wave: 1,
    wallHp: 140,
    speedMult: 1,
    upgrades,
    researchLevels,
    activeResearch: null,
    charters,
    tacticalCooldowns: {
      arrow_storm: 0,
      trebuchet_barrage: 0,
      knight_charge: 0,
    },
    unlockedChronicles: ['fortress_tier1', 'unit_archer', 'enemy_footman'],
    claimedAchievements: [],
    dailyLastClaimDate: null,
    dailyStreakDay: 0,
    onboardingDone: false,
    removeAds: false,
    stats: {
      totalKills: 0,
      bossesDefeated: 0,
      highestWave: 1,
      totalGoldEarned: 30,
      totalIronEarned: 6,
      supplyCartsClaimed: 0,
      tacticalsUsed: 0,
      upgradesBought: 0,
      researchCompleted: 0,
      prestigesCompleted: 0,
      totalPlaySeconds: 0,
    },
    settings: {
      theme: 'light', // F7 Standard: Light Mode Default
      sfxEnabled: true,
      ambienceEnabled: true,
      sfxVolume: 0.75,
      ambienceVolume: 0.4,
      floatingNumbers: true,
      screenShake: true,
    },
  };
}

// =========================================================================
// ECONOMY & COMBAT FORMULAS (Shared by Game Engine & Balance Simulator)
// =========================================================================

export function getMilestoneMultiplier(level: number): number {
  let mult = 1;
  for (const m of MILESTONES) {
    if (level >= m.level) mult *= m.mult;
  }
  return mult;
}

export function getNextMilestone(level: number): { target: number; mult: number; prev: number } {
  let prev = 0;
  for (const m of MILESTONES) {
    if (level < m.level) return { target: m.level, mult: m.mult, prev };
    prev = m.level;
  }
  return { target: Math.ceil((level + 1) / 50) * 50, mult: 2.0, prev };
}

export function getUpgradeCost(id: UpgradeId, level: number): number {
  const def = UPGRADE_DEFS.find((u) => u.id === id)!;
  return Math.floor(def.baseCost * Math.pow(def.growth, level));
}

export function getBulkUpgradeCost(
  id: UpgradeId,
  currentLevel: number,
  count: number
): number {
  let total = 0;
  for (let i = 0; i < count; i++) {
    total += getUpgradeCost(id, currentLevel + i);
  }
  return total;
}

export function getMaxAffordable(id: UpgradeId, currentLevel: number, gold: number): { count: number; cost: number } {
  let count = 0;
  let cost = 0;
  let lv = currentLevel;
  while (count < 200) {
    const next = getUpgradeCost(id, lv);
    if (cost + next > gold) break;
    cost += next;
    lv++;
    count++;
  }
  return { count, cost };
}

export function getFortressTier(wallLevel: number): 1 | 2 | 3 {
  if (wallLevel >= 45) return 3;
  if (wallLevel >= 15) return 2;
  return 1;
}

export function getMaxWallHp(state: SaveState): number {
  const lv = state.upgrades.wall;
  const base = 100 + lv * 42 * getMilestoneMultiplier(lv);
  const charterMult = 1 + state.charters.royal_masonry * 0.4;
  return Math.round(base * charterMult);
}

export function getWallRegenPerSec(state: SaveState): number {
  const maxHp = getMaxWallHp(state);
  const baseRegen = maxHp * 0.004;
  const masonPct = state.researchLevels.master_masons * 0.012;
  return baseRegen + maxHp * masonPct;
}

export function getGlobalDpsMult(state: SaveState): number {
  const research = 1 + state.researchLevels.siege_engineering * 0.25;
  const charter = 1 + state.charters.garrison_might * 0.35;
  return research * charter;
}

export function getCritChance(state: SaveState): number {
  return Math.min(0.45, 0.08 + state.researchLevels.forged_bolts * 0.02);
}

export function getGoldMult(state: SaveState): number {
  const treasLv = state.upgrades.treasury;
  const treasMult = 1 + treasLv * 0.18 * Math.sqrt(getMilestoneMultiplier(treasLv));
  const charterMult = 1 + state.charters.crown_treasury * 0.4;
  const prov = PROVINCE_DEFS[state.provinceIndex] || PROVINCE_DEFS[0];
  return treasMult * charterMult * prov.goldMult;
}

export function getIronMult(state: SaveState): number {
  const treasBonus = 1 + state.upgrades.treasury * 0.04;
  const charterMult = 1 + state.charters.iron_foundry * 0.35;
  const prov = PROVINCE_DEFS[state.provinceIndex] || PROVINCE_DEFS[0];
  return treasBonus * charterMult * prov.ironMult;
}

export function getPassiveGoldPerSec(state: SaveState): number {
  const lv = state.upgrades.treasury;
  const base = (1.6 + lv * 1.45) * Math.pow(1.06, Math.min(state.wave, 120));
  return base * getGoldMult(state) * 0.45;
}

export function getWeaponDamage(id: UpgradeId, state: SaveState): number {
  const lv = state.upgrades[id];
  if (lv <= 0) return 0;
  const ms = getMilestoneMultiplier(lv);
  const global = getGlobalDpsMult(state);
  const ranged = 1 + state.researchLevels.forged_bolts * 0.22;
  const aoe = 1 + state.researchLevels.alchemical_pitch * 0.28;

  switch (id) {
    case 'archers':
      return (7 + lv * 4.6) * ms * global * ranged;
    case 'knights':
      return (15 + lv * 10.5) * ms * global;
    case 'ballista':
      return (30 + lv * 23) * ms * global * ranged;
    case 'trebuchet':
      return (68 + lv * 54) * ms * global * aoe;
    case 'boiling_oil':
      return (125 + lv * 96) * ms * global * aoe;
    default:
      return 0;
  }
}

export function getTotalGarrisonDps(state: SaveState): number {
  const arrows = 1 + Math.min(3, Math.floor(state.upgrades.archers / 15)) + state.researchLevels.extra_watchtowers;
  const archerDps = getWeaponDamage('archers', state) * (0.95 + arrows * 0.24);
  const knightDps = getWeaponDamage('knights', state) * 0.9;
  const ballistaDps = getWeaponDamage('ballista', state) * 0.65;
  const trebuchetDps = getWeaponDamage('trebuchet', state) * 0.42;
  const oilDps = getWeaponDamage('boiling_oil', state) * 0.35;
  return archerDps + knightDps + ballistaDps + trebuchetDps + oilDps;
}

export function getWaveEnemyHp(wave: number, provinceIndex: number, typeMult = 1): number {
  const prov = PROVINCE_DEFS[provinceIndex] || PROVINCE_DEFS[0];
  return Math.round(24 * Math.pow(1.195, wave - 1) * prov.difficultyMult * typeMult);
}

export function getWaveEnemyDps(wave: number, provinceIndex: number, typeMult = 1): number {
  const prov = PROVINCE_DEFS[provinceIndex] || PROVINCE_DEFS[0];
  return Math.max(2, Math.round(3.2 * Math.pow(1.165, wave - 1) * prov.difficultyMult * typeMult));
}

export function getWaveEnemyGold(wave: number, state: SaveState, typeMult = 1): number {
  const base = 7.5 * Math.pow(1.152, wave - 1) * typeMult;
  return Math.max(1, Math.round(base * getGoldMult(state)));
}

export function getResearchCostIron(id: ResearchId, currentLevel: number): number {
  const def = RESEARCH_DEFS.find((r) => r.id === id)!;
  return Math.round(def.baseIronCost * Math.pow(def.ironGrowth, currentLevel));
}

export function getResearchDurationSec(id: ResearchId, currentLevel: number): number {
  const def = RESEARCH_DEFS.find((r) => r.id === id)!;
  return Math.round(def.baseDurationSec * Math.pow(def.durationGrowth, currentLevel));
}

export function getCharterCostSeals(id: CharterId, currentLevel: number): number {
  const def = CHARTER_DEFS.find((c) => c.id === id)!;
  return Math.round(def.baseSealCost * Math.pow(def.sealGrowth, currentLevel));
}

export function getPrestigeSealsPreview(state: SaveState): number {
  if (state.wave < 15) return 0;
  const raw = Math.pow(state.wave / 10, 1.48) * (1.2 + state.provinceIndex * 0.85);
  return Math.max(1, Math.floor(raw));
}

export function getOfflineCapSeconds(state: SaveState): number {
  const hours = 8 + Math.min(4, state.charters.offline_stewards);
  return hours * 3600;
}

export function getMaxUnlockedSpeed(state: SaveState): 1 | 2 | 3 {
  const lv = state.researchLevels.war_drums_speed;
  if (lv >= 2) return 3;
  if (lv >= 1) return 2;
  return 1;
}
