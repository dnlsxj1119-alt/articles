import { NextResponse } from "next/server";
import { z } from "zod";
import { MIN_OPINION_LENGTH } from "@/lib/constants";
import { mapAIErrorToResponse } from "./error-response";
import type { OpinionActionInput } from "./opinion";

const requestSchema = z.object({
  articleContent: z.string(),
  opinion: z.string(),
});

// /api/opinion/refine, expand, counter 세 라우트가 공유하는 요청 검증 + 에러 처리.
export async function handleOpinionRequest<T>(
  request: Request,
  action: (input: OpinionActionInput) => Promise<T>,
  logLabel: string,
): Promise<NextResponse> {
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

  const articleContent = parsedRequest.data.articleContent.trim();
  const opinion = parsedRequest.data.opinion.trim();

  if (!articleContent) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "기사 본문이 없습니다. 먼저 기사를 분석해주세요." } },
      { status: 400 },
    );
  }

  if (opinion.length < MIN_OPINION_LENGTH) {
    return NextResponse.json(
      {
        error: {
          code: "invalid_request",
          message: `의견을 최소 ${MIN_OPINION_LENGTH}자 이상 입력해주세요.`,
        },
      },
      { status: 400 },
    );
  }

  try {
    const result = await action({ articleContent, opinion });
    return NextResponse.json({ data: result });
  } catch (err) {
    console.error(`[${logLabel}] failed`, err);
    const { status, body: errorBody } = mapAIErrorToResponse(err);
    return NextResponse.json(errorBody, { status });
  }
}
