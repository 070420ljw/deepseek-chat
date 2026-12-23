import { memo, useRef, useState, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'

/** 代码块外层：带复制按钮 */
function Pre({ children }: { children?: ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    const text = preRef.current?.querySelector('code')?.textContent ?? ''
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* 剪贴板不可用时忽略 */ }
  }

  return (
    <div className="code-block-wrapper">
      <pre ref={preRef}>{children}</pre>
      <button type="button" className="code-copy-btn" onClick={copy}>
        {copied ? '已复制 ✓' : '复制'}
      </button>
    </div>
  )
}

/**
 * Markdown 流式渲染：
 * - GFM（表格/删除线/任务列表）
 * - LaTeX 公式（remark-math + rehype-katex）
 * - 代码语法高亮（rehype-highlight）
 * - react-markdown 默认不渲染原始 HTML，天然防 XSS
 */
const MarkdownRenderer = memo(function MarkdownRenderer({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeHighlight, [rehypeKatex, { throwOnError: false, errorColor: '#cc0000' }]]}
      components={{ pre: Pre }}
    >
      {content}
    </ReactMarkdown>
  )
})

export default MarkdownRenderer