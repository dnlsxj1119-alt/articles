import {
  ArticleNotFoundError,
  DuplicateArticleError,
  MissingSupabaseConfigError,
  SupabaseRequestError,
  SupabaseValidationError,
} from "./errors";

export interface SupabaseApiErrorBody {
  error: {
    code: string;
    message: string;
    existingId?: string;
  };
}

// Supabase 저장/조회 관련 에러 전용 매핑. OpenAI 쪽 mapAIErrorToResponse와는 별도로 관리한다.
export function mapSupabaseErrorToResponse(
  err: unknown,
): { status: number; body: SupabaseApiErrorBody } {
  if (err instanceof MissingSupabaseConfigError) {
    return {
      status: 500,
      body: {
        error: {
          code: "missing_supabase_config",
          message:
            "서버에 Supabase 설정이 되어 있지 않습니다. .env.local의 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY를 확인해주세요.",
        },
      },
    };
  }

  if (err instanceof DuplicateArticleError) {
    return {
      status: 409,
      body: {
        error: {
          code: "duplicate_article",
          message: "이미 저장된 기사입니다.",
          existingId: err.existingId,
        },
      },
    };
  }

  if (err instanceof ArticleNotFoundError) {
    return {
      status: 404,
      body: { error: { code: "not_found", message: "해당 기사를 찾을 수 없습니다." } },
    };
  }

  if (err instanceof SupabaseValidationError) {
    return {
      status: 400,
      body: { error: { code: "invalid_request", message: "요청 형식이 올바르지 않습니다." } },
    };
  }

  if (err instanceof SupabaseRequestError) {
    return {
      status: 502,
      body: {
        error: { code: "request_failed", message: "저장소 요청에 실패했습니다. 잠시 후 다시 시도해주세요." },
      },
    };
  }

  return {
    status: 500,
    body: { error: { code: "unknown", message: "알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도해주세요." } },
  };
}
