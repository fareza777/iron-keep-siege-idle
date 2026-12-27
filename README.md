# Iron Keep: Idle Castle Defense

A high-craft, full-animation 2D portrait medieval fortress siege idle game built for **Android (Google Play APK & AAB)** and **Web/HTML5** by **F7 Developer**.

## Highlights
- **Living 60 FPS Medieval Diorama (Top 53%):** Left-anchored stronghold evolving across 4 tiers (**Wooden Palisade → Stone Bastion → Grand Multi-Tower Citadel → Royal Imperial Keep**), with a **grounded Courtyard Trebuchet Platform** (`prop_treb_platform.png`), animated battlement Archers, Gate Knights, Rampart Halberdiers, Ballistas, Boiling Oil Cauldrons, Fire-Arrow Watchtowers, Mangonels, Stone Bombards, and Citadel Champions repelling Footmen, Heavy Shield Bearers, Battering Rams, and interactive Boss Siege Engines (*Wind-Up Stagger*, *Mid-Air Boulder Interception*, *Siege Belfry Reinforcements*) every 10 waves.
- **Custom Art & 9-Slice GUI Pipeline:**
  - **Blender 5.3 Headless Bake** (`scripts/bake_medieval_gui.py`, `scripts/bake_expansion_assets.py`): Orthographic 9-slice carved sunlit limestone, warm oak-parchment, forged dark-iron panels, Light & Dark Mode heraldic dock tabs, beveled gold/iron/crimson shield buttons, progress bar bezels, grounded Trebuchet timber/stone courtyard platform, and 3D heraldic icons.
  - **Nano Banana Hand-Painted Sprites** (`scripts/process_sprites.py`, `scripts/generate_expansion_provinces.py`): 8 sunlit historical medieval province backdrops, fortress evolution tiers, modular siege weapons, connected-component normalized 4-frame unit/enemy animation sheets, boss siege engines, and adaptive Android launcher icons.
- **2x Multi-Layered Idle Progression (v2.0.0):**
  - **14 Fortress & Garrison Defenses** with tactical counter tags, `x1 / x10 / MAX` buying, and `2x–5x` milestone spikes.
  - **6 Manual Tactical Commands** (*Arrow Storm*, *Trebuchet Barrage*, *Knight Charge*, *Boiling Deluge*, *Steel Ballista Line*, *Sunlit War Horn*) + **Sunlit Rally Meter** (+50% attack speed & 2x Gold) + **Challenge Boss** farm loop toggle.
  - **14 Royal Armory Engineering Blueprints** advancing automatically even offline (`1x / 2x / 3x` speed, Auto-Repair Masons, Reinforced Portcullis, Composite Longbows, Counterweight Pulleys, Serrated Broadheads, Garrison Stonewrights, Royal Cartographers, etc.).
  - **8 Sunlit Stronghold Provinces** & **12 Permanent Royal Charters** (zero paid gacha/gambling, zero magic/occult).
  - **Daily Siege Orders**, **22 Illustrated Siege Chronicles Codex Entries**, **24 Achievements**, and **7-Day Daily Rewards**.
- **Clean Historical Audio:** Outdoor wind ambience & procedural medieval combat/UI SFX (bowstrings, steel clashes, boulder impacts, coin clinks) with zero instrumental BGM and separate volume/mute controls.
- **F7 Developer Standards:**
  - Default English & **Light Mode** default + Light/Dark Theme Settings, justified narrative text, minimal scrolling.
  - **Sequential Dual Splash Screen:** Game Title Logo (`Iron Keep: Idle Castle Defense`) followed by the official **F7 Developer** portrait brand splash video.
  - **3-Step Interactive Onboarding**, Settings, About, Rate, Share, Achievements, and 7-Day Daily Rewards.
  - **Policy-Compliant AdMob & Play Billing (`F7NativePlugin.java`):** SafeArea-protected bottom Banner, natural-break Interstitial, voluntary Rewarded Ads, and **Remove Ads IAP (USD 4.99)** with **Restore Purchase**.
  - Bulletproof checksum-guarded auto-save with backup slot and 8–12h Offline Progression report.

## Build & Verification Commands
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Production Web/HTML5 build
npm run build

# Run economy pacing simulation
npm run sim:balance

# Sync web build into Android Capacitor project
npx cap sync android

# Build Android Debug APK, Release APK, and Google Play AAB
cd android
./gradlew assembleDebug assembleRelease bundleRelease
```

## Google Play Release Checklist
Before publishing to Google Play Console:
1. Replace the official Google AdMob Test IDs in `android/app/src/main/res/values/strings.xml` with your live F7 Developer AdMob App ID and Ad Unit IDs.
2. Create an in-app product with SKU `remove_ads_iron_keep` priced at **USD 4.99** in Google Play Console.
3. Sign `app-release.aab` with your F7 Developer Play Upload Keystore.
