<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    active?: boolean
    dimmed?: boolean
    density?: number
  }>(),
  {
    active: true,
    dimmed: false,
    density: 1,
  },
)

const isNewYearSeason = (date = new Date()) => {
  const month = date.getMonth()
  const day = date.getDate()
  return (month === 11 && day >= 18) || (month === 0 && day <= 15)
}

const inSeason = ref(false)
const isActive = computed(() => props.active && inSeason.value)

interface Flake {
  x: number
  y: number
  radius: number
  speed: number
  alpha: number
  swayAmp: number
  swayFreq: number
  phase: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let rafId: number | null = null
let resizeObserver: ResizeObserver | null = null
let flakes: Flake[] = []
let width = 0
let height = 0
let lastTime = 0
let reducedMotion = false
let mediaQuery: MediaQueryList | null = null

const isLightMode = () => document.documentElement.classList.contains('light-mode')

const createFlake = (randomY: boolean): Flake => ({
  x: Math.random() * Math.max(width, 1),
  y: randomY ? Math.random() * Math.max(height, 1) : -6 - Math.random() * 24,
  radius: 1 + Math.random() * 2,
  speed: 14 + Math.random() * 26,
  alpha: 0.14 + Math.random() * 0.34,
  swayAmp: 6 + Math.random() * 14,
  swayFreq: 0.4 + Math.random() * 0.8,
  phase: Math.random() * Math.PI * 2,
})

const rebuildFlakes = () => {
  const area = width * height
  const target = Math.max(18, Math.min(90, Math.round((area / 18000) * props.density)))
  if (flakes.length < target) {
    while (flakes.length < target) {
      flakes.push(createFlake(true))
    }
  } else if (flakes.length > target) {
    flakes.length = target
  }
}

const resize = () => {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  width = Math.max(0, rect.width)
  height = Math.max(0, rect.height)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  rebuildFlakes()
  draw(0)
}

const draw = (timeSec: number) => {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)
  if (!isActive.value || width === 0 || height === 0) return

  const rgb = isLightMode() ? '110, 145, 180' : '255, 255, 255'
  for (const f of flakes) {
    const drawX = f.x + Math.sin(timeSec * f.swayFreq + f.phase) * f.swayAmp
    ctx.fillStyle = `rgba(${rgb}, ${f.alpha})`
    ctx.beginPath()
    ctx.arc(drawX, f.y, f.radius, 0, Math.PI * 2)
    ctx.fill()
  }
}

const step = (now: number) => {
  if (!isActive.value || reducedMotion) {
    rafId = null
    return
  }
  if (!lastTime) lastTime = now
  const dt = Math.min((now - lastTime) / 1000, 0.05)
  lastTime = now

  for (let i = 0; i < flakes.length; i++) {
    const f = flakes[i]
    f.y += f.speed * dt
    if (f.y - f.radius > height + 8) {
      flakes[i] = createFlake(false)
    }
  }

  draw(now / 1000)
  rafId = requestAnimationFrame(step)
}

const startLoop = () => {
  if (rafId !== null || !isActive.value) return
  lastTime = 0
  if (reducedMotion) {
    draw(0)
    return
  }
  rafId = requestAnimationFrame(step)
}

const stopLoop = () => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

watch(
  isActive,
  (enabled) => {
    if (enabled) {
      resize()
      startLoop()
    } else {
      stopLoop()
      draw(0)
    }
  },
)

const onMotionChange = (e: MediaQueryListEvent) => {
  reducedMotion = e.matches
  if (reducedMotion) {
    stopLoop()
    draw(0)
  } else {
    startLoop()
  }
}

onMounted(() => {
  inSeason.value = isNewYearSeason()
  mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion = mediaQuery.matches
  mediaQuery.addEventListener?.('change', onMotionChange)

  resize()
  if (canvasRef.value) {
    resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvasRef.value)
  }
  startLoop()
})

onUnmounted(() => {
  stopLoop()
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  mediaQuery?.removeEventListener?.('change', onMotionChange)
})
</script>

<template>
  <canvas
    ref="canvasRef"
    aria-hidden="true"
    class="snow-overlay pointer-events-none block h-full w-full"
    :class="{ 'is-hidden': !isActive || dimmed }"
  />
</template>

<style scoped lang="scss">
.snow-overlay {
  opacity: 1;
  transition: opacity 0.25s ease;

  &.is-hidden {
    opacity: 0;
  }
}
</style>
