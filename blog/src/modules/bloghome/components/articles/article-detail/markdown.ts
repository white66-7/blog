// 渲染主力
import MarkdownIt from 'markdown-it'

// 高亮语法块
import hljs from 'highlight.js'
import 'highlight.js/styles/vs2015.css'

import katex from 'katex'
import 'katex/dist/katex.min.css'

// @ts-ignore
import markdownItKatex from '@iktakahiro/markdown-it-katex'

import { addSpacing } from './addSpacing'

const md = new MarkdownIt({ html: true })
// 使用插件负责识别 $ 与 $$ 分词
md.use(markdownItKatex)

// 自定义规则
md.renderer.rules.math_inline = (tokens, idx) => {
  const token = tokens[idx]
  if (!token) return ''
  return katex.renderToString(token.content, {
    displayMode: false,
    throwOnError: false,
    output: 'html'
  })
}

md.renderer.rules.math_block = (tokens, idx) => {
  const token = tokens[idx]
  if (!token) return ''
  return katex.renderToString(token.content, {
    displayMode: true,
    throwOnError: false,
    output: 'html'
  })
}

md.renderer.rules.fence = function (tokens, idx) {
  const token = tokens[idx]
  if (!token) return ''

  const code = token.content || ''

  const rawLang = (token.info || '').trim()
  const displayLang = rawLang.toUpperCase() || 'CODE'

  let hljsLang = rawLang.toLowerCase()
  if (hljsLang === 'c++') hljsLang = 'cpp'
  else if (hljsLang === 'c#') hljsLang = 'csharp'
  else if (hljsLang === 'vue') hljsLang = 'xml'

  let highlightedCode = ''
  if (hljsLang && hljs.getLanguage(hljsLang)) {
    try {
      // 指定语言 + 忽略非法语法
      highlightedCode = hljs.highlight(code, { language: hljsLang, ignoreIllegals: true }).value
    } catch (__) {
      highlightedCode = md.utils.escapeHtml(code)
    }
  } else {
    highlightedCode = md.utils.escapeHtml(code)
  }

  return `
    <div class="code-editor">
      <div class="header">
        <span class="title">${displayLang}</span>
        <button class="copy-btn" data-code="${encodeURIComponent(code)}" title="复制代码">
          <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M6.6 11.397c0-2.726 0-4.089.843-4.936c.844-.847 2.201-.847 4.917-.847h2.88c2.715 0 4.073 0 4.916.847c.844.847.844 2.21.844 4.936v4.82c0 2.726 0 4.089-.844 4.936c-.843.847-2.201.847-4.916.847h-2.88c-2.716 0-4.073 0-4.917-.847s-.843-2.21-.843-4.936z"/><path fill="currentColor" d="M4.172 3.172C3 4.343 3 6.229 3 10v2c0 3.771 0 5.657 1.172 6.828c.617.618 1.433.91 2.62 1.048c-.192-.84-.192-1.996-.192-3.66v-4.819c0-2.726 0-4.089.843-4.936c.844-.847 2.201-.847 4.917-.847h2.88c1.652 0 2.8 0 3.638.19c-.138-1.193-.43-2.012-1.05-2.632C16.657 2 14.771 2 11 2S5.343 2 4.172 3.172" opacity=".5"/></svg>
          <span class="copy-tips">已复制</span>
        </button>
      </div>
      <div class="editor-content"><pre><code class="hljs ${hljsLang}">${highlightedCode}</code></pre></div>
    </div>
  `
}

const VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i
const defaultImageRule = md.renderer.rules.image!

md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx]
  if (!token) return ''

  const src = String(token.attrGet('src') ?? '')
  if (!VIDEO_EXTENSIONS.test(src)) {
    return defaultImageRule(tokens, idx, options, env, self)
  }

  const caption = self.renderInlineAsText(token.children || [], options, env).trim()
  const safeSrc = md.utils.escapeHtml(src)

  return `<span class="video-card">` +
    `<video src="${safeSrc}" controls preload="metadata" playsinline></video>` +
    (caption ? `<span class="video-caption">${md.utils.escapeHtml(caption)}</span>` : '') +
    `</span>`
}

md.renderer.rules.table_open = () => '<div class="table-wrapper"><table>'
md.renderer.rules.table_close = () => '</table></div>'

const PUNCT_LINK_RE = /<a\b([^>]*)>((?:(?!<\/a>)[\s\S])*?[》）」』】〉”’](?:\s|<\/(?!a>)\w+>)*)<\/a>/g

export function renderMarkdown(content: string): string {
  return md.render(addSpacing(content)).replace(PUNCT_LINK_RE, '<a data-end-punct$1>$2</a>')
}