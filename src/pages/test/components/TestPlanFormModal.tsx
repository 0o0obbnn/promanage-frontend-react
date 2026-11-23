import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TestPlan } from "@/types/test";
import {
  useCreateTestPlan,
  useUpdateTestPlan,
  useTestCases,
} from "@/hooks/useTest";
import { useProjectMembers } from "@/hooks/useProject";
import { Search, Sparkles, AlertCircle, X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface TestPlanFormModalProps {
  open: boolean;
  onClose: () => void;
  projectId: number;
  testPlan?: TestPlan;
}

export function TestPlanFormModal({
  open,
  onClose,
  projectId,
  testPlan,
}: TestPlanFormModalProps) {
  const { t } = useTranslation();
  const isEdit = !!testPlan;

  // Form states
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [ownerId, setOwnerId] = useState<number | undefined>(undefined);
  const [memberIds, setMemberIds] = useState<number[]>([]);
  const [selectedCaseIds, setSelectedCaseIds] = useState<number[]>([]);
  const [selectedCases, setSelectedCases] = useState<
    Array<{ id: number; title: string }>
  >([]);

  // Search query for case selection
  const [caseKeyword, setCaseKeyword] = useState("");

  // Queries & Mutations
  const { data: membersPage } = useProjectMembers(projectId);
  const members = membersPage?.list ?? [];

  const { data: testCasesPage, isLoading: isLoadingCases } = useTestCases({
    projectId,
    page: 1,
    pageSize: 50,
    keyword: caseKeyword.trim() || undefined,
  });

  // Memoize to avoid useEffect exhaustive-deps warnings
  const availableTestCases = React.useMemo(
    () => testCasesPage?.list ?? [],
    [testCasesPage],
  );

  const createTestPlanMutation = useCreateTestPlan(projectId);
  const updateTestPlanMutation = useUpdateTestPlan(
    testPlan?.id ?? 0,
    projectId,
  );

  // Initialize form
  useEffect(() => {
    if (open) {
      if (testPlan) {
        setName(testPlan.name);
        setDescription(testPlan.description);
        setStartDate(
          testPlan.startDate ? testPlan.startDate.substring(0, 10) : "",
        );
        setEndDate(testPlan.endDate ? testPlan.endDate.substring(0, 10) : "");
        setOwnerId(testPlan.owner?.id);
        setMemberIds(testPlan.members?.map((m) => m.id) ?? []);
        setSelectedCaseIds(testPlan.testCaseIds ?? []);
        setSelectedCases(
          (testPlan.testCaseIds ?? []).map((id) => ({
            id,
            title: `用例 #${id}`,
          })),
        );
      } else {
        setName("");
        setDescription("");
        // Set default dates to today -> next week
        const today = new Date();
        const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
        setStartDate(today.toISOString().substring(0, 10));
        setEndDate(nextWeek.toISOString().substring(0, 10));
        setOwnerId(undefined);
        setMemberIds([]);
        setSelectedCaseIds([]);
        setSelectedCases([]);
      }
      setCaseKeyword("");
    }
  }, [open, testPlan]);

  // Update selected case titles when availableTestCases loads
  useEffect(() => {
    if (availableTestCases.length > 0) {
      setSelectedCases((prev) =>
        prev.map((sc) => {
          const fullCase = availableTestCases.find((c) => c.id === sc.id);
          return fullCase ? { id: fullCase.id, title: fullCase.title } : sc;
        }),
      );
    }
  }, [availableTestCases]);

  // Handle case selection check
  const handleToggleCase = (tc: { id: number; title: string }) => {
    const id = tc.id;
    if (selectedCaseIds.includes(id)) {
      setSelectedCaseIds((prev) => prev.filter((i) => i !== id));
      setSelectedCases((prev) => prev.filter((c) => c.id !== id));
    } else {
      setSelectedCaseIds((prev) => [...prev, id]);
      setSelectedCases((prev) => [...prev, tc]);
    }
  };

  const handleSelectAllCases = () => {
    const allAvailableIds = availableTestCases.map((c) => c.id);
    const allSelected = allAvailableIds.every((id) =>
      selectedCaseIds.includes(id),
    );

    if (allSelected) {
      // Uncheck all shown
      setSelectedCaseIds((prev) =>
        prev.filter((id) => !allAvailableIds.includes(id)),
      );
      setSelectedCases((prev) =>
        prev.filter((c) => !allAvailableIds.includes(c.id)),
      );
    } else {
      // Check all shown
      setSelectedCaseIds((prev) => {
        const union = new Set([...prev, ...allAvailableIds]);
        return Array.from(union);
      });
      setSelectedCases((prev) => {
        const newCases = [...prev];
        for (const tc of availableTestCases) {
          if (!newCases.find((c) => c.id === tc.id)) {
            newCases.push(tc);
          }
        }
        return newCases;
      });
    }
  };

  // Handle member selection check
  const handleToggleMember = (memberId: number) => {
    setMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !startDate || !endDate) return;

    const data: {
      name: string;
      description: string;
      projectId: number;
      startDate: string;
      endDate: string;
      testCaseIds: number[];
      memberIds: number[];
      ownerId?: number;
    } = {
      name: name.trim(),
      description: description.trim(),
      projectId,
      startDate,
      endDate,
      testCaseIds: selectedCaseIds,
      memberIds,
    };

    if (ownerId) {
      data.ownerId = ownerId;
    }

    try {
      if (isEdit) {
        await updateTestPlanMutation.mutateAsync({
          ...data,
          status: testPlan?.status ?? "planning",
        });
      } else {
        await createTestPlanMutation.mutateAsync(data);
      }
      onClose();
    } catch {
      // Handled by mutation hook
    }
  };

  const isSaving =
    createTestPlanMutation.isPending || updateTestPlanMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-5xl bg-zinc-950 border border-zinc-800 text-zinc-100 max-h-[90vh] flex flex-col shadow-2xl p-6 rounded-xl">
        <DialogHeader className="border-b border-zinc-800/60 pb-4 mb-6 shrink-0">
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-indigo-400">
            <Sparkles className="w-5 h-5" />
            {isEdit
              ? t("views.test.plans.titleEdit")
              : t("views.test.plans.titleCreate")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0 overflow-hidden">
            {/* Left Column: Basic configuration */}
            <div className="lg:col-span-5 space-y-4 overflow-y-auto pr-2">
              <div>
                <Label
                  htmlFor="name"
                  className="text-sm font-semibold text-zinc-300"
                >
                  {t("views.test.plans.planName")}{" "}
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder={t("views.test.plans.planNamePlaceholder")}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm h-10"
                  required
                />
              </div>

              <div>
                <Label
                  htmlFor="desc"
                  className="text-sm font-semibold text-zinc-300"
                >
                  {t("views.test.plans.description")}
                </Label>
                <textarea
                  id="desc"
                  placeholder={t("views.test.plans.descriptionPlaceholder")}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1.5 w-full h-24 bg-zinc-900/40 border border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm p-3 resize-none focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label
                    htmlFor="startDate"
                    className="text-sm font-semibold text-zinc-300"
                  >
                    {t("views.test.plans.startDate")}{" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative mt-1.5">
                    <Input
                      id="startDate"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm block h-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label
                    htmlFor="endDate"
                    className="text-sm font-semibold text-zinc-300"
                  >
                    {t("views.test.plans.endDate")}{" "}
                    <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative mt-1.5">
                    <Input
                      id="endDate"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-sm block h-10"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label
                  htmlFor="owner"
                  className="text-sm font-semibold text-zinc-300"
                >
                  {t("views.test.plans.owner")}
                </Label>
                <select
                  id="owner"
                  value={ownerId || ""}
                  onChange={(e) =>
                    setOwnerId(
                      e.target.value ? Number(e.target.value) : undefined,
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 text-sm text-zinc-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none h-10"
                >
                  <option value="">
                    {t("views.test.plans.ownerPlaceholder")}
                  </option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.realName || member.username}
                    </option>
                  ))}
                </select>
              </div>

              {/* Members Checklist */}
              <div>
                <Label className="text-sm font-semibold text-zinc-300 block mb-1.5">
                  {t("views.test.plans.members")}
                </Label>
                <div className="border border-zinc-800 bg-zinc-900/20 rounded-lg max-h-36 overflow-y-auto p-3 space-y-2">
                  {members.map((member) => {
                    const isChecked = memberIds.includes(member.id);
                    return (
                      <label
                        key={member.id}
                        className="flex items-center gap-2 cursor-pointer text-sm text-zinc-300 hover:text-white select-none"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleMember(member.id)}
                          className="w-4 h-4 accent-indigo-600 rounded bg-zinc-950 border-zinc-800 text-indigo-600 focus:ring-0"
                        />
                        <span>{member.realName || member.username}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Case Selection (Split View) */}
            <div className="lg:col-span-7 flex flex-col h-full border-l lg:border-zinc-800/60 lg:pl-8">
              <div className="flex items-center justify-between mb-3.5 shrink-0">
                <Label className="text-sm font-bold text-zinc-200">
                  {t("views.test.plans.linkedCases", {
                    count: selectedCaseIds.length,
                  })}
                </Label>
                {availableTestCases.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAllCases}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold focus:outline-none"
                  >
                    {availableTestCases.every((c) =>
                      selectedCaseIds.includes(c.id),
                    )
                      ? t("views.test.plans.unselectAll")
                      : t("views.test.plans.selectAll")}
                  </button>
                )}
              </div>

              {/* Selected Tags Area */}
              <div className="mb-4 shrink-0">
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                  {selectedCases.map((tc) => (
                    <div
                      key={tc.id}
                      className="flex items-center bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-1 rounded-md text-xs"
                    >
                      <span className="truncate max-w-[150px]">{tc.title}</span>
                      <button
                        type="button"
                        onClick={() => handleToggleCase(tc)}
                        className="ml-1 hover:text-indigo-200 focus:outline-none"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {selectedCases.length === 0 && (
                    <span className="text-xs text-zinc-400 italic">
                      尚未选择用例
                    </span>
                  )}
                </div>
              </div>

              {/* Case Search Input */}
              <div className="relative mb-3 shrink-0">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                <Input
                  placeholder={t("views.test.plans.searchPlaceholder")}
                  value={caseKeyword}
                  onChange={(e) => setCaseKeyword(e.target.value)}
                  className="w-full bg-zinc-900/40 border-zinc-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg text-xs pl-9 h-10"
                />
              </div>

              {/* Case Picker Box */}
              <div className="flex-1 border border-zinc-800 bg-zinc-900/10 rounded-lg overflow-y-auto min-h-0">
                {isLoadingCases ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-500"></div>
                  </div>
                ) : availableTestCases.length === 0 ? (
                  <div className="text-center py-12 text-zinc-400 text-xs">
                    <AlertCircle className="w-6 h-6 mx-auto mb-2 text-zinc-400" />
                    {t("views.test.plans.noCases")}
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-800">
                    {availableTestCases.map((c) => {
                      const isChecked = selectedCaseIds.includes(c.id);
                      return (
                        <label
                          key={c.id}
                          className={`flex items-start gap-3 p-3 cursor-pointer transition-colors ${
                            isChecked
                              ? "bg-indigo-950/20"
                              : "hover:bg-zinc-900/50"
                          }`}
                        >
                          <div className="pt-0.5">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleCase(c)}
                              className="w-4 h-4 rounded border-zinc-700 bg-zinc-900 text-indigo-500 focus:ring-indigo-500/50 focus:ring-offset-zinc-950"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-zinc-200 truncate">
                              {c.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-xs text-zinc-400">
                              <span>#{c.id}</span>
                              <span className="text-zinc-400">•</span>
                              <span>
                                {t("views.test.plans.casePriority")}:{" "}
                                {c.priority}
                              </span>
                              <span className="text-zinc-400">•</span>
                              <span>
                                {t("views.test.plans.caseType")}: {c.type}
                              </span>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="border-t border-zinc-800/60 pt-4 mt-6 shrink-0 flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="text-zinc-400 hover:text-zinc-200 border border-transparent hover:bg-zinc-900 rounded-lg"
            >
              {t("views.test.plans.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 px-6 rounded-lg transition-all active:scale-95 duration-150"
            >
              {isSaving
                ? t("views.test.plans.saving")
                : t("views.test.plans.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
