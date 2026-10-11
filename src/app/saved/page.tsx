"use client";

import SavedArticlesList from "@/components/saved-articles/SavedArticlesList";

export default function SavedArticlesPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">저장된 기사</h1>
        <p className="mt-1 text-sm text-slate-500">
          저장한 기사 분석 결과를 검색하고 불러오거나 삭제할 수 있습니다.
        </p>
      </header>

      <main>
        <SavedArticlesList />
      </main>
    </div>
  );
}
