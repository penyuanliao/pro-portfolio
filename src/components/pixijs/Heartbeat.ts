import type { Application, Ticker } from 'pixi.js'

export interface Updatable {
  update(deltaTime: number): void;
}

/**
 * 統整心跳機制
 */
export class Heartbeat {
  private listeners: Updatable[] = []
  private readonly app!: Application;
  private isRunning: boolean = false;

  constructor(app: Application) {
    this.app = app
  }
  // 更新
  private update(ticker: Ticker): void {
    const dt = ticker.deltaTime
    for (let i = 0; i < this.listeners.length; i++) {
      this.listeners[i].update(dt)
    }
  }
  // 開始更新機制
  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.app.ticker.add(this.update, this);
  }

  public stop(): void {
    if (!this.isRunning) return;
    this.isRunning = false;
    this.app.ticker.remove(this.update, this);
  }

  public add(item: Updatable): void {
    if (!this.listeners.includes(item)) {
      this.listeners.push(item);
    }
  }
  public remove(item: Updatable): void {
    const index = this.listeners.indexOf(item)
    if (index !== -1) {
      this.listeners.splice(index, 1)
    }
  }
  public destroy(): void {
    this.listeners = []
    this.stop();
  }
}