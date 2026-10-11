import {
  AnalysisRateLimitError,
  AnalysisRequestError,
  AnalysisTimeoutError,
  AnalysisValidationError,
  MissingApiKeyError,
} from "./errors";

export interface ApiErrorBody {
  error: { code: string; message: string };
}

// AI 요청 관련 에러를 사용자에게 보여줄 한국어 메시지 + HTTP 상태코드로 매핑한다.
// 모든 API Route(기사 분석, 사용자 의견 다듬기/확장/반론)가 이 매핑을 공유한다.
export function mapAIErrorToResponse(err: unknown): { status: number; body: ApiErrorBody } {
  if (err instanceof MissingApiKeyError) {
    return {
      status: 500,
      body: {
        error: {
          code: "missing_api_key",
          message: "서버에 OpenAI API 키가 설정되지 않았습니다. .env.local의 OPENAI_API_KEY를 확인해주세요.",
        },
      },
    };
  }

  if (err instanceof AnalysisTimeoutError) {
    return {
      status: 504,
      body: {
        error: { code: "timeout", message: "AI 요청 시간이 초과되었습니다. 잠시 후 다시 시도해주세요." },
      },
    };
  }

  if (err instanceof AnalysisRateLimitError) {
    return {
      status: 429,
      body: {
        error: {
          code: "rate_limited",
          message: "무료 AI 모델의 요청 한도에 도달했습니다. 30초쯤 뒤에 다시 시도해주세요.",
        },
      },
    };
  }

  if (err instanceof AnalysisValidationError) {
    return {
      status: 502,
      body: {
        error: { code: "validation_failed", message: "AI 응답 형식을 처리하지 못했습니다. 다시 시도해주세요." },
      },
    };
  }

  if (err instanceof AnalysisRequestError) {
    return {
      status: 502,
      body: {
        error: { code: "request_failed", message: "AI 요청에 실패했습니다. 잠시 후 다시 시도해주세요." },
      },
    };
  }

  return {
    status: 500,
    body: { error: { code: "unknown", message: "알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도해주세요." } },
  };
}
