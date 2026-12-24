import { Application } from 'pixi.js'


class PixiApp extends Application {
  constructor() {
    console.log('Create PixiEvent')
    super()

    this.setupInit()
  }
  private setupInit(): void {
    this.setupEvent()
  }

  private setupEvent(): void {}
}

export default PixiApp;