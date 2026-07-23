import { NextResponse } from "next/server";
import { z } from "zod";
import { MIN_ARTICLE_LENGTH } from "@/lib/constants";
import { analyzeArticleStep2 } from "@/lib/openai/analyze";
import { mapAIErrorToResponse } from "@/lib/openai/error-response";
import { analysisStep1Schema } from "@/lib/openai/schema";

export const runtime = "nodejs";
// Vercel Hobby 플랜에서 설정 가능한 최대값. 기본값(10초)으로는 느린 모델 응답을
// 다 기다리기 전에 Vercel이 함수를 강제 종료해버린다.
export const maxDuration = 60;

const requestSchema = z.object({
  title: z.string().max(300).optional(),
  content: z.string(),
  step1: analysisStep1Schema,
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "요청 형식이 올바르지 않습니다." } },
      { status: 400 },
    );
  }

  const parsedRequest = requestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "요청 형식이 올바르지 않습니다." } },
      { status: 400 },
    );
  }

  const content = parsedRequest.data.content.trim();
  if (content.length < MIN_ARTICLE_LENGTH) {
    return NextResponse.json(
      {
        error: {
          code: "invalid_request",
          message: `기사 본문을 최소 ${MIN_ARTICLE_LENGTH}자 이상 입력해주세요.`,
        },
      },
      { status: 400 },
    );
  }

  try {
    const result = await analyzeArticleStep2({
      title: parsedRequest.data.title,
      content,
      step1: parsedRequest.data.step1,
    });
    return NextResponse.json({ data: result });
  } catch (err) {
    console.error("[analyze-article/step2] failed", err);
    const { status, body: errorBody } = mapAIErrorToResponse(err);
    return NextResponse.json(errorBody, { status });
  }
}
