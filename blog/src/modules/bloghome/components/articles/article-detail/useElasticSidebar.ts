import { ref, computed, onMounted, onUnmounted } from 'vue'

const easings = {
  smallElastic: function (t: number, b: number, c: number, d: number) {
    let ts = (t /= d) * t
    let tc = ts * t
    return b + c * (33 * tc * ts + -106 * ts * ts + 126 * tc + -67 * ts + 15 * t)
  },
  inCubic: function (t: number, b: number, c: number, d: number) {
    let tc = (t /= d) * t * t
    return b + c * (tc)
  }
}

const START_BASE = 40
const OPEN_BASE = 280
const ANIM_TIME = 1200
const FRAME = 1000 / 60

const getSvgHeight = () => window.innerHeight > 70 ? window.innerHeight - 70 : 800

export function useElasticSidebar() {
  const mobileQuery = window.matchMedia('(max-width: 768px)')
  const isMobile = ref(mobileQuery.matches)
  // 收起时的位置：移动端完全藏到屏幕外，电脑端露出一条边
  const restBase = () => isMobile.value ? 0 : START_BASE
  const expanded = ref(false)
  let closeTimeoutId: ReturnType<typeof setTimeout> | null = null

  const svgHeight = ref(getSvgHeight())
  const currentBaseX = ref(restBase())
  const currentArcX = ref(0)
  const currentDir = ref(1)

  const currentPath = computed(() => {
    const h = svgHeight.value
    const arc = Math.abs(currentArcX.value)
    return `M0,0 ${currentBaseX.value},0 a${arc},${h / 2} 0 1,${currentDir.value} 0,${h} L0,${h}`
  })

  const animating = ref(false)
  const isOpen = ref(false)
  let animationFrameId = 0
  let hintTimeoutId: ReturnType<typeof setTimeout> | null = null
  let stayTimeoutId: ReturnType<typeof setTimeout> | null = null
  const hasInteracted = ref(false)
  const showHintText = ref(false)

  function animatePath(
    targetBase: number,
    targetArc: number,
    time: number,
    easingFunc: keyof typeof easings,
    callback?: () => void
  ) {
    cancelAnimationFrame(animationFrameId)
    const steps = Math.floor(time / FRAME)
    let step = 0
    const startBase = currentBaseX.value
    const startArc = currentArcX.value
    const diffBase = targetBase - startBase
    const diffArc = targetArc - startArc

    function tick() {
      step++
      currentBaseX.value = easings[easingFunc](step, startBase, diffBase, steps)
      currentArcX.value = easings[easingFunc](step, startArc, diffArc, steps)
      currentDir.value = currentArcX.value >= 0 ? 1 : 0

      if (step >= steps) {
        currentBaseX.value = targetBase
        currentArcX.value = targetArc
        if (callback) callback()
      } else {
        animationFrameId = requestAnimationFrame(tick)
      }
    }
    animationFrameId = requestAnimationFrame(tick)
  }

  function playHintAnimation() {
    if (isMobile.value || hasInteracted.value || isOpen.value) return
    animating.value = true
    showHintText.value = true

    animatePath(65, 15, 1200, 'smallElastic', () => {
      if (hasInteracted.value) {
        showHintText.value = false
        return
      }

      stayTimeoutId = setTimeout(() => {
        if (hasInteracted.value) return
        showHintText.value = false

        animatePath(START_BASE, 0, 1600, 'smallElastic', () => {
          animating.value = false
          if (!hasInteracted.value && !isOpen.value) {
            hintTimeoutId = setTimeout(playHintAnimation, 1500)
          }
        })
      }, 1500)
    })
  }

  let startMouseX = 0
  let diffX = 0

  function startDrag(e: MouseEvent | TouchEvent) {
    if (isMobile.value) return
    hasInteracted.value = true
    showHintText.value = false

    if (hintTimeoutId) clearTimeout(hintTimeoutId)
    if (stayTimeoutId) clearTimeout(stayTimeoutId)

    cancelAnimationFrame(animationFrameId)
    animating.value = false
    if (isOpen.value) return

    if ('touches' in e) {
      startMouseX = e.touches[0]?.pageX ?? 0
    } else {
      startMouseX = (e as MouseEvent).pageX
    }

    document.addEventListener('mousemove', onDragMove)
    document.addEventListener('touchmove', onDragMove, { passive: false })
    document.addEventListener('mouseup', onDragEnd)
    document.addEventListener('touchend', onDragEnd)
  }

  function onDragMove(e: MouseEvent | TouchEvent) {
    let pageX = 0
    if ('touches' in e) {
      pageX = e.touches[0]?.pageX ?? 0
    } else {
      pageX = (e as MouseEvent).pageX
    }
    diffX = startMouseX - pageX
    if (diffX < 0) diffX = 0
    if (diffX > 350) diffX = 350
    currentArcX.value = Math.floor(diffX / 2)
    currentDir.value = 1
  }

  function removeDragListeners() {
    document.removeEventListener('mousemove', onDragMove)
    document.removeEventListener('touchmove', onDragMove)
    document.removeEventListener('mouseup', onDragEnd)
    document.removeEventListener('touchend', onDragEnd)
  }

  function onDragEnd() {
    removeDragListeners()

    if (animating.value || !diffX) return
    if (diffX < 40) {
      animatePath(START_BASE, 0, ANIM_TIME, 'smallElastic')
    } else {
      openSidebar()
    }
  }

  function openSidebar() {
    // 移动端允许随时打断上一段动画，按钮点了立刻有反应
    if ((animating.value && !isMobile.value) || isOpen.value) return
    if (closeTimeoutId) clearTimeout(closeTimeoutId)
    animating.value = true
    expanded.value = true
    // 按钮打开时没有拖拽产生的弧度，这里手动给一个，让它鼓着弹出来
    if (isMobile.value) currentArcX.value = 70
    animatePath(OPEN_BASE, 0, isMobile.value ? 800 : ANIM_TIME, 'smallElastic', () => {
      isOpen.value = true
      animating.value = false
      setTimeout(() => document.addEventListener('click', closeSidebarOutside), 100)
    })
  }

  function closeSidebar() {
    const mobile = isMobile.value
    if (mobile ? !expanded.value : animating.value || !isOpen.value) return
    animating.value = true
    isOpen.value = false
    expanded.value = false
    document.removeEventListener('click', closeSidebarOutside)
    closeTimeoutId = setTimeout(() => {
      animatePath(125, -100, mobile ? 450 : ANIM_TIME / 1.5, 'inCubic', () => {
        animatePath(restBase(), 0, mobile ? 800 : ANIM_TIME * 1.33, 'smallElastic', () => {
          animating.value = false
          diffX = 0
        })
      })
    }, 200)
  }

  function closeSidebarOutside(e: MouseEvent) {
    const target = e.target as HTMLElement
    if (target.closest('.elastic-sidebar')) return
    closeSidebar()
  }

  const handleResize = () => { svgHeight.value = getSvgHeight() }

  // 跨过 768px 断点时直接回到收起状态
  function handleMediaChange() {
    isMobile.value = mobileQuery.matches
    if (closeTimeoutId) clearTimeout(closeTimeoutId)
    if (stayTimeoutId) clearTimeout(stayTimeoutId)
    if (hintTimeoutId) clearTimeout(hintTimeoutId)
    cancelAnimationFrame(animationFrameId)
    document.removeEventListener('click', closeSidebarOutside)
    removeDragListeners()
    animating.value = false
    isOpen.value = false
    expanded.value = false
    showHintText.value = false
    currentBaseX.value = restBase()
    currentArcX.value = 0
  }

  onMounted(() => {
    mobileQuery.addEventListener('change', handleMediaChange)
    window.addEventListener('resize', handleResize)
    hintTimeoutId = setTimeout(playHintAnimation, 500)
  })

  // 离开页面时清理监听、定时器和动画
  onUnmounted(() => {
    hasInteracted.value = true
    mobileQuery.removeEventListener('change', handleMediaChange)
    if (closeTimeoutId) clearTimeout(closeTimeoutId)
    window.removeEventListener('resize', handleResize)
    document.removeEventListener('click', closeSidebarOutside)
    removeDragListeners()
    if (hintTimeoutId) clearTimeout(hintTimeoutId)
    if (stayTimeoutId) clearTimeout(stayTimeoutId)
    cancelAnimationFrame(animationFrameId)
  })

  return {
    svgHeight, currentPath, isMobile, isOpen, expanded, animating,
    showHintText, startDrag, openSidebar, closeSidebar
  }
}