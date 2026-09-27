import React from 'react'
import { Maximize2, Minimize2, ZoomIn, ZoomOut, Sun, Moon, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslation } from 'react-i18next'

interface DocumentViewerToolbarProps {
  title: string
  version?: string
  zoom: number
  onZoomChange: (zoom: number) => void
  isFullscreen: boolean
  onToggleFullscreen: () => void
  paperMode?: boolean
  onTogglePaperMode?: () => void
  downloadUrl?: string
  showEditActions?: boolean
  onSave?: () => void
  isSaveLoading?: boolean
  isModified?: boolean
}

export const DocumentViewerToolbar: React.FC<DocumentViewerToolbarProps> = ({
  title,
  version,
  zoom,
  onZoomChange,
  isFullscreen,
  onToggleFullscreen,
  paperMode,
  onTogglePaperMode,
  downloadUrl,
  showEditActions,
  onSave,
  isSaveLoading,
  isModified
}) => {
  const { t } = useTranslation()
  return (
    <div className="flex items-center justify-between px-4 py-2 bg-zinc-900/95 backdrop-blur border-b border-zinc-800 text-zinc-300 text-xs shrink-0 select-none">
      {/* Title / Info */}
      <div className="flex items-center gap-2 min-w-0">
        <span className="font-semibold text-zinc-200 truncate">{title}</span>
        {version && (
          <span className="bg-zinc-800 text-zinc-400 text-[10px] px-1.5 py-0.5 rounded font-mono">
            V{version}
          </span>
        )}
      </div>

      {/* Action controls */}
      <div className="flex items-center gap-4">
        {/* Custom edit save button */}
        {showEditActions && isModified && (
          <Button
            onClick={onSave}
            disabled={isSaveLoading}
            size="sm"
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px] h-7 px-3 animate-pulse"
          >
            {isSaveLoading ? t('views.document.toolbar.saveLoading') : t('views.document.toolbar.saveNewVersion')}
          </Button>
        )}

        {/* Zoom controls */}
        <div className="flex items-center gap-1.5 bg-zinc-950/40 rounded px-1 py-0.5 border border-zinc-800">
          <button
            onClick={() => onZoomChange(Math.max(zoom - 10, 50))}
            className="hover:bg-zinc-850 p-1 rounded text-zinc-400 hover:text-zinc-200"
            title={t('views.document.toolbar.zoomOut')}
          >
            <ZoomOut size={13} />
          </button>
          <span className="w-10 text-center font-mono text-[10px] text-zinc-400">
            {zoom}%
          </span>
          <button
            onClick={() => onZoomChange(Math.min(zoom + 10, 150))}
            className="hover:bg-zinc-850 p-1 rounded text-zinc-400 hover:text-zinc-200"
            title={t('views.document.toolbar.zoomIn')}
          >
            <ZoomIn size={13} />
          </button>
        </div>

        {/* Theme toggler for Word/MD */}
        {onTogglePaperMode && (
          <button
            onClick={onTogglePaperMode}
            className="p-1.5 hover:bg-zinc-850 rounded text-zinc-400 hover:text-zinc-200 border border-zinc-800"
            title={paperMode ? t('views.document.toolbar.paperDark') : t('views.document.toolbar.paperLight')}
          >
            {paperMode ? <Moon size={13} /> : <Sun size={13} />}
          </button>
        )}

        {/* Download button */}
        {downloadUrl && (
          <a href={downloadUrl} download className="p-1.5 hover:bg-zinc-850 rounded text-zinc-400 hover:text-zinc-200 border border-zinc-800">
            <Download size={13} />
          </a>
        )}

        {/* Fullscreen button */}
        <button
          onClick={onToggleFullscreen}
          className="p-1.5 hover:bg-zinc-850 rounded text-zinc-400 hover:text-zinc-200 border border-zinc-800"
          title={isFullscreen ? t('views.document.toolbar.exitFullscreen') : t('views.document.toolbar.enterFullscreen')}
        >
          {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
        </button>
      </div>
    </div>
  )
}
