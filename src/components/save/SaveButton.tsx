"use client";

import { useState } from "react";
import { createArticle, updateArticle } from "@/lib/api/articles";
import type { AnalysisResult } from "@/types/analysis";
import type { OpinionCounterResult } from "@/types/opinion";
import type { ArticleInputType } from "@/types/saved-article";
import type { ArticleSourceMetadata } from "@/types/url-extract";

export type SaveStatus = "unsaved" | "saved" | "dirty";

interface SaveButtonProps {
  status: SaveStatus;
  savedId: string | null;
  articleContent: string;
  analysis: AnalysisResult;
  inputType: ArticleInputType;
  sourceMetadata: ArticleSourceMetadata;
  opinion: string;
  expandQuestions: string[] | null;
  counterResult: OpinionCounterResult | null;
  // 저장/업데이트 성공 시 새 id와, 지금 이 순간의 상태를 나타내는 스냅샷 문자열을 부모에 알린다.
  // 스냅샷은 부모가 만든 값을 그대로 돌려주므로 dirty 판정 로직이 두 곳에서 어긋날 일이 없다.
  currentSnapshot: string;
  onSaved: (id: string, snapshot: string) => void;
}

const LABEL: Record<SaveStatus, string> = {
  unsaved: "저장",
  saved: "저장됨",
  dirty: "저장 내용 업데이트",
};

export default function SaveButton({
  status,
  savedId,
  articleContent,
  analysis,
  inputType,
  sourceMetadata,
  opinion,
  expandQuestions,
  counterResult,
  currentSnapshot,
  onSaved,
}: SaveButtonProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "info" | "error"; message: string } | null>(
    null,
  );

  const disabled = isSaving || status === "saved";

  async function handleClick() {
    if (disabled) return;

    setIsSaving(true);
    setFeedback(null);

    try {
      if (savedId === null) {
        const result = await createArticle({
          originalContent: articleContent,
          analysis,
          inputType,
          ...sourceMetadata,
          opinion: opinion.trim() || undefined,
          expandQuestions: expandQuestions ?? undefined,
          counterResult: counterResult ?? undefined,
        });

        if (result.error) {
          if (result.error.code === "duplicate_article" && result.error.existingId) {
            // 이미 저장된 기사 -> 새로 만들지 않고 기존 id를 채택한다. 스냅샷은 일부러 불일치시켜서
            // "저장 내용 업데이트" 버튼이 뜨게 하고, 사용자가 원하면 현재 의견을 그 기록에 반영할 수 있게 한다.
            onSaved(result.error.existingId, "");
            setFeedback({ type: "info", message: result.error.message });
          } else {
            setFeedback({ type: "error", message: result.error.message });
          }
          return;
        }

        onSaved(result.data.id, currentSnapshot);
        setFeedback({ type: "success", message: "저장되었습니다." });
      } else {
        const result = await updateArticle(savedId, {
          opinion: opinion.trim() ? opinion : null,
          expandQuestions,
          counterResult,
        });

        if (result.error) {
          setFeedback({ type: "error", message: result.error.message });
          return;
        }

        onSaved(savedId, currentSnapshot);
        setFeedback({ type: "success", message: "저장 내용을 업데이트했습니다." });
      }
    } catch {
      setFeedback({ type: "error", message: "네트워크 연결을 확인해주세요." });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSaving ? "저장 중..." : LABEL[status]}
      </button>
      {feedback && (
        <span
          role="status"
          className={`text-xs ${
            feedback.type === "success"
              ? "text-emerald-600"
              : feedback.type === "info"
                ? "text-amber-600"
                : "text-red-600"
          }`}
        >
          {feedback.message}
        </span>
      )}
    </span>
  );
}
