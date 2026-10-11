"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import ArticleInputTabs from "@/components/article-input/ArticleInputTabs";
import AnalysisResultView from "@/components/article-input/AnalysisResultView";
import OpinionSection from "@/components/article-input/OpinionSection";
import CopyButton from "@/components/copy/CopyButton";
import SaveButton, { type SaveStatus } from "@/components/save/SaveButton";
import { getArticle } from "@/lib/api/articles";
import { analyzeArticleStep1, analyzeArticleStep2 } from "@/lib/api/analyze-article";
import { MIN_ARTICLE_LENGTH } from "@/lib/constants";
import { formatFullMarkdown, formatFullPlainText } from "@/lib/export/format-analysis";
import type { AnalysisResult, AnalysisStep1Result } from "@/types/analysis";

// 저장된 기사를 불러올 때는 personalImpact 필드가 생기기 전에 저장된 기사일 수 있어 null일 수 있다
// (AnalysisStep2Result는 항상 채워지는 새 분석 결과 전용이라 이 경우를 표현하지 못한다).
type Step2State = Pick<
  AnalysisResult,
  "importance" | "companies" | "technologies" | "counterPerspective" | "personalImpact"
>;
import type { OpinionCounterResult } from "@/types/opinion";
import type { ArticleInputType } from "@/types/saved-article";
import type { ArticleSourceMetadata, ExtractArticleResponse } from "@/types/url-extract";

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
  // 분석은 1단계(빠른 요약)와 2단계(심층 분석)로 나눠 순차 호출한다 —
  // 1단계가 끝나는 대로 화면에 보여줘서 체감 대기시간을 줄인다.
  const [step1, setStep1] = useState<AnalysisStep1Result | null>(null);
  const [step2, setStep2] = useState<Step2State | null>(null);
  const [step2Loading, setStep2Loading] = useState(false);
  const [step2Error, setStep2Error] = useState<string | null>(null);
  const [analyzedContent, setAnalyzedContent] = useState("");
  // 2단계 요청 시 입력창의 현재 값이 아니라 1단계 분석에 실제로 쓰인 제목을 그대로 보낸다.
  const [analyzedTitle, setAnalyzedTitle] = useState<string | undefined>(undefined);

  // 저장/전체 복사 등은 두 단계가 모두 끝난 완전한 결과가 있어야 의미가 있다.
  const result: AnalysisResult | null = useMemo(
    () => (step1 && step2 ? { ...step1, ...step2 } : null),
    [step1, step2],
  );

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
      // 저장된 기사는 이미 완전한 결과이므로 1/2단계 구분 없이 그대로 채운다.
      const { title: aTitle, summary, fiveLineSummary, keywords, ...rest } = saved.analysis;
      setStep1({ title: aTitle, summary, fiveLineSummary, keywords });
      setStep2(rest);
      setStep2Loading(false);
      setStep2Error(null);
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

  const canAnalyze = content.trim().length >= MIN_ARTICLE_LENGTH;
  // STEP 2는 STEP 1을 먼저 실행하지 않아도 바로 실행할 수 있다 — 이미 캐시된 1단계
  // 결과가 있으면 그대로 재사용하고, 없으면 canRunStep2가 이를 대신 실행할 수 있는지를 나타낸다.
  const canRunStep2 = Boolean(step1) || canAnalyze;

  // 1단계(빠른 요약)의 실제 실행부. STEP 1 버튼("분석하기"/"다시 분석하기")과, STEP 2를
  // 캐시된 1단계 결과 없이 바로 실행할 때(ensureStep1) 공통으로 쓰인다.
  async function runStep1(): Promise<{ step1: AnalysisStep1Result; content: string; title: string } | null> {
    if (content.trim().length < MIN_ARTICLE_LENGTH) {
      setError(`기사 본문을 최소 ${MIN_ARTICLE_LENGTH}자 이상 입력해주세요.`);
      return null;
    }

    setIsLoading(true);
    setError(null);
    setStep1(null);
    setStep2(null);
    setStep2Loading(false);
    setStep2Error(null);

    const res = await analyzeArticleStep1({ title, content });

    if (res.error) {
      setError(res.error.message);
      setIsLoading(false);
      return null;
    }

    setStep1(res.data);
    setAnalyzedContent(content);
    setAnalyzedTitle(title);
    // 새로 분석한 기사이므로 이전 기사에 대한 의견/파생 결과와 저장 상태를 초기화한다.
    // inputType/sourceMetadata는 건드리지 않는다 — 지금 분석 중인 내용의 출처(직접 입력인지,
    // 어떤 URL에서 왔는지)를 그대로 유지해야 저장 시 올바르게 반영된다.
    setOpinion("");
    setExpandQuestions(null);
    setCounterResult(null);
    setSavedId(null);
    setLastSavedSnapshot(null);
    setIsLoading(false);

    return { step1: res.data, content, title };
  }

  // STEP 1 블록의 버튼("1단계 분석 실행하기"/"다시 분석하기")에서 직접 호출된다.
  async function handleAnalyzeStep1() {
    if (isLoading) return; // 중복 클릭 방지
    await runStep1();
  }

  // 이미 1단계 결과가 있으면 그대로 재사용하고, 없으면 새로 실행한다.
  // STEP 2를 STEP 1 없이 바로 눌렀을 때 그 자리에서 1단계까지 대신 처리하기 위함이다.
  async function ensureStep1(): Promise<{ step1: AnalysisStep1Result; content: string; title?: string } | null> {
    if (step1) return { step1, content: analyzedContent, title: analyzedTitle };
    return runStep1();
  }

  // 2단계(심층 분석)는 "심층 분석 실행하기" 버튼을 눌렀을 때 호출된다. 1단계를 먼저
  // 실행해두지 않았다면 이 함수가 내부적으로 1단계까지 대신 실행한 뒤 이어서 실행한다.
  async function handleAnalyzeStep2() {
    if (isLoading || step2Loading) return; // 중복 클릭 방지

    setStep2Loading(true);
    setStep2Error(null);

    const prepared = await ensureStep1();
    if (!prepared) {
      setStep2Error("1단계 분석에 실패해 심층 분석을 진행할 수 없습니다.");
      setStep2Loading(false);
      return;
    }

    const res = await analyzeArticleStep2({
      title: prepared.title,
      content: prepared.content,
      step1: prepared.step1,
    });

    if (res.error) {
      setStep2Error(res.error.message);
      setStep2Loading(false);
      return;
    }

    setStep2(res.data);
    setStep2Loading(false);
  }

  const showResult = !isLoadingSaved && result;

  return (
    // 넓은 화면(lg)에서는 페이지 전체를 뷰포트 높이(상단 헤더 53px 제외)에 고정하고,
    // 왼쪽(기사 입력·내 의견)과 오른쪽(분석 결과)이 각자 따로 스크롤되도록 한다.
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-8 lg:h-[calc(100dvh-53px)] lg:flex-none lg:overflow-hidden lg:pb-0">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">산업 뉴스 분석</h1>
        <p className="mt-1 text-sm text-slate-500">
          기사를 입력하면 AI가 핵심 요약과 산업적 의미를 분석해드립니다.
        </p>
      </header>

      <main className="grid flex-1 grid-cols-1 gap-8 lg:min-h-0 lg:grid-cols-2">
        <section className="lg:min-h-0 lg:overflow-y-auto lg:pb-8 lg:pr-2">
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                기사 입력
              </h2>
              <ArticleInputTabs
                title={title}
                content={content}
                onTitleChange={handleManualTitleChange}
                onContentChange={handleManualContentChange}
                onExtracted={handleExtracted}
                sourceMetadata={inputType === "url" ? sourceMetadata : null}
                onSubmit={handleAnalyzeStep1}
                isLoading={isLoading}
              />
            </div>

            {/* STEP 3: 내 의견. 1/2단계 분석 여부와 무관하게 기사 본문만 있으면 바로 쓸 수 있다. */}
            <OpinionSection
              articleContent={content}
              opinion={opinion}
              onOpinionChange={setOpinion}
              expandQuestions={expandQuestions}
              onExpandQuestionsChange={setExpandQuestions}
              counterResult={counterResult}
              onCounterResultChange={setCounterResult}
            />
          </div>
        </section>

        <section className="lg:min-h-0 lg:overflow-y-auto lg:pb-8 lg:pr-2">
          <div className="sticky top-0 z-10 -mx-1 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50/90 px-1 py-2 backdrop-blur">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">분석 결과</h2>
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

          {isLoadingSaved ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 p-10 text-center">
              <span
                className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-400"
                aria-hidden="true"
              />
              <p className="text-sm text-slate-500">저장된 기사를 불러오고 있습니다...</p>
            </div>
          ) : (
            <AnalysisResultView
              step1={step1}
              step1Loading={isLoading}
              step1Error={error}
              step2={step2}
              step2Loading={step2Loading}
              step2Error={step2Error}
              canRunStep1={canAnalyze}
              canRunStep2={canRunStep2}
              onRunStep1={handleAnalyzeStep1}
              onRunStep2={handleAnalyzeStep2}
              onReanalyze={handleAnalyzeStep1}
            />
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
