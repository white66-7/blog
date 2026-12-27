<template>
  <div class="article-detail-container">
    <Navbar :transparent="false" />

    <button class="back-btn" @click="$router.back()">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
        stroke-linecap="round" stroke-linejoin="round">
        <path d="M19 12H5M12 19l-7-7 7-7" />
      </svg>
      返回
    </button>

    <!-- 分支 -->
    <div class="article-page" v-if="article">
      <main>
        <div class="content" ref="contentRef">
          <ArticleHeader :article="article" />
          <MarkdownBody :html="renderedContent" @preview="previewSrc = $event" />
        </div>
      </main>
    </div>

    <div class="not-found" v-else>
      <p>文章未找到</p>
    </div>

    <ArticleToc :headings="headings" :active-heading="activeHeading" @select="scrollToHeading" />

    <ImageLightbox :src="previewSrc" @close="previewSrc = ''" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import '@fontsource/noto-serif-sc/900.css'
import 'animate.css'

import Navbar from '@/modules/bloghome/components/load.vue'
import ArticleHeader from './article-detail/ArticleHeader.vue'
import MarkdownBody from './article-detail/MarkdownBody.vue'
import ArticleToc from './article-detail/ArticleToc.vue'
import ImageLightbox from './article-detail/ImageLightbox.vue'
import { renderMarkdown } from './article-detail/markdown'
import { useArticleLoader } from './article-detail/useArticleLoader'
import { useHeadings } from './article-detail/useHeadings'

const { article } = useArticleLoader(() => { activeHeading.value = -1 })

const renderedContent = computed(() =>
  article.value ? renderMarkdown(article.value.content) : ''
)

const contentRef = ref<HTMLElement | null>(null)
const { headings, activeHeading, scrollToHeading } = useHeadings(contentRef, renderedContent)

const previewSrc = ref('')
</script>

<style scoped>
.article-detail-container :deep(.navbar) {
  background: #ececec !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  border-bottom: none !important;
  box-shadow: none !important;
}

.article-page {
  min-height: 100vh;
  background: #ececec;
  position: relative;
  z-index: 10;
  font-weight: 400;
  padding-top: 1px;
}

.article-page *,
.content * {
  user-select: text !important;
  -webkit-user-select: text !important;
}

main {
  display: flex;
  position: relative;
}

.content {
  margin: 0 auto 0;
  padding: 0 60px 80px;
  max-width: 1400px;
  width: 100%;
  background: #fafafa;
  min-height: calc(100vh - 140px);
  border-radius: 0 0 30px 30px;
  box-shadow: 0 0 30px rgba(0, 0, 0, 0.08);
  overflow: visible;
}

.back-btn {
  position: fixed;
  top: 80px;
  left: 32px;
  display: flex;
  align-items: center;
  gap: 6px;
  background: #ececec;
  color: #1a1a1a;
  border: none;
  padding: 10px 20px;
  border-radius: 45px;
  font-family: 'YouSheBiaoTiHei';
  font-size: 16px;
  font-weight: normal;
  cursor: pointer;
  z-index: 20;
  box-shadow: 6px 6px 12px #bebebe, -6px -6px 12px #ffffff;
  transition: all 0.3s ease;
}

.back-btn:hover {
  box-shadow: inset 4px 4px 8px #bebebe, inset -4px -4px 8px #ffffff;
  color: #e05a5a;
}

.back-btn:active {
  transform: scale(0.96);
}

.not-found {
  text-align: center;
  margin-top: 200px;
  color: #999;
}

@media (max-width: 768px) {
  .content {
    padding: 0 18px 60px;
    border-radius: 0 0 20px 20px;
  }
}
</style>