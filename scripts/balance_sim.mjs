// Economy & Wave Pacing Verification Simulator for Iron Keep: Siege Idle
const MILESTONES = [
  { level: 10, mult: 2.0 },
  { level: 25, mult: 2.5 },
  { level: 50, mult: 3.0 },
  { level: 100, mult: 3.5 },
  { level: 150, mult: 4.0 },
  { level: 200, mult: 5.0 },
];

const UPGRADES = {
  wall: { baseCost: 15, growth: 1.15, unlockWave: 1 },
  archers: { baseCost: 12, growth: 1.145, unlockWave: 1 },
  knights: { baseCost: 38, growth: 1.155, unlockWave: 1 },
  treasury: { baseCost: 52, growth: 1.175, unlockWave: 1 },
  ballista: { baseCost: 110, growth: 1.16, unlockWave: 3 },
  trebuchet: { baseCost: 310, growth: 1.165, unlockWave: 5 },
  boiling_oil: { baseCost: 860, growth: 1.17, unlockWave: 8 },
};

function msMult(lv) {
  let m = 1;
  for (const ms of MILESTONES) if (lv >= ms.level) m *= ms.mult;
  return m;
}
function upgCost(id, lv) {
  return Math.floor(UPGRADES[id].baseCost * Math.pow(UPGRADES[id].growth, lv));
}
function totalDps(u) {
  const arrows = 1 + Math.min(3, Math.floor(u.archers / 15));
  const a = (7 + u.archers * 4.6) * msMult(u.archers) * (0.95 + arrows * 0.24);
  const k = u.knights > 0 ? (15 + u.knights * 10.5) * msMult(u.knights) * 0.9 : 0;
  const b = u.ballista > 0 ? (30 + u.ballista * 23) * msMult(u.ballista) * 0.65 : 0;
  const t = u.trebuchet > 0 ? (68 + u.trebuchet * 54) * msMult(u.trebuchet) * 0.42 : 0;
  const o = u.boiling_oil > 0 ? (125 + u.boiling_oil * 96) * msMult(u.boiling_oil) * 0.35 : 0;
  return a + k + b + t + o;
}
function maxWall(u) {
  return Math.round(100 + u.wall * 42 * msMult(u.wall));
}
function goldMult(u) {
  return 1 + u.treasury * 0.18 * Math.sqrt(msMult(u.treasury));
}

// Simulate an active player over 25 waves (first ~12-18 minutes)
let gold = 30;
let wave = 1;
let elapsedSec = 0;
let highestWave = 1;
const u = { wall: 1, archers: 1, knights: 0, treasury: 1, ballista: 0, trebuchet: 0, boiling_oil: 0 };

console.log("=== IRON KEEP: SIEGE IDLE — ECONOMY PACING SIMULATION ===");
for (let step = 0; step < 30; step++) {
  const isBoss = wave % 10 === 0;
  const enemies = isBoss ? 6 : Math.min(18, 6 + Math.floor(wave * 0.45));
  const avgHpMult = isBoss ? 2.3 : wave >= 6 ? 1.55 : wave >= 3 ? 1.3 : 1.0;
  const totalWaveHp = enemies * Math.round(24 * Math.pow(1.195, wave - 1) * avgHpMult) + (isBoss ? Math.round(24 * Math.pow(1.195, wave - 1) * 7.8) : 0);
  const dps = totalDps(u);
  const timeToClear = Math.max(8, totalWaveHp / (dps * 0.85));
  const enemyDps = Math.max(2, Math.round(3.2 * Math.pow(1.165, wave - 1))) * (isBoss ? 2.6 : 1.3);
  const wallHp = maxWall(u);
  const incomingDmg = enemyDps * Math.max(2, timeToClear * 0.35);

  const waveGold = Math.round(enemies * 7.5 * Math.pow(1.152, wave - 1) * goldMult(u) * (isBoss ? 2.8 : 1.25));
  gold += waveGold;
  elapsedSec += timeToClear;

  const survived = incomingDmg < wallHp * 1.15;
  if (wave === 1 || wave === 5 || wave === 10 || wave === 15 || wave === 20 || wave === 25) {
    console.log(
      `Wave ${String(wave).padStart(2)} ${isBoss ? '[BOSS]' : '      '} | Time: ${(elapsedSec / 60).toFixed(1)}m | Clear: ${timeToClear.toFixed(1)}s | DPS: ${Math.round(dps)} | Wall: ${wallHp} vs Dmg ${Math.round(incomingDmg)} | ${survived ? 'WIN' : 'REGROUP'}`
    );
  }

  if (survived) {
    wave++;
    highestWave = Math.max(highestWave, wave);
  } else {
    wave = Math.max(1, wave - 1);
  }

  // Player spends gold intelligently on cheapest available upgrades
  for (let buys = 0; buys < 12; buys++) {
    let bestId = null;
    let bestCost = Infinity;
    for (const id of Object.keys(u)) {
      if (highestWave < UPGRADES[id].unlockWave && u[id] === 0) continue;
      const c = upgCost(id, u[id]);
      if (c <= gold && c < bestCost) {
        bestCost = c;
        bestId = id;
      }
    }
    if (!bestId) break;
    gold -= bestCost;
    u[bestId]++;
  }
}

console.log(`Final State after 30 waves simulated: Highest Wave ${highestWave}, Wall Lv ${u.wall} (Tier ${u.wall >= 45 ? 3 : u.wall >= 15 ? 2 : 1}), Archers Lv ${u.archers}, Knights Lv ${u.knights}, Ballista Lv ${u.ballista}, Trebuchet Lv ${u.trebuchet}, Oil Lv ${u.boiling_oil}`);
if (highestWave < 10 || !Number.isFinite(gold)) {
  console.error("BALANCE CHECK FAILED");
  process.exit(1);
}
console.log("BALANCE CHECK PASSED!");
