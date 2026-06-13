import React, { useEffect, useState } from 'react'
import axios from 'axios'
import MDEditor from '@uiw/react-md-editor'
import { Loader2, AlertCircle } from 'lucide-react'
import { getToken } from '@/utils/auth'

interface MarkdownFilePreviewProps {
  url: string
  onTextSelect?: (text: string) => void
}

export const MarkdownFilePreview: React.FC<MarkdownFilePreviewProps> = ({ url, onTextSelect }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [content, setContent] = useState<string>('')

  useEffect(() => {
    if (!url) return

    const fetchMarkdown = async () => {
      setLoading(true)
      setError(null)
      try {
        const token = getToken()
        const response = await axios.get(url, {
          responseType: 'text',
          headers: {
            'Authorization': token ? `Bearer ${token}` : ''
          }
        })
        setContent(response.data)
      } catch (err: unknown) {
        console.error('Failed to load markdown file:', err)
        setError('无法加载或解析该 Markdown 文件。请确认文件完好或直接下载查看。')
      } finally {
        setLoading(false)
      }
    }

    fetchMarkdown()
  }, [url])

  const handleMouseUp = () => {
    if (!onTextSelect) return
    const selection = window.getSelection()
    if (selection) {
      const selectedText = selection.toString().trim()
      if (selectedText) {
        onTextSelect(selectedText)
      }
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center bg-zinc-950/20 border border-zinc-800 rounded-lg p-12 py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-2" />
        <p className="text-xs text-zinc-400">正在加载 Markdown，请稍候…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-zinc-800 rounded-lg text-center bg-zinc-950/20 text-zinc-400">
        <AlertCircle className="h-10 w-10 text-red-500 mb-3" />
        <p className="text-sm font-medium text-zinc-200">{error}</p>
      </div>
    )
  }

  return (
    <div
      className="prose prose-invert max-w-none font-sans p-6 bg-zinc-950/30 border border-zinc-850 rounded-lg"
      data-color-mode="dark"
      onMouseUp={handleMouseUp}
    >
      <MDEditor.Markdown
        source={content || '*无内容描述*'}
        style={{ background: 'transparent', color: '#e4e4e7' }}
      />
    </div>
  )
}
