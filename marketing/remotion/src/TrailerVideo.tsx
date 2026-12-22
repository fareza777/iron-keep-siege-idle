import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

interface TrailerProps {
  vertical?: boolean;
}

const FONT_HEAD = '"Impact", "Arial Black", "Trebuchet MS", sans-serif';
const FONT_UI = '"Trebuchet MS", "Segoe UI", sans-serif';

const SlamTitle: React.FC<{
  eyebrow: string;
  line1: string;
  line2: string;
  accent?: string;
  vertical?: boolean;
}> = ({ eyebrow, line1, line2, accent = '#f7cf6a', vertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 180, mass: 0.7 } });
  const subOp = interpolate(frame, [6, 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const scale = interpolate(pop, [0, 1], [1.45, 1]);
  const ty = interpolate(pop, [0, 1], [-36, 0]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        transform: `translateY(${ty}px) scale(${scale})`,
        opacity: Math.min(1, frame / 4),
      }}
    >
      <div
        style={{
          padding: vertical ? '8px 24px' : '6px 20px',
          borderRadius: 999,
          background: 'rgba(14, 10, 8, 0.78)',
          border: `2.5px solid ${accent}`,
          color: accent,
          fontFamily: FONT_UI,
          fontSize: vertical ? 24 : 20,
          fontWeight: 900,
          letterSpacing: 3.2,
          marginBottom: 12,
          opacity: subOp,
        }}
      >
        {eyebrow}
      </div>
      <div
        style={{
          fontFamily: FONT_HEAD,
          fontSize: vertical ? 96 : 86,
          lineHeight: 0.96,
          color: '#fff8e6',
          letterSpacing: 2.5,
          textShadow: '0 6px 0 #331a04, 0 14px 28px rgba(0,0,0,0.9)',
        }}
      >
        {line1}
      </div>
      <div
        style={{
          fontFamily: FONT_HEAD,
          fontSize: vertical ? 106 : 96,
          lineHeight: 0.98,
          letterSpacing: 3,
          background: `linear-gradient(180deg, #fff5c4 0%, ${accent} 58%, #c97a10 100%)`,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          filter: 'drop-shadow(0 6px 0 #2e1502) drop-shadow(0 16px 26px rgba(0,0,0,0.9))',
        }}
      >
        {line2}
      </div>
    </div>
  );
};

const PhoneDevice: React.FC<{
  src: string;
  width: number;
  tilt?: number;
  glow?: string;
}> = ({ src, width, tilt = 0, glow = 'rgba(247, 207, 106, 0.45)' }) => {
  const height = Math.round(width * (844 / 390));
  return (
    <div
      style={{
        width,
        height,
        borderRadius: Math.round(width * 0.085),
        padding: Math.max(10, Math.round(width * 0.024)),
        background: 'linear-gradient(145deg, #e0ba60 0%, #5e4219 25%, #201e24 55%, #825f26 84%, #f5d882 100%)',
        boxShadow: `0 34px 70px rgba(0,0,0,0.78), 0 0 55px ${glow}`,
        transform: `rotate(${tilt}deg)`,
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: Math.round(width * 0.066),
          overflow: 'hidden',
          backgroundColor: '#0e0b08',
          border: '2px solid #121014',
        }}
      >
        <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    </div>
  );
};

/** Scene 1 (0–4.0s / 120f): EXPLOSIVE HOOK — Key Art Zoom + Flying Flaming Boulder + Slamming Title! */
const Scene1Hook: React.FC<TrailerProps> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const bgScale = interpolate(frame, [0, 120], [1.04, 1.18]);
  const bgX = interpolate(frame, [0, 120], [0, vertical ? -70 : -35]);
  // Flaming boulder streaks across screen on frames 12..42 then impacts with shake!
  const impactFrame = 38;
  const boulderT = interpolate(frame, [10, impactFrame], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const bx = interpolate(boulderT, [0, 1], [vertical ? 120 : 320, vertical ? 920 : 1540]);
  const by = interpolate(boulderT, [0, 0.5, 1], [vertical ? 1120 : 620, vertical ? 540 : 190, vertical ? 980 : 690]);
  const shakeMag = frame >= impactFrame && frame < impactFrame + 16 ? (1 - (frame - impactFrame) / 16) * 18 : 0;
  const sx = Math.sin(frame * 2.8) * shakeMag;
  const sy = Math.cos(frame * 3.4) * shakeMag;
  const flashOp = interpolate(frame, [impactFrame, impactFrame + 3, impactFrame + 14], [0, 0.72, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)` }}>
      <Img
        src={staticFile('raw/feature_banner_art.png')}
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${bgScale}) translateX(${bgX}px)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(14,18,28,0.68) 0%, rgba(16,12,8,0.22) 55%, rgba(12,10,8,0.78) 100%)',
        }}
      />

      {/* Flying Flaming Boulder Streak */}
      {frame >= 10 && frame <= impactFrame + 2 && (
        <div
          style={{
            position: 'absolute',
            left: bx - 48,
            top: by - 48,
            width: 96,
            height: 96,
            borderRadius: '50%',
            background: 'radial-gradient(circle, #fff3a1 0%, #ff8c1a 48%, rgba(255,60,0,0) 78%)',
            boxShadow: '0 0 60px #ff7b00',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ width: 42, height: 42, borderRadius: '50%', background: '#4a4038', border: '4px solid #1e1814' }} />
        </div>
      )}

      {/* Impact Shockwave Flash */}
      <div style={{ position: 'absolute', inset: 0, background: '#ffdfa0', opacity: flashOp, pointerEvents: 'none' }} />

      {/* Massive Hook Title Slam */}
      <div
        style={{
          position: 'absolute',
          top: vertical ? 240 : 120,
          left: 40,
          right: 40,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <SlamTitle
          eyebrow="WAR HAS REACHED THE VALLEY"
          line1="HOLD THE"
          line2="IRON GATE!"
          vertical={vertical}
        />
      </div>

      {/* Bottom Subtitle Strip */}
      <div
        style={{
          position: 'absolute',
          bottom: vertical ? 210 : 76,
          left: '50%',
          transform: 'translateX(-50%)',
          padding: '14px 36px',
          borderRadius: 999,
          background: 'rgba(12, 10, 8, 0.84)',
          border: '2px solid #f7cf6a',
          color: '#fff4d4',
          fontFamily: FONT_UI,
          fontSize: vertical ? 28 : 26,
          fontWeight: 900,
          letterSpacing: 1.5,
          whiteSpace: 'nowrap',
        }}
      >
        ARCHERS &bull; GATE KNIGHTS &bull; GIANT TREBUCHETS
      </div>
    </AbsoluteFill>
  );
};

/** Scene 2 (4.0–9.0s / 150f): EVOLVE YOUR FORTRESS — Wooden Palisade -> Stone Keep -> Grand Citadel! */
const Scene2Evolve: React.FC<TrailerProps> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stage = frame < 50 ? 0 : frame < 100 ? 1 : 2;
  const stageFrame = frame % 50;
  const pop = spring({ frame: stageFrame, fps, config: { damping: 12, stiffness: 190 } });
  const flashOp = interpolate(stageFrame, [0, 3, 14], [0.75, 0.55, 0], { extrapolateRight: 'clamp' });

  const tiers = [
    { img: 'assets/sprites/fortress_tier1.png', label: 'TIER I — WOODEN PALISADE', sub: 'START STRONG AT WAVE 1' },
    { img: 'assets/sprites/fortress_tier2.png', label: 'TIER II — STONE BASTION', sub: 'UNLOCK BALLISTAS & TREBUCHETS' },
    { img: 'assets/sprites/fortress_tier3.png', label: 'TIER III+ — GRAND CITADEL', sub: 'MULTI-TOWER IMPERIAL FORTRESS' },
  ];
  const cur = tiers[stage];

  return (
    <AbsoluteFill style={{ backgroundColor: '#16110c' }}>
      <Img
        src={staticFile('assets/sprites/bg_green_valley.png')}
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${interpolate(frame, [0, 150], [1.04, 1.14])})`,
          filter: 'brightness(0.78)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(16,12,8,0.82) 0%, rgba(16,12,8,0.18) 48%, rgba(16,12,8,0.86) 100%)',
        }}
      />

      <div style={{ position: 'absolute', top: vertical ? 150 : 62, left: 40, right: 40 }}>
        <SlamTitle eyebrow="VISUAL FORTRESS EVOLUTION" line1="BUILD AN UNSTOPPABLE" line2="CITADEL" vertical={vertical} />
      </div>

      {/* Heroic Fortress Morphing Centerpiece */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: vertical ? '54%' : '57%',
          transform: `translate(-50%, -50%) scale(${interpolate(pop, [0, 1], [0.82, 1.04])})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            width: vertical ? 720 : 620,
            height: vertical ? 720 : 620,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,214,92,0.45) 0%, rgba(255,214,92,0) 68%)',
          }}
        />
        <Img
          src={staticFile(cur.img)}
          style={{
            height: vertical ? 640 : 510,
            width: 'auto',
            objectFit: 'contain',
            filter: 'drop-shadow(0 24px 36px rgba(0,0,0,0.85))',
          }}
        />
      </div>

      {/* Animated Tier Stepper Bar */}
      <div
        style={{
          position: 'absolute',
          bottom: vertical ? 185 : 54,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div
          style={{
            padding: '12px 34px',
            borderRadius: 999,
            background: 'linear-gradient(180deg, #b8241c, #74100c)',
            border: '3px solid #f7cf6a',
            color: '#fff6da',
            fontFamily: FONT_UI,
            fontSize: vertical ? 30 : 26,
            fontWeight: 900,
            letterSpacing: 1.5,
            whiteSpace: 'nowrap',
            boxShadow: '0 10px 26px rgba(0,0,0,0.65)',
          }}
        >
          {cur.label}
        </div>
        <div style={{ display: 'flex', gap: 14 }}>
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              style={{
                width: idx === stage ? 64 : 24,
                height: 10,
                borderRadius: 99,
                background: idx <= stage ? '#f7cf6a' : 'rgba(255,255,255,0.28)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Golden Evolution Flash */}
      <div style={{ position: 'absolute', inset: 0, background: '#ffe89c', opacity: flashOp, pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

/** Scene 3 (9.0–15.0s / 180f): LIVE GAMEPLAY + WAR COMMANDS SHOWCASE */
const Scene3Gameplay: React.FC<TrailerProps> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const slideIdx = frame < 90 ? 0 : 1;
  const phoneSrc = slideIdx === 0 ? 'captures/cap_01_action.png' : 'captures/cap_04_tactical.png';
  const floatY = Math.sin(frame * 0.08) * 10;

  return (
    <AbsoluteFill style={{ backgroundColor: '#121824' }}>
      <Img
        src={staticFile('assets/sprites/bg_coastal_fort.png')}
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'blur(6px) brightness(0.45)',
          transform: 'scale(1.08)',
        }}
      />

      {vertical ? (
        <>
          <div style={{ position: 'absolute', top: 110, left: 40, right: 40 }}>
            <SlamTitle
              eyebrow="TACTICAL SIEGE ACTION"
              line1={slideIdx === 0 ? '14 DEFENSES' : 'UNLEASH WAR'}
              line2={slideIdx === 0 ? 'NON-STOP ACTION' : 'COMMANDS!'}
              vertical
            />
          </div>
          <div
            style={{
              position: 'absolute',
              top: 470,
              left: '50%',
              transform: `translate(-50%, ${interpolate(enter, [0, 1], [120, floatY])}px)`,
            }}
          >
            <PhoneDevice src={phoneSrc} width={580} tilt={slideIdx === 0 ? -2.2 : 2.2} />
          </div>
        </>
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 110px',
          }}
        >
          <div style={{ width: 920, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <SlamTitle
              eyebrow="60 FPS LIVE DIORAMA"
              line1={slideIdx === 0 ? '14 DEFENSES' : 'UNLEASH WAR'}
              line2={slideIdx === 0 ? '6 WAR COMMANDS' : 'BARRAGES!'}
            />
            <div style={{ display: 'flex', gap: 18, marginTop: 36 }}>
              {[
                { name: 'ARROW STORM', icon: 'assets/sprites/icon_bow.png' },
                { name: 'TREBUCHET', icon: 'assets/sprites/icon_trebuchet.png' },
                { name: 'KNIGHT CHARGE', icon: 'assets/sprites/icon_knight.png' },
                { name: 'SUNLIT RALLY', icon: 'assets/sprites/icon_banner.png' },
              ].map((m, i) => {
                const mPop = spring({ frame: Math.max(0, frame - 10 - i * 8), fps, config: { damping: 12 } });
                return (
                  <div
                    key={m.name}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      transform: `scale(${mPop})`,
                    }}
                  >
                    <div
                      style={{
                        width: 112,
                        height: 112,
                        borderRadius: '50%',
                        background: 'radial-gradient(circle at 35% 30%, #d4312a, #6c1010)',
                        border: '4px solid #f7cf6a',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 12px 24px rgba(0,0,0,0.6)',
                      }}
                    >
                      <Img src={staticFile(m.icon)} style={{ width: 68, height: 68, objectFit: 'contain' }} />
                    </div>
                    <div style={{ marginTop: 8, color: '#ffe8a3', fontFamily: FONT_UI, fontWeight: 900, fontSize: 16 }}>
                      {m.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ transform: `translateY(${interpolate(enter, [0, 1], [120, floatY])}px)` }}>
            <PhoneDevice src={phoneSrc} width={410} tilt={slideIdx === 0 ? -3 : 2.5} />
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Scene 4 (15.0–20.5s / 165f): COLOSSAL BOSS CLASH! */
const Scene4Boss: React.FC<TrailerProps> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slam = spring({ frame, fps, config: { damping: 11, stiffness: 170 } });
  const ramX = interpolate(frame, [0, 165], [140, -30]);
  const shake = frame > 12 && frame < 28 ? Math.sin(frame * 3.5) * 12 : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#260808', transform: `translate(${shake}px, 0)` }}>
      <Img
        src={staticFile('assets/sprites/bg_redstone_canyon.png')}
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'brightness(0.55) contrast(1.15)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 55%, rgba(220,38,38,0.28) 0%, rgba(18,4,4,0.86) 80%)',
        }}
      />

      <div style={{ position: 'absolute', top: vertical ? 130 : 54, left: 40, right: 40, zIndex: 20 }}>
        <SlamTitle
          eyebrow="EVERY 10 WAVES • STAGGER & COUNTER"
          line1="CRUSH COLOSSAL"
          line2="SIEGE BOSSES!"
          accent="#ff7043"
          vertical={vertical}
        />
      </div>

      {/* Three Colossal Bosses Rolling In Together! */}
      <div
        style={{
          position: 'absolute',
          bottom: vertical ? 310 : 88,
          left: 0,
          right: 0,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: vertical ? 0 : 40,
          transform: `translateX(${ramX}px) scale(${interpolate(slam, [0, 1], [1.18, 1])})`,
        }}
      >
        <Img
          src={staticFile('assets/sprites/boss_siege_tower.png')}
          style={{
            height: vertical ? 440 : 520,
            filter: 'drop-shadow(0 24px 30px rgba(0,0,0,0.88))',
            marginRight: vertical ? -70 : 0,
          }}
        />
        <Img
          src={staticFile('assets/sprites/boss_war_ram.png')}
          style={{
            height: vertical ? 380 : 450,
            filter: 'drop-shadow(0 24px 30px rgba(0,0,0,0.9))',
            zIndex: 4,
          }}
        />
        {!vertical && (
          <Img
            src={staticFile('assets/sprites/boss_war_catapult.png')}
            style={{
              height: 430,
              filter: 'drop-shadow(0 24px 30px rgba(0,0,0,0.88))',
            }}
          />
        )}
      </div>

      {/* Boss Alert Banner */}
      <div
        style={{
          position: 'absolute',
          bottom: vertical ? 170 : 38,
          left: '50%',
          transform: 'translateX(-50%)',
          padding: '12px 34px',
          borderRadius: 999,
          background: 'linear-gradient(180deg, #b91c1c, #690b0b)',
          border: '3px solid #ffd166',
          color: '#fff6d8',
          fontFamily: FONT_UI,
          fontSize: vertical ? 26 : 24,
          fontWeight: 900,
          letterSpacing: 1.4,
          whiteSpace: 'nowrap',
        }}
      >
        IRONCLAD WAR RAM &bull; SIEGE BELFRY &bull; WAR CATAPULT
      </div>
    </AbsoluteFill>
  );
};

/** Scene 5 (20.5–25.5s / 150f): 8 SUNLIT PROVINCES + OFFLINE ARMORY SWEEP */
const Scene5Realms: React.FC<TrailerProps> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const realms = [
    { name: 'GREEN VALLEY', img: 'assets/sprites/bg_green_valley.png' },
    { name: 'COASTAL FORT', img: 'assets/sprites/bg_coastal_fort.png' },
    { name: 'MOUNTAIN PASS', img: 'assets/sprites/bg_mountain_pass.png' },
    { name: 'DESERT CITADEL', img: 'assets/sprites/bg_desert_citadel.png' },
    { name: 'AUTUMN FORD', img: 'assets/sprites/bg_autumn_ford.png' },
    { name: 'FROSTPEAK HOLD', img: 'assets/sprites/bg_frostpeak.png' },
    { name: 'REDSTONE CANYON', img: 'assets/sprites/bg_redstone_canyon.png' },
    { name: 'IMPERIAL CROWN', img: 'assets/sprites/bg_imperial_crown.png' },
  ];
  const scrollX = interpolate(frame, [0, 150], [80, vertical ? -2600 : -2100]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#111622' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 45%, #2a3c58 0%, #0d121c 80%)',
        }}
      />

      <div style={{ position: 'absolute', top: vertical ? 150 : 62, left: 40, right: 40, zIndex: 10 }}>
        <SlamTitle
          eyebrow="CAMPAIGN PRESTIGE & OFFLINE LAB"
          line1="CONQUER 8 REALMS"
          line2="EARN OFFLINE"
          accent="#74d0ff"
          vertical={vertical}
        />
      </div>

      {/* High-Speed Sunlit Realm Carousel */}
      <div
        style={{
          position: 'absolute',
          top: vertical ? 640 : 390,
          left: 0,
          display: 'flex',
          gap: 36,
          transform: `translateX(${scrollX}px)`,
        }}
      >
        {realms.map((r, i) => (
          <div
            key={r.name}
            style={{
              width: vertical ? 460 : 440,
              height: vertical ? 580 : 440,
              borderRadius: 30,
              overflow: 'hidden',
              border: '5px solid #f7cf6a',
              boxShadow: '0 24px 44px rgba(0,0,0,0.75)',
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <Img src={staticFile(r.img)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                padding: '18px 20px',
                background: 'linear-gradient(0deg, rgba(0,0,0,0.92), transparent)',
                color: '#ffe8a3',
                fontFamily: FONT_HEAD,
                fontSize: 34,
                letterSpacing: 1.5,
                textAlign: 'center',
              }}
            >
              {`${i + 1}. ${r.name}`}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Trust & Idle Feature Pills */}
      <div
        style={{
          position: 'absolute',
          bottom: vertical ? 210 : 62,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          gap: 20,
          flexWrap: 'wrap',
        }}
      >
        {['12H OFFLINE TREASURY', '14 ARMORY BLUEPRINTS', 'LIGHT & DARK MODE'].map((tag) => (
          <div
            key={tag}
            style={{
              padding: '12px 24px',
              borderRadius: 999,
              background: 'rgba(12, 16, 24, 0.88)',
              border: '2px solid #74d0ff',
              color: '#e6f6ff',
              fontFamily: FONT_UI,
              fontSize: vertical ? 24 : 22,
              fontWeight: 900,
              letterSpacing: 1,
            }}
          >
            {tag}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Scene 6 (25.5–30.0s / 135f): GRAND CTA FINALE + F7 DEVELOPER */
const Scene6Finale: React.FC<TrailerProps> = ({ vertical }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logoPop = spring({ frame, fps, config: { damping: 12, stiffness: 150 } });
  const btnPulse = 1 + Math.sin(frame * 0.22) * 0.04;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0c0907' }}>
      <Img
        src={staticFile('raw/feature_banner_art.png')}
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'blur(5px) brightness(0.42)',
          transform: 'scale(1.08)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 45%, rgba(246,196,76,0.22) 0%, rgba(10,8,12,0.88) 76%)',
        }}
      />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: vertical ? 34 : 22,
          transform: `scale(${interpolate(logoPop, [0, 1], [0.75, 1])})`,
        }}
      >
        {/* App Icon Hero */}
        <Img
          src={staticFile('raw/app_icon_master_1024.png')}
          style={{
            width: vertical ? 270 : 210,
            height: vertical ? 270 : 210,
            borderRadius: 52,
            border: '6px solid #f7cf6a',
            boxShadow: '0 24px 55px rgba(0,0,0,0.85), 0 0 45px rgba(247,207,106,0.45)',
          }}
        />

        {/* Carved Gold Title Logo */}
        <Img
          src={staticFile('assets/sprites/game_logo.png')}
          style={{
            width: vertical ? 840 : 720,
            height: 'auto',
            filter: 'drop-shadow(0 16px 32px rgba(0,0,0,0.88))',
          }}
        />

        {/* Pulsing CTA Button */}
        <div
          style={{
            padding: vertical ? '24px 66px' : '18px 54px',
            borderRadius: 999,
            background: 'linear-gradient(180deg, #ffe27a 0%, #d49014 100%)',
            border: '4px solid #fff7d4',
            color: '#2b1302',
            fontFamily: FONT_HEAD,
            fontSize: vertical ? 44 : 36,
            letterSpacing: 2.5,
            boxShadow: '0 16px 36px rgba(0,0,0,0.72), 0 0 38px rgba(255,212,92,0.55)',
            transform: `scale(${btnPulse})`,
          }}
        >
          PLAY FREE ON GOOGLE PLAY
        </div>

        {/* F7 Developer Brand Signature */}
        <div
          style={{
            marginTop: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '10px 26px',
            borderRadius: 999,
            background: 'rgba(10, 8, 16, 0.82)',
            border: '2px solid rgba(247, 207, 106, 0.5)',
          }}
        >
          <Img src={staticFile('assets/brand/f7_mark.svg')} style={{ width: 32, height: 32 }} />
          <span
            style={{
              color: '#f5e4bc',
              fontFamily: FONT_UI,
              fontSize: 22,
              fontWeight: 900,
              letterSpacing: 2.5,
            }}
          >
            CRAFTED BY F7 DEVELOPER
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const TrailerVideo: React.FC<TrailerProps> = ({ vertical = false }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#0c0907' }}>
      {/* Mastered 30s Non-Musical Cinematic Audio (ElevenLabs VO + Mastered Medieval Foley SFX + Wind Ambience) */}
      <Audio src={staticFile('assets/audio/trailer_master_30s.mp3')} />

      <Sequence from={0} durationInFrames={120}>
        <Scene1Hook vertical={vertical} />
      </Sequence>
      <Sequence from={120} durationInFrames={150}>
        <Scene2Evolve vertical={vertical} />
      </Sequence>
      <Sequence from={270} durationInFrames={180}>
        <Scene3Gameplay vertical={vertical} />
      </Sequence>
      <Sequence from={450} durationInFrames={165}>
        <Scene4Boss vertical={vertical} />
      </Sequence>
      <Sequence from={615} durationInFrames={150}>
        <Scene5Realms vertical={vertical} />
      </Sequence>
      <Sequence from={765} durationInFrames={135}>
        <Scene6Finale vertical={vertical} />
      </Sequence>
    </AbsoluteFill>
  );
};
