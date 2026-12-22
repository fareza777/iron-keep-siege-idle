import { audio } from '../game/audio';
import {
  ACHIEVEMENT_DEFS,
  CHARTER_DEFS,
  CHRONICLE_ENTRIES,
  DAILY_ORDERS,
  DAILY_REWARDS,
  getBulkUpgradeCost,
  getCharterCostSeals,
  getFortressTier,
  getMaxAffordable,
  getMaxWallHp,
  getNextMilestone,
  getPassiveGoldPerSec,
  getPrestigeSealsPreview,
  getResearchCostIron,
  getResearchDurationSec,
  getTotalGarrisonDps,
  getWeaponDamage,
  PROVINCE_DEFS,
  RESEARCH_DEFS,
  TACTICAL_DEFS,
  UPGRADE_DEFS,
} from '../game/config';
import { formatDuration, formatNum } from '../game/format';
import { GameController } from '../game/gameController';
import { CharterId, DockTab, OfflineReport, ResearchId, TacticalId, UpgradeId } from '../game/types';
import { nativeBridge } from '../native/bridge';

export class GameUI {
  private ctrl: GameController;
  private replayIntroFn: () => Promise<void>;
  private activeTab: DockTab = 'fortress';
  private chronicleSub: 'orders' | 'codex' | 'achievements' | 'stats' = 'orders';
  private modalOpen = false;
  private lastDockHash = '';

  private elGold = document.getElementById('hud-gold')!;
  private elIron = document.getElementById('hud-iron')!;
  private elSeals = document.getElementById('hud-seals')!;
  private elProv = document.getElementById('hud-province')!;
  private elWave = document.getElementById('hud-wave')!;
  private elRem = document.getElementById('hud-remaining')!;
  private elDps = document.getElementById('hud-dps')!;
  private elWallText = document.getElementById('hud-wall-text')!;
  private elWallFill = document.getElementById('hud-wall-fill')!;
  private elRallyLabel = document.getElementById('hud-rally-label')!;
  private elRallyFill = document.getElementById('hud-rally-fill')!;
  private elBossBanner = document.getElementById('boss-banner')!;
  private elBossName = document.getElementById('boss-name')!;
  private elBossFill = document.getElementById('boss-hp-fill')!;
  private elBossAlert = document.getElementById('boss-alert')!;
  private elChallengeBoss = document.getElementById('btn-challenge-boss')!;
  private elChallengeBossText = document.getElementById('btn-challenge-boss-text')!;
  private elRepairAd = document.getElementById('btn-repair-ad')!;
  private elSpeed = document.getElementById('btn-speed')!;
  private elBadgeDaily = document.getElementById('badge-daily')!;
  private elBadgeArmory = document.getElementById('badge-armory')!;
  private elBadgeChron = document.getElementById('badge-chronicles')!;
  private elDockBody = document.getElementById('dock-body')!;
  private elBannerDock = document.getElementById('admob-banner-dock')!;
  private elToastHost = document.getElementById('toast-host')!;
  private elModalBackdrop = document.getElementById('modal-backdrop')!;
  private elModalCard = document.getElementById('modal-card')!;

  constructor(ctrl: GameController, replayIntroFn: () => Promise<void>) {
    this.ctrl = ctrl;
    this.replayIntroFn = replayIntroFn;
    this.bindStaticHandlers();
    document.documentElement.dataset.theme = ctrl.state.settings.theme;
    if (nativeBridge.isNative) {
      document.documentElement.dataset.native = 'true';
    }
    this.refreshAll(true);
  }

  private bindStaticHandlers(): void {
    const unlockOnce = () => {
      audio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });

    const canvas = document.getElementById('battle-canvas') as HTMLCanvasElement;
    canvas.addEventListener('pointerdown', (ev) => {
      audio.unlock();
      this.ctrl.engine.handlePointerTap(ev.clientX, ev.clientY);
    });

    this.elSpeed.addEventListener('click', () => this.ctrl.cycleSpeed());
    document.getElementById('btn-daily')!.addEventListener('click', () => {
      audio.playUiClick();
      this.openDailyModal();
    });
    document.getElementById('btn-shop')!.addEventListener('click', () => {
      audio.playUiClick();
      this.openStoreModal();
    });
    document.getElementById('btn-settings')!.addEventListener('click', () => {
      audio.playUiClick();
      this.openSettingsModal();
    });
    document.getElementById('btn-banner-remove')!.addEventListener('click', () => {
      audio.playUiClick();
      this.openStoreModal();
    });
    this.elRepairAd.addEventListener('click', async () => {
      audio.playUiClick();
      await this.ctrl.repairWallViaAd();
    });
    this.elChallengeBoss.addEventListener('click', () => {
      audio.playBossHorn();
      this.ctrl.challengePendingBoss();
    });

    document.querySelectorAll<HTMLButtonElement>('.tac-medallion').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.tac as TacticalId;
        this.ctrl.triggerTactical(id);
      });
    });

    document.querySelectorAll<HTMLButtonElement>('.dock-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        audio.playUiClick();
        this.activeTab = tab.dataset.tab as DockTab;
        document.querySelectorAll('.dock-tab').forEach((t) => t.classList.toggle('active', t === tab));
        this.lastDockHash = '';
        this.renderDock();
      });
    });

    this.elDockBody.addEventListener('click', async (ev) => {
      const target = (ev.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      if (action === 'buy-upgrade') {
        this.ctrl.buyUpgrade(target.dataset.id as UpgradeId);
      } else if (action === 'set-mult') {
        audio.playUiClick();
        const raw = target.dataset.val;
        this.ctrl.buyMult = raw === 'max' ? 'max' : (Number(raw) as 1 | 10);
        this.lastDockHash = '';
        this.renderDock();
      } else if (action === 'start-research') {
        this.ctrl.startResearch(target.dataset.id as ResearchId);
      } else if (action === 'boost-research') {
        await this.ctrl.boostActiveResearchViaAd();
      } else if (action === 'buy-charter') {
        this.ctrl.buyCharter(target.dataset.id as CharterId);
      } else if (action === 'switch-province') {
        this.ctrl.switchProvince(Number(target.dataset.index));
      } else if (action === 'expand-prestige') {
        this.openPrestigeConfirmModal();
      } else if (action === 'chron-sub') {
        audio.playUiClick();
        this.chronicleSub = target.dataset.sub as 'orders' | 'codex' | 'achievements' | 'stats';
        this.lastDockHash = '';
        this.renderDock();
      } else if (action === 'claim-ach') {
        this.ctrl.claimAchievement(target.dataset.id!);
      } else if (action === 'claim-order') {
        this.ctrl.claimDailyOrder(target.dataset.id!);
      }
    });

    this.elModalBackdrop.addEventListener('click', (ev) => {
      if (ev.target === this.elModalBackdrop) this.closeModal();
    });
  }

  public showToast(msg: string, tone: 'gold' | 'iron' | 'boss' | 'info' = 'info'): void {
    const el = document.createElement('div');
    el.className = `toast-item ${tone}`;
    el.textContent = msg;
    this.elToastHost.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2200);
  }

  public refreshAll(forceDock = false): void {
    const s = this.ctrl.state;
    const snap = this.ctrl.getWaveSnapshot();
    const prov = PROVINCE_DEFS[s.provinceIndex] || PROVINCE_DEFS[0];

    this.elGold.textContent = formatNum(s.gold);
    this.elIron.textContent = formatNum(s.iron);
    this.elSeals.textContent = formatNum(s.seals);
    this.elProv.textContent = prov.name;
    this.elWave.textContent = `Wave ${s.wave}`;
    this.elRem.textContent = snap.isBossWave ? 'BOSS' : `${snap.remaining} left`;
    this.elDps.textContent = `${formatNum(getTotalGarrisonDps(s))} DPS`;
    this.elSpeed.textContent = `${s.speedMult}x`;

    const maxWall = getMaxWallHp(s);
    const wallPct = Math.max(0, Math.min(100, (s.wallHp / maxWall) * 100));
    this.elWallText.textContent = `${formatNum(s.wallHp)}/${formatNum(maxWall)}`;
    this.elWallFill.style.width = `${wallPct}%`;
    this.elWallFill.classList.toggle('low', wallPct < 35);

    if (snap.rallyActiveSec > 0) {
      this.elRallyLabel.textContent = `RALLY ${snap.rallyActiveSec.toFixed(0)}s (2xG)`;
      this.elRallyFill.style.width = '100%';
    } else {
      this.elRallyLabel.textContent = `Rally ${snap.rallyPct}%`;
      this.elRallyFill.style.width = `${snap.rallyPct}%`;
    }

    this.elRepairAd.classList.toggle('hidden', wallPct >= 55);

    if (s.pendingBossWave && !snap.bossName) {
      this.elChallengeBoss.classList.remove('hidden');
      this.elChallengeBossText.textContent = `Challenge Boss (W${s.pendingBossWave})`;
    } else {
      this.elChallengeBoss.classList.add('hidden');
    }

    if (snap.bossName) {
      this.elBossBanner.classList.remove('hidden');
      this.elBossName.textContent = snap.bossName;
      this.elBossFill.style.width = `${Math.round(snap.bossHpPct * 100)}%`;
      if (snap.bossAlert) {
        this.elBossAlert.classList.remove('hidden');
        this.elBossAlert.textContent = snap.bossAlert;
      } else {
        this.elBossAlert.classList.add('hidden');
      }
    } else {
      this.elBossBanner.classList.add('hidden');
    }

    for (const id of Object.keys(TACTICAL_DEFS) as TacticalId[]) {
      const def = TACTICAL_DEFS[id];
      const unlocked = s.stats.highestWave >= def.unlockWave;
      const rem = s.tacticalCooldowns[id];
      const btn = document.getElementById(`tac-${id}`) as HTMLButtonElement;
      const cdEl = document.getElementById(`cd-${id}`)!;
      btn.disabled = !unlocked || rem > 0;
      cdEl.textContent = !unlocked ? `W${def.unlockWave}` : rem > 0 ? `${Math.ceil(rem)}s` : 'RDY';
    }

    this.elBadgeDaily.classList.toggle('hidden', !this.ctrl.canClaimDailyReward());
    const canStartResearch =
      !s.activeResearch &&
      RESEARCH_DEFS.some((r) => s.researchLevels[r.id] < r.maxLevel && s.iron >= getResearchCostIron(r.id, s.researchLevels[r.id]));
    this.elBadgeArmory.classList.toggle('hidden', !canStartResearch);
    this.elBadgeChron.classList.toggle('hidden', !(this.ctrl.hasClaimableAchievement() || this.ctrl.hasClaimableDailyOrder()));

    this.elBannerDock.classList.toggle('hidden', s.removeAds);

    const dockHash = this.computeDockHash();
    if (forceDock || dockHash !== this.lastDockHash) {
      this.lastDockHash = dockHash;
      this.renderDock();
    }
  }

  private computeDockHash(): string {
    const s = this.ctrl.state;
    if (this.activeTab === 'fortress') {
      const affordBits = UPGRADE_DEFS.map((u) => {
        const lv = s.upgrades[u.id];
        const cost = this.ctrl.buyMult === 'max' ? getMaxAffordable(u.id, lv, s.gold).count : s.gold >= getBulkUpgradeCost(u.id, lv, this.ctrl.buyMult) ? 1 : 0;
        return `${lv}:${cost}`;
      }).join('|');
      return `f:${this.ctrl.buyMult}:${s.stats.highestWave}:${affordBits}`;
    }
    if (this.activeTab === 'armory') {
      const sec = s.activeResearch ? Math.ceil((s.activeResearch.endsAt - Date.now()) / 1000) : 0;
      return `a:${Math.floor(s.iron)}:${s.activeResearch?.id || 'none'}:${sec}:${JSON.stringify(s.researchLevels)}`;
    }
    if (this.activeTab === 'garrison') {
      return `g:${s.provinceIndex}:${s.unlockedProvinces}:${s.wave}:${s.seals}:${JSON.stringify(s.charters)}`;
    }
    return `c:${this.chronicleSub}:${s.unlockedChronicles.length}:${s.claimedAchievements.length}:${s.stats.totalKills}:${s.stats.upgradesBought}:${s.stats.tacticalsUsed}:${s.dailyOrders?.claimedIds.length || 0}`;
  }

  private renderDock(): void {
    const prevScroll = this.elDockBody.scrollTop;
    if (this.activeTab === 'fortress') this.elDockBody.innerHTML = this.buildFortressTabHtml();
    else if (this.activeTab === 'garrison') this.elDockBody.innerHTML = this.buildGarrisonTabHtml();
    else if (this.activeTab === 'armory') this.elDockBody.innerHTML = this.buildArmoryTabHtml();
    else this.elDockBody.innerHTML = this.buildChroniclesTabHtml();
    this.elDockBody.scrollTop = prevScroll;
  }

  private buildFortressTabHtml(): string {
    const s = this.ctrl.state;
    const tier = getFortressTier(s.upgrades.wall);
    const tierName = tier === 4 ? 'Imperial Keep' : tier === 3 ? 'Grand Citadel' : tier === 2 ? 'Stone Bastion' : 'Wooden Palisade';
    const passive = getPassiveGoldPerSec(s);

    let html = `
      <div class="sub-toolbar">
        <span><strong>${tierName}</strong> • +${formatNum(passive)}g/s</span>
        <div class="mult-group">
          <button class="btn-mult ${this.ctrl.buyMult === 1 ? 'active' : ''}" data-action="set-mult" data-val="1">x1</button>
          <button class="btn-mult ${this.ctrl.buyMult === 10 ? 'active' : ''}" data-action="set-mult" data-val="10">x10</button>
          <button class="btn-mult ${this.ctrl.buyMult === 'max' ? 'active' : ''}" data-action="set-mult" data-val="max">MAX</button>
        </div>
      </div>
    `;

    for (const u of UPGRADE_DEFS) {
      const lv = s.upgrades[u.id];
      const locked = s.stats.highestWave < u.unlockWave && lv === 0;
      const ms = getNextMilestone(lv);
      const msPct = Math.min(100, Math.round(((lv - ms.prev) / Math.max(1, ms.target - ms.prev)) * 100));

      let count = 1;
      let cost = 0;
      if (this.ctrl.buyMult === 'max') {
        const mx = getMaxAffordable(u.id, lv, s.gold);
        count = Math.max(1, mx.count);
        cost = mx.count > 0 ? mx.cost : getBulkUpgradeCost(u.id, lv, 1);
      } else {
        count = this.ctrl.buyMult;
        cost = getBulkUpgradeCost(u.id, lv, count);
      }
      const canBuy = !locked && s.gold >= cost;

      // Clean, single-line scannable stats — zero text wall!
      let statStr = u.counterTag || u.subtitle;
      if (u.id === 'wall') statStr = `${formatNum(getMaxWallHp(s))} HP • x${ms.mult} @ Lv ${ms.target}`;
      else if (u.id === 'treasury') statStr = `+${Math.round(lv * 18)}% Bounty • x${ms.mult} @ Lv ${ms.target}`;
      else if (u.id === 'blacksmith') statStr = `+${lv * 10}% All DPS • x${ms.mult} @ Lv ${ms.target}`;
      else if (u.id === 'royal_mint') statStr = `+${lv * 35}% Tax & Convoy`;
      else if (lv > 0) statStr = `${formatNum(getWeaponDamage(u.id, s))} DMG • ${u.counterTag || `x${ms.mult} @ Lv ${ms.target}`}`;
      else if (locked) statStr = `Unlocks Wave ${u.unlockWave}`;

      html += `
        <div class="clean-card item-card">
          <img src="./assets/sprites/icon_${u.iconKey}.png" alt="" class="item-art" />
          <div class="item-info">
            <div class="item-title-row">
              <span class="item-title">${u.name}</span>
              <span class="item-lv">Lv ${lv}</span>
            </div>
            <div class="item-sub">${statStr}</div>
            <div class="milestone-mini"><div class="milestone-mini-fill" style="width:${msPct}%"></div></div>
          </div>
          <button class="btn-gold-9slice item-buy-btn" data-action="buy-upgrade" data-id="${u.id}" ${canBuy ? '' : 'disabled'}>
            <span>${locked ? 'LOCKED' : lv === 0 ? 'BUILD' : `+${count}`}</span>
            <span class="item-buy-cost">${locked ? `W${u.unlockWave}` : `${formatNum(cost)}g`}</span>
          </button>
        </div>
      `;
    }
    return html;
  }

  private buildArmoryTabHtml(): string {
    const s = this.ctrl.state;
    let html = '';

    if (s.activeResearch) {
      const def = RESEARCH_DEFS.find((r) => r.id === s.activeResearch!.id)!;
      const now = Date.now();
      const total = Math.max(1, s.activeResearch.endsAt - s.activeResearch.startedAt);
      const remSec = Math.max(0, (s.activeResearch.endsAt - now) / 1000);
      const pct = Math.min(100, Math.round(((now - s.activeResearch.startedAt) / total) * 100));
      html += `
        <div class="clean-card">
          <div class="item-title-row">
            <span class="item-title">${def.name} Lv ${s.activeResearch.targetLevel}</span>
            <span class="item-lv">${formatDuration(remSec)}</span>
          </div>
          <div class="slim-bar-track" style="margin:7px 0;">
            <div class="bar-fill-wall" style="width:${pct}%"></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="item-sub">Continues offline</span>
            <button class="btn-crimson-9slice" style="font-size:10.5px;" data-action="boost-research">Speed Up (Ad)</button>
          </div>
        </div>
      `;
    } else {
      html += `<div class="sub-toolbar"><span>Offline Blueprints (14)</span><span><strong>${formatNum(s.iron)} Iron</strong></span></div>`;
    }

    for (const r of RESEARCH_DEFS) {
      const lv = s.researchLevels[r.id];
      const maxed = lv >= r.maxLevel;
      const cost = getResearchCostIron(r.id, lv);
      const dur = getResearchDurationSec(r.id, lv);
      const canStart = !maxed && !s.activeResearch && s.iron >= cost;
      html += `
        <div class="clean-card item-card">
          <img src="./assets/sprites/icon_${r.iconKey}.png" alt="" class="item-art" />
          <div class="item-info">
            <div class="item-title-row">
              <span class="item-title">${r.name}</span>
              <span class="item-lv">${lv}/${r.maxLevel}</span>
            </div>
            <div class="item-sub">${r.effectPerLevel} • ${maxed ? 'Max' : formatDuration(dur)}</div>
          </div>
          <button class="btn-gold-9slice item-buy-btn" data-action="start-research" data-id="${r.id}" ${canStart ? '' : 'disabled'}>
            <span>${maxed ? 'MAX' : s.activeResearch ? 'BUSY' : 'FORGE'}</span>
            <span class="item-buy-cost">${maxed ? 'DONE' : `${formatNum(cost)} Iron`}</span>
          </button>
        </div>
      `;
    }
    return html;
  }

  private buildGarrisonTabHtml(): string {
    const s = this.ctrl.state;
    const sealsPreview = getPrestigeSealsPreview(s);

    let html = `
      <div class="clean-card">
        <div class="item-title-row" style="margin-bottom:6px;">
          <span class="item-title">Campaign Prestige</span>
          <span class="item-lv">+${sealsPreview} Seals</span>
        </div>
        <button class="btn-crimson-9slice" style="width:100%;font-size:12px;" data-action="expand-prestige" ${sealsPreview > 0 ? '' : 'disabled'}>
          ${sealsPreview > 0 ? `Expand Campaign (+${sealsPreview} Royal Seals)` : 'Reach Wave 15 to Claim Seals'}
        </button>
      </div>

      <div class="section-heading">Provinces (${s.unlockedProvinces}/${PROVINCE_DEFS.length})</div>
      <div class="province-grid">
    `;

    for (const p of PROVINCE_DEFS) {
      const unlocked = p.index < s.unlockedProvinces;
      const active = p.index === s.provinceIndex;
      html += `
        <div class="clean-card prov-card">
          <img src="./assets/sprites/bg_${p.bgKey}.png" alt="" class="prov-thumb" style="${unlocked ? '' : 'filter:grayscale(0.9) brightness(0.65);'}" />
          <div class="item-title" style="font-size:12px;">${p.name}</div>
          <div class="item-sub">Gold x${p.goldMult} • Iron x${p.ironMult}</div>
          <button class="${active ? 'btn-iron-9slice' : 'btn-gold-9slice'}" style="font-size:10px;width:100%;" data-action="switch-province" data-index="${p.index}" ${unlocked && !active ? '' : 'disabled'}>
            ${active ? 'ACTIVE' : unlocked ? 'DEPLOY' : `Wave ${p.unlockWaveReq}`}
          </button>
        </div>
      `;
    }

    html += `</div><div class="section-heading">Royal Charters (${formatNum(s.seals)} Seals)</div>`;

    for (const c of CHARTER_DEFS) {
      const lv = s.charters[c.id];
      const maxed = lv >= c.maxLevel;
      const cost = getCharterCostSeals(c.id, lv);
      const canBuy = !maxed && s.seals >= cost;
      html += `
        <div class="clean-card item-card">
          <img src="./assets/sprites/icon_${c.iconKey}.png" alt="" class="item-art" />
          <div class="item-info">
            <div class="item-title-row">
              <span class="item-title">${c.name}</span>
              <span class="item-lv">${lv}/${c.maxLevel}</span>
            </div>
            <div class="item-sub">${c.bonusPerLevelLabel}</div>
          </div>
          <button class="btn-gold-9slice item-buy-btn" data-action="buy-charter" data-id="${c.id}" ${canBuy ? '' : 'disabled'}>
            <span>${maxed ? 'MAX' : 'SEAL'}</span>
            <span class="item-buy-cost">${maxed ? 'DONE' : `${cost} Seals`}</span>
          </button>
        </div>
      `;
    }
    return html;
  }

  private buildChroniclesTabHtml(): string {
    const s = this.ctrl.state;
    let html = `
      <div class="sub-toolbar">
        <div class="mult-group" style="width:100%;">
          <button class="btn-mult ${this.chronicleSub === 'orders' ? 'active' : ''}" style="flex:1;" data-action="chron-sub" data-sub="orders">Orders</button>
          <button class="btn-mult ${this.chronicleSub === 'codex' ? 'active' : ''}" style="flex:1;" data-action="chron-sub" data-sub="codex">Codex ${s.unlockedChronicles.length}/${CHRONICLE_ENTRIES.length}</button>
          <button class="btn-mult ${this.chronicleSub === 'achievements' ? 'active' : ''}" style="flex:1;" data-action="chron-sub" data-sub="achievements">Feats</button>
          <button class="btn-mult ${this.chronicleSub === 'stats' ? 'active' : ''}" style="flex:1;" data-action="chron-sub" data-sub="stats">Stats</button>
        </div>
      </div>
    `;

    if (this.chronicleSub === 'orders') {
      for (const ord of DAILY_ORDERS) {
        const prog = this.ctrl.getDailyOrderProgress(ord.id);
        const pct = Math.min(100, Math.round((prog.cur / prog.target) * 100));
        html += `
          <div class="clean-card item-card">
            <img src="./assets/sprites/icon_scroll.png" alt="" class="item-art" />
            <div class="item-info">
              <div class="item-title-row">
                <span class="item-title">${ord.title}</span>
                <span class="item-lv">${prog.cur}/${prog.target}</span>
              </div>
              <div class="item-sub">${ord.description}</div>
              <div class="milestone-mini"><div class="milestone-mini-fill" style="width:${pct}%"></div></div>
            </div>
            <button class="btn-gold-9slice item-buy-btn" data-action="claim-order" data-id="${ord.id}" ${prog.ready ? '' : 'disabled'}>
              <span>${prog.claimed ? 'DONE' : prog.ready ? 'CLAIM' : 'ACTIVE'}</span>
              <span class="item-buy-cost">+${ord.rewardIron}Ir${ord.rewardSeals > 0 ? ` +${ord.rewardSeals}S` : ''}</span>
            </button>
          </div>
        `;
      }
    } else if (this.chronicleSub === 'codex') {
      html += `<div class="chronicle-grid">`;
      for (const entry of CHRONICLE_ENTRIES) {
        const unlocked = s.unlockedChronicles.includes(entry.id);
        let imgSrc = `./assets/sprites/${entry.spriteKey}.png`;
        let artStyle = '';
        if (entry.isSheet) {
          const map: Record<string, string> = {
            archer: 'unit_archer_sheet.png',
            knight: 'unit_knight_sheet.png',
            footman: 'enemy_footman_sheet.png',
            shield: 'enemy_shield_sheet.png',
            ram: 'enemy_ram_sheet.png',
          };
          imgSrc = `./assets/sprites/${map[entry.spriteKey]}`;
          artStyle = 'object-fit:cover;object-position:left center;';
        }
        // Keep Codex concise (1 crisp sentence, zero wall of text!)
        const shortLore = entry.lore.split('.')[0] + '.';
        html += `
          <div class="clean-card chronicle-card">
            <img src="${imgSrc}" alt="" class="chronicle-art ${unlocked ? '' : 'locked'}" style="${artStyle}" />
            <div class="item-title" style="font-size:11.5px;">${unlocked ? entry.title : 'Locked'}</div>
            <div class="chronicle-lore">${unlocked ? shortLore : entry.unlockConditionLabel}</div>
          </div>
        `;
      }
      html += `</div>`;
    } else if (this.chronicleSub === 'achievements') {
      for (const a of ACHIEVEMENT_DEFS) {
        const val = Math.floor(s.stats[a.statKey]);
        const claimed = s.claimedAchievements.includes(a.id);
        const ready = !claimed && val >= a.target;
        const pct = Math.min(100, Math.round((val / a.target) * 100));
        html += `
          <div class="clean-card item-card">
            <div class="item-info">
              <div class="item-title-row">
                <span class="item-title">${a.title}</span>
                <span class="item-lv">${Math.min(val, a.target)}/${a.target}</span>
              </div>
              <div class="item-sub">${a.description}</div>
              <div class="milestone-mini"><div class="milestone-mini-fill" style="width:${pct}%"></div></div>
            </div>
            <button class="btn-gold-9slice item-buy-btn" data-action="claim-ach" data-id="${a.id}" ${ready ? '' : 'disabled'}>
              <span>${claimed ? 'DONE' : ready ? 'CLAIM' : 'LOCKED'}</span>
              <span class="item-buy-cost">+${formatNum(a.rewardGold)}g${a.rewardSeals > 0 ? ` +${a.rewardSeals}S` : ''}</span>
            </button>
          </div>
        `;
      }
    } else {
      html += `
        <div class="stat-grid">
          <div class="stat-box"><span>Highest Wave</span><strong>Wave ${s.stats.highestWave}</strong></div>
          <div class="stat-box"><span>Invaders Repelled</span><strong>${formatNum(s.stats.totalKills)}</strong></div>
          <div class="stat-box"><span>Bosses Destroyed</span><strong>${s.stats.bossesDefeated}</strong></div>
          <div class="stat-box"><span>Bosses Staggered</span><strong>${s.stats.bossesStaggered}</strong></div>
          <div class="stat-box"><span>Boulders Intercepted</span><strong>${s.stats.bouldersIntercepted}</strong></div>
          <div class="stat-box"><span>Total Gold Minted</span><strong>${formatNum(s.stats.totalGoldEarned)}</strong></div>
          <div class="stat-box"><span>Supply Carts</span><strong>${s.stats.supplyCartsClaimed}</strong></div>
          <div class="stat-box"><span>Daily Orders</span><strong>${s.stats.ordersCompleted}</strong></div>
        </div>
      `;
    }
    return html;
  }

  // =========================================================================
  // MODALS (Clean, Concise, Zero Walls of Text!)
  // =========================================================================

  private openModal(html: string): void {
    this.modalOpen = true;
    this.elModalCard.innerHTML = html;
    this.elModalBackdrop.classList.remove('hidden');
    this.elModalCard.querySelector('.modal-close')?.addEventListener('click', () => {
      audio.playUiClick();
      this.closeModal();
    });
  }

  public closeModal(): void {
    this.modalOpen = false;
    this.elModalBackdrop.classList.add('hidden');
  }

  public openDailyModal(): void {
    const s = this.ctrl.state;
    const canClaim = this.ctrl.canClaimDailyReward();
    const nextIdx = s.dailyStreakDay % 7;

    let tiles = '';
    DAILY_REWARDS.forEach((d, idx) => {
      const claimed = idx < (canClaim ? nextIdx : s.dailyStreakDay % 7 || (s.dailyStreakDay > 0 ? 7 : 0));
      const isCur = canClaim && idx === nextIdx;
      tiles += `
        <div class="daily-tile ${d.day === 7 ? 'day7' : ''} ${claimed ? 'claimed' : ''} ${isCur ? 'current' : ''}">
          <strong>${d.title}</strong>
          <span>${d.label}</span>
        </div>
      `;
    });

    this.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">7-Day Royal Provision</h2>
        <button class="modal-close">✕</button>
      </div>
      <div class="daily-grid">${tiles}</div>
      <div class="modal-btn-row">
        <button id="btn-claim-daily" class="btn-gold-9slice" ${canClaim ? '' : 'disabled'}>
          ${canClaim ? `Claim Day ${nextIdx + 1}` : 'Claimed Today'}
        </button>
      </div>
    `);
    this.elModalCard.querySelector('#btn-claim-daily')?.addEventListener('click', () => {
      if (this.ctrl.claimDailyReward()) this.closeModal();
    });
  }

  public openOfflineModal(report: OfflineReport): void {
    this.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">Offline Treasury (${formatDuration(report.cappedSec)})</h2>
        <button class="modal-close">✕</button>
      </div>
      <div class="stat-grid">
        <div class="stat-box"><span>Gold Collected</span><strong>+${formatNum(report.goldEarned)}</strong></div>
        <div class="stat-box"><span>Iron Salvaged</span><strong>+${formatNum(report.ironEarned)}</strong></div>
      </div>
      ${report.researchFinishedName ? `<div class="clean-card" style="font-size:12px;"><strong>Blueprint Done:</strong> ${report.researchFinishedName}</div>` : ''}
      <div class="modal-btn-row">
        <button id="off-claim" class="btn-iron-9slice">Claim</button>
        <button id="off-2x" class="btn-gold-9slice">Claim 2x (Ad)</button>
      </div>
    `);
    this.elModalCard.querySelector('#off-claim')?.addEventListener('click', () => {
      this.ctrl.claimOfflineEarnings(report, false);
      this.closeModal();
    });
    this.elModalCard.querySelector('#off-2x')?.addEventListener('click', async () => {
      const ok = await nativeBridge.showRewardedAd('offline_2x');
      this.ctrl.claimOfflineEarnings(report, ok);
      this.closeModal();
    });
  }

  public openBossVictoryModal(wave: number, goldBonus: number, ironBonus: number): void {
    if (this.modalOpen) return;
    this.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">Wave ${wave} Boss Shattered!</h2>
        <button class="modal-close">✕</button>
      </div>
      <div class="stat-grid">
        <div class="stat-box"><span>War Chest Gold</span><strong>+${formatNum(goldBonus)}</strong></div>
        <div class="stat-box"><span>Forged Iron</span><strong>+${formatNum(ironBonus)}</strong></div>
      </div>
      <div class="modal-btn-row">
        <button id="boss-ok" class="btn-iron-9slice">Continue</button>
        <button id="boss-2x" class="btn-gold-9slice">2x Spoils (Ad)</button>
      </div>
    `);
    this.elModalCard.querySelector('#boss-ok')?.addEventListener('click', async () => {
      audio.playUiClick();
      this.closeModal();
      await nativeBridge.tryShowNaturalInterstitial();
    });
    this.elModalCard.querySelector('#boss-2x')?.addEventListener('click', async () => {
      const ok = await nativeBridge.showRewardedAd('boss_2x');
      if (ok) {
        this.ctrl.state.gold += goldBonus;
        this.ctrl.state.iron += ironBonus;
        this.ctrl.state.stats.totalGoldEarned += goldBonus;
        this.ctrl.state.stats.totalIronEarned += ironBonus;
        audio.playCoin();
        this.showToast(`2x Boss Spoils: +${formatNum(goldBonus)}g +${ironBonus} Iron!`, 'gold');
      }
      this.closeModal();
    });
  }

  public openPrestigeConfirmModal(): void {
    const s = this.ctrl.state;
    const seals = getPrestigeSealsPreview(s);
    const nextProvIdx = Math.min(s.unlockedProvinces - 1, s.provinceIndex + 1);
    const nextProv = PROVINCE_DEFS[nextProvIdx];
    this.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">Expand Campaign</h2>
        <button class="modal-close">✕</button>
      </div>
      <p class="modal-body-text">
        Claim <strong>+${seals} Royal Seals</strong> and march into <strong>${nextProv.name}</strong> (Gold x${nextProv.goldMult}). Iron, Armory blueprints, Codex, and Royal Charters stay forever.
      </p>
      <div class="modal-btn-row">
        <button class="btn-iron-9slice modal-close" style="width:auto;height:auto;border-radius:6px;">Cancel</button>
        <button id="confirm-prestige" class="btn-crimson-9slice">Claim +${seals} Seals</button>
      </div>
    `);
    this.elModalCard.querySelector('#confirm-prestige')?.addEventListener('click', async () => {
      await this.ctrl.expandCampaignPrestige(nextProvIdx);
      this.closeModal();
    });
  }

  public openStoreModal(): void {
    const owned = this.ctrl.state.removeAds;
    this.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">Royal Store</h2>
        <button class="modal-close">✕</button>
      </div>
      <div class="clean-card">
        <div class="item-title-row">
          <span class="item-title">Remove Ads Forever</span>
          <span class="item-lv">USD 4.99</span>
        </div>
        <p class="modal-body-text" style="margin:6px 0 10px;">
          Removes all banner and interstitial ads permanently while keeping optional Rewarded bonuses. Fair one-time purchase.
        </p>
        <div class="modal-btn-row">
          <button id="iap-buy" class="btn-gold-9slice" ${owned ? 'disabled' : ''}>
            ${owned ? 'OWNED' : 'Buy — USD 4.99'}
          </button>
          <button id="iap-restore" class="btn-iron-9slice">Restore</button>
        </div>
      </div>
    `);
    this.elModalCard.querySelector('#iap-buy')?.addEventListener('click', async () => {
      const ok = await nativeBridge.purchaseRemoveAds();
      if (ok) {
        this.ctrl.state.removeAds = true;
        audio.playCoin();
        this.showToast('All forced ads permanently removed!', 'gold');
        this.refreshAll(true);
        this.closeModal();
      }
    });
    this.elModalCard.querySelector('#iap-restore')?.addEventListener('click', async () => {
      const restored = await nativeBridge.restorePurchases();
      if (restored) {
        this.ctrl.state.removeAds = true;
        this.showToast('Purchase restored!', 'gold');
        this.refreshAll(true);
      } else {
        this.showToast('No previous purchase found.', 'info');
      }
    });
  }

  public openSettingsModal(): void {
    const st = this.ctrl.state.settings;
    const prov = PROVINCE_DEFS[this.ctrl.state.provinceIndex] || PROVINCE_DEFS[0];
    this.openModal(`
      <div class="modal-header">
        <h2 class="modal-title">Settings</h2>
        <button class="modal-close">✕</button>
      </div>

      <div class="setting-row">
        <span>Theme</span>
        <button id="set-theme" class="toggle-btn">${st.theme === 'light' ? 'Light Mode' : 'Dark Mode'}</button>
      </div>
      <div class="setting-row">
        <span>SFX & Voiceover</span>
        <button id="set-sfx" class="toggle-btn ${st.sfxEnabled ? 'on' : ''}">${st.sfxEnabled ? 'ON' : 'OFF'}</button>
      </div>
      <div class="setting-row">
        <span>Wind Ambience</span>
        <button id="set-amb" class="toggle-btn ${st.ambienceEnabled ? 'on' : ''}">${st.ambienceEnabled ? 'ON' : 'OFF'}</button>
      </div>
      <div class="setting-row">
        <span>Damage Numbers</span>
        <button id="set-dmg" class="toggle-btn ${st.floatingNumbers ? 'on' : ''}">${st.floatingNumbers ? 'ON' : 'OFF'}</button>
      </div>
      <div class="setting-row">
        <span>Screen Shake</span>
        <button id="set-shake" class="toggle-btn ${st.screenShake ? 'on' : ''}">${st.screenShake ? 'ON' : 'OFF'}</button>
      </div>

      <div class="modal-btn-row">
        <button id="act-rate" class="btn-gold-9slice">Rate</button>
        <button id="act-share" class="btn-iron-9slice">Share</button>
      </div>

      <div class="f7-about-box">
        <img src="./assets/brand/f7_mark.svg" alt="F7" class="f7-about-mark" />
        <div>
          <strong style="font-family:var(--font-display);font-size:13px;">Iron Keep: Siege Idle v2.1</strong>
          <p class="modal-body-text" style="font-size:11px;margin-top:2px;">
            Crafted by F7 Developer. Grounded medieval warfare with studio voiceovers and clean outdoor soundscapes.
          </p>
        </div>
      </div>

      <div class="modal-btn-row">
        <button id="act-cinema" class="btn-iron-9slice" style="font-size:11px;">Cinematic Intro</button>
        <button id="act-reset" class="btn-crimson-9slice" style="font-size:11px;">Reset Save</button>
      </div>
    `);

    this.elModalCard.querySelector('#set-theme')?.addEventListener('click', () => {
      audio.playUiClick();
      this.ctrl.updateSettings({ theme: st.theme === 'light' ? 'dark' : 'light' });
      this.openSettingsModal();
    });
    this.elModalCard.querySelector('#set-sfx')?.addEventListener('click', () => {
      this.ctrl.updateSettings({ sfxEnabled: !st.sfxEnabled });
      this.openSettingsModal();
    });
    this.elModalCard.querySelector('#set-amb')?.addEventListener('click', () => {
      this.ctrl.updateSettings({ ambienceEnabled: !st.ambienceEnabled });
      this.openSettingsModal();
    });
    this.elModalCard.querySelector('#set-dmg')?.addEventListener('click', () => {
      audio.playUiClick();
      this.ctrl.updateSettings({ floatingNumbers: !st.floatingNumbers });
      this.openSettingsModal();
    });
    this.elModalCard.querySelector('#set-shake')?.addEventListener('click', () => {
      audio.playUiClick();
      this.ctrl.updateSettings({ screenShake: !st.screenShake });
      this.openSettingsModal();
    });
    this.elModalCard.querySelector('#act-rate')?.addEventListener('click', () => {
      audio.playUiClick();
      nativeBridge.rateGame();
    });
    this.elModalCard.querySelector('#act-share')?.addEventListener('click', () => {
      audio.playUiClick();
      nativeBridge.shareGame(this.ctrl.state.wave, prov.name);
      this.showToast('Ready to share!', 'info');
    });
    this.elModalCard.querySelector('#act-cinema')?.addEventListener('click', async () => {
      audio.playUiClick();
      this.closeModal();
      await this.replayIntroFn();
    });
    this.elModalCard.querySelector('#act-reset')?.addEventListener('click', () => {
      if (confirm('Reset all Iron Keep progress?')) {
        this.ctrl.hardReset();
        this.closeModal();
      }
    });
  }
}
