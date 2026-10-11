"use client";

import { useState } from "react";
import { MIN_ARTICLE_LENGTH } from "@/lib/constants";

interface TextInputFormProps {
  title: string;
  content: string;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
}

export default function TextInputForm({
  title,
  content,
  onTitleChange,
  onContentChange,
  onSubmit,
  isLoading,
}: TextInputFormProps) {
  const [validationError, setValidationError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (isLoading) return; // 중복 클릭 방지

    if (content.trim().length < MIN_ARTICLE_LENGTH) {
      setValidationError(`기사 본문을 최소 ${MIN_ARTICLE_LENGTH}자 이상 입력해주세요.`);
      return;
    }

    setValidationError(null);
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="article-title" className="text-sm font-medium text-slate-700">
          기사 제목 <span className="font-normal text-slate-400">(선택)</span>
        </label>
        <input
          id="article-title"
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          disabled={isLoading}
          placeholder="비워두면 본문을 바탕으로 AI가 제목을 생성합니다."
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 disabled:bg-slate-50 disabled:text-slate-400"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="article-content" className="text-sm font-medium text-slate-700">
          기사 본문 <span className="font-normal text-slate-400">(필수)</span>
        </label>
        <textarea
          id="article-content"
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
          disabled={isLoading}
          placeholder="기사 본문 전체를 붙여넣어 주세요."
          rows={12}
          className="resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 disabled:bg-slate-50 disabled:text-slate-400"
        />
        <span className="text-right text-xs text-slate-400">{content.length}자</span>
      </div>

      {validationError && (
        <p className="text-sm text-red-600" role="alert">
          {validationError}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="inline-flex items-center gap-2 self-start rounded-lg bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
      >
        {isLoading && (
          <span
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
            aria-hidden="true"
          />
        )}
        {isLoading ? "분석 중..." : "분석하기"}
      </button>
    </form>
  );
}
