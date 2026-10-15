import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Search,
  Folder,
  FileText,
  CheckSquare,
  RefreshCw,
  User,
  Calendar,
  ArrowRight,
  Loader2,
  Clock,
  Filter,
  Trash2,
} from "lucide-react";
import { useSearch, useSearchSuggestions } from "@/hooks/useSearch";
import { SearchType } from "@/types/search";
import type { SearchType as SearchTypeEnum } from "@/types/search";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { sanitizeHighlightHtml } from "@/utils/security";

const SEARCH_TYPE_VALUES: readonly SearchTypeEnum[] = Object.values(SearchType);
function isSearchType(value: string): value is SearchTypeEnum {
  return SEARCH_TYPE_VALUES.some((v) => v === value);
}

export function SearchPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Keyword and query states
  const keywordParam = searchParams.get("keyword") || "";
  const rawType = searchParams.get("type");
  const typeParam: SearchTypeEnum =
    rawType && isSearchType(rawType) ? rawType : SearchType.ALL;

  const [keyword, setKeyword] = useState(keywordParam);
  const [activeType, setActiveType] = useState<SearchType>(typeParam);
  const [debouncedKeyword, setDebouncedKeyword] = useState(keywordParam);

  // Advanced filters
  const [showFilters, setShowFilters] = useState(false);
  const [startDate, setStartDate] = useState(
    searchParams.get("startDate") || "",
  );
  const [endDate, setEndDate] = useState(searchParams.get("endDate") || "");

  // Debounce keyword for suggestions
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword);
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  // Sync state with URL params
  useEffect(() => {
    setKeyword(keywordParam);
    setActiveType(typeParam);
    setStartDate(searchParams.get("startDate") || "");
    setEndDate(searchParams.get("endDate") || "");
  }, [keywordParam, typeParam, searchParams]);

  // Fetch suggestions
  const { data: suggestions = [], isLoading: isLoadingSuggestions } =
    useSearchSuggestions(debouncedKeyword, debouncedKeyword.trim().length >= 2);

  // Fetch search results
  const { data: searchResults, isLoading: isLoadingResults } = useSearch(
    {
      keyword: keywordParam,
      type: activeType !== SearchType.ALL ? activeType : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      page: 1,
      pageSize: 20,
    },
    !!keywordParam.trim(),
  );

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const nextParams: Record<string, string> = { keyword };
    if (activeType !== SearchType.ALL) nextParams.type = activeType;
    if (startDate) nextParams.startDate = startDate;
    if (endDate) nextParams.endDate = endDate;
    setSearchParams(nextParams);
  };

  const handleTypeTabChange = (type: SearchType) => {
    setActiveType(type);
    const nextParams: Record<string, string> = { keyword };
    if (type !== SearchType.ALL) nextParams.type = type;
    if (startDate) nextParams.startDate = startDate;
    if (endDate) nextParams.endDate = endDate;
    setSearchParams(nextParams);
  };

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    const nextParams: Record<string, string> = { keyword };
    if (activeType !== SearchType.ALL) nextParams.type = activeType;
    setSearchParams(nextParams);
  };

  const renderIcon = (type: SearchType) => {
    switch (type) {
      case "project":
        return <Folder className="w-4 h-4 text-emerald-500" />;
      case "document":
        return <FileText className="w-4 h-4 text-sky-500" />;
      case "task":
        return <CheckSquare className="w-4 h-4 text-violet-500" />;
      case "change":
        return <RefreshCw className="w-4 h-4 text-amber-500" />;
      default:
        return <Search className="w-4 h-4 text-zinc-400" />;
    }
  };

  const getTypeLabel = (type: SearchType) => {
    switch (type) {
      case "project":
        return t("views.search.typeProject");
      case "document":
        return t("views.search.typeDocument");
      case "task":
        return t("views.search.typeTask");
      case "change":
        return t("views.search.typeChange");
      default:
        return t("views.search.typeAll");
    }
  };

  return (
    <div className="flex-1 flex flex-col space-y-6 max-w-5xl mx-auto w-full py-4 px-2">
      {/* Search Header */}
      <div className="flex flex-col space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
          <Search className="w-6 h-6 text-indigo-500" />
          {t("views.search.title")}
        </h1>
        <p className="text-sm text-zinc-400">{t("views.search.subtitle")}</p>
      </div>

      {/* Search Input Bar */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 shadow-xl">
        <form onSubmit={handleSearchSubmit} className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-3 flex items-center text-zinc-400">
                <Search className="w-5 h-5" />
              </span>
              <Input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t("views.search.searchPlaceholder")}
                className="pl-10 h-11 bg-zinc-900 border-zinc-800 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-zinc-100 placeholder:text-zinc-400 rounded-lg text-sm"
              />
              {isLoadingSuggestions && (
                <span className="absolute inset-y-0 right-3 flex items-center text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                </span>
              )}

              {/* Real-time search suggestions drop-down */}
              {debouncedKeyword.trim().length >= 2 &&
                suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1 bg-zinc-950 border border-zinc-850 rounded-lg shadow-2xl z-50 overflow-hidden divide-y divide-zinc-850/50">
                    <div className="px-3 py-1.5 bg-zinc-900/60 text-[10px] text-zinc-400 font-semibold tracking-wider flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {t("views.search.suggestionsTitle")}
                    </div>
                    {suggestions.map((item) => (
                      <button
                        key={`${item.type}-${item.id}`}
                        type="button"
                        onClick={() => {
                          setKeyword(item.title);
                          setSearchParams({
                            keyword: item.title,
                            type: item.type,
                          });
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-zinc-900 flex items-center justify-between text-xs transition-colors group"
                      >
                        <div className="flex items-center gap-2 overflow-hidden mr-4">
                          {renderIcon(item.type)}
                          <span className="text-zinc-300 group-hover:text-zinc-100 truncate font-medium">
                            {item.title}
                          </span>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 bg-zinc-900 rounded-full border border-zinc-850 text-zinc-400 group-hover:text-zinc-400">
                          {getTypeLabel(item.type)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
            </div>
            <Button
              type="submit"
              className="h-11 px-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium text-sm flex items-center gap-1.5 shadow-lg shadow-indigo-600/20"
            >
              {t("views.search.searchBtn")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className={`h-11 px-4 rounded-lg text-xs font-semibold flex items-center gap-1 bg-zinc-900 border-zinc-800 hover:bg-zinc-800 ${
                showFilters || startDate || endDate
                  ? "text-indigo-400 border-indigo-900/50"
                  : "text-zinc-400"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              {t("views.search.filterBtn")}
            </Button>
          </div>

          {/* Advanced Filters */}
          {(showFilters || startDate || endDate) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border border-zinc-850 bg-zinc-900/40 rounded-lg animate-in fade-in slide-in-from-top-1 duration-200">
              <div className="space-y-2">
                <Label className="text-zinc-400 text-xs font-semibold">
                  {t("views.search.startDateLabel")}
                </Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-zinc-900 border-zinc-800 text-zinc-100 text-xs h-9"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-400 text-xs font-semibold">
                  {t("views.search.endDateLabel")}
                </Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-zinc-900 border-zinc-800 text-zinc-100 text-xs h-9"
                />
              </div>
              <div className="md:col-span-2 flex justify-end gap-2 pt-2 border-t border-zinc-850">
                {(startDate || endDate) && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={clearFilters}
                    className="h-8 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    {t("views.search.resetFilter")}
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() => handleSearchSubmit()}
                  className="h-8 px-4 bg-zinc-850 hover:bg-zinc-800 text-zinc-200 text-xs border border-zinc-750"
                >
                  {t("views.search.applyFilter")}
                </Button>
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Tabs list for categories */}
      <div className="flex border-b border-zinc-800 gap-1 overflow-x-auto">
        {SEARCH_TYPE_VALUES.map((type) => {
          const active = activeType === type;
          return (
            <button
              key={type}
              onClick={() => handleTypeTabChange(type)}
              className={`px-4 py-2.5 border-b-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                active
                  ? "border-indigo-500 text-zinc-100 bg-indigo-950/20"
                  : "border-transparent text-zinc-400 hover:text-zinc-200 hover:border-zinc-850"
              }`}
            >
              {renderIcon(type)}
              {getTypeLabel(type)}
            </button>
          );
        })}
      </div>

      {/* Search results rendering */}
      <div className="flex-1 min-h-[300px]">
        {isLoadingResults ? (
          <div className="h-48 flex items-center justify-center flex-col gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            <span className="text-xs text-zinc-400">
              {t("views.search.searching")}
            </span>
          </div>
        ) : keywordParam.trim() === "" ? (
          <div className="h-48 flex items-center justify-center flex-col gap-2 border border-dashed border-zinc-800 rounded-xl">
            <Search className="w-8 h-8 text-zinc-400" />
            <span className="text-xs text-zinc-400">
              {t("views.search.emptyHint")}
            </span>
          </div>
        ) : !searchResults || searchResults.list.length === 0 ? (
          <div className="h-48 flex items-center justify-center flex-col gap-2 border border-dashed border-zinc-800 rounded-xl">
            <AlertInfoIcon />
            <span className="text-xs text-zinc-400">
              {t("views.search.noResults")}
            </span>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-xs text-zinc-400 px-1">
              {t("views.search.totalResults", { count: searchResults.total })}
            </div>

            <div className="grid grid-cols-1 gap-3">
              {searchResults.list.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  onClick={() => navigate(item.url)}
                  className="bg-zinc-950 hover:bg-zinc-900/60 border border-zinc-850 hover:border-zinc-800 rounded-xl p-4 transition-all duration-150 cursor-pointer shadow-sm flex flex-col space-y-2 group"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 min-w-0">
                      {renderIcon(item.type)}
                      <span className="text-xs font-semibold px-2 py-0.5 bg-zinc-900 border border-zinc-850 rounded text-zinc-400">
                        {getTypeLabel(item.type)}
                      </span>
                      <h3
                        className="text-sm font-semibold text-zinc-200 group-hover:text-white truncate"
                        dangerouslySetInnerHTML={{
                          __html: sanitizeHighlightHtml(
                            item.highlight?.title || item.title,
                          ),
                        }}
                      />
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-indigo-400 transition-colors shrink-0" />
                  </div>

                  {(item.highlight?.content ||
                    item.content ||
                    item.description) && (
                    <p
                      className="text-xs text-zinc-400 line-clamp-2 leading-relaxed bg-zinc-900/20 p-2 rounded-md border border-zinc-850/50"
                      dangerouslySetInnerHTML={{
                        __html: sanitizeHighlightHtml(
                          item.highlight?.content ||
                            item.content ||
                            item.description ||
                            "",
                        ),
                      }}
                    />
                  )}

                  <div className="flex items-center justify-between text-[10px] text-zinc-400 pt-1 border-t border-zinc-850/50">
                    <div className="flex items-center gap-1.5">
                      {item.creator && (
                        <>
                          <User className="w-3 h-3 text-zinc-400" />
                          <span className="font-medium text-zinc-400">
                            {item.creator.name}
                          </span>
                          <span className="text-zinc-700">•</span>
                        </>
                      )}
                      <Calendar className="w-3 h-3 text-zinc-400" />
                      <span>
                        {dayjs(item.createdAt).format("YYYY-MM-DD HH:mm")}
                      </span>
                    </div>
                    <span className="font-mono text-zinc-400 group-hover:text-zinc-400 transition-colors">
                      ID: {item.id}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AlertInfoIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="text-zinc-400"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

export default SearchPage;
