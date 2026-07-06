import React, { useEffect, useRef, useState } from 'react'
import { renderAsync } from 'docx-preview'
import DOMPurify from 'dompurify'
import axios from 'axios'
import { Loader2, AlertCircle } from 'lucide-react'
import { getToken } from '@/utils/auth'

interface DocxPreviewProps {
  url: string
  zoom: number
  paperMode: boolean
  onTextSelect?: (text: string) => void
}

export const DocxPreview: React.FC<DocxPreviewProps> = ({
  url,
  zoom,
  paperMode,
  onTextSelect
}) => {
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
          // 供应链安全：docx-preview 库内部可能注入 HTML
          // 对渲染结果做 DOMPurify 净化（字符串模式，确保 script/iframe 被移除）
          const dirtyHtml = containerRef.current.innerHTML
          containerRef.current.innerHTML = DOMPurify.sanitize(dirtyHtml, {
            FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form'],
            FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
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
    <div className={`relative overflow-hidden w-full h-[600px] flex justify-center overflow-y-auto transition-colors duration-300 ${
      paperMode ? 'bg-zinc-150' : 'bg-zinc-950'
    }`}>
      <style>{`
        .docx-paper-wrapper {
          transition: transform 0.2s ease-out, background-color 0.3s;
          transform-origin: top center;
        }
        /* Custom styled docx sheets */
        .docx-paper-wrapper section.docx {
          background-color: ${paperMode ? '#ffffff' : '#18181b'} !important;
          color: ${paperMode ? '#18181b' : '#e4e4e7'} !important;
          box-shadow: 0 20px 40px -15px rgba(0, 0, 0, ${paperMode ? '0.15' : '0.6'}) !important;
          border: 1px solid ${paperMode ? '#e4e4e7' : '#27272a'} !important;
          margin: 2rem auto !important;
          padding: 3.5rem !important;
          max-width: 800px !important;
          min-height: 1000px !important;
        }
        .docx-paper-wrapper p,
        .docx-paper-wrapper span,
        .docx-paper-wrapper h1,
        .docx-paper-wrapper h2,
        .docx-paper-wrapper h3,
        .docx-paper-wrapper h4,
        .docx-paper-wrapper h5,
        .docx-paper-wrapper h6 {
          color: ${paperMode ? '#111827' : '#f4f4f5'} !important;
        }
        .docx-paper-wrapper table {
          border-collapse: collapse !important;
          border-color: ${paperMode ? '#d1d5db' : '#27272a'} !important;
          background-color: ${paperMode ? 'rgba(243, 244, 246, 0.5)' : 'rgba(9, 9, 11, 0.4)'} !important;
          width: 100% !important;
          margin: 1.5rem 0 !important;
        }
        .docx-paper-wrapper td,
        .docx-paper-wrapper th {
          border: 1px solid ${paperMode ? '#e5e7eb' : '#27272a'} !important;
          padding: 12px 16px !important;
          color: ${paperMode ? '#374151' : '#d4d4d8'} !important;
        }
        .docx-paper-wrapper ::selection {
          background-color: rgba(99, 102, 241, 0.3) !important;
        }
      `}</style>

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900/80 z-10 py-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-2" />
          <p className="text-xs text-zinc-400">正在解析 Word 文档，请稍候…</p>
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center p-12 text-center text-zinc-400 z-10">
          <AlertCircle className="h-10 w-10 text-red-500 mb-3" />
          <p className="text-sm font-medium text-zinc-200">{error}</p>
        </div>
      )}

      <div
        ref={containerRef}
        onMouseUp={handleMouseUp}
        className="docx-paper-wrapper w-full p-4"
        style={{
          transform: `scale(${zoom / 100})`,
          transformOrigin: 'top center',
          width: '100%',
          minHeight: '100%'
        }}
      />
    </div>
  )
}
