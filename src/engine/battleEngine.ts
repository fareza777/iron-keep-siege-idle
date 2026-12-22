import { audio } from '../game/audio';
import {
  getCritChance,
  getFortressTier,
  getIronMult,
  getMaxWallHp,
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
}

interface AllyKnight {
  active: boolean;
  x: number;
  y: number;
  homeX: number;
  animTime: number;
  attackTimer: number;
  chargeBoost: number;
}

interface Projectile {
  active: boolean;
  kind: 'arrow' | 'bolt' | 'boulder' | 'enemy_boulder';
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
  // For arcing coins to HUD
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

export interface BattleCallbacks {
  onKill: (enemyKind: EnemyKind, isBoss: boolean, gold: number, iron: number) => void;
  onWaveClear: (clearedWave: number, wasBoss: boolean) => void;
  onWallDestroyed: (wave: number) => void;
  onSupplyCartClaimed: (gold: number, iron: number) => void;
  onBossSpawn: (bossName: string, bossKind: EnemyKind) => void;
  onChronicleEncounter: (chronicleId: string) => void;
}

export interface WaveSnapshot {
  wave: number;
  spawned: number;
  totalInWave: number;
  remaining: number;
  isBossWave: boolean;
  bossName: string | null;
  bossHpPct: number;
  supplyCartActive: boolean;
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

  // Layout anchors computed from canvas size
  private wallX = 112; // Right collision face of fortress wall
  private roadYMin = 295;
  private roadYMax = 355;

  // Wave spawner state
  private waveTotal = 8;
  private waveSpawned = 0;
  private waveKills = 0;
  private spawnTimer = 0.4;
  private waveTransitionTimer = 0;
  private isBossWave = false;
  private activeBossName: string | null = null;

  // Defense fire timers & visual animations
  private archerTimer = 0.35;
  private archerAnimTime = 0;
  private ballistaTimer = 1.1;
  private ballistaRecoil = 0;
  private trebuchetTimer = 2.0;
  private trebuchetRecoil = 0;
  private oilTimer = 3.2;
  private oilPourAnim = 0;

  // Supply cart timer
  private supplyTimer = 18;
  private supplyCart: SupplyCart = { active: false, x: 0, y: 0, vx: -36, bobPhase: 0, goldReward: 0, ironReward: 0 };

  // Environment & juice
  private time = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private wallHitFlash = 0;
  private bannerPhase = 0;
  private regrowFlash = 0;
  private clouds: Cloud[] = [];

  // Object pools (zero GC hitching at 60 FPS!)
  private enemies: EnemyEntity[] = [];
  private knights: AllyKnight[] = [];
  private projectiles: Projectile[] = [];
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
    this.initClouds();
    this.resize();
    this.setupWave(state.wave);
  }

  public syncStateRef(state: SaveState): void {
    this.state = state;
  }

  private initPools(): void {
    for (let i = 0; i < 42; i++) {
      this.enemies.push({
        active: false,
        kind: 'footman',
        isBoss: false,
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
      });
    }
    for (let i = 0; i < 4; i++) {
      this.knights.push({
        active: false,
        x: 132,
        y: 320,
        homeX: 132 + i * 16,
        animTime: i * 0.3,
        attackTimer: 0.4 + i * 0.2,
        chargeBoost: 0,
      });
    }
    for (let i = 0; i < 90; i++) {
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
    for (let i = 0; i < 160; i++) {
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
    for (let i = 0; i < 45; i++) {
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

  private initClouds(): void {
    this.clouds = [
      { x: 40, y: 52, w: 96, h: 28, speed: 6.5, alpha: 0.35 },
      { x: 210, y: 36, w: 120, h: 34, speed: 4.5, alpha: 0.3 },
      { x: 350, y: 68, w: 84, h: 24, speed: 8.0, alpha: 0.28 },
    ];
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect?.width || window.innerWidth));
    const h = Math.max(240, Math.floor(rect?.height || window.innerHeight * 0.56));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.wallX = Math.round(w * 0.33);
    this.roadYMin = Math.round(h * 0.72);
    this.roadYMax = Math.round(h * 0.84);
  }

  public setupWave(wave: number): void {
    // Clear existing enemies & projectiles cleanly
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
    const hpMult = kind === 'boss_war_ram' ? 7.8 : kind === 'boss_siege_tower' ? 10.2 : 12.6;
    const dmgMult = kind === 'boss_war_ram' ? 2.5 : kind === 'boss_siege_tower' ? 2.9 : 3.2;

    this.activeBossName = name;
    this.spawnEnemy(kind, hpMult, dmgMult, true);
    this.waveSpawned++;
    audio.playBossHorn();
    this.addShake(0.45, 5);
    this.cb.onBossSpawn(name, kind);
  }

  private spawnEnemy(kind: EnemyKind, hpMult = 1, dmgMult = 1, isBoss = false): void {
    const slot = this.enemies.find((e) => !e.active);
    if (!slot) return;

    const w = this.state.wave;
    const prov = this.state.provinceIndex;
    const laneY = isBoss
      ? (this.roadYMin + this.roadYMax) * 0.52
      : this.roadYMin + Math.random() * (this.roadYMax - this.roadYMin);

    let speed = 38;
    let range = 18;
    let ew = 64;
    let eh = 64;
    let attackInterval = 1.15;
    let goldMult = 1;
    let ironChance = 0.25;

    if (kind === 'shield') {
      hpMult *= 2.1;
      dmgMult *= 1.15;
      speed = 28;
      ew = 68;
      eh = 68;
      goldMult = 1.65;
      ironChance = 0.45;
      this.cb.onChronicleEncounter('enemy_shield');
    } else if (kind === 'ram') {
      hpMult *= 3.4;
      dmgMult *= 2.0;
      speed = 22;
      ew = 104;
      eh = 74;
      range = 24;
      attackInterval = 1.65;
      goldMult = 2.6;
      ironChance = 0.85;
      this.cb.onChronicleEncounter('enemy_ram');
    } else if (kind === 'boss_war_ram') {
      speed = 16;
      ew = 148;
      eh = 118;
      range = 28;
      attackInterval = 1.9;
      goldMult = 9.0;
      ironChance = 1.0;
    } else if (kind === 'boss_siege_tower') {
      speed = 13;
      ew = 142;
      eh = 172;
      range = 26;
      attackInterval = 1.75;
      goldMult = 11.0;
      ironChance = 1.0;
    } else if (kind === 'boss_war_catapult') {
      speed = 15;
      ew = 146;
      eh = 124;
      range = Math.round(this.width * 0.36); // Bombard from mid-field!
      attackInterval = 2.6;
      goldMult = 13.0;
      ironChance = 1.0;
    } else {
      this.cb.onChronicleEncounter('enemy_footman');
    }

    const hp = getWaveEnemyHp(w, prov, hpMult);
    slot.active = true;
    slot.kind = kind;
    slot.isBoss = isBoss;
    slot.x = this.width + ew * 0.45 + Math.random() * 18;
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
    this.enemyIdMap.set(slot, ++this.enemyIdCounter);
  }

  public triggerTactical(id: TacticalId): void {
    const critChance = getCritChance(this.state);
    if (id === 'arrow_storm') {
      const dmg = Math.max(18, getWeaponDamage('archers', this.state) * 2.2);
      for (let i = 0; i < 24; i++) {
        const startX = this.wallX - 28 + (Math.random() - 0.5) * 32;
        const startY = this.roadYMin - 90 - Math.random() * 55;
        const targetX = this.wallX + 36 + Math.random() * (this.width - this.wallX - 46);
        const targetY = this.roadYMin + Math.random() * (this.roadYMax - this.roadYMin);
        this.launchArcProjectile('arrow', startX, startY, targetX, targetY, 0.55 + Math.random() * 0.45, dmg, Math.random() < critChance + 0.15, 1, 0);
      }
      audio.playArrow();
      this.addFloatText('ARROW STORM!', this.width * 0.52, this.height * 0.34, '#ffec99', 1.35);
      this.addShake(0.25, 3);
    } else if (id === 'trebuchet_barrage') {
      const baseDmg = Math.max(getWeaponDamage('trebuchet', this.state), getWeaponDamage('archers', this.state) * 4.5);
      const dmg = baseDmg * 2.8;
      for (let i = 0; i < 5; i++) {
        const targetX = this.wallX + 75 + i * ((this.width - this.wallX - 110) / 4.5);
        const targetY = (this.roadYMin + this.roadYMax) * 0.5 + (Math.random() - 0.5) * 24;
        this.launchArcProjectile('boulder', this.wallX - 55, this.roadYMin - 115, targetX, targetY, 0.72 + i * 0.14, dmg, true, 1, 88);
      }
      this.trebuchetRecoil = 1.0;
      audio.playBoulderImpact();
      this.addFloatText('TREBUCHET BARRAGE!', this.width * 0.52, this.height * 0.32, '#ffb347', 1.35);
      this.addShake(0.45, 6);
    } else if (id === 'knight_charge') {
      // Knockback all enemies + heavy cleave + heal 18% wall HP
      const dmg = Math.max(getWeaponDamage('knights', this.state) * 3.2, getWeaponDamage('archers', this.state) * 3.8);
      for (const e of this.enemies) {
        if (!e.active) continue;
        this.damageEnemy(e, dmg, true);
        e.knockbackVx = e.isBoss ? 52 : 145;
      }
      for (const k of this.knights) {
        if (k.active) k.chargeBoost = 2.6;
      }
      const maxHp = getMaxWallHp(this.state);
      this.state.wallHp = Math.min(maxHp, this.state.wallHp + maxHp * 0.18);
      this.regrowFlash = 0.6;
      audio.playSteelClash();
      this.addFloatText('KNIGHT CHARGE! +18% WALL', this.width * 0.48, this.height * 0.34, '#88e5ff', 1.25);
      this.addShake(0.3, 4);
    }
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

    // 1. Check Supply Cart hit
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
        this.cb.onSupplyCartClaimed(g, ir);
        return true;
      }
    }

    // 2. Tap battlefield to loose an immediate manual focus arrow volley!
    if (x > this.wallX - 15) {
      const dmg = Math.max(4, getWeaponDamage('archers', this.state) * 0.65);
      const startX = this.wallX - 24;
      const startY = this.roadYMin - 88;
      this.launchArcProjectile('arrow', startX, startY, x, Math.max(this.roadYMin - 20, Math.min(this.roadYMax + 10, y)), 0.42, dmg, Math.random() < getCritChance(this.state), 1, 0);
      audio.playArrow();
      return true;
    }
    return false;
  }

  public update(rawDt: number): void {
    const dt = Math.min(0.05, rawDt) * this.state.speedMult;
    this.time += dt;
    this.bannerPhase += dt * 4.8;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
    if (this.wallHitFlash > 0) this.wallHitFlash = Math.max(0, this.wallHitFlash - rawDt * 3.5);
    if (this.regrowFlash > 0) this.regrowFlash = Math.max(0, this.regrowFlash - rawDt * 2.0);
    if (this.ballistaRecoil > 0) this.ballistaRecoil = Math.max(0, this.ballistaRecoil - dt * 3.2);
    if (this.trebuchetRecoil > 0) this.trebuchetRecoil = Math.max(0, this.trebuchetRecoil - dt * 1.9);
    if (this.oilPourAnim > 0) this.oilPourAnim = Math.max(0, this.oilPourAnim - dt * 1.6);

    // Clouds drift smoothly
    for (const c of this.clouds) {
      c.x += c.speed * rawDt;
      if (c.x - c.w > this.width + 20) c.x = -c.w - 10;
    }

    // Wall masonry regeneration
    const maxWall = getMaxWallHp(this.state);
    if (this.state.wallHp > 0 && this.state.wallHp < maxWall) {
      this.state.wallHp = Math.min(maxWall, this.state.wallHp + getWallRegenPerSec(this.state) * dt);
    }

    // Update Wave Spawning
    this.updateSpawner(dt);

    // Update Supply Cart mini-event
    this.updateSupplyCart(dt);

    // Update Fortress Defenses & Gate Knights
    this.updateDefenses(dt);
    this.updateKnights(dt);

    // Update Enemies
    this.updateEnemies(dt);

    // Update Projectiles, Particles & Floating Texts
    this.updateProjectiles(dt);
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
      // Check if all enemies are defeated
      const alive = this.enemies.some((e) => e.active);
      if (!alive) {
        const cleared = this.state.wave;
        const wasBoss = this.isBossWave;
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
      if (this.supplyCart.x < this.wallX + 20) {
        // Reached castle gate safely — auto-deliver at 50% bonus or let player tap for 100%!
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
        const escortMult = 1 + this.state.researchLevels.supply_escorts * 0.3;
        const baseGold = getWaveEnemyGold(this.state.wave, this.state, 6.5) * escortMult;
        const baseIron = Math.max(2, Math.round((2 + this.state.wave * 0.35) * getIronMult(this.state) * escortMult));
        this.supplyCart.active = true;
        this.supplyCart.x = this.width + 64;
        this.supplyCart.y = this.roadYMax + 6;
        this.supplyCart.vx = -34;
        this.supplyCart.goldReward = Math.round(baseGold);
        this.supplyCart.ironReward = baseIron;
        this.supplyTimer = Math.max(16, 30 - this.state.researchLevels.supply_escorts * 1.5);
      }
    }
  }

  private findTarget(preferFront = true, minX = 0): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    for (const e of this.enemies) {
      if (!e.active || e.x < minX || e.x > this.width + 18) continue;
      if (!best) {
        best = e;
      } else if (preferFront ? e.x < best.x : e.x > best.x) {
        best = e;
      }
    }
    return best;
  }

  private updateDefenses(dt: number): void {
    const critChance = getCritChance(this.state);
    const front = this.findTarget(true);

    // 1. Battlement Archers
    this.archerAnimTime += dt * (front ? 5.6 : 1.5);
    this.archerTimer -= dt;
    if (this.archerTimer <= 0 && front) {
      const arrowCount = 1 + Math.min(3, Math.floor(this.state.upgrades.archers / 15)) + this.state.researchLevels.extra_watchtowers;
      const dmg = getWeaponDamage('archers', this.state);
      const targets = this.enemies
        .filter((e) => e.active && e.x <= this.width + 20)
        .sort((a, b) => a.x - b.x);
      if (targets.length > 0) {
        const tier = getFortressTier(this.state.upgrades.wall);
        const parapetY = this.roadYMax - (tier === 3 ? 116 : tier === 2 ? 98 : 80);
        for (let i = 0; i < arrowCount; i++) {
          const tgt = targets[i % targets.length];
          const sx = this.wallX - 38 + (i % 3) * 14;
          const sy = parapetY - (i % 2) * 10;
          const tx = tgt.x - tgt.speed * 0.25 + (Math.random() - 0.5) * 14;
          const ty = tgt.y - tgt.height * 0.42;
          const isCrit = Math.random() < critChance;
          this.launchArcProjectile('arrow', sx, sy, tx, ty, 0.46 + i * 0.05, isCrit ? dmg * 1.85 : dmg, isCrit, 1, 0);
        }
        audio.playArrow();
        this.archerTimer = Math.max(0.45, 0.92 - Math.min(0.32, this.state.upgrades.archers * 0.005));
      }
    }

    // 2. Heavy Mounted Ballista
    if (this.state.upgrades.ballista > 0) {
      this.ballistaTimer -= dt;
      if (this.ballistaTimer <= 0 && front) {
        const dmg = getWeaponDamage('ballista', this.state);
        const isCrit = Math.random() < critChance + 0.08;
        const sx = this.wallX - 18;
        const sy = this.roadYMin - 48;
        this.launchLinearBolt(sx, sy, front.x, front.y - front.height * 0.35, isCrit ? dmg * 1.9 : dmg, isCrit, 3);
        this.ballistaRecoil = 1.0;
        audio.playBallista();
        this.ballistaTimer = 1.65;
      }
    }

    // 3. Counterweight Trebuchet
    if (this.state.upgrades.trebuchet > 0) {
      this.trebuchetTimer -= dt;
      if (this.trebuchetTimer <= 0 && front) {
        const dmg = getWeaponDamage('trebuchet', this.state);
        const isCrit = Math.random() < critChance;
        const splash = 78 + this.state.researchLevels.alchemical_pitch * 6;
        // Aim at densest cluster (prefer further enemy if group)
        const midTarget = this.findTarget(false, this.wallX + 60) || front;
        const sx = this.wallX - 66;
        const sy = this.roadYMin - 115;
        this.launchArcProjectile('boulder', sx, sy, midTarget.x - 16, midTarget.y - 12, 0.95, isCrit ? dmg * 1.8 : dmg, isCrit, 1, splash);
        this.trebuchetRecoil = 1.0;
        this.trebuchetTimer = 2.65;
      }
    }

    // 4. Boiling Oil Cauldron (gate defense AoE)
    if (this.state.upgrades.boiling_oil > 0) {
      this.oilTimer -= dt;
      if (this.oilTimer <= 0) {
        const nearGate = this.enemies.filter((e) => e.active && e.x < this.wallX + 108);
        if (nearGate.length > 0) {
          const dmg = getWeaponDamage('boiling_oil', this.state);
          for (const e of nearGate) {
            this.damageEnemy(e, dmg, false);
          }
          this.oilPourAnim = 1.0;
          audio.playOilSizzle();
          for (let i = 0; i < 18; i++) {
            this.spawnParticle('oil', this.wallX + 14 + Math.random() * 68, this.roadYMin - 18 + Math.random() * 44, (Math.random() - 0.5) * 45, -30 - Math.random() * 55, 5 + Math.random() * 4, i % 2 === 0 ? '#ff9922' : '#4a2b10', 0.65);
          }
          this.oilTimer = 3.1;
        }
      }
    }
  }

  private updateKnights(dt: number): void {
    const lv = this.state.upgrades.knights;
    const activeCount = lv <= 0 ? 0 : Math.min(3, 1 + Math.floor(lv / 20));
    const dmg = getWeaponDamage('knights', this.state);

    for (let i = 0; i < this.knights.length; i++) {
      const k = this.knights[i];
      k.active = i < activeCount;
      if (!k.active) continue;

      k.homeX = this.wallX + 16 + i * 18;
      k.y = this.roadYMin + 12 + i * 16;
      if (k.chargeBoost > 0) k.chargeBoost = Math.max(0, k.chargeBoost - dt);

      // Find nearest enemy in front of wall
      const tgt = this.findTarget(true, this.wallX - 5);
      const engageX = tgt ? Math.min(this.width * 0.56, Math.max(k.homeX, tgt.x - 32)) : k.homeX;
      const moveSpeed = k.chargeBoost > 0 ? 115 : 58;
      const dx = engageX - k.x;

      if (Math.abs(dx) > 4) {
        k.x += Math.sign(dx) * Math.min(Math.abs(dx), moveSpeed * dt);
        k.animTime += dt * 6;
      } else {
        k.animTime += dt * (tgt ? 8.5 : 2.0);
      }

      k.attackTimer -= dt;
      if (tgt && Math.abs(tgt.x - k.x) < 52 && k.attackTimer <= 0) {
        const isCrit = Math.random() < getCritChance(this.state);
        this.damageEnemy(tgt, isCrit ? dmg * 1.75 : dmg, isCrit);
        audio.playSteelClash();
        this.spawnParticle('spark', (k.x + tgt.x) * 0.5, k.y - 24, (Math.random() - 0.5) * 90, -60 - Math.random() * 50, 3.5, '#fff3b0', 0.25);
        k.attackTimer = k.chargeBoost > 0 ? 0.55 : 0.95;
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (!e.active) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 5.5);

      if (e.knockbackVx > 1) {
        e.x = Math.min(this.width - 10, e.x + e.knockbackVx * dt);
        e.knockbackVx *= Math.pow(0.08, dt);
      }

      const stopX = this.wallX + e.range;
      if (e.x > stopX) {
        e.state = 'march';
        e.x = Math.max(stopX, e.x - e.speed * dt);
        e.animTime += dt * (e.isBoss ? 3.2 : 5.4);
      } else {
        e.state = 'attack';
        e.animTime += dt * (e.isBoss ? 4.2 : 6.2);
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = e.attackInterval;
          if (e.kind === 'boss_war_catapult') {
            // Hurl enemy boulder back at the fortress wall!
            this.launchArcProjectile('enemy_boulder', e.x - 18, e.y - 72, this.wallX - 24, this.roadYMin - 40, 0.85, e.dps * e.attackInterval, false, 1, 0);
          } else {
            this.hitFortressWall(e.dps * e.attackInterval, e.isBoss);
          }
        }
      }
    }
  }

  private hitFortressWall(amount: number, heavy: boolean): void {
    // Gate knights absorb 20% wall damage when active
    const knightMitigation = this.state.upgrades.knights > 0 ? 0.82 : 1.0;
    const dmg = Math.max(1, amount * knightMitigation);
    this.state.wallHp = Math.max(0, this.state.wallHp - dmg);
    this.wallHitFlash = 1.0;
    audio.playWallHit();
    if (heavy) this.addShake(0.24, 4.5);

    // Masonry dust puff
    for (let i = 0; i < (heavy ? 8 : 3); i++) {
      this.spawnParticle('dust', this.wallX + (Math.random() - 0.5) * 14, this.roadYMin + Math.random() * 35, -20 - Math.random() * 35, -25 - Math.random() * 45, 5 + Math.random() * 5, '#d9ccb2', 0.55);
    }

    if (this.state.wallHp <= 0) {
      // Zero soft-lock! Dramatic Regroup & Fortify
      this.cb.onWallDestroyed(this.state.wave);
      this.addFloatText('REGROUP & FORTIFY!', this.width * 0.5, this.height * 0.38, '#ff7b7b', 1.3);
      this.setupWave(this.state.wave);
    }
  }

  private launchArcProjectile(
    kind: 'arrow' | 'boulder' | 'enemy_boulder',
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
    const g = kind === 'arrow' ? 420 : 520;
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
    const speed = 520;
    p.active = true;
    p.kind = 'bolt';
    p.x = sx;
    p.y = sy;
    p.vx = (dx / dist) * speed;
    p.vy = (dy / dist) * speed;
    p.gravity = 35;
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
      if (p.trail.length > (p.kind === 'boulder' ? 9 : 6)) p.trail.shift();

      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot = Math.atan2(p.vy, p.vx);

      if (p.kind === 'boulder') {
        this.spawnParticle('fire', p.x, p.y, (Math.random() - 0.5) * 24, -18 - Math.random() * 20, 4.5, Math.random() > 0.4 ? '#ff8c24' : '#ffe066', 0.25);
      }

      if (p.kind === 'enemy_boulder') {
        if (p.x <= this.wallX + 8 || p.y >= this.roadYMax) {
          this.hitFortressWall(p.damage, true);
          this.spawnExplosion(p.x, p.y, false);
          p.active = false;
        }
        continue;
      }

      // Check enemy collision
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
          if (p.kind === 'boulder') {
            this.explodeBoulder(p.x, p.y, p.damage, p.isCrit, p.splashRadius);
            impacted = true;
            break;
          } else {
            // Ballista deals +60% bonus vs armored Shield Bearers & Rams!
            let dmg = p.damage;
            if (p.kind === 'bolt' && (e.kind === 'shield' || e.kind === 'ram' || e.isBoss)) {
              dmg *= 1.6;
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

      // Ground impact
      if (p.y >= this.roadYMax + 6) {
        if (p.kind === 'boulder') {
          this.explodeBoulder(p.x, this.roadYMax, p.damage, p.isCrit, p.splashRadius);
        } else {
          this.spawnParticle('dust', p.x, this.roadYMax, (Math.random() - 0.5) * 28, -22, 3.5, '#c9b48c', 0.3);
        }
        p.active = false;
      } else if (p.x > this.width + 60 || p.x < -60) {
        p.active = false;
      }
    }
  }

  private explodeBoulder(x: number, y: number, damage: number, isCrit: boolean, radius: number): void {
    audio.playBoulderImpact();
    this.addShake(0.22, 4.5);
    this.spawnExplosion(x, y, true);

    for (const e of this.enemies) {
      if (!e.active) continue;
      const dist = Math.hypot(e.x - x, e.y - 24 - y);
      if (dist <= radius) {
        const falloff = 1 - (dist / radius) * 0.35;
        this.damageEnemy(e, damage * falloff, isCrit);
        e.knockbackVx = Math.max(e.knockbackVx, e.isBoss ? 14 : 46);
      }
    }
  }

  private spawnExplosion(x: number, y: number, fiery: boolean): void {
    // Expanding shockwave ring
    this.spawnParticle('shockwave', x, y, 0, 0, 12, fiery ? '#ff9f43' : '#d2c2a3', 0.38);
    // Splintering wood debris & flame sparks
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

  private damageEnemy(e: EnemyEntity, damage: number, isCrit: boolean): void {
    if (!e.active) return;
    e.hp -= damage;
    e.hitFlash = 1.0;

    if (this.state.settings.floatingNumbers) {
      this.addFloatText(
        isCrit ? `${formatNum(damage)}!` : formatNum(damage),
        e.x + (Math.random() - 0.5) * 18,
        e.y - e.height * 0.72,
        isCrit ? '#ffd43b' : '#ffffff',
        isCrit ? 1.18 : 0.92
      );
    }

    if (e.hp <= 0) {
      e.active = false;
      this.waveKills++;
      const ironDrop = e.isBoss
        ? Math.max(4, Math.round((4 + this.state.wave * 0.55) * getIronMult(this.state)))
        : Math.random() < e.ironChance
        ? Math.max(1, Math.round(getIronMult(this.state)))
        : 0;

      // Splinter burst for rams/bosses, dust puff for infantry
      if (e.kind === 'ram' || e.isBoss) {
        this.spawnExplosion(e.x, e.y - 34, e.isBoss);
        audio.playBoulderImpact();
      } else {
        for (let i = 0; i < 6; i++) {
          this.spawnParticle('dust', e.x, e.y - 20, (Math.random() - 0.5) * 65, -20 - Math.random() * 50, 5, '#d6c6a5', 0.45);
        }
      }

      // Arcing gold coins to top-left HUD treasury!
      this.spawnCoinBurst(e.x, e.y - 28, e.isBoss ? 12 : 3);
      if (e.isBoss) {
        this.activeBossName = null;
        this.cb.onChronicleEncounter(e.kind);
      }
      this.cb.onKill(e.kind, e.isBoss, e.goldValue, ironDrop);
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

  private spawnParticle(
    kind: Particle['kind'],
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    maxLife: number
  ): void {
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
    const t = this.texts.find((ft) => !ft.active);
    if (!t) return;
    t.active = true;
    t.text = text;
    t.x = x;
    t.y = y;
    t.vy = -34;
    t.color = color;
    t.scale = scale;
    t.life = 0;
    t.maxLife = 0.92;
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
        if (p.kind === 'wood' || p.kind === 'spark' || p.kind === 'oil') {
          p.vy += 320 * dt;
        }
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
    return {
      wave: this.state.wave,
      spawned: this.waveSpawned,
      totalInWave: this.waveTotal,
      remaining: Math.max(0, this.waveTotal - this.waveKills),
      isBossWave: this.isBossWave,
      bossName: boss ? this.activeBossName : null,
      bossHpPct: boss ? Math.max(0, boss.hp / boss.maxHp) : 0,
      supplyCartActive: this.supplyCart.active,
    };
  }

  // =========================================================================
  // RENDERING (Sunlit 2D Full-Animation Medieval Diorama)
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
      // Aspect-cover draw so hills & dirt road align seamlessly
      const scale = Math.max(w / bg.width, h / bg.height);
      const dw = bg.width * scale;
      const dh = bg.height * scale;
      const dx = (w - dw) * 0.5;
      const dy = h - dh; // Anchor bottom grass/dirt road to bottom of stage!
      ctx.drawImage(bg, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = prov.skyTint;
      ctx.fillRect(0, 0, w, h);
    }

    // 2. Drifting Sunlight Clouds
    ctx.save();
    for (const c of this.clouds) {
      ctx.fillStyle = `rgba(255, 252, 240, ${c.alpha})`;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.5, c.h * 0.45, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.w * 0.25, c.y + 4, c.w * 0.32, c.h * 0.35, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.w * 0.26, c.y + 5, c.w * 0.3, c.h * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Mounted Counterweight Trebuchet (behind main wall parapet)
    if (this.state.upgrades.trebuchet > 0 && this.assets.defenses.trebuchet) {
      const treb = this.assets.defenses.trebuchet;
      const trebW = 86;
      const trebH = 86;
      const tx = this.wallX - 102;
      const ty = this.roadYMin - 146;
      ctx.save();
      ctx.translate(tx + trebW * 0.5, ty + trebH * 0.85);
      ctx.rotate(-this.trebuchetRecoil * 0.26);
      ctx.drawImage(treb, -trebW * 0.5, -trebH * 0.85, trebW, trebH);
      ctx.restore();
    }

    // 4. Left-Anchored Evolving Fortress Wall & Keep
    this.renderFortress(ctx);

    // 5. Mounted Battlement Archers, Ballista & Boiling Oil Cauldron
    this.renderMountedDefenses(ctx);

    // 6. Depth-sorted battlefield entities (Supply Cart, Gate Knights, Invaders, Bosses)
    const renderList: Array<{ y: number; draw: () => void }> = [];

    if (this.supplyCart.active) {
      renderList.push({
        y: this.supplyCart.y + 4,
        draw: () => this.renderSupplyCart(ctx),
      });
    }

    for (const k of this.knights) {
      if (!k.active) continue;
      renderList.push({
        y: k.y,
        draw: () => this.renderKnight(ctx, k),
      });
    }

    for (const e of this.enemies) {
      if (!e.active) continue;
      renderList.push({
        y: e.y,
        draw: () => this.renderEnemy(ctx, e),
      });
    }

    renderList.sort((a, b) => a.y - b.y);
    for (const item of renderList) item.draw();

    // 7. Projectiles (Arrows, Piercing Bolts, Flaming Boulders)
    this.renderProjectiles(ctx);

    // 8. Combat Particles & Arcing Gold Coins
    this.renderParticles(ctx);

    // 9. Floating Damage / CRIT / Loot Text
    this.renderFloatingTexts(ctx);

    ctx.restore();
  }

  private renderFortress(ctx: CanvasRenderingContext2D): void {
    const tier = getFortressTier(this.state.upgrades.wall);
    const key = tier === 3 ? 'tier3' : tier === 2 ? 'tier2' : 'tier1';
    const img = this.assets.fortress[key];
    const baseBottom = this.roadYMax + 8;
    const fw = Math.round(this.width * (tier === 3 ? 0.47 : tier === 2 ? 0.44 : 0.42));
    const fh = img ? Math.round((img.height / img.width) * fw) : 185;
    const fx = this.wallX - fw + 24;
    const fy = baseBottom - fh;

    // Grounded contact shadow under castle wall
    ctx.fillStyle = 'rgba(28, 24, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(this.wallX - fw * 0.42, baseBottom - 4, fw * 0.48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (this.wallHitFlash > 0) {
      ctx.translate((Math.random() - 0.5) * 3.5 * this.wallHitFlash, 0);
    }
    if (img) {
      ctx.drawImage(img, fx, fy, fw, fh);
    }
    // Masonry heal shimmer
    if (this.regrowFlash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(120, 245, 165, ${this.regrowFlash * 0.25})`;
      ctx.fillRect(Math.max(0, fx), fy + fh * 0.35, fw, fh * 0.62);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    // Fluttering animated Royal Pennant Banners anchored cleanly to actual fortress tower roofs
    if (tier === 1) {
      this.drawFlutteringBanner(ctx, this.wallX - fw * 0.47, baseBottom - fh * 0.56, 24, '#1f5aa6', '#f2c14e');
    } else if (tier === 2) {
      this.drawFlutteringBanner(ctx, this.wallX - fw * 0.48, baseBottom - fh * 0.68, 26, '#1f5aa6', '#f2c14e');
      this.drawFlutteringBanner(ctx, this.wallX - 24, baseBottom - fh * 0.46, 22, '#1f5aa6', '#f2c14e');
    } else {
      this.drawFlutteringBanner(ctx, this.wallX - fw * 0.58, baseBottom - fh * 0.78, 28, '#1f5aa6', '#f2c14e');
      this.drawFlutteringBanner(ctx, this.wallX - 28, baseBottom - fh * 0.52, 24, '#1f5aa6', '#f2c14e');
    }
  }

  private drawFlutteringBanner(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, color: string, trim: string): void {
    const wave1 = Math.sin(this.bannerPhase + x * 0.05) * 4.5;
    const wave2 = Math.cos(this.bannerPhase * 1.2 + x * 0.05) * 6;
    ctx.save();
    // Wooden flagpole
    ctx.strokeStyle = '#4a3219';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y + 18);
    ctx.lineTo(x, y - 4);
    ctx.stroke();

    // Pennant cloth
    ctx.fillStyle = color;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    ctx.quadraticCurveTo(x + len * 0.5, y - 4 + wave1, x + len, y + 2 + wave2);
    ctx.lineTo(x + len * 0.78, y + 6 + wave2 * 0.7);
    ctx.lineTo(x + len, y + 11 + wave2);
    ctx.quadraticCurveTo(x + len * 0.5, y + 8 + wave1, x, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private renderMountedDefenses(ctx: CanvasRenderingContext2D): void {
    const tier = getFortressTier(this.state.upgrades.wall);
    const baseBottom = this.roadYMax + 8;

    // 1. Battlement Archers (standing cleanly ON the palisade/stone wall parapet!)
    const archerSheet = this.assets.sheets.archer;
    if (archerSheet) {
      const visibleArchers = Math.min(3, 1 + Math.floor(this.state.upgrades.archers / 12));
      const frame = Math.floor(this.archerAnimTime) % archerSheet.frames;
      const parapetTop = baseBottom - (tier === 3 ? 132 : tier === 2 ? 114 : 96);
      for (let i = 0; i < visibleArchers; i++) {
        const ax = this.wallX - 58 - i * 24;
        const ay = parapetTop - (i === 1 ? 8 : 0);
        ctx.drawImage(
          archerSheet.img,
          frame * archerSheet.frameW,
          0,
          archerSheet.frameW,
          archerSheet.frameH,
          ax,
          ay,
          42,
          42
        );
      }
    }

    // 2. Mounted Swivel Ballista
    if (this.state.upgrades.ballista > 0 && this.assets.defenses.ballista) {
      const bImg = this.assets.defenses.ballista;
      const bx = this.wallX - 42 - this.ballistaRecoil * 5;
      const by = baseBottom - (tier === 3 ? 102 : tier === 2 ? 90 : 78);
      ctx.drawImage(bImg, bx, by, 50, 50);
    }

    // 3. Boiling Oil Cauldron
    if (this.state.upgrades.boiling_oil > 0 && this.assets.defenses.oil_cauldron) {
      const oImg = this.assets.defenses.oil_cauldron;
      const ox = this.wallX - 20;
      const oy = baseBottom - 68;
      ctx.save();
      ctx.translate(ox + 20, oy + 20);
      ctx.rotate(this.oilPourAnim * 0.55);
      ctx.drawImage(oImg, -20, -20, 40, 40);
      ctx.restore();
    }
  }

  private renderSupplyCart(ctx: CanvasRenderingContext2D): void {
    const img = this.assets.defenses.supply_cart;
    const x = this.supplyCart.x;
    const y = this.supplyCart.y + Math.sin(this.supplyCart.bobPhase) * 2.2;

    // Ground shadow + inviting sunlit golden pulse ring
    ctx.fillStyle = 'rgba(25, 20, 12, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, this.supplyCart.y + 2, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const pulse = 0.55 + Math.sin(this.time * 6) * 0.3;
    ctx.strokeStyle = `rgba(255, 215, 64, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 46, 30, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (img) {
      ctx.drawImage(img, x - 44, y - 58, 88, 60);
    }

    // Floating TAP badge
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3b2408';
    ctx.fillRect(x - 28, y - 74, 56, 15);
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x - 28, y - 74, 56, 15);
    ctx.fillStyle = '#fff5cc';
    ctx.fillText('TAP LOOT', x, y - 63);
  }

  private renderKnight(ctx: CanvasRenderingContext2D, k: AllyKnight): void {
    const sheet = this.assets.sheets.knight;
    ctx.fillStyle = 'rgba(25, 20, 12, 0.3)';
    ctx.beginPath();
    ctx.ellipse(k.x, k.y, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (sheet) {
      const frame = Math.floor(k.animTime) % sheet.frames;
      ctx.drawImage(sheet.img, frame * sheet.frameW, 0, sheet.frameW, sheet.frameH, k.x - 32, k.y - 60, 64, 64);
    }
  }

  private renderEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity): void {
    // Contact shadow
    ctx.fillStyle = 'rgba(24, 18, 12, 0.32)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 1, e.width * 0.36, e.isBoss ? 12 : 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (e.isBoss) {
      const bob = e.state === 'march' ? Math.sin(e.animTime * 2) * 2.5 : Math.sin(e.animTime * 4) * 3.5;
      const bossImg = this.assets.bosses[e.kind.replace('boss_', '')];
      if (bossImg) {
        ctx.drawImage(bossImg, e.x - e.width * 0.5, e.y - e.height + bob, e.width, e.height);
      }
    } else {
      const sheetKey = e.kind === 'footman' ? 'footman' : e.kind === 'shield' ? 'shield' : 'ram';
      const sheet = this.assets.sheets[sheetKey];
      if (sheet) {
        // Frames 0-1: march; Frames 2-3: attack!
        const baseFrame = e.state === 'march' ? 0 : 2;
        const frame = baseFrame + (Math.floor(e.animTime) % 2);
        ctx.drawImage(
          sheet.img,
          frame * sheet.frameW,
          0,
          sheet.frameW,
          sheet.frameH,
          e.x - e.width * 0.5,
          e.y - e.height,
          e.width,
          e.height
        );
      }
    }

    if (e.hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${e.hitFlash * 0.38})`;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y - e.height * 0.45, e.width * 0.28, e.height * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Compact enemy HP bar (shown when damaged or boss)
    if (e.hp < e.maxHp || e.isBoss) {
      const bw = e.isBoss ? 88 : 34;
      const bh = e.isBoss ? 7 : 4.5;
      const bx = e.x - bw * 0.5;
      const by = e.y - e.height - (e.isBoss ? 10 : 6);
      const pct = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = 'rgba(20, 14, 10, 0.78)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = e.isBoss ? '#e03131' : '#d9480f';
      ctx.fillRect(bx, by, bw * pct, bh);
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      // Trail
      if (p.trail.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i++) ctx.lineTo(p.trail[i].x, p.trail[i].y);
        ctx.strokeStyle =
          p.kind === 'boulder'
            ? 'rgba(255, 140, 35, 0.55)'
            : p.kind === 'bolt'
            ? 'rgba(220, 238, 255, 0.65)'
            : 'rgba(255, 250, 232, 0.55)';
        ctx.lineWidth = p.kind === 'boulder' ? 6 : p.kind === 'bolt' ? 2.8 : 1.6;
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.kind === 'arrow') {
        ctx.strokeStyle = '#4a3118';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(7, 0);
        ctx.stroke();
        // Steel arrowhead
        ctx.fillStyle = '#dce4ec';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(5, -2.5);
        ctx.lineTo(5, 2.5);
        ctx.closePath();
        ctx.fill();
        // White fletching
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
        // Flaming or stone siege boulder
        if (p.kind === 'boulder') {
          ctx.fillStyle = 'rgba(255, 130, 30, 0.45)';
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#5c5852';
        ctx.strokeStyle = '#2b2824';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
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
        ctx.arc(p.x, p.y, p.size * (p.kind === 'dust' ? 1 + (1 - alpha) * 0.8 : alpha), 0, Math.PI * 2);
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
