import type { AssetLoader } from './AssetLoader';

export interface SceneContext {
  readonly ctx: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;
  readonly deltaMs: number;
  readonly nowMs: number;
  readonly assets: AssetLoader;
}

export interface Scene {
  readonly id: string;
  onEnter?(): void;
  onExit?(): void;
  update?(deltaMs: number, nowMs: number): void;
  render(context: SceneContext): void;
}

/**
 * Coordinates active scene lifecycle (enter/exit) and delegates frame updates/renders.
 */
export class SceneManager {
  private readonly scenes = new Map<string, Scene>();
  private activeScene: Scene | null = null;

  register(scene: Scene): void {
    this.scenes.set(scene.id, scene);
  }

  getActiveScene(): Scene | null {
    return this.activeScene;
  }

  switchTo(id: string): boolean {
    const next = this.scenes.get(id);
    if (!next) {
      return false;
    }

    if (this.activeScene && this.activeScene.id !== next.id) {
      this.activeScene.onExit?.();
    }

    this.activeScene = next;
    this.activeScene.onEnter?.();
    return true;
  }

  update(deltaMs: number, nowMs: number): void {
    this.activeScene?.update?.(deltaMs, nowMs);
  }

  render(context: SceneContext): void {
    this.activeScene?.render(context);
  }
}
