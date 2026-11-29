import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function ArticleMarkdown ({ children }) {
  return <div className='article-markdown'><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    a: ({ node, ...props }) => <a {...props} target='_blank' rel='noopener noreferrer' />,
    img: ({ node, ...props }) => <img {...props} loading='lazy' />
  }}>{children || ''}</ReactMarkdown></div>
}
