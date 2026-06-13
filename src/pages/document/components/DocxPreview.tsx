import React, { useEffect, useRef, useState } from 'react'
import { renderAsync } from 'docx-preview'
import axios from 'axios'
import { Loader2, AlertCircle } from 'lucide-react'
import { getToken } from '@/utils/auth'

interface DocxPreviewProps {
  url: string
  onTextSelect?: (text: string) => void
}

export const DocxPreview: React.FC<DocxPreviewProps> = ({ url, onTextSelect }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!url) return

    const fetchAndRender = async () => {
      setLoading(true)
      setError(null)
      try {
        const token = getToken()
        const response = await axios.get(url, {
          responseType: 'blob',
          headers: {
            'Authorization': token ? `Bearer ${token}` : ''
          }
        })
        const blob = response.data

        if (containerRef.current) {
          containerRef.current.innerHTML = ''
          await renderAsync(blob, containerRef.current, undefined, {
            className: 'docx-preview-content',
            inWrapper: false,
            ignoreWidth: false,
            ignoreHeight: false,
            experimental: true,
          })
        }
      } catch (err: unknown) {
        console.error('Failed to render docx:', err)
        setError('无法加载或解析该 Word 文档。请确认文件完好或直接下载查看。')
      } finally {
        setLoading(false)
      }
    }

    fetchAndRender()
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

  return (
    <div className="relative border border-zinc-800 rounded-lg overflow-hidden bg-zinc-950/20">
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/80 z-10 py-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-2" />
          <p className="text-xs text-zinc-400">正在生成在线预览，请稍候…</p>
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center p-12 text-center text-zinc-400">
          <AlertCircle className="h-10 w-10 text-red-500 mb-3" />
          <p className="text-sm font-medium text-zinc-200">{error}</p>
        </div>
      )}

      <div
        ref={containerRef}
        onMouseUp={handleMouseUp}
        className="docx-preview-container overflow-auto max-h-[600px] p-6 text-zinc-800 bg-white"
        style={{ minHeight: '300px' }}
      />
    </div>
  )
}
