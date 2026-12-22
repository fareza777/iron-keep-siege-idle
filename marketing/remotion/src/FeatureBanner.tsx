import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';

export const FeatureBanner: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        width: 1024,
        height: 500,
        backgroundColor: '#1b140d',
        overflow: 'hidden',
        fontFamily: 'Georgia, "Times New Roman", serif',
      }}
    >
      {/* Epic Widescreen Key Art */}
      <Img
        src={staticFile('raw/feature_banner_art.png')}
        style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center 52%',
        }}
      />

      {/* Subtle warm cinematic depth vignette + upper-right contrast scrim for razor-sharp title legibility */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 74% 34%, rgba(16, 24, 42, 0.36) 0%, rgba(16, 24, 42, 0.08) 48%, rgba(18, 12, 6, 0.42) 100%)',
        }}
      />

      {/* Top/Bottom forged-gold hairline accents */}
      <div
        style={{
          position: 'absolute',
          inset: 10,
          border: '2px solid rgba(245, 206, 108, 0.55)',
          borderRadius: 10,
          boxShadow: 'inset 0 0 24px rgba(0, 0, 0, 0.35)',
          pointerEvents: 'none',
        }}
      />

      {/* HERO TITLE LOCKUP — Positioned in the open sunlit upper-right sky (clear of Play Store center play button!) */}
      <div
        style={{
          position: 'absolute',
          right: 30,
          top: 24,
          width: 470,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <Img
          src={staticFile('assets/sprites/game_logo.png')}
          style={{
            width: 448,
            height: 'auto',
            filter: 'drop-shadow(0 10px 22px rgba(0, 0, 0, 0.72)) drop-shadow(0 0 18px rgba(255, 208, 92, 0.35))',
          }}
        />

        {/* Crimson & Gold Hook Ribbon */}
        <div
          style={{
            marginTop: -6,
            padding: '8px 24px',
            borderRadius: 999,
            background: 'linear-gradient(180deg, #b5241c 0%, #74100c 100%)',
            border: '2px solid #f7cf6a',
            boxShadow: '0 8px 18px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 240, 190, 0.45)',
            color: '#fff6d8',
            fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
            fontSize: 16,
            fontWeight: 900,
            letterSpacing: 1.8,
            textTransform: 'uppercase',
            textShadow: '0 2px 4px rgba(0, 0, 0, 0.85)',
          }}
        >
          HOLD THE GATE &bull; COMMAND THE SIEGE
        </div>

        {/* 3 Crisp Feature Pills */}
        <div
          style={{
            marginTop: 10,
            display: 'flex',
            gap: 8,
            justifyContent: 'center',
          }}
        >
          {['EVOLVING CITADEL', 'EPIC BOSSES', '8 REALMS'].map((tag) => (
            <div
              key={tag}
              style={{
                padding: '4px 11px',
                borderRadius: 999,
                background: 'rgba(18, 15, 12, 0.78)',
                border: '1.5px solid rgba(245, 204, 102, 0.75)',
                color: '#ffe8a8',
                fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 0.9,
              }}
            >
              {tag}
            </div>
          ))}
        </div>
      </div>

      {/* Subtle F7 Developer Studio Seal in bottom-left */}
      <div
        style={{
          position: 'absolute',
          left: 22,
          bottom: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '5px 12px',
          borderRadius: 999,
          background: 'rgba(12, 10, 14, 0.78)',
          border: '1.5px solid rgba(242, 198, 96, 0.55)',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
        }}
      >
        <Img
          src={staticFile('assets/brand/f7_mark.svg')}
          style={{ width: 20, height: 20 }}
        />
        <span
          style={{
            color: '#f5e6c4',
            fontFamily: '"Trebuchet MS", sans-serif',
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 1.2,
          }}
        >
          F7 DEVELOPER
        </span>
      </div>
    </AbsoluteFill>
  );
};
