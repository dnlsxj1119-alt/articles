import OpenAI from "openai";
import { MissingApiKeyError } from "./errors";

// 모델 이름은 이 파일에서만 관리한다. OPENAI_MODEL 환경변수로 손쉽게 교체할 수 있다.
export const OPENAI_MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";

// OpenRouter 전용: 기본 모델이 실패(429 혼잡, 404 무료 중단 등)하면 OpenRouter가 이 목록의
// 모델로 차례로 자동 전환한다. 쉼표로 구분해 지정하며, 비어 있으면 기본 모델만 쓴다.
// 무료(:free) 모델은 제공 상태가 수시로 바뀌어서 하나만 고정해두면 금방 실패한다.
export const OPENAI_FALLBACK_MODELS = (process.env.OPENAI_FALLBACK_MODELS ?? "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

// OpenAI가 아닌 OpenAI 호환 엔드포인트(OpenRouter 등)를 쓸 때 지정한다.
// 비어 있으면 OpenAI 공식 엔드포인트(api.openai.com)를 사용한다.
export const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL?.trim() || undefined;

// 로컬 개발 환경에는 Vercel 함수 실행시간 상한이 적용되지 않으므로 여유 있게 잡는다.
// (Vercel Hobby 플랜에 배포할 경우 60초 상한에 맞춰 다시 줄여야 한다.)
export const REQUEST_TIMEOUT_MS = 55_000;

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
