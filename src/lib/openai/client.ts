import OpenAI from "openai";
import { MissingApiKeyError } from "./errors";

// 모델 이름은 이 파일에서만 관리한다. OPENAI_MODEL 환경변수로 손쉽게 교체할 수 있다.
export const OPENAI_MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";

// OpenAI가 아닌 OpenAI 호환 엔드포인트(OpenRouter 등)를 쓸 때 지정한다.
// 비어 있으면 OpenAI 공식 엔드포인트(api.openai.com)를 사용한다.
export const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL?.trim() || undefined;

export const REQUEST_TIMEOUT_MS = 90_000;

let cachedClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new MissingApiKeyError();
  }

  if (!cachedClient) {
    cachedClient = new OpenAI({
      apiKey,
      baseURL: OPENAI_BASE_URL,
      timeout: REQUEST_TIMEOUT_MS,
    });
  }

  return cachedClient;
}
