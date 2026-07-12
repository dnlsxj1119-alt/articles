// Supabase 저장/조회 관련 에러 타입. OpenAI 쪽 에러(src/lib/openai/errors.ts)와는
// 완전히 분리해서 다룬다 (서로 다른 실패 원인이므로 섞어서 처리하지 않는다).

export class MissingSupabaseConfigError extends Error {
  constructor() {
    super("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY is not configured");
    this.name = "MissingSupabaseConfigError";
  }
}

export class DuplicateArticleError extends Error {
  existingId: string;
  constructor(existingId: string) {
    super(`Article with the same content already exists: ${existingId}`);
    this.name = "DuplicateArticleError";
    this.existingId = existingId;
  }
}

export class ArticleNotFoundError extends Error {
  constructor(id: string) {
    super(`Article not found: ${id}`);
    this.name = "ArticleNotFoundError";
  }
}

export class SupabaseValidationError extends Error {
  constructor(message = "Invalid request body") {
    super(message);
    this.name = "SupabaseValidationError";
  }
}

export class SupabaseRequestError extends Error {
  constructor(message = "Supabase request failed") {
    super(message);
    this.name = "SupabaseRequestError";
  }
}
