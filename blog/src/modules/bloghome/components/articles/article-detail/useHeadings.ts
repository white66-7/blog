import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import type { Ref } from 'vue'

export function useHeadings(contentRef: Ref<HTMLElement | null>, renderedContent: Ref<string>) {
  const headings = ref<{ text: string; level: number }[]>([])
  const activeHeading = ref(-1)
  let headingElements: HTMLElement[] = []

  function handleScroll() {
    if (headingElements.length === 0) return
    const midline = window.innerHeight / 2
    let active = -1
    headingElements.forEach((el, i) => {
      const rect = el.getBoundingClientRect()
      if (rect.top <= midline) active = i
    })
    activeHeading.value = active
  }

  function scrollToHeading(index: number) {
    const el = headingElements[index]
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY - 80
    window.scrollTo({ top, behavior: 'smooth' })
  }

  watch(renderedContent, async (newVal) => {
    if (!newVal) return
    await nextTick()
    if (!contentRef.value) return
    const els = contentRef.value.querySelectorAll('.markdown-body h1, .markdown-body h2, .markdown-body h3, .markdown-body h4')
    headingElements = Array.from(els) as HTMLElement[]
    headings.value = headingElements.map(el => ({
      text: el.textContent || '',
      level: Number(el.tagName.charAt(1))
    }))
    handleScroll()
  }, { immediate: true })

  onMounted(() => window.addEventListener('scroll', handleScroll))
  onUnmounted(() => window.removeEventListener('scroll', handleScroll))

  return { headings, activeHeading, scrollToHeading }
}
