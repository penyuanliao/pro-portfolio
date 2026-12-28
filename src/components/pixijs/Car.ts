import RAPIER from '@dimforge/rapier3d-compat'
import { Assets, Ticker } from 'pixi.js'
import { Model3D, SpotLight } from '@pixi/3d'

export class Car {
  model?: Model3D
  private body?: RAPIER.RigidBody
  private world: RAPIER.World
  private ticker: Ticker
  private keys: Set<string>

  // private config: {
  //   speed: number
  //   acceleration: number
  //   maxSpeed: number
  //   maxAcceleration: number
  //   maxSteerAngle: number
  //   maxSteerSpeed: number
  //   maxSteerAngleChange: number
  //   maxSteerAngleChangePerTick: number
  // }
  private headLightLeft?: SpotLight
  private headLightRight?: SpotLight
  private headLightVisible: boolean = false

  public set headLightOn(value: boolean) {
    this.headLightVisible = value
    if (this.headLightLeft) this.headLightLeft.visible = this.headLightVisible
    if (this.headLightRight) this.headLightRight.visible = this.headLightVisible
  }
  public get headLightOn(): boolean {
    return this.headLightVisible;
  }

  constructor(world: RAPIER.World, ticker: Ticker, keys: Set<string>) {
    this.world = world
    this.ticker = ticker
    this.keys = keys
  }

  // 建立物件
  async load(): Promise<Model3D> {
    const source = await Assets.load('/assets/cesium_milk_truck.glb')
    this.model = new Model3D({ source })
    this.model.scale.set(1)
    this.model.position.set(-1.5, 1, 0)

    // Truck 剛體
    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(-1.5, 2, 0) // Truck 初始位置
      .lockRotations() // 防止翻車(手動控制)
    this.body = this.world.createRigidBody(bodyDesc)
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(0.75, 0.5, 1.2), this.body)

    // 查看有哪些動畫
    console.log(this.model.player?.animationLabels)

    this.createHeadlight()
    this.setupTicker()
    return this.model
  }

  private createHeadlight(): void {
    // 建立2車頭燈 SpotLight，燈光是往車子前面打光
    const headlightOptions = {
      color: 0xffe4b5, // 暖白／偏黃燈色
      intensity: 45, // 距離越遠衰減越快（平方反比），需要調高才照得亮地面
      range: 25, // 照射距離
      coneAngle: 28, // 光錐張開角度（度）
      penumbra: 0.45, // 邊緣柔化程度（0 銳利、越接近 1 邊緣越柔和）
      castShadow: false, // 若只想讓其中一盞算陰影以省效能，可只開單邊
    }
    // 左車頭燈
    const left = new SpotLight(headlightOptions)
    left.position.set(-0.8, 1, 2.1) // 車頭左側
    left.rotation.set(-0.12, Math.PI, 0)
    left.lookAt({ x: left.position.x, y: 0.1, z: 5 })

    // 右車頭燈
    const right = new SpotLight(headlightOptions)
    right.position.set(0.8, 1, 2.1) // 車頭右側
    right.rotation.set(-0.12, Math.PI, 0)
    right.lookAt({ x: right.position.x, y: 0.1, z: 5 }) // 往前照

    this.headLightLeft = left
    this.headLightRight = right

    this.headLightLeft.visible = this.headLightVisible
    this.headLightRight.visible = this.headLightVisible

    this.model!.addChild(left)
    this.model!.addChild(right)
  }

  private currentSpeed = 0

  private setupTicker(): void {
    const acceleration = 8   // 加速度 m/s²
    const deceleration = 15  // 煞車減速度 m/s²
    const friction = 4       // 自然摩擦力 m/s²
    const maxSpeed = 10      // 最大速度 m/s
    const turnSpeed = 0.03

    this.ticker.add((ticker: Ticker) => {
      if (!this.model || !this.body) return
      const dt = ticker.deltaMS / 1000

      if (this.keys.has('a')) this.model.rotation.y += turnSpeed * dt * 60
      if (this.keys.has('d')) this.model.rotation.y -= turnSpeed * dt * 60

      if (this.keys.has('s')) {
        this.currentSpeed = Math.min(this.currentSpeed + acceleration * dt, maxSpeed)
      } else if (this.keys.has('w')) {
        this.currentSpeed = Math.max(this.currentSpeed - deceleration * dt, -maxSpeed / 2)
      } else {
        const drag = friction * dt
        if (Math.abs(this.currentSpeed) < drag) this.currentSpeed = 0
        else this.currentSpeed -= Math.sign(this.currentSpeed) * drag
      }

      // 用 velocity 移動，保留 Y 軸重力
      const vy = this.body.linvel().y
      const vx = -Math.sin(this.model.rotation.y) * this.currentSpeed
      const vz = -Math.cos(this.model.rotation.y) * this.currentSpeed
      this.body.setLinvel({ x: vx, y: vy, z: vz }, true)

      // 步進物理並同步位置
      const pos = this.body.translation()
      this.model.position.set(pos.x, pos.y - 0.5, pos.z)

      const moving = Math.abs(this.currentSpeed) > 0.1
      if (moving) {
        if (this.model.player) {
          this.model.player.getState('Wheels').animationSpeed = this.currentSpeed > 0 ? 1 : -1
        }
        if (!this.model.player?.playing) this.model.player?.play('Wheels')
      } else if (!moving && this.model.player?.playing) {
        this.model.player?.stop()
      }
    })
  }
}
