import { useEffect, type RefObject } from 'react'

export const useLazyLoad = (
  ref: RefObject<HTMLElement | null>,
  callback: () => void,
  options?: IntersectionObserverInit
) => {
  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        callback()
        observer.disconnect()
      }
    }, options)

    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref, callback, options])
}
