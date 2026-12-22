# Iron Keep: Siege Idle — Architecture, Economy Math & Asset Manifest

## 1. Visual & Technical Architecture
- **Target Platform:** Android APK & Google Play AAB (API 24–35) via Capacitor 6 + Native Kotlin AdMob & Google Play Billing plugins; simultaneously ships as a lightweight Web/HTML5 bundle (`dist/`).
- **Viewport Layout (Portrait 9:16, Minimal Scrolling):**
  - **Top ~58% (`#battlefield-stage`):** Full-animation 60 FPS HTML5 Canvas 2D medieval siege diorama. Left-anchored evolving fortress wall (`x: 0..34%` of canvas width) repelling waves of approaching siege troops, battering rams, and towering boss siege engines from the right (`x: 100% -> 34%`).
  - **Top Floating HUD Overlay:** Compact carved-iron & parchment ribbon showing Gold, Iron Ingots, Royal Seals, Wave / Province banner, Wall Integrity bar, Speed toggle (`1x / 2x / 3x`), and quick-access Settings / Daily Rewards / Shop buttons (strict SafeArea top inset).
  - **Tactical Command Strip:** 3 tactile shield buttons anchored at the bottom edge of the diorama (`Arrow Storm`, `Trebuchet Barrage`, `Knight Charge`) with live cooldown rings, plus interactive tap targets for passing **Supply Carts** on the siege road.
  - **Bottom ~42% (`#control-dock`):** Custom Blender-baked 9-slice carved-limestone, parchment, and forged-iron tabbed control dock with 4 tabs:
    1. **Fortress** — Core Tactical Defense Tree (Wall Fortification, Archer Volley, Trebuchet Power, Ballista Pierce, Boiling Oil Cauldron, Gate Knight Strength, Treasury Income) with `x1 / x10 / MAX` buy toggles and 2x–3x milestone bars at Lv 10 / 25 / 50 / 100 / 150 / 200.
    2. **Garrison** — Active Tactical Command upgrades, Fortress Evolution tier milestones (Wooden Palisade -> Stone Bastion -> Grand Citadel), and Province Campaign Expansion Prestige (4 Provinces + Royal Charter permanent perks).
    3. **Armory Lab** — Royal Armory & Offline Engineering Queue (time-based siege engineering research that progresses even offline: War Speed 2x/3x, Auto-Repair Masons, Forged Steel Bolts, Extra Watchtower Slots, Flaming Pitch Cauldrons, Supply Convoy Escorts, Master Siegecraft).
    4. **Chronicles** — Illustrated Siege Chronicles Codex (unlockable enemy, siege engine, and fortress entries), Achievements tracker, 7-Day Daily Rewards, and Campaign Statistics.
  - **Bottom AdMob Banner Slot:** Reserved SafeArea-aware 50dp banner dock (hidden & reclaimed immediately when `removeAds === true`), guaranteed never to overlap native Android system navigation bars.

## 2. Economy Math & Pacing Curve
Designed for an instant Minute-1 hook and smooth multi-week progression without walls or runaway NaN inflation:

### Core Upgrade Formulas
For upgrade `u` at level `L` (`0`-indexed for unlockables, `1`-indexed for starting defenses):
- **Cost:** `Cost(L) = floor(baseCost * (growth ^ L))`
  - Wall Fortification: `baseCost = 15`, `growth = 1.15`, `+35 HP/lv`, unlocks Stone Bastion at Lv 15, Grand Citadel at Lv 45.
  - Archer Volley: `baseCost = 12`, `growth = 1.145`, `baseDps = 6`, `+4.2/lv` (fires 1->5 simultaneous arcing arrows as tier rises).
  - Gate Knights: `baseCost = 40`, `growth = 1.155`, `baseDps = 14`, `+10/lv`, intercepts enemies near the gate & reduces wall incoming damage.
  - Ballista Pierce: `baseCost = 110`, `growth = 1.16`, `baseDps = 28`, `+22/lv`, pierces armored shields (`+50%` vs Shield Bearers & Rams).
  - Trebuchet Power: `baseCost = 320`, `growth = 1.165`, `baseDps = 65`, `+52/lv`, heavy AoE flaming boulder splash (`radius = 85px`).
  - Boiling Oil Cauldron: `baseCost = 900`, `growth = 1.17`, `baseDps = 120`, `+95/lv`, periodic AoE scald at the fortress gate.
  - Treasury Tax & Ironworks: `baseCost = 55`, `growth = 1.18`, `+18% Gold & Iron bounty/lv` + passive gold/sec.

### Milestone Multipliers (Explosive Dopamine Spikes)
Every upgrade hits permanent multiplicative damage/effect spikes at:
- **Lv 10:** `x2.0`
- **Lv 25:** `x2.5`
- **Lv 50:** `x3.0`
- **Lv 100:** `x3.5`
- **Lv 150:** `x4.0`
- **Lv 200:** `x5.0`

### Wave & Enemy Scaling (Per Province `P` = 0..3)
- Province difficulty multiplier: `provScale = 1 + P * 3.8` (Green Valley = 1x, Coastal Fort = 4.8x, Mountain Pass = 16x, Desert Citadel = 55x).
- **Enemy HP at Wave `W`:** `HP(W) = round(26 * (1.175 ^ (W - 1)) * provScale * unitTypeHpMult)`
- **Enemy DPS at Wave `W`:** `DPS(W) = round(3.2 * (1.135 ^ (W - 1)) * provScale * unitTypeDmgMult)`
- **Gold Bounty per Kill:** `Gold(W) = round(7 * (1.155 ^ (W - 1)) * (1 + P * 2.2) * unitTypeGoldMult)`
- **Iron Drop:** Regular waves drop Iron on elite/siege kills (`30%` chance, scaling with wave); Boss waves (every 10th wave: 10, 20, 30...) guarantee a rich **Iron Chest** + **Royal Seal** progress!
- **Boss Siege Engines (Every 10 Waves):**
  - Wave 10, 40, 70...: **Ironclad Battering Ram** (High armor, heavy gate ramming, `7.5x` HP).
  - Wave 20, 50, 80...: **Timber Siege Tower** (Towering mobile assault platform, `10x` HP, drops extra archers).
  - Wave 30, 60, 90...: **Warlord Catapult Engine** (Long-range siege bombardier, `13x` HP, launches stones at wall).
- **Zero Soft-Lock Loop:** If Wall Integrity reaches `0`, the garrison triggers a dramatic *Regroup & Fortify* recovery (drops back 1 wave, restores 100% Wall HP, retains all Gold/Iron/Research/Chronicles, and lets the player farm & upgrade before retrying the Boss wave!).

### Campaign Expansion Prestige (Royal Charters)
- Unlocked after defeating Wave 20 (or clearing Province Milestone Wave 30/50/80):
- Expanding to a new **Stronghold Province** resets tactical Gold & Fortress upgrade levels in exchange for permanent **Royal Seals** (`floor((highestWave / 10)^1.45 * (1 + provinceIndex * 0.75))`), permanently unlocking the next sunlit biome backdrop (Green Valley -> Coastal Fort -> Mountain Pass -> Desert Citadel) and spendable in **Royal Charter Perks** (Permanent Garrison Might, Master Masonry, Royal Mint, Iron Smelting, Tactical CDR, Siege Engineers).
- **100% Halal & Grounded:** Zero magic, zero occult/superstition, zero paid gacha/lootboxes, zero instrumental music (nature wind/banner ambience + crisp medieval wood/iron/bow/impact SFX).

## 3. Asset Manifest Summary
### Blender 5.3 Baked 9-Slice GUI & Chrome (`public/assets/ui/`)
1. `panel_stone_9slice.png` (256x256, 32px bevel slice) — Carved sunlit limestone & forged-iron outer dock/modal frame.
2. `panel_parchment_9slice.png` (256x256, 28px slice) — Warm parchment card inset with subtle brass corner rivets for upgrade rows.
3. `panel_dark_iron_9slice.png` (256x256, 32px slice) — Forged dark iron frame for Dark Theme & HUD banners.
4. `btn_shield_gold_9slice.png` (256x128, 28px slice) — Tactile beveled brass/gold medieval upgrade button.
5. `btn_shield_iron_9slice.png` (256x128, 28px slice) — Beveled forged-steel secondary/disabled button.
6. `btn_shield_crimson_9slice.png` (256x128, 28px slice) — Heraldic crimson-steel tactical command / boss button.
7. `bar_frame_9slice.png` (256x64, 18px slice) — Forged iron banner frame for Wall Integrity, Wave Progress & Research timers.
8. `tab_banner_active.png` & `tab_banner_idle.png` (192x96) — Beveled heraldic shield tabs for the Bottom Dock.

### Nano Banana (`image-generator`) Hand-Painted Medieval Sprites (`public/assets/sprites/`)
1. `bg_green_valley.png` — Sunlit medieval green valley battlefield, rolling hills, bright sky, dirt siege road (portrait-friendly wide band for top 60% diorama).
2. `bg_coastal_fort.png`, `bg_mountain_pass.png`, `bg_desert_citadel.png` — Province prestige backdrops (100% sunlit daylight historical landscapes).
3. `fortress_tiers.png` — 3-tier evolving fortress wall & keep sheet (Wooden Palisade, Stone Bastion, Grand Multi-Tower Citadel).
4. `siege_defenses.png` — Modular fortress weapon pack (Mounted Trebuchet, Heavy Ballista, Boiling Oil Cauldron, Banner Pennant).
5. `unit_archer_sheet.png` — 4-frame uniform grid (Archer drawing & loosing arrow, modest steel helm & tunic).
6. `unit_knight_sheet.png` — 4-frame uniform grid (Armored Gate Knight marching & swinging broadsword/shield).
7. `enemy_footman_sheet.png` — 4-frame uniform grid (Invader Footman advancing & striking with axe/spear).
8. `enemy_shield_sheet.png` — 4-frame uniform grid (Heavy Shield Bearer marching behind tower shield).
9. `enemy_ram_sheet.png` — 4-frame uniform grid (Rolling Battering Ram pushing & slamming).
10. `boss_siege_engines.png` — 3 towering Boss Siege Engines (Ironclad War Ram, Towering Timber Siege Tower, Warlord Heavy Catapult).
11. `vfx_and_props.png` — Supply Wagon cart, flaming boulder, arrow volley, impact burst, wood splinters, heraldic stat icons (Gold Coin, Iron Ingot, Royal Seal, Shield, Sword, Bow, Trebuchet, Gear).
12. `game_logo.png` — "Iron Keep: Siege Idle" medieval heraldic crest & title art for Splash 1.
13. `app_icon.png` — 1024x1024 premium Android Adaptive App Icon (sunlit stone citadel tower + crossed sword & shield crest).

### Official F7 Developer Brand Assets (`public/assets/brand/`)
- `f7_splash_portrait_silent.mp4` — Official silent portrait video from `G:\My Drive\F7 Developer - Content\F7 Brand\Splash Screen Video\App-Ready\f7_splash_portrait_720x1280_silent.mp4`.
- `f7_splash_final_portrait.png` — Static fallback frame from `Extras & Source\f7_splash_final_frame_portrait_1080x1920.png`.
- `f7_mark.svg` — Official F7 Developer vector mark.
