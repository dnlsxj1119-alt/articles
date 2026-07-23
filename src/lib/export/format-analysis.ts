import type { AnalysisResult, MentionType } from "@/types/analysis";
import type { OpinionCounterResult } from "@/types/opinion";

// 결과 복사 기능에서 다루는 모든 데이터를 한 곳에 모은 스냅샷.
// 기존 타입(AnalysisResult, OpinionCounterResult)을 그대로 재사용한다.
export interface ExportSnapshot {
  result: AnalysisResult;
  opinion: string;
  expandQuestions: string[] | null;
  counterResult: OpinionCounterResult | null;
}

function mentionLabel(mentionType: MentionType): string {
  return mentionType === "direct" ? "기사에 직접 언급" : "AI 추론";
}

// ---------------------------------------------------------------------------
// 개별 섹션 원문 (헤더 없이 내용만) — 카드별 "복사" 버튼에서 그대로 사용한다.
// 분석이 1/2단계로 나뉘어 있으므로, 각 함수는 실제로 쓰는 필드만 Pick으로 받는다
// (1단계 결과만 있어도, 2단계 결과만 있어도 그대로 넘길 수 있게).
// ---------------------------------------------------------------------------

export function formatTitleAndSummary(result: Pick<AnalysisResult, "title" | "summary">): string {
  return `${result.title}\n\n${result.summary}`;
}

export function formatFiveLineSummary(result: Pick<AnalysisResult, "fiveLineSummary">): string {
  return result.fiveLineSummary.map((line, i) => `${i + 1}. ${line}`).join("\n");
}

export function formatImportance(result: Pick<AnalysisResult, "importance">): string {
  return result.importance.map((item) => `${item.title}\n${item.description}`).join("\n\n");
}

export function formatKeywords(result: Pick<AnalysisResult, "keywords">): string {
  return result.keywords.map((k) => `${k.name} (${k.type})`).join(", ");
}

export function formatCompanies(result: Pick<AnalysisResult, "companies">): string {
  return result.companies
    .map((c) => `${c.name} [${mentionLabel(c.mentionType)}]: ${c.reason}`)
    .join("\n");
}

export function formatTechnologies(result: Pick<AnalysisResult, "technologies">): string {
  return result.technologies
    .map((t) => `${t.name} / ${t.category} [${mentionLabel(t.mentionType)}]: ${t.reason}`)
    .join("\n");
}

export function formatArticleCounterPerspective(result: Pick<AnalysisResult, "counterPerspective">): string {
  const cp = result.counterPerspective;
  const parts = [cp.summary];
  if (cp.arguments.length > 0) {
    parts.push(`주요 논거\n${cp.arguments.map((a) => `- ${a}`).join("\n")}`);
  }
  if (cp.assumptions.length > 0) {
    parts.push(`전제 조건\n${cp.assumptions.map((a) => `- ${a}`).join("\n")}`);
  }
  return parts.join("\n\n");
}

export function formatPersonalImpact(result: Pick<AnalysisResult, "personalImpact">): string {
  const pi = result.personalImpact;
  if (!pi) return "";
  const parts = [pi.summary];
  if (pi.opportunities.length > 0) {
    parts.push(`기회 요인\n${pi.opportunities.map((o) => `- ${o}`).join("\n")}`);
  }
  if (pi.risks.length > 0) {
    parts.push(`유의할 점\n${pi.risks.map((r) => `- ${r}`).join("\n")}`);
  }
  return parts.join("\n\n");
}

export function formatMyOpinion(opinion: string): string {
  return opinion.trim();
}

export function formatExpandQuestions(questions: string[]): string {
  return questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
}

export function formatOpinionCounter(counter: OpinionCounterResult): string {
  const parts = [
    counter.opinionSummary,
    `주장이 성립하기 위한 전제\n${counter.premises.map((p) => `- ${p}`).join("\n")}`,
    `반대 측이 문제 삼을 수 있는 부분\n${counter.challengePoints.map((p) => `- ${p}`).join("\n")}`,
    `대안적 해석\n${counter.alternativeInterpretations.map((p) => `- ${p}`).join("\n")}`,
    `추가로 확인해야 할 정보\n${counter.infoToVerify.map((p) => `- ${p}`).join("\n")}`,
  ];
  return parts.join("\n\n");
}

// ---------------------------------------------------------------------------
// 전체 결과 복사 (일반 텍스트) — 아직 생성되지 않은 영역은 통째로 제외한다.
// ---------------------------------------------------------------------------

function buildAvailableSections(
  snapshot: ExportSnapshot,
): { label: string; content: string }[] {
  const { result, opinion, expandQuestions, counterResult } = snapshot;
  const sections: { label: string; content: string }[] = [
    { label: "기사 제목", content: result.title },
    { label: "기사 요약", content: result.summary },
    { label: "핵심 5줄 요약", content: formatFiveLineSummary(result) },
  ];

  if (result.importance.length > 0) {
    sections.push({ label: "왜 중요한가", content: formatImportance(result) });
  }
  if (result.personalImpact) {
    sections.push({ label: "나에게 미치는 영향", content: formatPersonalImpact(result) });
  }
  if (result.keywords.length > 0) {
    sections.push({ label: "핵심 키워드", content: formatKeywords(result) });
  }
  if (result.companies.length > 0) {
    sections.push({ label: "관련 기업", content: formatCompanies(result) });
  }
  if (result.technologies.length > 0) {
    sections.push({ label: "관련 기술", content: formatTechnologies(result) });
  }

  sections.push({ label: "기사에 대한 반대 관점", content: formatArticleCounterPerspective(result) });

  const trimmedOpinion = opinion.trim();
  if (trimmedOpinion) {
    sections.push({ label: "내 의견", content: trimmedOpinion });
  }
  if (expandQuestions && expandQuestions.length > 0) {
    sections.push({ label: "더 생각해볼 질문", content: formatExpandQuestions(expandQuestions) });
  }
  if (counterResult) {
    sections.push({ label: "내 의견에 대한 반론", content: formatOpinionCounter(counterResult) });
  }

  return sections;
}

export function formatFullPlainText(snapshot: ExportSnapshot): string {
  return buildAvailableSections(snapshot)
    .map((s) => `[${s.label}]\n${s.content}`)
    .join("\n\n");
}

// ---------------------------------------------------------------------------
// 전체 결과 복사 (Markdown)
// ---------------------------------------------------------------------------

export function formatFullMarkdown(snapshot: ExportSnapshot): string {
  const { result, opinion, expandQuestions, counterResult } = snapshot;
  const blocks: string[] = [];

  blocks.push(`# ${result.title}`);
  blocks.push(`## 기사 요약\n\n${result.summary}`);
  blocks.push(
    `## 핵심 5줄 요약\n\n${result.fiveLineSummary.map((line, i) => `${i + 1}. ${line}`).join("\n")}`,
  );

  if (result.importance.length > 0) {
    blocks.push(
      `## 왜 중요한가\n\n${result.importance
        .map((item) => `* **${item.title}**: ${item.description}`)
        .join("\n")}`,
    );
  }

  if (result.personalImpact) {
    const pi = result.personalImpact;
    const parts = [pi.summary];
    if (pi.opportunities.length > 0) {
      parts.push(`**기회 요인**\n${pi.opportunities.map((o) => `* ${o}`).join("\n")}`);
    }
    if (pi.risks.length > 0) {
      parts.push(`**유의할 점**\n${pi.risks.map((r) => `* ${r}`).join("\n")}`);
    }
    blocks.push(`## 나에게 미치는 영향\n\n${parts.join("\n\n")}`);
  }

  if (result.keywords.length > 0) {
    blocks.push(
      `## 핵심 키워드\n\n${result.keywords.map((k) => `* ${k.name} (${k.type})`).join("\n")}`,
    );
  }

  if (result.companies.length > 0) {
    blocks.push(
      `## 관련 기업\n\n${result.companies
        .map((c) => `* ${c.name} (${mentionLabel(c.mentionType)}): ${c.reason}`)
        .join("\n")}`,
    );
  }

  if (result.technologies.length > 0) {
    blocks.push(
      `## 관련 기술\n\n${result.technologies
        .map((t) => `* ${t.name} / ${t.category} (${mentionLabel(t.mentionType)}): ${t.reason}`)
        .join("\n")}`,
    );
  }

  {
    const cp = result.counterPerspective;
    const parts = [cp.summary];
    if (cp.arguments.length > 0) {
      parts.push(`**주요 논거**\n${cp.arguments.map((a) => `* ${a}`).join("\n")}`);
    }
    if (cp.assumptions.length > 0) {
      parts.push(`**전제 조건**\n${cp.assumptions.map((a) => `* ${a}`).join("\n")}`);
    }
    blocks.push(`## 기사에 대한 반대 관점\n\n${parts.join("\n\n")}`);
  }

  const trimmedOpinion = opinion.trim();
  if (trimmedOpinion) {
    blocks.push(`## 내 의견\n\n${trimmedOpinion}`);
  }

  if (expandQuestions && expandQuestions.length > 0) {
    blocks.push(
      `## 더 생각해볼 질문\n\n${expandQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")}`,
    );
  }

  if (counterResult) {
    const parts = [
      counterResult.opinionSummary,
      `**주장이 성립하기 위한 전제**\n${counterResult.premises.map((p) => `* ${p}`).join("\n")}`,
      `**반대 측이 문제 삼을 수 있는 부분**\n${counterResult.challengePoints.map((p) => `* ${p}`).join("\n")}`,
      `**대안적 해석**\n${counterResult.alternativeInterpretations.map((p) => `* ${p}`).join("\n")}`,
      `**추가로 확인해야 할 정보**\n${counterResult.infoToVerify.map((p) => `* ${p}`).join("\n")}`,
    ];
    blocks.push(`## 내 의견에 대한 반론\n\n${parts.join("\n\n")}`);
  }

  return blocks.join("\n\n");
}
