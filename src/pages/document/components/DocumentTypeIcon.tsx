import React from 'react'
import {
  FileText,
  FileArchive,
  FileImage,
  Video,
  Volume2,
  FileSpreadsheet,
  Presentation,
  File
} from 'lucide-react'
import type { FileType } from '@/types/document'

interface DocumentTypeIconProps {
  type: FileType
  className?: string
}

export const DocumentTypeIcon: React.FC<DocumentTypeIconProps> = ({ type, className = 'h-5 w-5' }) => {
  switch (type) {
    case 'PDF':
      return <FileText className={`${className} text-red-500`} />
    case 'WORD':
      return <FileText className={`${className} text-blue-500`} />
    case 'EXCEL':
      return <FileSpreadsheet className={`${className} text-emerald-500`} />
    case 'PPT':
      return <Presentation className={`${className} text-orange-500`} />
    case 'IMAGE':
      return <FileImage className={`${className} text-purple-500`} />
    case 'VIDEO':
      return <Video className={`${className} text-pink-500`} />
    case 'AUDIO':
      return <Volume2 className={`${className} text-amber-500`} />
    case 'ZIP':
      return <FileArchive className={`${className} text-cyan-500`} />
    default:
      return <File className={`${className} text-zinc-400`} />
  }
}
