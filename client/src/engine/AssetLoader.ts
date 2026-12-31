export type LoadedAsset = HTMLImageElement;

/**
 * Loads and caches 2D image assets by key with graceful placeholder fallback.
 */
export class AssetLoader {
  private readonly cache = new Map<string, LoadedAsset>();
  private readonly pending = new Map<string, Promise<LoadedAsset | null>>();

  get(key: string): LoadedAsset | null {
    return this.cache.get(key) ?? null;
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  async loadImage(key: string, src: string): Promise<LoadedAsset | null> {
    const cached = this.cache.get(key);
    if (cached) {
      return cached;
    }

    const inflight = this.pending.get(key);
    if (inflight) {
      return inflight;
    }

    const promise = new Promise<LoadedAsset | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.cache.set(key, img);
        this.pending.delete(key);
        resolve(img);
      };
      img.onerror = () => {
        this.pending.delete(key);
        resolve(null);
      };
      img.src = src;
    });

    this.pending.set(key, promise);
    return promise;
  }

  async preload(entries: ReadonlyArray<{ readonly key: string; readonly src: string }>): Promise<void> {
    await Promise.all(entries.map((entry) => this.loadImage(entry.key, entry.src)));
  }

  clear(): void {
    this.cache.clear();
    this.pending.clear();
  }
}
