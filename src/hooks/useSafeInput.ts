import { useCallback } from 'react'
import DOMPurify from 'dompurify'

export const useSafeInput = () => {
  const sanitize = useCallback((value: string) => {
    return DOMPurify.sanitize(value, { ALLOWED_TAGS: [] })
  }, [])

  return { sanitize }
}
