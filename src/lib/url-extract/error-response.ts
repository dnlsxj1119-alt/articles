import {
  BlockedUrlError,
  ExtractionFailedError,
  FetchFailedError,
  InvalidUrlError,
  UnsupportedContentTypeError,
} from "./errors";

export interface UrlExtractApiErrorBody {
  error: { code: string; message: string };
}

export function mapUrlExtractErrorToResponse(
  err: unknown,
): { status: number; body: UrlExtractApiErrorBody } {
  if (err instanceof InvalidUrlError) {
    return {
      status: 400,
      body: { error: { code: "invalid_url", message: "올바른 URL을 입력해주세요." } },
    };
  }

  if (err instanceof BlockedUrlError) {
    return {
      status: 400,
      body: {
        error: { code: "blocked_url", message: "내부/사설 네트워크를 가리키는 URL은 사용할 수 없습니다." },
      },
    };
  }

  if (err instanceof UnsupportedContentTypeError) {
    return {
      status: 415,
      body: { error: { code: "unsupported_content_type", message: "HTML 기사 페이지가 아닙니다." } },
    };
  }

  if (err instanceof FetchFailedError) {
    return {
      status: 502,
      body: {
        error: {
          code: "fetch_failed",
          message: "URL에서 페이지를 가져오지 못했습니다. 주소를 확인하거나 잠시 후 다시 시도해주세요.",
        },
      },
    };
  }

  if (err instanceof ExtractionFailedError) {
    return {
      status: 422,
      body: {
        error: {
          code: "extraction_failed",
          message: "본문을 자동으로 추출하지 못했습니다. 직접 입력 탭에서 본문을 붙여넣어 주세요.",
        },
      },
    };
  }

  return {
    status: 500,
    body: { error: { code: "unknown", message: "알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도해주세요." } },
  };
}
