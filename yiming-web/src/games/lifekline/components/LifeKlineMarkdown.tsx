import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface LifeKlineMarkdownProps {
  content: string
}

const text = 'text-[#cbd5d1] leading-7'
const heading = 'font-semibold tracking-wide text-emerald-300'

export default function LifeKlineMarkdown({ content }: LifeKlineMarkdownProps) {
  if (!content.trim()) return null

  return (
    <div className="life-kline-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h1 className={`${heading} mb-4 mt-6 border-b border-emerald-300/15 pb-2 text-2xl first:mt-0`}>{children}</h1>,
          h2: ({ children }) => <h2 className={`${heading} mb-3 mt-5 text-xl first:mt-0`}>{children}</h2>,
          h3: ({ children }) => <h3 className={`${heading} mb-2 mt-4 text-lg first:mt-0`}>{children}</h3>,
          h4: ({ children }) => <h4 className={`${heading} mb-2 mt-3 text-base first:mt-0`}>{children}</h4>,
          p: ({ children }) => <p className={`${text} mb-4 last:mb-0`}>{children}</p>,
          ul: ({ children }) => <ul className="mb-4 ml-5 list-disc space-y-2 marker:text-emerald-400">{children}</ul>,
          ol: ({ children }) => <ol className="mb-4 ml-5 list-decimal space-y-2 marker:text-emerald-400">{children}</ol>,
          li: ({ children }) => <li className={text}>{children}</li>,
          strong: ({ children }) => <strong className="font-semibold text-emerald-300">{children}</strong>,
          em: ({ children }) => <em className="text-emerald-200">{children}</em>,
          code: ({ children, className }) => className
            ? <code className="block overflow-x-auto rounded-lg border border-white/10 bg-black/30 p-4 font-mono text-sm text-slate-200">{children}</code>
            : <code className="rounded border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-sm text-emerald-300">{children}</code>,
          pre: ({ children }) => <pre className="my-4 overflow-x-auto rounded-lg bg-black/20">{children}</pre>,
          blockquote: ({ children }) => <blockquote className="my-4 rounded-r-lg border-l-2 border-emerald-400 bg-emerald-950/15 py-2 pl-4 italic text-slate-300">{children}</blockquote>,
          hr: () => <hr className="my-6 h-px border-0 bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />,
          table: ({ children }) => <div className="mb-4 overflow-x-auto"><table className="min-w-full border-collapse border border-white/10">{children}</table></div>,
          th: ({ children }) => <th className="border border-white/10 bg-emerald-950/20 px-4 py-2 text-left text-emerald-300">{children}</th>,
          td: ({ children }) => <td className="border border-white/10 px-4 py-2 text-slate-300">{children}</td>,
          a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer" className="text-emerald-300 underline decoration-emerald-300/40 underline-offset-4 hover:text-emerald-200">{children}</a>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
