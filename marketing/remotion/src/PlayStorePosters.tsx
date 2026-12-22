import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';

export interface PosterConfig {
  id: string;
  eyebrow: string;
  headlineTop: string;
  headlineBottom: string;
  subtitle: string;
  bgImage: string;
  bgTint: string;
  accentColor: string;
  captureFile: string;
  layout:
    | 'hero_action'
    | 'citadel_evolve'
    | 'boss_clash'
    | 'war_commands'
    | 'armory_lab'
    | 'eight_realms'
    | 'offline_rewards'
    | 'dual_themes';
}

export const PLAYSTORE_POSTERS: PosterConfig[] = [
  {
    id: '01_hold_the_gate',
    eyebrow: 'MEDIEVAL SIEGE IDLE',
    headlineTop: 'HOLD THE',
    headlineBottom: 'IRON GATE!',
    subtitle: 'Archers, Knights & Giant Trebuchets in 60 FPS Action',
    bgImage: 'assets/sprites/bg_green_valley.png',
    bgTint: 'linear-gradient(180deg, rgba(16,28,46,0.88) 0%, rgba(28,22,14,0.62) 48%, rgba(22,16,10,0.92) 100%)',
    accentColor: '#f6c953',
    captureFile: 'captures/cap_01_action.png',
    layout: 'hero_action',
  },
  {
    id: '02_evolve_your_citadel',
    eyebrow: 'VISUAL PROGRESSION',
    headlineTop: 'EVOLVE YOUR',
    headlineBottom: 'CITADEL',
    subtitle: 'Wooden Palisade  \u2192  Stone Keep  \u2192  Grand Citadel',
    bgImage: 'assets/sprites/bg_imperial_crown.png',
    bgTint: 'linear-gradient(180deg, rgba(34,20,12,0.88) 0%, rgba(56,36,16,0.58) 50%, rgba(22,14,8,0.92) 100%)',
    accentColor: '#ffd166',
    captureFile: 'captures/cap_02_citadel.png',
    layout: 'citadel_evolve',
  },
  {
    id: '03_crush_epic_bosses',
    eyebrow: 'EVERY 10 WAVES',
    headlineTop: 'CRUSH COLOSSAL',
    headlineBottom: 'SIEGE BOSSES',
    subtitle: 'Stagger Ironclad Rams, Belfries & War Catapults',
    bgImage: 'assets/sprites/bg_redstone_canyon.png',
    bgTint: 'linear-gradient(180deg, rgba(64,12,12,0.90) 0%, rgba(44,16,12,0.62) 50%, rgba(20,10,10,0.94) 100%)',
    accentColor: '#ff6b4a',
    captureFile: 'captures/cap_03_boss.png',
    layout: 'boss_clash',
  },
  {
    id: '04_unleash_war_commands',
    eyebrow: 'ACTIVE TACTICS',
    headlineTop: 'UNLEASH WAR',
    headlineBottom: 'COMMANDS',
    subtitle: 'Arrow Storm \u2022 Trebuchet Barrage \u2022 Knight Charge',
    bgImage: 'assets/sprites/bg_coastal_fort.png',
    bgTint: 'linear-gradient(180deg, rgba(16,32,56,0.88) 0%, rgba(28,36,48,0.58) 50%, rgba(16,18,24,0.92) 100%)',
    accentColor: '#ffba3b',
    captureFile: 'captures/cap_04_tactical.png',
    layout: 'war_commands',
  },
  {
    id: '05_forge_offline_armory',
    eyebrow: 'DEEP STRATEGY',
    headlineTop: 'FORGE & RESEARCH',
    headlineBottom: 'OFFLINE',
    subtitle: '14 Defenses & 14 Engineering Blueprints Never Stop',
    bgImage: 'assets/sprites/bg_mountain_pass.png',
    bgTint: 'linear-gradient(180deg, rgba(24,22,28,0.90) 0%, rgba(42,30,18,0.62) 50%, rgba(18,14,12,0.94) 100%)',
    accentColor: '#f3a83b',
    captureFile: 'captures/cap_05_armory.png',
    layout: 'armory_lab',
  },
  {
    id: '06_conquer_8_realms',
    eyebrow: 'CAMPAIGN PRESTIGE',
    headlineTop: 'CONQUER 8',
    headlineBottom: 'EPIC REALMS',
    subtitle: 'Unlock Stronghold Provinces & Permanent Royal Charters',
    bgImage: 'assets/sprites/bg_frostpeak.png',
    bgTint: 'linear-gradient(180deg, rgba(12,30,52,0.88) 0%, rgba(18,38,58,0.58) 50%, rgba(12,18,28,0.92) 100%)',
    accentColor: '#74d0ff',
    captureFile: 'captures/cap_06_garrison.png',
    layout: 'eight_realms',
  },
  {
    id: '07_earn_while_you_rest',
    eyebrow: 'REWARDING IDLE',
    headlineTop: 'EARN WHILE',
    headlineBottom: 'YOU REST',
    subtitle: '12H Offline Treasury, Daily Orders & Siege Chronicles',
    bgImage: 'assets/sprites/bg_desert_citadel.png',
    bgTint: 'linear-gradient(180deg, rgba(52,32,12,0.88) 0%, rgba(68,44,18,0.56) 50%, rgba(28,18,8,0.92) 100%)',
    accentColor: '#ffd452',
    captureFile: 'captures/cap_07_chronicles.png',
    layout: 'offline_rewards',
  },
  {
    id: '08_play_your_way',
    eyebrow: 'F7 DEVELOPER CRAFT',
    headlineTop: 'BUILT FOR EVERY',
    headlineBottom: 'COMMANDER',
    subtitle: 'Light & Dark Themes \u2022 Fair Play \u2022 Zero Pay-to-Win Gacha',
    bgImage: 'assets/sprites/bg_autumn_ford.png',
    bgTint: 'linear-gradient(180deg, rgba(26,20,16,0.90) 0%, rgba(44,28,18,0.62) 50%, rgba(14,12,16,0.94) 100%)',
    accentColor: '#f5c754',
    captureFile: 'captures/cap_08_darkmode.png',
    layout: 'dual_themes',
  },
];

const PhoneMockup: React.FC<{
  src: string;
  width?: number;
  rotateDeg?: number;
  glowColor?: string;
  style?: React.CSSProperties;
}> = ({ src, width = 650, rotateDeg = 0, glowColor = 'rgba(246, 201, 83, 0.35)', style }) => {
  const height = Math.round(width * (844 / 390));
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 54,
        padding: 15,
        background: 'linear-gradient(145deg, #d8b25a 0%, #5c421c 22%, #242126 52%, #7c5c26 84%, #f4d67c 100%)',
        boxShadow: `0 40px 80px rgba(0,0,0,0.72), 0 0 60px ${glowColor}, inset 0 2px 3px rgba(255,248,215,0.6)`,
        transform: `rotate(${rotateDeg}deg)`,
        position: 'relative',
        flexShrink: 0,
        ...style,
      }}
    >
      {/* Inner dark bezel */}
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 42,
          overflow: 'hidden',
          backgroundColor: '#0e0c0a',
          position: 'relative',
          border: '3px solid #121014',
        }}
      >
        <Img
          src={staticFile(src)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        {/* Subtle glass screen sheen */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(125deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 32%)',
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  );
};

const PopBadge: React.FC<{
  text: string;
  bg?: string;
  border?: string;
  color?: string;
  style?: React.CSSProperties;
}> = ({
  text,
  bg = 'linear-gradient(180deg, #b8241c, #74100c)',
  border = '#f7cf6a',
  color = '#fff8e2',
  style,
}) => (
  <div
    style={{
      position: 'absolute',
      padding: '14px 26px',
      borderRadius: 999,
      background: bg,
      border: `3px solid ${border}`,
      color,
      fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
      fontSize: 25,
      fontWeight: 900,
      letterSpacing: 1.4,
      textTransform: 'uppercase',
      boxShadow: '0 14px 30px rgba(0,0,0,0.58)',
      textShadow: '0 2px 5px rgba(0,0,0,0.85)',
      zIndex: 30,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {text}
  </div>
);

export const PlayStorePoster: React.FC<{ config: PosterConfig }> = ({ config }) => {
  return (
    <AbsoluteFill
      style={{
        width: 1080,
        height: 1920,
        overflow: 'hidden',
        backgroundColor: '#120e0a',
        fontFamily: 'Georgia, "Times New Roman", serif',
      }}
    >
      {/* Painterly Thematic Background */}
      <Img
        src={staticFile(config.bgImage)}
        style={{
          position: 'absolute',
          inset: -20,
          width: 1120,
          height: 1960,
          objectFit: 'cover',
          filter: 'blur(4px) saturate(1.15) brightness(0.76)',
        }}
      />

      {/* Rich Gradient Depth Overlay */}
      <div style={{ position: 'absolute', inset: 0, background: config.bgTint }} />

      {/* Dynamic Radiant Sunburst / Action Streaks SVG */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0, opacity: 0.22, pointerEvents: 'none' }}
      >
        <defs>
          <radialGradient id="burst" cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor={config.accentColor} stopOpacity="0.9" />
            <stop offset="100%" stopColor={config.accentColor} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="540" cy="820" r="680" fill="url(#burst)" />
        {[...Array(12)].map((_, i) => {
          const angle = (i * 30 * Math.PI) / 180;
          const x2 = 540 + Math.cos(angle) * 1200;
          const y2 = 820 + Math.sin(angle) * 1200;
          return (
            <line
              key={i}
              x1="540"
              y1="820"
              x2={x2}
              y2={y2}
              stroke={config.accentColor}
              strokeWidth="26"
              strokeOpacity="0.22"
            />
          );
        })}
      </svg>

      {/* Subtle Forged Gold Frame Accent */}
      <div
        style={{
          position: 'absolute',
          inset: 22,
          border: '2px solid rgba(246, 206, 110, 0.32)',
          borderRadius: 28,
          pointerEvents: 'none',
        }}
      />

      {/* TOP MARKETING HOOK HEADER — MASSIVE, HIGH-CONTRAST, INSTANTLY READABLE */}
      <div
        style={{
          position: 'absolute',
          top: 56,
          left: 44,
          right: 44,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          zIndex: 25,
        }}
      >
        {/* Eyebrow Pill */}
        <div
          style={{
            padding: '10px 28px',
            borderRadius: 999,
            background: 'rgba(14, 12, 10, 0.72)',
            border: `2.5px solid ${config.accentColor}`,
            color: config.accentColor,
            fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
            fontSize: 24,
            fontWeight: 900,
            letterSpacing: 3.5,
            marginBottom: 18,
            boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
          }}
        >
          {config.eyebrow}
        </div>

        {/* HUGE 2-Line Beveled Metallic Headline */}
        <div
          style={{
            fontFamily: '"Impact", "Arial Black", "Trebuchet MS", sans-serif',
            fontSize: 102,
            lineHeight: 0.96,
            fontWeight: 900,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: '#fff8e8',
            textShadow:
              '0 6px 0 #3a2107, 0 12px 24px rgba(0,0,0,0.85), 0 0 28px rgba(255,204,77,0.28)',
          }}
        >
          {config.headlineTop}
        </div>
        <div
          style={{
            fontFamily: '"Impact", "Arial Black", "Trebuchet MS", sans-serif',
            fontSize: 112,
            lineHeight: 0.98,
            fontWeight: 900,
            letterSpacing: 2.5,
            textTransform: 'uppercase',
            background: `linear-gradient(180deg, #fff4be 0%, ${config.accentColor} 58%, #c97a10 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 7px 0 #331a04) drop-shadow(0 16px 26px rgba(0,0,0,0.85))',
          }}
        >
          {config.headlineBottom}
        </div>

        {/* Bold Readable Subtitle Bar */}
        <div
          style={{
            marginTop: 18,
            padding: '12px 30px',
            borderRadius: 16,
            background: 'rgba(12, 10, 8, 0.66)',
            border: '1.5px solid rgba(255, 232, 168, 0.35)',
            color: '#fff4da',
            fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
            fontSize: 30,
            fontWeight: 700,
            letterSpacing: 0.4,
            boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
          }}
        >
          {config.subtitle}
        </div>
      </div>

      {/* HERO SHOWCASE STAGE — CUSTOM PER-SLIDE COMPOSITION WITH BREAK-THE-FRAME POP-OUTS */}
      {config.layout === 'hero_action' && (
        <>
          {/* Center Hero Phone Slightly Tilted */}
          <div style={{ position: 'absolute', top: 470, left: 215, zIndex: 12 }}>
            <PhoneMockup src={config.captureFile} width={650} rotateDeg={-2.5} />
          </div>

          {/* Kinetic Arrow & Flaming Boulder Bursting OUT of the Phone Frame! */}
          <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0, zIndex: 22, pointerEvents: 'none' }}>
            <path d="M 190 920 Q 540 700 950 820" stroke="#ff9922" strokeWidth="13" strokeLinecap="round" fill="none" strokeDasharray="32 18" opacity="0.92" />
            <path d="M 160 990 Q 520 840 910 925" stroke="#fff3c4" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.88" />
            <circle cx="948" cy="820" r="44" fill="#ff7b1a" opacity="0.55" />
            <circle cx="948" cy="820" r="26" fill="#ffe066" />
            <circle cx="948" cy="820" r="17" fill="#5e5248" stroke="#241c14" strokeWidth="4" />
          </svg>

          {/* Pop-out Trebuchet on Left */}
          <Img
            src={staticFile('assets/sprites/weapon_trebuchet.png')}
            style={{
              position: 'absolute',
              left: -18,
              top: 790,
              width: 270,
              zIndex: 24,
              filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.75))',
            }}
          />

          {/* Pop-out Gate Knight on Bottom-Left */}
          <div
            style={{
              position: 'absolute',
              left: 24,
              bottom: 120,
              width: 220,
              height: 220,
              overflow: 'hidden',
              zIndex: 24,
              filter: 'drop-shadow(0 16px 22px rgba(0,0,0,0.8))',
            }}
          >
            <Img
              src={staticFile('assets/sprites/unit_knight_sheet.png')}
              style={{ width: 880, height: 220, maxWidth: 'none' }}
            />
          </div>

          {/* Pop-out Gold Coins Badge Bottom-Right */}
          <Img
            src={staticFile('assets/sprites/icon_gold.png')}
            style={{
              position: 'absolute',
              right: 26,
              bottom: 155,
              width: 170,
              zIndex: 24,
              transform: 'rotate(12deg)',
              filter: 'drop-shadow(0 14px 22px rgba(0,0,0,0.75))',
            }}
          />

          <PopBadge text="100% TACTICAL STEEL" style={{ right: 44, top: 458, transform: 'rotate(5deg)' }} />
          <PopBadge
            text="60 FPS ANIMATED DIORAMA"
            bg="linear-gradient(180deg, #1d5ca8, #103260)"
            style={{ left: 54, bottom: 54 }}
          />
        </>
      )}

      {config.layout === 'citadel_evolve' && (
        <>
          {/* Center Hero Phone with Tier 4 Imperial Citadel */}
          <div style={{ position: 'absolute', top: 475, left: 225, zIndex: 12 }}>
            <PhoneMockup src={config.captureFile} width={630} rotateDeg={1.5} glowColor="rgba(255,212,96,0.45)" />
          </div>

          {/* 3-Tier Visual Evolution Strip Popping Out on Left Side */}
          <div
            style={{
              position: 'absolute',
              left: 24,
              top: 560,
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
              zIndex: 24,
            }}
          >
            {[
              { label: 'TIER I', sub: 'Palisade', img: 'assets/sprites/fortress_tier1.png' },
              { label: 'TIER II', sub: 'Stone Keep', img: 'assets/sprites/fortress_tier2.png' },
              { label: 'TIER III+', sub: 'Grand Citadel', img: 'assets/sprites/fortress_tier3.png' },
            ].map((t, idx) => (
              <div
                key={t.label}
                style={{
                  width: 235,
                  padding: '12px 14px',
                  borderRadius: 24,
                  background: idx === 2 ? 'linear-gradient(180deg, rgba(160,104,16,0.95), rgba(84,48,8,0.95))' : 'rgba(20,16,12,0.88)',
                  border: idx === 2 ? '3px solid #ffe484' : '2px solid rgba(242,196,94,0.65)',
                  boxShadow: '0 14px 28px rgba(0,0,0,0.65)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <Img
                  src={staticFile(t.img)}
                  style={{ width: 175, height: 155, objectFit: 'contain', marginTop: -22 }}
                />
                <div style={{ color: '#ffe484', fontFamily: '"Trebuchet MS", sans-serif', fontWeight: 900, fontSize: 22 }}>
                  {t.label}
                </div>
                <div style={{ color: '#fff2d2', fontFamily: '"Trebuchet MS", sans-serif', fontWeight: 700, fontSize: 17 }}>
                  {t.sub}
                </div>
              </div>
            ))}
          </div>

          {/* Pop-out Ballista Right */}
          <Img
            src={staticFile('assets/sprites/weapon_ballista.png')}
            style={{
              position: 'absolute',
              right: 12,
              top: 720,
              width: 220,
              zIndex: 24,
              filter: 'drop-shadow(0 14px 22px rgba(0,0,0,0.8))',
            }}
          />

          <PopBadge text="x3 MILESTONE SPIKES!" style={{ right: 34, bottom: 110, transform: 'rotate(-4deg)' }} />
        </>
      )}

      {config.layout === 'boss_clash' && (
        <>
          <div style={{ position: 'absolute', top: 470, left: 220, zIndex: 12 }}>
            <PhoneMockup src={config.captureFile} width={640} rotateDeg={-1.5} glowColor="rgba(255,75,45,0.48)" />
          </div>

          {/* Colossal Boss War Ram Bursting Out Right Edge! */}
          <Img
            src={staticFile('assets/sprites/boss_war_ram.png')}
            style={{
              position: 'absolute',
              right: -30,
              bottom: 180,
              width: 440,
              zIndex: 25,
              filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.85))',
            }}
          />

          {/* Towering Siege Belfry Bursting Out Left Edge! */}
          <Img
            src={staticFile('assets/sprites/boss_siege_tower.png')}
            style={{
              position: 'absolute',
              left: -34,
              top: 630,
              width: 310,
              zIndex: 24,
              filter: 'drop-shadow(0 20px 28px rgba(0,0,0,0.85))',
            }}
          />

          <PopBadge text="STAGGER & COUNTER!" style={{ left: 48, bottom: 88, transform: 'rotate(-3deg)' }} />
          <PopBadge
            text="TAP TO INTERCEPT BOULDERS"
            bg="linear-gradient(180deg, #d98216, #8f4706)"
            style={{ right: 44, top: 465, transform: 'rotate(4deg)', fontSize: 21 }}
          />
        </>
      )}

      {config.layout === 'war_commands' && (
        <>
          <div style={{ position: 'absolute', top: 565, left: 220, zIndex: 12 }}>
            <PhoneMockup src={config.captureFile} width={640} rotateDeg={0} glowColor="rgba(255,196,60,0.5)" />
          </div>

          {/* 6 Glowing Crimson & Gold Medallion Callouts Fanning Above the Phone! */}
          <div
            style={{
              position: 'absolute',
              top: 416,
              left: 56,
              right: 56,
              display: 'flex',
              justifyContent: 'space-between',
              zIndex: 26,
            }}
          >
            {[
              { name: 'VOLLEY', icon: 'assets/sprites/icon_bow.png' },
              { name: 'BARRAGE', icon: 'assets/sprites/icon_trebuchet.png' },
              { name: 'CHARGE', icon: 'assets/sprites/icon_knight.png' },
              { name: 'DELUGE', icon: 'assets/sprites/icon_iron.png' },
              { name: 'PIERCE', icon: 'assets/sprites/icon_spear.png' },
              { name: 'RALLY', icon: 'assets/sprites/icon_banner.png' },
            ].map((m, i) => (
              <div
                key={m.name}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  transform: `translateY(${Math.abs(i - 2.5) * 14}px)`,
                }}
              >
                <div
                  style={{
                    width: 118,
                    height: 118,
                    borderRadius: '50%',
                    background: 'radial-gradient(circle at 35% 30%, #d4312a, #701010)',
                    border: '5px solid #f7cf6a',
                    boxShadow: '0 14px 28px rgba(0,0,0,0.7), 0 0 24px rgba(255,204,70,0.45)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Img src={staticFile(m.icon)} style={{ width: 72, height: 72, objectFit: 'contain' }} />
                </div>
                <div
                  style={{
                    marginTop: 8,
                    padding: '4px 12px',
                    borderRadius: 99,
                    background: 'rgba(15,12,10,0.86)',
                    border: '1.5px solid #f7cf6a',
                    color: '#ffe89e',
                    fontFamily: '"Trebuchet MS", sans-serif',
                    fontWeight: 900,
                    fontSize: 17,
                  }}
                >
                  {m.name}
                </div>
              </div>
            ))}
          </div>

          <PopBadge text="SUNLIT RALLY: +50% SPD & 2x GOLD!" style={{ left: 165, bottom: 48 }} />
        </>
      )}

      {config.layout === 'armory_lab' && (
        <>
          <div style={{ position: 'absolute', top: 475, left: 215, zIndex: 12 }}>
            <PhoneMockup src={config.captureFile} width={650} rotateDeg={2} glowColor="rgba(243,168,59,0.42)" />
          </div>

          {/* 3D Blender-Baked Forged Icons Popping Out */}
          {[
            { icon: 'assets/sprites/icon_anvil.png', label: 'FORGED STEEL', left: 34, top: 610 },
            { icon: 'assets/sprites/icon_mortar.png', label: 'SIEGE MORTAR', right: 30, top: 680 },
            { icon: 'assets/sprites/icon_watchtower.png', label: 'EXTRA TOWERS', left: 30, bottom: 260 },
          ].map((b) => (
            <div
              key={b.label}
              style={{
                position: 'absolute',
                left: b.left,
                right: b.right,
                top: b.top,
                bottom: b.bottom,
                padding: '14px 18px',
                borderRadius: 24,
                background: 'linear-gradient(180deg, rgba(32,24,16,0.94), rgba(16,12,8,0.96))',
                border: '3px solid #f3b544',
                boxShadow: '0 16px 32px rgba(0,0,0,0.72)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                zIndex: 25,
              }}
            >
              <Img src={staticFile(b.icon)} style={{ width: 124, height: 124, objectFit: 'contain' }} />
              <span
                style={{
                  marginTop: 6,
                  color: '#ffe599',
                  fontFamily: '"Trebuchet MS", sans-serif',
                  fontWeight: 900,
                  fontSize: 20,
                }}
              >
                {b.label}
              </span>
            </div>
          ))}

          <PopBadge text="RESEARCH ADVANCES OFFLINE!" bg="linear-gradient(180deg, #277842, #154a26)" style={{ right: 44, bottom: 88 }} />
        </>
      )}

      {config.layout === 'eight_realms' && (
        <>
          {/* 4 Sunlit Province Postcards Fanning Out Behind the Hero Phone! */}
          {[
            { name: 'COASTAL FORT', img: 'assets/sprites/bg_coastal_fort.png', left: 26, top: 530, rot: -9 },
            { name: 'DESERT CITADEL', img: 'assets/sprites/bg_desert_citadel.png', right: 26, top: 530, rot: 9 },
            { name: 'AUTUMN FORD', img: 'assets/sprites/bg_autumn_ford.png', left: 22, bottom: 220, rot: -6 },
            { name: 'REDSTONE CANYON', img: 'assets/sprites/bg_redstone_canyon.png', right: 22, bottom: 220, rot: 6 },
          ].map((p) => (
            <div
              key={p.name}
              style={{
                position: 'absolute',
                left: p.left,
                right: p.right,
                top: p.top,
                bottom: p.bottom,
                width: 340,
                height: 230,
                borderRadius: 22,
                overflow: 'hidden',
                border: '4px solid #f7cf6a',
                boxShadow: '0 18px 34px rgba(0,0,0,0.72)',
                transform: `rotate(${p.rot}deg)`,
                zIndex: 8,
              }}
            >
              <Img src={staticFile(p.img)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  padding: '8px 12px',
                  background: 'linear-gradient(0deg, rgba(0,0,0,0.88), transparent)',
                  color: '#ffe8a3',
                  fontFamily: '"Trebuchet MS", sans-serif',
                  fontWeight: 900,
                  fontSize: 20,
                  textAlign: 'center',
                }}
              >
                {p.name}
              </div>
            </div>
          ))}

          {/* Hero Phone Centered in Front */}
          <div style={{ position: 'absolute', top: 470, left: 225, zIndex: 18 }}>
            <PhoneMockup src={config.captureFile} width={630} rotateDeg={0} glowColor="rgba(116,208,255,0.45)" />
          </div>

          {/* Royal Seal Pop-out */}
          <Img
            src={staticFile('assets/sprites/icon_seal.png')}
            style={{
              position: 'absolute',
              right: 54,
              top: 446,
              width: 165,
              zIndex: 28,
              filter: 'drop-shadow(0 14px 22px rgba(0,0,0,0.8))',
            }}
          />

          <PopBadge text="12 PERMANENT ROYAL CHARTERS" bg="linear-gradient(180deg, #1b5fa8, #0e3463)" style={{ left: 230, bottom: 48 }} />
        </>
      )}

      {config.layout === 'offline_rewards' && (
        <>
          <div style={{ position: 'absolute', top: 475, left: 215, zIndex: 12 }}>
            <PhoneMockup src={config.captureFile} width={650} rotateDeg={-1.8} glowColor="rgba(255,212,82,0.45)" />
          </div>

          {/* Pop-out Supply Cart with TAP LOOT callout */}
          <div style={{ position: 'absolute', left: 16, bottom: 170, zIndex: 26 }}>
            <Img
              src={staticFile('assets/sprites/prop_supply_cart.png')}
              style={{
                width: 310,
                filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.8))',
              }}
            />
          </div>

          {/* Pop-out Scroll Codex */}
          <Img
            src={staticFile('assets/sprites/icon_scroll.png')}
            style={{
              position: 'absolute',
              right: 22,
              top: 540,
              width: 195,
              zIndex: 26,
              transform: 'rotate(10deg)',
              filter: 'drop-shadow(0 16px 24px rgba(0,0,0,0.75))',
            }}
          />

          <PopBadge text="UP TO 12H OFFLINE GOLD!" style={{ right: 44, bottom: 135, transform: 'rotate(-3deg)' }} />
          <PopBadge text="7-DAY DAILY REWARDS" bg="linear-gradient(180deg, #c98614, #7c4d04)" style={{ left: 48, top: 460, transform: 'rotate(-4deg)' }} />
        </>
      )}

      {config.layout === 'dual_themes' && (
        <>
          {/* Dramatic Dual-Phone Light Mode vs Dark Mode Showcase! */}
          <div style={{ position: 'absolute', top: 530, left: 48, zIndex: 16 }}>
            <PhoneMockup src="captures/cap_01_action.png" width={515} rotateDeg={-5.5} glowColor="rgba(255,224,130,0.38)" />
          </div>
          <div style={{ position: 'absolute', top: 565, right: 44, zIndex: 20 }}>
            <PhoneMockup src="captures/cap_08_darkmode.png" width={515} rotateDeg={5.5} glowColor="rgba(120,165,255,0.38)" />
          </div>

          {/* App Icon Emblem Centered at Bottom */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 132,
              transform: 'translateX(-50%)',
              zIndex: 30,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <Img
              src={staticFile('raw/app_icon_master_1024.png')}
              style={{
                width: 175,
                height: 175,
                borderRadius: 38,
                border: '5px solid #f7d16c',
                boxShadow: '0 18px 40px rgba(0,0,0,0.82)',
              }}
            />
          </div>

          <PopBadge text="LIGHT MODE" bg="linear-gradient(180deg, #e8c468, #b58420)" color="#241304" style={{ left: 90, top: 468 }} />
          <PopBadge text="DARK MODE" bg="linear-gradient(180deg, #2d3444, #141822)" style={{ right: 90, top: 468 }} />
          <PopBadge text={'NO PAY-TO-WIN \u2022 PLAY FREE NOW!'} style={{ left: 218, bottom: 44 }} />
        </>
      )}
    </AbsoluteFill>
  );
};
