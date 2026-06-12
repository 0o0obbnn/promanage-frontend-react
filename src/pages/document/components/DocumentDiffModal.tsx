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
  fromVersionName = '旧版本',
  toVersionName = '新版本'
}) => {
  const { data: diffData, isLoading, error } = useQuery({
    queryKey: ['documents', 'diff', documentId, fromVersionName, toVersionName],
    queryFn: () => documentApi.diffDocumentVersions(documentId, fromVersionName, toVersionName),
    enabled: open && !!documentId && !!fromVersionName && !!toVersionName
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
            <span>文档版本对比</span>
            <div className="flex items-center space-x-6 text-xs font-normal text-zinc-400">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                <span>V{fromVersionName} (已删除)</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>V{toVersionName} (已新增)</span>
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center space-y-2 text-zinc-450">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
            <p className="text-sm">正在计算行级差异...</p>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center text-zinc-400">
            <p className="text-sm text-red-400">加载差异对比数据失败</p>
            <p className="text-xs text-zinc-600 mt-1">{error instanceof Error ? error.message : '未知错误'}</p>
          </div>
        ) : diffLines.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-zinc-500 text-sm">
            版本内容一致，无任何变更。
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto border border-zinc-850 rounded-lg bg-zinc-900/30 divide-y divide-zinc-900">
            {/* Headers */}
            <div className="grid grid-cols-2 divide-x divide-zinc-850 bg-zinc-900 py-2 sticky top-0 z-10 text-xs font-medium text-zinc-450">
              <div className="px-4">V{fromVersionName}</div>
              <div className="px-4">V{toVersionName}</div>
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
