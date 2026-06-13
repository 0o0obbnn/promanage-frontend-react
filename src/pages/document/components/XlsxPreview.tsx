import React, { useEffect, useState } from 'react'
import * as XLSX from 'xlsx'
import axios from 'axios'
import { Loader2, AlertCircle, Grid } from 'lucide-react'
import { cn } from '@/utils/cn'
import { getToken } from '@/utils/auth'

interface XlsxPreviewProps {
  url: string
  onCellSelect?: (coordinate: string, value: string) => void
}

export const XlsxPreview: React.FC<XlsxPreviewProps> = ({ url, onCellSelect }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null)
  const [sheetNames, setSheetNames] = useState<string[]>([])
  const [activeSheetName, setActiveSheetName] = useState<string>('')
  const [activeCell, setActiveCell] = useState<{ row: number; col: number } | null>(null)

  useEffect(() => {
    if (!url) return

    const fetchAndParse = async () => {
      setLoading(true)
      setError(null)
      setWorkbook(null)
      try {
        const token = getToken()
        const response = await axios.get(url, {
          responseType: 'arraybuffer',
          headers: {
            'Authorization': token ? `Bearer ${token}` : ''
          }
        })
        const data = new Uint8Array(response.data)
        const wb = XLSX.read(data, { type: 'array' })
        setWorkbook(wb)
        setSheetNames(wb.SheetNames)
        if (wb.SheetNames.length > 0) {
          setActiveSheetName(wb.SheetNames[0] || '')
        }
      } catch (err: unknown) {
        console.error('Failed to parse xlsx:', err)
        setError('无法加载或解析该 Excel 表格。请确认文件完好或直接下载查看。')
      } finally {
        setLoading(false)
      }
    }

    fetchAndParse()
  }, [url])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center bg-zinc-950/20 border border-zinc-800 rounded-lg p-12 py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-2" />
        <p className="text-xs text-zinc-400">正在解析在线表格，请稍候…</p>
      </div>
    )
  }

  if (error || !workbook) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-zinc-800 rounded-lg text-center bg-zinc-950/20 text-zinc-400">
        <AlertCircle className="h-10 w-10 text-red-500 mb-3" />
        <p className="text-sm font-medium text-zinc-200">{error || '加载失败'}</p>
      </div>
    )
  }

  const sheet = workbook.Sheets[activeSheetName]
  if (!sheet) {
    return (
      <div className="p-6 text-center text-xs text-zinc-500 border border-zinc-800 rounded-lg bg-zinc-950/20">
        工作表为空
      </div>
    )
  }

  // Get range
  const ref = sheet['!ref'] || 'A1:A1'
  const range = XLSX.utils.decode_range(ref)

  // Pre-calculate column labels (A, B, C... Z, AA, AB...)
  const getColLabel = (colIdx: number): string => {
    let temp = colIdx
    let label = ''
    while (temp >= 0) {
      label = String.fromCharCode((temp % 26) + 65) + label
      temp = Math.floor(temp / 26) - 1
    }
    return label
  }

  const handleCellClick = (r: number, c: number) => {
    setActiveCell({ row: r, col: c })
    if (onCellSelect) {
      const cellRef = getColLabel(c) + (r + 1)
      const cell = sheet[cellRef]
      const cellValue = cell ? String(cell.v ?? '') : ''
      onCellSelect(`${activeSheetName}!${cellRef}`, cellValue)
    }
  }

  // Generate rows and columns to render
  const rows: number[] = []
  for (let r = range.s.r; r <= Math.min(range.e.r, 100); r++) {
    rows.push(r)
  }

  const cols: number[] = []
  for (let c = range.s.c; c <= Math.min(range.e.c, 26); c++) {
    cols.push(c)
  }

  return (
    <div className="flex flex-col border border-zinc-850 rounded-lg overflow-hidden bg-zinc-950/30">
      {/* Excel Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-850 bg-zinc-900/40 text-xs text-zinc-400 font-sans">
        <Grid size={14} className="text-zinc-500" />
        <span className="font-semibold text-zinc-300">在线表格预览</span>
        {activeCell && (
          <span className="ml-auto font-mono text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-300">
            选中单元格: {getColLabel(activeCell.col)}
            {activeCell.row + 1} ={' '}
            {sheet[getColLabel(activeCell.col) + (activeCell.row + 1)]?.v || '(空)'}
          </span>
        )}
      </div>

      {/* Spreadsheet Grid Container */}
      <div className="overflow-auto max-h-[500px]">
        <table className="border-collapse table-fixed w-full min-w-[600px] text-xs font-mono text-zinc-300">
          <thead>
            <tr className="bg-zinc-900/80 sticky top-0 z-20 border-b border-zinc-800">
              {/* Row Header Indicator Corner */}
              <th className="w-10 bg-zinc-900 border-r border-zinc-800 text-center font-normal text-zinc-550 select-none">
                #
              </th>
              {cols.map((c) => (
                <th
                  key={c}
                  className="w-24 px-2 py-1 bg-zinc-900 border-r border-zinc-800 text-center font-normal text-zinc-400 select-none"
                >
                  {getColLabel(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r} className="border-b border-zinc-850 hover:bg-zinc-900/10">
                {/* Row label */}
                <td className="bg-zinc-900/80 sticky left-0 z-10 border-r border-zinc-800 text-center text-zinc-550 select-none py-1">
                  {r + 1}
                </td>
                {cols.map((c) => {
                  const cellRef = getColLabel(c) + (r + 1)
                  const cell = sheet[cellRef]
                  const val = cell ? String(cell.w ?? cell.v ?? '') : ''
                  const isSelected = activeCell && activeCell.row === r && activeCell.col === c

                  return (
                    <td
                      key={c}
                      onClick={() => handleCellClick(r, c)}
                      className={cn(
                        'px-2 py-1.5 border-r border-zinc-850 truncate cursor-pointer transition-colors select-none text-left align-middle',
                        isSelected
                          ? 'bg-indigo-650/30 ring-2 ring-indigo-500 ring-inset text-zinc-100 font-semibold'
                          : 'hover:bg-zinc-800/20'
                      )}
                      title={`${getColLabel(c)}${r + 1}: ${val}`}
                    >
                      {val}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Sheets Tab Bar at Bottom */}
      {sheetNames.length > 1 && (
        <div className="flex flex-wrap gap-1 px-3 py-1.5 border-t border-zinc-850 bg-zinc-900/20 text-xs shrink-0 select-none">
          {sheetNames.map((name) => {
            const isActive = name === activeSheetName
            return (
              <button
                key={name}
                onClick={() => {
                  setActiveSheetName(name)
                  setActiveCell(null)
                }}
                className={cn(
                  'px-2.5 py-1 rounded transition-colors',
                  isActive
                    ? 'bg-zinc-800 text-zinc-100 font-semibold border border-zinc-700'
                    : 'text-zinc-450 hover:text-zinc-300 hover:bg-zinc-850'
                )}
              >
                {name}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
