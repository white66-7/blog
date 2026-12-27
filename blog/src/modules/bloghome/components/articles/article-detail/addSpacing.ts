// 预编译常量与正则表达式，避免每次调用重复创建
const PH_PREFIX = '\u0000SP_'
const PH_SUFFIX = '_\u0000'

// 合并保护规则：优先级从高到低
const PROTECT_RE = /```[\s\S]*?```|`[^`\r\n]+`|\$\$[\s\S]*?\$\$|(?<!\\)\$(?!\s)([^\$\n]+?)(?<!\s)\$/g

// 还原正则
const RESTORE_RE = /\u0000SP_(\d+)_\u0000/g

// 中英混排正则
const HAN_ALPHANUM_RE = /(\p{Script=Han})([a-zA-Z0-9])/gu
const ALPHANUM_HAN_RE = /([a-zA-Z0-9])(\p{Script=Han})/gu
const ESCAPE_SLASH_RE = /\\(?=[A-Za-z0-9])/g

// 【改】浏览器支持 text-autospace 时，中英间距交给 CSS，不再往文本里塞空格
const NATIVE_AUTOSPACE =
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('text-autospace', 'ideograph-alpha ideograph-numeric')

// 【改】不支持时的回退：用细空格，两端对齐时不会被拉伸（想用普通空格就改回 ' '）
const AUTOSPACE_CHAR = '\u2009'

export function addSpacing(text: string): string {
  if (!text) return ''

  const placeholders: string[] = []

  //单次遍历完成所有保护
  text = text.replace(PROTECT_RE, (match, inlineFormula) => {
    const key = `${PH_PREFIX}${placeholders.length}${PH_SUFFIX}`

    // 如果是行内公式，去除内部首尾冗余空格
    if (inlineFormula !== undefined) {
      placeholders.push(`$${inlineFormula.trim()}$`)
    } else {
      placeholders.push(match)
    }
    return key
  })

  // 中英混排空格优化（仅在浏览器不支持原生 text-autospace 时执行）
  if (!NATIVE_AUTOSPACE) {
    text = text
      .replace(HAN_ALPHANUM_RE, `$1${AUTOSPACE_CHAR}$2`)
      .replace(ALPHANUM_HAN_RE, `$1${AUTOSPACE_CHAR}$2`)
  }

  // 反斜杠转义
  text = text.replace(ESCAPE_SLASH_RE, '\\\u200B')

  // 还原被保护的内容
  text = text.replace(RESTORE_RE, (_, idx) => placeholders[Number(idx)] ?? '')

  return text
}
