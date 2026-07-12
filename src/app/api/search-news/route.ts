import { NextResponse } from "next/server";
import { mapNewsSearchErrorToResponse } from "@/lib/news-search/error-response";
import { searchNews } from "@/lib/news-search/search-news";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? undefined;

  try {
    const result = await searchNews(q);
    return NextResponse.json({ data: result });
  } catch (err) {
    console.error("[search-news] failed", err);
    const { status, body } = mapNewsSearchErrorToResponse(err);
    return NextResponse.json(body, { status });
  }
}
