import { type Application, Container } from 'pixi.js'

export class Settings extends Container {
  private delegate!: Application

  public _theme: 'dark' | 'light' = 'dark'
  public set theme(value: 'dark' | 'light') {
    this._theme = value
  }
  public get theme(): string {
    return this._theme
  }

  constructor(delegate: Application) {
    super()

    this.delegate = delegate
  }
  public apply() {
    if (this._theme === 'dark') {
      this.delegate.renderer.background.color = 0x1099bb
    } else {
      this.delegate.renderer.background.color = 0xffffff
    }
  }
}