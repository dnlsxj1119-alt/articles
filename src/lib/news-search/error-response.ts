import { NewsSearchParseError, NewsSearchRequestError, NewsSearchTimeoutError } from "./errors";

export interface NewsSearchApiErrorBody {
  error: { code: string; message: string };
}

export function mapNewsSearchErrorToResponse(
  err: unknown,
): { status: number; body: NewsSearchApiErrorBody } {
  if (err instanceof NewsSearchTimeoutError) {
    return {
      status: 504,
      body: { error: { code: "timeout", message: "뉴스 검색 요청 시간이 초과되었습니다. 잠시 후 다시 시도해주세요." } },
    };
  }

  if (err instanceof NewsSearchParseError) {
    return {
      status: 502,
      body: { error: { code: "parse_failed", message: "뉴스 검색 결과를 처리하지 못했습니다." } },
    };
  }

  if (err instanceof NewsSearchRequestError) {
    return {
      status: 502,
      body: { error: { code: "request_failed", message: "뉴스 검색에 실패했습니다. 잠시 후 다시 시도해주세요." } },
    };
  }

  return {
    status: 500,
    body: { error: { code: "unknown", message: "알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도해주세요." } },
  };
}
