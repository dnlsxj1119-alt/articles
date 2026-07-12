// URL 기사 추출 관련 에러 타입. OpenAI/Supabase 쪽 에러와는 분리해서 다룬다.

export class InvalidUrlError extends Error {
  constructor(message = "Invalid URL") {
    super(message);
    this.name = "InvalidUrlError";
  }
}

export class BlockedUrlError extends Error {
  constructor(message = "URL points to a private/internal address") {
    super(message);
    this.name = "BlockedUrlError";
  }
}

export class FetchFailedError extends Error {
  constructor(message = "Failed to fetch URL") {
    super(message);
    this.name = "FetchFailedError";
  }
}

export class UnsupportedContentTypeError extends Error {
  constructor(message = "Response is not HTML") {
    super(message);
    this.name = "UnsupportedContentTypeError";
  }
}

export class ExtractionFailedError extends Error {
  constructor(message = "Failed to extract article content") {
    super(message);
    this.name = "ExtractionFailedError";
  }
}
