<template>
  <div class="markdown-body" v-html="html" @click="handleClick"></div>
</template>

<script setup lang="ts">
defineProps<{ html: string }>()
const emit = defineEmits<{ preview: [src: string] }>()

const IMAGE_EXTENSIONS = /\.(webp|png|jpg|jpeg|gif|bmp|svg)$/i

async function handleCopy(e: MouseEvent) {
  const target = e.target as HTMLElement
  const btn = target.closest('.copy-btn') as HTMLElement
  if (!btn) return
  const codeStr = btn.getAttribute('data-code')
  if (codeStr) {
    try {
      await navigator.clipboard.writeText(decodeURIComponent(codeStr))
      btn.classList.add('copied')
      setTimeout(() => btn.classList.remove('copied'), 2000)
    } catch (err) {
      alert('当前浏览器不支持自动复制')
    }
  }
}

function handleClick(e: MouseEvent) {
  handleCopy(e)
  const link = (e.target as HTMLElement).closest('a')
  if (!link) return
  const href = link.getAttribute('href')
  if (href && IMAGE_EXTENSIONS.test(href)) {
    e.preventDefault()
    emit('preview', href)
  }
}
</script>

<style>
.markdown-body img {
  display: block;
  margin: 1.5em auto;
  max-width: 100%;
  border-radius: 8px;
}
</style>

<style scoped src="./markdown-body.css"></style>
