import { NextResponse } from "next/server";
import { createArticleRequestSchema } from "@/lib/supabase/article-schema";
import { rowToSavedArticle, rowToSavedArticleSummary } from "@/lib/supabase/convert";
import { mapSupabaseErrorToResponse } from "@/lib/supabase/error-response";
import { createArticleRow, listArticleRows } from "@/lib/supabase/articles-repo";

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

  const parsedRequest = createArticleRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "요청 형식이 올바르지 않습니다." } },
      { status: 400 },
    );
  }

  try {
    const row = await createArticleRow(parsedRequest.data);
    return NextResponse.json({ data: rowToSavedArticle(row) }, { status: 201 });
  } catch (err) {
    console.error("[articles] create failed", err);
    const { status, body: errorBody } = mapSupabaseErrorToResponse(err);
    return NextResponse.json(errorBody, { status });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title") ?? undefined;
  const keyword = searchParams.get("keyword") ?? undefined;

  try {
    const rows = await listArticleRows({ title, keyword });
    return NextResponse.json({ data: rows.map(rowToSavedArticleSummary) });
  } catch (err) {
    console.error("[articles] list failed", err);
    const { status, body: errorBody } = mapSupabaseErrorToResponse(err);
    return NextResponse.json(errorBody, { status });
  }
}
