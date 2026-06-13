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
    <div className="relative border border-zinc-850 rounded-lg overflow-hidden bg-zinc-950/20">
      <style>{`
        .docx-preview-container {
          background-color: #09090b !important;
          color: #d4d4d8 !important;
        }
        /* Override docx-preview default page styling */
        .docx-preview-container .docx-preview-content,
        .docx-preview-container section.docx {
          background-color: #18181b !important;
          color: #d4d4d8 !important;
          box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.7) !important;
          border: 1px solid #27272a !important;
          margin: 0 auto 1.5rem auto !important;
          padding: 2.5rem !important;
          max-width: 800px !important;
        }
        .docx-preview-container p,
        .docx-preview-container span,
        .docx-preview-container h1,
        .docx-preview-container h2,
        .docx-preview-container h3,
        .docx-preview-container h4,
        .docx-preview-container h5,
        .docx-preview-container h6 {
          color: #e4e4e7 !important;
        }
        /* Override docx tables */
        .docx-preview-container table {
          border-collapse: collapse !important;
          border-color: #27272a !important;
          background-color: rgba(9, 9, 11, 0.4) !important;
          width: 100% !important;
          margin: 1rem 0 !important;
        }
        .docx-preview-container td,
        .docx-preview-container th {
          border: 1px solid #27272a !important;
          padding: 10px 14px !important;
          color: #d4d4d8 !important;
          background-color: transparent !important;
        }
        /* Selection styling */
        .docx-preview-container ::selection {
          background-color: rgba(99, 102, 241, 0.3) !important;
          color: #ffffff !important;
        }
      `}</style>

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
        className="docx-preview-container overflow-auto max-h-[600px] p-6 text-zinc-300 bg-zinc-950"
        style={{ minHeight: '300px' }}
      />
    </div>
  )
}
