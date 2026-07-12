import type { ExtractArticleErrorResponse, ExtractArticleResponse } from "@/types/url-extract";

export type ExtractArticleResult =
  | { data: ExtractArticleResponse; error?: undefined }
  | { data?: undefined; error: { code: string; message: string } };

// /api/extract-article를 호출하는 공용 클라이언트 함수.
// URL 직접 입력 탭과 뉴스 검색 탭이 이 함수를 그대로 재사용한다 (추출 로직은 하나만 존재).
export async function extractArticle(url: string): Promise<ExtractArticleResult> {
  try {
    const res = await fetch("/api/extract-article", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json) {
      const error = (json as ExtractArticleErrorResponse | null)?.error ?? {
        code: "unknown",
        message: "본문 추출에 실패했습니다. 잠시 후 다시 시도해주세요.",
      };
      return { error };
    }

    return { data: json.data as ExtractArticleResponse };
  } catch {
    return { error: { code: "network_error", message: "네트워크 연결을 확인해주세요." } };
  }
}
