import {
  AchievementDef,
  CharterDef,
  CharterId,
  ChronicleEntry,
  DailyOrderDef,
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
  { level: 10, mult: 1.5 },
  { level: 25, mult: 1.65 },
  { level: 50, mult: 1.85 },
  { level: 100, mult: 2.0 },
  { level: 150, mult: 2.15 },
  { level: 200, mult: 2.3 },
];

// =========================================================================
// 14 FORTRESS & GARRISON UPGRADES (2x Expanded Content!)
// =========================================================================
export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'wall',
    name: 'Wall Fortification',
    subtitle: 'Reinforce ramparts & evolve Keep',
    description: 'Raises Wall Integrity and evolves your stronghold: Stone Bastion (Lv 15), Grand Citadel (Lv 40), and Royal Imperial Keep (Lv 80).',
    iconKey: 'wall',
    baseCost: 15,
    growth: 1.15,
    unlockWave: 1,
    startLevel: 1,
    role: 'wall',
    counterTag: 'Evolves Keep',
  },
  {
    id: 'archers',
    name: 'Archer Volley',
    subtitle: 'Rapid battlement longbowmen',
    description: 'Disciplined sunlit battlement archers loosing high-arc steel arrows. Excels at thinning waves of advancing Footmen.',
    iconKey: 'bow',
    baseCost: 12,
    growth: 1.145,
    unlockWave: 1,
    startLevel: 1,
    role: 'dps',
    counterTag: 'Anti-Footmen',
  },
  {
    id: 'knights',
    name: 'Gate Knights',
    subtitle: 'Armored vanguard interceptors',
    description: 'Dispatches heavy armored Gate Knights to intercept invaders ahead of the portcullis, reducing incoming wall damage.',
    iconKey: 'knight',
    baseCost: 38,
    growth: 1.155,
    unlockWave: 1,
    startLevel: 0,
    role: 'dps',
    counterTag: 'Wall Shield',
  },
  {
    id: 'treasury',
    name: 'Treasury & Ironworks',
    subtitle: 'Siege bounty & passive coin',
    description: 'Expands royal coin minting and battlefield salvage, boosting Gold bounties, passive tax income, and Iron recovery.',
    iconKey: 'gold',
    baseCost: 52,
    growth: 1.175,
    unlockWave: 1,
    startLevel: 1,
    role: 'economy',
    counterTag: 'Gold + Iron',
  },
  {
    id: 'ballista',
    name: 'Heavy Ballista',
    subtitle: 'Armor-piercing steel bolts',
    description: 'Swivel torsion ballista firing piercing bolts that crack heavy oak tower shields and battering rams (+75% armor damage).',
    iconKey: 'bow',
    baseCost: 110,
    growth: 1.16,
    unlockWave: 3,
    startLevel: 0,
    role: 'dps',
    counterTag: '+75% vs Shields/Rams',
  },
  {
    id: 'pikemen',
    name: 'Rampart Halberdiers',
    subtitle: 'Long-reach gatehouse pikes',
    description: 'Stations steel halberdiers behind the embrasures to thrust down at climbing siege crews and blunt battering rams (-12% ram damage).',
    iconKey: 'spear',
    baseCost: 195,
    growth: 1.162,
    unlockWave: 4,
    startLevel: 0,
    role: 'dps',
    counterTag: 'Gate Counter',
  },
  {
    id: 'trebuchet',
    name: 'Counterweight Trebuchet',
    subtitle: 'Courtyard flaming boulder AoE',
    description: 'Monumental oak trebuchet anchored on a reinforced courtyard siege platform, hurling blazing boulders that shatter clusters & stagger bosses.',
    iconKey: 'trebuchet',
    baseCost: 310,
    growth: 1.165,
    unlockWave: 5,
    startLevel: 0,
    role: 'dps',
    counterTag: 'AoE + Slow',
  },
  {
    id: 'boiling_oil',
    name: 'Boiling Oil Cauldron',
    subtitle: 'Gatehouse scald & weaken',
    description: 'Forged iron parapet cauldron pouring scalding pitch over gate invaders, weakening enemy attack power by 25% for 3s.',
    iconKey: 'iron',
    baseCost: 620,
    growth: 1.168,
    unlockWave: 7,
    startLevel: 0,
    role: 'dps',
    counterTag: '-25% Enemy DPS',
  },
  {
    id: 'fire_archers',
    name: 'Fire-Arrow Watchtower',
    subtitle: 'Blazing pitch arrow tower',
    description: 'Builds a dedicated flanking watchtower with flaming pitch arrows that ignite wooden rams and siege towers over time.',
    iconKey: 'watchtower',
    baseCost: 1150,
    growth: 1.17,
    unlockWave: 9,
    startLevel: 0,
    role: 'dps',
    counterTag: 'Burn DoT',
  },
  {
    id: 'blacksmith',
    name: 'Royal Blacksmith Forge',
    subtitle: 'Tempered steel crit & salvage',
    description: 'Master fortress armorer tempering every blade and arrowhead: boosts global Garrison DPS (+10%/lv) and Critical Hit power.',
    iconKey: 'anvil',
    baseCost: 2200,
    growth: 1.18,
    unlockWave: 11,
    startLevel: 0,
    role: 'support',
    counterTag: '+10% Global DPS',
  },
  {
    id: 'mangonel',
    name: 'Courtyard Mangonel',
    subtitle: 'Rapid stone scatter barrage',
    description: 'Torsion stone-thrower hurling clusters of 3 quarried cobbles across the middle siege road to break dense shield formations.',
    iconKey: 'trebuchet',
    baseCost: 4400,
    growth: 1.172,
    unlockWave: 14,
    startLevel: 0,
    role: 'dps',
    counterTag: 'Triple Volley',
  },
  {
    id: 'siege_mortar',
    name: 'Heavy Stone Bombard',
    subtitle: 'High-impact boss-breaker',
    description: 'Heavy forged-iron fortress bombard launching massive stone shot that deals +80% crushing damage against Boss Siege Engines.',
    iconKey: 'mortar',
    baseCost: 9200,
    growth: 1.175,
    unlockWave: 18,
    startLevel: 0,
    role: 'dps',
    counterTag: '+80% vs Bosses',
  },
  {
    id: 'royal_guard',
    name: 'Citadel Champion Knights',
    subtitle: 'Elite heavy-plate defenders',
    description: 'Elite royal vanguard in full forged plate steel who cleave multiple invaders per sweep and fortify wall armor.',
    iconKey: 'knight',
    baseCost: 21000,
    growth: 1.18,
    unlockWave: 22,
    startLevel: 0,
    role: 'dps',
    counterTag: 'Cleave Vanguard',
  },
  {
    id: 'royal_mint',
    name: 'Royal Trade Guildhall',
    subtitle: 'Multiplicative kingdom tribute',
    description: 'Establishes fortified caravan contracts that multiply passive Gold per second and boost Supply Cart loot coffers.',
    iconKey: 'banner',
    baseCost: 45000,
    growth: 1.19,
    unlockWave: 26,
    startLevel: 0,
    role: 'economy',
    counterTag: '2x Convoy & Tax',
  },
];

// =========================================================================
// 14 ROYAL ARMORY RESEARCH BLUEPRINTS (2x Expanded, Advances Offline!)
// =========================================================================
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
    description: 'Upgrades the royal forge to temper arrowheads and ballista bolts, increasing all ranged damage and critical chance.',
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
    description: 'Constructs flanking timber and stone crow-nests along the wall, adding extra simultaneous arrows to every Archer Volley.',
    iconKey: 'watchtower',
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
    description: 'Refines historical pine resin and tallow pitch mixtures to widen Trebuchet, Fire-Arrow, and Boiling Oil blast damage.',
    iconKey: 'iron',
    maxLevel: 8,
    baseIronCost: 18,
    ironGrowth: 1.75,
    baseDurationSec: 140,
    durationGrowth: 1.6,
    effectPerLevel: '+28% Siege AoE Power',
  },
  {
    id: 'supply_escorts',
    name: 'Supply Convoy Escorts',
    description: 'Secures regional trade roads so passing Supply Carts arrive faster and carry heavier Gold & Iron coffers.',
    iconKey: 'gold',
    maxLevel: 8,
    baseIronCost: 14,
    ironGrowth: 1.7,
    baseDurationSec: 105,
    durationGrowth: 1.55,
    effectPerLevel: '+30% Supply Cart Rewards',
  },
  {
    id: 'siege_engineering',
    name: 'Master Siegecraft',
    description: 'Standardizes wooden gears, counterweights, and garrison manuals across your stronghold, multiplying all fortress DPS.',
    iconKey: 'gear',
    maxLevel: 10,
    baseIronCost: 24,
    ironGrowth: 1.85,
    baseDurationSec: 170,
    durationGrowth: 1.65,
    effectPerLevel: '+25% Global Garrison DPS',
  },
  {
    id: 'reinforced_portcullis',
    name: 'Reinforced Iron Portcullis',
    description: 'Forges double-layered iron portcullis bars that permanently reduce all incoming enemy damage to your fortress wall.',
    iconKey: 'wall',
    maxLevel: 8,
    baseIronCost: 16,
    ironGrowth: 1.78,
    baseDurationSec: 125,
    durationGrowth: 1.55,
    effectPerLevel: '-5% Incoming Wall Damage',
  },
  {
    id: 'composite_longbows',
    name: 'Composite Horn Longbows',
    description: 'Equips castle archers with seasoned horn-and-yew composite bows, firing volleys faster across every wave.',
    iconKey: 'bow',
    maxLevel: 8,
    baseIronCost: 20,
    ironGrowth: 1.8,
    baseDurationSec: 135,
    durationGrowth: 1.6,
    effectPerLevel: '+10% Archer & Tower Fire Rate',
  },
  {
    id: 'counterweight_pulleys',
    name: 'Counterweight Pulley Winches',
    description: 'Installs geared windlass winches on courtyard trebuchets, mangonels, and bombards to reload heavy stones far quicker.',
    iconKey: 'mortar',
    maxLevel: 8,
    baseIronCost: 26,
    ironGrowth: 1.85,
    baseDurationSec: 160,
    durationGrowth: 1.6,
    effectPerLevel: '+12% Heavy Siege Reload Speed',
  },
  {
    id: 'serrated_broadheads',
    name: 'Serrated Steel Broadheads',
    description: 'Hones razor-forged broadhead steel tips at the royal smithy, sharply amplifying Critical Hit damage across all units.',
    iconKey: 'anvil',
    maxLevel: 8,
    baseIronCost: 28,
    ironGrowth: 1.82,
    baseDurationSec: 150,
    durationGrowth: 1.6,
    effectPerLevel: '+20% Critical Hit Multiplier',
  },
  {
    id: 'field_chirurgeons',
    name: 'Garrison Stonewrights',
    description: 'Restores an instant burst of Wall Integrity after every cleared wave so your stronghold stays resilient through long campaigns.',
    iconKey: 'spear',
    maxLevel: 6,
    baseIronCost: 22,
    ironGrowth: 1.8,
    baseDurationSec: 130,
    durationGrowth: 1.55,
    effectPerLevel: '+6% Wall Mend on Wave Clear',
  },
  {
    id: 'royal_cartographers',
    name: 'Royal Cartographers',
    description: 'Charts hidden mountain and coastal supply routes, multiplying both Gold and Iron drops across all 8 Provinces.',
    iconKey: 'scroll',
    maxLevel: 8,
    baseIronCost: 34,
    ironGrowth: 1.9,
    baseDurationSec: 190,
    durationGrowth: 1.65,
    effectPerLevel: '+18% All Gold & Iron Drops',
  },
  {
    id: 'siege_logistics',
    name: 'Garrison Rally Standards',
    description: 'Extends Sunlit Rally duration and doubles Rally Meter charge speed from taps, supply carts, and boulder interceptions.',
    iconKey: 'banner',
    maxLevel: 6,
    baseIronCost: 30,
    ironGrowth: 1.85,
    baseDurationSec: 165,
    durationGrowth: 1.6,
    effectPerLevel: '+2s Rally Duration & +20% Charge',
  },
];

// =========================================================================
// 6 TACTICAL COMMANDS (2x Expanded Active Battle Skills!)
// =========================================================================
export const TACTICAL_DEFS: Record<
  TacticalId,
  { id: TacticalId; name: string; shortName: string; desc: string; cooldownSec: number; iconKey: string; unlockWave: number }
> = {
  arrow_storm: {
    id: 'arrow_storm',
    name: 'Arrow Storm',
    shortName: 'Volley',
    desc: 'Unleashes 24 high-arcing steel arrows across the entire siege road.',
    cooldownSec: 20,
    iconKey: 'bow',
    unlockWave: 1,
  },
  trebuchet_barrage: {
    id: 'trebuchet_barrage',
    name: 'Trebuchet Barrage',
    shortName: 'Barrage',
    desc: 'Hurls 5 massive flaming siege boulders & staggers charging Bosses!',
    cooldownSec: 34,
    iconKey: 'trebuchet',
    unlockWave: 1,
  },
  knight_charge: {
    id: 'knight_charge',
    name: 'Knight Charge',
    shortName: 'Charge',
    desc: 'Rallies Gate Knights to slam invaders back, stagger Bosses & mend 18% Wall.',
    cooldownSec: 28,
    iconKey: 'knight',
    unlockWave: 1,
  },
  boiling_deluge: {
    id: 'boiling_deluge',
    name: 'Boiling Deluge',
    shortName: 'Deluge',
    desc: 'Floods the approach with scalding pitch, weakening all enemy DPS by 35% for 6s.',
    cooldownSec: 32,
    iconKey: 'iron',
    unlockWave: 5,
  },
  steel_volley: {
    id: 'steel_volley',
    name: 'Steel Ballista Line',
    shortName: 'Pierce',
    desc: 'Fires 8 piercing heavy steel bolts tearing straight through shields and rams.',
    cooldownSec: 26,
    iconKey: 'spear',
    unlockWave: 8,
  },
  war_horn_rally: {
    id: 'war_horn_rally',
    name: 'Sunlit War Horn',
    shortName: 'Rally',
    desc: 'Instantly triggers Sunlit Rally for 10s (+50% fire speed & 2x Gold bounties!).',
    cooldownSec: 45,
    iconKey: 'banner',
    unlockWave: 10,
  },
};

// =========================================================================
// 8 SUNLIT STRONGHOLD PROVINCES (2x Expanded Campaign Map!)
// =========================================================================
export const PROVINCE_DEFS: ProvinceDef[] = [
  {
    id: 'green_valley',
    index: 0,
    name: 'Green Valley Keep',
    subtitle: 'Province I — Sunlit Frontier',
    description: 'Fertile rolling hills guarding the kingdom heartland. Ideal proving ground to raise your wooden palisade into a grand citadel.',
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
    description: 'Sun-drenched harbor bastion overlooking sparkling sea cliffs. Seaborne raiding columns march harder but carry rich bullion.',
    bgKey: 'coastal_fort',
    difficultyMult: 4.0,
    goldMult: 3.4,
    ironMult: 2.2,
    unlockWaveReq: 16,
    skyTint: '#4bb2f0',
  },
  {
    id: 'mountain_pass',
    index: 2,
    name: 'Highland Mountain Pass',
    subtitle: 'Province III — Granite Gorge',
    description: 'Crisp alpine citadel commanding the narrow trade gorge. Iron-clad mountain legions test your ballistas and trebuchets.',
    bgKey: 'mountain_pass',
    difficultyMult: 13.0,
    goldMult: 10.5,
    ironMult: 4.4,
    unlockWaveReq: 28,
    skyTint: '#6c97d8',
  },
  {
    id: 'desert_citadel',
    index: 3,
    name: 'Sunstone Desert Citadel',
    subtitle: 'Province IV — Golden Frontier',
    description: 'Majestic sandstone fortress guarding the caravan oasis. Warlord siege trains converge from across the sunlit dunes.',
    bgKey: 'desert_citadel',
    difficultyMult: 42.0,
    goldMult: 32.0,
    ironMult: 8.5,
    unlockWaveReq: 40,
    skyTint: '#e8b36b',
  },
  {
    id: 'autumn_ford',
    index: 4,
    name: 'Timberland Autumn Ford',
    subtitle: 'Province V — Amber Crossing',
    description: 'Golden autumn woodlands flanking a strategic river crossing. Veteran heavy infantry assault in dense armored formations.',
    bgKey: 'autumn_ford',
    difficultyMult: 130.0,
    goldMult: 95.0,
    ironMult: 16.0,
    unlockWaveReq: 54,
    skyTint: '#8cbce8',
  },
  {
    id: 'frostpeak',
    index: 5,
    name: 'Frostpeak Glacial Hold',
    subtitle: 'Province VI — Sunlit Snow Crest',
    description: 'High-altitude winter stronghold bathed in crisp mountain sunlight. Cold steel and roaring boiling oil keep northern rams at bay.',
    bgKey: 'frostpeak',
    difficultyMult: 400.0,
    goldMult: 270.0,
    ironMult: 30.0,
    unlockWaveReq: 68,
    skyTint: '#9ec8ee',
  },
  {
    id: 'redstone_canyon',
    index: 6,
    name: 'Redstone Canyon Bastion',
    subtitle: 'Province VII — Terracotta Mesa',
    description: 'Carved directly into sunlit crimson mesa cliffs where relentless warlord catapult brigades challenge your stone bombards.',
    bgKey: 'redstone_canyon',
    difficultyMult: 1200.0,
    goldMult: 760.0,
    ironMult: 55.0,
    unlockWaveReq: 84,
    skyTint: '#df9c6e',
  },
  {
    id: 'imperial_crown',
    index: 7,
    name: 'Imperial Crown Valley',
    subtitle: 'Province VIII — Royal Heartland',
    description: 'The jewel of the realm beneath warm golden-hour skies. Only master strategists with forged Royal Charters can hold the Crown Citadel.',
    bgKey: 'imperial_crown',
    difficultyMult: 3600.0,
    goldMult: 2150.0,
    ironMult: 105.0,
    unlockWaveReq: 100,
    skyTint: '#e4c27c',
  },
];

// =========================================================================
// 12 PERMANENT ROYAL CHARTERS (2x Expanded Prestige Meta-Tree!)
// =========================================================================
export const CHARTER_DEFS: CharterDef[] = [
  { id: 'garrison_might', name: 'Charter of Valor', description: 'Permanent Royal Decree empowering every archer, knight, ballista, and siege engine across all provinces.', iconKey: 'knight', maxLevel: 25, baseSealCost: 2, sealGrowth: 1.55, bonusPerLevelLabel: '+35% All Garrison DPS' },
  { id: 'royal_masonry', name: 'Charter of Masonry', description: 'Master guild blueprints permanently fortifying wall stone thickness and structural integrity.', iconKey: 'wall', maxLevel: 20, baseSealCost: 2, sealGrowth: 1.5, bonusPerLevelLabel: '+40% Max Wall HP' },
  { id: 'crown_treasury', name: 'Charter of the Mint', description: 'Establishes royal gold tariffs that permanently multiply Gold earned from invaders and passive tax.', iconKey: 'gold', maxLevel: 25, baseSealCost: 2, sealGrowth: 1.55, bonusPerLevelLabel: '+40% Gold Earnings' },
  { id: 'iron_foundry', name: 'Charter of Ironworks', description: 'Improves battlefield iron salvage so Boss chests and siege wreckage yield far more Iron Ingots.', iconKey: 'iron', maxLevel: 15, baseSealCost: 3, sealGrowth: 1.65, bonusPerLevelLabel: '+35% Iron Drops' },
  { id: 'tactical_command', name: 'Charter of Command', description: 'Drills battlefield captains to shorten cooldowns on all 6 Tactical Commands.', iconKey: 'bow', maxLevel: 10, baseSealCost: 4, sealGrowth: 1.7, bonusPerLevelLabel: '-6% Tactical Cooldowns' },
  { id: 'offline_stewards', name: 'Charter of Stewards', description: 'Appoints trusted stewards to extend Offline Treasury cap from 8h up to 12h and boost offline yield.', iconKey: 'seal', maxLevel: 4, baseSealCost: 3, sealGrowth: 1.8, bonusPerLevelLabel: '+1h Offline Cap & +15% Yield' },
  { id: 'boss_slayers', name: 'Charter of Siegebreakers', description: 'Trains engineers in structural weakpoints of colossal war engines, multiplying damage against all Bosses.', iconKey: 'mortar', maxLevel: 15, baseSealCost: 4, sealGrowth: 1.65, bonusPerLevelLabel: '+30% Boss Damage' },
  { id: 'siege_fortitude', name: 'Charter of Iron Gates', description: 'Reinforces gate hinges with royal steel, granting flat percentage damage reduction to your walls.', iconKey: 'spear', maxLevel: 10, baseSealCost: 4, sealGrowth: 1.7, bonusPerLevelLabel: '-4% Incoming Wall DMG' },
  { id: 'swift_volleys', name: 'Charter of Swift Strings', description: 'Permanently accelerates firing cadence for Archers, Ballistas, and Watchtowers.', iconKey: 'watchtower', maxLevel: 12, baseSealCost: 5, sealGrowth: 1.7, bonusPerLevelLabel: '+8% Global Attack Speed' },
  { id: 'master_forgers', name: 'Charter of Master Smiths', description: 'Tempers royal munitions to boost Critical Chance and Critical Hit damage across all garrisons.', iconKey: 'anvil', maxLevel: 12, baseSealCost: 5, sealGrowth: 1.7, bonusPerLevelLabel: '+2% Crit & +25% Crit DMG' },
  { id: 'rally_heralds', name: 'Charter of War Heralds', description: 'Amplifies the power of Sunlit Rally, adding bonus Gold and Fire Speed while rallied.', iconKey: 'banner', maxLevel: 10, baseSealCost: 5, sealGrowth: 1.72, bonusPerLevelLabel: '+15% Rally Bonus Power' },
  { id: 'imperial_charter', name: 'Imperial Crown Charter', description: 'Highest decree of the realm: grants extra starting Gold after Campaign Expansion and +15% Royal Seals earned.', iconKey: 'scroll', maxLevel: 10, baseSealCost: 8, sealGrowth: 1.8, bonusPerLevelLabel: '+15% Royal Seals Earned' },
];

// =========================================================================
// 22 ILLUSTRATED SIEGE CHRONICLES CODEX ENTRIES (2x Expanded!)
// =========================================================================
export const CHRONICLE_ENTRIES: ChronicleEntry[] = [
  { id: 'fortress_tier1', title: 'Wooden Palisade Outpost', category: 'Fortress', spriteKey: 'fortress_tier1', unlockConditionLabel: 'Starting Stronghold', lore: 'Raised from seasoned valley oak and lashed iron brackets, the frontier palisade is the first line of defense against raiding warbands.' },
  { id: 'fortress_tier2', title: 'Limestone Stone Bastion', category: 'Fortress', spriteKey: 'fortress_tier2', unlockConditionLabel: 'Reach Wall Fortification Lv 15', lore: 'Quarried sunlit limestone blocks and a heavy forged portcullis transform the outpost into a resilient bastion built to endure battering rams.' },
  { id: 'fortress_tier3', title: 'Grand Multi-Tower Citadel', category: 'Fortress', spriteKey: 'fortress_tier3', unlockConditionLabel: 'Reach Wall Fortification Lv 40', lore: 'Twin crenellated keeps with elevated machicolations and royal heraldic banners command the entire valley horizon.' },
  { id: 'fortress_tier4', title: 'Royal Imperial Keep', category: 'Fortress', spriteKey: 'fortress_tier3', unlockConditionLabel: 'Reach Wall Fortification Lv 80', lore: 'Crowned with gilded royal standards and reinforced stone curtain walls, the Imperial Keep stands as an unconquerable symbol of the realm.' },
  { id: 'unit_archer', title: 'Battlement Longbowmen', category: 'Garrison', spriteKey: 'archer', isSheet: true, unlockConditionLabel: 'Unlocked at Wave 1', lore: 'Clad in kettle helms and chainmail, castle archers loose disciplined high-arc volleys that thin enemy columns long before they reach the gate.' },
  { id: 'unit_knight', title: 'Royal Gate Knights', category: 'Garrison', spriteKey: 'knight', isSheet: true, unlockConditionLabel: 'Recruit Gate Knights Lv 1', lore: 'Armored in full steel bascinets and mail, Gate Knights sortie through the portcullis to blunt battering crews with sword and heater shield.' },
  { id: 'def_ballista', title: 'Swivel Heavy Ballista', category: 'Garrison', spriteKey: 'weapon_ballista', unlockConditionLabel: 'Build Heavy Ballista', lore: 'A torsion-powered heavy crossbow mounted on the rampart, loosing iron-shod bolts capable of piercing wooden tower shields.' },
  { id: 'def_pikemen', title: 'Rampart Halberdiers', category: 'Garrison', spriteKey: 'icon_spear', unlockConditionLabel: 'Recruit Rampart Halberdiers', lore: 'Steady polearm guards holding the gate embrasures, thrusting downward to repel rams and assault ladders.' },
  { id: 'def_trebuchet', title: 'Counterweight Trebuchet', category: 'Garrison', spriteKey: 'weapon_trebuchet', unlockConditionLabel: 'Build Counterweight Trebuchet', lore: 'Anchored on a heavy oak courtyard platform behind the wall, this monumental engine hurls blazing pitch boulders across the entire road.' },
  { id: 'def_oil', title: 'Boiling Oil Cauldron', category: 'Garrison', spriteKey: 'weapon_oil', unlockConditionLabel: 'Build Boiling Oil Cauldron', lore: 'Mounted above the portcullis arch, this forged iron cauldron pours scalding pitch over clustered invaders to break their assault.' },
  { id: 'def_fire_archers', title: 'Fire-Arrow Watchtower', category: 'Garrison', spriteKey: 'icon_watchtower', unlockConditionLabel: 'Build Fire-Arrow Watchtower', lore: 'A flanking brazier tower where specialist bowmen ignite pitch-wrapped arrows to burn wooden siege engines.' },
  { id: 'def_blacksmith', title: 'Royal Blacksmith Forge', category: 'Garrison', spriteKey: 'icon_anvil', unlockConditionLabel: 'Build Royal Blacksmith Forge', lore: 'Hammers ring day and night inside the keep courtyard, tempering every steel sword, bolt, and armor plate to razor resilience.' },
  { id: 'def_mangonel', title: 'Courtyard Mangonel', category: 'Garrison', spriteKey: 'icon_trebuchet', unlockConditionLabel: 'Build Courtyard Mangonel', lore: 'A compact torsion stone-thrower built to launch rapid three-stone clusters into advancing enemy infantry.' },
  { id: 'def_mortar', title: 'Heavy Stone Bombard', category: 'Garrison', spriteKey: 'icon_mortar', unlockConditionLabel: 'Build Heavy Stone Bombard', lore: 'Cast in thick iron bands, the Stone Bombard fires colossal quarried spheres engineered to shatter Boss Siege Engines.' },
  { id: 'prop_convoy', title: 'Royal Supply Cart', category: 'Garrison', spriteKey: 'prop_supply_cart', unlockConditionLabel: 'Claim a Supply Cart', lore: 'Sturdy timber wagons hauling minted gold chests and forged iron ingots along the valley road—tap swiftly to secure full tribute.' },
  { id: 'enemy_footman', title: 'Invader Axe Footman', category: 'Invaders', spriteKey: 'footman', isSheet: true, unlockConditionLabel: 'Encountered at Wave 1', lore: 'Swift raiders clad in crimson brigandine who rush the fortress gate with heavy bearded battleaxes.' },
  { id: 'enemy_shield', title: 'Heavy Shield Bearer', category: 'Invaders', spriteKey: 'shield', isSheet: true, unlockConditionLabel: 'Encountered at Wave 3', lore: 'Advancing behind iron-banded oak tower shields, these disciplined veterans resist ordinary arrows unless pierced by Heavy Ballista bolts.' },
  { id: 'enemy_ram', title: 'Covered Battering Ram', category: 'Invaders', spriteKey: 'ram', isSheet: true, unlockConditionLabel: 'Encountered at Wave 6', lore: 'A wheeled timber canopy sheltering a heavy iron-capped oak log swung rhythmically against castle gates.' },
  { id: 'boss_war_ram', title: 'Ironclad War Ram (Boss)', category: 'Boss Engines', spriteKey: 'boss_war_ram', unlockConditionLabel: 'Defeat Wave 10 Boss', lore: 'An armored juggernaut riveted with forged steel plates. Stagger it with Knight Charge or Trebuchet Barrage when it winds up its gate ram!' },
  { id: 'boss_siege_tower', title: 'Towering Siege Belfry (Boss)', category: 'Boss Engines', spriteKey: 'boss_siege_tower', unlockConditionLabel: 'Defeat Wave 20 Boss', lore: 'A multi-story rolling timber assault tower draped in wet hides that deploys fresh footmen onto the siege road until shattered.' },
  { id: 'boss_war_catapult', title: 'Warlord Heavy Mangonel (Boss)', category: 'Boss Engines', spriteKey: 'boss_war_catapult', unlockConditionLabel: 'Defeat Wave 30 Boss', lore: 'A colossal wheeled torsion catapult hurling boulders from afar—tap its incoming stones in mid-air to intercept them with castle arrows!' },
  { id: 'prov_imperial', title: 'Imperial Crown Standard', category: 'Fortress', spriteKey: 'icon_banner', unlockConditionLabel: 'Complete 1 Campaign Expansion', lore: 'Flown only by lords who have fortified multiple provinces under Royal Charter, inspiring unmatched Sunlit Rally fervor.' },
];

// =========================================================================
// 24 ACHIEVEMENTS (2x Expanded Milestones!)
// =========================================================================
export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: 'kills_25', title: 'First Watch', description: 'Repel 25 invaders from the gates.', target: 25, statKey: 'totalKills', rewardGold: 200, rewardIron: 5, rewardSeals: 0 },
  { id: 'kills_250', title: 'Seasoned Garrison', description: 'Repel 250 invading soldiers and siege engines.', target: 250, statKey: 'totalKills', rewardGold: 2500, rewardIron: 15, rewardSeals: 1 },
  { id: 'kills_1500', title: 'Bulwark of the Realm', description: 'Repel 1,500 invaders across your campaigns.', target: 1500, statKey: 'totalKills', rewardGold: 25000, rewardIron: 40, rewardSeals: 2 },
  { id: 'kills_5000', title: 'Iron Legion', description: 'Repel 5,000 invaders across all provinces.', target: 5000, statKey: 'totalKills', rewardGold: 180000, rewardIron: 85, rewardSeals: 4 },
  { id: 'wave_10', title: 'Ram Breaker', description: 'Reach and survive to Wave 10.', target: 10, statKey: 'highestWave', rewardGold: 800, rewardIron: 12, rewardSeals: 1 },
  { id: 'wave_25', title: 'Citadel Warden', description: 'Push your stronghold defense to Wave 25.', target: 25, statKey: 'highestWave', rewardGold: 12000, rewardIron: 30, rewardSeals: 2 },
  { id: 'wave_50', title: 'Unbroken Fortress', description: 'Reach Wave 50 in any stronghold province.', target: 50, statKey: 'highestWave', rewardGold: 150000, rewardIron: 80, rewardSeals: 4 },
  { id: 'wave_100', title: 'Centurion of Stone', description: 'Reach the legendary Wave 100 milestone.', target: 100, statKey: 'highestWave', rewardGold: 2500000, rewardIron: 200, rewardSeals: 10 },
  { id: 'boss_1', title: 'Siege Breaker', description: 'Destroy your first Boss Siege Engine.', target: 1, statKey: 'bossesDefeated', rewardGold: 1200, rewardIron: 15, rewardSeals: 1 },
  { id: 'boss_5', title: 'Engine Crusher', description: 'Destroy 5 Boss Siege Engines.', target: 5, statKey: 'bossesDefeated', rewardGold: 18000, rewardIron: 45, rewardSeals: 3 },
  { id: 'boss_15', title: 'Scourge of Warlords', description: 'Destroy 15 Boss Siege Engines.', target: 15, statKey: 'bossesDefeated', rewardGold: 250000, rewardIron: 110, rewardSeals: 6 },
  { id: 'stagger_1', title: 'Tactical Timing', description: 'Stagger a charging Boss Siege Engine.', target: 1, statKey: 'bossesStaggered', rewardGold: 2000, rewardIron: 18, rewardSeals: 1 },
  { id: 'stagger_10', title: 'Master Counter-Siege', description: 'Stagger charging Bosses 10 times.', target: 10, statKey: 'bossesStaggered', rewardGold: 45000, rewardIron: 60, rewardSeals: 3 },
  { id: 'intercept_3', title: 'Sky Watch', description: 'Intercept 3 enemy catapult boulders in mid-air.', target: 3, statKey: 'bouldersIntercepted', rewardGold: 4500, rewardIron: 22, rewardSeals: 1 },
  { id: 'intercept_20', title: 'Hawkeye Archers', description: 'Intercept 20 enemy catapult boulders in mid-air.', target: 20, statKey: 'bouldersIntercepted', rewardGold: 85000, rewardIron: 75, rewardSeals: 4 },
  { id: 'carts_5', title: 'Royal Quartermaster', description: 'Claim 5 passing Supply Carts on the road.', target: 5, statKey: 'supplyCartsClaimed', rewardGold: 1500, rewardIron: 12, rewardSeals: 0 },
  { id: 'carts_25', title: 'Caravan Lord', description: 'Claim 25 passing Supply Carts.', target: 25, statKey: 'supplyCartsClaimed', rewardGold: 28000, rewardIron: 55, rewardSeals: 2 },
  { id: 'tactical_10', title: 'Field Commander', description: 'Issue 10 manual Tactical Commands.', target: 10, statKey: 'tacticalsUsed', rewardGold: 2000, rewardIron: 14, rewardSeals: 1 },
  { id: 'tactical_50', title: 'Grand Marshal', description: 'Issue 50 manual Tactical Commands.', target: 50, statKey: 'tacticalsUsed', rewardGold: 35000, rewardIron: 50, rewardSeals: 3 },
  { id: 'upg_50', title: 'Master Mason', description: 'Purchase 50 Fortress & Garrison upgrades.', target: 50, statKey: 'upgradesBought', rewardGold: 3500, rewardIron: 18, rewardSeals: 1 },
  { id: 'upg_250', title: 'Grand Architect', description: 'Purchase 250 Fortress & Garrison upgrades.', target: 250, statKey: 'upgradesBought', rewardGold: 60000, rewardIron: 65, rewardSeals: 3 },
  { id: 'research_3', title: 'Master Engineer', description: 'Complete 3 Armory Lab engineering projects.', target: 3, statKey: 'researchCompleted', rewardGold: 4500, rewardIron: 20, rewardSeals: 1 },
  { id: 'research_12', title: 'Royal Siege Scholar', description: 'Complete 12 Armory Lab engineering projects.', target: 12, statKey: 'researchCompleted', rewardGold: 95000, rewardIron: 85, rewardSeals: 4 },
  { id: 'prestige_1', title: 'Provincial Lord', description: 'Expand your campaign into a new Stronghold Province.', target: 1, statKey: 'prestigesCompleted', rewardGold: 5000, rewardIron: 35, rewardSeals: 3 },
];

// =========================================================================
// DAILY SIEGE ORDERS (3 Active Daily Quests for Fast 5-Minute Goals!)
// =========================================================================
export const DAILY_ORDERS: DailyOrderDef[] = [
  { id: 'order_kills', title: 'Hold the Line', description: 'Repel 30 invaders today.', statKey: 'totalKills', targetDelta: 30, rewardIron: 14, rewardSeals: 0 },
  { id: 'order_upgrades', title: 'Fortify the Keep', description: 'Purchase 12 fortress upgrades today.', statKey: 'upgradesBought', targetDelta: 12, rewardIron: 18, rewardSeals: 1 },
  { id: 'order_tacticals', title: 'Command the Siege', description: 'Trigger 4 Tactical Commands today.', statKey: 'tacticalsUsed', targetDelta: 4, rewardIron: 22, rewardSeals: 1 },
];

export const DAILY_REWARDS: DailyRewardDef[] = [
  { day: 1, title: 'Day 1', goldMultMinutes: 15, iron: 12, seals: 0, label: '15m Gold + 12 Iron' },
  { day: 2, title: 'Day 2', goldMultMinutes: 25, iron: 20, seals: 0, label: '25m Gold + 20 Iron' },
  { day: 3, title: 'Day 3', goldMultMinutes: 35, iron: 28, seals: 1, label: '35m Gold + 28 Iron + 1 Seal' },
  { day: 4, title: 'Day 4', goldMultMinutes: 45, iron: 38, seals: 1, label: '45m Gold + 38 Iron + 1 Seal' },
  { day: 5, title: 'Day 5', goldMultMinutes: 60, iron: 55, seals: 2, label: '1h Gold + 55 Iron + 2 Seals' },
  { day: 6, title: 'Day 6', goldMultMinutes: 90, iron: 80, seals: 2, label: '1.5h Gold + 80 Iron + 2 Seals' },
  { day: 7, title: 'Day 7 Royal Chest', goldMultMinutes: 150, iron: 140, seals: 5, label: '2.5h Gold + 140 Iron + 5 Seals' },
];

export function createInitialSave(): SaveState {
  const upgrades: Record<UpgradeId, number> = {
    wall: 1,
    archers: 1,
    knights: 0,
    treasury: 1,
    ballista: 0,
    pikemen: 0,
    trebuchet: 0,
    boiling_oil: 0,
    fire_archers: 0,
    blacksmith: 0,
    mangonel: 0,
    siege_mortar: 0,
    royal_guard: 0,
    royal_mint: 0,
  };
  const researchLevels: Record<ResearchId, number> = {
    war_drums_speed: 0,
    master_masons: 0,
    forged_bolts: 0,
    extra_watchtowers: 0,
    alchemical_pitch: 0,
    supply_escorts: 0,
    siege_engineering: 0,
    reinforced_portcullis: 0,
    composite_longbows: 0,
    counterweight_pulleys: 0,
    serrated_broadheads: 0,
    field_chirurgeons: 0,
    royal_cartographers: 0,
    siege_logistics: 0,
  };
  const charters: Record<CharterId, number> = {
    garrison_might: 0,
    royal_masonry: 0,
    crown_treasury: 0,
    iron_foundry: 0,
    tactical_command: 0,
    offline_stewards: 0,
    boss_slayers: 0,
    siege_fortitude: 0,
    swift_volleys: 0,
    master_forgers: 0,
    rally_heralds: 0,
    imperial_charter: 0,
  };
  return {
    version: 2,
    savedAt: Date.now(),
    gold: 35,
    iron: 8,
    seals: 0,
    provinceIndex: 0,
    unlockedProvinces: 1,
    wave: 1,
    pendingBossWave: null,
    wallHp: 142,
    speedMult: 1,
    upgrades,
    researchLevels,
    activeResearch: null,
    charters,
    tacticalCooldowns: {
      arrow_storm: 0,
      trebuchet_barrage: 0,
      knight_charge: 0,
      boiling_deluge: 0,
      steel_volley: 0,
      war_horn_rally: 0,
    },
    unlockedChronicles: ['fortress_tier1', 'unit_archer', 'enemy_footman'],
    claimedAchievements: [],
    dailyOrders: null,
    dailyLastClaimDate: null,
    dailyStreakDay: 0,
    onboardingDone: false,
    removeAds: false,
    stats: {
      totalKills: 0,
      bossesDefeated: 0,
      highestWave: 1,
      totalGoldEarned: 35,
      totalIronEarned: 8,
      supplyCartsClaimed: 0,
      tacticalsUsed: 0,
      upgradesBought: 0,
      researchCompleted: 0,
      prestigesCompleted: 0,
      totalPlaySeconds: 0,
      bouldersIntercepted: 0,
      bossesStaggered: 0,
      ordersCompleted: 0,
    },
    settings: {
      theme: 'light',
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
// ECONOMY & COMBAT FORMULAS
// =========================================================================

export function getMilestoneMultiplier(level: number): number {
  let mult = 1;
  for (const m of MILESTONES) {
    if (level >= m.level) mult *= m.mult;
  }
  // Smooth infinite mastery scaling beyond Lv 200 (every +50 levels grants x2.1)
  if (level >= 250) {
    const extraTiers = Math.floor((level - 200) / 50);
    mult *= Math.pow(2.1, extraTiers);
  }
  return mult;
}

export function getNextMilestone(level: number): { target: number; mult: number; prev: number } {
  let prev = 0;
  for (const m of MILESTONES) {
    if (level < m.level) return { target: m.level, mult: m.mult, prev };
    prev = m.level;
  }
  const nextTarget = Math.floor(level / 50 + 1) * 50;
  return { target: nextTarget, mult: 2.1, prev: nextTarget - 50 };
}

export function getUpgradeCost(id: UpgradeId, level: number): number {
  const def = UPGRADE_DEFS.find((u) => u.id === id)!;
  return Math.floor(def.baseCost * Math.pow(def.growth, level));
}

export function getBulkUpgradeCost(id: UpgradeId, currentLevel: number, count: number): number {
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

export function getFortressTier(wallLevel: number): 1 | 2 | 3 | 4 {
  if (wallLevel >= 80) return 4;
  if (wallLevel >= 40) return 3;
  if (wallLevel >= 15) return 2;
  return 1;
}

export function getMaxWallHp(state: SaveState): number {
  const lv = state.upgrades.wall;
  // Exponential masonry reinforcement matching Enemy DPS scaling smoothly from W1 to W150+!
  const base = (88 + lv * 26) * Math.pow(1.062, Math.max(0, lv - 1)) * getMilestoneMultiplier(lv);
  const charterMult = Math.pow(1.24, state.charters.royal_masonry);
  const guardBonus = 1 + state.upgrades.royal_guard * 0.05;
  return Math.round(base * charterMult * guardBonus);
}

export function getWallDamageReduction(state: SaveState): number {
  const portcullis = state.researchLevels.reinforced_portcullis * 0.045;
  const charter = state.charters.siege_fortitude * 0.035;
  const knights = state.upgrades.knights > 0 ? 0.12 : 0;
  const pikemen = state.upgrades.pikemen > 0 ? 0.07 : 0;
  return Math.min(0.72, portcullis + charter + knights + pikemen);
}

export function getWallRegenPerSec(state: SaveState): number {
  const maxHp = getMaxWallHp(state);
  const baseRegen = maxHp * 0.003;
  const masonPct = state.researchLevels.master_masons * 0.01;
  return baseRegen + maxHp * masonPct;
}

export function getGlobalDpsMult(state: SaveState): number {
  const research = 1 + state.researchLevels.siege_engineering * 0.25;
  // Compounding Charter of Valor so each Prestige unlocks the next Province tier cleanly!
  const charter = Math.pow(1.25, state.charters.garrison_might);
  const smith = 1 + state.upgrades.blacksmith * 0.12;
  return research * charter * smith;
}

export function getCritChance(state: SaveState): number {
  return Math.min(0.65, 0.08 + state.researchLevels.forged_bolts * 0.02 + state.charters.master_forgers * 0.02);
}

export function getCritMult(state: SaveState): number {
  return 1.8 + state.researchLevels.serrated_broadheads * 0.2 + state.charters.master_forgers * 0.25 + state.upgrades.blacksmith * 0.03;
}

export function getBossDamageMult(state: SaveState): number {
  return Math.pow(1.18, state.charters.boss_slayers);
}

export function getGoldMult(state: SaveState): number {
  const treasLv = state.upgrades.treasury;
  const treasMult = 1 + treasLv * 0.16 * Math.sqrt(getMilestoneMultiplier(treasLv));
  const mintMult = 1 + state.upgrades.royal_mint * 0.3 * Math.sqrt(getMilestoneMultiplier(state.upgrades.royal_mint));
  const charterMult = Math.pow(1.22, state.charters.crown_treasury);
  const cartoMult = 1 + state.researchLevels.royal_cartographers * 0.18;
  const prov = PROVINCE_DEFS[state.provinceIndex] || PROVINCE_DEFS[0];
  return treasMult * mintMult * charterMult * cartoMult * prov.goldMult;
}

export function getIronMult(state: SaveState): number {
  const treasBonus = 1 + state.upgrades.treasury * 0.04 + state.upgrades.blacksmith * 0.03;
  const charterMult = 1 + state.charters.iron_foundry * 0.35;
  const cartoMult = 1 + state.researchLevels.royal_cartographers * 0.18;
  const prov = PROVINCE_DEFS[state.provinceIndex] || PROVINCE_DEFS[0];
  return treasBonus * charterMult * cartoMult * prov.ironMult;
}

export function getPassiveGoldPerSec(state: SaveState): number {
  // Always proportional to current wave kill economy — healthy at Wave 1 AND Wave 120!
  const waveUnitGold = getWaveEnemyGold(state.wave, state, 1.0);
  const treasScale = 0.16 + Math.min(0.35, state.upgrades.treasury * 0.008 + state.upgrades.royal_mint * 0.015);
  return Math.max(0.8, waveUnitGold * treasScale);
}

export function getPrestigeStartingGold(state: SaveState, targetProvIdx: number): number {
  const prov = PROVINCE_DEFS[targetProvIdx] || PROVINCE_DEFS[0];
  const charterBonus = 1 + state.charters.imperial_charter * 0.5 + state.charters.crown_treasury * 0.25;
  return Math.round(45 * prov.goldMult * charterBonus);
}

export function getWeaponDamage(id: UpgradeId, state: SaveState): number {
  const lv = state.upgrades[id];
  if (lv <= 0) return 0;
  // Smooth compound weapon forging curve (1.063^lv) + milestone spikes prevents any late-game brick wall!
  const expScale = Math.pow(1.063, Math.max(0, lv - 1));
  const ms = getMilestoneMultiplier(lv);
  const global = getGlobalDpsMult(state);
  const ranged = 1 + state.researchLevels.forged_bolts * 0.22;
  const aoe = 1 + state.researchLevels.alchemical_pitch * 0.28;

  switch (id) {
    case 'archers':
      return (6 + lv * 2.2) * expScale * ms * global * ranged;
    case 'knights':
      return (12 + lv * 4.8) * expScale * ms * global;
    case 'ballista':
      return (24 + lv * 9.5) * expScale * ms * global * ranged;
    case 'pikemen':
      return (19 + lv * 7.8) * expScale * ms * global;
    case 'trebuchet':
      return (52 + lv * 21) * expScale * ms * global * aoe;
    case 'boiling_oil':
      return (84 + lv * 34) * expScale * ms * global * aoe;
    case 'fire_archers':
      return (70 + lv * 28) * expScale * ms * global * ranged * aoe;
    case 'mangonel':
      return (110 + lv * 45) * expScale * ms * global * aoe;
    case 'siege_mortar':
      return (250 + lv * 105) * expScale * ms * global * aoe;
    case 'royal_guard':
      return (200 + lv * 82) * expScale * ms * global;
    default:
      return 0;
  }
}

export function getTotalGarrisonDps(state: SaveState): number {
  const arrows = 1 + Math.min(3, Math.floor(state.upgrades.archers / 15)) + state.researchLevels.extra_watchtowers;
  const swift = 1 + state.charters.swift_volleys * 0.08 + state.researchLevels.composite_longbows * 0.1;
  const heavySpd = 1 + state.researchLevels.counterweight_pulleys * 0.12;

  const archerDps = getWeaponDamage('archers', state) * (0.9 + arrows * 0.22) * swift;
  const knightDps = getWeaponDamage('knights', state) * 0.85;
  const pikeDps = getWeaponDamage('pikemen', state) * 0.82;
  const ballistaDps = getWeaponDamage('ballista', state) * 0.62 * swift;
  const trebuchetDps = getWeaponDamage('trebuchet', state) * 0.44 * heavySpd;
  const oilDps = getWeaponDamage('boiling_oil', state) * 0.36;
  const fireDps = getWeaponDamage('fire_archers', state) * 0.7 * swift;
  const mangonelDps = getWeaponDamage('mangonel', state) * 0.52 * heavySpd;
  const mortarDps = getWeaponDamage('siege_mortar', state) * 0.36 * heavySpd;
  const guardDps = getWeaponDamage('royal_guard', state) * 0.92;

  return archerDps + knightDps + pikeDps + ballistaDps + trebuchetDps + oilDps + fireDps + mangonelDps + mortarDps + guardDps;
}

export function getWaveEnemyHp(wave: number, provinceIndex: number, typeMult = 1): number {
  const prov = PROVINCE_DEFS[provinceIndex] || PROVINCE_DEFS[0];
  return Math.round(38 * Math.pow(1.176, wave - 1) * prov.difficultyMult * typeMult);
}

export function getWaveEnemyDps(wave: number, provinceIndex: number, typeMult = 1): number {
  const prov = PROVINCE_DEFS[provinceIndex] || PROVINCE_DEFS[0];
  return Math.max(3, Math.round(4.4 * Math.pow(1.138, wave - 1) * prov.difficultyMult * typeMult));
}

export function getWaveEnemyGold(wave: number, state: SaveState, typeMult = 1): number {
  const base = 5.8 * Math.pow(1.148, wave - 1) * typeMult;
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
  const imperialBonus = 1 + state.charters.imperial_charter * 0.15;
  const raw = Math.pow(state.wave / 10, 1.48) * (1.2 + state.provinceIndex * 0.85) * imperialBonus;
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
