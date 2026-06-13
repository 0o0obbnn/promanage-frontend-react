import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { Loader2, AlertCircle } from 'lucide-react'
import { getToken } from '@/utils/auth'

interface ImagePreviewProps {
  url: string
  name: string
}

export const ImagePreview: React.FC<ImagePreviewProps> = ({ url, name }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!url) return

    let currentObjectUrl: string | null = null

    const fetchImage = async () => {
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
        currentObjectUrl = URL.createObjectURL(blob)
        setObjectUrl(currentObjectUrl)
      } catch (err: unknown) {
        console.error('Failed to load image:', err)
        setError('无法加载或预览该图片。请确认文件完好或直接下载查看。')
      } finally {
        setLoading(false)
      }
    }

    fetchImage()

    return () => {
      if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl)
      }
    }
  }, [url])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center bg-zinc-950/20 border border-zinc-800 rounded-lg p-12 py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-2" />
        <p className="text-xs text-zinc-400">正在加载图片，请稍候…</p>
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
    <div className="flex justify-center p-4 bg-zinc-950/20 border border-zinc-850 rounded-lg">
      <img src={objectUrl} alt={name} className="max-h-[500px] object-contain rounded shadow-lg" />
    </div>
  )
}
