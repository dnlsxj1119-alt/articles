import type { ReactNode } from "react";
import CopyButton from "@/components/copy/CopyButton";
import {
  formatArticleCounterPerspective,
  formatCompanies,
  formatFiveLineSummary,
  formatImportance,
  formatKeywords,
  formatTechnologies,
  formatTitleAndSummary,
} from "@/lib/export/format-analysis";
import type { AnalysisKeyword, AnalysisResult, MentionType } from "@/types/analysis";

interface AnalysisResultViewProps {
  result: AnalysisResult;
  onReanalyze: () => void;
  isLoading: boolean;
}

const KEYWORD_TYPE_STYLE: Record<AnalysisKeyword["type"], string> = {
  기업: "bg-blue-50 text-blue-700 ring-blue-200",
  기술: "bg-violet-50 text-violet-700 ring-violet-200",
  정책: "bg-amber-50 text-amber-700 ring-amber-200",
  국가: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  시장: "bg-pink-50 text-pink-700 ring-pink-200",
  제품: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  공정: "bg-orange-50 text-orange-700 ring-orange-200",
  기타: "bg-slate-100 text-slate-600 ring-slate-200",
};

export default function AnalysisResultView({ result, onReanalyze, isLoading }: AnalysisResultViewProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* 1. 기사 제목 (+ 기사 제목 및 요약 복사) */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5">
        <h3 className="min-w-0 flex-1 text-lg font-bold leading-snug break-words text-slate-900">
          {result.title}
        </h3>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <CopyButton label="복사" getText={() => formatTitleAndSummary(result)} />
          <button
            type="button"
            onClick={onReanalyze}
            disabled={isLoading}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "분석 중..." : "다시 분석하기"}
          </button>
        </div>
      </div>

      {/* 2. 기사 내용 요약 */}
      <Section title="기사 내용 요약">
        <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700">{result.summary}</p>
      </Section>

      {/* 3. 핵심 5줄 요약 */}
      <Section title="핵심 5줄 요약" action={<CopyButton label="복사" getText={() => formatFiveLineSummary(result)} />}>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
          {result.fiveLineSummary.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      </Section>

      {/* 4. 왜 중요한가 */}
      <Section title="왜 중요한가" action={<CopyButton label="복사" getText={() => formatImportance(result)} />}>
        <div className="flex flex-col gap-3">
          {result.importance.map((item, i) => (
            <div key={i} className="rounded-lg bg-slate-50 p-3">
              <p className="text-sm font-semibold text-slate-800">{item.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* 5. 핵심 키워드 */}
      <Section
        title="핵심 키워드"
        action={
          result.keywords.length > 0 && <CopyButton label="복사" getText={() => formatKeywords(result)} />
        }
      >
        {result.keywords.length === 0 ? (
          <EmptyNote text="추출된 키워드가 없습니다." />
        ) : (
          <div className="flex flex-wrap gap-2">
            {result.keywords.map((kw, i) => (
              <span
                key={i}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${KEYWORD_TYPE_STYLE[kw.type]}`}
              >
                {kw.name}
                <span className="text-[10px] opacity-70">· {kw.type}</span>
              </span>
            ))}
          </div>
        )}
      </Section>

      {/* 6. 관련 기업 */}
      <Section
        title="관련 기업"
        action={
          result.companies.length > 0 && <CopyButton label="복사" getText={() => formatCompanies(result)} />
        }
      >
        {result.companies.length === 0 ? (
          <EmptyNote text="관련 기업이 확인되지 않았습니다." />
        ) : (
          <ul className="flex flex-col gap-2">
            {result.companies.map((c, i) => (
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

      {/* 7. 관련 기술 */}
      <Section
        title="관련 기술"
        action={
          result.technologies.length > 0 && (
            <CopyButton label="복사" getText={() => formatTechnologies(result)} />
          )
        }
      >
        {result.technologies.length === 0 ? (
          <EmptyNote text="관련 기술이 확인되지 않았습니다." />
        ) : (
          <ul className="flex flex-col gap-2">
            {result.technologies.map((t, i) => (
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

      {/* 8. 반대 관점 */}
      <Section
        title="반대 관점"
        last
        action={<CopyButton label="복사" getText={() => formatArticleCounterPerspective(result)} />}
      >
        <p className="text-sm leading-relaxed text-slate-700">{result.counterPerspective.summary}</p>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold text-slate-500">주요 논거</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
              {result.counterPerspective.arguments.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">전제 조건</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-slate-700">
              {result.counterPerspective.assumptions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>
    </div>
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
    <div className={`p-5 ${last ? "" : "border-b border-slate-100"}`}>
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
