import { LoadedAssets } from '../engine/assetLoader';
import { EnemyKind, SiegeBattleEngine, WaveSnapshot } from '../engine/battleEngine';
import { nativeBridge } from '../native/bridge';
import { audio } from './audio';
import {
  ACHIEVEMENT_DEFS,
  CHARTER_DEFS,
  DAILY_REWARDS,
  getBulkUpgradeCost,
  getCharterCostSeals,
  getFortressTier,
  getMaxAffordable,
  getMaxUnlockedSpeed,
  getMaxWallHp,
  getPassiveGoldPerSec,
  getPrestigeSealsPreview,
  getResearchCostIron,
  getResearchDurationSec,
  PROVINCE_DEFS,
  RESEARCH_DEFS,
  TACTICAL_DEFS,
} from './config';
import { todayDateKey } from './format';
import { loadGameState, resetSaveState, saveGameState } from './storage';
import {
  BuyMultiplier,
  CharterId,
  OfflineReport,
  ResearchId,
  SaveState,
  SettingsState,
  TacticalId,
  UpgradeId,
} from './types';

export interface GameEvents {
  onStateChange: () => void;
  onToast: (msg: string, tone?: 'gold' | 'iron' | 'boss' | 'info') => void;
  onBossVictoryPrompt: (wave: number, goldBonus: number, ironBonus: number) => void;
  onOfflineReport: (report: OfflineReport) => void;
}

export class GameController {
  public state: SaveState;
  public engine: SiegeBattleEngine;
  public buyMult: BuyMultiplier = 1;
  private events: GameEvents;
  private rafId = 0;
  private lastTs = 0;
  private saveAccum = 0;
  private uiAccum = 0;
  private passiveAccum = 0;
  private running = false;

  constructor(canvas: HTMLCanvasElement, assets: LoadedAssets, events: GameEvents) {
    this.events = events;
    const { state, offline } = loadGameState();
    this.state = state;
    audio.applySettings(this.state.settings);

    this.engine = new SiegeBattleEngine(canvas, assets, this.state, {
      onKill: (kind, isBoss, gold, iron) => this.handleKill(kind, isBoss, gold, iron),
      onWaveClear: (clearedWave, wasBoss) => this.handleWaveClear(clearedWave, wasBoss),
      onWallDestroyed: (wave) => this.handleWallDestroyed(wave),
      onSupplyCartClaimed: (gold, iron) => this.handleSupplyCart(gold, iron),
      onBossSpawn: (bossName) => {
        this.events.onToast(`BOSS APPROACHING: ${bossName}!`, 'boss');
        this.events.onStateChange();
      },
      onChronicleEncounter: (cid) => this.unlockChronicle(cid),
    });

    if (offline) {
      setTimeout(() => this.events.onOfflineReport(offline), 450);
    }

    // Bulletproof pause/quit auto-save hooks
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) saveGameState(this.state);
    });
    window.addEventListener('pagehide', () => saveGameState(this.state));
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.1, (now - this.lastTs) / 1000);
      this.lastTs = now;
      this.step(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    saveGameState(this.state);
  }

  private step(dt: number): void {
    this.state.stats.totalPlaySeconds += dt;

    // Passive treasury income
    this.passiveAccum += dt;
    if (this.passiveAccum >= 0.5) {
      const earned = getPassiveGoldPerSec(this.state) * this.passiveAccum;
      this.state.gold += earned;
      this.state.stats.totalGoldEarned += earned;
      this.passiveAccum = 0;
    }

    // Tactical cooldowns
    const cdr = 1 - this.state.charters.tactical_command * 0.06;
    const cdStep = dt / Math.max(0.4, cdr);
    for (const id of Object.keys(this.state.tacticalCooldowns) as TacticalId[]) {
      if (this.state.tacticalCooldowns[id] > 0) {
        this.state.tacticalCooldowns[id] = Math.max(0, this.state.tacticalCooldowns[id] - cdStep);
      }
    }

    // Active Royal Armory Research Lab timer (wall-clock accurate!)
    if (this.state.activeResearch && Date.now() >= this.state.activeResearch.endsAt) {
      const r = this.state.activeResearch;
      const def = RESEARCH_DEFS.find((d) => d.id === r.id);
      this.state.researchLevels[r.id] = r.targetLevel;
      this.state.activeResearch = null;
      this.state.stats.researchCompleted += 1;
      audio.playUpgrade();
      this.events.onToast(`Engineering Complete: ${def?.name || r.id} Lv ${r.targetLevel}!`, 'iron');
      saveGameState(this.state);
      this.events.onStateChange();
    }

    // Update & render 60 FPS diorama
    this.engine.update(dt);
    this.engine.render();

    // Periodic save every 10s
    this.saveAccum += dt;
    if (this.saveAccum >= 10) {
      this.saveAccum = 0;
      saveGameState(this.state);
    }

    // Throttled HUD refresh (~5 Hz so DOM never steals frame budget)
    this.uiAccum += dt;
    if (this.uiAccum >= 0.2) {
      this.uiAccum = 0;
      this.events.onStateChange();
    }
  }

  private handleKill(_kind: EnemyKind, isBoss: boolean, gold: number, iron: number): void {
    this.state.gold += gold;
    this.state.stats.totalGoldEarned += gold;
    this.state.stats.totalKills += 1;
    if (iron > 0) {
      this.state.iron += iron;
      this.state.stats.totalIronEarned += iron;
    }
    if (isBoss) {
      this.state.stats.bossesDefeated += 1;
    }
  }

  private handleWaveClear(clearedWave: number, wasBoss: boolean): void {
    const nextWave = clearedWave + 1;
    this.state.wave = nextWave;
    if (nextWave > this.state.stats.highestWave) {
      this.state.stats.highestWave = nextWave;
    }
    // Check Province unlock milestones
    for (const p of PROVINCE_DEFS) {
      if (this.state.stats.highestWave >= p.unlockWaveReq && this.state.unlockedProvinces < p.index + 1) {
        this.state.unlockedProvinces = p.index + 1;
        this.events.onToast(`New Stronghold Province Unlocked: ${p.name}!`, 'gold');
      }
    }

    if (wasBoss) {
      const bonusGold = Math.round(getPassiveGoldPerSec(this.state) * 180 + clearedWave * 160);
      const bonusIron = Math.max(5, Math.round(5 + clearedWave * 0.5));
      this.state.gold += bonusGold;
      this.state.iron += bonusIron;
      this.state.stats.totalGoldEarned += bonusGold;
      this.state.stats.totalIronEarned += bonusIron;
      // Natural break after boss defeat: offer 2x Boss Chest Rewarded Ad + policy-compliant interstitial check
      this.events.onBossVictoryPrompt(clearedWave, bonusGold, bonusIron);
    }
    saveGameState(this.state);
    this.events.onStateChange();
  }

  private handleWallDestroyed(wave: number): void {
    // Zero soft-lock: step back 1 wave (min 1) & restore full wall integrity
    this.state.wave = Math.max(1, wave - 1);
    this.state.wallHp = getMaxWallHp(this.state);
    this.events.onToast(`Walls breached! Garrison regrouped at Wave ${this.state.wave}.`, 'boss');
    saveGameState(this.state);
    this.events.onStateChange();
  }

  private handleSupplyCart(gold: number, iron: number): void {
    this.state.gold += gold;
    this.state.iron += iron;
    this.state.stats.totalGoldEarned += gold;
    this.state.stats.totalIronEarned += iron;
    this.state.stats.supplyCartsClaimed += 1;
    this.events.onStateChange();
  }

  public unlockChronicle(id: string): void {
    if (!this.state.unlockedChronicles.includes(id)) {
      this.state.unlockedChronicles.push(id);
    }
  }

  public buyUpgrade(id: UpgradeId): boolean {
    const cur = this.state.upgrades[id];
    let count = 1;
    let cost = 0;
    if (this.buyMult === 'max') {
      const maxInfo = getMaxAffordable(id, cur, this.state.gold);
      if (maxInfo.count <= 0) return false;
      count = maxInfo.count;
      cost = maxInfo.cost;
    } else {
      count = this.buyMult;
      cost = getBulkUpgradeCost(id, cur, count);
      if (this.state.gold < cost) return false;
    }

    const oldTier = getFortressTier(this.state.upgrades.wall);
    const oldMaxHp = getMaxWallHp(this.state);
    this.state.gold -= cost;
    this.state.upgrades[id] += count;
    this.state.stats.upgradesBought += count;

    if (id === 'wall') {
      const newMaxHp = getMaxWallHp(this.state);
      this.state.wallHp += Math.max(0, newMaxHp - oldMaxHp);
      const newTier = getFortressTier(this.state.upgrades.wall);
      if (newTier > oldTier) {
        this.unlockChronicle(`fortress_tier${newTier}`);
        this.events.onToast(
          newTier === 2 ? 'FORTRESS EVOLVED: STONE BASTION KEEP!' : 'FORTRESS EVOLVED: GRAND CITADEL!',
          'gold'
        );
      }
    } else if (id === 'knights' && cur === 0) {
      this.unlockChronicle('unit_knight');
    }

    audio.playUpgrade();
    saveGameState(this.state);
    this.events.onStateChange();
    return true;
  }

  public triggerTactical(id: TacticalId): boolean {
    if (this.state.tacticalCooldowns[id] > 0) return false;
    const def = TACTICAL_DEFS[id];
    this.state.tacticalCooldowns[id] = def.cooldownSec;
    this.state.stats.tacticalsUsed += 1;
    this.engine.triggerTactical(id);
    this.events.onStateChange();
    return true;
  }

  public startResearch(id: ResearchId): boolean {
    if (this.state.activeResearch) return false;
    const def = RESEARCH_DEFS.find((r) => r.id === id);
    if (!def) return false;
    const cur = this.state.researchLevels[id];
    if (cur >= def.maxLevel) return false;
    const ironCost = getResearchCostIron(id, cur);
    if (this.state.iron < ironCost) return false;

    const durSec = getResearchDurationSec(id, cur);
    const now = Date.now();
    this.state.iron -= ironCost;
    this.state.activeResearch = {
      id,
      startedAt: now,
      endsAt: now + durSec * 1000,
      targetLevel: cur + 1,
    };
    audio.playUpgrade();
    this.events.onToast(`Started Engineering: ${def.name} Lv ${cur + 1}`, 'iron');
    saveGameState(this.state);
    this.events.onStateChange();
    return true;
  }

  public async boostActiveResearchViaAd(): Promise<boolean> {
    if (!this.state.activeResearch) return false;
    const rewarded = await nativeBridge.showRewardedAd('research_boost');
    if (!rewarded || !this.state.activeResearch) return false;
    // Cut remaining timer in half or by 5 minutes (whichever is greater)
    const now = Date.now();
    const rem = this.state.activeResearch.endsAt - now;
    const cut = Math.max(rem * 0.55, 300_000);
    this.state.activeResearch.endsAt = Math.max(now, this.state.activeResearch.endsAt - cut);
    audio.playUpgrade();
    this.events.onToast('Engineering Crew Accelerated!', 'iron');
    saveGameState(this.state);
    this.events.onStateChange();
    return true;
  }

  public async repairWallViaAd(): Promise<boolean> {
    const rewarded = await nativeBridge.showRewardedAd('instant_wall_repair');
    if (!rewarded) return false;
    this.engine.triggerWallRepairBurst();
    this.events.onStateChange();
    return true;
  }

  public buyCharter(id: CharterId): boolean {
    const def = CHARTER_DEFS.find((c) => c.id === id);
    if (!def) return false;
    const cur = this.state.charters[id];
    if (cur >= def.maxLevel) return false;
    const cost = getCharterCostSeals(id, cur);
    if (this.state.seals < cost) return false;
    this.state.seals -= cost;
    this.state.charters[id] += 1;
    if (id === 'royal_masonry') {
      this.state.wallHp = getMaxWallHp(this.state);
    }
    audio.playUpgrade();
    saveGameState(this.state);
    this.events.onStateChange();
    return true;
  }

  public async expandCampaignPrestige(targetProvinceIndex: number): Promise<boolean> {
    const sealsEarned = getPrestigeSealsPreview(this.state);
    if (sealsEarned <= 0) return false;
    const clampedProv = Math.max(0, Math.min(this.state.unlockedProvinces - 1, targetProvinceIndex));

    this.state.seals += sealsEarned;
    this.state.stats.prestigesCompleted += 1;
    this.state.provinceIndex = clampedProv;
    this.state.wave = 1;
    this.state.gold = 45 + this.state.charters.crown_treasury * 30;
    this.state.upgrades = {
      wall: 1,
      archers: 1,
      knights: 0,
      ballista: 0,
      trebuchet: 0,
      boiling_oil: 0,
      treasury: 1,
    };
    this.state.wallHp = getMaxWallHp(this.state);
    this.engine.setupWave(1);
    audio.playBossHorn();
    this.events.onToast(
      `Campaign Expanded to ${PROVINCE_DEFS[clampedProv].name}! +${sealsEarned} Royal Seals`,
      'gold'
    );
    saveGameState(this.state);
    this.events.onStateChange();
    // Natural break interstitial (policy-compliant)
    await nativeBridge.tryShowNaturalInterstitial();
    return true;
  }

  public switchProvince(index: number): void {
    if (index < 0 || index >= this.state.unlockedProvinces) return;
    if (index === this.state.provinceIndex) return;
    this.state.provinceIndex = index;
    this.state.wave = 1;
    this.state.wallHp = getMaxWallHp(this.state);
    this.engine.setupWave(1);
    audio.playUiClick();
    this.events.onToast(`Deployed to ${PROVINCE_DEFS[index].name}`, 'info');
    saveGameState(this.state);
    this.events.onStateChange();
  }

  public cycleSpeed(): void {
    const maxSpd = getMaxUnlockedSpeed(this.state);
    const next = this.state.speedMult >= maxSpd ? 1 : ((this.state.speedMult + 1) as 1 | 2 | 3);
    this.state.speedMult = next;
    audio.playUiClick();
    if (maxSpd === 1) {
      this.events.onToast('Research "War Tempo Cadence" in Armory Lab to unlock 2x & 3x Speed!', 'info');
    }
    this.events.onStateChange();
  }

  public claimAchievement(id: string): boolean {
    if (this.state.claimedAchievements.includes(id)) return false;
    const def = ACHIEVEMENT_DEFS.find((a) => a.id === id);
    if (!def) return false;
    if (this.state.stats[def.statKey] < def.target) return false;

    this.state.claimedAchievements.push(id);
    this.state.gold += def.rewardGold;
    this.state.iron += def.rewardIron;
    this.state.seals += def.rewardSeals;
    this.state.stats.totalGoldEarned += def.rewardGold;
    this.state.stats.totalIronEarned += def.rewardIron;
    audio.playCoin();
    this.events.onToast(`Achievement Claimed: ${def.title}!`, 'gold');
    saveGameState(this.state);
    this.events.onStateChange();
    return true;
  }

  public canClaimDailyReward(): boolean {
    return this.state.dailyLastClaimDate !== todayDateKey();
  }

  public claimDailyReward(): boolean {
    if (!this.canClaimDailyReward()) return false;
    const nextDay = (this.state.dailyStreakDay % 7) + 1;
    const def = DAILY_REWARDS[nextDay - 1];
    const goldGain = Math.max(120, Math.round(getPassiveGoldPerSec(this.state) * 60 * def.goldMultMinutes));

    this.state.gold += goldGain;
    this.state.iron += def.iron;
    this.state.seals += def.seals;
    this.state.stats.totalGoldEarned += goldGain;
    this.state.stats.totalIronEarned += def.iron;
    this.state.dailyStreakDay = nextDay;
    this.state.dailyLastClaimDate = todayDateKey();
    audio.playCoin();
    this.events.onToast(`Day ${nextDay} Reward Claimed!`, 'gold');
    saveGameState(this.state);
    this.events.onStateChange();
    return true;
  }

  public claimOfflineEarnings(report: OfflineReport, doubled: boolean): void {
    const mult = doubled ? 2 : 1;
    this.state.gold += report.goldEarned * mult;
    this.state.iron += report.ironEarned * mult;
    this.state.stats.totalGoldEarned += report.goldEarned * mult;
    this.state.stats.totalIronEarned += report.ironEarned * mult;
    audio.playCoin();
    saveGameState(this.state);
    this.events.onStateChange();
  }

  public updateSettings(patch: Partial<SettingsState>): void {
    this.state.settings = { ...this.state.settings, ...patch };
    audio.applySettings(this.state.settings);
    document.documentElement.dataset.theme = this.state.settings.theme;
    saveGameState(this.state);
    this.events.onStateChange();
  }

  public getWaveSnapshot(): WaveSnapshot {
    return this.engine.getWaveSnapshot();
  }

  public hasClaimableAchievement(): boolean {
    return ACHIEVEMENT_DEFS.some(
      (a) => !this.state.claimedAchievements.includes(a.id) && this.state.stats[a.statKey] >= a.target
    );
  }

  public hardReset(): void {
    this.state = resetSaveState();
    this.engine.syncStateRef(this.state);
    this.engine.setupWave(1);
    audio.applySettings(this.state.settings);
    document.documentElement.dataset.theme = this.state.settings.theme;
    this.events.onStateChange();
  }
}
