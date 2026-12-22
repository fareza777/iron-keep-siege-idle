// Full-Lifecycle Economy & Combat Progression Audit for Iron Keep: Siege Idle
// Tests Early (Prov 1 W1-20), Mid (Prov 2-4), and Endgame (Prov 5-8 up to W120+)
import fs from 'fs';

// Load exact live formulas directly from compiled/source config by reading TS logic?
// Even cleaner: keep exact 1:1 mirror of src/game/config.ts formulas and verify via tsx/node!
// Actually we can compile config.ts with esbuild (already in node_modules!) and import the REAL config.ts directly!!
import { buildSync } from 'esbuild';
import path from 'path';
import { pathToFileURL } from 'url';

const tmpOut = path.resolve('scripts/.sim_config.mjs');
buildSync({
  entryPoints: ['src/game/config.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: tmpOut,
});

const cfg = await import(pathToFileURL(tmpOut).href + '?t=' + Date.now());

function simulateProvinceRun(state, targetWaves, label) {
  const logs = [];
  let totalTimeSec = 0;
  let regroups = 0;
  let wins = 0;
  let stuckCount = 0;
  let minWallPct = 100;
  let bossClearTimes = [];
  let normalClearTimes = [];

  for (let iter = 0; iter < targetWaves * 3 && state.wave <= targetWaves; iter++) {
    const w = state.wave;
    const isBoss = w % 10 === 0;
    const enemies = isBoss ? 6 : Math.min(18, 6 + Math.floor(w * 0.45));
    const avgHpMult = isBoss ? 2.1 : w >= 6 ? 1.55 : w >= 3 ? 1.3 : 1.0;
    const bossHpMult = isBoss ? (w % 30 === 0 ? 24.0 : w % 20 === 0 ? 20.0 : 16.0) : 0;

    const totalWaveHp =
      enemies * cfg.getWaveEnemyHp(w, state.provinceIndex, avgHpMult) +
      (isBoss ? cfg.getWaveEnemyHp(w, state.provinceIndex, bossHpMult) : 0);

    const dps = Math.max(1, cfg.getTotalGarrisonDps(state));
    // Active player uses tactical skills on boss waves (+35% effective burst DPS)
    const effectiveDps = dps * (isBoss ? 1.35 : 0.92);
    const clearTime = Math.min(90, Math.max(6, totalWaveHp / effectiveDps));

    // Enemy incoming DPS during the portion of wave they reach the gate
    const baseEnemyDps = cfg.getWaveEnemyDps(w, state.provinceIndex, isBoss ? 2.8 : 1.35);
    const mitigation = 1 - cfg.getWallDamageReduction(state);
    const contactRatio = isBoss ? 0.62 : 0.42;
    const maxWall = cfg.getMaxWallHp(state);
    const wallRegen = cfg.getWallRegenPerSec(state) * clearTime;
    const incomingDmg = baseEnemyDps * clearTime * contactRatio * mitigation * (isBoss ? 1.45 : 1.1);
    const netDmg = Math.max(0, incomingDmg - wallRegen);
    const wallRemainingPct = Math.max(0, ((maxWall - netDmg) / maxWall) * 100);
    minWallPct = Math.min(minWallPct, wallRemainingPct);

    // Wave gold + passive gold during wave
    const killGold =
      enemies * cfg.getWaveEnemyGold(w, state, isBoss ? 2.2 : 1.25) +
      (isBoss ? cfg.getWaveEnemyGold(w, state, 10.0) : 0);
    const passiveGold = cfg.getPassiveGoldPerSec(state) * clearTime;
    const ironEarned = Math.round((enemies * 0.35 + (isBoss ? 6 + w * 0.4 : 0)) * cfg.getIronMult(state));

    const won = netDmg < maxWall && clearTime < 55;
    totalTimeSec += clearTime;

    if (won) {
      wins++;
      stuckCount = 0;
      state.gold += killGold + passiveGold;
      state.iron += ironEarned;
      state.stats.totalKills += enemies;
      if (isBoss) bossClearTimes.push(clearTime);
      else normalClearTimes.push(clearTime);
      if (w === 1 || w === 5 || w === 10 || w === 15 || w === 20 || w === 30 || w === 45 || w === 60 || w === targetWaves) {
        logs.push(
          `  W${String(w).padStart(3)} ${isBoss ? '[BOSS]' : '      '} | Clear ${clearTime.toFixed(1).padStart(4)}s | DPS ${Math.round(dps).toLocaleString().padStart(10)} | WallRem ${wallRemainingPct.toFixed(0).padStart(3)}% | Gold ${Math.round(state.gold).toLocaleString()}`
        );
      }
      state.wave++;
      state.stats.highestWave = Math.max(state.stats.highestWave, state.wave);
      // Unlock provinces
      for (const p of cfg.PROVINCE_DEFS) {
        if (state.stats.highestWave >= p.unlockWaveReq && state.unlockedProvinces < p.index + 1) {
          state.unlockedProvinces = p.index + 1;
        }
      }
    } else {
      regroups++;
      stuckCount++;
      // Farm partial kills before regrouping
      state.gold += (killGold * 0.65) + passiveGold;
      state.iron += Math.max(1, Math.round(ironEarned * 0.5));
      if (state.wave > 1) state.wave--;
      if (stuckCount >= 8) {
        logs.push(`  [STUCK] Wall/DPS wall at Wave ${w}! Clear=${clearTime.toFixed(1)}s, NetDmg=${Math.round(netDmg)} vs Wall=${maxWall}`);
        break;
      }
    }

    // Smart player buys upgrades (prioritizing balanced Wall + highest-value affordable upgrades)
    for (let buys = 0; buys < 15; buys++) {
      // If wall took > 35% dmg, prioritize wall or defensive units
      if (wallRemainingPct < 65) {
        const wc = cfg.getUpgradeCost('wall', state.upgrades.wall);
        if (state.gold >= wc) {
          state.gold -= wc;
          state.upgrades.wall++;
          continue;
        }
      }
      let bestId = null;
      let bestCost = Infinity;
      for (const u of cfg.UPGRADE_DEFS) {
        if (state.stats.highestWave < u.unlockWave && state.upgrades[u.id] === 0) continue;
        const c = cfg.getUpgradeCost(u.id, state.upgrades[u.id]);
        if (c <= state.gold && c < bestCost) {
          bestCost = c;
          bestId = u.id;
        }
      }
      if (!bestId) break;
      state.gold -= bestCost;
      state.upgrades[bestId]++;
    }

    // Spend Iron on affordable Armory research periodically
    for (const r of cfg.RESEARCH_DEFS) {
      const lv = state.researchLevels[r.id];
      if (lv >= r.maxLevel) continue;
      const ic = cfg.getResearchCostIron(r.id, lv);
      if (state.iron >= ic * 1.4 && totalTimeSec > (lv + 1) * 45) {
        state.iron -= ic;
        state.researchLevels[r.id]++;
        break;
      }
    }
  }

  const avgNormal = normalClearTimes.length ? normalClearTimes.reduce((a, b) => a + b, 0) / normalClearTimes.length : 0;
  const avgBoss = bossClearTimes.length ? bossClearTimes.reduce((a, b) => a + b, 0) / bossClearTimes.length : 0;
  console.log(`\n=== ${label} (Prov ${state.provinceIndex + 1}: ${cfg.PROVINCE_DEFS[state.provinceIndex].name}) ===`);
  for (const l of logs) console.log(l);
  console.log(
    `  Summary: Reached W${state.wave - 1} in ${(totalTimeSec / 60).toFixed(1)}m | AvgNormal ${avgNormal.toFixed(1)}s | AvgBoss ${avgBoss.toFixed(1)}s | MinWall ${minWallPct.toFixed(0)}% | Regroups ${regroups} | WallLv ${state.upgrades.wall} (Tier ${cfg.getFortressTier(state.upgrades.wall)}) | Iron ${Math.round(state.iron)}`
  );
  return { reached: state.wave - 1, stuck: stuckCount >= 8, avgNormal, avgBoss, minWallPct, regroups };
}

function spendCharters(state) {
  for (let i = 0; i < 40; i++) {
    let best = null;
    let bestCost = Infinity;
    for (const c of cfg.CHARTER_DEFS) {
      const lv = state.charters[c.id];
      if (lv >= c.maxLevel) continue;
      const cost = cfg.getCharterCostSeals(c.id, lv);
      if (cost <= state.seals && cost < bestCost) {
        bestCost = cost;
        best = c.id;
      }
    }
    if (!best) break;
    state.seals -= bestCost;
    state.charters[best]++;
  }
}

function doPrestige(state, targetProvIdx) {
  const seals = cfg.getPrestigeSealsPreview(state);
  state.seals += seals;
  spendCharters(state);
  state.provinceIndex = targetProvIdx;
  state.wave = 1;
  state.gold = typeof cfg.getPrestigeStartingGold === 'function'
    ? cfg.getPrestigeStartingGold(state, targetProvIdx)
    : 55 + state.charters.crown_treasury * 35 + state.charters.imperial_charter * 60;
  for (const u of cfg.UPGRADE_DEFS) {
    state.upgrades[u.id] = u.startLevel;
  }
  state.wallHp = cfg.getMaxWallHp(state);
  console.log(`  >> PRESTIGE into Prov ${targetProvIdx + 1}: +${seals} Seals (Spent on Charters), StartGold=${Math.round(state.gold).toLocaleString()}`);
}

const state = cfg.createInitialSave();
const campaignTargets = [18, 30, 42, 56, 70, 86, 102, 115];
let anyIssue = false;

for (let p = 0; p < cfg.PROVINCE_DEFS.length; p++) {
  const res = simulateProvinceRun(state, campaignTargets[p], `CAMPAIGN STAGE ${p + 1}`);
  if (res.stuck || res.reached < campaignTargets[p] - 2 || res.regroups > 25) anyIssue = true;
  if (p < cfg.PROVINCE_DEFS.length - 1) {
    if (state.unlockedProvinces <= p + 1) {
      console.log(`  [WARN] Failed to unlock Province ${p + 2} (highestWave=${state.stats.highestWave}, req=${cfg.PROVINCE_DEFS[p + 1].unlockWaveReq})`);
      anyIssue = true;
    }
    const nextIdx = Math.min(state.unlockedProvinces - 1, p + 1);
    doPrestige(state, nextIdx);
  }
}

fs.unlinkSync(tmpOut);
console.log(`\nFinal Unlocked Provinces: ${state.unlockedProvinces} / ${cfg.PROVINCE_DEFS.length}`);
console.log(anyIssue || state.unlockedProvinces < 8 ? 'RESULT: PROGRESSION ISSUES DETECTED!' : 'RESULT: ALL 8 PROVINCES HEALTHY & CHALLENGING FROM START TO FINISH!');
if (anyIssue || state.unlockedProvinces < 8) process.exit(1);
