"use client";

import { useState } from "react";
import StepBadge from "@/components/article-input/StepBadge";
import CopyButton from "@/components/copy/CopyButton";
import { MIN_OPINION_LENGTH } from "@/lib/constants";
import { formatExpandQuestions, formatMyOpinion, formatOpinionCounter } from "@/lib/export/format-analysis";
import type { AnalyzeArticleErrorResponse } from "@/types/analysis";
import type { OpinionCounterResult } from "@/types/opinion";

interface OpinionSectionProps {
  articleContent: string;
  opinion: string;
  onOpinionChange: (value: string) => void;
  expandQuestions: string[] | null;
  onExpandQuestionsChange: (value: string[] | null) => void;
  counterResult: OpinionCounterResult | null;
  onCounterResultChange: (value: OpinionCounterResult | null) => void;
}

type ActionKey = "refine" | "expand" | "counter";

const ACTION_ENDPOINT: Record<ActionKey, string> = {
  refine: "/api/opinion/refine",
  expand: "/api/opinion/expand",
  counter: "/api/opinion/counter",
};

const ACTION_LABEL: Record<ActionKey, string> = {
  refine: "문장 다듬기",
  expand: "생각 확장하기",
  counter: "내 의견에 대한 반론 생성",
};

const ACTION_LOADING_LABEL: Record<ActionKey, string> = {
  refine: "다듬는 중...",
  expand: "질문 만드는 중...",
  counter: "반론 생성 중...",
};

export default function OpinionSection({
  articleContent,
  opinion,
  onOpinionChange,
  expandQuestions,
  onExpandQuestionsChange,
  counterResult,
  onCounterResultChange,
}: OpinionSectionProps) {
  const [activeAction, setActiveAction] = useState<ActionKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasArticleContent = articleContent.trim().length > 0;
  const canRunAction =
    hasArticleContent && opinion.trim().length >= MIN_OPINION_LENGTH && activeAction === null;

  async function runAction(action: ActionKey) {
    if (!canRunAction) return; // 중복 클릭 방지 + 의견 비어있을 때 방지

    setActiveAction(action);
    setError(null);

    try {
      const res = await fetch(ACTION_ENDPOINT[action], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleContent, opinion }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json) {
        const message =
          (json as AnalyzeArticleErrorResponse | null)?.error?.message ??
          "요청이 실패했습니다. 잠시 후 다시 시도해주세요.";
        setError(message);
        return;
      }

      if (action === "refine") {
        onOpinionChange(json.data.refinedText as string);
      } else if (action === "expand") {
        onExpandQuestionsChange(json.data.questions as string[]);
      } else {
        onCounterResultChange(json.data as OpinionCounterResult);
      }
    } catch {
      setError("네트워크 연결을 확인해주세요.");
    } finally {
      setActiveAction(null);
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <StepBadge step={3} label="내 의견" />

      <div className="p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-slate-700">내 의견</h4>
          {opinion.trim().length > 0 && (
            <CopyButton label="복사" getText={() => formatMyOpinion(opinion)} />
          )}
        </div>
        <textarea
          value={opinion}
          onChange={(e) => onOpinionChange(e.target.value)}
          disabled={activeAction !== null}
          placeholder="이 기사에 대한 당신의 생각을 자유롭게 적어보세요."
          rows={6}
          className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 disabled:bg-slate-50 disabled:text-slate-400"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {(["refine", "expand", "counter"] as ActionKey[]).map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => runAction(action)}
              disabled={!canRunAction}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400 disabled:opacity-100"
            >
              {activeAction === action ? ACTION_LOADING_LABEL[action] : ACTION_LABEL[action]}
            </button>
          ))}
        </div>

        {!hasArticleContent && (
          <p className="mt-2 text-xs text-slate-400">기사 본문을 입력하면 AI 도구를 사용할 수 있습니다.</p>
        )}
        {hasArticleContent && opinion.trim().length === 0 && (
          <p className="mt-2 text-xs text-slate-400">의견을 입력하면 AI 도구를 사용할 수 있습니다.</p>
        )}

        {error && (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>

      {expandQuestions && (
        <div className="border-t border-slate-100 p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h5 className="text-sm font-semibold text-slate-700">더 생각해볼 질문</h5>
            <CopyButton label="복사" getText={() => formatExpandQuestions(expandQuestions)} />
          </div>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
            {expandQuestions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ol>
        </div>
      )}

      {counterResult && (
        <div className="border-t border-slate-100 p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h5 className="text-sm font-semibold text-slate-700">내 의견에 대한 반론</h5>
            <CopyButton label="복사" getText={() => formatOpinionCounter(counterResult)} />
          </div>

          <p className="text-sm leading-relaxed text-slate-700">{counterResult.opinionSummary}</p>

          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">주장이 성립하기 위한 전제</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
                {counterResult.premises.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">반대 측이 문제 삼을 수 있는 부분</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
                {counterResult.challengePoints.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">대안적 해석</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
                {counterResult.alternativeInterpretations.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">추가로 확인해야 할 정보</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
                {counterResult.infoToVerify.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
