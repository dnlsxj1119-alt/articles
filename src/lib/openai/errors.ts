// 서버 내부에서만 사용하는 에러 타입. 사용자에게 보여줄 최종 문구는
// app/api/analyze-article/route.ts 에서 이 타입을 기준으로 매핑한다.

export class MissingApiKeyError extends Error {
  constructor() {
    super("OPENAI_API_KEY is not configured");
    this.name = "MissingApiKeyError";
  }
}

export class InvalidInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidInputError";
  }
}

export class AnalysisTimeoutError extends Error {
  constructor() {
    super("OpenAI request timed out");
    this.name = "AnalysisTimeoutError";
  }
}

export class AnalysisRequestError extends Error {
  constructor(message = "OpenAI request failed") {
    super(message);
    this.name = "AnalysisRequestError";
  }
}

export class AnalysisRateLimitError extends Error {
  constructor(message = "OpenAI request was rate limited") {
    super(message);
    this.name = "AnalysisRateLimitError";
  }
}

export class AnalysisValidationError extends Error {
  constructor(message = "OpenAI response failed schema validation") {
    super(message);
    this.name = "AnalysisValidationError";
  }
}
