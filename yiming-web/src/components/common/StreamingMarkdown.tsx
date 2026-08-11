import { memo, useMemo } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { sanitizeDisplayProse } from '../../consultation/programSignals'

interface StreamingMarkdownProps {
  content: string
  showCursor?: boolean
  isStreaming?: boolean
  className?: string
}

const completeOpenFence = (markdown: string) => {
  const fences = markdown.match(/^\s*```/gmu)?.length ?? 0
  return fences % 2 === 1 ? `${markdown}\n\`\`\`` : markdown
}

const renderers: Components = {
  h1: ({ children }) => <h1 className="mb-4 mt-6 text-2xl font-bold text-[#f1ca7d] first:mt-0">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-3 mt-5 text-xl font-semibold text-[#d8ad66] first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-4 text-lg font-semibold text-[#eee8df] first:mt-0">{children}</h3>,
  h4: ({ children }) => <h4 className="mb-2 mt-3 text-base font-semibold text-[#d7d0c8] first:mt-0">{children}</h4>,
  p: ({ children }) => <p className="mb-4 leading-relaxed text-[#c9c4cc] last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-4 ml-5 list-disc space-y-1 text-[#c9c4cc]">{children}</ul>,
  ol: ({ children }) => <ol className="mb-4 ml-5 list-decimal space-y-1 text-[#c9c4cc]">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-relaxed">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-[#f2cb83]">{children}</strong>,
  em: ({ children }) => <em className="text-[#d7b473]">{children}</em>,
  code: ({ children, className }) => className
    ? <code className="block overflow-x-auto rounded-lg border border-white/10 bg-black/35 p-3 font-mono text-sm text-[#d8d2d9]">{children}</code>
    : <code className="rounded bg-white/[0.07] px-1 py-0.5 font-mono text-sm text-[#edc67f]">{children}</code>,
  blockquote: ({ children }) => <blockquote className="my-4 rounded-r-lg border-l-2 border-[#d9aa58] bg-[#d9aa58]/[0.06] py-2 pl-4 italic text-[#c7c0ca]">{children}</blockquote>,
  hr: () => <hr className="my-6 h-px border-0 bg-gradient-to-r from-transparent via-[#c99b4f]/70 to-transparent" />,
  table: ({ children }) => <div className="mb-4 overflow-x-auto rounded-lg border border-white/10"><table className="min-w-full">{children}</table></div>,
  th: ({ children }) => <th className="border-b border-white/10 bg-white/[0.05] px-3 py-2 text-left font-semibold text-[#e2ba72]">{children}</th>,
  td: ({ children }) => <td className="border-b border-white/[0.06] px-3 py-2 text-[#c9c4cc]">{children}</td>,
  a: ({ children, href }) => <a className="text-[#e0b66d] underline decoration-[#e0b66d]/40 underline-offset-4 transition-colors hover:text-[#f5d695]" href={href} rel="noopener noreferrer" target="_blank">{children}</a>,
}

const StreamingMarkdown = memo(function StreamingMarkdown({
  content,
  showCursor = false,
  isStreaming = false,
  className = '',
}: StreamingMarkdownProps) {
  const visibleMarkdown = useMemo(() => {
    const safe = sanitizeDisplayProse(content ?? '')
    return isStreaming ? completeOpenFence(safe) : safe
  }, [content, isStreaming])

  return (
    <div className={`streaming-markdown animate-fade-in ${className}`.trim()}>
      <ReactMarkdown components={renderers} remarkPlugins={[remarkGfm]}>{visibleMarkdown}</ReactMarkdown>
      {showCursor ? <span aria-hidden="true" className="ml-1 inline-block animate-pulse font-semibold text-[#edc67f]">│</span> : null}
    </div>
  )
})

export default StreamingMarkdown
