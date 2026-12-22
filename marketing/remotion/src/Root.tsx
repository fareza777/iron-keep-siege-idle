import React from 'react';
import { Composition, Still } from 'remotion';
import { FeatureBanner } from './FeatureBanner';
import { PLAYSTORE_POSTERS, PlayStorePoster } from './PlayStorePosters';
import { TrailerVideo } from './TrailerVideo';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Google Play Feature Graphic (1024x500) */}
      <Still id="FeatureBanner" component={FeatureBanner} width={1024} height={500} />

      {/* 8 High-Converting Google Play Store Phone Screenshots (1080x1920) */}
      {PLAYSTORE_POSTERS.map((cfg) => (
        <Still
          key={cfg.id}
          id={`Poster-${cfg.id.replace(/_/g, '-')}`}
          component={PlayStorePoster}
          width={1080}
          height={1920}
          defaultProps={{ config: cfg }}
        />
      ))}

      {/* 30-Second Full-Hook Promo Trailer (16:9 Google Play / YouTube) */}
      <Composition
        id="TrailerLandscape"
        component={TrailerVideo}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ vertical: false }}
      />

      {/* 30-Second Full-Hook Promo Trailer (9:16 Shorts / Reels / TikTok) */}
      <Composition
        id="TrailerVertical"
        component={TrailerVideo}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ vertical: true }}
      />
    </>
  );
};
