import RAPIER from '@dimforge/rapier3d-compat'
import { Application, Assets, Container, Graphics, Matrix, Sprite, Texture, Ticker } from 'pixi.js'
import {
  AmbientLight,
  DirectionalLight,
  Material3D,
  Mesh3D,
  PlaneGeometry,
  View3D,
} from '@pixi/3d'
import { OrbitCamera } from '@pixi/3d/extras'
import { Settings } from '@/components/pixijs/Settings.ts'
import { Car } from '@/components/pixijs/Car.ts'
import { Heartbeat } from '@/components/pixijs/Heartbeat.ts'

class Pixi3DApp extends Application {
  // 介面層
  private uiLayer!: Container
  // 3d物件層
  private view3d!: View3D
  // 汽車
  private car?: Car
  // 介面設定
  private settings: Settings = new Settings(this)
  // 按鈕
  private keys = new Set<string>()
  // 物理引擎
  private world?: RAPIER.World
  // 心跳更新
  private heartbeat: Heartbeat = new Heartbeat(this);

  constructor() {
    console.log('Create PixiEvent')
    super()

    this.setupInit();
  }
  private setupInit(): void {
    this.setupEvent()
  }
  // 建立介面
  private createUI(): void {
    this.uiLayer = new Container()
    this.stage.addChild(this.uiLayer)
  }
  private setupEvent(): void {
    window.addEventListener('keydown', (e) => this.keys.add(e.key.toLowerCase()))
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()))
  }
  // 建立3D場景
  public createView3D() {
    const view3d = new View3D({
      autoResize: true,
      shadowQuality: 'low',
      environment: { skyColor: 0xc9d6ff, groundColor: 0x3a2f45, intensity: 0.6 },
    })

    view3d.camera.position.set(3, 5, 15)

    this.stage.addChild(view3d)
    this.view3d = view3d;
    return view3d
  }
  private async initPhysics(): Promise<void> {
    // 初始化重力系統
    await RAPIER.init()
    // 建立重力世界
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })

    // 地板
    this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(5, 0.1, 5) // 對應視覺地板 PlaneGeometry width:10, height:10
      .setTranslation(0, -0.1, 0) // 地板位置
    )

    // 步進物理（每幀）
    this.ticker.add(() => this.world?.step())
  }

  public async createScene() {
    const view3d = this.createView3D()

    this.heartbeat.start();

    // Light
    await this.createLights()

    // Object

    const floor = new Mesh3D({
      geometry: new PlaneGeometry({ width: 10, height: 10 }),
      material: new Material3D({ baseColor: 0x3a2f45, roughness: 0.85 }),
      castShadow: true,
    })
    floor.rotation.x = -Math.PI / 2
    view3d.root.addChild(floor)

    // const cube = new Mesh3D({
    //   geometry: new CubeGeometry({ width: 0.8, height: 0.8, depth: 0.8 }),
    //   material: new Material3D({ baseColor: 0xdd4444, roughness: 0.5 }),
    // })
    //
    // cube.position.y = 0.4
    // view3d.root.addChild(cube)
    // this.addTicker(cube)

    this.createOrbitCamera(view3d)

    await this.initPhysics()
    this.car = new Car(this.world!, this.ticker, this.keys)
    const carModel = await this.car.load()
    view3d.root.addChild(carModel)

    this.createUI()
    await this.createControls()
  }

  private async createLights() {

    const { view3d } = this;

    const sun = new DirectionalLight({ color: 0xfff4e0, intensity: 3, castShadow: true })

    sun.position.set(0, 5, 2)

    view3d.root.addChild(sun)

    sun.lookAt({ x: 0, y: 0, z: 0 })
    sun.shadow.cascades = 3

    // 環境光
    const ambientLight = new AmbientLight({ color: 0xffffff, intensity: 0.5 })
    view3d.root.addChild(ambientLight)

    // 聚光燈
/*    const flashlight = new SpotLight({
      color: 0xFFFF00,
      intensity: 50,
      range: 25,
      coneAngle: 30, // 30° half-angle (60° cone)
      penumbra: 0.25, // soft edge over the outer quarter
      castShadow: true,
    })
    flashlight.position.set(2, 5, 5)
    flashlight.lookAt({ x: 0, y: 0, z: 0 })
    view3d.root.addChild(flashlight)*/
    await this.createRoad();
    return
  }


  private onPointerUp = () => {
    console.log('onPointerUp')
    this.settings.theme = this.settings.theme === 'light' ? 'dark' : 'light'
    if (this.car) this.car.headLightOn = !this.car.headLightOn
    // this.settings.apply();
  }
  public addTicker(o: Mesh3D) {
    this.ticker.add((_: Ticker) => {
      o.rotation.y += 0.01
      // const dt = Math.min(ticker.deltaMS / 1000, 1 / 15);
    })
  }
  // 軌道鏡頭 camera controls
  private createOrbitCamera(view: View3D) {
    return new OrbitCamera({
      view,
      target: view.root.getLocalBounds().getCenter(),
      enableDamping: true,
      minDistance: 2,
      maxDistance: 15,
      zoomToCursor: true,
      maxPolarAngle: Math.PI * 0.48, // 最大仰角
    })
  }
  private async createControls(): Promise<void> {
    const color = new Graphics()
      .rect(0, 0, 100, 100)
      .fill({ color: 0x00ff00, alpha: 1 })
      .stroke({ color: 0x000000, width: 2 })
    this.uiLayer.addChild(color)

    await this.logo()
  }
  private async logo(): Promise<void> {
    await Assets.load('/logo.png')
    const sp = new Sprite(Assets.get('/logo.png'))
    sp.position.set(100, 100)
    sp.scale.set(0.5)
    sp.eventMode = 'static'
    sp.addEventListener('pointerup', this.onPointerUp)
    this.uiLayer.addChild(sp)
  }
  private async createRoad(): Promise<void> {
    const baseColorTexture: Texture = await Assets.load('/assets/road_albedo.png')
    baseColorTexture.source.addressMode = 'repeat'

    const normalTexture: Texture = await Assets.load('/assets/road_normal.png')
    normalTexture.source.addressMode = 'repeat'

    const uvMatrix = new Matrix();

    const material = new Material3D({
      baseColorTexture,
      normalTexture,
      roughness: 0.85, // 粗糙度
      uvTransform: uvMatrix
    })
    const repeat = {
      x: 1,
      y: 6,
    }
    const speed: number = 0.6;
    let offsetV = 0

    // 建立道路 Mesh
    const road = new Mesh3D({
      geometry: new PlaneGeometry({ width: 8, height: 10 }),
      material,
      castShadow: false,
    })
    road.rotation.x = -Math.PI / 2
    road.position.y = 0.01 // 略高於地板，避免 z-fighting
    this.view3d.root.addChild(road)

    this.ticker.add((ticker) => {
      const dt = ticker.deltaMS / 1000;
      offsetV = (offsetV  + speed * dt) % 1;
      // 依 KHR_texture_transform 規則：先 scale 再 translate
      uvMatrix.identity().scale(repeat.x, repeat.y).translate(0, offsetV);
      material.uvTransform = uvMatrix;
    });

  }
}

export default Pixi3DApp;