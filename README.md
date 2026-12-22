# Iron Keep: Siege Idle

A high-craft, full-animation 2D portrait medieval fortress siege idle game built for **Android (Google Play APK & AAB)** and **Web/HTML5** by **F7 Developer**.

## Highlights
- **Living 60 FPS Medieval Diorama (Top 54%):** Left-anchored stronghold evolving from **Wooden Palisade -> Stone Bastion -> Grand Multi-Tower Citadel**, defended by animated battlement Archers, armored Gate Knights, swivel Ballistas, Counterweight Trebuchets, and Boiling Oil Cauldrons against waves of Footmen, Heavy Shield Bearers, Battering Rams, and Boss Siege Engines (Ironclad War Ram, Towering Siege Belfry, Warlord Heavy Catapult) every 10 waves.
- **Custom Art & 9-Slice GUI Pipeline:**
  - **Blender 5.3 Headless Bake** (`scripts/bake_medieval_gui.py`): Orthographic 9-slice carved sunlit limestone, warm oak-parchment, forged dark-iron panels, beveled gold/iron/crimson shield buttons, progress bar bezels, and heraldic dock tabs.
  - **Nano Banana Hand-Painted Sprites** (`scripts/process_sprites.py`): Grounded non-magic historical medieval sunlit valley & province backdrops, fortress evolution tiers, modular siege engines, 4-frame connected-component normalized unit/enemy animation sheets, boss siege engines, and heraldic stat icons.
- **Multi-Layered Idle Progression:**
  - **Fortress Tree** with `x1 / x10 / MAX` buying and `2x–5x` milestone spikes at Lv 10 / 25 / 50 / 100 / 150 / 200.
  - **Active On-Screen Mini-Events:** Tap passing Supply Carts for Gold & Iron bursts; trigger manual Tactical Commands (*Arrow Storm*, *Trebuchet Barrage*, *Knight Charge*); unlockable `1x / 2x / 3x` speed.
  - **Royal Armory Engineering Lab:** Time-based Iron research queue that advances even offline.
  - **Campaign Expansion Prestige:** Unlock 4 sunlit Stronghold Provinces (*Green Valley Keep*, *Azure Coastal Fort*, *Highland Mountain Pass*, *Sunstone Desert Citadel*) and permanent Royal Charters (zero paid gacha/gambling, zero magic/occult).
  - **Siege Chronicles Codex**, 12 Achievements, and 7-Day Daily Rewards.
- **Clean Historical Audio:** Outdoor wind ambience & procedural medieval combat/UI SFX (bowstrings, steel clashes, boulder impacts, coin clinks) with zero instrumental BGM and separate volume/mute controls.
- **F7 Developer Standards:**
  - Default English & **Light Mode** default + Light/Dark Theme Settings, justified narrative text, minimal scrolling.
  - **Sequential Dual Splash Screen:** Game Title Logo (`Iron Keep: Siege Idle`) followed by the official **F7 Developer** portrait brand splash video.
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
