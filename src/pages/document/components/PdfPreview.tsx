import React, { useEffect, useState } from 'react'
import { Loader2, AlertCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { fetchBlob } from '@/api/request'

interface PdfPreviewProps {
  url: string
  zoom: number
}

export const PdfPreview: React.FC<PdfPreviewProps> = ({ url, zoom }) => {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!url) return

    let currentObjectUrl: string | null = null

    const fetchPdf = async () => {
      setLoading(true)
      setError(null)
      try {
        const responseBlob = await fetchBlob(url)
        const blob = new Blob([responseBlob], { type: 'application/pdf' })
        currentObjectUrl = URL.createObjectURL(blob)
        setObjectUrl(currentObjectUrl)
      } catch (err: unknown) {
        console.error('Failed to load PDF:', err)
        setError(t('views.document.preview.pdfParseError'))
      } finally {
        setLoading(false)
      }
    }

    fetchPdf()

    return () => {
      if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl)
      }
    }
  }, [url, t])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center bg-zinc-950/20 border border-zinc-800 rounded-lg p-12 py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-2" />
        <p className="text-xs text-zinc-400">{t('views.document.preview.pdfLoading')}</p>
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

  if (!objectUrl) return null

  return (
    <div className="border border-zinc-850 rounded-lg overflow-hidden bg-zinc-950 transition-all"
         style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}>
      <iframe
        src={objectUrl}
        className="w-full h-[650px] border-0"
        title="PDF Preview"
      />
    </div>
  )
}
