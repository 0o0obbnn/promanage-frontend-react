import React, { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { Loader2, AlertCircle, Grid } from "lucide-react";
import { cn } from "@/utils/cn";
import { useTranslation } from "react-i18next";
import { fetchBlob } from "@/api/request";

interface XlsxPreviewProps {
  url: string;
  zoom: number;
  onCellSelect?: (coordinate: string, value: string) => void;
  onModified?: (workbook: XLSX.WorkBook) => void;
  workbook?: XLSX.WorkBook | null;
  setWorkbook: React.Dispatch<React.SetStateAction<XLSX.WorkBook | null>>;
}

export const XlsxPreview: React.FC<XlsxPreviewProps> = ({
  url,
  zoom,
  onCellSelect,
  onModified,
  workbook,
  setWorkbook,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [activeSheetName, setActiveSheetName] = useState<string>("");
  const [activeCell, setActiveCell] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [editingCell, setEditingCell] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [editValue, setEditValue] = useState("");
  const [formulaBarVal, setFormulaBarVal] = useState("");
  const { t } = useTranslation();

  useEffect(() => {
    if (!url) return;

    const fetchAndParse = async () => {
      setLoading(true);
      setError(null);
      setWorkbook(null);
      try {
        const blob = await fetchBlob(url);
        const arrayBuffer = await blob.arrayBuffer();
        const data = new Uint8Array(arrayBuffer);
        const wb = XLSX.read(data, { type: "array" });
        setWorkbook(wb);
        setSheetNames(wb.SheetNames);
        if (wb.SheetNames.length > 0) {
          setActiveSheetName(wb.SheetNames[0] || "");
        }
      } catch (err: unknown) {
        console.error("Failed to parse xlsx:", err);
        setError(t("views.document.preview.xlsxParseError"));
      } finally {
        setLoading(false);
      }
    };

    fetchAndParse();
  }, [url, setWorkbook, t]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center bg-zinc-950/20 border border-zinc-800 rounded-lg p-12 py-20">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500 mb-2" />
        <p className="text-xs text-zinc-400">
          {t("views.document.preview.xlsxLoading")}
        </p>
      </div>
    );
  }

  if (error || !workbook) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-zinc-800 rounded-lg text-center bg-zinc-950/20 text-zinc-400">
        <AlertCircle className="h-10 w-10 text-red-500 mb-3" />
        <p className="text-sm font-medium text-zinc-200">
          {error || t("views.document.common.downloadFailed")}
        </p>
      </div>
    );
  }

  const sheet = workbook.Sheets[activeSheetName];
  if (!sheet) {
    return (
      <div className="p-6 text-center text-xs text-zinc-400 border border-zinc-800 rounded-lg bg-zinc-950/20">
        {t("views.document.preview.sheetEmpty")}
      </div>
    );
  }

  const ref = sheet["!ref"] || "A1:A1";
  const range = XLSX.utils.decode_range(ref);

  const getColLabel = (colIdx: number): string => {
    let temp = colIdx;
    let label = "";
    while (temp >= 0) {
      label = String.fromCharCode((temp % 26) + 65) + label;
      temp = Math.floor(temp / 26) - 1;
    }
    return label;
  };

  const handleCellClick = (r: number, c: number) => {
    setActiveCell({ row: r, col: c });
    setEditingCell(null);
    const cellRef = getColLabel(c) + (r + 1);
    const cell = sheet[cellRef];
    const cellValue = cell ? String(cell.v ?? "") : "";
    setFormulaBarVal(cellValue);
    if (onCellSelect) {
      onCellSelect(`${activeSheetName}!${cellRef}`, cellValue);
    }
  };

  const handleCellDoubleClick = (r: number, c: number) => {
    setEditingCell({ row: r, col: c });
    const cellRef = getColLabel(c) + (r + 1);
    const cell = sheet[cellRef];
    setEditValue(cell ? String(cell.v ?? "") : "");
  };

  const handleSaveCellEdit = (r: number, c: number, value: string) => {
    const cellRef = getColLabel(c) + (r + 1);
    if (!sheet[cellRef]) {
      sheet[cellRef] = { t: "s", v: "" };
    }

    const numVal = Number(value);
    if (value !== "" && !isNaN(numVal)) {
      sheet[cellRef].t = "n";
      sheet[cellRef].v = numVal;
      sheet[cellRef].w = value;
    } else {
      sheet[cellRef].t = "s";
      sheet[cellRef].v = value;
      sheet[cellRef].w = value;
    }

    setEditingCell(null);
    setFormulaBarVal(value);

    // Update parent workbook state to trigger re-renders and enable "save new version"
    const updatedWb = { ...workbook };
    setWorkbook(updatedWb);
    if (onModified) {
      onModified(updatedWb);
    }
  };

  const handleFormulaBarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormulaBarVal(e.target.value);
    if (activeCell) {
      const cellRef = getColLabel(activeCell.col) + (activeCell.row + 1);
      if (!sheet[cellRef]) {
        sheet[cellRef] = { t: "s", v: "" };
      }
      const value = e.target.value;
      const numVal = Number(value);
      if (value !== "" && !isNaN(numVal)) {
        sheet[cellRef].t = "n";
        sheet[cellRef].v = numVal;
        sheet[cellRef].w = value;
      } else {
        sheet[cellRef].t = "s";
        sheet[cellRef].v = value;
        sheet[cellRef].w = value;
      }
      const updatedWb = { ...workbook };
      setWorkbook(updatedWb);
      if (onModified) {
        onModified(updatedWb);
      }
    }
  };

  const rows: number[] = [];
  for (let r = range.s.r; r <= Math.min(range.e.r, 100); r++) {
    rows.push(r);
  }

  const cols: number[] = [];
  for (let c = range.s.c; c <= Math.min(range.e.c, 26); c++) {
    cols.push(c);
  }

  // 超出渲染上限的部分被截断，必须显式提示，避免用户误以为表格只有这些数据
  const isTruncated = range.e.r > 100 || range.e.c > 26;

  return (
    <div
      className="flex flex-col border border-zinc-850 rounded-lg overflow-hidden bg-zinc-950/30"
      style={{
        transform: `scale(${zoom / 100})`,
        transformOrigin: "top center",
      }}
    >
      {/* Excel Toolbar & Formula Bar */}
      <div className="flex flex-col border-b border-zinc-850 bg-zinc-900/40 text-xs text-zinc-400 font-sans">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-850">
          <Grid size={14} className="text-zinc-400" />
          <span className="font-semibold text-zinc-300">
            {t("views.document.preview.xlsxToolbarTitle")}
          </span>
          <span className="text-[10px] text-zinc-400">
            {t("views.document.preview.xlsxToolbarHint")}
          </span>
        </div>
        {/* Formula bar input */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-950/40 text-xs font-mono border-b border-zinc-850">
          <div className="w-16 bg-zinc-850 text-zinc-300 text-center py-0.5 rounded border border-zinc-800 text-[10px] select-none font-semibold truncate">
            {activeCell
              ? `${getColLabel(activeCell.col)}${activeCell.row + 1}`
              : t("views.document.preview.noSelection")}
          </div>
          <span className="text-zinc-400 font-semibold select-none">fx</span>
          <input
            type="text"
            disabled={!activeCell}
            value={formulaBarVal}
            onChange={handleFormulaBarChange}
            className="flex-1 bg-zinc-900/50 border border-zinc-800 rounded px-2 py-0.5 text-zinc-200 text-xs outline-none focus:border-indigo-650"
            placeholder={
              activeCell
                ? t("views.document.preview.editCurrentCell")
                : t("views.document.preview.clickToEdit")
            }
          />
        </div>
      </div>

      {/* Truncation notice */}
      {isTruncated && (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-950/30 border-b border-amber-900/40 text-[10px] text-amber-400">
          <AlertCircle size={12} className="shrink-0" />
          {t("views.document.preview.xlsxTruncated", {
            rows: rows.length,
            cols: cols.length,
          })}
        </div>
      )}

      {/* Grid Container */}
      <div className="overflow-auto max-h-[450px]">
        <table className="border-collapse table-fixed w-full min-w-[600px] text-xs font-mono text-zinc-300">
          <thead>
            <tr className="bg-zinc-900/80 sticky top-0 z-20 border-b border-zinc-800">
              <th className="w-10 bg-zinc-900 border-r border-zinc-800 text-center font-normal text-zinc-400 select-none py-1">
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
              <tr
                key={r}
                className="border-b border-zinc-850 hover:bg-zinc-900/10"
              >
                <td className="bg-zinc-900/80 sticky left-0 z-10 border-r border-zinc-800 text-center text-zinc-400 select-none py-1">
                  {r + 1}
                </td>
                {cols.map((c) => {
                  const cellRef = getColLabel(c) + (r + 1);
                  const cell = sheet[cellRef];
                  const val = cell ? String(cell.w ?? cell.v ?? "") : "";
                  const isSelected =
                    activeCell && activeCell.row === r && activeCell.col === c;
                  const isEditing =
                    editingCell &&
                    editingCell.row === r &&
                    editingCell.col === c;

                  return (
                    <td
                      key={c}
                      onClick={() => handleCellClick(r, c)}
                      onDoubleClick={() => handleCellDoubleClick(r, c)}
                      className={cn(
                        "px-2 py-1.5 border-r border-zinc-850 truncate cursor-pointer transition-colors select-none text-left align-middle relative h-8",
                        isSelected
                          ? "bg-indigo-650/10 ring-2 ring-indigo-500 ring-inset text-zinc-100"
                          : "hover:bg-zinc-800/20",
                      )}
                      title={`${getColLabel(c)}${r + 1}: ${val}`}
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          value={editValue}
                          autoFocus
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={() => handleSaveCellEdit(r, c, editValue)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter")
                              handleSaveCellEdit(r, c, editValue);
                            if (e.key === "Escape") setEditingCell(null);
                          }}
                          className="absolute inset-0 w-full h-full bg-zinc-900 text-zinc-100 px-2 border-0 outline-none ring-2 ring-indigo-500"
                        />
                      ) : (
                        val
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tab Bar */}
      {sheetNames.length > 1 && (
        <div className="flex flex-wrap gap-1 px-3 py-1.5 border-t border-zinc-850 bg-zinc-900/20 text-xs shrink-0 select-none">
          {sheetNames.map((name) => {
            const isActive = name === activeSheetName;
            return (
              <button
                key={name}
                onClick={() => {
                  setActiveSheetName(name);
                  setActiveCell(null);
                  setEditingCell(null);
                }}
                className={cn(
                  "px-2.5 py-1 rounded transition-colors",
                  isActive
                    ? "bg-zinc-800 text-zinc-100 font-semibold border border-zinc-700"
                    : "text-zinc-400 hover:text-zinc-300 hover:bg-zinc-850",
                )}
              >
                {name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
