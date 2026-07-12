import { NextResponse } from "next/server";
import { extractArticleFromUrl } from "@/lib/url-extract/extract-article";
import { mapUrlExtractErrorToResponse } from "@/lib/url-extract/error-response";
import { extractArticleRequestSchema } from "@/lib/url-extract/schema";

export const runtime = "nodejs";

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

  const parsedRequest = extractArticleRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "요청 형식이 올바르지 않습니다." } },
      { status: 400 },
    );
  }

  try {
    const result = await extractArticleFromUrl(parsedRequest.data.url);
    return NextResponse.json({
      data: {
        title: result.title,
        content: result.content,
        sourceUrl: result.sourceUrl,
        finalUrl: result.finalUrl,
        sourceName: result.sourceName,
        publishedAt: result.publishedAt,
        author: result.author,
        extractionMethod: result.extractionMethod,
      },
    });
  } catch (err) {
    console.error("[extract-article] failed", err);
    const { status, body: errorBody } = mapUrlExtractErrorToResponse(err);
    return NextResponse.json(errorBody, { status });
  }
}
