import { audio } from '../game/audio';
import {
  getBossDamageMult,
  getCritChance,
  getCritMult,
  getFortressTier,
  getIronMult,
  getMaxWallHp,
  getWallDamageReduction,
  getWallRegenPerSec,
  getWaveEnemyDps,
  getWaveEnemyGold,
  getWaveEnemyHp,
  getWeaponDamage,
  PROVINCE_DEFS,
} from '../game/config';
import { formatNum } from '../game/format';
import { SaveState, TacticalId } from '../game/types';
import { LoadedAssets } from './assetLoader';

export type EnemyKind = 'footman' | 'shield' | 'ram' | 'boss_war_ram' | 'boss_siege_tower' | 'boss_war_catapult';

interface EnemyEntity {
  active: boolean;
  kind: EnemyKind;
  isBoss: boolean;
  lane: number; // 0 = top road, 1 = mid road, 2 = bottom road
  x: number;
  y: number;
  laneY: number;
  hp: number;
  maxHp: number;
  dps: number;
  speed: number;
  range: number;
  width: number;
  height: number;
  animTime: number;
  attackTimer: number;
  attackInterval: number;
  hitFlash: number;
  knockbackVx: number;
  goldValue: number;
  ironChance: number;
  state: 'march' | 'attack';
  // Tactical status effects & Boss mechanics
  burnTimer: number;
  burnDps: number;
  weakenTimer: number; // Boiling Oil / Deluge: -25% to -35% enemy DPS
  slowTimer: number; // Trebuchet stagger slow
  bossWindupTimer: number; // > 0 when Ironclad War Ram is charging a heavy blow!
  bossSpecialCd: number;
  staggerTimer: number; // > 0 when staggered: immobilized & takes 2x damage!
}

interface AllyKnight {
  active: boolean;
  elite: boolean;
  lane: number;
  x: number;
  y: number;
  homeX: number;
  animTime: number;
  attackTimer: number;
  chargeBoost: number;
}

interface Projectile {
  active: boolean;
  kind: 'arrow' | 'fire_arrow' | 'bolt' | 'boulder' | 'stone_cluster' | 'bombard' | 'enemy_boulder';
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  damage: number;
  isCrit: boolean;
  pierce: number;
  splashRadius: number;
  rot: number;
  trail: Array<{ x: number; y: number }>;
  hitIds: Set<number>;
}

interface StuckArrow {
  active: boolean;
  x: number;
  y: number;
  rot: number;
  life: number;
  maxLife: number;
  flaming: boolean;
}

interface Particle {
  active: boolean;
  kind: 'spark' | 'wood' | 'smoke' | 'fire' | 'dust' | 'oil' | 'shockwave' | 'coin';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  startX?: number;
  startY?: number;
  ctrlX?: number;
  ctrlY?: number;
}

interface FloatingText {
  active: boolean;
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface SupplyCart {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  bobPhase: number;
  goldReward: number;
  ironReward: number;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
}

interface Bird {
  x: number;
  y: number;
  speed: number;
  flapPhase: number;
  scale: number;
}

export interface BattleCallbacks {
  onKill: (enemyKind: EnemyKind, isBoss: boolean, gold: number, iron: number) => void;
  onWaveClear: (clearedWave: number, wasBoss: boolean) => void;
  onWallDestroyed: (wave: number, wasBoss: boolean) => void;
  onSupplyCartClaimed: (gold: number, iron: number) => void;
  onBossSpawn: (bossName: string, bossKind: EnemyKind) => void;
  onChronicleEncounter: (chronicleId: string) => void;
  onBoulderIntercepted: (goldBonus: number) => void;
  onBossStaggered: () => void;
}

export interface WaveSnapshot {
  wave: number;
  spawned: number;
  totalInWave: number;
  remaining: number;
  isBossWave: boolean;
  bossName: string | null;
  bossHpPct: number;
  bossAlert: string | null;
  supplyCartActive: boolean;
  rallyPct: number;
  rallyActiveSec: number;
}

export class SiegeBattleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private assets: LoadedAssets;
  private state: SaveState;
  private cb: BattleCallbacks;

  private width = 390;
  private height = 420;
  private dpr = 1;

  private wallX = 122;
  private roadYMin = 295;
  private roadYMax = 355;

  // Wave state
  private waveTotal = 8;
  private waveSpawned = 0;
  private waveKills = 0;
  private spawnTimer = 0.4;
  private waveTransitionTimer = 0;
  private isBossWave = false;
  private activeBossName: string | null = null;

  // Defense fire timers
  private archerTimer = 0.35;
  private archerAnimTime = 0;
  private ballistaTimer = 1.1;
  private ballistaRecoil = 0;
  private pikeTimer = 1.0;
  private trebuchetTimer = 2.0;
  private trebuchetRecoil = 0;
  private oilTimer = 3.0;
  private oilPourAnim = 0;
  private fireArcherTimer = 1.4;
  private mangonelTimer = 2.2;
  private mortarTimer = 3.2;

  // Supply cart
  private supplyTimer = 16;
  private supplyCart: SupplyCart = { active: false, x: 0, y: 0, vx: -36, bobPhase: 0, goldReward: 0, ironReward: 0 };

  // Garrison Sunlit Rally Meter (0..100)
  private rallyMeter = 0;
  private rallyActiveSec = 0;

  // Environment & juice
  private time = 0;
  private hitStopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private wallHitFlash = 0;
  private bannerPhase = 0;
  private regrowFlash = 0;
  private evolutionFlash = 0;
  private clouds: Cloud[] = [];
  private birds: Bird[] = [];

  // Pools
  private enemies: EnemyEntity[] = [];
  private knights: AllyKnight[] = [];
  private projectiles: Projectile[] = [];
  private stuckArrows: StuckArrow[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private enemyIdCounter = 0;
  private enemyIdMap = new WeakMap<EnemyEntity, number>();

  constructor(canvas: HTMLCanvasElement, assets: LoadedAssets, state: SaveState, cb: BattleCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D unavailable');
    this.ctx = ctx;
    this.assets = assets;
    this.state = state;
    this.cb = cb;

    this.initPools();
    this.initSkyLife();
    this.resize();
    this.setupWave(state.wave);
  }

  public syncStateRef(state: SaveState): void {
    this.state = state;
  }

  private initPools(): void {
    for (let i = 0; i < 48; i++) {
      this.enemies.push({
        active: false,
        kind: 'footman',
        isBoss: false,
        lane: 1,
        x: 0,
        y: 0,
        laneY: 0,
        hp: 10,
        maxHp: 10,
        dps: 2,
        speed: 35,
        range: 20,
        width: 56,
        height: 56,
        animTime: 0,
        attackTimer: 0,
        attackInterval: 1.1,
        hitFlash: 0,
        knockbackVx: 0,
        goldValue: 5,
        ironChance: 0.25,
        state: 'march',
        burnTimer: 0,
        burnDps: 0,
        weakenTimer: 0,
        slowTimer: 0,
        bossWindupTimer: 0,
        bossSpecialCd: 5,
        staggerTimer: 0,
      });
    }
    for (let i = 0; i < 5; i++) {
      this.knights.push({
        active: false,
        elite: false,
        lane: i % 3,
        x: 132,
        y: 320,
        homeX: 132 + i * 16,
        animTime: i * 0.3,
        attackTimer: 0.4 + i * 0.2,
        chargeBoost: 0,
      });
    }
    for (let i = 0; i < 120; i++) {
      this.projectiles.push({
        active: false,
        kind: 'arrow',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        gravity: 340,
        damage: 5,
        isCrit: false,
        pierce: 1,
        splashRadius: 0,
        rot: 0,
        trail: [],
        hitIds: new Set(),
      });
    }
    for (let i = 0; i < 30; i++) {
      this.stuckArrows.push({ active: false, x: 0, y: 0, rot: 0, life: 0, maxLife: 3.5, flaming: false });
    }
    for (let i = 0; i < 190; i++) {
      this.particles.push({
        active: false,
        kind: 'spark',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#fff',
        life: 0,
        maxLife: 0.5,
        rot: 0,
        vrot: 0,
      });
    }
    for (let i = 0; i < 55; i++) {
      this.texts.push({
        active: false,
        text: '',
        x: 0,
        y: 0,
        vy: -32,
        color: '#fff',
        scale: 1,
        life: 0,
        maxLife: 0.85,
      });
    }
  }

  private initSkyLife(): void {
    this.clouds = [
      { x: 40, y: 52, w: 96, h: 28, speed: 6.5, alpha: 0.34 },
      { x: 210, y: 36, w: 120, h: 34, speed: 4.5, alpha: 0.28 },
      { x: 350, y: 68, w: 84, h: 24, speed: 8.0, alpha: 0.26 },
    ];
    this.birds = [
      { x: 90, y: 88, speed: 24, flapPhase: 0.2, scale: 1.0 },
      { x: 112, y: 98, speed: 22, flapPhase: 1.4, scale: 0.85 },
      { x: 280, y: 74, speed: 19, flapPhase: 2.6, scale: 0.75 },
    ];
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect?.width || window.innerWidth));
    const h = Math.max(240, Math.floor(rect?.height || window.innerHeight * 0.54));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.wallX = Math.round(w * 0.35);
    this.roadYMin = Math.round(h * 0.76);
    this.roadYMax = Math.round(h * 0.835);
  }

  public setupWave(wave: number): void {
    for (const e of this.enemies) e.active = false;
    for (const p of this.projectiles) p.active = false;

    this.isBossWave = wave % 10 === 0;
    this.waveTotal = this.isBossWave ? 6 : Math.min(18, 6 + Math.floor(wave * 0.45));
    this.waveSpawned = 0;
    this.waveKills = 0;
    this.spawnTimer = 0.45;
    this.waveTransitionTimer = 0;
    this.activeBossName = null;

    if (this.isBossWave) {
      this.spawnBossForWave(wave);
    }
  }

  private spawnBossForWave(wave: number): void {
    const cycle = Math.floor((wave / 10 - 1) % 3);
    const kind: EnemyKind = cycle === 0 ? 'boss_war_ram' : cycle === 1 ? 'boss_siege_tower' : 'boss_war_catapult';
    const name =
      kind === 'boss_war_ram'
        ? 'IRONCLAD WAR RAM'
        : kind === 'boss_siege_tower'
        ? 'TOWERING SIEGE BELFRY'
        : 'WARLORD HEAVY CATAPULT';
    const hpMult = kind === 'boss_war_ram' ? 16.0 : kind === 'boss_siege_tower' ? 20.0 : 24.0;
    const dmgMult = kind === 'boss_war_ram' ? 2.9 : kind === 'boss_siege_tower' ? 3.3 : 3.7;

    this.activeBossName = name;
    this.spawnEnemy(kind, hpMult, dmgMult, true);
    this.waveSpawned++;
    audio.playBossHorn();
    setTimeout(() => audio.playBossVO(kind), 700);
    this.addShake(0.45, 5);
    this.cb.onBossSpawn(name, kind);
  }

  private spawnEnemy(kind: EnemyKind, hpMult = 1, dmgMult = 1, isBoss = false, spawnXOverride?: number): void {
    const slot = this.enemies.find((e) => !e.active);
    if (!slot) return;

    const w = this.state.wave;
    const prov = this.state.provinceIndex;
    // Choose the least-crowded of the 3 road lanes (Rams & Bosses hold center siege road)
    let chosenLane = 1;
    if (!isBoss && kind !== 'ram') {
      const counts = [0, 0, 0];
      for (const other of this.enemies) {
        if (other.active && !other.isBoss && other.kind !== 'ram') counts[other.lane]++;
      }
      const minC = Math.min(counts[0], counts[1], counts[2]);
      const candidates = [0, 1, 2].filter((l) => counts[l] === minC);
      chosenLane = candidates[Math.floor(Math.random() * candidates.length)];
    }
    const laneCoords = [
      this.roadYMin,
      (this.roadYMin + this.roadYMax) * 0.5,
      this.roadYMax,
    ];
    const laneY = laneCoords[chosenLane];

    let speed = 38;
    let range = 10;
    let ew = 54;
    let eh = 54;
    let attackInterval = 1.15;
    let goldMult = 1;
    let ironChance = 0.25;

    if (kind === 'shield') {
      hpMult *= 2.1;
      dmgMult *= 1.15;
      speed = 28;
      ew = 48;
      eh = 48;
      goldMult = 1.65;
      ironChance = 0.45;
      this.cb.onChronicleEncounter('enemy_shield');
    } else if (kind === 'ram') {
      hpMult *= 3.4;
      dmgMult *= 2.0;
      speed = 22;
      ew = 106;
      eh = 74;
      range = 10;
      attackInterval = 1.65;
      goldMult = 2.6;
      ironChance = 0.85;
      this.cb.onChronicleEncounter('enemy_ram');
    } else if (kind === 'boss_war_ram') {
      speed = 16;
      ew = 128;
      eh = 102;
      range = 12;
      attackInterval = 1.9;
      goldMult = 9.0;
      ironChance = 1.0;
    } else if (kind === 'boss_siege_tower') {
      speed = 13;
      ew = 116;
      eh = 138;
      range = 12;
      attackInterval = 1.75;
      goldMult = 11.0;
      ironChance = 1.0;
    } else if (kind === 'boss_war_catapult') {
      speed = 15;
      ew = 126;
      eh = 108;
      range = Math.round(this.width * 0.34);
      attackInterval = 2.5;
      goldMult = 13.0;
      ironChance = 1.0;
    } else {
      this.cb.onChronicleEncounter('enemy_footman');
    }

    const hp = getWaveEnemyHp(w, prov, hpMult);
    slot.active = true;
    slot.kind = kind;
    slot.isBoss = isBoss;
    slot.lane = chosenLane;
    // Stagger spawn X behind any other enemy already entering this or adjacent lane so spawns never clip!
    let startX = spawnXOverride ?? this.width + ew * 0.5 + 8;
    for (const other of this.enemies) {
      if (other !== slot && other.active) {
        const sameLane = other.lane === chosenLane;
        const minSpawnGap = sameLane ? Math.max(46, (other.width + ew) * 0.5) : (other.width + ew) * 0.28;
        if (other.x > startX - minSpawnGap) {
          startX = Math.max(startX, other.x + minSpawnGap);
        }
      }
    }
    slot.x = startX;
    slot.y = laneY;
    slot.laneY = laneY;
    slot.hp = hp;
    slot.maxHp = hp;
    slot.dps = getWaveEnemyDps(w, prov, dmgMult);
    slot.speed = speed * (0.94 + Math.random() * 0.14);
    slot.range = range;
    slot.width = ew;
    slot.height = eh;
    slot.animTime = Math.random() * 2;
    slot.attackTimer = 0.5;
    slot.attackInterval = attackInterval;
    slot.hitFlash = 0;
    slot.knockbackVx = 0;
    slot.goldValue = getWaveEnemyGold(w, this.state, goldMult);
    slot.ironChance = ironChance;
    slot.state = 'march';
    slot.burnTimer = 0;
    slot.burnDps = 0;
    slot.weakenTimer = 0;
    slot.slowTimer = 0;
    slot.bossWindupTimer = 0;
    slot.bossSpecialCd = 4.5;
    slot.staggerTimer = 0;
    this.enemyIdMap.set(slot, ++this.enemyIdCounter);
  }

  public addRallyCharge(amount: number): void {
    if (this.rallyActiveSec > 0) return;
    const bonus = 1 + this.state.researchLevels.siege_logistics * 0.2;
    this.rallyMeter = Math.min(100, this.rallyMeter + amount * bonus);
    if (this.rallyMeter >= 100) {
      this.activateSunlitRally();
    }
  }

  public activateSunlitRally(durationOverride?: number): void {
    const dur = durationOverride ?? 12 + this.state.researchLevels.siege_logistics * 2;
    this.rallyMeter = 0;
    this.rallyActiveSec = Math.max(this.rallyActiveSec, dur);
    audio.playBossHorn();
    setTimeout(() => audio.playRallyVO(), 420);
    this.addFloatText('SUNLIT RALLY! +50% SPD & 2x GOLD', this.width * 0.5, this.height * 0.30, '#ffe066', 1.32);
    this.addShake(0.25, 3);
  }

  public triggerEvolutionCelebration(tierName: string): void {
    this.evolutionFlash = 1.0;
    this.addShake(0.4, 5);
    audio.playUpgrade();
    for (let i = 0; i < 24; i++) {
      this.spawnParticle('dust', this.wallX - 40 + (Math.random() - 0.5) * 90, this.roadYMax - Math.random() * 110, (Math.random() - 0.5) * 75, -35 - Math.random() * 65, 6 + Math.random() * 5, i % 2 === 0 ? '#f6d880' : '#e0d2b6', 0.85);
    }
    this.addFloatText(`EVOLVED: ${tierName.toUpperCase()}!`, this.width * 0.5, this.height * 0.28, '#ffe066', 1.35);
  }

  private tryStaggerWindupBoss(): boolean {
    let staggered = false;
    for (const e of this.enemies) {
      if (e.active && e.isBoss && e.bossWindupTimer > 0) {
        e.bossWindupTimer = 0;
        e.staggerTimer = 4.5;
        e.knockbackVx = 42;
        staggered = true;
        this.addFloatText('BOSS STAGGERED! 2x DMG!', e.x, e.y - e.height - 14, '#7ef7a8', 1.35);
        this.cb.onBossStaggered();
      }
    }
    return staggered;
  }

  public triggerTactical(id: TacticalId): void {
    const critChance = getCritChance(this.state);
    const critMult = getCritMult(this.state);
    const trebOrigin = this.getTrebuchetLaunchPos();
    audio.playTacticalVO(id);

    if (id === 'arrow_storm') {
      const dmg = Math.max(18, getWeaponDamage('archers', this.state) * 2.3);
      for (let i = 0; i < 26; i++) {
        const startX = this.wallX - 28 + (Math.random() - 0.5) * 32;
        const startY = this.roadYMax - 95 - Math.random() * 35;
        const targetX = this.wallX + 36 + Math.random() * (this.width - this.wallX - 46);
        const targetY = this.roadYMin + Math.random() * (this.roadYMax - this.roadYMin);
        const isCrit = Math.random() < critChance + 0.18;
        this.launchArcProjectile('arrow', startX, startY, targetX, targetY, 0.52 + Math.random() * 0.42, isCrit ? dmg * critMult : dmg, isCrit, 1, 0);
      }
      audio.playArrow();
      this.addFloatText('ARROW STORM!', this.width * 0.52, this.height * 0.34, '#ffec99', 1.35);
      this.addShake(0.25, 3);
    } else if (id === 'trebuchet_barrage') {
      this.tryStaggerWindupBoss();
      const baseDmg = Math.max(getWeaponDamage('trebuchet', this.state), getWeaponDamage('archers', this.state) * 4.6);
      const dmg = baseDmg * 2.9;
      for (let i = 0; i < 5; i++) {
        const targetX = this.wallX + 72 + i * ((this.width - this.wallX - 105) / 4.5);
        const targetY = (this.roadYMin + this.roadYMax) * 0.5 + (Math.random() - 0.5) * 24;
        this.launchArcProjectile('boulder', trebOrigin.x, trebOrigin.y, targetX, targetY, 0.72 + i * 0.14, dmg, true, 1, 90);
      }
      this.trebuchetRecoil = 1.0;
      audio.playBoulderImpact();
      this.addFloatText('TREBUCHET BARRAGE!', this.width * 0.52, this.height * 0.32, '#ffb347', 1.35);
      this.addShake(0.45, 6);
    } else if (id === 'knight_charge') {
      this.tryStaggerWindupBoss();
      const dmg = Math.max(getWeaponDamage('knights', this.state) * 3.4, getWeaponDamage('archers', this.state) * 3.8);
      for (const e of this.enemies) {
        if (!e.active) continue;
        this.damageEnemy(e, dmg, true);
        e.knockbackVx = e.isBoss ? 56 : 150;
      }
      for (const k of this.knights) {
        if (k.active) k.chargeBoost = 2.8;
      }
      const maxHp = getMaxWallHp(this.state);
      this.state.wallHp = Math.min(maxHp, this.state.wallHp + maxHp * 0.18);
      this.regrowFlash = 0.65;
      audio.playSteelClash();
      this.addFloatText('KNIGHT CHARGE! +18% WALL', this.width * 0.48, this.height * 0.34, '#88e5ff', 1.25);
      this.addShake(0.3, 4);
    } else if (id === 'boiling_deluge') {
      const dmg = Math.max(getWeaponDamage('boiling_oil', this.state) * 2.4, getWeaponDamage('archers', this.state) * 3.6);
      for (const e of this.enemies) {
        if (!e.active) continue;
        this.damageEnemy(e, dmg, false);
        e.weakenTimer = Math.max(e.weakenTimer, 6.0);
        e.slowTimer = Math.max(e.slowTimer, 4.0);
      }
      this.oilPourAnim = 1.2;
      audio.playOilSizzle();
      for (let i = 0; i < 28; i++) {
        this.spawnParticle('oil', this.wallX + 12 + Math.random() * 140, this.roadYMin + Math.random() * 48, (Math.random() - 0.5) * 50, -35 - Math.random() * 60, 5 + Math.random() * 4, i % 2 === 0 ? '#ff9922' : '#4a2b10', 0.72);
      }
      this.addFloatText('BOILING DELUGE! -35% ENEMY DMG', this.width * 0.52, this.height * 0.34, '#ffae42', 1.22);
    } else if (id === 'steel_volley') {
      const dmg = Math.max(getWeaponDamage('ballista', this.state) * 2.6, getWeaponDamage('archers', this.state) * 4.0);
      for (let i = 0; i < 8; i++) {
        const sy = this.roadYMin - 44 + (i % 4) * 14;
        const ty = this.roadYMin + (i % 4) * 15;
        this.launchLinearBolt(this.wallX - 18, sy, this.width, ty, dmg, true, 5);
      }
      this.ballistaRecoil = 1.0;
      audio.playBallista();
      this.addFloatText('STEEL BALLISTA LINE!', this.width * 0.52, this.height * 0.34, '#d0ebff', 1.3);
      this.addShake(0.25, 3.5);
    } else if (id === 'war_horn_rally') {
      this.activateSunlitRally(10 + this.state.researchLevels.siege_logistics * 2);
    }
    this.addRallyCharge(14);
  }

  public triggerWallRepairBurst(): void {
    const maxHp = getMaxWallHp(this.state);
    this.state.wallHp = maxHp;
    this.regrowFlash = 0.9;
    this.addFloatText('WALL FULLY REPAIRED!', this.wallX + 20, this.roadYMin - 85, '#7ef7a8', 1.3);
    audio.playUpgrade();
  }

  public handlePointerTap(clientX: number, clientY: number): boolean {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // 1. Tap incoming enemy Catapult Boulder in mid-air to intercept it!
    for (const p of this.projectiles) {
      if (p.active && p.kind === 'enemy_boulder') {
        if (Math.hypot(p.x - x, p.y - y) < 38) {
          p.active = false;
          this.spawnExplosion(p.x, p.y, false);
          audio.playSteelClash();
          const goldBonus = getWaveEnemyGold(this.state.wave, this.state, 3.0);
          this.spawnCoinBurst(p.x, p.y, 6);
          this.addFloatText(`INTERCEPTED! +${formatNum(goldBonus)}g`, p.x, p.y - 16, '#8ce99a', 1.22);
          this.addRallyCharge(22);
          this.cb.onBoulderIntercepted(goldBonus);
          return true;
        }
      }
    }

    // 2. Check Supply Cart hit
    if (this.supplyCart.active) {
      const dx = x - this.supplyCart.x;
      const dy = y - (this.supplyCart.y - 26);
      if (Math.abs(dx) < 62 && Math.abs(dy) < 48) {
        const g = this.supplyCart.goldReward;
        const ir = this.supplyCart.ironReward;
        this.supplyCart.active = false;
        this.spawnCoinBurst(this.supplyCart.x, this.supplyCart.y - 26, 9);
        this.addFloatText(`+${formatNum(g)}g  +${ir} Iron`, this.supplyCart.x, this.supplyCart.y - 52, '#ffe066', 1.25);
        audio.playCoin();
        this.addRallyCharge(25);
        this.cb.onSupplyCartClaimed(g, ir);
        return true;
      }
    }

    // 3. Tap battlefield to loose manual focus arrow from Watchtower & charge Rally Meter!
    if (x > this.wallX - 15) {
      const dmg = Math.max(4, getWeaponDamage('archers', this.state) * 0.7);
      const tower = this.getFortressGeometry().archers[0];
      const startX = tower.x + 8;
      const startY = tower.y - tower.sz * 0.52;
      this.launchArcProjectile('arrow', startX, startY, x, Math.max(this.roadYMin - 20, Math.min(this.roadYMax + 10, y)), 0.4, dmg, Math.random() < getCritChance(this.state), 1, 0);
      audio.playArrow();
      this.addRallyCharge(4.5);
      return true;
    }
    return false;
  }

  public update(rawDt: number): void {
    // Micro hit-stop for heavy boss boulder crits
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      return;
    }

    const dt = Math.min(0.05, rawDt) * this.state.speedMult;
    this.time += dt;
    this.bannerPhase += dt * 4.8;
    if (this.rallyActiveSec > 0) this.rallyActiveSec = Math.max(0, this.rallyActiveSec - rawDt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
    if (this.wallHitFlash > 0) this.wallHitFlash = Math.max(0, this.wallHitFlash - rawDt * 3.5);
    if (this.regrowFlash > 0) this.regrowFlash = Math.max(0, this.regrowFlash - rawDt * 2.0);
    if (this.evolutionFlash > 0) this.evolutionFlash = Math.max(0, this.evolutionFlash - rawDt * 1.4);
    if (this.ballistaRecoil > 0) this.ballistaRecoil = Math.max(0, this.ballistaRecoil - dt * 3.2);
    if (this.trebuchetRecoil > 0) this.trebuchetRecoil = Math.max(0, this.trebuchetRecoil - dt * 1.9);
    if (this.oilPourAnim > 0) this.oilPourAnim = Math.max(0, this.oilPourAnim - dt * 1.6);

    for (const c of this.clouds) {
      c.x += c.speed * rawDt;
      if (c.x - c.w > this.width + 20) c.x = -c.w - 10;
    }
    for (const b of this.birds) {
      b.x += b.speed * rawDt;
      b.flapPhase += rawDt * 7.5;
      if (b.x > this.width + 30) {
        b.x = -25;
        b.y = 60 + Math.random() * 70;
      }
    }

    // Progressive masonry damage smoke when wall < 55%
    const maxWall = getMaxWallHp(this.state);
    if (this.state.wallHp < maxWall * 0.55 && Math.random() < dt * 2.8) {
      this.spawnParticle('smoke', this.wallX - 18 - Math.random() * 48, this.roadYMax - 35 - Math.random() * 45, -8 + Math.random() * 16, -24 - Math.random() * 18, 5 + Math.random() * 4, 'rgba(72, 66, 60, 0.55)', 1.1);
    }

    // Wall regeneration
    if (this.state.wallHp > 0 && this.state.wallHp < maxWall) {
      this.state.wallHp = Math.min(maxWall, this.state.wallHp + getWallRegenPerSec(this.state) * dt);
    }

    this.updateSpawner(dt);
    this.updateSupplyCart(dt);
    this.updateDefenses(dt);
    this.updateKnights(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateStuckArrows(rawDt);
    this.updateParticles(dt);
    this.updateTexts(rawDt);
  }

  private updateSpawner(dt: number): void {
    if (this.waveTransitionTimer > 0) {
      this.waveTransitionTimer -= dt;
      if (this.waveTransitionTimer <= 0) {
        this.setupWave(this.state.wave);
      }
      return;
    }

    if (this.waveSpawned < this.waveTotal) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const w = this.state.wave;
        const r = Math.random();
        let kind: EnemyKind = 'footman';
        if (w >= 6 && r < 0.18) {
          kind = 'ram';
        } else if (w >= 3 && r < 0.48) {
          kind = 'shield';
        }
        this.spawnEnemy(kind);
        this.waveSpawned++;
        this.spawnTimer = Math.max(0.55, 1.55 - Math.min(0.85, w * 0.025)) * (0.8 + Math.random() * 0.45);
      }
    } else {
      const alive = this.enemies.some((e) => e.active);
      if (!alive) {
        const cleared = this.state.wave;
        const wasBoss = this.isBossWave;
        // Field Chirurgeons / Stonewrights wave-clear heal!
        const healPct = this.state.researchLevels.field_chirurgeons * 0.06;
        if (healPct > 0) {
          const maxHp = getMaxWallHp(this.state);
          this.state.wallHp = Math.min(maxHp, this.state.wallHp + maxHp * healPct);
        }
        this.cb.onWaveClear(cleared, wasBoss);
        this.waveTransitionTimer = 1.05;
        this.addFloatText(
          wasBoss ? `BOSS DEFEATED! WAVE ${cleared} CLEARED!` : `WAVE ${cleared} CLEARED!`,
          this.width * 0.54,
          this.height * 0.36,
          wasBoss ? '#ffe066' : '#a3f7bf',
          wasBoss ? 1.35 : 1.15
        );
      }
    }
  }

  private updateSupplyCart(dt: number): void {
    if (this.supplyCart.active) {
      this.supplyCart.x += this.supplyCart.vx * dt;
      this.supplyCart.bobPhase += dt * 11;
      if (Math.random() < dt * 7) {
        this.spawnParticle('dust', this.supplyCart.x + 28, this.supplyCart.y, 12 + Math.random() * 14, -8 - Math.random() * 10, 3.5, '#d5c199', 0.45);
      }
      if (this.supplyCart.x < this.wallX + 20) {
        const g = Math.round(this.supplyCart.goldReward * 0.5);
        const ir = Math.max(1, Math.round(this.supplyCart.ironReward * 0.5));
        this.supplyCart.active = false;
        this.spawnCoinBurst(this.wallX + 18, this.supplyCart.y - 24, 5);
        this.addFloatText(`CONVOY +${formatNum(g)}g`, this.wallX + 35, this.supplyCart.y - 50, '#ffe066', 1.05);
        this.cb.onSupplyCartClaimed(g, ir);
      }
    } else {
      this.supplyTimer -= dt;
      if (this.supplyTimer <= 0) {
        const escortMult = 1 + this.state.researchLevels.supply_escorts * 0.3 + this.state.upgrades.royal_mint * 0.25;
        const baseGold = getWaveEnemyGold(this.state.wave, this.state, 6.8) * escortMult;
        const baseIron = Math.max(2, Math.round((2 + this.state.wave * 0.35) * getIronMult(this.state) * escortMult));
        this.supplyCart.active = true;
        this.supplyCart.x = this.width + 64;
        this.supplyCart.y = this.roadYMax + 6;
        this.supplyCart.vx = -34;
        this.supplyCart.goldReward = Math.round(baseGold);
        this.supplyCart.ironReward = baseIron;
        this.supplyTimer = Math.max(15, 28 - this.state.researchLevels.supply_escorts * 1.4);
      }
    }
  }

  private findTarget(preferFront = true, minX = 0): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    for (const e of this.enemies) {
      if (!e.active || e.x < minX || e.x > this.width + 18) continue;
      if (!best) best = e;
      else if (preferFront ? e.x < best.x : e.x > best.x) best = e;
    }
    return best;
  }

  /** Exact pixel-verified architectural geometry for every fortress tier (zero wall clipping, archers in towers!). */
  private getFortressGeometry(): {
    tier: number;
    fx: number;
    fy: number;
    fw: number;
    fh: number;
    baseBottom: number;
    archers: Array<{ x: number; y: number; sz: number }>;
    ballista: { x: number; y: number; sz: number };
    oil: { x: number; y: number; sz: number };
    treb: { cx: number; deckY: number; tsz: number; pw: number; ph: number; front: boolean };
    banners: Array<{ x: number; y: number; len: number; color: string; trim: string }>;
  } {
    const tier = getFortressTier(this.state.upgrades.wall);
    const key = tier >= 3 ? 'tier3' : tier === 2 ? 'tier2' : 'tier1';
    const img = this.assets.fortress[key];
    const baseBottom = this.roadYMax + 8;
    const fwRatio = tier >= 3 ? 0.47 : tier === 2 ? 0.45 : 0.44;
    const fw = Math.round(this.width * fwRatio);
    const fh = img ? Math.round((img.height / img.width) * fw) : 185;
    const fx = this.wallX - fw + 24;
    const fy = baseBottom - fh;
    const pt = (u: number, v: number) => ({ x: Math.round(fx + fw * u), y: Math.round(fy + fh * v) });

    const bannerMain = tier === 4 ? '#a61e1e' : '#1f5aa6';
    const bannerTrim = '#f5c84c';

    if (tier === 1) {
      const a0 = pt(0.40, 0.642);
      const a1 = pt(0.56, 0.745);
      const a2 = pt(0.87, 0.755);
      const bal = pt(0.72, 0.735);
      const oil = pt(0.72, 0.790);
      const tr = pt(0.13, 0.695);
      const bn0 = pt(0.34, 0.472);
      return {
        tier, fx, fy, fw, fh, baseBottom,
        archers: [
          { x: a0.x, y: a0.y, sz: 38 },
          { x: a1.x, y: a1.y, sz: 38 },
          { x: a2.x, y: a2.y, sz: 38 },
        ],
        ballista: { x: bal.x, y: bal.y, sz: 34 },
        oil: { x: oil.x, y: oil.y, sz: 24 },
        treb: { cx: tr.x, deckY: tr.y, tsz: 52, pw: 56, ph: 34, front: false },
        banners: [{ x: bn0.x, y: bn0.y, len: 20, color: bannerMain, trim: bannerTrim }],
      };
    }

    if (tier === 2) {
      const a0 = pt(0.43, 0.412);
      const a1 = pt(0.61, 0.652);
      const a2 = pt(0.85, 0.672);
      const bal = pt(0.37, 0.715);
      const oil = pt(0.75, 0.805);
      const tr = pt(0.12, 0.565);
      const bn0 = pt(0.25, 0.390);
      const bn1 = pt(0.76, 0.655);
      return {
        tier, fx, fy, fw, fh, baseBottom,
        archers: [
          { x: a0.x, y: a0.y, sz: 38 },
          { x: a1.x, y: a1.y, sz: 38 },
          { x: a2.x, y: a2.y, sz: 38 },
        ],
        ballista: { x: bal.x, y: bal.y, sz: 34 },
        oil: { x: oil.x, y: oil.y, sz: 24 },
        treb: { cx: tr.x, deckY: tr.y, tsz: 54, pw: 58, ph: 36, front: false },
        banners: [
          { x: bn0.x, y: bn0.y, len: 22, color: bannerMain, trim: bannerTrim },
          { x: bn1.x, y: bn1.y, len: 18, color: bannerMain, trim: bannerTrim },
        ],
      };
    }

    // Tier 3 & Tier 4 Grand / Imperial Citadel
    const a0 = pt(0.59, 0.378);
    const a1 = pt(0.29, 0.298);
    const a2 = pt(0.85, 0.668);
    const bal = pt(0.58, 0.642);
    const oil = pt(0.74, 0.800);
    const tr = pt(0.31, 0.695);
    const bn0 = pt(0.17, 0.280);
    const bn1 = pt(0.48, 0.360);
    const bn2 = pt(0.76, 0.650);
    const banners = [
      { x: bn0.x, y: bn0.y, len: 22, color: bannerMain, trim: bannerTrim },
      { x: bn1.x, y: bn1.y, len: 20, color: tier === 4 ? '#d99b18' : bannerMain, trim: tier === 4 ? '#fff4cc' : bannerTrim },
      { x: bn2.x, y: bn2.y, len: 18, color: bannerMain, trim: bannerTrim },
    ];
    return {
      tier, fx, fy, fw, fh, baseBottom,
      archers: [
        { x: a0.x, y: a0.y, sz: 38 },
        { x: a1.x, y: a1.y, sz: 38 },
        { x: a2.x, y: a2.y, sz: 38 },
      ],
      ballista: { x: bal.x, y: bal.y, sz: 34 },
      oil: { x: oil.x, y: oil.y, sz: 24 },
      treb: { cx: tr.x, deckY: tr.y, tsz: 50, pw: 52, ph: 30, front: true },
      banners,
    };
  }

  private getTrebuchetLaunchPos(): { x: number; y: number } {
    const g = this.getFortressGeometry();
    return { x: Math.max(8, g.treb.cx) + g.treb.tsz * 0.22, y: g.treb.deckY - g.treb.tsz + 14 };
  }

  private updateDefenses(dt: number): void {
    const rallySpd = this.rallyActiveSec > 0 ? 1.5 + this.state.charters.rally_heralds * 0.08 : 1.0;
    const swift = (1 + this.state.charters.swift_volleys * 0.08 + this.state.researchLevels.composite_longbows * 0.1) * rallySpd;
    const heavySpd = (1 + this.state.researchLevels.counterweight_pulleys * 0.12) * rallySpd;
    const critChance = getCritChance(this.state);
    const critMult = getCritMult(this.state);
    const front = this.findTarget(true);

    // 1. Battlement Archers (arrows fire directly from the Watchtower / Tower archers!)
    const geom = this.getFortressGeometry();
    this.archerAnimTime += dt * (front ? 5.8 * rallySpd : 1.5);
    this.archerTimer -= dt * swift;
    if (this.archerTimer <= 0 && front) {
      const arrowCount = 1 + Math.min(3, Math.floor(this.state.upgrades.archers / 15)) + this.state.researchLevels.extra_watchtowers;
      const dmg = getWeaponDamage('archers', this.state);
      const targets = this.enemies.filter((e) => e.active && e.x <= this.width + 20).sort((a, b) => a.x - b.x);
      if (targets.length > 0) {
        const visibleArchers = Math.min(3, 1 + Math.floor(this.state.upgrades.archers / 12));
        for (let i = 0; i < arrowCount; i++) {
          const tgt = targets[i % targets.length];
          const src = geom.archers[i % visibleArchers];
          const sx = src.x + 8;
          const sy = src.y - src.sz * 0.52;
          const tx = tgt.x - tgt.speed * 0.24 + (Math.random() - 0.5) * 14;
          const ty = tgt.y - tgt.height * 0.42;
          const isCrit = Math.random() < critChance;
          this.launchArcProjectile('arrow', sx, sy, tx, ty, 0.46 + i * 0.05, isCrit ? dmg * critMult : dmg, isCrit, 1, 0);
        }
        audio.playArrow();
        this.archerTimer = Math.max(0.45, 0.92 - Math.min(0.32, this.state.upgrades.archers * 0.005));
      }
    }

    // 2. Heavy Ballista (+75% vs Shields & Rams!)
    if (this.state.upgrades.ballista > 0) {
      this.ballistaTimer -= dt * swift;
      if (this.ballistaTimer <= 0 && front) {
        const dmg = getWeaponDamage('ballista', this.state);
        const isCrit = Math.random() < critChance + 0.08;
        const sx = geom.ballista.x + 12;
        const sy = geom.ballista.y - geom.ballista.sz * 0.5;
        this.launchLinearBolt(sx, sy, front.x, front.y - front.height * 0.35, isCrit ? dmg * critMult : dmg, isCrit, 3);
        this.ballistaRecoil = 1.0;
        audio.playBallista();
        this.ballistaTimer = 1.65;
      }
    }

    // 3. Rampart Halberdiers (Gatehouse melee counter)
    if (this.state.upgrades.pikemen > 0) {
      this.pikeTimer -= dt * rallySpd;
      if (this.pikeTimer <= 0) {
        const nearGate = this.enemies.filter((e) => e.active && e.x < this.wallX + 86);
        if (nearGate.length > 0) {
          const dmg = getWeaponDamage('pikemen', this.state);
          const tgt = nearGate[0];
          const isCrit = Math.random() < critChance;
          this.damageEnemy(tgt, isCrit ? dmg * critMult : dmg, isCrit);
          this.spawnParticle('spark', this.wallX + 18, tgt.y - 26, 35, -35, 3.5, '#d0ebff', 0.22);
          this.pikeTimer = 1.05;
        }
      }
    }

    // 4. Grounded Counterweight Trebuchet (with slow stagger on hit!)
    if (this.state.upgrades.trebuchet > 0) {
      this.trebuchetTimer -= dt * heavySpd;
      if (this.trebuchetTimer <= 0 && front) {
        const dmg = getWeaponDamage('trebuchet', this.state);
        const isCrit = Math.random() < critChance;
        const splash = 82 + this.state.researchLevels.alchemical_pitch * 6;
        const midTarget = this.findTarget(false, this.wallX + 55) || front;
        const launch = this.getTrebuchetLaunchPos();
        this.launchArcProjectile('boulder', launch.x, launch.y, midTarget.x - 16, midTarget.y - 12, 0.92, isCrit ? dmg * critMult : dmg, isCrit, 1, splash);
        this.trebuchetRecoil = 1.0;
        this.trebuchetTimer = 2.65;
      }
    }

    // 5. Boiling Oil Cauldron (gate AoE + -25% enemy DPS weaken!)
    if (this.state.upgrades.boiling_oil > 0) {
      this.oilTimer -= dt * rallySpd;
      if (this.oilTimer <= 0) {
        const nearGate = this.enemies.filter((e) => e.active && e.x < this.wallX + 112);
        if (nearGate.length > 0) {
          const dmg = getWeaponDamage('boiling_oil', this.state);
          for (const e of nearGate) {
            this.damageEnemy(e, dmg, false);
            e.weakenTimer = Math.max(e.weakenTimer, 3.2);
          }
          this.oilPourAnim = 1.0;
          audio.playOilSizzle();
          for (let i = 0; i < 18; i++) {
            this.spawnParticle('oil', this.wallX + 10 + Math.random() * 68, this.roadYMin - 18 + Math.random() * 44, (Math.random() - 0.5) * 45, -30 - Math.random() * 55, 5 + Math.random() * 4, i % 2 === 0 ? '#ff9922' : '#4a2b10', 0.65);
          }
          this.oilTimer = 3.1;
        }
      }
    }

    // 6. Fire-Arrow Watchtower (Blazing pitch arrows + Burn DoT!)
    if (this.state.upgrades.fire_archers > 0) {
      this.fireArcherTimer -= dt * swift;
      if (this.fireArcherTimer <= 0 && front) {
        const dmg = getWeaponDamage('fire_archers', this.state);
        const targets = this.enemies.filter((e) => e.active && e.x <= this.width + 20).sort((a, b) => a.x - b.x);
        if (targets.length > 0) {
          for (let i = 0; i < 2; i++) {
            const tgt = targets[i % targets.length];
            const isCrit = Math.random() < critChance;
            const tower = geom.archers[0];
            this.launchArcProjectile('fire_arrow', tower.x + 8, tower.y - tower.sz * 0.54, tgt.x - 10, tgt.y - tgt.height * 0.45, 0.55 + i * 0.08, isCrit ? dmg * critMult : dmg, isCrit, 1, 0);
          }
          audio.playArrow();
          this.fireArcherTimer = 1.45;
        }
      }
    }

    // 7. Courtyard Mangonel (Triple stone cluster!)
    if (this.state.upgrades.mangonel > 0) {
      this.mangonelTimer -= dt * heavySpd;
      if (this.mangonelTimer <= 0 && front) {
        const dmg = getWeaponDamage('mangonel', this.state) * 0.52;
        const launch = this.getTrebuchetLaunchPos();
        for (let i = 0; i < 3; i++) {
          const tx = Math.min(this.width - 28, front.x + (i - 1) * 44);
          this.launchArcProjectile('stone_cluster', launch.x + 12, launch.y + 16, tx, front.y - 8, 0.72 + i * 0.08, dmg, false, 1, 48);
        }
        this.mangonelTimer = 2.4;
      }
    }

    // 8. Heavy Stone Bombard (+80% Boss Breaker!)
    if (this.state.upgrades.siege_mortar > 0) {
      this.mortarTimer -= dt * heavySpd;
      if (this.mortarTimer <= 0 && front) {
        const boss = this.enemies.find((e) => e.active && e.isBoss) || front;
        const dmg = getWeaponDamage('siege_mortar', this.state);
        const isCrit = Math.random() < critChance + 0.12;
        const launch = this.getTrebuchetLaunchPos();
        this.launchArcProjectile('bombard', launch.x + 8, launch.y + 6, boss.x - 8, boss.y - 18, 0.88, isCrit ? dmg * critMult : dmg, isCrit, 1, 74);
        audio.playWallHit();
        this.mortarTimer = 3.2;
      }
    }
  }

  private updateKnights(dt: number): void {
    const lv = this.state.upgrades.knights;
    const guardLv = this.state.upgrades.royal_guard;
    const baseCount = lv <= 0 ? 0 : Math.min(3, 1 + Math.floor(lv / 20));
    const eliteCount = guardLv <= 0 ? 0 : Math.min(2, 1 + Math.floor(guardLv / 25));
    const totalCount = Math.min(this.knights.length, baseCount + eliteCount);
    const baseDmg = getWeaponDamage('knights', this.state);
    const guardDmg = getWeaponDamage('royal_guard', this.state);
    const laneYs = [this.roadYMin, (this.roadYMin + this.roadYMax) * 0.5, this.roadYMax];
    // Knight #1 holds Center Road (lane 1), #2 Upper Road (lane 0), #3 Lower Road (lane 2)
    const knightLaneOrder = [1, 0, 2, 1, 2];
    const wallFaceX = this.wallX + 24;

    for (let i = 0; i < this.knights.length; i++) {
      const k = this.knights[i];
      k.active = i < totalCount;
      if (!k.active) continue;
      k.elite = i >= baseCount;
      k.lane = knightLaneOrder[i % knightLaneOrder.length];

      // Distinct lane Y + staggered diagonal echelon X outside the fortress gate (zero wall or knight overlap!)
      const tierOffset = Math.floor(i / 3) * 34;
      const laneEchelon = k.lane === 2 ? 14 : k.lane === 0 ? 0 : 8;
      k.homeX = wallFaceX + 24 + laneEchelon + tierOffset;
      k.y = laneYs[k.lane];
      if (k.chargeBoost > 0) k.chargeBoost = Math.max(0, k.chargeBoost - dt);

      // Prefer enemy in this Knight's own lane, fallback to nearest overall
      let tgt: EnemyEntity | null = null;
      for (const e of this.enemies) {
        if (!e.active || e.x < wallFaceX || e.x > this.width + 12) continue;
        if (e.lane === k.lane && (!tgt || e.x < tgt.x)) tgt = e;
      }
      if (!tgt) tgt = this.findTarget(true, wallFaceX);

      // Stop cleanly face-to-face in front of enemy with a 6px deadzone (prevents 1px jitter/flicker!)
      const minStandOff = tgt ? Math.max(40, Math.round(tgt.width * 0.44 + 22)) : 40;
      const engageX = tgt ? Math.min(this.width * 0.50, Math.max(k.homeX, tgt.x - minStandOff)) : k.homeX;
      const moveSpeed = k.chargeBoost > 0 ? 115 : 58;
      const dx = engageX - k.x;

      if (Math.abs(dx) > 6) {
        k.x += Math.sign(dx) * Math.min(Math.abs(dx), moveSpeed * dt);
        k.animTime += dt * 6;
      } else {
        k.animTime += dt * (tgt ? 8.5 : 2.0);
      }

      k.attackTimer -= dt;
      if (tgt && Math.abs(tgt.x - k.x) <= minStandOff + 24 && k.attackTimer <= 0) {
        const isCrit = Math.random() < getCritChance(this.state);
        const hitDmg = k.elite ? guardDmg : baseDmg;
        const finalDmg = isCrit ? hitDmg * getCritMult(this.state) : hitDmg;
        if (k.elite) {
          for (const e of this.enemies) {
            if (e.active && Math.abs(e.x - k.x) < 68) {
              this.damageEnemy(e, finalDmg, isCrit);
            }
          }
        } else {
          this.damageEnemy(tgt, finalDmg, isCrit);
        }
        audio.playSteelClash();
        this.spawnParticle('spark', (k.x + tgt.x) * 0.5, k.y - 24, (Math.random() - 0.5) * 90, -60 - Math.random() * 50, 3.5, k.elite ? '#ffd43b' : '#fff3b0', 0.25);
        k.attackTimer = k.chargeBoost > 0 ? 0.55 : 0.92;
      }
    }
  }

  private updateEnemies(dt: number): void {
    // Deterministic per-lane FIFO ordering (sorted by x, tie-broken by stable enemyId — ZERO swap flicker!)
    const activeOrdered = this.enemies
      .filter((e) => e.active)
      .sort((a, b) => {
        const diff = a.x - b.x;
        if (Math.abs(diff) > 0.5) return diff;
        return (this.enemyIdMap.get(a) || 0) - (this.enemyIdMap.get(b) || 0);
      });
    const laneLastFront: Array<EnemyEntity | null> = [null, null, null];
    const wallFaceX = this.wallX + 24;
    const activeKnightCount = this.knights.reduce((n, k) => n + (k.active ? 1 : 0), 0);
    // Permanent diagonal echelon per lane so adjacent lanes NEVER collide or ping-pong across each other!
    const laneEchelonOffset = [0, 14, 28];

    for (const e of activeOrdered) {
      if (!e.active) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5.5);
      if (e.weakenTimer > 0) e.weakenTimer = Math.max(0, e.weakenTimer - dt);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.staggerTimer > 0) {
        e.staggerTimer = Math.max(0, e.staggerTimer - dt);
        laneLastFront[e.lane] = e;
        continue;
      }

      if (e.burnTimer > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        this.damageEnemy(e, e.burnDps * dt, false, true);
        if (!e.active) continue;
        if (Math.random() < dt * 6) {
          this.spawnParticle('fire', e.x + (Math.random() - 0.5) * 20, e.y - e.height * 0.5, (Math.random() - 0.5) * 20, -32, 3.5, '#ff8c24', 0.3);
        }
      }

      if (e.knockbackVx > 1) {
        e.x = Math.min(this.width - 10, e.x + e.knockbackVx * dt);
        e.knockbackVx *= Math.pow(0.08, dt);
      }

      // Compute rock-steady physical stop point (strict 1D per-lane FIFO — zero cross-lane ping-pong!):
      // 0. Outer fortress gate face + enemy half-width + permanent lane echelon
      const echelon = e.isBoss || e.kind === 'ram' ? 6 : laneEchelonOffset[e.lane] || 0;
      const wallContactX = wallFaceX + Math.round(e.width * 0.42) + echelon + (e.kind === 'boss_war_catapult' ? e.range : 4);
      let stopX = wallContactX;
      let blockedByKnight = false;

      // 1. Gate Knights physically block non-boss invaders cleanly
      if (!e.isBoss && e.kind !== 'ram') {
        for (const k of this.knights) {
          if (!k.active) continue;
          const guardsThisLane = k.lane === e.lane || (activeKnightCount === 1 && Math.abs(k.y - e.y) <= 22);
          if (guardsThisLane) {
            const knightBlockX = k.x + Math.max(40, Math.round(e.width * 0.44 + 22)) + (k.lane === e.lane ? 0 : echelon * 0.5);
            if (knightBlockX > stopX) {
              stopX = knightBlockX;
              blockedByKnight = true;
            }
          }
        }
      }

      // 2. Strict same-lane FIFO queue spacing behind teammate directly ahead (no teleporting!)
      let blockedByAlly = false;
      const ahead = laneLastFront[e.lane];
      if (ahead && !e.isBoss) {
        const minGap = Math.max(40, Math.round((ahead.width + e.width) * 0.48));
        const queueX = ahead.x + minGap;
        if (queueX > stopX) {
          stopX = queueX;
          blockedByAlly = true;
        }
      }

      // Smooth hysteresis movement: never teleport backward or thrash march <-> attack on 1px deltas!
      if (e.x > stopX + 3) {
        e.state = 'march';
        const spdMult = e.slowTimer > 0 ? 0.55 : 1.0;
        e.x = Math.max(stopX, e.x - e.speed * spdMult * dt);
        e.animTime += dt * (e.isBoss ? 3.2 : 5.4);
        if ((e.kind === 'ram' || e.isBoss) && Math.random() < dt * 6.5) {
          this.spawnParticle('dust', e.x + e.width * 0.25, e.y - 2, 14 + Math.random() * 14, -8 - Math.random() * 12, 4, '#c9b38c', 0.45);
        }
      } else {
        // Gentle bounded de-overlap only if genuinely overlapping (> 2px inside stopX) — NEVER instant teleport!
        if (e.x < stopX - 2) {
          e.x = Math.min(stopX, e.x + Math.min(stopX - e.x, 75 * dt));
        }

        // Waiting cleanly in queue behind a teammate: hold calm ready stance (zero frame-flicker!)
        if (blockedByAlly && !blockedByKnight && e.x > wallContactX + 24) {
          e.state = 'march';
          e.animTime = 0; // Steady braced stance while queuing
          laneLastFront[e.lane] = e;
          continue;
        }

        e.state = 'attack';
        e.animTime += dt * (e.isBoss ? 4.2 : 6.2);

        if (e.kind === 'boss_war_ram') {
          if (e.bossWindupTimer > 0) {
            e.bossWindupTimer -= dt;
            if (e.bossWindupTimer <= 0) {
              this.hitFortressWall(e.dps * 4.2 * (e.weakenTimer > 0 ? 0.65 : 1), true);
              this.addFloatText('RAM SLAM!', this.wallX + 20, this.roadYMin - 60, '#ff6b6b', 1.3);
              e.bossSpecialCd = 6.2;
            }
            laneLastFront[e.lane] = e;
            continue;
          }
          e.bossSpecialCd -= dt;
          if (e.bossSpecialCd <= 0) {
            e.bossWindupTimer = 2.3;
            audio.playBossHorn();
            this.addFloatText('BRACE GATE! STAGGER NOW!', e.x, e.y - e.height - 16, '#ffd43b', 1.18);
            laneLastFront[e.lane] = e;
            continue;
          }
        } else if (e.kind === 'boss_siege_tower') {
          e.bossSpecialCd -= dt;
          if (e.bossSpecialCd <= 0) {
            e.bossSpecialCd = 6.5;
            this.spawnEnemy('footman', 0.85, 0.85, false, e.x - 12);
            this.spawnEnemy('footman', 0.85, 0.85, false, e.x + 28);
            this.addFloatText('BELFRY REINFORCEMENTS!', e.x, e.y - e.height - 12, '#ffae42', 1.1);
          }
        }

        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = e.attackInterval;
          const weakMult = e.weakenTimer > 0 ? 0.72 : 1.0;
          if (e.kind === 'boss_war_catapult') {
            this.launchArcProjectile('enemy_boulder', e.x - 18, e.y - 78, this.wallX - 20, this.roadYMin - 36, 1.35, e.dps * e.attackInterval * weakMult, false, 1, 0);
          } else if (blockedByKnight) {
            // Clashing against Gate Knight shield: reduced bleed-through to wall + steel spark!
            this.spawnParticle('spark', e.x - 24, e.y - 26, (Math.random() - 0.5) * 60, -40, 3, '#ffe8a3', 0.22);
            this.hitFortressWall(e.dps * e.attackInterval * weakMult * 0.35, false);
          } else {
            this.hitFortressWall(e.dps * e.attackInterval * weakMult, e.isBoss);
          }
        }
      }

      laneLastFront[e.lane] = e;
    }
  }

  private hitFortressWall(amount: number, heavy: boolean): void {
    const mitigation = 1 - getWallDamageReduction(this.state);
    const dmg = Math.max(1, amount * mitigation);
    this.state.wallHp = Math.max(0, this.state.wallHp - dmg);
    this.wallHitFlash = 1.0;
    audio.playWallHit();
    if (heavy) this.addShake(0.24, 4.5);

    for (let i = 0; i < (heavy ? 8 : 3); i++) {
      this.spawnParticle('dust', this.wallX + (Math.random() - 0.5) * 14, this.roadYMin + Math.random() * 35, -20 - Math.random() * 35, -25 - Math.random() * 45, 5 + Math.random() * 5, '#d9ccb2', 0.55);
    }

    if (this.state.wallHp <= 0) {
      const wasBoss = this.isBossWave;
      this.cb.onWallDestroyed(this.state.wave, wasBoss);
      this.addFloatText(wasBoss ? 'FARMING — UPGRADE & CHALLENGE BOSS!' : 'REGROUP & FORTIFY!', this.width * 0.5, this.height * 0.38, '#ff8787', 1.2);
      this.setupWave(this.state.wave);
    }
  }

  private launchArcProjectile(
    kind: Projectile['kind'],
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    flightTime: number,
    damage: number,
    isCrit: boolean,
    pierce: number,
    splashRadius: number
  ): void {
    const p = this.projectiles.find((pr) => !pr.active);
    if (!p) return;
    const g = kind === 'arrow' || kind === 'fire_arrow' ? 420 : kind === 'enemy_boulder' ? 360 : 520;
    p.active = true;
    p.kind = kind;
    p.x = sx;
    p.y = sy;
    p.vx = (tx - sx) / flightTime;
    p.vy = (ty - sy - 0.5 * g * flightTime * flightTime) / flightTime;
    p.gravity = g;
    p.damage = damage;
    p.isCrit = isCrit;
    p.pierce = pierce;
    p.splashRadius = splashRadius;
    p.rot = Math.atan2(p.vy, p.vx);
    p.trail.length = 0;
    p.hitIds.clear();
  }

  private launchLinearBolt(sx: number, sy: number, tx: number, ty: number, damage: number, isCrit: boolean, pierce: number): void {
    const p = this.projectiles.find((pr) => !pr.active);
    if (!p) return;
    const dx = tx - sx;
    const dy = ty - sy;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const speed = 530;
    p.active = true;
    p.kind = 'bolt';
    p.x = sx;
    p.y = sy;
    p.vx = (dx / dist) * speed;
    p.vy = (dy / dist) * speed;
    p.gravity = 32;
    p.damage = damage;
    p.isCrit = isCrit;
    p.pierce = pierce;
    p.splashRadius = 0;
    p.rot = Math.atan2(p.vy, p.vx);
    p.trail.length = 0;
    p.hitIds.clear();
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > (p.kind === 'boulder' || p.kind === 'bombard' ? 9 : 6)) p.trail.shift();

      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot = Math.atan2(p.vy, p.vx);

      if (p.kind === 'boulder' || p.kind === 'fire_arrow' || p.kind === 'bombard') {
        this.spawnParticle('fire', p.x, p.y, (Math.random() - 0.5) * 20, -16 - Math.random() * 18, p.kind === 'fire_arrow' ? 2.8 : 4.5, Math.random() > 0.4 ? '#ff8c24' : '#ffe066', 0.22);
      }

      if (p.kind === 'enemy_boulder') {
        if (p.x <= this.wallX + 8 || p.y >= this.roadYMax) {
          this.hitFortressWall(p.damage, true);
          this.spawnExplosion(p.x, p.y, false);
          p.active = false;
        }
        continue;
      }

      let impacted = false;
      for (const e of this.enemies) {
        if (!e.active) continue;
        const eid = this.enemyIdMap.get(e) || 0;
        if (p.hitIds.has(eid)) continue;

        const ex0 = e.x - e.width * 0.36;
        const ex1 = e.x + e.width * 0.36;
        const ey0 = e.y - e.height * 0.92;
        const ey1 = e.y + 6;
        if (p.x >= ex0 && p.x <= ex1 && p.y >= ey0 && p.y <= ey1) {
          p.hitIds.add(eid);
          if (p.kind === 'boulder' || p.kind === 'stone_cluster' || p.kind === 'bombard') {
            this.explodeBoulder(p.x, p.y, p.damage, p.isCrit, p.splashRadius, p.kind === 'bombard');
            impacted = true;
            break;
          } else {
            let dmg = p.damage;
            if (p.kind === 'bolt' && (e.kind === 'shield' || e.kind === 'ram' || e.isBoss)) {
              dmg *= 1.75; // Tactical Ballista armor counter!
            } else if (p.kind === 'fire_arrow') {
              e.burnTimer = 3.5;
              e.burnDps = p.damage * 0.35;
            }
            this.damageEnemy(e, dmg, p.isCrit);
            this.spawnParticle('spark', p.x, p.y, -p.vx * 0.15, -40, 3, '#ffeaa7', 0.22);
            p.pierce--;
            if (p.pierce <= 0) {
              impacted = true;
              break;
            }
          }
        }
      }

      if (impacted) {
        p.active = false;
        continue;
      }

      if (p.y >= this.roadYMax + 6) {
        if (p.kind === 'boulder' || p.kind === 'stone_cluster' || p.kind === 'bombard') {
          this.explodeBoulder(p.x, this.roadYMax, p.damage, p.isCrit, p.splashRadius, p.kind === 'bombard');
        } else {
          // Stick arrow in the dirt siege road for visual craft!
          const sa = this.stuckArrows.find((a) => !a.active);
          if (sa) {
            sa.active = true;
            sa.x = p.x;
            sa.y = this.roadYMax + 4;
            sa.rot = p.rot;
            sa.life = 0;
            sa.maxLife = 3.2;
            sa.flaming = p.kind === 'fire_arrow';
          }
          this.spawnParticle('dust', p.x, this.roadYMax, (Math.random() - 0.5) * 28, -22, 3.5, '#c9b48c', 0.3);
        }
        p.active = false;
      } else if (p.x > this.width + 60 || p.x < -60) {
        p.active = false;
      }
    }
  }

  private updateStuckArrows(dt: number): void {
    for (const a of this.stuckArrows) {
      if (!a.active) continue;
      a.life += dt;
      if (a.life >= a.maxLife) a.active = false;
    }
  }

  private explodeBoulder(x: number, y: number, damage: number, isCrit: boolean, radius: number, isBombard = false): void {
    audio.playBoulderImpact();
    this.addShake(isBombard ? 0.32 : 0.22, isBombard ? 5.8 : 4.2);
    this.spawnExplosion(x, y, true);

    for (const e of this.enemies) {
      if (!e.active) continue;
      const dist = Math.hypot(e.x - x, e.y - 24 - y);
      if (dist <= radius) {
        const falloff = 1 - (dist / radius) * 0.35;
        let finalDmg = damage * falloff;
        if (isBombard && e.isBoss) finalDmg *= 1.8; // Stone Bombard Boss-Breaker!
        if (e.isBoss && isCrit) this.hitStopTimer = 0.025; // Crisp micro hit-stop!
        this.damageEnemy(e, finalDmg, isCrit);
        e.knockbackVx = Math.max(e.knockbackVx, e.isBoss ? 14 : 46);
        e.slowTimer = Math.max(e.slowTimer, 2.0);
      }
    }
  }

  private spawnExplosion(x: number, y: number, fiery: boolean): void {
    this.spawnParticle('shockwave', x, y, 0, 0, 12, fiery ? '#ff9f43' : '#d2c2a3', 0.38);
    for (let i = 0; i < 14; i++) {
      const ang = -Math.PI * Math.random();
      const spd = 55 + Math.random() * 125;
      this.spawnParticle(
        i < 6 ? 'wood' : fiery ? 'fire' : 'dust',
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 30,
        i < 6 ? 6 : 5 + Math.random() * 5,
        i < 6 ? '#7a4b25' : fiery ? (i % 2 === 0 ? '#ff6b2b' : '#ffd166') : '#c2b295',
        0.5 + Math.random() * 0.35
      );
    }
  }

  private damageEnemy(e: EnemyEntity, damage: number, isCrit: boolean, silentDot = false): void {
    if (!e.active) return;
    let total = damage;
    if (e.isBoss) total *= getBossDamageMult(this.state);
    if (e.staggerTimer > 0) total *= 2.0; // Staggered Bosses take 2x damage!

    e.hp -= total;
    if (!silentDot) e.hitFlash = 1.0;

    if (!silentDot && this.state.settings.floatingNumbers) {
      this.addFloatText(
        isCrit ? `${formatNum(total)}!` : formatNum(total),
        e.x + (Math.random() - 0.5) * 34,
        e.y - e.height * 0.72 - Math.random() * 14,
        e.staggerTimer > 0 ? '#7ef7a8' : isCrit ? '#ffd43b' : '#ffffff',
        isCrit ? 1.16 : 0.88
      );
    }

    if (e.hp <= 0) {
      e.active = false;
      this.waveKills++;
      const rallyGoldMult = this.rallyActiveSec > 0 ? 2.0 + this.state.charters.rally_heralds * 0.15 : 1.0;
      const finalGold = Math.round(e.goldValue * rallyGoldMult);
      const ironDrop = e.isBoss
        ? Math.max(4, Math.round((4 + this.state.wave * 0.55) * getIronMult(this.state)))
        : Math.random() < e.ironChance
        ? Math.max(1, Math.round(getIronMult(this.state)))
        : 0;

      if (e.kind === 'ram' || e.isBoss) {
        this.spawnExplosion(e.x, e.y - 34, e.isBoss);
        audio.playBoulderImpact();
      } else {
        for (let i = 0; i < 6; i++) {
          this.spawnParticle('dust', e.x, e.y - 20, (Math.random() - 0.5) * 65, -20 - Math.random() * 50, 5, '#d6c6a5', 0.45);
        }
      }

      this.spawnCoinBurst(e.x, e.y - 28, e.isBoss ? 12 : 3);
      if (e.isBoss) {
        this.activeBossName = null;
        this.cb.onChronicleEncounter(e.kind);
      }
      this.cb.onKill(e.kind, e.isBoss, finalGold, ironDrop);
    }
  }

  private spawnCoinBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles.find((pt) => !pt.active);
      if (!p) break;
      p.active = true;
      p.kind = 'coin';
      p.x = x;
      p.y = y;
      p.startX = x + (Math.random() - 0.5) * 24;
      p.startY = y + (Math.random() - 0.5) * 16;
      p.ctrlX = x * 0.55 + (Math.random() - 0.5) * 60;
      p.ctrlY = Math.min(y - 60, 70) - Math.random() * 40;
      p.vx = 0;
      p.vy = 0;
      p.size = 6;
      p.color = '#f8c630';
      p.life = 0;
      p.maxLife = 0.62 + i * 0.04;
      p.rot = 0;
      p.vrot = 12;
    }
  }

  private spawnParticle(kind: Particle['kind'], x: number, y: number, vx: number, vy: number, size: number, color: string, maxLife: number): void {
    const p = this.particles.find((pt) => !pt.active);
    if (!p) return;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.color = color;
    p.life = 0;
    p.maxLife = maxLife;
    p.rot = Math.random() * Math.PI * 2;
    p.vrot = (Math.random() - 0.5) * 10;
  }

  private addFloatText(text: string, x: number, y: number, color: string, scale = 1): void {
    // Cap simultaneous floating numbers so dense waves stay crisp & legible
    const activeCount = this.texts.reduce((n, ft) => n + (ft.active ? 1 : 0), 0);
    let t = this.texts.find((ft) => !ft.active);
    if (!t || (activeCount >= 14 && scale < 1.1)) {
      if (scale < 1.1) return;
      t = this.texts[0];
    }
    t.active = true;
    t.text = text;
    t.x = Math.max(26, Math.min(this.width - 26, x));
    t.y = y;
    t.vy = -34;
    t.color = color;
    t.scale = scale;
    t.life = 0;
    t.maxLife = 0.88;
  }

  private addShake(duration: number, intensity: number): void {
    if (!this.state.settings.screenShake) return;
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private updateParticles(dt: number): void {
    const hudGoldX = 48;
    const hudGoldY = 24;
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      if (p.kind === 'coin') {
        const u = Math.min(1, p.life / p.maxLife);
        const inv = 1 - u;
        p.x = inv * inv * (p.startX || 0) + 2 * inv * u * (p.ctrlX || 0) + u * u * hudGoldX;
        p.y = inv * inv * (p.startY || 0) + 2 * inv * u * (p.ctrlY || 0) + u * u * hudGoldY;
        p.rot += p.vrot * dt;
      } else if (p.kind === 'shockwave') {
        p.size += 185 * dt;
      } else {
        if (p.kind === 'wood' || p.kind === 'spark' || p.kind === 'oil') p.vy += 320 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      }
    }
  }

  private updateTexts(dt: number): void {
    for (const t of this.texts) {
      if (!t.active) continue;
      t.life += dt;
      t.y += t.vy * dt;
      if (t.life >= t.maxLife) t.active = false;
    }
  }

  public getWaveSnapshot(): WaveSnapshot {
    const boss = this.enemies.find((e) => e.active && e.isBoss);
    let bossAlert: string | null = null;
    if (boss) {
      if (boss.staggerTimer > 0) bossAlert = `STAGGERED (${boss.staggerTimer.toFixed(1)}s) — 2x DAMAGE!`;
      else if (boss.bossWindupTimer > 0) bossAlert = 'CHARGING! USE KNIGHT CHARGE / BARRAGE!';
      else if (boss.kind === 'boss_war_catapult') bossAlert = 'TIP: TAP INCOMING BOULDERS TO INTERCEPT!';
    }
    return {
      wave: this.state.wave,
      spawned: this.waveSpawned,
      totalInWave: this.waveTotal,
      remaining: Math.max(0, this.waveTotal - this.waveKills),
      isBossWave: this.isBossWave,
      bossName: boss ? this.activeBossName : null,
      bossHpPct: boss ? Math.max(0, boss.hp / boss.maxHp) : 0,
      bossAlert,
      supplyCartActive: this.supplyCart.active,
      rallyPct: this.rallyActiveSec > 0 ? 100 : Math.round(this.rallyMeter),
      rallyActiveSec: this.rallyActiveSec,
    };
  }

  // =========================================================================
  // RENDERING
  // =========================================================================

  public render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.35);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Sunlit Province Battlefield Background
    const prov = PROVINCE_DEFS[this.state.provinceIndex] || PROVINCE_DEFS[0];
    const bg = this.assets.backgrounds[prov.bgKey] || this.assets.backgrounds.green_valley;
    if (bg) {
      const scale = Math.max(w / bg.width, h / bg.height);
      const dw = bg.width * scale;
      const dh = bg.height * scale;
      ctx.drawImage(bg, (w - dw) * 0.5, h - dh, dw, dh);
    } else {
      ctx.fillStyle = prov.skyTint;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Drifting Sunlight Clouds & Soaring Valley Birds
    ctx.save();
    for (const c of this.clouds) {
      ctx.fillStyle = `rgba(255, 252, 240, ${c.alpha})`;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.5, c.h * 0.45, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.w * 0.25, c.y + 4, c.w * 0.32, c.h * 0.35, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.w * 0.26, c.y + 5, c.w * 0.3, c.h * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(42, 48, 58, 0.55)';
    ctx.lineWidth = 1.4;
    for (const b of this.birds) {
      const wing = Math.sin(b.flapPhase) * 3.2 * b.scale;
      ctx.beginPath();
      ctx.moveTo(b.x - 5 * b.scale, b.y + wing);
      ctx.quadraticCurveTo(b.x - 2 * b.scale, b.y - 2 * b.scale, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 2 * b.scale, b.y - 2 * b.scale, b.x + 5 * b.scale, b.y + wing);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Grounded Counterweight Trebuchet (Tier 1 & 2 behind wall inside courtyard; Tier 3 & 4 atop stone terrace)
    const geom = this.getFortressGeometry();
    const hasHeavySiege = this.state.upgrades.trebuchet > 0 || this.state.upgrades.mangonel > 0 || this.state.upgrades.siege_mortar > 0;
    if (hasHeavySiege && !geom.treb.front) {
      this.renderTrebuchet(ctx, geom);
    }

    // 4. Left-Anchored Evolving Fortress Wall & Keep
    this.renderFortress(ctx, geom);

    // 4b. Tier 3/4 Citadel Stone-Terrace Trebuchet
    if (hasHeavySiege && geom.treb.front) {
      this.renderTrebuchet(ctx, geom);
    }

    // 5. Mounted Tower Archers, Ballista & Boiling Oil Cauldron
    this.renderMountedDefenses(ctx, geom);

    // 6. Stuck Arrows in the Dirt Siege Road
    this.renderStuckArrows(ctx);

    // 7. Depth-sorted battlefield entities with deterministic tie-breakers (zero Z-order flicker!)
    const renderList: Array<{ y: number; x: number; id: number; draw: () => void }> = [];
    if (this.supplyCart.active) {
      renderList.push({ y: this.supplyCart.y + 4, x: this.supplyCart.x, id: -10, draw: () => this.renderSupplyCart(ctx) });
    }
    for (let i = 0; i < this.knights.length; i++) {
      const k = this.knights[i];
      if (k.active) renderList.push({ y: k.y, x: k.x, id: -5 + i, draw: () => this.renderKnight(ctx, k) });
    }
    for (const e of this.enemies) {
      if (e.active) {
        renderList.push({ y: e.y, x: e.x, id: this.enemyIdMap.get(e) || 0, draw: () => this.renderEnemy(ctx, e) });
      }
    }
    renderList.sort((a, b) => (a.y - b.y) || (a.x - b.x) || (a.id - b.id));
    for (const item of renderList) item.draw();

    // 8. Projectiles, Particles & Floating Texts
    this.renderProjectiles(ctx);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);

    // 9. Sunlit Rally Radiant Border Glow
    if (this.rallyActiveSec > 0) {
      const pulse = 0.22 + Math.sin(this.time * 8) * 0.1;
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.72);
      grad.addColorStop(0, 'rgba(255, 224, 102, 0)');
      grad.addColorStop(1, `rgba(255, 200, 50, ${pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  private renderTrebuchet(ctx: CanvasRenderingContext2D, geom: ReturnType<SiegeBattleEngine['getFortressGeometry']>): void {
    const t = geom.treb;
    const platX = Math.max(-6, t.cx - t.pw * 0.5);
    const platY = t.deckY - 6;
    const trebX = Math.max(-4, t.cx - t.tsz * 0.5);
    const trebY = t.deckY - t.tsz + (t.front ? 8 : 5);

    if (!t.front && this.assets.defenses.treb_platform) {
      ctx.drawImage(this.assets.defenses.treb_platform, platX, platY, t.pw, t.ph);
    }
    if (this.assets.defenses.trebuchet) {
      ctx.save();
      ctx.translate(trebX + t.tsz * 0.5, trebY + t.tsz * 0.86);
      ctx.rotate(-this.trebuchetRecoil * 0.22);
      ctx.drawImage(this.assets.defenses.trebuchet, -t.tsz * 0.5, -t.tsz * 0.86, t.tsz, t.tsz);
      ctx.restore();
    }
  }

  private renderFortress(ctx: CanvasRenderingContext2D, geom: ReturnType<SiegeBattleEngine['getFortressGeometry']>): void {
    const key = geom.tier >= 3 ? 'tier3' : geom.tier === 2 ? 'tier2' : 'tier1';
    const img = this.assets.fortress[key];
    const { fx, fy, fw, fh, baseBottom } = geom;

    ctx.fillStyle = 'rgba(28, 24, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(this.wallX - fw * 0.42, baseBottom - 4, fw * 0.48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (this.wallHitFlash > 0) {
      ctx.translate((Math.random() - 0.5) * 3.5 * this.wallHitFlash, 0);
    }
    if (img) ctx.drawImage(img, fx, fy, fw, fh);

    // Subtle weathered siege scorch glow on wall when HP < 55% (no jagged black lines!)
    const hpPct = this.state.wallHp / Math.max(1, getMaxWallHp(this.state));
    if (hpPct < 0.55) {
      const dmgIntensity = (0.55 - hpPct) / 0.55;
      const scorch = ctx.createRadialGradient(this.wallX - 24, baseBottom - 44, 4, this.wallX - 24, baseBottom - 44, 54);
      scorch.addColorStop(0, `rgba(180, 48, 18, ${dmgIntensity * 0.28})`);
      scorch.addColorStop(1, 'rgba(30, 18, 10, 0)');
      ctx.fillStyle = scorch;
      ctx.fillRect(Math.max(0, fx), baseBottom - 105, fw, 105);
    }

    if (this.regrowFlash > 0 || this.evolutionFlash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = this.evolutionFlash > 0
        ? `rgba(255, 224, 110, ${this.evolutionFlash * 0.35})`
        : `rgba(120, 245, 165, ${this.regrowFlash * 0.25})`;
      ctx.fillRect(Math.max(0, fx), fy + fh * 0.3, fw, fh * 0.68);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    // Fluttering Royal Pennant Banners anchored cleanly to watchtower peak / tower merlons!
    for (const b of geom.banners) {
      this.drawFlutteringBanner(ctx, b.x, b.y, b.len, b.color, b.trim);
    }
  }

  private drawFlutteringBanner(ctx: CanvasRenderingContext2D, x: number, baseY: number, len: number, color: string, trim: string): void {
    const topY = baseY - 18;
    const wave1 = Math.sin(this.bannerPhase + x * 0.05) * 3.8;
    const wave2 = Math.cos(this.bannerPhase * 1.2 + x * 0.05) * 5.0;
    ctx.save();
    ctx.strokeStyle = '#4a3219';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x, baseY + 1);
    ctx.lineTo(x, topY);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, topY + 1);
    ctx.quadraticCurveTo(x + len * 0.5, topY - 1 + wave1, x + len, topY + 3 + wave2);
    ctx.lineTo(x + len * 0.78, topY + 6 + wave2 * 0.7);
    ctx.lineTo(x + len, topY + 10 + wave2);
    ctx.quadraticCurveTo(x + len * 0.5, topY + 8 + wave1, x, topY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private renderMountedDefenses(ctx: CanvasRenderingContext2D, geom: ReturnType<SiegeBattleEngine['getFortressGeometry']>): void {
    const archerSheet = this.assets.sheets.archer;
    if (archerSheet) {
      const visibleArchers = Math.min(3, 1 + Math.floor(this.state.upgrades.archers / 12));
      const frame = Math.floor(this.archerAnimTime) % archerSheet.frames;
      for (let i = 0; i < visibleArchers; i++) {
        const slot = geom.archers[i];
        const ax = slot.x - slot.sz * 0.5;
        const ay = slot.y - slot.sz + 4;
        ctx.drawImage(archerSheet.img, frame * archerSheet.frameW, 0, archerSheet.frameW, archerSheet.frameH, ax, ay, slot.sz, slot.sz);
      }
    }

    if (this.state.upgrades.ballista > 0 && this.assets.defenses.ballista) {
      const b = geom.ballista;
      const bx = b.x - b.sz * 0.5 - this.ballistaRecoil * 3.5;
      const by = b.y - b.sz + 6;
      ctx.drawImage(this.assets.defenses.ballista, bx, by, b.sz, b.sz);
    }

    if (this.state.upgrades.boiling_oil > 0 && this.assets.defenses.oil_cauldron) {
      const o = geom.oil;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(this.oilPourAnim * 0.5);
      ctx.drawImage(this.assets.defenses.oil_cauldron, -o.sz * 0.5, -o.sz * 0.5, o.sz, o.sz);
      ctx.restore();
    }
  }

  private renderStuckArrows(ctx: CanvasRenderingContext2D): void {
    for (const a of this.stuckArrows) {
      if (!a.active) continue;
      const alpha = Math.min(1, (1 - a.life / a.maxLife) * 2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.strokeStyle = '#4a3118';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = a.flaming ? '#ff922b' : '#fff8e1';
      ctx.fillRect(-13, -1.8, 3.5, 3.6);
      ctx.restore();
    }
  }

  private renderSupplyCart(ctx: CanvasRenderingContext2D): void {
    const img = this.assets.defenses.supply_cart;
    const x = this.supplyCart.x;
    const y = this.supplyCart.y + Math.sin(this.supplyCart.bobPhase) * 2.2;

    ctx.fillStyle = 'rgba(25, 20, 12, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, this.supplyCart.y + 2, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const pulse = 0.55 + Math.sin(this.time * 6) * 0.3;
    ctx.strokeStyle = `rgba(255, 215, 64, ${pulse})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y - 18, 38, 24, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (img) ctx.drawImage(img, x - 36, y - 46, 72, 48);

    const badgeX = Math.max(32, Math.min(this.width - 32, x));
    ctx.font = 'bold 9.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3b2408';
    ctx.fillRect(badgeX - 26, y - 62, 52, 14);
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(badgeX - 26, y - 62, 52, 14);
    ctx.fillStyle = '#fff5cc';
    ctx.fillText('TAP LOOT', badgeX, y - 52);
  }

  private renderKnight(ctx: CanvasRenderingContext2D, k: AllyKnight): void {
    const sheet = this.assets.sheets.knight;
    ctx.fillStyle = 'rgba(25, 20, 12, 0.3)';
    ctx.beginPath();
    ctx.ellipse(k.x, k.y, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (k.elite) {
      ctx.strokeStyle = 'rgba(255, 215, 70, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(k.x, k.y, 22, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (sheet) {
      const frame = Math.floor(k.animTime) % sheet.frames;
      const sz = k.elite ? 60 : 56;
      ctx.drawImage(sheet.img, frame * sheet.frameW, 0, sheet.frameW, sheet.frameH, k.x - sz * 0.5, k.y - sz + 4, sz, sz);
    }
  }

  private renderEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
    ctx.fillStyle = 'rgba(24, 18, 12, 0.32)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 1, e.width * 0.36, e.isBoss ? 12 : 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (e.isBoss && e.bossWindupTimer > 0) {
      // Shaking warning aura during War Ram wind-up!
      ctx.translate((Math.random() - 0.5) * 4, 0);
      ctx.strokeStyle = 'rgba(255, 75, 45, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y - e.height * 0.45, e.width * 0.52, e.height * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.isBoss && e.staggerTimer > 0) {
      ctx.strokeStyle = 'rgba(110, 245, 165, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y - e.height * 0.45, e.width * 0.5, e.height * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (e.isBoss) {
      const bob = e.staggerTimer > 0 ? 0 : e.state === 'march' ? Math.sin(e.animTime * 2) * 2.5 : Math.sin(e.animTime * 4) * 3.5;
      const bossImg = this.assets.bosses[e.kind.replace('boss_', '')];
      if (bossImg) ctx.drawImage(bossImg, e.x - e.width * 0.5, e.y - e.height + bob, e.width, e.height);
    } else {
      const sheetKey = e.kind === 'footman' ? 'footman' : e.kind === 'shield' ? 'shield' : 'ram';
      const sheet = this.assets.sheets[sheetKey];
      if (sheet) {
        const baseFrame = e.state === 'march' ? 0 : 2;
        const frame = baseFrame + (Math.floor(e.animTime) % 2);
        ctx.drawImage(sheet.img, frame * sheet.frameW, 0, sheet.frameW, sheet.frameH, e.x - e.width * 0.5, e.y - e.height, e.width, e.height);
      }
    }

    if (e.hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${e.hitFlash * 0.38})`;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y - e.height * 0.45, e.width * 0.28, e.height * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (e.hp < e.maxHp || e.isBoss) {
      const bw = e.isBoss ? 88 : 34;
      const bh = e.isBoss ? 7 : 4.5;
      const bx = e.x - bw * 0.5;
      const by = e.y - e.height - (e.isBoss ? 10 : 6);
      const pct = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = 'rgba(20, 14, 10, 0.78)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = e.staggerTimer > 0 ? '#51cf66' : e.isBoss ? '#e03131' : '#d9480f';
      ctx.fillRect(bx, by, bw * pct, bh);
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      if (p.trail.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i++) ctx.lineTo(p.trail[i].x, p.trail[i].y);
        ctx.strokeStyle =
          p.kind === 'boulder' || p.kind === 'bombard'
            ? 'rgba(255, 140, 35, 0.55)'
            : p.kind === 'fire_arrow'
            ? 'rgba(255, 160, 40, 0.65)'
            : p.kind === 'bolt'
            ? 'rgba(220, 238, 255, 0.65)'
            : 'rgba(255, 250, 232, 0.55)';
        ctx.lineWidth = p.kind === 'bombard' ? 7.5 : p.kind === 'boulder' ? 6 : p.kind === 'bolt' ? 2.8 : 1.6;
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.kind === 'arrow' || p.kind === 'fire_arrow') {
        ctx.strokeStyle = '#4a3118';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(7, 0);
        ctx.stroke();
        ctx.fillStyle = p.kind === 'fire_arrow' ? '#ff922b' : '#dce4ec';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(5, -2.5);
        ctx.lineTo(5, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff9e6';
        ctx.fillRect(-11, -2.2, 4, 4.4);
      } else if (p.kind === 'bolt') {
        ctx.strokeStyle = '#3a2410';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
        ctx.fillStyle = '#e8f1f8';
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(7, -3.8);
        ctx.lineTo(7, 3.8);
        ctx.closePath();
        ctx.fill();
      } else {
        const r = p.kind === 'bombard' ? 9.5 : p.kind === 'stone_cluster' ? 5.5 : 7.5;
        if (p.kind === 'enemy_boulder') {
          // Clickable target ring so players know they can tap to intercept!
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 17 + Math.sin(this.time * 14) * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'boulder' || p.kind === 'bombard') {
          ctx.fillStyle = 'rgba(255, 130, 30, 0.45)';
          ctx.beginPath();
          ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = p.kind === 'bombard' ? '#3d4048' : '#5c5852';
        ctx.strokeStyle = '#24211e';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = p.kind === 'coin' ? 1 : alpha;
      if (p.kind === 'shockwave') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3.2 * alpha;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'coin') {
        ctx.translate(p.x, p.y);
        const rx = Math.max(2, Math.abs(Math.cos(p.rot)) * p.size);
        ctx.fillStyle = '#f8c630';
        ctx.strokeStyle = '#8f5b0c';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'wood') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.3, p.size * 2, p.size * 0.6);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'dust' || p.kind === 'smoke' ? 1 + (1 - alpha) * 0.9 : alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      if (!t.active) continue;
      const alpha = Math.min(1, (1 - t.life / t.maxLife) * 1.4);
      ctx.globalAlpha = Math.max(0, alpha);
      const px = Math.round(13 * t.scale);
      ctx.font = `800 ${px}px Georgia, "Times New Roman", serif`;
      ctx.strokeStyle = 'rgba(26, 16, 8, 0.88)';
      ctx.lineWidth = 3.2;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
