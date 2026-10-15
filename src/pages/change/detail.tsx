import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Calendar,
  User,
  Clock,
  AlertTriangle,
  ShieldCheck,
  PlayCircle,
  CheckCircle2,
  XSquare,
  Send,
  RotateCcw,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  useChangeDetail,
  useApproveChange,
  useImplementChange,
  useCompleteChange,
  useCancelChange,
  useSubmitChange,
  useReopenChange,
} from "@/hooks/useChange";
import { ChangeStatusBadge } from "./components/ChangeStatusBadge";
import { ImpactPanel } from "./components/ImpactPanel";
import { ApprovalPanel } from "./components/ApprovalPanel";
import { Button } from "@/components/ui/button";
import { Can } from "@/components/common/Can";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { format } from "date-fns";

interface ConfirmState {
  open: boolean;
  message: string;
  action: () => void;
  variant?: "danger" | "default";
}

export const ProjectChangeDetail = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  // 脏 URL（非数字 id）归一为 0：query enabled 以 !!id 判定即不再发 /changes/NaN 请求，页面落入"加载失败"分支
  const changeId = Number.isFinite(Number(id)) ? Number(id) : 0;
  const { userInfo, hasPermission } = useAuthStore();

  // Queries
  const { data: change, isLoading, error } = useChangeDetail(changeId);

  // Mutations
  const approveMutation = useApproveChange(changeId);
  const implementMutation = useImplementChange(changeId);
  const completeMutation = useCompleteChange(changeId);
  const cancelMutation = useCancelChange(changeId);
  const submitMutation = useSubmitChange(changeId);
  const reopenMutation = useReopenChange(changeId);

  // Permissions & Role Checks
  const isOwner = change?.requesterId === userInfo?.id;
  const isPmOrAdmin = hasPermission("change:write");
  const canOperate = isOwner || isPmOrAdmin;

  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    message: "",
    action: () => {},
  });

  const handleApprove = async (comment?: string) => {
    await approveMutation.mutateAsync({ status: "APPROVED", comment });
  };

  const handleReject = async (comment?: string) => {
    await approveMutation.mutateAsync({ status: "REJECTED", comment });
  };

  const handleImplement = async () => {
    await implementMutation.mutateAsync();
  };

  const handleComplete = async () => {
    await completeMutation.mutateAsync();
  };

  const handleCancel = () => {
    setConfirmState({
      open: true,
      message: t("views.change.cancelConfirm"),
      action: () => {
        void cancelMutation.mutateAsync();
      },
      variant: "danger",
    });
  };

  const handleSubmit = async () => {
    await submitMutation.mutateAsync();
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      return format(new Date(dateStr), "yyyy-MM-dd HH:mm:ss");
    } catch {
      return dateStr;
    }
  };

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case "LOW":
        return "bg-zinc-800 border-zinc-700 text-zinc-400";
      case "MEDIUM":
        return "bg-indigo-500/10 border-indigo-500/20 text-indigo-400";
      case "HIGH":
        return "bg-amber-500/10 border-amber-500/20 text-amber-400";
      case "CRITICAL":
        return "bg-pink-500/10 border-pink-500/20 text-pink-400";
      default:
        return "bg-zinc-850 text-zinc-300";
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case "LOW":
        return t("views.change.priorityShortLow");
      case "MEDIUM":
        return t("views.change.priorityShortMedium");
      case "HIGH":
        return t("views.change.priorityShortHigh");
      case "CRITICAL":
        return t("views.change.priorityShortCritical");
      default:
        return priority;
    }
  };

  const getChangeTypeLabel = (type: string) => {
    switch (type) {
      case "FEATURE":
        return t("views.change.typeFeature");
      case "BUGFIX":
        return t("views.change.typeBugfix");
      case "OPTIMIZATION":
        return t("views.change.typeOptimization");
      case "REFACTOR":
        return t("views.change.typeRefactor");
      case "CONFIG":
        return t("views.change.typeConfig");
      default:
        return t("views.change.typeOther");
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-40">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-550" />
      </div>
    );
  }

  if (error || !change) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/10 border border-zinc-800 rounded-xl max-w-lg mx-auto mt-10">
        <AlertTriangle size={40} className="text-red-500 mb-3" />
        <h3 className="text-sm font-semibold text-zinc-200 mb-1">
          {t("views.change.loadFailed")}
        </h3>
        <p className="text-xs text-zinc-400 mb-6">
          {t("views.change.loadFailedDesc")}
        </p>
        <Link to="/changes">
          <Button
            variant="outline"
            className="bg-zinc-850 border border-zinc-750 text-zinc-300"
          >
            {t("views.change.backToList")}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button & Title */}
      <div className="flex flex-col gap-2">
        <Link
          to="/changes"
          className="inline-flex items-center gap-1 text-xs text-zinc-450 hover:text-zinc-300 transition-colors w-fit"
        >
          <ArrowLeft size={12} />
          {t("views.change.backToChanges")}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-zinc-100">{change.title}</h1>
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <span className="text-[10px] font-mono text-zinc-400">
                ID: #{change.id}
              </span>
              <span className="text-[10px] text-zinc-400">•</span>
              <span className="text-xs text-zinc-400 font-semibold">
                {change.projectName}
              </span>
              <span className="text-[10px] text-zinc-400">•</span>
              <div className="flex items-center gap-1.5">
                <div className="w-4.5 h-4.5 rounded-full bg-zinc-850 border border-zinc-750 flex items-center justify-center text-[8px] text-zinc-400 font-bold overflow-hidden">
                  {change.requesterAvatar ? (
                    <img
                      src={change.requesterAvatar}
                      alt={change.requesterName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={8} />
                  )}
                </div>
                <span className="text-xs text-zinc-400">
                  {change.requesterName}
                </span>
              </div>
            </div>
          </div>
          <ChangeStatusBadge
            status={change.status}
            className="text-sm px-3 py-1"
          />
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Form Details, Impact and Approvals */}
        <div className="lg:col-span-8 space-y-6">
          {/* Main Info */}
          <div
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-4"
            style={{ boxShadow: "inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)" }}
          >
            <div>
              <h3 className="text-xs font-semibold text-zinc-450 mb-1.5 uppercase tracking-wider">
                {t("views.change.descriptionLabel")}
              </h3>
              <div className="text-sm text-zinc-200 bg-zinc-950/25 border border-zinc-850 p-4 rounded-lg whitespace-pre-wrap leading-relaxed">
                {change.description || t("views.change.noDescriptionDetail")}
              </div>
            </div>

            {change.reason && (
              <div>
                <h3 className="text-xs font-semibold text-zinc-450 mb-1.5 uppercase tracking-wider">
                  {t("views.change.reasonLabel")}
                </h3>
                <div className="text-sm text-zinc-300 bg-zinc-950/25 border border-zinc-850 p-4 rounded-lg whitespace-pre-wrap leading-relaxed">
                  {change.reason}
                </div>
              </div>
            )}
          </div>

          {/* Impact Panel */}
          <ImpactPanel impact={change.impact} />

          {/* Approvals Panel */}
          <ApprovalPanel
            changeId={change.id}
            status={change.status}
            approvals={change.approvals}
            onApprove={handleApprove}
            onReject={handleReject}
            isPending={approveMutation.isPending}
          />
        </div>

        {/* Right Side: Meta Info & Actions */}
        <div className="lg:col-span-4 space-y-6">
          {/* Metadata Card */}
          <div
            className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-4"
            style={{ boxShadow: "inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)" }}
          >
            <h3 className="text-sm font-semibold text-zinc-200 border-b border-zinc-800 pb-3">
              {t("views.change.basicInfo")}
            </h3>

            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">
                  {t("views.change.priorityLabel")}
                </span>
                <span
                  className={`px-2 py-0.5 rounded border font-medium ${getPriorityBadgeClass(change.priority)}`}
                >
                  {getPriorityLabel(change.priority)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-zinc-400">
                  {t("views.change.typeLabel")}
                </span>
                <span className="text-zinc-200 font-medium">
                  {getChangeTypeLabel(change.type)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-zinc-400">
                  {t("views.change.estimatedEffort")}
                </span>
                <span className="text-zinc-200 font-semibold font-mono">
                  {change.estimatedEffortHours
                    ? t("views.change.estimatedHours", {
                        count: change.estimatedEffortHours,
                      })
                    : t("views.change.notEstimated")}
                </span>
              </div>

              {change.actualEffortHours !== undefined && (
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">
                    {t("views.change.actualEffort")}
                  </span>
                  <span className="text-zinc-200 font-semibold font-mono">
                    {t("views.change.actualHours", {
                      count: change.actualEffortHours,
                    })}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span className="text-zinc-400 flex items-center gap-1">
                  <Clock size={12} /> {t("views.change.createdAt")}
                </span>
                <span className="text-zinc-300 font-mono">
                  {formatDateTime(change.createdAt)}
                </span>
              </div>

              {change.completedAt && (
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400 flex items-center gap-1">
                    <Calendar size={12} /> {t("views.change.completedAt")}
                  </span>
                  <span className="text-zinc-300 font-mono">
                    {formatDateTime(change.completedAt)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Action Card */}
          {canOperate && (
            <div
              className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 space-y-4"
              style={{
                boxShadow: "inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)",
              }}
            >
              <h3 className="text-sm font-semibold text-zinc-200 border-b border-zinc-800 pb-3 flex items-center gap-2">
                <ShieldCheck size={15} className="text-indigo-400" />
                {t("views.change.implementationOps")}
              </h3>

              <div className="space-y-3 pt-1">
                {/* Submit for Review (For DRAFT status) */}
                {change.status === "DRAFT" && (
                  <Can permission="change:update" fallback={null}>
                    <Button
                      id="btn-submit-change"
                      onClick={handleSubmit}
                      disabled={submitMutation.isPending}
                      className="w-full bg-indigo-600 border border-indigo-500 text-white hover:bg-indigo-550 flex items-center justify-center gap-1.5 text-xs py-2"
                    >
                      <Send size={14} />
                      {submitMutation.isPending
                        ? t("views.change.submitting")
                        : t("views.change.submitForReview")}
                    </Button>
                  </Can>
                )}

                {/* Cancel Request (For Draft/Submitted/Under Review) */}
                {["DRAFT", "SUBMITTED", "UNDER_REVIEW"].includes(
                  change.status,
                ) && (
                  <Can permission="change:update" fallback={null}>
                    <Button
                      id="btn-cancel-change"
                      variant="outline"
                      onClick={handleCancel}
                      disabled={cancelMutation.isPending}
                      className="w-full bg-transparent border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300 text-xs py-2"
                    >
                      {cancelMutation.isPending
                        ? t("views.change.cancelling")
                        : t("views.change.cancelRequest")}
                    </Button>
                  </Can>
                )}

                {/* Start Implementing (For APPROVED status) */}
                {change.status === "APPROVED" && (
                  <Can permission="change:approve" fallback={null}>
                    <Button
                      id="btn-start-implement"
                      onClick={handleImplement}
                      disabled={implementMutation.isPending}
                      className="w-full bg-indigo-600 border border-indigo-500 text-white hover:bg-indigo-550 flex items-center justify-center gap-1.5 text-xs py-2"
                    >
                      <PlayCircle size={14} />
                      {implementMutation.isPending
                        ? t("views.change.starting")
                        : t("views.change.startImplement")}
                    </Button>
                  </Can>
                )}

                {/* Complete Implementation (For IMPLEMENTING status) */}
                {change.status === "IMPLEMENTING" && (
                  <Can permission="change:approve" fallback={null}>
                    <Button
                      id="btn-complete-implement"
                      onClick={handleComplete}
                      disabled={completeMutation.isPending}
                      className="w-full bg-emerald-600 border border-emerald-500 text-white hover:bg-emerald-550 flex items-center justify-center gap-1.5 text-xs py-2"
                    >
                      <CheckCircle2 size={14} />
                      {completeMutation.isPending
                        ? t("views.change.completing")
                        : t("views.change.confirmComplete")}
                    </Button>
                  </Can>
                )}

                {/* Reopen (For REJECTED status — REJECTED→DRAFT) */}
                {change.status === "REJECTED" && (
                  <Can permission="change:update" fallback={null}>
                    <Button
                      id="btn-reopen-change"
                      variant="outline"
                      onClick={() => {
                        setConfirmState({
                          open: true,
                          message: t("views.change.reopenConfirm"),
                          action: () => {
                            reopenMutation.mutate();
                          },
                        });
                      }}
                      disabled={reopenMutation.isPending}
                      className="w-full bg-transparent border-amber-500/20 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 text-xs py-2"
                    >
                      <RotateCcw size={14} />
                      {reopenMutation.isPending
                        ? t("views.change.reopening")
                        : t("views.change.backToDraft")}
                    </Button>
                  </Can>
                )}

                {/* Default text if no operations available */}
                {![
                  "DRAFT",
                  "SUBMITTED",
                  "UNDER_REVIEW",
                  "APPROVED",
                  "IMPLEMENTING",
                  "REJECTED",
                ].includes(change.status) && (
                  <div className="text-xs text-zinc-550 text-center py-3 flex items-center justify-center gap-1">
                    <XSquare size={13} />
                    {t("views.change.noOpsAvailable")}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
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
};

export default ProjectChangeDetail;
