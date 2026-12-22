import http from 'http';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
// Use puppeteer-core bundled inside marketing/remotion/node_modules
const puppeteer = require('../marketing/remotion/node_modules/puppeteer-core');

const DIST_DIR = path.resolve('c:/Iron Keep Idle/dist');
const OUT_DIR = path.resolve('c:/Iron Keep Idle/marketing/remotion/public/captures');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(4199, '127.0.0.1', () => resolve(server));
  });
}

function quickHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildSave(overrides) {
  const now = Date.now();
  const base = {
    version: 2,
    savedAt: now,
    onboardingDone: true,
    introSeen: true,
    removeAds: true,
    provinceIndex: 0,
    unlockedProvinces: 8,
    wave: 14,
    highestWave: 48,
    highestWaveByProvince: [28, 34, 40, 44, 52, 60, 68, 72],
    farmingBoss: false,
    gold: 184500,
    iron: 640,
    seals: 42,
    totalSealsEarned: 118,
    wallHp: 18500,
    speedMult: 2,
    buyMult: 1,
    upgrades: {
      wall: 32,
      archers: 38,
      knights: 26,
      treasury: 24,
      ballista: 22,
      pikemen: 18,
      trebuchet: 20,
      boiling_oil: 14,
      fire_archers: 12,
      blacksmith: 16,
      mangonel: 10,
      siege_mortar: 8,
      royal_guard: 6,
      royal_mint: 8,
    },
    researchLevels: {
      war_drums_speed: 2,
      master_masons: 4,
      forged_bolts: 3,
      extra_watchtowers: 2,
      alchemical_pitch: 2,
      supply_escorts: 2,
      siege_engineering: 2,
      reinforced_portcullis: 2,
      composite_longbows: 2,
      counterweight_pulleys: 2,
      serrated_broadheads: 2,
      field_chirurgeons: 1,
      royal_cartographers: 2,
      siege_logistics: 2,
    },
    activeResearch: {
      id: 'forged_bolts',
      startedAt: now - 42000,
      endsAt: now + 38000,
      targetLevel: 4,
    },
    charters: {
      garrison_might: 5,
      royal_masonry: 4,
      crown_treasury: 4,
      iron_foundry: 3,
      tactical_command: 3,
      offline_stewards: 2,
      boss_slayers: 4,
      siege_fortitude: 3,
      swift_volleys: 3,
      master_forgers: 2,
      rally_heralds: 2,
      imperial_charter: 2,
    },
    tacticalCooldowns: {
      arrow_storm: 0,
      trebuchet_barrage: 0,
      knight_charge: 0,
      boiling_deluge: 0,
      steel_volley: 0,
      war_horn_rally: 0,
    },
    dailyStreak: 4,
    lastDailyClaimDate: '2026-12-21',
    dailyOrdersDate: '2026-12-22',
    dailyOrdersProgress: { kills: 86, upgrades: 18, tacticals: 6, bosses: 2 },
    dailyOrdersClaimed: ['kills'],
    unlockedChronicles: [
      'keep_tier1', 'keep_tier2', 'keep_tier3', 'enemy_footman', 'enemy_shield', 'enemy_ram',
      'boss_war_ram', 'boss_siege_tower', 'boss_war_catapult', 'prov_0', 'prov_1', 'prov_2', 'prov_3'
    ],
    claimedAchievements: ['first_blood', 'wave_10', 'tier_2', 'boss_1'],
    stats: {
      totalKills: 1420,
      bossesDefeated: 14,
      totalGoldEarned: 9850000,
      totalIronEarned: 4200,
      upgradesBought: 312,
      tacticalsUsed: 48,
      cartsClaimed: 22,
      prestiges: 5,
      researchCompleted: 26,
      bouldersIntercepted: 9,
      bossesStaggered: 6,
    },
    settings: {
      theme: 'light',
      sfxVolume: 0,
      ambienceVolume: 0,
      muted: true,
      screenShake: false,
      floatingNumbers: true,
    },
    ...overrides,
  };
  const payload = JSON.stringify(base);
  return JSON.stringify({ checksum: quickHash(payload), payload });
}

const SCENES = [
  {
    file: 'cap_01_action.png',
    save: buildSave({ provinceIndex: 0, wave: 14, upgrades: { wall: 34, archers: 36, knights: 25, treasury: 22, ballista: 20, pikemen: 16, trebuchet: 18, boiling_oil: 12, fire_archers: 8, blacksmith: 14, mangonel: 6, siege_mortar: 4, royal_guard: 4, royal_mint: 5 } }),
    tab: null,
    tacticalClicks: ['arrow_storm'],
    waitMs: 2600,
  },
  {
    file: 'cap_02_citadel.png',
    save: buildSave({ provinceIndex: 7, wave: 54, gold: 48200000, iron: 4850, seals: 164, upgrades: { wall: 96, archers: 112, knights: 88, treasury: 74, ballista: 72, pikemen: 64, trebuchet: 68, boiling_oil: 52, fire_archers: 56, blacksmith: 62, mangonel: 48, siege_mortar: 42, royal_guard: 38, royal_mint: 34 } }),
    tab: null,
    tacticalClicks: ['war_horn_rally'],
    waitMs: 2400,
  },
  {
    file: 'cap_03_boss.png',
    save: buildSave({ provinceIndex: 1, wave: 20, speedMult: 1, gold: 12400, iron: 92, seals: 8, upgrades: { wall: 26, archers: 14, knights: 10, treasury: 10, ballista: 8, pikemen: 6, trebuchet: 6, boiling_oil: 4, fire_archers: 0, blacksmith: 4, mangonel: 0, siege_mortar: 0, royal_guard: 0, royal_mint: 0 } }),
    tab: null,
    tacticalClicks: [],
    waitMs: 1800,
  },
  {
    file: 'cap_04_tactical.png',
    save: buildSave({ provinceIndex: 0, wave: 24, upgrades: { wall: 60, archers: 62, knights: 44, treasury: 38, ballista: 36, pikemen: 30, trebuchet: 34, boiling_oil: 26, fire_archers: 22, blacksmith: 28, mangonel: 18, siege_mortar: 14, royal_guard: 12, royal_mint: 12 } }),
    tab: null,
    tacticalClicks: ['war_horn_rally', 'arrow_storm', 'trebuchet_barrage'],
    waitMs: 700,
  },
  {
    file: 'cap_05_armory.png',
    save: buildSave({ provinceIndex: 2, wave: 34, gold: 845000, iron: 1420, seals: 56, upgrades: { wall: 64, archers: 66, knights: 46, treasury: 42, ballista: 38, pikemen: 32, trebuchet: 36, boiling_oil: 28, fire_archers: 26, blacksmith: 30, mangonel: 20, siege_mortar: 16, royal_guard: 14, royal_mint: 14 } }),
    tab: 'armory',
    tacticalClicks: [],
    waitMs: 2200,
  },
  {
    file: 'cap_06_garrison.png',
    save: buildSave({ provinceIndex: 5, wave: 42, gold: 4250000, iron: 2680, seals: 84, upgrades: { wall: 78, archers: 82, knights: 60, treasury: 54, ballista: 50, pikemen: 42, trebuchet: 46, boiling_oil: 36, fire_archers: 34, blacksmith: 40, mangonel: 28, siege_mortar: 24, royal_guard: 22, royal_mint: 20 } }),
    tab: 'garrison',
    tacticalClicks: [],
    waitMs: 2200,
  },
  {
    file: 'cap_07_chronicles.png',
    save: buildSave({ provinceIndex: 3, wave: 28, gold: 612000, iron: 940, seals: 36, upgrades: { wall: 56, archers: 58, knights: 42, treasury: 36, ballista: 32, pikemen: 28, trebuchet: 30, boiling_oil: 22, fire_archers: 20, blacksmith: 24, mangonel: 16, siege_mortar: 12, royal_guard: 10, royal_mint: 10 } }),
    tab: 'chronicles',
    tacticalClicks: [],
    waitMs: 2200,
  },
  {
    file: 'cap_08_darkmode.png',
    save: buildSave({
      provinceIndex: 2,
      wave: 36,
      gold: 1320000,
      iron: 1640,
      seals: 62,
      settings: { theme: 'dark', sfxVolume: 0, ambienceVolume: 0, muted: true, screenShake: false, floatingNumbers: true },
      upgrades: { wall: 68, archers: 70, knights: 52, treasury: 44, ballista: 40, pikemen: 34, trebuchet: 38, boiling_oil: 28, fire_archers: 26, blacksmith: 32, mangonel: 22, siege_mortar: 18, royal_guard: 16, royal_mint: 14 },
    }),
    tab: null,
    tacticalClicks: ['steel_volley'],
    waitMs: 2200,
  },
];

async function run() {
  const server = await startServer();
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required'],
  });

  try {
    for (const sc of SCENES) {
      const page = await browser.newPage();
      await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

      // Inject save before page loads & auto-hide dual splash immediately for crisp gameplay capture
      await page.evaluateOnNewDocument((saveStr) => {
        localStorage.setItem('ironkeep_siege_save_v1', saveStr);
        localStorage.removeItem('ironkeep_siege_save_backup_v1');
      }, sc.save);

      await page.goto('http://127.0.0.1:4199/', { waitUntil: 'networkidle0' });

      // Cleanly tap through dual splash so GameController boots & canvas resizes properly!
      for (let attempt = 0; attempt < 18; attempt++) {
        const done = await page.evaluate(() => {
          const ov = document.getElementById('splash-overlay');
          if (!ov || ov.classList.contains('hidden')) return true;
          const sg = document.getElementById('splash-game');
          const sf = document.getElementById('splash-f7');
          if (sg && !sg.classList.contains('hidden')) sg.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
          if (sf && !sf.classList.contains('hidden')) sf.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
          return false;
        });
        if (done) break;
        await new Promise((r) => setTimeout(r, 350));
      }

      // Skip cinematic intro or onboarding if shown
      await page.evaluate(() => {
        const btn = document.getElementById('btn-cinema-enter');
        if (btn) btn.click();
        const ob = document.getElementById('onboarding-overlay');
        if (ob) ob.classList.add('hidden');
      });

      // Wait for battlefield & waves to march into rich action
      await new Promise((r) => setTimeout(r, 2600));

      if (sc.tab) {
        await page.evaluate((tabName) => {
          const btn = document.querySelector(`.dock-tab[data-tab="${tabName}"]`);
          if (btn) btn.click();
        }, sc.tab);
      }

      if (sc.tacticalClicks.length > 0) {
        for (const tid of sc.tacticalClicks) {
          await page.evaluate((id) => {
            const btn = document.querySelector(`.tac-medallion[data-tac="${id}"]`);
            if (btn && !btn.disabled) btn.click();
          }, tid);
          await new Promise((r) => setTimeout(r, 140));
        }
      }

      await new Promise((r) => setTimeout(r, sc.waitMs));

      // Hide any transient toast or modal that might cover the hero shot
      await page.evaluate(() => {
        const toast = document.getElementById('toast-host');
        if (toast) toast.innerHTML = '';
        const modal = document.getElementById('modal-backdrop');
        if (modal) modal.classList.add('hidden');
      });

      const outPath = path.join(OUT_DIR, sc.file);
      await page.screenshot({ path: outPath, type: 'png' });
      console.log('Captured:', sc.file);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
