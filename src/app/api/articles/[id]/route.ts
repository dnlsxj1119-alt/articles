import { NextResponse } from "next/server";
import { updateArticleRequestSchema } from "@/lib/supabase/article-schema";
import { rowToSavedArticle } from "@/lib/supabase/convert";
import { mapSupabaseErrorToResponse } from "@/lib/supabase/error-response";
import {
  deleteArticleRow,
  getArticleRowById,
  updateArticleRow,
} from "@/lib/supabase/articles-repo";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;

  try {
    const row = await getArticleRowById(id);
    return NextResponse.json({ data: rowToSavedArticle(row) });
  } catch (err) {
    console.error("[articles/:id] get failed", err);
    const { status, body: errorBody } = mapSupabaseErrorToResponse(err);
    return NextResponse.json(errorBody, { status });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "요청 형식이 올바르지 않습니다." } },
      { status: 400 },
    );
  }

  const parsedRequest = updateArticleRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "요청 형식이 올바르지 않습니다." } },
      { status: 400 },
    );
  }

  try {
    const row = await updateArticleRow(id, parsedRequest.data);
    return NextResponse.json({ data: rowToSavedArticle(row) });
  } catch (err) {
    console.error("[articles/:id] update failed", err);
    const { status, body: errorBody } = mapSupabaseErrorToResponse(err);
    return NextResponse.json(errorBody, { status });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;

  try {
    await deleteArticleRow(id);
    return NextResponse.json({ data: { id } });
  } catch (err) {
    console.error("[articles/:id] delete failed", err);
    const { status, body: errorBody } = mapSupabaseErrorToResponse(err);
    return NextResponse.json(errorBody, { status });
  }
}
