import manifest from '../data/assetManifest.json';

export interface LoadedAssets {
  backgrounds: Record<string, HTMLImageElement>;
  fortress: Record<string, HTMLImageElement>;
  defenses: Record<string, HTMLImageElement>;
  sheets: Record<string, { img: HTMLImageElement; frames: number; frameW: number; frameH: number }>;
  bosses: Record<string, HTMLImageElement>;
  icons: Record<string, HTMLImageElement>;
  gameLogo: HTMLImageElement | null;
}

function loadImg(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function preloadAllAssets(onProgress?: (pct: number) => void): Promise<LoadedAssets> {
  const tasks: Array<{ run: () => Promise<void> }> = [];
  const assets: LoadedAssets = {
    backgrounds: {},
    fortress: {},
    defenses: {},
    sheets: {},
    bosses: {},
    icons: {},
    gameLogo: null,
  };

  for (const [k, p] of Object.entries(manifest.backgrounds)) {
    tasks.push({
      run: async () => {
        const img = await loadImg(p);
        if (img) assets.backgrounds[k] = img;
      },
    });
  }
  for (const [k, p] of Object.entries(manifest.fortress)) {
    tasks.push({
      run: async () => {
        const img = await loadImg(p);
        if (img) assets.fortress[k] = img;
      },
    });
  }
  for (const [k, p] of Object.entries(manifest.defenses)) {
    tasks.push({
      run: async () => {
        const img = await loadImg(p);
        if (img) assets.defenses[k] = img;
      },
    });
  }
  for (const [k, spec] of Object.entries(manifest.sheets)) {
    tasks.push({
      run: async () => {
        const img = await loadImg(spec.path);
        if (img) assets.sheets[k] = { img, frames: spec.frames, frameW: spec.frameW, frameH: spec.frameH };
      },
    });
  }
  for (const [k, p] of Object.entries(manifest.bosses)) {
    tasks.push({
      run: async () => {
        const img = await loadImg(p);
        if (img) assets.bosses[k] = img;
      },
    });
  }
  for (const [k, p] of Object.entries(manifest.icons)) {
    tasks.push({
      run: async () => {
        const img = await loadImg(p);
        if (img) assets.icons[k] = img;
      },
    });
  }
  tasks.push({
    run: async () => {
      assets.gameLogo = await loadImg(manifest.brand.gameLogo);
    },
  });
  // Also warm up Blender 9-slice UI textures so zero flicker on first modal open
  for (const uiSpec of Object.values(manifest.gui9Slice)) {
    tasks.push({
      run: async () => {
        await loadImg(uiSpec.path);
      },
    });
  }

  let done = 0;
  const total = tasks.length;
  await Promise.all(
    tasks.map(async (t) => {
      await t.run();
      done++;
      if (onProgress) onProgress(Math.round((done / total) * 100));
    })
  );

  return assets;
}
