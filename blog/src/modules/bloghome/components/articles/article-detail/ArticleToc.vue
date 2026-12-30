<template>
  <div class="elastic-sidebar" :class="{ 'is-open': isOpen }">
    <svg v-show="!isMobile || expanded || animating" class="sidebar-svg" :viewBox="`0 0 350 ${svgHeight}`" preserveAspectRatio="none">
      <path class="s-path" fill="rgba(243, 245, 248, 0.94)" :d="currentPath" @mousedown="startDrag"
        @touchstart="startDrag" />
    </svg>

    <!--  提示文字  -->
    <transition name="hint-fade">
      <div class="sidebar-hint-text" v-show="showHintText">
        目录
      </div>
    </transition>

    <!-- 移动端：点按钮打开，点遮罩关闭 -->
    <button v-if="isMobile && headings.length && !expanded" type="button" class="toc-fab" aria-label="打开目录"
      @click="openSidebar">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
        stroke-linecap="round">
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
      </svg>
    </button>
    <div v-if="isMobile && expanded" class="toc-mask" @click="closeSidebar"></div>

    <div class="sidebar-content" :class="{ 'active': isOpen }">
      <!-- 头部 -->
      <div class="toc__header">
        <div class="toc__icon-wrap">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round">
            <line x1="8" y1="6" x2="21" y2="6"></line>
            <line x1="8" y1="12" x2="21" y2="12"></line>
            <line x1="8" y1="18" x2="21" y2="18"></line>
            <line x1="3" y1="6" x2="3.01" y2="6"></line>
            <line x1="3" y1="12" x2="3.01" y2="12"></line>
            <line x1="3" y1="18" x2="3.01" y2="18"></line>
          </svg>
        </div>
        <div class="toc__title-group">
          <span class="toc__title">目录</span>
          <span class="toc__subtitle">CONTENTS</span>
        </div>
      </div>

      <!-- 目录列表 -->
      <div class="toc-list">
        <a v-for="(h, i) in headings" :key="i" class="toc__item" :class="[
          `toc__item--h${h.level}`,
          { 'toc__item--active': activeHeading === i }
        ]" :style="{ paddingLeft: `${16 + (h.level - 1) * 14}px` }" @click.prevent="handleTocClick(i)">
          <span class="toc__dot"></span>
          <span class="toc__text">{{ h.text }}</span>
        </a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useElasticSidebar } from './useElasticSidebar'

defineProps<{
  headings: { text: string; level: number }[]
  activeHeading: number
}>()
const emit = defineEmits<{ select: [index: number] }>()

const {
  svgHeight, currentPath, isMobile, isOpen, expanded, animating,
  showHintText, startDrag, openSidebar, closeSidebar
} = useElasticSidebar()

function handleTocClick(index: number) {
  emit('select', index)
  closeSidebar()
}
</script>

<style scoped>
.elastic-sidebar {
  position: fixed;
  top: 0px;
  right: 0;
  width: 350px;
  height: 100vh;
  z-index: 90;
  pointer-events: none;
}

.sidebar-svg {
  position: absolute;
  top: 0;
  right: 0;
  width: 100%;
  height: 100%;
  transform: scaleX(-1);
  overflow: visible;
}

.s-path {
  cursor: grab;
  pointer-events: auto;
  filter: drop-shadow(-8px 0px 18px rgba(0, 0, 0, 0.07));
}

.s-path:active {
  cursor: grabbing;
}

.sidebar-hint-text {
  position: absolute;
  top: 50%;
  right: 18px;
  transform: translateY(-50%) translateX(0);
  font-family: 'YouSheBiaoTiHei', sans-serif;
  font-size: 16px;
  color: #4b5563;
  writing-mode: vertical-rl;
  letter-spacing: 4px;
  pointer-events: none;
  z-index: 10;
  text-shadow: 0 1px 2px rgba(255, 255, 255, 0.9);
}

.hint-fade-enter-active,
.hint-fade-leave-active {
  transition: opacity 0.8s ease, transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.hint-fade-enter-from,
.hint-fade-leave-to {
  opacity: 0;
  transform: translateY(-50%) translateX(30px);
}

/* 弹性背景本身就是卡片，内容层只放文字，铺满整个高度 */
.sidebar-content {
  position: absolute;
  top: 0;
  right: 0;
  width: 280px; /* 与 useElasticSidebar.ts 里的 OPEN_BASE 一致 */
  height: 100%;
  box-sizing: border-box;
  padding: 80px 20px 40px 16px;
  opacity: 0;
  z-index: -1;
  overflow-y: auto;
  overscroll-behavior: contain;
  pointer-events: none;
  transition: opacity 300ms ease, transform 300ms cubic-bezier(0.16, 1, 0.3, 1);
  transform: translateX(30px);
}

.sidebar-content.active {
  opacity: 1;
  z-index: 2;
  transform: translateX(0);
  pointer-events: auto;
}

.sidebar-content::-webkit-scrollbar {
  display: none;
}

.toc__header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
  padding-left: 10px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.toc__icon-wrap {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04), inset 0 1px 1px rgba(255, 255, 255, 1);
}

.toc__title-group {
  display: flex;
  flex-direction: column;
}

.toc__title {
  font-family: 'ShangShouJiangHuShuFa';
  font-size: 18px;
  color: #1f2937;
  letter-spacing: 1px;
}

.toc__subtitle {
  font-size: 9px;
  color: #9ca3af;
  font-weight: 700;
  letter-spacing: 1.5px;
}

.toc-list {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-left: 6px;
}

.toc-list::before {
  content: '';
  position: absolute;
  top: 10px;
  bottom: 20px;
  left: 12px;
  width: 2px;
  background: rgba(0, 0, 0, 0.06);
  border-radius: 2px;
}

.toc__item {
  position: relative;
  display: flex;
  align-items: center;
  text-decoration: none;
  padding-top: 8px;
  padding-bottom: 8px;
  padding-right: 12px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  color: #4b5563;
}

.toc__text {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: all 0.2s ease;
}

.toc__item--h1 .toc__text {
  font-weight: 600;
  font-size: 14.5px;
  color: #1f2937;
}

.toc__item--h2 .toc__text {
  font-size: 13.5px;
  color: #4b5563;
}

.toc__item--h3 .toc__text {
  font-size: 12.5px;
  color: #6b7280;
}

.toc__dot {
  position: absolute;
  left: 3px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #cbd5e1;
  border: 1.5px solid #f5f7fa;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  z-index: 1;
}

.toc__item--h1 .toc__dot {
  width: 7px;
  height: 7px;
  left: 2.5px;
}

.toc__item:hover {
  background: rgba(255, 255, 255, 0.6);
  transform: translateX(4px);
}

.toc__item--h4 .toc__text {
  font-size: 12px;
  color: #9ca3af;
}

.toc__item:hover .toc__text {
  color: #111827;
}

.toc__item:hover .toc__dot {
  background: #94a3b8;
  transform: scale(1.3);
}

.toc__item--active {
  background: rgba(255, 255, 255, 0.95);
  border: 1px solid rgba(0, 0, 0, 0.04);
  box-shadow:
    0 4px 12px rgba(0, 0, 0, 0.04),
    inset 0 1px 1px rgba(255, 255, 255, 1);
  transform: translateX(4px);
}

.toc__item--active .toc__text {
  color: #111827;
  font-weight: 600;
}

.toc__item--active .toc__dot {
  width: 8px;
  height: 8px;
  left: 2px;
  background: #1f2937;
  border: 2px solid #ffffff;
  box-shadow: 0 0 6px rgba(0, 0, 0, 0.2);
  transform: scale(1.1);
}

@media (max-width: 768px) {
  .elastic-sidebar {
    height: 100dvh;
  }

  .toc-fab {
    position: fixed;
    right: 16px;
    bottom: calc(24px + env(safe-area-inset-bottom, 0px));
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 50%;
    background: #fafafa;
    color: #10b981;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
    pointer-events: auto;
  }

  /* 层级：遮罩 < 弹性背景 < 目录内容 */
  .sidebar-svg {
    z-index: 2;
  }

  .sidebar-content.active {
    z-index: 3;
  }

  .toc-mask {
    position: fixed;
    inset: 0;
    z-index: 1;
    background: rgba(0, 0, 0, 0.3);
    pointer-events: auto;
    touch-action: none;
  }

  .sidebar-content {
    padding-top: calc(40px + env(safe-area-inset-top, 0px));
    padding-bottom: calc(24px + env(safe-area-inset-bottom, 0px));
  }

  .toc__item {
    background: rgba(255, 255, 255, 0.6);
    box-shadow: none;
    color: #222;
  }

  .toc__item--active {
    background: rgba(35, 196, 131, 0.8);
    color: #fff;
  }

  .sidebar-hint-text {
    color: #1a7a3a;
    font-weight: bold;
  }
}
</style>