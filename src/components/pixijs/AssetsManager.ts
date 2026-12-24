import { type AssetInitOptions, Assets, type AssetsBundle } from 'pixi.js'
export class AssetsManager {
  private manifest: AssetsBundle[] = []

  private totalFiles: number = 0

  constructor() {}

  public async init(manifest: AssetsBundle[]) {
    this.manifest = manifest

    // 初始化清單
    await Assets.init({ manifest: this.manifest } as unknown as AssetInitOptions)
  }
  public async load(name: string): Promise<boolean> {
    if (!this.manifest) {
      throw new Error('AssetsManager not initialized')
    }
    // 1. 載入資源
    if (name) {
      await Assets.loadBundle(name)
    } else {
      const bound = this.manifest.map((bundle) => {
        if (Array.isArray(bundle.assets)) {
          this.totalFiles += bundle.assets.length
        } else {
          this.totalFiles++
        }
        return bundle.name ? bundle.name : 'other'
      })
      for (const name of bound) {
        await Assets.loadBundle(name)
      }
    }
    return true
  }
  public async loadFiles(list: string[]): Promise<boolean> {
    await Assets.load(list, (progress: number) => {
      const percent = Math.round(progress * 100)
      console.log(`目前進度：${percent}%`)
    })
    return true
  }

  public static getInstance(): AssetsManager {
    return new AssetsManager()
  }
}