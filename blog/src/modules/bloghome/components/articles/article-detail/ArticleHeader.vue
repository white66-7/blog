<template>
  <div class="hero-image">
    <img :src="article.cover" alt="cover" />
  </div>
  <h1 class="article-title">{{ article.title }}</h1>
  <div class="meta">
    <span>{{ article.date }}</span>
  </div>
  <div class="tags" v-if="article.tags.length">
    <span class="tag" v-for="tag in article.tags" :key="tag">{{ tag }}</span>
  </div>
</template>

<script setup lang="ts">
import type { Article } from '@/date/articles'

defineProps<{ article: Article }>()
</script>

<style scoped>
* {
  user-select: text !important;
  -webkit-user-select: text !important;
}

.hero-image {
  position: relative;
  width: 100%;
  margin-top: 40px;
  margin-bottom: 40px;
  padding: 12px;
  background: #fafafa;
  border-radius: 24px;
  box-shadow: inset 8px 8px 16px #bebebe, inset -8px -8px 16px #ffffff;
  height: auto;
  overflow: visible;
}

.hero-image img {
  width: 100%;
  height: auto !important;
  max-height: none !important;
  object-fit: contain !important;
  display: block;
  border-radius: 12px;
  box-shadow: 4px 4px 8px rgba(0, 0, 0, 0.1);
}

.article-title {
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  font-size: clamp(1.6rem, 2vw + 0.6rem, 2.6rem);
  text-align: center;
  margin: 0 0 16px 0;
  color: #1a1a1a;
  line-height: 1.35;
  letter-spacing: 1.5px;
  position: relative;
  z-index: 1;
}

.meta {
  color: #888;
  font-size: 14px;
  font-family: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif;
  margin: 0 0 20px 0;
  display: flex;
  gap: 12px;
  justify-content: center;
}

.tags {
  margin: 0 0 40px 0;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  position: relative;
  z-index: 1;
}

.tag {
  background: #ececec;
  color: #000;
  padding: 4px 14px;
  border-radius: 45px;
  font-size: 18px;
  font-weight: 500;
  font-family: 'YouSheBiaoTiHei';
  display: inline-flex;
  align-items: center;
  gap: 4px;
  box-shadow: 4px 4px 8px #bebebe, -4px -4px 8px #ffffff;
  transition: all 0.3s ease;
  cursor: default;
}

.tag:hover {
  background-color: #23c483;
  color: #fff;
  box-shadow: 0px 15px 20px rgba(46, 229, 157, 0.4);
  transform: translateY(-7px);
}

@media (max-width: 768px) {
  .hero-image {
    padding: 6px;
    margin-top: 24px;
    margin-bottom: 24px;
    border-radius: 16px;
  }
}
</style>
