import type { AnalysisStep1Result, AnalysisStep2Result } from "@/types/analysis";

// 분석은 2단계로 나눠 호출한다: step1(빠른 요약) 먼저 화면에 보여준 뒤 step2(심층 분석)를 이어서 요청한다.
// 서버 쪽 함수 실행시간 상한(Vercel Hobby 60초)에 맞춰 클라이언트도 넉넉히 65초에서 끊는다.
const REQUEST_TIMEOUT_MS = 65_000;

export interface AnalyzeApiError {
  code: string;
  message: string;
}

export type AnalyzeApiResult<T> = { data: T; error?: undefined } | { data?: undefined; error: AnalyzeApiError };

async function postJson<T>(url: string, body: unknown): Promise<AnalyzeApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json) {
      const error: AnalyzeApiError = json?.error ?? {
        code: "unknown",
        message: "분석 요청이 실패했습니다. 잠시 후 다시 시도해주세요.",
      };
      return { error };
    }

    return { data: json.data as T };
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      return { error: { code: "timeout", message: "요청 시간이 초과되었습니다. 잠시 후 다시 시도해주세요." } };
    }
    return { error: { code: "network_error", message: "네트워크 연결을 확인해주세요." } };
  }
}

export function analyzeArticleStep1(input: {
  title?: string;
  content: string;
}): Promise<AnalyzeApiResult<AnalysisStep1Result>> {
  return postJson("/api/analyze-article/step1", input);
}

export function analyzeArticleStep2(input: {
  title?: string;
  content: string;
  step1: AnalysisStep1Result;
}): Promise<AnalyzeApiResult<AnalysisStep2Result>> {
  return postJson("/api/analyze-article/step2", input);
}
