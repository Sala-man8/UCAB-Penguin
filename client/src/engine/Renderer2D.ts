import { AssetLoader } from './AssetLoader';
import { SceneManager, type Scene } from './SceneManager';

export interface Renderer2DOptions {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
  readonly assets?: AssetLoader;
  readonly sceneManager?: SceneManager;
}

/**
 * Drives the requestAnimationFrame 2D loop, delegating update and draw calls to SceneManager.
 */
export class Renderer2D {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
  readonly assets: AssetLoader;
  readonly sceneManager: SceneManager;

  private rafId: number | null = null;
  private lastTime = 0;

  constructor(options: Renderer2DOptions) {
    this.canvas = options.canvas;
    this.width = options.width;
    this.height = options.height;
    this.assets = options.assets ?? new AssetLoader();
    this.sceneManager = options.sceneManager ?? new SceneManager();
  }

  registerScene(scene: Scene): void {
    this.sceneManager.register(scene);
  }

  switchScene(id: string): boolean {
    return this.sceneManager.switchTo(id);
  }

  start(): void {
    if (this.rafId !== null) {
      return;
    }
    this.lastTime = performance.now();

    const tick = (nowMs: number) => {
      const deltaMs = Math.min(nowMs - this.lastTime, 100);
      this.lastTime = nowMs;

      const ctx = this.canvas.getContext('2d');
      if (ctx) {
        this.sceneManager.update(deltaMs, nowMs);
        ctx.clearRect(0, 0, this.width, this.height);
        this.sceneManager.render({
          ctx,
          width: this.width,
          height: this.height,
          deltaMs,
          nowMs,
          assets: this.assets,
        });
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
