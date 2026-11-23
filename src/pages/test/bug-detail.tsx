import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Tag,
  MessageSquare,
  Send,
  Settings2,
  FileText,
  Activity,
  History,
  X,
} from "lucide-react";
import { uploadDocument } from "@/api/modules/document";
import {
  useBugDetail,
  useUpdateBugStatus,
  useUpdateBug,
  useDeleteBug,
  useBugComments,
  useAddBugComment,
  useTestCaseDetail,
} from "@/hooks/useTest";
import { useProjectMembers } from "@/hooks/useProject";
import { BugSeverity, BugStatus, TestCasePriority } from "@/types/test";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
const SEVERITY_MAP: Record<string, BugSeverity> = {
  [BugSeverity.BLOCKER]: BugSeverity.BLOCKER,
  [BugSeverity.CRITICAL]: BugSeverity.CRITICAL,
  [BugSeverity.MAJOR]: BugSeverity.MAJOR,
  [BugSeverity.MINOR]: BugSeverity.MINOR,
  [BugSeverity.TRIVIAL]: BugSeverity.TRIVIAL,
};

const PRIORITY_MAP: Record<string, TestCasePriority> = {
  [TestCasePriority.LOW]: TestCasePriority.LOW,
  [TestCasePriority.MEDIUM]: TestCasePriority.MEDIUM,
  [TestCasePriority.HIGH]: TestCasePriority.HIGH,
  [TestCasePriority.URGENT]: TestCasePriority.URGENT,
};

function parseMarkdownDescription(
  text: string,
  onImageClick: (url: string) => void,
  emptyFallback?: string,
) {
  if (!text) return emptyFallback ?? text;

  const regex = /(!?\[[^\]]*\]\([^)]+\))/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (part.startsWith("![")) {
      const match = part.match(/!\[(.*?)\]\((.*?)\)/);
      if (match) {
        const alt = match[1];
        const url = match[2];
        if (!url) return null;
        return (
          <div key={index} className="my-2 select-none">
            <AuthImage
              src={url}
              alt={alt}
              className="max-w-md max-h-60 rounded-lg border border-zinc-800 hover:border-zinc-700 cursor-zoom-in transition-all object-cover"
              onClick={() => onImageClick(url)}
            />
          </div>
        );
      }
    }
    if (part.startsWith("[")) {
      const match = part.match(/\[(.*?)\]\((.*?)\)/);
      if (match) {
        const linkText = match[1];
        const url = match[2];
        if (!url) return null;

        if (
          linkText === "步骤截图" ||
          url.includes("/api/v1/documents/files/")
        ) {
          return (
            <span
              key={index}
              className="inline-flex items-center gap-1.5 mx-1 select-none"
            >
              <AuthImage
                src={url}
                alt={linkText}
                className="w-8 h-8 rounded border border-zinc-800 hover:border-zinc-700 cursor-zoom-in object-cover inline-block align-middle"
                onClick={() => onImageClick(url)}
              />
              <span
                onClick={() => onImageClick(url)}
                className="text-xs text-indigo-400 hover:text-indigo-300 underline cursor-pointer inline-block align-middle ml-1"
              >
                {linkText}
              </span>
            </span>
          );
        }

        return (
          <a
            key={index}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-400 hover:text-indigo-300 hover:underline mx-1"
          >
            {linkText}
          </a>
        );
      }
    }

    return <span key={index}>{part}</span>;
  });
}

export function BugDetail() {
  const { id } = useParams<{ id: string }>();
  // 脏 URL（非数字 id）归一为 0：query enabled 以 !!id 判定即不再发 /bugs/NaN 请求，页面落入"缺陷不存在"分支
  const bugId = Number.isFinite(Number(id)) ? Number(id) : 0;
  const navigate = useNavigate();
  const { t } = useTranslation();

  // Image Lightbox preview url
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Keydown ESC to close Lightbox
  useEffect(() => {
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

  // Queries
  const { data: bug, isLoading: isBugLoading } = useBugDetail(bugId, !!bugId);
  const { data: comments = [], isLoading: isCommentsLoading } = useBugComments(
    bugId,
    !!bugId,
  );

  // Try fetching linked test case if available
  const linkedCaseId = bug?.linkedTestCases?.[0] ?? undefined;
  const { data: testCase } = useTestCaseDetail(
    linkedCaseId ?? 0,
    !!linkedCaseId,
  );

  // Members list for assignee selection
  const { data: membersPage } = useProjectMembers(bug?.projectId ?? 0);
  const members = membersPage?.list ?? [];

  // Mutations
  const updateBugStatusMutation = useUpdateBugStatus(
    bugId,
    bug?.projectId ?? 0,
  );
  const updateBugMutation = useUpdateBug(bugId, bug?.projectId ?? 0);
  const deleteBugMutation = useDeleteBug(bug?.projectId ?? 0);
  const addCommentMutation = useAddBugComment(bugId);

  // Local Interactive states
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [commentContent, setCommentContent] = useState("");
  const [commentScreenshots, setCommentScreenshots] = useState<string[]>([]);
  const [editDescriptionScreenshots, setEditDescriptionScreenshots] = useState<
    string[]
  >([]);
  const [statusComment, setStatusComment] = useState("");
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<BugStatus | "">("");
  const [statusScreenshotUrl, setStatusScreenshotUrl] = useState<string | null>(
    null,
  );
  const [, setIsUploading] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    message: "",
    action: () => {},
  });

  const handleUploadFile = async (file: File): Promise<string> => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("projectId", String(bug?.projectId || 0));
      formData.append("title", file.name || "screenshot.png");
      formData.append(
        "description",
        t("views.test.bugDetail.evidenceScreenshot"),
      );

      const res = await uploadDocument(formData);
      return res.url;
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : t("toast.project.unknownError");
      toast.error(t("toast.project.fileUploadFailed", { error: errMsg }));
      throw err;
    } finally {
      setIsUploading(false);
    }
  };

  const handlePasteComment = async (
    e: React.ClipboardEvent<HTMLTextAreaElement>,
  ) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item) continue;
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const toastId = toast.loading(t("toast.project.uploadingScreenshot"));
          try {
            const url = await handleUploadFile(file);
            setCommentScreenshots((prev) => [...prev, url]);
            toast.success(t("toast.project.screenshotPasted"), { id: toastId });
          } catch {
            toast.error(t("toast.project.screenshotUploadFailed"), {
              id: toastId,
            });
          }
        }
      }
    }
  };

  const handleStatusPaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item) continue;
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const toastId = toast.loading(t("toast.project.uploadingScreenshot"));
          try {
            const url = await handleUploadFile(file);
            setStatusScreenshotUrl(url);
            toast.success(t("toast.project.screenshotPasted"), { id: toastId });
          } catch {
            toast.error(t("toast.project.screenshotUploadFailed"), {
              id: toastId,
            });
          }
        }
      }
    }
  };

  const handlePasteDescription = async (
    e: React.ClipboardEvent<HTMLTextAreaElement>,
  ) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item) continue;
      if (item.type.indexOf("image") !== -1) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const toastId = toast.loading(t("toast.project.uploadingScreenshot"));
          try {
            const url = await handleUploadFile(file);
            setEditDescriptionScreenshots((prev) => [...prev, url]);
            toast.success(t("toast.project.screenshotPasted"), { id: toastId });
          } catch {
            toast.error(t("toast.project.screenshotUploadFailed"), {
              id: toastId,
            });
          }
        }
      }
    }
  };

  // Edit Modal states
  const [editOpen, setEditOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<BugSeverity>(BugSeverity.MAJOR);
  const [priority, setPriority] = useState<TestCasePriority>(
    TestCasePriority.MEDIUM,
  );
  const [assigneeId, setAssigneeId] = useState<number | undefined>(undefined);
  const [environment, setEnvironment] = useState("");
  const [expectedBehavior, setExpectedBehavior] = useState("");
  const [actualBehavior, setActualBehavior] = useState("");

  // Initialize edit form when opening
  const handleOpenEdit = () => {
    if (!bug) return;
    setTitle(bug.title);
    setDescription(bug.description);
    setSeverity(bug.severity);
    setPriority(bug.priority);
    setAssigneeId(bug.assignee?.id);
    setEnvironment(bug.environment ?? "");
    setExpectedBehavior(bug.expectedBehavior ?? "");
    setActualBehavior(bug.actualBehavior ?? "");
    setEditDescriptionScreenshots([]);
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !title.trim() ||
      (!description.trim() && editDescriptionScreenshots.length === 0)
    )
      return;

    try {
      let finalDescription = description.trim();
      if (editDescriptionScreenshots.length > 0) {
        const screenshotMarkdown = editDescriptionScreenshots
          .map(
            (url) =>
              `\n![${t("views.test.bugDetail.screenshotMarkdown")}](${url})`,
          )
          .join("");
        finalDescription = finalDescription
          ? `${finalDescription}${screenshotMarkdown}`
          : screenshotMarkdown.trim();
      }

      await updateBugMutation.mutateAsync({
        title: title.trim(),
        description: finalDescription,
        severity,
        priority,
        projectId: bug?.projectId,
        environment: environment.trim() || undefined,
        expectedBehavior: expectedBehavior.trim() || undefined,
        actualBehavior: actualBehavior.trim() || undefined,
        assigneeId,
      });
      setEditOpen(false);
      setEditDescriptionScreenshots([]);
    } catch {
      // Handled
    }
  };

  // Handle reproducing checklist check
  const handleToggleStep = (index: number) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  // Post Bug comment
  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() && commentScreenshots.length === 0) return;

    try {
      let finalContent = commentContent.trim();
      if (commentScreenshots.length > 0) {
        const screenshotMarkdown = commentScreenshots
          .map(
            (url) =>
              `\n![${t("views.test.bugDetail.screenshotMarkdown")}](${url})`,
          )
          .join("");
        finalContent = finalContent
          ? `${finalContent}${screenshotMarkdown}`
          : screenshotMarkdown.trim();
      }

      await addCommentMutation.mutateAsync(finalContent);
      setCommentContent("");
      setCommentScreenshots([]);
    } catch {
      // Handled
    }
  };

  // Change Bug status
  const triggerStatusChange = (newStatus: BugStatus) => {
    setTargetStatus(newStatus);
    setStatusComment("");
    setStatusScreenshotUrl(null);
    setStatusModalOpen(true);
  };

  const handleConfirmStatusChange = async () => {
    if (!targetStatus) return;

    let finalComment = statusComment.trim();
    if (targetStatus === "CLOSED" && statusScreenshotUrl) {
      finalComment = finalComment
        ? `${finalComment}\n\n![${t("views.test.bugDetail.closeProofMarkdown")}](${statusScreenshotUrl})`
        : `![${t("views.test.bugDetail.closeProofMarkdown")}](${statusScreenshotUrl})`;
    }

    try {
      await updateBugStatusMutation.mutateAsync({
        status: targetStatus,
        comment: finalComment || undefined,
      });
      setStatusModalOpen(false);
      toast.success(
        t("toast.test.bugStatusTransitioned", { status: targetStatus }),
      );
    } catch {
      // Handled
    }
  };

  // Delete Bug
  const handleDeleteBug = () => {
    if (!bug) return;
    setConfirmState({
      open: true,
      message: t("views.test.bugDetail.confirmDeleteBug"),
      action: () => {
        deleteBugMutation
          .mutateAsync(bug.id)
          .then(() => navigate("/test/bugs"));
      },
      variant: "danger",
    });
  };

  // Helpers for badge styles
  const getSeverityBadge = (sev: BugSeverity) => {
    switch (sev) {
      case BugSeverity.BLOCKER:
        return "text-rose-400 bg-rose-950/40 border-rose-900/60";
      case BugSeverity.CRITICAL:
        return "text-red-400 bg-red-950/40 border-red-900/60 font-bold";
      case BugSeverity.MAJOR:
        return "text-orange-400 bg-orange-950/40 border-orange-900/60";
      case BugSeverity.MINOR:
        return "text-blue-400 bg-blue-950/40 border-blue-900/60";
      case BugSeverity.TRIVIAL:
        return "text-zinc-400 bg-zinc-900 border-zinc-800";
    }
  };

  const getStatusBadge = (s: BugStatus) => {
    switch (s) {
      case BugStatus.OPEN:
        return "bg-zinc-800 border-zinc-700 text-zinc-300";
      case BugStatus.IN_PROGRESS:
        return "bg-indigo-950/40 border-indigo-900/60 text-indigo-300";
      case BugStatus.RESOLVED:
        return "bg-emerald-950/40 border-emerald-900/60 text-emerald-300";
      case BugStatus.CLOSED:
        return "bg-zinc-950/40 border-zinc-900/40 text-zinc-400";
      case BugStatus.REOPENED:
        return "bg-rose-950/40 border-rose-900/60 text-rose-300";
    }
  };

  const getPriorityBadge = (p: TestCasePriority) => {
    switch (p) {
      case TestCasePriority.URGENT:
        return "bg-red-950/40 border-red-900/60 text-red-300";
      case TestCasePriority.HIGH:
        return "bg-orange-950/40 border-orange-900/60 text-orange-300";
      case TestCasePriority.MEDIUM:
        return "bg-blue-950/40 border-blue-900/60 text-blue-300";
      case TestCasePriority.LOW:
        return "bg-zinc-800 border-zinc-700 text-zinc-400";
    }
  };

  if (isBugLoading) {
    return (
      <div className="text-center py-12 text-zinc-400">
        {t("views.test.bugDetail.loadingBug")}
      </div>
    );
  }

  if (!bug) {
    return (
      <div className="text-center py-12 text-zinc-400">
        {t("views.test.bugDetail.bugNotFound")}
        <Button
          onClick={() => navigate("/test?tab=bugs")}
          className="mt-4 bg-zinc-900 text-zinc-300"
        >
          {t("views.test.bugDetail.backToBoard")}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* Top action navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <button
          onClick={() => navigate("/test?tab=bugs")}
          className="flex items-center gap-1 text-sm font-semibold text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("views.test.bugDetail.backToBoard")}
        </button>

        {/* Top actions */}
        <div className="flex items-center gap-2">
          {/* Status flow trigger buttons */}
          {bug.status === BugStatus.OPEN && (
            <Button
              onClick={() => triggerStatusChange(BugStatus.IN_PROGRESS)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-1.5 rounded-lg"
            >
              {t("views.test.bugDetail.startFix")}
            </Button>
          )}
          {bug.status === BugStatus.IN_PROGRESS && (
            <Button
              onClick={() => triggerStatusChange(BugStatus.RESOLVED)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4 py-1.5 rounded-lg"
            >
              {t("views.test.bugDetail.resolveBug")}
            </Button>
          )}
          {bug.status === BugStatus.RESOLVED && (
            <div className="flex gap-2">
              <Button
                onClick={() => triggerStatusChange(BugStatus.REOPENED)}
                className="bg-amber-600 hover:bg-amber-500 text-white text-xs px-4 py-1.5 rounded-lg"
              >
                {t("views.test.bugDetail.reopenBug")}
              </Button>
              <Button
                onClick={() => triggerStatusChange(BugStatus.CLOSED)}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs px-4 py-1.5 rounded-lg border border-zinc-700"
              >
                {t("views.test.bugDetail.closeBug")}
              </Button>
            </div>
          )}
          {bug.status === BugStatus.CLOSED && (
            <Button
              onClick={() => triggerStatusChange(BugStatus.REOPENED)}
              className="bg-amber-600 hover:bg-amber-500 text-white text-xs px-4 py-1.5 rounded-lg"
            >
              {t("views.test.bugDetail.reopenBug")}
            </Button>
          )}

          <span className="text-zinc-700 px-1">|</span>

          <Button
            variant="ghost"
            onClick={handleOpenEdit}
            className="text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 border border-transparent rounded-lg text-xs"
          >
            {t("views.test.bugDetail.editBug")}
          </Button>
          <Button
            variant="ghost"
            onClick={handleDeleteBug}
            className="text-zinc-400 hover:text-rose-400 hover:bg-zinc-900 rounded-lg text-xs"
          >
            {t("views.test.bugDetail.delete")}
          </Button>
        </div>
      </div>

      {/* Main Dual-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (Details and Discussion) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl shadow-xl space-y-6">
            {/* Header info */}
            <div>
              <span className="text-xs font-semibold text-indigo-400 font-mono">
                #BUG-{bug.id}
              </span>
              <h2 className="text-xl font-bold text-zinc-100 mt-1 leading-snug">
                {bug.title}
              </h2>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <h4 className="text-sm font-semibold text-zinc-400 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-indigo-400" />
                {t("views.test.bugDetail.descTitle")}
              </h4>
              <div className="text-sm text-zinc-300 bg-zinc-950/40 border border-zinc-850 p-4 rounded-xl leading-relaxed whitespace-pre-wrap">
                {parseMarkdownDescription(
                  bug.description,
                  setPreviewUrl,
                  t("views.test.bugDetail.noDescription"),
                )}
              </div>
            </div>

            {/* Reproduction steps checklist */}
            {bug.stepsToReproduce && bug.stepsToReproduce.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-zinc-400 flex items-center gap-1.5">
                  <Activity className="w-4.5 h-4.5 text-rose-400" />
                  {t("views.test.bugDetail.stepsTitle")}
                </h4>
                <div className="bg-zinc-950/20 border border-zinc-900 rounded-xl p-4 space-y-1">
                  {bug.stepsToReproduce.map((step, idx) => {
                    const isChecked = !!checkedSteps[idx];
                    return (
                      <div
                        key={idx}
                        onClick={() => handleToggleStep(idx)}
                        className={`flex items-start gap-3 py-2.5 px-3 hover:bg-zinc-900/30 rounded-lg cursor-pointer transition-all duration-200 select-none ${
                          isChecked ? "opacity-45" : ""
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          readOnly
                          className="w-4.5 h-4.5 mt-0.5 accent-emerald-500 rounded bg-zinc-950 border-zinc-800 text-emerald-500 cursor-pointer"
                        />
                        <div
                          className={`text-sm ${isChecked ? "line-through text-zinc-400 font-medium" : "text-zinc-300 font-bold"}`}
                        >
                          {parseMarkdownDescription(step, setPreviewUrl)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Expected vs Actual */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bug.expectedBehavior && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-zinc-400">
                    {t("views.test.bugDetail.expectedResult")}
                  </span>
                  <p className="text-xs text-zinc-400 bg-zinc-950/40 p-3 border border-zinc-850 rounded-lg whitespace-pre-wrap leading-relaxed">
                    {bug.expectedBehavior}
                  </p>
                </div>
              )}
              {bug.actualBehavior && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-zinc-400">
                    {t("views.test.bugDetail.actualOutput")}
                  </span>
                  <p className="text-xs text-zinc-400 bg-zinc-950/40 p-3 border border-rose-950/20 rounded-lg whitespace-pre-wrap leading-relaxed">
                    {bug.actualBehavior}
                  </p>
                </div>
              )}
            </div>

            {/* Status Flow History */}
            {bug.statusHistory && bug.statusHistory.length > 0 && (
              <div className="space-y-3 border-t border-zinc-850/60 pt-5">
                <h4 className="text-sm font-semibold text-zinc-400 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-zinc-400" />
                  {t("views.test.bugDetail.activityLog")}
                </h4>
                <div className="space-y-3.5 pl-3 border-l border-zinc-800">
                  {bug.statusHistory.map((h, index) => (
                    <div key={index} className="relative text-xs">
                      {/* Timeline Dot */}
                      <span className="absolute -left-[17px] top-1.5 w-1.5 h-1.5 rounded-full bg-zinc-600" />
                      <div className="flex items-center gap-2 text-zinc-400">
                        <span className="font-bold text-zinc-300">
                          {h.changedBy}
                        </span>
                        <span>{t("views.test.bugDetail.changedTo")}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[10px] border ${getStatusBadge(h.status)}`}
                        >
                          {h.status}
                        </span>
                        <span className="text-zinc-400 ml-auto">
                          {h.changedAt
                            ? new Date(h.changedAt).toLocaleString()
                            : ""}
                        </span>
                      </div>
                      {h.comment && (
                        <div className="text-zinc-400 mt-1 italic pl-1.5 border-l border-zinc-800/40 leading-relaxed whitespace-pre-wrap">
                          {parseMarkdownDescription(h.comment, setPreviewUrl)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Collaborative Discussions Section */}
          <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl shadow-xl space-y-6">
            <h3 className="text-base font-bold text-zinc-200 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-indigo-400" />
              {t("views.test.bugDetail.discussionTitle", {
                count: comments.length,
              })}
            </h3>

            {/* Comments Timeline */}
            <div className="space-y-4">
              {isCommentsLoading ? (
                <p className="text-xs text-zinc-400">
                  {t("views.test.bugDetail.loadingComments")}
                </p>
              ) : comments.length === 0 ? (
                <div className="text-center py-6 text-zinc-400 text-xs">
                  {t("views.test.bugDetail.emptyComments")}
                </div>
              ) : (
                comments.map((comm) => (
                  <div
                    key={comm.id}
                    className="flex gap-3 items-start p-3 bg-zinc-950/40 border border-zinc-850 rounded-xl"
                  >
                    <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-300 flex items-center justify-center shadow-md">
                      {comm.author.name
                        ? comm.author.name.substring(0, 1).toUpperCase()
                        : "?"}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-300">
                          {comm.author.name}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {comm.createdAt
                            ? new Date(comm.createdAt).toLocaleString()
                            : ""}
                        </span>
                      </div>
                      <div className="text-sm text-zinc-300 whitespace-pre-wrap">
                        {parseMarkdownDescription(comm.content, setPreviewUrl)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* New Comment Form */}
            <form onSubmit={handleSendComment} className="flex gap-2 items-end">
              <div className="flex-1 flex flex-col gap-2">
                {/* Screenshots Preview Bar */}
                {commentScreenshots.length > 0 && (
                  <div className="flex flex-wrap gap-2 p-2 bg-zinc-950/45 border border-zinc-850/80 rounded-lg">
                    {commentScreenshots.map((url, idx) => (
                      <div
                        key={idx}
                        className="relative group w-16 h-16 rounded-md border border-zinc-800 bg-zinc-900/50 overflow-hidden flex items-center justify-center select-none"
                      >
                        <AuthImage
                          src={url}
                          alt={t("views.test.bugDetail.screenshotAlt", { idx })}
                          className="w-full h-full object-cover cursor-zoom-in"
                          onClick={() => setPreviewUrl(url)}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCommentScreenshots((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                          className="absolute -top-1 -right-1 bg-rose-600 hover:bg-rose-500 text-white rounded-full p-0.5 shadow-md transition-all active:scale-90"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <textarea
                  placeholder={t("views.test.bugDetail.commentPlaceholder")}
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  onPaste={handlePasteComment}
                  className="w-full h-16 bg-zinc-950/60 border border-zinc-850 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-3 resize-none focus:outline-none text-zinc-200"
                  required={commentScreenshots.length === 0}
                />
              </div>
              <Button
                type="submit"
                disabled={addCommentMutation.isPending}
                className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg p-2.5 h-10 w-10 flex items-center justify-center transition-all active:scale-95 duration-150 mb-0.5"
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </div>

        {/* Right Column (Sidebar properties) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Properties card */}
          <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-805 rounded-2xl p-5 shadow-xl space-y-5">
            <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">
              {t("views.test.bugDetail.propertiesTitle")}
            </h3>

            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between border-b border-zinc-850 pb-2">
                <span className="text-zinc-400">
                  {t("views.test.bugDetail.currentStatus")}
                </span>
                <span
                  className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold border ${getStatusBadge(bug.status)}`}
                >
                  {bug.status}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-zinc-850 pb-2">
                <span className="text-zinc-400">
                  {t("views.test.bugDetail.severity")}
                </span>
                <span
                  className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold border ${getSeverityBadge(bug.severity)}`}
                >
                  {bug.severity}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-zinc-850 pb-2">
                <span className="text-zinc-400">
                  {t("views.test.bugDetail.priority")}
                </span>
                <span
                  className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold border ${getPriorityBadge(bug.priority)}`}
                >
                  {bug.priority}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-zinc-850 pb-2">
                <span className="text-zinc-400">
                  {t("views.test.bugDetail.assignee")}
                </span>
                <span className="text-zinc-300 flex items-center gap-1">
                  <User className="w-4 h-4 text-zinc-400" />
                  {bug.assignee?.name ?? t("views.test.bugDetail.unassigned")}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-zinc-850 pb-2">
                <span className="text-zinc-400">
                  {t("views.test.bugDetail.reporter")}
                </span>
                <span className="text-zinc-300 flex items-center gap-1">
                  <User className="w-4 h-4 text-zinc-400" />
                  {bug.reporter.name}
                </span>
              </div>

              {bug.environment && (
                <div className="space-y-1.5">
                  <span className="text-zinc-400 block">
                    {t("views.test.bugDetail.affectedEnv")}
                  </span>
                  <div className="bg-zinc-950/40 p-2.5 border border-zinc-850 rounded-lg text-xs font-mono text-zinc-400 break-all leading-normal">
                    {bug.environment}
                  </div>
                </div>
              )}

              {bug.tags && bug.tags.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-zinc-400 block">
                    {t("views.test.bugDetail.tags")}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {bug.tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] px-2 py-0.5 rounded"
                      >
                        <Tag className="w-2.5 h-2.5" />
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Linked Testcase card */}
          {testCase && (
            <div className="bg-zinc-900/30 backdrop-blur-md border border-zinc-805 rounded-2xl p-5 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-zinc-300 uppercase tracking-wider">
                {t("views.test.bugDetail.linkedCase")}
              </h3>
              <div
                onClick={() => navigate(`/test`)}
                className="p-3 bg-zinc-950 border border-zinc-850 hover:border-indigo-900/60 rounded-xl cursor-pointer transition-all duration-200 group"
              >
                <span className="text-[10px] font-bold text-zinc-400 font-mono group-hover:text-indigo-400">
                  #CASE-{testCase.id}
                </span>
                <h4 className="text-xs font-bold text-zinc-200 mt-1 line-clamp-2 leading-relaxed group-hover:text-zinc-100">
                  {testCase.title}
                </h4>
                <div className="flex items-center gap-2 mt-2.5 text-[9px] text-zinc-400">
                  <span>
                    {testCase.moduleName
                      ? t("views.test.bugDetail.moduleLabel", {
                          name: testCase.moduleName,
                        })
                      : t("views.test.bugDetail.moduleLabel", {
                          name: t("views.test.bugDetail.moduleNone"),
                        })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Create Time details */}
          <div className="bg-zinc-900/10 border border-zinc-900 rounded-2xl p-4 text-[11px] text-zinc-400 space-y-2">
            <div className="flex justify-between">
              <span>{t("views.test.bugDetail.createdAt")}</span>
              <span>
                {bug.createdAt ? new Date(bug.createdAt).toLocaleString() : ""}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{t("views.test.bugDetail.updatedAt")}</span>
              <span>
                {bug.updatedAt ? new Date(bug.updatedAt).toLocaleString() : ""}
              </span>
            </div>
            {bug.resolvedAt && (
              <div className="flex justify-between text-emerald-500/80">
                <span>{t("views.test.bugDetail.resolvedAt")}</span>
                <span>{new Date(bug.resolvedAt).toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* flow comment Dialog */}
      <Dialog
        open={statusModalOpen}
        onOpenChange={(val) => !val && setStatusModalOpen(false)}
      >
        <DialogContent className="bg-zinc-950 border border-zinc-800 text-zinc-100 max-w-md shadow-2xl p-6 rounded-xl">
          <DialogHeader className="pb-3 border-b border-zinc-800/60 mb-4">
            <DialogTitle className="text-lg font-bold text-indigo-400">
              {t("views.test.bugDetail.changeStatusTitle")}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-sm text-zinc-400">
              {t("views.test.bugDetail.changeStatusDesc", {
                status: targetStatus,
              })}
            </p>
            <div>
              <Label
                htmlFor="status-comment"
                className="text-xs font-semibold text-zinc-400"
              >
                {t("views.test.bugDetail.transitionComment")}
              </Label>
              <Input
                id="status-comment"
                placeholder={t("views.test.bugDetail.transitionPlaceholder")}
                value={statusComment}
                onChange={(e) => setStatusComment(e.target.value)}
                className="mt-1.5 w-full bg-zinc-900/60 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm h-10"
              />
            </div>

            {targetStatus === "CLOSED" && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-zinc-400">
                  {t("views.test.bugDetail.closeProofLabel")}
                </Label>
                <div
                  tabIndex={0}
                  onPaste={handleStatusPaste}
                  className="w-full min-h-[120px] bg-zinc-900/40 border border-dashed border-zinc-800 hover:border-zinc-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg flex flex-col items-center justify-center cursor-pointer p-3 outline-none transition-all"
                >
                  {statusScreenshotUrl ? (
                    <div className="relative group w-full flex justify-center">
                      <AuthImage
                        src={statusScreenshotUrl}
                        alt={t("views.test.bugDetail.proofAlt")}
                        className="max-h-24 rounded-lg object-contain border border-zinc-800"
                        onClick={() => setPreviewUrl(statusScreenshotUrl)}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStatusScreenshotUrl(null);
                        }}
                        className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-zinc-950 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-center space-y-1 text-zinc-400">
                      <p className="text-xs font-semibold">
                        {t("views.test.bugDetail.pasteHint")}
                      </p>
                      <p className="text-[10px] text-zinc-400">
                        {t("views.test.bugDetail.pasteHintSub")}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="pt-4 border-t border-zinc-800/60 mt-5 flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setStatusModalOpen(false)}
              className="text-zinc-400 hover:text-zinc-200 border border-transparent hover:bg-zinc-900 rounded-lg text-xs"
            >
              {t("views.test.bugDetail.cancel")}
            </Button>
            <Button
              type="button"
              onClick={handleConfirmStatusChange}
              disabled={updateBugStatusMutation.isPending}
              className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs px-5 py-2 font-semibold"
            >
              {updateBugStatusMutation.isPending
                ? t("views.test.bugDetail.transitioning")
                : t("views.test.bugDetail.confirmTransition")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Bug Modal */}
      <Dialog
        open={editOpen}
        onOpenChange={(val) => !val && setEditOpen(false)}
      >
        <DialogContent className="max-w-4xl bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[90vh] overflow-y-auto shadow-2xl p-6 rounded-xl">
          <DialogHeader className="border-b border-zinc-800/60 pb-4 mb-6">
            <DialogTitle className="text-xl font-bold flex items-center gap-2 text-indigo-400">
              <Settings2 className="w-5 h-5 text-indigo-500" />
              {t("views.test.bugDetail.editTitle")}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <Label
                    htmlFor="edit-title"
                    className="text-sm font-semibold text-zinc-300"
                  >
                    {t("views.test.bugDetail.titleLabel")}{" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="edit-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1.5 w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm h-10"
                    required
                  />
                </div>

                <div>
                  <Label
                    htmlFor="edit-desc"
                    className="text-sm font-semibold text-zinc-300"
                  >
                    {t("views.test.bugDetail.descLabel")}{" "}
                    <span className="text-xs text-zinc-400 font-normal">
                      {t("views.test.bugDetail.descHint")}
                    </span>{" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  <div className="flex flex-col gap-2">
                    <textarea
                      id="edit-desc"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      onPaste={handlePasteDescription}
                      className="mt-1.5 w-full h-28 bg-zinc-900/40 border border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-3 resize-none focus:outline-none text-zinc-200"
                      required={editDescriptionScreenshots.length === 0}
                    />
                    {/* Screenshots Preview Bar */}
                    {editDescriptionScreenshots.length > 0 && (
                      <div className="flex flex-wrap gap-2 p-2 bg-zinc-950/45 border border-zinc-850/80 rounded-lg">
                        {editDescriptionScreenshots.map((url, idx) => (
                          <div
                            key={idx}
                            className="relative group w-16 h-16 rounded-md border border-zinc-800 bg-zinc-900/50 overflow-hidden flex items-center justify-center select-none"
                          >
                            <AuthImage
                              src={url}
                              alt={t("views.test.bugDetail.screenshotAlt", {
                                idx,
                              })}
                              className="w-full h-full object-cover cursor-zoom-in"
                              onClick={() => setPreviewUrl(url)}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setEditDescriptionScreenshots((prev) =>
                                  prev.filter((_, i) => i !== idx),
                                )
                              }
                              className="absolute -top-1 -right-1 bg-rose-600 hover:bg-rose-500 text-white rounded-full p-0.5 shadow-md transition-all active:scale-90"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <Label
                    htmlFor="edit-env"
                    className="text-sm font-semibold text-zinc-300"
                  >
                    {t("views.test.bugDetail.envLabel")}
                  </Label>
                  <textarea
                    id="edit-env"
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value)}
                    className="mt-1.5 w-full h-20 bg-zinc-900/40 border border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-3 resize-none focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label
                      htmlFor="edit-sev"
                      className="text-sm font-semibold text-zinc-300"
                    >
                      {t("views.test.bugDetail.severityLabel")}
                    </Label>
                    <select
                      id="edit-sev"
                      value={severity}
                      onChange={(e) =>
                        setSeverity(
                          SEVERITY_MAP[e.target.value] ?? BugSeverity.MAJOR,
                        )
                      }
                      className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none h-10"
                    >
                      <option value={BugSeverity.BLOCKER}>
                        {t("views.test.bugDetail.severityBlocker")}
                      </option>
                      <option value={BugSeverity.CRITICAL}>
                        {t("views.test.bugDetail.severityCritical")}
                      </option>
                      <option value={BugSeverity.MAJOR}>
                        {t("views.test.bugDetail.severityMajor")}
                      </option>
                      <option value={BugSeverity.MINOR}>
                        {t("views.test.bugDetail.severityMinor")}
                      </option>
                      <option value={BugSeverity.TRIVIAL}>
                        {t("views.test.bugDetail.severityTrivial")}
                      </option>
                    </select>
                  </div>

                  <div>
                    <Label
                      htmlFor="edit-pri"
                      className="text-sm font-semibold text-zinc-300"
                    >
                      {t("views.test.bugDetail.priorityLabel")}
                    </Label>
                    <select
                      id="edit-pri"
                      value={priority}
                      onChange={(e) =>
                        setPriority(
                          PRIORITY_MAP[e.target.value] ??
                            TestCasePriority.MEDIUM,
                        )
                      }
                      className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none h-10"
                    >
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
                </div>

                <div>
                  <Label
                    htmlFor="edit-assignee"
                    className="text-sm font-semibold text-zinc-300"
                  >
                    {t("views.test.bugDetail.assigneeLabel")}
                  </Label>
                  <select
                    id="edit-assignee"
                    value={assigneeId || ""}
                    onChange={(e) =>
                      setAssigneeId(
                        e.target.value ? Number(e.target.value) : undefined,
                      )
                    }
                    className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none h-10"
                  >
                    <option value="">
                      {t("views.test.bugDetail.assigneePlaceholder")}
                    </option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.realName || member.username}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label
                      htmlFor="edit-expected"
                      className="text-sm font-semibold text-zinc-300"
                    >
                      {t("views.test.bugDetail.expectedLabel")}
                    </Label>
                    <textarea
                      id="edit-expected"
                      value={expectedBehavior}
                      onChange={(e) => setExpectedBehavior(e.target.value)}
                      className="mt-1.5 w-full h-24 bg-zinc-900/40 border border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-2 resize-none focus:outline-none"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="edit-actual"
                      className="text-sm font-semibold text-zinc-300"
                    >
                      {t("views.test.bugDetail.actualLabel")}
                    </Label>
                    <textarea
                      id="edit-actual"
                      value={actualBehavior}
                      onChange={(e) => setActualBehavior(e.target.value)}
                      className="mt-1.5 w-full h-24 bg-zinc-900/40 border border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-2 resize-none focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="border-t border-zinc-800/60 pt-4 mt-6 flex justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditOpen(false)}
                className="text-zinc-400 hover:text-zinc-200 border border-transparent hover:bg-zinc-900 rounded-lg"
              >
                {t("views.test.bugDetail.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={updateBugMutation.isPending}
                className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 px-6 rounded-lg transition-all active:scale-95 duration-150"
              >
                {updateBugMutation.isPending
                  ? t("views.test.bugDetail.saving")
                  : t("views.test.bugDetail.saveChanges")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
                alt={t("views.test.bugDetail.previewAlt")}
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <div className="text-center py-2 text-xs text-zinc-400">
              {t("views.test.bugDetail.lightboxHint")}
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
