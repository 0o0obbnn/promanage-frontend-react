import React, { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Loader2 } from 'lucide-react'
import * as documentApi from '@/api/modules/document'
import { computeLineDiff } from '@/utils/diff'
import { useTranslation } from 'react-i18next'

interface DocumentDiffModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  documentId: number
  fromVersionName?: string
  toVersionName?: string
}

export const DocumentDiffModal: React.FC<DocumentDiffModalProps> = ({
  open,
  onOpenChange,
  documentId,
  fromVersionName,
  toVersionName
}) => {
  const { t } = useTranslation()
  const fromVer = fromVersionName || t('views.document.diff.oldVersion')
  const toVer = toVersionName || t('views.document.diff.newVersion')

  const { data: diffData, isLoading, error } = useQuery({
    queryKey: ['documents', 'diff', documentId, fromVer, toVer],
    queryFn: () => documentApi.diffDocumentVersions(documentId, fromVer, toVer),
    enabled: open && !!documentId && !!fromVer && !!toVer
  })

  const diffLines = useMemo(() => {
    if (!diffData) return []
    return computeLineDiff(diffData.fromContent, diffData.toContent)
  }, [diffData])

  const getLineClass = (type: 'added' | 'removed' | 'unchanged' | 'empty') => {
    switch (type) {
      case 'added':
        return 'bg-emerald-950/30 text-emerald-300 border-l-2 border-emerald-500 font-mono text-xs py-0.5 px-2 whitespace-pre-wrap'
      case 'removed':
        return 'bg-red-950/30 text-red-300 border-l-2 border-red-500 font-mono text-xs py-0.5 px-2 whitespace-pre-wrap'
      case 'empty':
        return 'bg-zinc-900/10 text-zinc-650 font-mono text-xs py-0.5 px-2 select-none'
      default:
        return 'text-zinc-300 font-mono text-xs py-0.5 px-2 whitespace-pre-wrap'
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl bg-zinc-950 border border-zinc-800 text-zinc-100 h-[80vh] flex flex-col">
        <DialogHeader className="border-b border-zinc-850 pb-3 flex-shrink-0">
          <DialogTitle className="text-zinc-100 flex items-center justify-between pr-6">
            <span>{t('views.document.diff.title')}</span>
            <div className="flex items-center space-x-6 text-xs font-normal text-zinc-400">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                <span>{t('views.document.diff.removedLabel', { version: fromVer })}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>{t('views.document.diff.addedLabel', { version: toVer })}</span>
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-2 text-zinc-450">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
            <p className="text-sm">{t('views.document.diff.computing')}</p>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-400">
            <p className="text-sm text-red-400">{t('views.document.diff.loadFailed')}</p>
            <p className="text-xs text-zinc-400 mt-1">{error instanceof Error ? error.message : t('views.document.diff.unknownError')}</p>
          </div>
        ) : diffLines.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-zinc-400 text-sm">
            {t('views.document.diff.identical')}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto border border-zinc-850 rounded-lg bg-zinc-900/30 divide-y divide-zinc-900">
            {/* Headers */}
            <div className="grid grid-cols-2 divide-x divide-zinc-850 bg-zinc-900 py-2 sticky top-0 z-10 text-xs font-medium text-zinc-450">
              <div className="px-4">V{fromVer}</div>
              <div className="px-4">V{toVer}</div>
            </div>

            {/* Diff content rows */}
            <div className="divide-y divide-zinc-900 font-mono">
              {diffLines.map((row, index) => (
                <div key={index} className="grid grid-cols-2 divide-x divide-zinc-850 hover:bg-zinc-900/10 transition-colors">
                  {/* Left Column (Old version) */}
                  <div className={`flex items-start ${getLineClass(row.left.type)}`}>
                    <span className="w-8 flex-shrink-0 text-right pr-3 text-zinc-650 select-none text-[10px] font-mono leading-5">
                      {row.left.lineNum || ''}
                    </span>
                    <span className="leading-5">{row.left.content || ' '}</span>
                  </div>

                  {/* Right Column (New version) */}
                  <div className={`flex items-start ${getLineClass(row.right.type)}`}>
                    <span className="w-8 flex-shrink-0 text-right pr-3 text-zinc-650 select-none text-[10px] font-mono leading-5">
                      {row.right.lineNum || ''}
                    </span>
                    <span className="leading-5">{row.right.content || ' '}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
