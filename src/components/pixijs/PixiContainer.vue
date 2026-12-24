<script setup lang="ts">
import { onMounted, onUnmounted, type PropType, ref } from 'vue'
import type { Application } from 'pixi.js'
import Pixi3DApp from '@/components/pixijs/Pixi3DApp.ts'

const props = defineProps({
  pixiApp: {
    type: Function as unknown as PropType<new () => Application>,
    required: true,
  },
})

const pixiContainer = ref<HTMLDivElement | null>(null)

const pixiEventApp = ref<Application | null>(null)

const createPixi = async (size?: { width: number; height: number }) => {
  const PixiApp = props.pixiApp
  const app = new PixiApp() as Pixi3DApp;
  await app.init({
    width: size?.width,
    height: size?.height,
    background: 0x1099bb,
    antialias: true,
    autoDensity: true,
    resolution: Math.min(window.devicePixelRatio, 2),
    preference: 'webgpu', // 'webgl' or 'webgpu';
    resizeTo: window, // 自動跟隨整個瀏覽器視窗大小
  })
  // app.resizeTo = null; // 移除自動縮放
  // app.queueResize(); // 手動更新
  app.createScene();
  return app
}

const setupPixi = async () => {
  pixiEventApp.value = await createPixi()
  if (pixiContainer.value) pixiContainer.value.appendChild(pixiEventApp.value.canvas)
}

const setupEvent = () => {}

onMounted(() => {
  setupPixi()
  setupEvent()
})
onUnmounted(() => {})
</script>

<template>
  <div class="pixi-container" ref="pixiContainer" id="pixiContainer">
    <slot />
  </div>
</template>

<style scoped></style>
