<script lang="ts">
// 导出给外部页面使用的排序类型
export type SortKey = 'time' | 'views'
export type SortOrder = 'desc' | 'asc'

export default {
  name: 'SearchRecentCard'
}
</script>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'

interface Props {
  modelValue?: string
  sortKey?: SortKey
  sortOrder?: SortOrder
  placeholder?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  sortKey: 'time',
  sortOrder: 'desc',
  placeholder: ''
})

const emit = defineEmits<{
  (e: 'update:modelValue', val: string): void
  (e: 'update:sortKey', val: SortKey): void
  (e: 'update:sortOrder', val: SortOrder): void
}>()

/* 紧凑型点阵与动效配置  */
interface Pt {
  x: number
  y: number
}

interface Particle {
  sx: number; sy: number
  cx: number; cy: number
  tx: number; ty: number
  delay: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let dpr = 1

// 尺寸紧凑化压缩（更小巧精致）
const CAPSULE_WIDTH = 152  // 宽度压缩至 152px
const CAPSULE_HEIGHT = 30 // 高度压缩至 30px
const CELL = 0.95         // 步长压缩，维持细腻微孔质感
const COLS = Math.round(CAPSULE_WIDTH / CELL)   // ~160 格
const ROWS = Math.round(CAPSULE_HEIGHT / CELL)  // ~32 格
const FONT_FAMILY = `-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif`

let timePts: Pt[] = []
let viewsPts: Pt[] = []
let rafId = 0

const getSlotCenterGridX = (key: SortKey) => {
  return key === 'time' ? COLS * 0.25 : COLS * 0.75
}

/** 紧凑型高精文字采样 */
const sampleText = (text: string, targetKey: SortKey): Pt[] => {
  const off = document.createElement('canvas')
  off.width = COLS
  off.height = ROWS
  const c = off.getContext('2d', { willReadFrequently: true })
  if (!c) return []

  // 配合 30px 容器高度，字号优化为 13px
  c.font = `600 13px ${FONT_FAMILY}`
  c.textBaseline = 'middle'
  c.textAlign = 'left'
  c.fillStyle = '#000'

  const chars = [...text]
  const charWidths = chars.map(ch => c.measureText(ch).width)
  const gap = 2 // 字符间空隙
  const totalWidth = charWidths.reduce((sum, w) => sum + w, 0) + (chars.length - 1) * gap

  const slotCenterX = getSlotCenterGridX(targetKey)
  let curX = Math.round(slotCenterX - totalWidth / 2)
  const curY = Math.round(ROWS / 2)

  for (let i = 0; i < chars.length; i++) {
    c.fillText(chars[i]!, curX, curY)
    curX += Math.round(charWidths[i]!) + gap
  }

  const data = c.getImageData(0, 0, COLS, ROWS).data
  const pts: Pt[] = []

  // 严格阈值，保留清晰笔画
  for (let gy = 0; gy < ROWS; gy++) {
    for (let gx = 0; gx < COLS; gx++) {
      if (data[(gy * COLS + gx) * 4 + 3]! > 135) {
        pts.push({
          x: (gx + 0.5) * CELL,
          y: (gy + 0.5) * CELL
        })
      }
    }
  }
  return pts
}

const drawPointSet = (pts: Pt[], alpha: number) => {
  if (!ctx) return
  const isActive = alpha > 0.7
  ctx.fillStyle = isActive ? '#1d1d1f' : 'rgba(0, 0, 0, 0.22)'
  const r = CELL * (isActive ? 0.38 : 0.32)
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!
    ctx.beginPath()
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

const render = (
  timeAlpha: number,
  viewsAlpha: number,
  flyingPts?: Pt[],
  flyingAlpha: number = 1
) => {
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, CAPSULE_WIDTH, CAPSULE_HEIGHT)

  // 底层微弱点阵屏背景
  ctx.fillStyle = 'rgba(0, 0, 0, 0.035)'
  const rDim = CELL * 0.23
  for (let gy = 2; gy < ROWS - 2; gy += 2) {
    for (let gx = 3; gx < COLS - 3; gx += 2) {
      ctx.beginPath()
      ctx.arc((gx + 0.5) * CELL, (gy + 0.5) * CELL, rDim, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  drawPointSet(timePts, timeAlpha)
  drawPointSet(viewsPts, viewsAlpha)

  // 正在横跨爆炸飞跃的粒子
  if (flyingPts && flyingPts.length > 0) {
    ctx.fillStyle = '#1d1d1f'
    ctx.globalAlpha = flyingAlpha
    const rFly = CELL * 0.40
    for (let i = 0; i < flyingPts.length; i++) {
      const p = flyingPts[i]!
      ctx.beginPath()
      ctx.arc(p.x, p.y, rFly, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
}

const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4)
const easeOutBack = (t: number) => {
  const c1 = 1.6
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

const morph = (fromKey: SortKey, toKey: SortKey) => {
  cancelAnimationFrame(rafId)

  const start = fromKey === 'time' ? [...timePts] : [...viewsPts]
  const target = toKey === 'time' ? [...timePts] : [...viewsPts]
  const n = Math.max(start.length, target.length)
  const pick = (arr: Pt[], idx: number) => arr[Math.floor((idx * arr.length) / n)]!

  const fromCenterPx = getSlotCenterGridX(fromKey) * CELL
  const toCenterPx = getSlotCenterGridX(toKey) * CELL
  const moveDir = toCenterPx > fromCenterPx ? 1 : -1

  const particles: Particle[] = []
  for (let i = 0; i < n; i++) {
    const s = pick(start, i)
    const t = pick(target, i)

    const angle = Math.atan2(s.y - CAPSULE_HEIGHT / 2, s.x - fromCenterPx) + (Math.random() - 0.5) * 1.8
    const blastSpeed = (14 + Math.random() * 26) * CELL

    particles.push({
      sx: s.x,
      sy: s.y,
      cx: s.x + Math.cos(angle) * blastSpeed + moveDir * (Math.random() * 18),
      cy: s.y + Math.sin(angle) * blastSpeed,
      tx: t.x,
      ty: t.y,
      delay: Math.random() * 0.16
    })
  }

  const startTime = performance.now()
  const DURATION = 720
  const SPLIT = 0.40

  const step = (now: number) => {
    const elapsed = now - startTime
    const progress = Math.min(1, elapsed / DURATION)
    const pts: Pt[] = new Array(n)

    for (let i = 0; i < n; i++) {
      const p = particles[i]!
      const u = Math.max(0, Math.min(1, (progress - p.delay) / (1 - 0.16)))

      if (u < SPLIT) {
        const k = easeOutQuart(u / SPLIT)
        pts[i] = {
          x: p.sx + (p.cx - p.sx) * k,
          y: p.sy + (p.cy - p.sy) * k
        }
      } else {
        const k = easeOutBack((u - SPLIT) / (1 - SPLIT))
        pts[i] = {
          x: p.cx + (p.tx - p.cx) * k,
          y: p.cy + (p.ty - p.cy) * k
        }
      }
    }

    let tAlpha = 0.22
    let vAlpha = 0.22

    if (fromKey === 'time') {
      tAlpha = Math.max(0.22, 1.0 - progress * 1.8)
      vAlpha = progress < 0.4 ? 0.22 : 0.22 + (progress - 0.4) * (0.78 / 0.6)
    } else {
      vAlpha = Math.max(0.22, 1.0 - progress * 1.8)
      tAlpha = progress < 0.4 ? 0.22 : 0.22 + (progress - 0.4) * (0.78 / 0.6)
    }

    const flyingAlpha = progress > 0.75 ? Math.max(0, (1 - progress) / 0.25) : 1
    render(tAlpha, vAlpha, pts, flyingAlpha)

    if (progress < 1) {
      rafId = requestAnimationFrame(step)
    } else {
      rafId = 0
      render(toKey === 'time' ? 1.0 : 0.22, toKey === 'views' ? 1.0 : 0.22)
    }
  }

  rafId = requestAnimationFrame(step)
}

const setupCanvas = () => {
  const canvas = canvasRef.value
  if (!canvas) return
  dpr = window.devicePixelRatio || 1

  canvas.width = Math.round(CAPSULE_WIDTH * dpr)
  canvas.height = Math.round(CAPSULE_HEIGHT * dpr)
  canvas.style.width = `${CAPSULE_WIDTH}px`
  canvas.style.height = `${CAPSULE_HEIGHT}px`
  ctx = canvas.getContext('2d')
}

const handleCapsuleClick = (e: MouseEvent) => {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const clickX = e.clientX - rect.left
  const clickedKey: SortKey = clickX < rect.width / 2 ? 'time' : 'views'

  const nextKey: SortKey = clickedKey === props.sortKey
    ? (props.sortKey === 'time' ? 'views' : 'time')
    : clickedKey

  emit('update:sortKey', nextKey)
}

const toggleOrder = () => {
  emit('update:sortOrder', props.sortOrder === 'desc' ? 'asc' : 'desc')
}

const onInput = (e: Event) => {
  emit('update:modelValue', (e.target as HTMLInputElement).value)
}

const clearSearch = () => {
  emit('update:modelValue', '')
}

watch(
  () => props.sortKey,
  (newKey, oldKey) => {
    if (newKey !== oldKey) {
      morph(oldKey ?? 'time', newKey)
    }
  }
)

const initAll = () => {
  setupCanvas()
  timePts = sampleText('发布时间', 'time')
  viewsPts = sampleText('浏览量', 'views')
  render(props.sortKey === 'time' ? 1.0 : 0.22, props.sortKey === 'views' ? 1.0 : 0.22)
}

onMounted(async () => {
  await nextTick()
  initAll()
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
})
</script>

<template>
  <div class="search-card-container">
    <!-- 顶部操作栏 -->
    <div class="search-card__header">
      <div class="search-card__header-left">
        <svg class="header-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <span class="header-title">搜索框</span>
      </div>

      <div class="search-card__header-right">
        <!-- 紧凑型点阵双槽胶囊 -->
        <div class="sort-capsule" @click="handleCapsuleClick" title="点击切换排序依据">
          <div class="sort-capsule__slider" :class="{ 'is-right': sortKey === 'views' }"></div>
          <canvas ref="canvasRef" class="sort-capsule__canvas" aria-hidden="true"></canvas>
        </div>

        <!-- 最右侧精致紧凑 UI 按钮 -->
        <button class="order-btn" @click="toggleOrder" :title="sortOrder === 'desc' ? '当前为最新优先' : '当前为最早优先'">
          <svg class="order-arrow" :class="{ 'is-asc': sortOrder === 'asc' }" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <polyline points="19 12 12 19 5 12"></polyline>
          </svg>
          <span class="order-text">{{ sortOrder === 'desc' ? '最新' : '最早' }}</span>
        </button>
      </div>
    </div>

    <!-- 紧凑分割线 -->
    <div class="search-card__divider"></div>

    <!-- 底部搜索框 -->
    <div class="search-card__input-wrapper">
      <svg class="input-search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>

      <input
        type="text"
        :value="modelValue"
        @input="onInput"
        :placeholder="placeholder"
        class="search-input"
      />

      <button v-if="modelValue" class="clear-btn" @click="clearSearch" aria-label="清空搜索内容">
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.search-card-container {
  width: 100%;
  background: rgba(246, 246, 248, 0.92);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 18px;
  padding: 12px 18px 14px 18px;
  box-sizing: border-box;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.85);
}

.search-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 32px;
}

.search-card__header-left {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #1a1a1a;
}

.header-icon {
  color: #1a1a1a;
}

.header-title {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.2px;
}

.search-card__header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 压缩后的紧凑型点阵双槽胶囊 */
.sort-capsule {
  position: relative;
  width: 152px;
  height: 30px;
  background: #E8E8EC;
  border-radius: 999px;
  padding: 2.5px;
  display: flex;
  cursor: pointer;
  user-select: none;
  box-sizing: border-box;
  overflow: hidden;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.05);
}

.sort-capsule__slider {
  position: absolute;
  top: 2.5px;
  left: 2.5px;
  width: calc(50% - 2.5px);
  height: calc(100% - 5px);
  background: #ffffff;
  border-radius: 999px;
  box-shadow: 0 1.5px 5px rgba(0, 0, 0, 0.08), 0 1px 2px rgba(0, 0, 0, 0.04);
  transition: transform 0.38s cubic-bezier(0.34, 1.25, 0.64, 1);
  pointer-events: none;
}

.sort-capsule__slider.is-right {
  transform: translateX(100%);
}

.sort-capsule__canvas {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}

/* 压缩后的最右侧紧凑 UI 按钮 (高度 30px) */
.order-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 11px;
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.04);
  border-radius: 999px;
  cursor: pointer;
  box-shadow: 0 1.5px 5px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.03);
  transition: all 0.25s ease;
  user-select: none;
}

.order-btn:hover {
  background: #fafafa;
  transform: translateY(-0.5px);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.08);
}

.order-btn:active {
  transform: translateY(0);
}

.order-arrow {
  color: #374151;
  transition: transform 0.35s cubic-bezier(0.34, 1.4, 0.64, 1);
}

.order-arrow.is-asc {
  transform: rotate(180deg);
}

.order-text {
  font-size: 12.5px;
  font-weight: 600;
  color: #1f2937;
  letter-spacing: 0.2px;
}

/* 压缩分割线上下留白 */
.search-card__divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.06);
  margin: 9px 0 11px 0;
}

/* 底部搜索框高度微调为 38px */
.search-card__input-wrapper {
  position: relative;
  width: 100%;
  height: 38px;
  background: #ffffff;
  border-radius: 999px;
  display: flex;
  align-items: center;
  padding: 0 14px;
  box-sizing: border-box;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  border: 1px solid rgba(0, 0, 0, 0.05);
  transition: border-color 0.2s, box-shadow 0.2s;
}

.search-card__input-wrapper:focus-within {
  border-color: #23c483;
  box-shadow: 0 0 0 3px rgba(35, 196, 131, 0.15);
}

.input-search-icon {
  color: #9ca3af;
  flex-shrink: 0;
  margin-right: 8px;
}

.search-input {
  flex: 1;
  height: 100%;
  border: none;
  outline: none;
  background: transparent;
  font-size: 13.5px;
  color: #1f2937;
}

.search-input::placeholder {
  color: #9ca3af;
}

.clear-btn {
  background: #e5e7eb;
  border: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
  padding: 0;
  margin-left: 6px;
}

.clear-btn:hover {
  background: #d1d5db;
  color: #111827;
}

@media (max-width: 640px) {
  .search-card-container {
    padding: 10px 12px 12px 12px;
  }
  .search-card__header {
    flex-direction: column;
    align-items: flex-start;
  }
  .search-card__header-right {
    width: 100%;
    justify-content: space-between;
  }
}
</style>