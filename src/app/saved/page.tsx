"use client";

import Link from "next/link";
import SavedArticlesList from "@/components/saved-articles/SavedArticlesList";

export default function SavedArticlesPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">저장된 기사</h1>
          <p className="mt-1 text-sm text-slate-500">
            저장한 기사 분석 결과를 검색하고 불러오거나 삭제할 수 있습니다.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
        >
          새 기사 분석하기
        </Link>
      </header>

      <main>
        <SavedArticlesList />
      </main>
    </div>
  );
}
