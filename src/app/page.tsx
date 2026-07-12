"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import ArticleInputTabs from "@/components/article-input/ArticleInputTabs";
import AnalysisResultView from "@/components/article-input/AnalysisResultView";
import OpinionSection from "@/components/article-input/OpinionSection";
import CopyButton from "@/components/copy/CopyButton";
import SaveButton, { type SaveStatus } from "@/components/save/SaveButton";
import { getArticle } from "@/lib/api/articles";
import { formatFullMarkdown, formatFullPlainText } from "@/lib/export/format-analysis";
import type { AnalysisResult, AnalyzeArticleErrorResponse } from "@/types/analysis";
import type { OpinionCounterResult } from "@/types/opinion";
import type { ArticleInputType } from "@/types/saved-article";
import type { ArticleSourceMetadata, ExtractArticleResponse } from "@/types/url-extract";

const CLIENT_TIMEOUT_MS = 60_000;

const EMPTY_SOURCE_METADATA: ArticleSourceMetadata = {
  sourceUrl: null,
  finalUrl: null,
  sourceName: null,
  publishedAt: null,
  author: null,
  extractionMethod: null,
};

function buildOpinionSnapshot(
  opinion: string,
  expandQuestions: string[] | null,
  counterResult: OpinionCounterResult | null,
): string {
  return JSON.stringify({ opinion, expandQuestions, counterResult });
}

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [analyzedContent, setAnalyzedContent] = useState("");

  const [inputType, setInputType] = useState<ArticleInputType>("text");
  const [sourceMetadata, setSourceMetadata] = useState<ArticleSourceMetadata>(EMPTY_SOURCE_METADATA);

  const [opinion, setOpinion] = useState("");
  const [expandQuestions, setExpandQuestions] = useState<string[] | null>(null);
  const [counterResult, setCounterResult] = useState<OpinionCounterResult | null>(null);

  const [savedId, setSavedId] = useState<string | null>(null);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string | null>(null);
  // ?load=<id>로 이미 처리(성공/실패)한 id. searchParams는 렌더 중 바로 읽을 수 있으므로
  // 별도의 "로딩 시작" 상태 없이, loadId와 이 값의 비교만으로 로딩 여부를 도출한다.
  const [loadedArticleId, setLoadedArticleId] = useState<string | null>(null);

  const loadId = searchParams.get("load");
  const isLoadingSaved = loadId !== null && loadId !== loadedArticleId;

  const currentSnapshot = useMemo(
    () => buildOpinionSnapshot(opinion, expandQuestions, counterResult),
    [opinion, expandQuestions, counterResult],
  );
  const saveStatus: SaveStatus =
    savedId === null ? "unsaved" : currentSnapshot === lastSavedSnapshot ? "saved" : "dirty";

  // 사용자가 본문 직접 입력 탭에서 제목/본문을 손으로 고치면, 지금까지의 URL 출처 메타데이터는
  // 더는 정확히 들어맞는다고 보장할 수 없으므로 "직접 입력"으로 되돌리고 저장 상태도 초기화한다.
  // (URL 추출 결과를 채워 넣을 때 쓰는 handleExtracted는 이 함수를 거치지 않고 상태를 직접 설정한다.)
  function handleManualTitleChange(value: string) {
    setTitle(value);
    if (inputType !== "text") {
      setInputType("text");
      setSourceMetadata(EMPTY_SOURCE_METADATA);
      setSavedId(null);
      setLastSavedSnapshot(null);
    }
  }

  function handleManualContentChange(value: string) {
    setContent(value);
    if (inputType !== "text") {
      setInputType("text");
      setSourceMetadata(EMPTY_SOURCE_METADATA);
      setSavedId(null);
      setLastSavedSnapshot(null);
    }
  }

  function handleExtracted(extracted: ExtractArticleResponse) {
    setTitle(extracted.title ?? "");
    setContent(extracted.content);
    setInputType("url");
    setSourceMetadata({
      sourceUrl: extracted.sourceUrl,
      finalUrl: extracted.finalUrl,
      sourceName: extracted.sourceName,
      publishedAt: extracted.publishedAt,
      author: extracted.author,
      extractionMethod: extracted.extractionMethod,
    });
    // 새 URL을 추출했으므로 이전 기사에 대한 의견/파생 결과와 저장 상태를 초기화한다.
    setOpinion("");
    setExpandQuestions(null);
    setCounterResult(null);
    setSavedId(null);
    setLastSavedSnapshot(null);
  }

  // ?load=<id> 로 들어오면 저장된 기사를 불러와 화면에 복원한다.
  useEffect(() => {
    if (!loadId || loadId === loadedArticleId) return;

    let cancelled = false;

    getArticle(loadId).then((res) => {
      if (cancelled) return;
      setLoadedArticleId(loadId);

      if (res.error) {
        setError(res.error.message);
        return;
      }

      const saved = res.data;
      setError(null);
      setTitle(saved.analysis.title);
      setContent(saved.originalContent);
      setAnalyzedContent(saved.originalContent);
      setResult(saved.analysis);
      setInputType(saved.inputType);
      setSourceMetadata({
        sourceUrl: saved.sourceUrl,
        finalUrl: saved.finalUrl,
        sourceName: saved.sourceName,
        publishedAt: saved.publishedAt,
        author: saved.author,
        extractionMethod: saved.extractionMethod,
      });
      setOpinion(saved.opinion);
      setExpandQuestions(saved.expandQuestions);
      setCounterResult(saved.counterResult);
      setSavedId(saved.id);
      setLastSavedSnapshot(buildOpinionSnapshot(saved.opinion, saved.expandQuestions, saved.counterResult));
      router.replace("/");
    });

    return () => {
      cancelled = true;
    };
  }, [loadId, loadedArticleId, router]);

  async function handleAnalyze() {
    if (isLoading) return; // 중복 클릭 방지

    setIsLoading(true);
    setError(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

    try {
      const res = await fetch("/api/analyze-article", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
        signal: controller.signal,
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json) {
        const message =
          (json as AnalyzeArticleErrorResponse | null)?.error?.message ??
          "분석 요청이 실패했습니다. 잠시 후 다시 시도해주세요.";
        setError(message);
        return;
      }

      setResult(json.data as AnalysisResult);
      setAnalyzedContent(content);
      // 새로 분석한 기사이므로 이전 기사에 대한 의견/파생 결과와 저장 상태를 초기화한다.
      // inputType/sourceMetadata는 건드리지 않는다 — 지금 분석 중인 내용의 출처(직접 입력인지,
      // 어떤 URL에서 왔는지)를 그대로 유지해야 저장 시 올바르게 반영된다.
      setOpinion("");
      setExpandQuestions(null);
      setCounterResult(null);
      setSavedId(null);
      setLastSavedSnapshot(null);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("요청 시간이 초과되었습니다. 잠시 후 다시 시도해주세요.");
      } else {
        setError("네트워크 연결을 확인해주세요.");
      }
    } finally {
      clearTimeout(timeoutId);
      setIsLoading(false);
    }
  }

  const showResult = !isLoading && !isLoadingSaved && !error && result;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">산업 뉴스 분석</h1>
          <p className="mt-1 text-sm text-slate-500">
            기사를 입력하면 AI가 핵심 요약과 산업적 의미를 분석해드립니다.
          </p>
        </div>
        <Link
          href="/saved"
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
        >
          저장된 기사 보기
        </Link>
      </header>

      <main className="grid flex-1 grid-cols-1 gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-slate-700">기사 입력</h2>
          <ArticleInputTabs
            title={title}
            content={content}
            onTitleChange={handleManualTitleChange}
            onContentChange={handleManualContentChange}
            onExtracted={handleExtracted}
            sourceMetadata={inputType === "url" ? sourceMetadata : null}
            onSubmit={handleAnalyze}
            isLoading={isLoading}
          />
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-700">분석 결과</h2>
            {showResult && (
              <div className="flex flex-wrap gap-2">
                <SaveButton
                  status={saveStatus}
                  savedId={savedId}
                  articleContent={analyzedContent}
                  analysis={result}
                  inputType={inputType}
                  sourceMetadata={sourceMetadata}
                  opinion={opinion}
                  expandQuestions={expandQuestions}
                  counterResult={counterResult}
                  currentSnapshot={currentSnapshot}
                  onSaved={(id, snapshot) => {
                    setSavedId(id);
                    setLastSavedSnapshot(snapshot);
                  }}
                />
                <CopyButton
                  label="전체 복사"
                  getText={() => formatFullPlainText({ result, opinion, expandQuestions, counterResult })}
                />
                <CopyButton
                  label="Markdown 복사"
                  getText={() => formatFullMarkdown({ result, opinion, expandQuestions, counterResult })}
                />
              </div>
            )}
          </div>

          {(isLoading || isLoadingSaved) && (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 p-10 text-center">
              <span
                className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
                aria-hidden="true"
              />
              <p className="text-sm text-slate-500">
                {isLoadingSaved ? "저장된 기사를 불러오고 있습니다..." : "AI가 기사를 분석하고 있습니다..."}
              </p>
            </div>
          )}

          {!isLoading && !isLoadingSaved && error && (
            <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-6">
              <p className="text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={handleAnalyze}
                className="self-start rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100"
              >
                다시 시도
              </button>
            </div>
          )}

          {showResult && (
            <div className="flex flex-col gap-6">
              <AnalysisResultView result={result} onReanalyze={handleAnalyze} isLoading={isLoading} />
              <OpinionSection
                articleContent={analyzedContent}
                opinion={opinion}
                onOpinionChange={setOpinion}
                expandQuestions={expandQuestions}
                onExpandQuestionsChange={setExpandQuestions}
                counterResult={counterResult}
                onCounterResultChange={setCounterResult}
              />
            </div>
          )}

          {!isLoading && !isLoadingSaved && !error && !result && (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">
              기사를 입력하고 &quot;분석하기&quot;를 눌러주세요.
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}
