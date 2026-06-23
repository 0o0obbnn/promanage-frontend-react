import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { getToken } from '@/utils/auth'
import { Loader2 } from 'lucide-react'

interface AuthImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallback?: React.ReactNode
}

export const AuthImage: React.FC<AuthImageProps> = ({
  src,
  alt,
  className,
  fallback,
  ...props
}) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!src) {
      setObjectUrl(null)
      return
    }

    // Only fetch via Auth if it's a local API path
    if (!src.startsWith('/api/v1/')) {
      setObjectUrl(src)
      return
    }

    let currentObjectUrl: string | null = null
    const fetchImage = async () => {
      setLoading(true)
      setError(false)
      try {
        const token = getToken()
        const response = await axios.get(src, {
          responseType: 'blob',
          headers: {
            'Authorization': token ? `Bearer ${token}` : ''
          }
        })
        const blob = response.data
        currentObjectUrl = URL.createObjectURL(blob)
        setObjectUrl(currentObjectUrl)
      } catch (err) {
        console.error('Failed to load authenticated image:', err)
        setError(true)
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
  }, [src])

  if (loading) {
    return (
      <div className={`flex items-center justify-center bg-zinc-950/40 border border-zinc-850 rounded-lg ${className}`}>
        <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
      </div>
    )
  }

  if (error || !objectUrl) {
    return (
      fallback ? (
        <>{fallback}</>
      ) : (
        <div className={`flex items-center justify-center bg-zinc-950/40 border border-zinc-850 rounded-lg text-zinc-600 text-[10px] ${className}`}>
          加载失败
        </div>
      )
    )
  }

  return (
    <img
      src={objectUrl}
      alt={alt}
      className={className}
      {...props}
    />
  )
}
