"use client";

import { useState } from "react";
import { extractArticle } from "@/lib/api/extract-article";
import type { ExtractArticleResponse } from "@/types/url-extract";

interface UrlInputFormProps {
  onExtracted: (result: ExtractArticleResponse) => void;
  onSwitchToTextTab: () => void;
}

export default function UrlInputForm({ onExtracted, onSwitchToTextTab }: UrlInputFormProps) {
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractionFailed, setExtractionFailed] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isLoading) return; // 중복 클릭 방지

    if (!url.trim()) {
      setError("기사 URL을 입력해주세요.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setExtractionFailed(false);

    // URL은 서버(/api/extract-article)가 대신 요청한다. 브라우저에서 외부 URL로 직접 fetch하지 않는다.
    const result = await extractArticle(url.trim());

    if (result.error) {
      setError(result.error.message);
      setExtractionFailed(result.error.code === "extraction_failed");
    } else {
      onExtracted(result.data);
      onSwitchToTextTab();
    }

    setIsLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="article-url" className="text-sm font-medium text-slate-700">
          기사 URL
        </label>
        <input
          id="article-url"
          type="text"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={isLoading}
          placeholder="https://example.com/article/123"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 disabled:bg-slate-50 disabled:text-slate-400"
        />
      </div>

      {error && (
        <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
          {extractionFailed && (
            <button
              type="button"
              onClick={onSwitchToTextTab}
              className="self-start rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100"
            >
              직접 입력으로 전환
            </button>
          )}
        </div>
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
        {isLoading ? "본문 가져오는 중..." : "본문 가져오기"}
      </button>
    </form>
  );
}
