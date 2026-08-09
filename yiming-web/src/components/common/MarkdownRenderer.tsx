import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'framer-motion';

interface MarkdownRendererProps {
  content: string;
  className?: string;
  showCursor?: boolean;
  isStreaming?: boolean;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  className = '',
  showCursor = false
}) => {
  return (
    <div className={`markdown-content ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // 自定义标题样式
          h1: ({ children }) => (
            <h1 className="mb-4 mt-6 text-2xl font-bold text-[#8a4a2a] first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mb-3 mt-5 text-xl font-bold text-[#5c4e33] first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-2 mt-4 text-lg font-semibold text-[#17171B] first:mt-0">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="mb-2 mt-3 text-base font-semibold text-[#5B5960] first:mt-0">
              {children}
            </h4>
          ),
          
          // 自定义段落样式
          p: ({ children }) => (
            <p className="mb-4 leading-relaxed text-[#5B5960] last:mb-0">
              {children}
            </p>
          ),
          
          // 自定义列表样式
          ul: ({ children }) => (
            <ul className="mb-4 ml-4 list-disc list-inside space-y-1 text-[#5B5960]">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-4 ml-4 list-decimal list-inside space-y-1 text-[#5B5960]">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-relaxed text-[#5B5960]">
              {children}
            </li>
          ),
          
          // 自定义强调样式
          strong: ({ children }) => (
            <strong className="font-bold text-[#8a4a2a]">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-[#6f5a35]">
              {children}
            </em>
          ),
          
          // 自定义代码样式
          code: ({ children, className }) => {
            const isInline = !className;
            return isInline ? (
               <code className="rounded bg-[#efe7d8] px-1 py-0.5 font-mono text-sm text-[#8a4a2a]">
                {children}
              </code>
            ) : (
               <code className="block overflow-x-auto rounded-lg border border-black/10 bg-[#fffdf8] p-3 font-mono text-sm text-[#5B5960]">
                {children}
              </code>
            );
          },
          
          // 自定义引用样式
          blockquote: ({ children }) => (
            <blockquote className="my-4 rounded-r-lg border-l-4 border-[#8a4a2a] bg-[#efe7d8] py-2 pl-4 italic text-[#5B5960]">
              {children}
            </blockquote>
          ),
          
          // 自定义水平分割线
          hr: () => (
            <hr className="my-6 h-px border-0 bg-gradient-to-r from-transparent via-[#cfb66d] to-transparent" />
          ),
          
          // 自定义表格样式
          table: ({ children }) => (
            <div className="overflow-x-auto mb-4">
              <table className="min-w-full rounded-lg border border-black/10">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-black/10 bg-[#efe7d8] px-3 py-2 text-left font-semibold text-[#8a4a2a]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-black/10 px-3 py-2 text-[#5B5960]">
              {children}
            </td>
          ),
          
          // 自定义链接样式
          a: ({ children, href }) => (
            <a 
              href={href} 
              className="text-[#8a4a2a] underline transition-colors duration-200 hover:text-[#17171B]"
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
      
      {/* 流式输入光标 */}
      {showCursor && (
        <motion.span
          className="ml-1 inline-block font-bold text-[#8a4a2a]"
          animate={{ opacity: [1, 0] }}
          transition={{
            duration: 0.8,
            repeat: Infinity,
            repeatType: "reverse"
          }}
        >
          |
        </motion.span>
      )}
    </div>
  );
};

export default MarkdownRenderer; 
