import React from 'react'
import { Folder, FolderOpen, ChevronRight, FileText } from 'lucide-react'
import type { DocumentFolder } from '@/types/document'
import { useTranslation } from 'react-i18next'

export interface FolderTreeProps {
  folders: DocumentFolder[]
  selectedFolder: number | 'all'
  onSelect: (folder: number | 'all') => void
  loading?: boolean
}

interface TreeNodeProps {
  folder: DocumentFolder
  selectedFolder: number | 'all'
  onSelect: (folder: number | 'all') => void
  depth: number
}

/**
 * 递归渲染单个文件夹节点。
 *
 * 通过 DocumentFolder.children 递归展开子文件夹；当 children 为空或
 * 不存在时即为叶子节点。节点可展开/收起，点击名称选中该文件夹并过滤文档列表。
 */
function FolderTreeNode({ folder, selectedFolder, onSelect, depth }: TreeNodeProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = React.useState(true)
  const children = folder.children
  const hasChildren = !!(children && children.length > 0)
  const isSelected = selectedFolder === folder.id

  const handleRowClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onSelect(folder.id)
    if (hasChildren) setExpanded((v) => !v)
  }

  const handleChevronClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setExpanded((v) => !v)
  }

  return (
    <div>
      <div
        className={`group flex items-center gap-1 rounded-md py-1 pr-2 text-sm cursor-pointer transition-colors ${
          isSelected
            ? 'bg-indigo-500/20 text-indigo-300'
            : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
        }`}
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
        onClick={handleRowClick}
        title={folder.path || folder.name}
      >
        {/* 展开/收起箭头 */}
        {hasChildren ? (
          <button
            type="button"
            onClick={handleChevronClick}
            className="shrink-0 p-0.5 rounded hover:bg-zinc-700/60 text-zinc-450 hover:text-zinc-300"
            aria-label={expanded ? t('views.document.folderTree.collapse') : t('views.document.folderTree.expand')}
          >
            <ChevronRight
              size={13}
              className={`transition-transform duration-150 ${expanded ? 'rotate-90' : ''}`}
            />
          </button>
        ) : (
          <span className="w-[21px] shrink-0" />
        )}

        {/* 文件夹图标 */}
        {isSelected ? (
          <FolderOpen size={14} className="shrink-0 text-indigo-400" />
        ) : (
          <Folder size={14} className="shrink-0 text-zinc-450 group-hover:text-zinc-300" />
        )}

        {/* 名称 + 文档数 */}
        <span className="truncate flex-1">{folder.name}</span>
        {folder.documentCount > 0 && (
          <span className="text-[10px] text-zinc-450 font-mono shrink-0">
            {folder.documentCount}
          </span>
        )}
      </div>

      {/* 子文件夹 */}
      {hasChildren && expanded && children && (
        <div>
          {children.map((child) => (
            <FolderTreeNode
              key={child.id}
              folder={child}
              selectedFolder={selectedFolder}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * 文档文件夹树侧边栏。
 *
 * 顶部提供「全部文档」入口（取消文件夹过滤），下方递归渲染文件夹树。
 * 后端返回的可能是带 children 的嵌套树，也可能是带 parentId/level 的扁平
 * 数组（此时 children 缺失）—— 这里优先消费 children；若没有 children，
 * 则直接平铺渲染，保证两种返回形态都能用。
 */
export function FolderTree({ folders, selectedFolder, onSelect, loading }: FolderTreeProps) {
  const { t } = useTranslation()
  return (
    <aside className="w-48 shrink-0 border-r border-zinc-800/80 pr-3 overflow-y-auto max-h-[calc(100vh-220px)]">
      <div className="flex items-center gap-1.5 mb-2">
        <Folder size={13} className="text-zinc-450" />
        <h3 className="text-xs text-zinc-400 font-medium tracking-wide">{t('views.document.folderTree.title')}</h3>
      </div>

      {/* 全部文档 */}
      <button
        type="button"
        className={`w-full flex items-center gap-1.5 rounded-md px-2 py-1 text-sm mb-1 transition-colors ${
          selectedFolder === 'all'
            ? 'bg-indigo-500/20 text-indigo-300'
            : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
        }`}
        onClick={() => onSelect('all')}
      >
        <FileText size={14} className="shrink-0" />
        <span className="flex-1 text-left">{t('views.document.folderTree.allDocs')}</span>
      </button>

      {/* 文件夹列表 */}
      {loading ? (
        <div className="space-y-1.5 px-1 py-2">
          <div className="h-4 bg-zinc-800/60 rounded animate-pulse" />
          <div className="h-4 bg-zinc-800/60 rounded animate-pulse w-4/5" />
          <div className="h-4 bg-zinc-800/60 rounded animate-pulse w-3/5" />
        </div>
      ) : folders.length === 0 ? (
        <p className="text-[11px] text-zinc-650 px-2 py-3 leading-relaxed">
          {t('views.document.folderTree.empty')}
        </p>
      ) : (
        <div className="space-y-0.5">
          {folders.map((folder) => (
            <FolderTreeNode
              key={folder.id}
              folder={folder}
              selectedFolder={selectedFolder}
              onSelect={onSelect}
              depth={0}
            />
          ))}
        </div>
      )}
    </aside>
  )
}

export default FolderTree
