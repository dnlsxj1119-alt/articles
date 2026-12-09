import type { ReactNode } from "react";
import StepBadge from "@/components/article-input/StepBadge";
import CopyButton from "@/components/copy/CopyButton";
import {
  formatArticleCounterPerspective,
  formatCompanies,
  formatFiveLineSummary,
  formatImportance,
  formatKeywords,
  formatPersonalImpact,
  formatTechnologies,
  formatTitleAndSummary,
} from "@/lib/export/format-analysis";
import type { AnalysisKeyword, AnalysisResult, MentionType } from "@/types/analysis";

// 1단계(빠른 요약)와 2단계(심층 분석)를 나눠서 받는다. 서로 완전히 독립적으로 실행할 수 있다 —
// 2단계만 먼저 실행해도 되고(내부에서 1단계를 대신 실행해 채운다), 1단계만 보고 끝내도 된다.
type Step1Data = Pick<AnalysisResult, "title" | "summary" | "fiveLineSummary" | "keywords">;
type Step2Data = Pick<
  AnalysisResult,
  "importance" | "companies" | "technologies" | "counterPerspective" | "personalImpact"
>;

interface AnalysisResultViewProps {
  step1: Step1Data | null;
  step1Loading: boolean;
  step1Error: string | null;
  step2: Step2Data | null;
  step2Loading: boolean;
  step2Error: string | null;
  canRunStep1: boolean;
  canRunStep2: boolean;
  onRunStep1: () => void;
  onRunStep2: () => void;
  onReanalyze: () => void;
}

// 키워드는 유형과 상관없이 같은 회색 태그로 보여주고, 유형별로 한 줄씩 묶어서 보여준다.
// AI가 내놓는 순서에는 의미가 없으므로 아래 유형 순서로 정렬한다 (유형 안에서는 원래 순서 유지).
const KEYWORD_STYLE = "bg-slate-100 text-slate-700 ring-slate-200";
const KEYWORD_TYPE_ORDER: AnalysisKeyword["type"][] = ["기업", "기술", "제품", "공정", "시장", "정책", "국가", "기타"];

function groupKeywordsByType(keywords: AnalysisKeyword[]) {
  return KEYWORD_TYPE_ORDER.map((type) => ({
    type,
    names: keywords.filter((kw) => kw.type === type).map((kw) => kw.name),
  })).filter((group) => group.names.length > 0);
}

export default function AnalysisResultView({
  step1,
  step1Loading,
  step1Error,
  step2,
  step2Loading,
  step2Error,
  canRunStep1,
  canRunStep2,
  onRunStep1,
  onRunStep2,
  onReanalyze,
}: AnalysisResultViewProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* STEP 1 블록: 빠른 요약. STEP 2와는 완전히 분리된 별도 카드이며, 독립적으로 실행할 수 있다. */}
      <div
        className={`overflow-hidden rounded-xl border shadow-sm transition-colors ${
          step1 ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-white/60"
        }`}
      >
        <StepBadge step={1} label="빠른 요약" muted={!step1} />

        {step1Loading && <Step1Skeleton />}

        {!step1Loading && !step1 && step1Error && (
          <div className="p-5">
            <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm text-red-700" role="alert">
                {step1Error}
              </p>
              <button
                type="button"
                onClick={onRunStep1}
                className="self-start rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100"
              >
                1단계 분석 다시 시도
              </button>
            </div>
          </div>
        )}

        {!step1Loading && !step1 && !step1Error && (
          <RunPanel
            onRun={onRunStep1}
            canRun={canRunStep1}
            label="1단계 분석 실행하기"
            hint="제목 · 요약 · 5줄 요약 · 핵심 키워드"
          />
        )}

        {step1 && (
          <>
            {/* 1. 기사 제목 (+ 기사 제목 및 요약 복사) */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5">
              <h3 className="min-w-0 flex-1 text-lg font-bold leading-snug break-words text-slate-900">
                {step1.title}
              </h3>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <CopyButton label="복사" getText={() => formatTitleAndSummary(step1)} />
                <button
                  type="button"
                  onClick={onReanalyze}
                  disabled={step1Loading}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {step1Loading ? "분석 중..." : "다시 분석하기"}
                </button>
              </div>
            </div>

            {/* 2. 기사 내용 요약 */}
            <Section title="기사 내용 요약">
              <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700">{step1.summary}</p>
            </Section>

            {/* 3. 핵심 5줄 요약 */}
            <Section
              title="핵심 5줄 요약"
              action={<CopyButton label="복사" getText={() => formatFiveLineSummary(step1)} />}
            >
              <ol className="space-y-2 text-sm text-slate-700">
                {step1.fiveLineSummary.map((line, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-50 text-[11px] font-semibold text-indigo-500">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">
                      {/* 줄 앞의 [What]/[Why]/[How] 꼬리표만 굵게 표시한다. 꼬리표가 없는 줄(예전 저장분 포함)은 그대로. */}
                      {(() => {
                        const tag = line.match(/^\[(What|Why|How)\]\s*/i);
                        if (!tag) return line;
                        return (
                          <>
                            <span className="mr-1.5 font-semibold text-indigo-600">{tag[1]}</span>
                            {line.slice(tag[0].length)}
                          </>
                        );
                      })()}
                    </span>
                  </li>
                ))}
              </ol>
            </Section>

            {/* 4. 핵심 키워드 */}
            <Section
              title="핵심 키워드"
              last
              action={step1.keywords.length > 0 && <CopyButton label="복사" getText={() => formatKeywords(step1)} />}
            >
              {step1.keywords.length === 0 ? (
                <EmptyNote text="추출된 키워드가 없습니다." />
              ) : (
                <dl className="flex flex-col gap-2.5">
                  {groupKeywordsByType(step1.keywords).map((group) => (
                    <div key={group.type} className="flex items-start gap-3">
                      <dt className="w-8 shrink-0 pt-1 text-xs text-slate-400">{group.type}</dt>
                      <dd className="flex flex-1 flex-wrap gap-1.5">
                        {group.names.map((name, i) => (
                          <span
                            key={i}
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${KEYWORD_STYLE}`}
                          >
                            {name}
                          </span>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </Section>
          </>
        )}
      </div>

      {/* STEP 2 블록: 심층 분석. 1단계를 먼저 실행하지 않아도 이 버튼만으로 바로 실행할 수 있다
          (1단계 결과가 아직 없으면 내부적으로 1단계를 먼저 실행한 뒤 이어서 실행한다). */}
      <div
        className={`overflow-hidden rounded-xl border shadow-sm transition-colors ${
          step2 ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-white/60"
        }`}
      >
        <StepBadge step={2} label="심층 분석" muted={!step2} />

        {!step2 && !step2Loading && !step2Error && (
          <RunPanel
            onRun={onRunStep2}
            canRun={canRunStep2}
            label="심층 분석 실행하기"
            hint="왜 중요한가 · 나에게 미치는 영향 · 관련 기업·기술 · 반대 관점"
          />
        )}

        {step2Loading && <Step2Skeleton />}

        {step2Error && (
          <div className="p-5">
            <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm text-red-700" role="alert">
                {step2Error}
              </p>
              <button
                type="button"
                onClick={onRunStep2}
                className="self-start rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100"
              >
                심층 분석 다시 시도
              </button>
            </div>
          </div>
        )}

        {step2 && (
          <>
            {/* 5. 왜 중요한가 */}
            <Section title="왜 중요한가" action={<CopyButton label="복사" getText={() => formatImportance(step2)} />}>
              <div className="flex flex-col gap-3">
                {step2.importance.map((item, i) => (
                  <div key={i} className="rounded-lg border-l-2 border-indigo-200 bg-slate-50 p-3">
                    <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.description}</p>
                  </div>
                ))}
              </div>
            </Section>

            {/* 6. 나에게 미치는 영향 */}
            <Section
              title="나에게 미치는 영향"
              action={
                step2.personalImpact && (
                  <CopyButton label="복사" getText={() => formatPersonalImpact(step2)} />
                )
              }
            >
              {step2.personalImpact ? (
                <div className="flex flex-col gap-3">
                  <p className="text-sm leading-relaxed text-slate-700">{step2.personalImpact.summary}</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg bg-emerald-50/60 p-3">
                      <p className="text-xs font-semibold text-emerald-700">기회 요인</p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
                        {step2.personalImpact.opportunities.map((o, i) => (
                          <li key={i}>{o}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-lg bg-amber-50/60 p-3">
                      <p className="text-xs font-semibold text-amber-700">유의할 점</p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
                        {step2.personalImpact.risks.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyNote text="이 기사는 분석 당시 이 항목이 없었습니다." />
              )}
            </Section>

            {/* 7. 관련 기업 */}
            <Section
              title="관련 기업"
              action={step2.companies.length > 0 && <CopyButton label="복사" getText={() => formatCompanies(step2)} />}
            >
              {step2.companies.length === 0 ? (
                <EmptyNote text="관련 기업이 확인되지 않았습니다." />
              ) : (
                <ul className="flex flex-col gap-2">
                  {step2.companies.map((c, i) => (
                    <li key={i} className="rounded-lg border border-slate-100 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">{c.name}</span>
                        <MentionBadge mentionType={c.mentionType} />
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">{c.reason}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            {/* 8. 관련 기술 */}
            <Section
              title="관련 기술"
              action={
                step2.technologies.length > 0 && (
                  <CopyButton label="복사" getText={() => formatTechnologies(step2)} />
                )
              }
            >
              {step2.technologies.length === 0 ? (
                <EmptyNote text="관련 기술이 확인되지 않았습니다." />
              ) : (
                <ul className="flex flex-col gap-2">
                  {step2.technologies.map((t, i) => (
                    <li key={i} className="rounded-lg border border-slate-100 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">{t.name}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                          {t.category}
                        </span>
                        <MentionBadge mentionType={t.mentionType} />
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">{t.reason}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            {/* 9. 반대 관점 */}
            <Section
              title="반대 관점"
              last
              action={<CopyButton label="복사" getText={() => formatArticleCounterPerspective(step2)} />}
            >
              <p className="text-sm leading-relaxed text-slate-700">{step2.counterPerspective.summary}</p>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500">주요 논거</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
                    {step2.counterPerspective.arguments.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">전제 조건</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
                    {step2.counterPerspective.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Section>
          </>
        )}
      </div>
    </div>
  );
}

function RunPanel({
  onRun,
  canRun,
  label,
  hint,
}: {
  onRun: () => void;
  canRun: boolean;
  label: string;
  hint: string;
}) {
  return (
    <div className="p-5">
      <button
        type="button"
        onClick={onRun}
        disabled={!canRun}
        className="w-full rounded-lg bg-indigo-500 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
      >
        {label}
      </button>
      <p className="mt-2 text-xs text-slate-400">
        {canRun ? hint : "기사 본문을 입력하면 실행할 수 있습니다."}
      </p>
    </div>
  );
}

function Step1Skeleton() {
  return (
    <div className="animate-pulse p-5">
      <p className="mb-4 flex items-center gap-2 text-sm text-slate-500">
        <Spinner />
        1단계 분석 중입니다 (제목 · 요약 · 5줄 요약 · 키워드)...
      </p>
      <div className="h-5 w-3/4 rounded bg-slate-200" />
      <div className="mt-4 space-y-2">
        <div className="h-3.5 w-full rounded bg-slate-200" />
        <div className="h-3.5 w-full rounded bg-slate-200" />
        <div className="h-3.5 w-2/3 rounded bg-slate-200" />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[16, 12, 20, 14].map((w, i) => (
          <div key={i} className="h-6 rounded-full bg-slate-200" style={{ width: `${w * 4}px` }} />
        ))}
      </div>
    </div>
  );
}

function Step2Skeleton() {
  return (
    <div className="animate-pulse p-5">
      <p className="mb-4 flex items-center gap-2 text-sm text-slate-500">
        <Spinner />
        심층 분석 중입니다 (왜 중요한가 · 영향 · 기업·기술 · 반대 관점)...
      </p>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-lg bg-slate-100 p-3">
            <div className="h-3.5 w-1/3 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-full rounded bg-slate-200" />
            <div className="mt-1.5 h-3 w-4/5 rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <span
      className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-400"
      aria-hidden="true"
    />
  );
}

function Section({
  title,
  children,
  last,
  action,
}: {
  title: string;
  children: ReactNode;
  last?: boolean;
  action?: ReactNode;
}) {
  return (
    <div
      data-section-anchor
      className={`p-5 ${last ? "" : "border-b border-slate-100"}`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-slate-700">{title}</h4>
        {action}
      </div>
      {children}
    </div>
  );
}

function EmptyNote({ text }: { text: string }) {
  return <p className="text-sm text-slate-400">{text}</p>;
}

function MentionBadge({ mentionType }: { mentionType: MentionType }) {
  const isDirect = mentionType === "direct";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
        isDirect ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"
      }`}
    >
      {isDirect ? "기사에 직접 언급" : "AI 추론"}
    </span>
  );
}
