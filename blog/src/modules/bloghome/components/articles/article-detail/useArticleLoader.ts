import axios from 'axios'
import { ref, watch, onMounted } from 'vue'
import { useRoute, onBeforeRouteLeave } from 'vue-router'
import { articles } from '@/date/articles'
import type { Article } from '@/date/articles'
import { articleScrollCache } from '@/router/index'

// 浏览量 +1：与列表页共享 sessionStorage 里的计数缓存，返回列表时数字是最新的
function increaseViews(id: number) {
  axios.post(`/api/views?id=${id}`)
    .then(res => {
      const newViews = res.data?.views
      if (typeof newViews === 'number') {
        try {
          const stored = JSON.parse(sessionStorage.getItem('preloaded_views') || '{}')
          stored[id] = newViews
          sessionStorage.setItem('preloaded_views', JSON.stringify(stored))
        } catch { }
      }
    })
    .catch(() => { })
}

export function useArticleLoader(onLoad: () => void) {
  const route = useRoute()
  const article = ref<Article | null>(null)

  // 切换文章（含「随机一篇」这类 /article/A → /article/B 的同组件跳转）
  function loadArticle(id: number, restoreScroll: boolean) {
    article.value = articles.find(a => a.id === id) || null
    onLoad()
    increaseViews(id)

    const savedHeight = restoreScroll ? articleScrollCache.get(id) || 0 : 0
    if (savedHeight > 0) {
      requestAnimationFrame(() => window.scrollTo(0, savedHeight))
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  watch(() => route.params.id, (newId) => {
    if (route.name !== 'ArticleDetail') return
    const id = Number(newId)
    if (!id || Number.isNaN(id) || id === article.value?.id) return
    // 同一组件内切换文章时不恢复旧滚动位置
    loadArticle(id, false)
  })

  onMounted(() => loadArticle(Number(route.params.id), true))

  onBeforeRouteLeave(() => {
    const currentId = Number(route.params.id)
    articleScrollCache.set(currentId, window.scrollY || document.documentElement.scrollTop)
  })

  return { article }
}
