import React, { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FileText,
  Search,
  Plus,
  Play,
  Copy,
  Trash2,
  Upload,
  Download,
  Filter,
  CheckCircle2,
  Calendar,
  Users,
  Settings2,
  AlertCircle,
  Layers,
  Activity,
  Bug,
  Info,
  Clock,
  X,
} from "lucide-react";
import { useProjects } from "@/hooks/useProject";
import {
  useTestCases,
  useTestPlans,
  useDeleteTestPlan,
  useDeleteTestCase,
  useBatchDeleteTestCase,
  useCopyTestCase,
  useBatchCopyTestCase,
  useImportTestCases,
  useTestStatistics,
  useBugs,
  useTestCaseExecutions,
  fetchAllTestCases,
} from "@/hooks/useTest";
import {
  TestCase,
  TestCaseStatus,
  TestCasePriority,
  TestCaseType,
  TestPlan,
  BugStatus,
} from "@/types/test";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TestCaseFormModal } from "./components/TestCaseFormModal";
import { TestCaseDetailDrawer } from "./components/TestCaseDetailDrawer";
import { TestExecutionModal } from "./components/TestExecutionModal";
import { TestPlanFormModal } from "./components/TestPlanFormModal";
import { BugList } from "./bugs";
import { toast } from "sonner";
import { AuthImage } from "@/components/common/AuthImage";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useTranslation } from "react-i18next";

interface ConfirmState {
  open: boolean;
  message: string;
  action: () => void;
  variant?: "danger" | "default";
}
import { Can } from "@/components/common/Can";

const FILTER_TYPE_MAP: Record<string, TestCaseType | "ALL"> = {
  ALL: "ALL",
  [TestCaseType.FUNCTIONAL]: TestCaseType.FUNCTIONAL,
  [TestCaseType.PERFORMANCE]: TestCaseType.PERFORMANCE,
  [TestCaseType.SECURITY]: TestCaseType.SECURITY,
  [TestCaseType.UI]: TestCaseType.UI,
  [TestCaseType.INTEGRATION]: TestCaseType.INTEGRATION,
  [TestCaseType.REGRESSION]: TestCaseType.REGRESSION,
  [TestCaseType.ACCEPTANCE]: TestCaseType.ACCEPTANCE,
  [TestCaseType.UNIT]: TestCaseType.UNIT,
};

const FILTER_PRIORITY_MAP: Record<string, TestCasePriority | "ALL"> = {
  ALL: "ALL",
  [TestCasePriority.LOW]: TestCasePriority.LOW,
  [TestCasePriority.MEDIUM]: TestCasePriority.MEDIUM,
  [TestCasePriority.HIGH]: TestCasePriority.HIGH,
  [TestCasePriority.URGENT]: TestCasePriority.URGENT,
};

const FILTER_STATUS_MAP: Record<string, TestCaseStatus | "ALL"> = {
  ALL: "ALL",
  [TestCaseStatus.DRAFT]: TestCaseStatus.DRAFT,
  [TestCaseStatus.READY]: TestCaseStatus.READY,
  [TestCaseStatus.IN_PROGRESS]: TestCaseStatus.IN_PROGRESS,
  [TestCaseStatus.PASSED]: TestCaseStatus.PASSED,
  [TestCaseStatus.FAILED]: TestCaseStatus.FAILED,
  [TestCaseStatus.BLOCKED]: TestCaseStatus.BLOCKED,
  [TestCaseStatus.SKIPPED]: TestCaseStatus.SKIPPED,
};

export function TestCenter() {
  const { t } = useTranslation();
  // Active Project Selection
  const { data: projectsData } = useProjects();
  const projects = useMemo(() => projectsData?.list || [], [projectsData]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | "">("");

  // Resolve current active project
  const activeProjectId = useMemo(() => {
    if (selectedProjectId) return selectedProjectId;
    if (projects.length > 0) return projects[0].id;
    return "";
  }, [selectedProjectId, projects]);

  // Update selection on load
  React.useEffect(() => {
    if (projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  // Main UI States
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "schemes";
  const setActiveTab = (tab: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", tab);
      return next;
    });
  };

  // Scheme states
  const [schemeEnv, setSchemeEnv] = useState<
    "testing" | "staging" | "uat" | "prod"
  >("testing");
  const [schemeConcurrency, setSchemeConcurrency] = useState<number>(4);
  const [schemeRetry, setSchemeRetry] = useState<boolean>(true);
  const [schemeStrategyDesc, setSchemeStrategyDesc] = useState<string>(
    t("views.test.index.schemeStrategyDefault"),
  );

  // Results states
  const [historyCaseId, setHistoryCaseId] = useState<number | null>(null);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);

  // Image Lightbox preview url
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Keydown ESC to close Lightbox
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setPreviewUrl(null);
      }
    };
    if (previewUrl) {
      window.addEventListener("keydown", handleKeyDown, true);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [previewUrl]);

  const { data: executions = [], isLoading: isExecutionsLoading } =
    useTestCaseExecutions(
      historyCaseId || 0,
      !!historyCaseId && historyDrawerOpen,
    );

  const [searchKeyword, setSearchKeyword] = useState("");
  const [filterType, setFilterType] = useState<TestCaseType | "ALL">("ALL");
  const [filterPriority, setFilterPriority] = useState<
    TestCasePriority | "ALL"
  >("ALL");
  const [filterStatus, setFilterStatus] = useState<TestCaseStatus | "ALL">(
    "ALL",
  );
  const [showFilters, setShowFilters] = useState(false);

  // Batch Selection state
  const [selectedCaseIds, setSelectedCaseIds] = useState<number[]>([]);

  // Modal & Drawer control states
  const [caseFormOpen, setCaseFormOpen] = useState(false);
  const [selectedCaseForEdit, setSelectedCaseForEdit] = useState<
    TestCase | undefined
  >(undefined);

  const [caseDrawerOpen, setCaseDrawerOpen] = useState(false);
  const [selectedCaseForDrawer, setSelectedCaseForDrawer] = useState<
    TestCase | undefined
  >(undefined);

  const [execModalOpen, setExecModalOpen] = useState(false);
  const [selectedCaseForExec, setSelectedCaseForExec] = useState<
    TestCase | undefined
  >(undefined);

  const [planFormOpen, setPlanFormOpen] = useState(false);
  const [selectedPlanForEdit, setSelectedPlanForEdit] = useState<
    TestPlan | undefined
  >(undefined);

  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    message: "",
    action: () => {},
  });

  // 导出进行中（全量分页拉取耗时，期间禁用按钮防重复触发）
  const [isExporting, setIsExporting] = useState(false);

  // Queries
  const { data: casePage, isLoading: isCasesLoading } = useTestCases(
    {
      projectId: activeProjectId ? Number(activeProjectId) : undefined,
      keyword: searchKeyword.trim() || undefined,
      type: filterType === "ALL" ? undefined : filterType,
      priority: filterPriority === "ALL" ? undefined : filterPriority,
      status: filterStatus === "ALL" ? undefined : filterStatus,
      page: 1,
      pageSize: 100,
    },
    !!activeProjectId,
  );
  const testCases = useMemo(() => casePage?.list ?? [], [casePage?.list]);

  // Dynamic scheme grouping from test cases
  const schemes = useMemo(() => {
    const groups: Record<
      string,
      {
        moduleName: string;
        cases: TestCase[];
        types: Set<TestCaseType>;
        passed: number;
        failed: number;
        total: number;
        linkedBugsCount: number;
      }
    > = {};

    testCases.forEach((tc) => {
      const modName =
        tc.moduleName || t("views.test.index.uncategorizedModule");
      if (!groups[modName]) {
        groups[modName] = {
          moduleName: modName,
          cases: [],
          types: new Set<TestCaseType>(),
          passed: 0,
          failed: 0,
          total: 0,
          linkedBugsCount: 0,
        };
      }
      const g = groups[modName];
      g.cases.push(tc);
      g.types.add(tc.type);
      g.total++;
      if (tc.status === TestCaseStatus.PASSED) g.passed++;
      if (tc.status === TestCaseStatus.FAILED) g.failed++;
      g.linkedBugsCount += tc.linkedBugs?.length ?? 0;
    });

    return Object.values(groups).map((g) => {
      const passRate = g.total > 0 ? Math.round((g.passed / g.total) * 100) : 0;
      return {
        ...g,
        types: Array.from(g.types),
        passRate,
      };
    });
  }, [testCases, t]);

  const handleExportSchemeMarkdown = () => {
    if (schemes.length === 0) {
      toast.error(t("toast.test.noModulesForExport"));
      return;
    }

    const mdContent = `# ${t("views.test.index.headerTitle")}

## 1. ${t("views.test.index.coverageSummary")}
- **${t("views.test.index.envLabel", { env: schemeEnv.toUpperCase() })}**
- **${t("views.test.index.statCaseTotal")}**: ${testCases.length}
- **${t("views.test.index.schemeModules", { count: schemes.length })}**
- **${t("views.test.index.strategyConcurrency")}**: ${schemeConcurrency}
- **${t("views.test.index.strategyRetry")}**: ${schemeRetry ? t("views.test.index.retryEnabled") : t("views.test.index.retryDisabled")}
- **${t("views.test.index.strategyDescLabel")}**: ${schemeStrategyDesc}

## 2. ${t("views.test.index.schemeModules", { count: schemes.length })}
${schemes
  .map(
    (s) => `
### ${s.moduleName}
- **${t("views.test.index.statCaseTotal")}**: ${s.total}
- **${t("views.test.index.schemePassRate")}**: ${s.passRate}% (${t("views.test.index.statCasePassed")} ${s.passed} / ${t("views.test.index.statCaseFailed")} ${s.failed})
- **${t("views.test.index.schemeLinkedBug", { count: s.linkedBugsCount })}**
- **${t("views.test.index.colType")}**: ${s.types.join(", ")}
`,
  )
  .join("\n")}

---
*ProManage ${t("views.test.index.headerTitle")}*`;

    const blob = new Blob([mdContent], { type: "text/markdown;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `Test_Scheme_${activeProjectId}_${schemeEnv}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    // 下载触发后释放 Blob 引用，避免重复导出累积内存
    URL.revokeObjectURL(objectUrl);
    toast.success(t("toast.test.schemeExportSuccess"));
  };

  const { data: testPlans = [], isLoading: isPlansLoading } = useTestPlans(
    activeProjectId ? Number(activeProjectId) : 0,
    !!activeProjectId,
  );

  const { data: statistics } = useTestStatistics(
    activeProjectId ? Number(activeProjectId) : 0,
    !!activeProjectId,
  );

  const { data: bugPage } = useBugs(
    {
      projectId: activeProjectId ? Number(activeProjectId) : undefined,
      page: 1,
      pageSize: 1000,
    },
    !!activeProjectId,
  );

  // Mutations
  const deleteCaseMutation = useDeleteTestCase(Number(activeProjectId));
  const batchDeleteCaseMutation = useBatchDeleteTestCase(
    Number(activeProjectId),
  );
  const copyCaseMutation = useCopyTestCase(Number(activeProjectId));
  const batchCopyCaseMutation = useBatchCopyTestCase(Number(activeProjectId));
  const importCasesMutation = useImportTestCases(Number(activeProjectId));
  const deletePlanMutation = useDeleteTestPlan(Number(activeProjectId));

  // Table select operations
  const handleSelectCase = (id: number) => {
    setSelectedCaseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectAllCases = () => {
    if (selectedCaseIds.length === testCases.length) {
      setSelectedCaseIds([]);
    } else {
      setSelectedCaseIds(testCases.map((c) => c.id));
    }
  };

  // Import file handler
  const handleImportFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (!activeProjectId) {
        toast.error(t("toast.test.selectValidProject"));
        return;
      }
      await importCasesMutation.mutateAsync(file);
    } finally {
      // 失败也必须重置 input，否则重选同一文件不触发 change，导入卡死
      e.target.value = "";
    }
  };

  // Export handler
  const handleExportTestCases = async () => {
    // Generate a quick CSV client-side since backend blobs can be flaky on memory drivers
    if (testCases.length === 0) {
      toast.error(t("toast.test.noCasesForExport"));
      return;
    }
    if (isExporting) return;
    setIsExporting(true);
    try {
      // 循环拉取当前筛选条件下的全部分页，避免只导出首页 100 条造成静默不完整
      const { list: allCases, total } = await fetchAllTestCases({
        projectId: activeProjectId ? Number(activeProjectId) : undefined,
        keyword: searchKeyword.trim() || undefined,
        type: filterType === "ALL" ? undefined : filterType,
        priority: filterPriority === "ALL" ? undefined : filterPriority,
        status: filterStatus === "ALL" ? undefined : filterStatus,
      });

      const headers = [
        "ID",
        t("views.test.index.colTitle"),
        t("views.test.index.colDescription"),
        t("views.test.index.colType"),
        t("views.test.index.colPriority"),
        t("views.test.index.colStatus"),
        t("views.test.index.colPreconditions"),
        t("views.test.index.colTestData"),
      ];
      const rows = allCases.map((c) => [
        c.id,
        c.title,
        c.description || "",
        c.type,
        c.priority,
        c.status,
        c.preconditions || "",
        c.testData || "",
      ]);

      const csvContent =
        "data:text/csv;charset=utf-8,\ufeff" +
        [
          headers.join(","),
          ...rows.map((e) =>
            e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","),
          ),
        ].join("\n");

      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute(
        "download",
        `TestCase_Export_Project_${activeProjectId}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (allCases.length < total) {
        toast.warning(
          t("toast.test.exportTruncated", {
            exported: allCases.length,
            total,
          }),
        );
      } else {
        toast.success(t("toast.test.csvExportSuccess"));
      }
    } catch (error) {
      console.error("Export test cases failed:", error);
      toast.error(t("toast.test.exportFailed"));
    } finally {
      setIsExporting(false);
    }
  };

  // Row operations
  const handleExecute = (e: React.MouseEvent, tc: TestCase) => {
    e.stopPropagation();
    setSelectedCaseForExec(tc);
    setExecModalOpen(true);
  };

  const handleDetail = (tc: TestCase) => {
    setSelectedCaseForDrawer(tc);
    setCaseDrawerOpen(true);
  };

  const handleEditCase = (e: React.MouseEvent, tc: TestCase) => {
    e.stopPropagation();
    setSelectedCaseForEdit(tc);
    setCaseFormOpen(true);
  };

  const handleCopyCase = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    await copyCaseMutation.mutateAsync(id);
  };

  const handleDeleteCase = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setConfirmState({
      open: true,
      message: t("views.test.index.confirmDeleteCase"),
      action: () => {
        void deleteCaseMutation.mutateAsync(id);
      },
      variant: "danger",
    });
  };

  const handleBatchCopy = async () => {
    if (selectedCaseIds.length === 0) return;
    await batchCopyCaseMutation.mutateAsync(selectedCaseIds);
    setSelectedCaseIds([]);
  };

  const handleBatchDelete = () => {
    if (selectedCaseIds.length === 0) return;
    setConfirmState({
      open: true,
      message: t("views.test.index.confirmBatchDeleteCase", {
        count: selectedCaseIds.length,
      }),
      action: () => {
        batchDeleteCaseMutation
          .mutateAsync(selectedCaseIds)
          .then(() => setSelectedCaseIds([]));
      },
      variant: "danger",
    });
  };

  // Plan operations
  const handleEditPlan = (e: React.MouseEvent, plan: TestPlan) => {
    e.stopPropagation();
    setSelectedPlanForEdit(plan);
    setPlanFormOpen(true);
  };

  const handleDeletePlan = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setConfirmState({
      open: true,
      message: t("views.test.index.confirmDeletePlan"),
      action: () => {
        void deletePlanMutation.mutateAsync(id);
      },
      variant: "danger",
    });
  };

  // Statistics calculation fallbacks
  const statsSummary = useMemo(() => {
    const baseStats = statistics;

    const bugs = bugPage?.list ?? [];
    const bugTotal = bugs.length;
    const bugOpen = bugs.filter((b) => b.status === BugStatus.OPEN).length;
    const bugInProgress = bugs.filter(
      (b) => b.status === BugStatus.IN_PROGRESS,
    ).length;
    const bugResolved = bugs.filter(
      (b) => b.status === BugStatus.RESOLVED,
    ).length;
    const bugClosed = bugs.filter((b) => b.status === BugStatus.CLOSED).length;
    const bugReopened = bugs.filter(
      (b) => b.status === BugStatus.REOPENED,
    ).length;

    if (baseStats) {
      const rawPassRate = baseStats.testCaseStats?.passRate ?? 0;
      const calibratedPassRate = Math.min(100, rawPassRate);

      let updatedStats = {
        ...baseStats,
        testCaseStats: baseStats.testCaseStats
          ? {
              ...baseStats.testCaseStats,
              passRate: calibratedPassRate,
            }
          : undefined,
      };

      if (updatedStats.bugStats?.total === 0 && bugTotal > 0) {
        updatedStats = {
          ...updatedStats,
          bugStats: {
            ...updatedStats.bugStats,
            total: bugTotal,
            open: bugOpen,
            inProgress: bugInProgress,
            resolved: bugResolved,
            closed: bugClosed,
            reopened: bugReopened,
          },
        };
      }
      return updatedStats;
    }

    // Client-side fallback computation with deduplication
    const seen = new Set<number>();
    const uniqueCases = testCases.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
    const total = uniqueCases.length;
    const passed = uniqueCases.filter(
      (c) => c.status === TestCaseStatus.PASSED,
    ).length;
    const failed = uniqueCases.filter(
      (c) => c.status === TestCaseStatus.FAILED,
    ).length;
    const blocked = uniqueCases.filter(
      (c) => c.status === TestCaseStatus.BLOCKED,
    ).length;
    const skipped = uniqueCases.filter(
      (c) => c.status === TestCaseStatus.SKIPPED,
    ).length;
    const passRate =
      total > 0 ? Math.min(100, Math.round((passed / total) * 100)) : 0;

    return {
      testCaseStats: {
        total,
        draft: 0,
        ready: total,
        passed,
        failed,
        blocked,
        skipped,
        passRate,
      },
      bugStats: {
        total: bugTotal,
        open: bugOpen,
        inProgress: bugInProgress,
        resolved: bugResolved,
        closed: bugClosed,
        reopened: bugReopened,
        byPriority: { critical: 0, high: 0, medium: 0, low: 0 },
        bySeverity: { blocker: 0, critical: 0, major: 0, minor: 0, trivial: 0 },
      },
      executionStats: {
        totalExecutions: 0,
        recentExecutions: [],
        passRate: 0,
        avgDuration: 0,
      },
      testPlanStats: {
        total: testPlans.length,
        planning: 0,
        inProgress: testPlans.length,
        completed: 0,
        cancelled: 0,
      },
    };
  }, [statistics, testCases, testPlans, bugPage]);

  return (
    <div className="space-y-6">
      {/* Top Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
            {t("views.test.index.headerTitle")}
            <span className="text-xs font-normal text-indigo-400 bg-indigo-950/40 border border-indigo-900/60 px-2 py-0.5 rounded-full">
              Test Center
            </span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {t("views.test.index.headerSubtitle")}
          </p>
        </div>

        {/* Project Selector dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-400 font-semibold whitespace-nowrap">
            {t("views.test.index.currentProject")}
          </span>
          <select
            value={selectedProjectId}
            onChange={(e) =>
              setSelectedProjectId(e.target.value ? Number(e.target.value) : "")
            }
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-1.5 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
          >
            {projects.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-zinc-400 font-semibold">
              {t("views.test.index.statCaseTotal")}
            </span>
            <h3 className="text-2xl font-bold text-zinc-100">
              {statsSummary.testCaseStats.total}
            </h3>
            <div className="text-[10px] text-zinc-400">
              {t("views.test.index.statCasePassed")}{" "}
              {statsSummary.testCaseStats.passed} |{" "}
              {t("views.test.index.statCaseFailed")}{" "}
              {statsSummary.testCaseStats.failed}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-indigo-950/40 border border-indigo-900/30 text-indigo-400">
            <FileText className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-zinc-400 font-semibold">
              {t("views.test.index.statPassRate")}
            </span>
            <h3 className="text-2xl font-bold text-emerald-400">
              {statsSummary.testCaseStats.passRate}%
            </h3>
            <div className="w-24 bg-zinc-850 h-1.5 rounded-full overflow-hidden mt-1.5">
              <div
                className="bg-emerald-500 h-full rounded-full"
                style={{ width: `${statsSummary.testCaseStats.passRate}%` }}
              />
            </div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-900/30 text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-zinc-400 font-semibold">
              {t("views.test.index.statBugTotal")}
            </span>
            <h3 className="text-2xl font-bold text-rose-400">
              {statsSummary.bugStats.total}
            </h3>
            <div className="text-[10px] text-zinc-400">
              {t("views.test.index.statBugActive")}{" "}
              {statsSummary.bugStats.open + statsSummary.bugStats.inProgress} |{" "}
              {t("views.test.index.statBugResolved")}{" "}
              {statsSummary.bugStats.resolved}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/30 text-rose-400">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-zinc-400 font-semibold">
              {t("views.test.index.statPlanRate")}
            </span>
            <h3 className="text-2xl font-bold text-zinc-100">
              {statsSummary.testPlanStats.total}{" "}
              <span className="text-xs text-zinc-400 font-normal">
                {t("views.test.index.statPlanUnit")}
              </span>
            </h3>
            <div className="text-[10px] text-zinc-400">
              {t("views.test.index.statPlanCompleted")}{" "}
              {statsSummary.testPlanStats.completed} |{" "}
              {t("views.test.index.statPlanInProgress")}{" "}
              {statsSummary.testPlanStats.inProgress}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-indigo-950/40 border border-indigo-900/30 text-indigo-400">
            <Settings2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-zinc-800">
        <button
          onClick={() => setActiveTab("schemes")}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === "schemes"
              ? "border-indigo-500 text-indigo-400"
              : "border-transparent text-zinc-400 hover:text-zinc-300"
          }`}
        >
          {t("views.test.index.tabSchemes")}
        </button>
        <button
          onClick={() => setActiveTab("plans")}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === "plans"
              ? "border-indigo-500 text-indigo-400"
              : "border-transparent text-zinc-400 hover:text-zinc-300"
          }`}
        >
          {t("views.test.index.tabPlans")}
        </button>
        <button
          onClick={() => setActiveTab("cases")}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === "cases"
              ? "border-indigo-500 text-indigo-400"
              : "border-transparent text-zinc-400 hover:text-zinc-300"
          }`}
        >
          {t("views.test.index.tabCases")}
        </button>
        <button
          onClick={() => setActiveTab("results")}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === "results"
              ? "border-indigo-500 text-indigo-400"
              : "border-transparent text-zinc-400 hover:text-zinc-300"
          }`}
        >
          {t("views.test.index.tabResults")}
        </button>
        <button
          onClick={() => setActiveTab("bugs")}
          className={`py-3 px-6 font-semibold text-sm border-b-2 transition-all outline-none ${
            activeTab === "bugs"
              ? "border-indigo-500 text-indigo-400"
              : "border-transparent text-zinc-400 hover:text-zinc-300"
          }`}
        >
          {t("views.test.index.tabBugs")}
        </button>
      </div>

      {/* ── Tab Content ── */}

      {activeTab === "cases" && (
        <div className="space-y-4">
          {/* Controls toolbar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Search and Filters */}
            <div className="flex items-center gap-3 flex-1 max-w-lg">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                <Input
                  placeholder={t("views.test.index.searchPlaceholder")}
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm pl-9"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowFilters(!showFilters)}
                className={`border-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-lg ${
                  showFilters ? "bg-zinc-800" : ""
                }`}
              >
                <Filter className="w-4 h-4" />
              </Button>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Batch Actions */}
              {selectedCaseIds.length > 0 && (
                <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-lg text-xs animate-in fade-in duration-200">
                  <span className="text-zinc-400">
                    {t("views.test.index.selectedCount", {
                      count: selectedCaseIds.length,
                    })}
                  </span>
                  <Can
                    permission="testcase:create"
                    fallback={
                      <span className="text-zinc-400">
                        {t("views.test.index.noPermission")}
                      </span>
                    }
                  >
                    <button
                      onClick={handleBatchCopy}
                      className="text-indigo-400 hover:text-indigo-300 font-semibold"
                    >
                      {t("views.test.index.batchCopy")}
                    </button>
                  </Can>
                  <span className="text-zinc-700">|</span>
                  <Can
                    permission="testcase:delete"
                    fallback={
                      <span className="text-zinc-400">
                        {t("views.test.index.noPermission")}
                      </span>
                    }
                  >
                    <button
                      onClick={handleBatchDelete}
                      className="text-rose-400 hover:text-rose-300 font-semibold"
                    >
                      {t("views.test.index.batchDelete")}
                    </button>
                  </Can>
                </div>
              )}

              {/* Import Upload Input */}
              <div className="relative">
                <Input
                  type="file"
                  id="csv-import"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleImportFileChange}
                  className="hidden"
                />
                <Can permission="testcase:create" fallback={null}>
                  <Button
                    variant="outline"
                    onClick={() =>
                      document.getElementById("csv-import")?.click()
                    }
                    className="bg-zinc-900/40 hover:bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-300 text-sm flex items-center gap-1.5 rounded-lg"
                  >
                    <Upload className="w-4 h-4" />
                    {t("views.test.index.importCases")}
                  </Button>
                </Can>
              </div>

              <Button
                variant="outline"
                onClick={handleExportTestCases}
                disabled={isExporting}
                className="bg-zinc-900/40 hover:bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-300 text-sm flex items-center gap-1.5 rounded-lg"
              >
                <Download className="w-4 h-4" />
                {t("views.test.index.exportCases")}
              </Button>

              <Can permission="testcase:create" fallback={null}>
                <Button
                  onClick={() => {
                    setSelectedCaseForEdit(undefined);
                    setCaseFormOpen(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 text-sm flex items-center gap-1 rounded-lg"
                >
                  <Plus className="w-4 h-4" />
                  {t("views.test.index.newCase")}
                </Button>
              </Can>
            </div>
          </div>

          {/* Advanced Filters Panel */}
          {showFilters && (
            <div className="bg-zinc-900/35 border border-zinc-800/80 p-4 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4 animate-in slide-in-from-top-2 duration-200">
              <div>
                <Label className="text-xs text-zinc-400">
                  {t("views.test.index.filterType")}
                </Label>
                <select
                  value={filterType}
                  onChange={(e) =>
                    setFilterType(FILTER_TYPE_MAP[e.target.value] ?? "ALL")
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 outline-none"
                >
                  <option value="ALL">
                    {t("views.test.index.filterAllTypes")}
                  </option>
                  <option value={TestCaseType.FUNCTIONAL}>
                    {t("views.test.index.typeFunctional")}
                  </option>
                  <option value={TestCaseType.UI}>
                    {t("views.test.index.typeUi")}
                  </option>
                  <option value={TestCaseType.PERFORMANCE}>
                    {t("views.test.index.typePerformance")}
                  </option>
                  <option value={TestCaseType.SECURITY}>
                    {t("views.test.index.typeSecurity")}
                  </option>
                </select>
              </div>

              <div>
                <Label className="text-xs text-zinc-400">
                  {t("views.test.index.filterPriority")}
                </Label>
                <select
                  value={filterPriority}
                  onChange={(e) =>
                    setFilterPriority(
                      FILTER_PRIORITY_MAP[e.target.value] ?? "ALL",
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 outline-none"
                >
                  <option value="ALL">
                    {t("views.test.index.filterAllPriorities")}
                  </option>
                  <option value={TestCasePriority.LOW}>
                    {t("views.test.index.priorityLow")}
                  </option>
                  <option value={TestCasePriority.MEDIUM}>
                    {t("views.test.index.priorityMedium")}
                  </option>
                  <option value={TestCasePriority.HIGH}>
                    {t("views.test.index.priorityHigh")}
                  </option>
                  <option value={TestCasePriority.URGENT}>
                    {t("views.test.index.priorityUrgent")}
                  </option>
                </select>
              </div>

              <div>
                <Label className="text-xs text-zinc-400">
                  {t("views.test.index.filterStatus")}
                </Label>
                <select
                  value={filterStatus}
                  onChange={(e) =>
                    setFilterStatus(FILTER_STATUS_MAP[e.target.value] ?? "ALL")
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 outline-none"
                >
                  <option value="ALL">
                    {t("views.test.index.filterAllStatus")}
                  </option>
                  <option value={TestCaseStatus.DRAFT}>
                    {t("views.test.index.statusDraft")}
                  </option>
                  <option value={TestCaseStatus.READY}>
                    {t("views.test.index.statusReady")}
                  </option>
                  <option value={TestCaseStatus.PASSED}>
                    {t("views.test.index.statusPassed")}
                  </option>
                  <option value={TestCaseStatus.FAILED}>
                    {t("views.test.index.statusFailed")}
                  </option>
                  <option value={TestCaseStatus.BLOCKED}>
                    {t("views.test.index.statusBlocked")}
                  </option>
                </select>
              </div>
            </div>
          )}

          {/* Test Case Table List */}
          <div className="bg-zinc-900/20 border border-zinc-850 rounded-xl overflow-hidden shadow-xl">
            {isCasesLoading ? (
              <p className="text-center text-zinc-400 text-sm py-12">
                {t("views.test.index.loadingCases")}
              </p>
            ) : testCases.length === 0 ? (
              <div className="text-center py-16 text-zinc-400">
                <FileText className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
                <p className="text-sm">{t("views.test.index.emptyCases")}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-850 bg-zinc-900/40 text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                      <th className="py-4 px-4 w-12 text-center">
                        <input
                          type="checkbox"
                          checked={selectedCaseIds.length === testCases.length}
                          onChange={handleSelectAllCases}
                          className="w-4 h-4 accent-indigo-600 rounded bg-zinc-950 border-zinc-800 text-indigo-600"
                        />
                      </th>
                      <th className="py-4 px-3 w-16">ID</th>
                      <th className="py-4 px-3">
                        {t("views.test.index.colTitle")}
                      </th>
                      <th className="py-4 px-3 w-32">
                        {t("views.test.index.colPriority")}
                      </th>
                      <th className="py-4 px-3 w-32">
                        {t("views.test.index.colStatus")}
                      </th>
                      <th className="py-4 px-3 w-28">
                        {t("views.test.index.colType")}
                      </th>
                      <th className="py-4 px-3 w-40">
                        {t("views.test.index.colAssignee")}
                      </th>
                      <th className="py-4 px-4 w-44 text-right">
                        {t("views.test.index.colAction")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-sm text-zinc-300">
                    {testCases.map((tc) => {
                      const isSelected = selectedCaseIds.includes(tc.id);
                      return (
                        <tr
                          key={tc.id}
                          onClick={() => handleDetail(tc)}
                          className={`hover:bg-zinc-900/30 cursor-pointer transition-colors duration-150 ${
                            isSelected ? "bg-indigo-950/5" : ""
                          }`}
                        >
                          <td
                            className="py-3.5 px-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleSelectCase(tc.id)}
                              className="w-4 h-4 accent-indigo-600 rounded bg-zinc-950 border-zinc-800 text-indigo-600"
                            />
                          </td>
                          <td className="py-3.5 px-3 font-mono text-xs text-zinc-400">
                            #{tc.id}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-zinc-200">
                            <div>
                              <span>{tc.title}</span>
                              {tc.moduleName && (
                                <span className="ml-2 inline-block text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-850 font-normal">
                                  {tc.moduleName}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                                tc.priority === TestCasePriority.URGENT
                                  ? "text-red-400 bg-red-950/30"
                                  : tc.priority === TestCasePriority.HIGH
                                    ? "text-orange-400 bg-orange-950/30"
                                    : tc.priority === TestCasePriority.MEDIUM
                                      ? "text-blue-400 bg-blue-950/30"
                                      : "text-zinc-400 bg-zinc-800"
                              }`}
                            >
                              {tc.priority}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                                tc.status === TestCaseStatus.PASSED
                                  ? "text-emerald-400 bg-emerald-950/30"
                                  : tc.status === TestCaseStatus.FAILED
                                    ? "text-rose-400 bg-rose-950/30"
                                    : tc.status === TestCaseStatus.BLOCKED
                                      ? "text-amber-400 bg-amber-950/30"
                                      : "text-zinc-400 bg-zinc-800"
                              }`}
                            >
                              {tc.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-zinc-400 text-xs">
                            {tc.type}
                          </td>
                          <td className="py-3.5 px-3 text-zinc-400">
                            {tc.assignee?.name ?? "-"}
                          </td>
                          <td
                            className="py-3.5 px-4 text-right space-x-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Can permission="testcase:execute" fallback={null}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleExecute(e, tc)}
                                className="h-8 px-2.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/30 rounded-md text-xs"
                              >
                                <Play className="w-3.5 h-3.5 mr-0.5 fill-indigo-400/20" />
                                {t("views.test.index.actionExecute")}
                              </Button>
                            </Can>
                            <Can permission="testcase:update" fallback={null}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleEditCase(e, tc)}
                                className="h-8 px-2.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-md text-xs"
                              >
                                {t("views.test.index.actionEdit")}
                              </Button>
                            </Can>
                            <Can permission="testcase:create" fallback={null}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleCopyCase(e, tc.id)}
                                className="h-8 w-8 p-0 text-zinc-400 hover:text-zinc-300 rounded-md flex items-center justify-center"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </Button>
                            </Can>
                            <Can permission="testcase:delete" fallback={null}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleDeleteCase(e, tc.id)}
                                className="h-8 w-8 p-0 text-zinc-400 hover:text-rose-400 rounded-md flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </Can>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "plans" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-zinc-200">
              {t("views.test.index.plansTitle", { count: testPlans.length })}
            </h3>
            <Button
              onClick={() => {
                setSelectedPlanForEdit(undefined);
                setPlanFormOpen(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 text-sm flex items-center gap-1 rounded-lg"
            >
              <Plus className="w-4 h-4" />
              {t("views.test.index.createPlan")}
            </Button>
          </div>

          {isPlansLoading ? (
            <p className="text-center text-zinc-400 text-sm py-12">
              {t("views.test.index.loadingPlans")}
            </p>
          ) : testPlans.length === 0 ? (
            <div className="text-center py-16 text-zinc-400 border border-dashed border-zinc-800 rounded-xl bg-zinc-950/20">
              <Calendar className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
              <p className="text-sm">{t("views.test.index.emptyPlans")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 hover:border-zinc-700/80 rounded-xl p-5 shadow-xl transition-all duration-200 relative group flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-zinc-200 text-base leading-snug group-hover:text-white transition-colors">
                          {plan.name}
                        </h4>
                        <span
                          className={`inline-block text-[10px] font-semibold mt-1.5 px-2 py-0.5 rounded border ${
                            plan.status === "completed"
                              ? "text-emerald-400 bg-emerald-950/30 border-emerald-900/50"
                              : plan.status === "in_progress"
                                ? "text-indigo-400 bg-indigo-950/30 border-indigo-900/50"
                                : "text-zinc-400 bg-zinc-800/30 border-zinc-700/50"
                          }`}
                        >
                          {plan.status === "completed"
                            ? t("views.test.index.planStatusCompleted")
                            : plan.status === "in_progress"
                              ? t("views.test.index.planStatusInProgress")
                              : plan.status === "cancelled"
                                ? t("views.test.index.planStatusCancelled")
                                : t("views.test.index.planStatusPlanning")}
                        </span>
                      </div>

                      {/* Plan edit/delete actions */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleEditPlan(e, plan)}
                          className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDeletePlan(e, plan.id)}
                          className="p-1.5 text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-zinc-400 text-xs leading-relaxed line-clamp-2">
                      {plan.description || t("views.test.index.planNoDesc")}
                    </p>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-zinc-400 font-semibold">
                        <span>{t("views.test.index.planExecProgress")}</span>
                        <span className="text-indigo-400">
                          {plan.progress}%
                        </span>
                      </div>
                      <div className="w-full bg-zinc-850 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                          style={{ width: `${plan.progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Results details */}
                    <div className="grid grid-cols-4 gap-2 pt-2 text-center text-[10px] font-semibold">
                      <div className="bg-emerald-950/25 border border-emerald-900/40 p-1.5 rounded-lg text-emerald-300">
                        <div>{plan.passedCount}</div>
                        <div className="text-zinc-400 scale-90">
                          {t("views.test.index.planPassed")}
                        </div>
                      </div>
                      <div className="bg-rose-950/25 border border-rose-900/40 p-1.5 rounded-lg text-rose-300">
                        <div>{plan.failedCount}</div>
                        <div className="text-zinc-400 scale-90">
                          {t("views.test.index.planFailed")}
                        </div>
                      </div>
                      <div className="bg-amber-950/25 border border-amber-900/40 p-1.5 rounded-lg text-amber-300">
                        <div>{plan.blockedCount}</div>
                        <div className="text-zinc-400 scale-90">
                          {t("views.test.index.planBlocked")}
                        </div>
                      </div>
                      <div className="bg-zinc-900/40 border border-zinc-850 p-1.5 rounded-lg text-zinc-400">
                        <div>{plan.testCaseCount}</div>
                        <div className="text-zinc-400 scale-90">
                          {t("views.test.index.planCaseCount")}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Plan Footer Metadata */}
                  <div className="border-t border-zinc-850/60 pt-4 mt-4 flex items-center justify-between text-xs text-zinc-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {t("views.test.index.planDateRange", {
                        start: plan.startDate.substring(5, 10),
                        end: plan.endDate.substring(5, 10),
                      })}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {t("views.test.index.planMembers", {
                        count: plan.members?.length ?? 0,
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── New Tabs Content ── */}

      {/* 测试方案 (Test Schemes) Tab */}
      {activeTab === "schemes" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-850 pb-4">
            <div>
              <h3 className="text-lg font-bold text-zinc-200 flex items-center gap-2">
                {t("views.test.index.schemesTitle")}
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                {t("views.test.index.schemesSubtitle")}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={schemeEnv}
                onChange={(e) => {
                  const val = e.target.value;
                  if (
                    val === "testing" ||
                    val === "staging" ||
                    val === "uat" ||
                    val === "prod"
                  ) {
                    setSchemeEnv(val);
                  }
                }}
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
              >
                <option value="testing">
                  {t("views.test.index.envTesting")}
                </option>
                <option value="staging">
                  {t("views.test.index.envStaging")}
                </option>
                <option value="uat">{t("views.test.index.envUat")}</option>
                <option value="prod">{t("views.test.index.envProd")}</option>
              </select>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportSchemeMarkdown}
                className="bg-zinc-900/40 hover:bg-zinc-900 border-zinc-800 text-zinc-300 text-xs flex items-center gap-1.5 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                {t("views.test.index.exportSchemeMd")}
              </Button>
            </div>
          </div>

          {schemes.length === 0 ? (
            <div className="text-center py-16 text-zinc-400 border border-dashed border-zinc-800 rounded-xl bg-zinc-950/20">
              <Layers className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
              <p className="text-sm">{t("views.test.index.emptySchemes")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Modules List */}
              <div className="lg:col-span-2 space-y-4">
                <h4 className="text-sm font-semibold text-zinc-400">
                  {t("views.test.index.schemeModules", {
                    count: schemes.length,
                  })}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {schemes.map((scheme, idx) => (
                    <div
                      key={idx}
                      className="bg-zinc-900/30 backdrop-blur-md border border-zinc-800/60 rounded-xl p-5 shadow-xl flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                          <h5 className="font-bold text-zinc-200 text-base">
                            {scheme.moduleName}
                          </h5>
                          <span className="text-xs text-zinc-400 bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-750 font-normal">
                            {t("views.test.index.schemeCaseCount", {
                              count: scheme.total,
                            })}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {scheme.types.map((t, tid) => (
                            <span
                              key={tid}
                              className="text-[10px] bg-indigo-950/40 text-indigo-400 border border-indigo-900/60 px-1.5 py-0.2 rounded font-normal"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px] text-zinc-400 font-semibold">
                          <span>{t("views.test.index.schemePassRate")}</span>
                          <span className="text-emerald-400">
                            {scheme.passRate}%
                          </span>
                        </div>
                        <div className="w-full bg-zinc-850 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                            style={{ width: `${scheme.passRate}%` }}
                          />
                        </div>
                      </div>

                      <div className="border-t border-zinc-850/60 pt-3 mt-1 flex items-center justify-between text-xs text-zinc-400">
                        <span className="flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 text-zinc-650" />
                          {t("views.test.index.schemeLinkedBug", {
                            count: scheme.linkedBugsCount,
                          })}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {t("views.test.index.schemeStrategyAuto")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Settings Panel */}
              <div className="bg-zinc-900/20 border border-zinc-800 rounded-xl p-5 space-y-5">
                <h4 className="text-sm font-bold text-zinc-200 flex items-center gap-1.5">
                  <Settings2 className="w-4 h-4 text-indigo-400" />
                  {t("views.test.index.strategyConfigTitle")}
                </h4>

                <div className="space-y-4 text-xs">
                  <div className="space-y-2">
                    <Label className="text-zinc-400">
                      {t("views.test.index.strategyConcurrency")}
                    </Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={schemeConcurrency}
                        onChange={(e) =>
                          setSchemeConcurrency(Number(e.target.value))
                        }
                        className="w-full h-1 bg-zinc-850 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                      <span className="text-zinc-200 font-mono w-4 text-right">
                        {schemeConcurrency}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between py-2 border-y border-zinc-850">
                    <Label
                      className="text-zinc-400 cursor-pointer"
                      htmlFor="retry-toggle"
                    >
                      {t("views.test.index.strategyRetry")}
                    </Label>
                    <input
                      id="retry-toggle"
                      type="checkbox"
                      checked={schemeRetry}
                      onChange={(e) => setSchemeRetry(e.target.checked)}
                      className="w-4 h-4 accent-indigo-600 rounded bg-zinc-950 border-zinc-850 text-indigo-600"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-zinc-400">
                      {t("views.test.index.strategyDescLabel")}
                    </Label>
                    <textarea
                      value={schemeStrategyDesc}
                      onChange={(e) => setSchemeStrategyDesc(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none h-24 resize-none leading-relaxed"
                    />
                  </div>

                  <div className="bg-zinc-900/60 rounded-lg p-3.5 border border-zinc-850 space-y-2">
                    <div className="flex items-center gap-1.5 text-zinc-300 font-semibold">
                      <Info className="w-3.5 h-3.5 text-indigo-400" />
                      {t("views.test.index.coverageSummary")}
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      {t("views.test.index.coverageSummaryText", {
                        env: schemeEnv.toUpperCase(),
                        modules: schemes.length,
                        cases: testCases.length,
                        concurrency: schemeConcurrency,
                        retry: schemeRetry
                          ? t("views.test.index.retryEnabled")
                          : t("views.test.index.retryDisabled"),
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 测试结果 (Test Results) Tab */}
      {activeTab === "results" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-850 pb-4">
            <div>
              <h3 className="text-lg font-bold text-zinc-200">
                {t("views.test.index.resultsTitle")}
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                {t("views.test.index.resultsSubtitle")}
              </p>
            </div>
          </div>

          <div className="bg-zinc-900/20 border border-zinc-850 rounded-xl overflow-hidden shadow-xl">
            {isCasesLoading ? (
              <p className="text-center text-zinc-400 text-sm py-12">
                {t("views.test.index.loadingResults")}
              </p>
            ) : testCases.length === 0 ? (
              <div className="text-center py-16 text-zinc-400">
                <Activity className="w-10 h-10 mx-auto mb-3 text-zinc-700" />
                <p className="text-sm">{t("views.test.index.emptyResults")}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-850 bg-zinc-900/40 text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                      <th className="py-4 px-4 w-16 text-center">ID</th>
                      <th className="py-4 px-3">
                        {t("views.test.index.colTitle")}
                      </th>
                      <th className="py-4 px-3 w-36">
                        {t("views.test.index.colModule")}
                      </th>
                      <th className="py-4 px-3 w-28 text-center">
                        {t("views.test.index.colExecCount")}
                      </th>
                      <th className="py-4 px-3 w-24 text-center text-emerald-400">
                        {t("views.test.index.colPassedCount")}
                      </th>
                      <th className="py-4 px-3 w-24 text-center text-rose-400">
                        {t("views.test.index.colFailedCount")}
                      </th>
                      <th className="py-4 px-3 w-32 text-center">
                        {t("views.test.index.colLatestStatus")}
                      </th>
                      <th className="py-4 px-3 w-44">
                        {t("views.test.index.colLastExecTime")}
                      </th>
                      <th className="py-4 px-4 w-44 text-right">
                        {t("views.test.index.colAction")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-sm text-zinc-300">
                    {testCases.map((tc) => (
                      <tr
                        key={tc.id}
                        className="hover:bg-zinc-900/30 transition-colors duration-150"
                      >
                        <td className="py-3.5 px-4 text-center font-mono text-xs text-zinc-400">
                          #{tc.id}
                        </td>
                        <td className="py-3.5 px-3 font-bold text-zinc-200">
                          {tc.title}
                        </td>
                        <td className="py-3.5 px-3 text-xs text-zinc-400">
                          {tc.moduleName || "-"}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono text-zinc-300">
                          {tc.executionCount || 0}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono text-emerald-400/90">
                          {tc.passedCount || 0}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono text-rose-400/90">
                          {tc.failedCount || 0}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${
                              tc.status === TestCaseStatus.PASSED
                                ? "text-emerald-400 bg-emerald-950/30"
                                : tc.status === TestCaseStatus.FAILED
                                  ? "text-rose-400 bg-rose-950/30"
                                  : tc.status === TestCaseStatus.BLOCKED
                                    ? "text-amber-400 bg-amber-950/30"
                                    : tc.status === TestCaseStatus.SKIPPED
                                      ? "text-zinc-400 bg-zinc-800"
                                      : "text-zinc-400 bg-zinc-900 border border-zinc-850"
                            }`}
                          >
                            {tc.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-zinc-400 font-mono">
                          {tc.lastExecutionTime
                            ? new Date(tc.lastExecutionTime).toLocaleString()
                            : "-"}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right space-x-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={(e) => handleExecute(e, tc)}
                            className="h-8 px-2.5 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/30 rounded-md text-xs"
                          >
                            <Play className="w-3.5 h-3.5 mr-0.5 fill-indigo-400/20" />
                            {t("views.test.index.quickExecute")}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setHistoryCaseId(tc.id);
                              setHistoryDrawerOpen(true);
                            }}
                            className="h-8 px-2.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-md text-xs"
                          >
                            <Clock className="w-3.5 h-3.5 mr-0.5" />
                            {t("views.test.index.execHistory")}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 缺陷看板 (Bugs Kanban) Tab */}
      {activeTab === "bugs" && (
        <div className="animate-in fade-in duration-200">
          <BugList projectId={Number(activeProjectId)} showHeader={false} />
        </div>
      )}

      {/* ── Supporting Modals and Drawers ── */}

      {/* Case Create / Edit Modal */}
      {activeProjectId && (
        <TestCaseFormModal
          open={caseFormOpen}
          onClose={() => setCaseFormOpen(false)}
          projectId={Number(activeProjectId)}
          testCase={selectedCaseForEdit}
        />
      )}

      {/* Case Details Drawer */}
      {activeProjectId && selectedCaseForDrawer && (
        <TestCaseDetailDrawer
          open={caseDrawerOpen}
          onClose={() => {
            setCaseDrawerOpen(false);
            setSelectedCaseForDrawer(undefined);
          }}
          projectId={Number(activeProjectId)}
          testCase={selectedCaseForDrawer}
        />
      )}

      {/* Case Execution Modal */}
      {activeProjectId && selectedCaseForExec && (
        <TestExecutionModal
          open={execModalOpen}
          onClose={() => {
            setExecModalOpen(false);
            setSelectedCaseForExec(undefined);
          }}
          projectId={Number(activeProjectId)}
          testCase={selectedCaseForExec}
        />
      )}

      {/* Plan Create / Edit Modal */}
      {activeProjectId && (
        <TestPlanFormModal
          open={planFormOpen}
          onClose={() => setPlanFormOpen(false)}
          projectId={Number(activeProjectId)}
          testPlan={selectedPlanForEdit}
        />
      )}

      {/* Test Execution History Drawer */}
      {historyDrawerOpen && historyCaseId && (
        <div className="fixed inset-y-0 right-0 w-full md:w-[500px] bg-zinc-950 border-l border-zinc-800 shadow-2xl z-50 flex flex-col animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="p-6 border-b border-zinc-850 flex items-center justify-between bg-zinc-900/40">
            <div>
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-400" />
                {t("views.test.index.historyTitle", { id: historyCaseId })}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {t("views.test.index.historySubtitle")}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setHistoryDrawerOpen(false);
                setHistoryCaseId(null);
              }}
              className="text-zinc-400 hover:text-zinc-200"
            >
              {t("views.test.index.close")}
            </Button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {isExecutionsLoading ? (
              <p className="text-center text-zinc-400 text-sm py-12">
                {t("views.test.index.loadingHistory")}
              </p>
            ) : executions.length === 0 ? (
              <div className="text-center py-16 text-zinc-400">
                <Activity className="w-8 h-8 mx-auto mb-3 text-zinc-700" />
                <p className="text-xs">{t("views.test.index.emptyHistory")}</p>
              </div>
            ) : (
              <div className="relative border-l border-zinc-850 ml-3.5 pl-6 space-y-6">
                {executions.map((exec) => (
                  <div key={exec.id} className="relative group">
                    {/* Circle badge on timeline */}
                    <div
                      className={`absolute -left-[31px] top-1 w-5 h-5 rounded-full border-2 bg-zinc-950 flex items-center justify-center text-[10px] font-bold ${
                        exec.status === "PASSED"
                          ? "border-emerald-500 text-emerald-400"
                          : exec.status === "FAILED"
                            ? "border-rose-500 text-rose-400"
                            : exec.status === "BLOCKED"
                              ? "border-amber-500 text-amber-400"
                              : "border-zinc-500 text-zinc-400"
                      }`}
                    >
                      {exec.status[0]}
                    </div>

                    <div className="bg-zinc-900/40 border border-zinc-850 rounded-xl p-4 space-y-3 hover:border-zinc-800 transition-colors">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-zinc-300 flex items-center gap-1">
                          {t("views.test.index.executor", {
                            name:
                              exec.executor?.name ||
                              t("views.test.index.executorUnknown"),
                          })}
                        </span>
                        <span className="text-zinc-400 font-mono">
                          {new Date(exec.executedAt).toLocaleString()}
                        </span>
                      </div>

                      {exec.environment && (
                        <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                          <span className="bg-zinc-800/80 px-1.5 py-0.5 rounded border border-zinc-750">
                            {t("views.test.index.envLabel", {
                              env: exec.environment,
                            })}
                          </span>
                          {exec.duration !== undefined && (
                            <span className="bg-zinc-800/80 px-1.5 py-0.5 rounded border border-zinc-750">
                              {t("views.test.index.durationLabel", {
                                duration: exec.duration,
                              })}
                            </span>
                          )}
                        </div>
                      )}

                      {exec.notes && (
                        <p className="text-xs text-zinc-400 bg-zinc-950/40 p-2.5 rounded-lg border border-zinc-850 leading-relaxed">
                          <span className="font-semibold text-zinc-400 mr-1">
                            {t("views.test.index.execNotesLabel")}
                          </span>
                          {exec.notes}
                        </p>
                      )}

                      {/* Inline Thumbnails (Option A) */}
                      {exec.attachments && exec.attachments.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                            {t("views.test.index.screenshots")}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {exec.attachments.map((att) => (
                              <div
                                key={att.id}
                                className="relative w-16 h-12 bg-zinc-950 border border-zinc-850 rounded overflow-hidden flex items-center justify-center"
                              >
                                <AuthImage
                                  src={att.url}
                                  alt={att.name}
                                  className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                  onClick={() => setPreviewUrl(att.url)}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Steps details if failed */}
                      {exec.steps && exec.steps.length > 0 && (
                        <div className="border-t border-zinc-850/60 pt-2.5 space-y-2">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                            {t("views.test.index.stepDetails")}
                          </span>
                          <div className="space-y-1.5">
                            {exec.steps.map((s, sIdx) => (
                              <div
                                key={sIdx}
                                className="flex items-start justify-between gap-4 text-xs text-zinc-400 bg-zinc-950/20 p-2 rounded border border-zinc-900"
                              >
                                <span className="font-mono text-zinc-650">
                                  {t("views.test.index.stepLabel", {
                                    id: s.stepId,
                                  })}
                                </span>
                                <div className="flex items-center gap-2">
                                  {s.actualResult && (
                                    <span className="text-[10px] text-zinc-400 italic">
                                      {t("views.test.index.actualLabel", {
                                        result: s.actualResult,
                                      })}
                                    </span>
                                  )}
                                  <span
                                    className={`text-[10px] font-bold ${
                                      s.status === "PASSED"
                                        ? "text-emerald-400"
                                        : s.status === "FAILED"
                                          ? "text-rose-400"
                                          : "text-amber-400"
                                    }`}
                                  >
                                    {s.status}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Linked Bug IDs */}
                      {exec.bugIds && exec.bugIds.length > 0 && (
                        <div className="flex items-center gap-1.5 text-xs text-rose-400 bg-rose-950/10 border border-rose-900/30 p-2 rounded-lg">
                          <Bug className="w-3.5 h-3.5" />
                          <span>
                            {t("views.test.index.linkedBugs", {
                              ids: exec.bugIds.join(", "),
                            })}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Built-in Lightbox Popup (Option A) */}
      {previewUrl && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="relative max-w-5xl max-h-[85vh] bg-zinc-900 border border-zinc-800 p-1.5 rounded-xl flex flex-col shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-zinc-950/80 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="overflow-auto max-h-[80vh] flex items-center justify-center rounded-lg">
              <AuthImage
                src={previewUrl}
                alt={t("views.test.index.previewAlt")}
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <div className="text-center py-2 text-xs text-zinc-400">
              {t("views.test.index.lightboxHint")}
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={confirmState.open}
        message={confirmState.message}
        variant={confirmState.variant}
        onConfirm={() => {
          confirmState.action();
          setConfirmState((s) => ({ ...s, open: false }));
        }}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
}
