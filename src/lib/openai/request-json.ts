import OpenAI, { APIConnectionError, APIConnectionTimeoutError, APIError } from "openai";
import type { z } from "zod";
import { getOpenAIClient, OPENAI_FALLBACK_MODELS, OPENAI_MODEL, REQUEST_TIMEOUT_MS } from "./client";
import {
  AnalysisRateLimitError,
  AnalysisRequestError,
  AnalysisTimeoutError,
  AnalysisValidationError,
} from "./errors";
import { extractJsonPayload } from "./json";

// 모든 AI 액션(기사 분석, 사용자 의견 다듬기/확장/반론)이 공유하는
// "JSON 모드로 요청 → 실패 시 JSON 모드 없이 1회 재시도 → zod 검증" 로직.
const MAX_ATTEMPTS = 2;

// 무료 모델(OpenRouter :free 등)은 429(요청 한도 초과)를 자주 던진다.
// 짧게 backoff 하며 몇 번 더 시도한다.
const RATE_LIMIT_MAX_RETRIES = 2;
const RATE_LIMIT_BACKOFF_MS = 2_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function requestOnce<T>(
  client: OpenAI,
  systemPrompt: string,
  userInput: string,
  schema: z.ZodType<T>,
  useJsonMode: boolean,
): Promise<T> {
  const completion = await client.chat.completions.create(
    {
      model: OPENAI_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userInput },
      ],
      temperature: 0.4,
      ...(useJsonMode ? { response_format: { type: "json_object" as const } } : {}),
      // OpenRouter의 models 파라미터(자동 폴백). OpenAI SDK 타입에는 없어서 캐스팅해 넘긴다.
      ...((OPENAI_FALLBACK_MODELS.length > 0
        ? { models: [OPENAI_MODEL, ...OPENAI_FALLBACK_MODELS] }
        : {}) as object),
    },
    { timeout: REQUEST_TIMEOUT_MS },
  );

  const raw = completion.choices[0]?.message?.content;
  if (!raw) {
    throw new AnalysisValidationError("Empty response content");
  }

  let json: unknown;
  try {
    json = JSON.parse(extractJsonPayload(raw));
  } catch {
    throw new AnalysisValidationError("Failed to parse response as JSON");
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new AnalysisValidationError(`Schema validation failed: ${parsed.error.message}`);
  }

  return parsed.data;
}

export async function requestStructuredJson<T>(
  systemPrompt: string,
  userInput: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const client = getOpenAIClient();

  // json_object 응답 형식을 지원하지 않는 모델(특히 서드파티 무료 모델)이 있을 수 있어,
  // 첫 시도가 API 오류로 실패하면 response_format 없이 프롬프트만으로 한 번 더 시도한다.
  let useJsonMode = true;
  let rateLimitRetries = 0;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await requestOnce(client, systemPrompt, userInput, schema, useJsonMode);
    } catch (err) {
      if (err instanceof APIConnectionTimeoutError) {
        throw new AnalysisTimeoutError();
      }

      if (err instanceof APIConnectionError) {
        throw new AnalysisRequestError("Network connection failed");
      }

      if (err instanceof APIError) {
        if (err.status === 429) {
          if (rateLimitRetries < RATE_LIMIT_MAX_RETRIES) {
            rateLimitRetries++;
            await sleep(RATE_LIMIT_BACKOFF_MS * rateLimitRetries);
            attempt--; // 429 재시도는 MAX_ATTEMPTS 카운트에 넣지 않는다
            continue;
          }
          throw new AnalysisRateLimitError(`API error (429): ${err.message}`);
        }
        if (useJsonMode && attempt < MAX_ATTEMPTS) {
          useJsonMode = false;
          continue;
        }
        throw new AnalysisRequestError(`API error (${err.status}): ${err.message}`);
      }

      if (err instanceof AnalysisValidationError) {
        if (attempt >= MAX_ATTEMPTS) throw err;
        continue; // 스키마 불일치 시 한 번 더 시도
      }

      throw err;
    }
  }

  throw new AnalysisValidationError();
}
