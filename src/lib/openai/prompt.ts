// 분석을 두 단계로 나눠 순차 호출한다 (1단계 응답을 먼저 화면에 보여줘 체감 대기시간을 줄인다).
// 1단계: 본문에서 바로 뽑아낼 수 있는 객관적 정보(제목/요약/5줄요약/키워드).
// 2단계: 해석·추론이 필요한 분석적 정보(왜 중요한가/나에게 미치는 영향/관련 기업·기술/반대 관점).
// 시스템 프롬프트 본문은 프로젝트 루트 prompts/ 폴더의 md 파일에서 관리한다.

import { loadPrompt } from "./load-prompt";

export const ANALYSIS_STEP1_SYSTEM_PROMPT = loadPrompt("analysis-step1");

export function buildAnalysisInput(title: string | undefined, content: string): string {
  const trimmedTitle = title?.trim();
  const titleSection =
    trimmedTitle && trimmedTitle.length > 0
      ? `[사용자가 입력한 제목]\n${trimmedTitle}\n(참고만 하고, 본문 내용과 다르다면 본문에 맞게 title을 다시 작성해도 됩니다.)`
      : "[사용자가 입력한 제목 없음]\n본문 내용을 바탕으로 적절한 기사 제목을 생성하세요.";

  return `${titleSection}\n\n[기사 본문]\n${content.trim()}`;
}

export const ANALYSIS_STEP2_SYSTEM_PROMPT = loadPrompt("analysis-step2");

export function buildAnalysisStep2Input(
  title: string | undefined,
  content: string,
  step1Summary: { title: string; summary: string; fiveLineSummary: string[] },
): string {
  const trimmedTitle = title?.trim();
  const titleSection =
    trimmedTitle && trimmedTitle.length > 0
      ? `[사용자가 입력한 제목]\n${trimmedTitle}`
      : "[사용자가 입력한 제목 없음]";

  return `${titleSection}

[1단계에서 생성된 제목]
${step1Summary.title}

[1단계에서 생성된 요약]
${step1Summary.summary}

[1단계에서 생성된 5줄 요약]
${step1Summary.fiveLineSummary.map((line, i) => `${i + 1}. ${line}`).join("\n")}

[기사 본문]
${content.trim()}`;
}
