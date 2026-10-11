"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteArticle, listArticles } from "@/lib/api/articles";
import type { SavedArticleSummary } from "@/types/saved-article";

const SEARCH_DEBOUNCE_MS = 300;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR");
}

export default function SavedArticlesList() {
  const [titleQuery, setTitleQuery] = useState("");
  const [keywordQuery, setKeywordQuery] = useState("");

  const [articles, setArticles] = useState<SavedArticleSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const timeoutId = setTimeout(() => {
      listArticles({ title: titleQuery || undefined, keyword: keywordQuery || undefined }).then((res) => {
        if (cancelled) return;
        setIsLoading(false);
        if (res.error) {
          setError(res.error.message);
        } else {
          setError(null);
          setArticles(res.data);
        }
      });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [titleQuery, keywordQuery]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    setConfirmingId(null);
    setDeleteError(null);

    const res = await deleteArticle(id);

    setDeletingId(null);

    if (res.error) {
      setDeleteError(res.error.message);
      return;
    }

    setArticles((prev) => prev.filter((a) => a.id !== id));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={titleQuery}
          onChange={(e) => setTitleQuery(e.target.value)}
          placeholder="제목 검색"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
        />
        <input
          type="text"
          value={keywordQuery}
          onChange={(e) => setKeywordQuery(e.target.value)}
          placeholder="키워드 검색"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
        />
      </div>

      {deleteError && (
        <p className="text-sm text-red-600" role="alert">
          {deleteError}
        </p>
      )}

      {isLoading && <p className="text-sm text-slate-400">불러오는 중...</p>}

      {!isLoading && error && <p className="text-sm text-red-600">{error}</p>}

      {!isLoading && !error && articles.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">
          저장된 기사가 없습니다.
        </div>
      )}

      {!isLoading && !error && articles.length > 0 && (
        <ul className="flex flex-col gap-3">
          {articles.map((article) => (
            <li
              key={article.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-base font-semibold text-slate-900">{article.title}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <time>{formatDate(article.createdAt)}</time>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        article.hasOpinion
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {article.hasOpinion ? "내 의견 작성됨" : "내 의견 없음"}
                    </span>
                  </div>
                  {article.keywords.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {article.keywords.slice(0, 6).map((kw, i) => (
                        <span
                          key={i}
                          className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/?load=${article.id}`}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-400 hover:bg-slate-50"
                  >
                    상세 보기
                  </Link>
                  {confirmingId === article.id ? (
                    <span className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(article.id)}
                        disabled={deletingId === article.id}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === article.id ? "삭제 중..." : "삭제 확인"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                      >
                        취소
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setConfirmingId(article.id);
                      }}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                    >
                      삭제
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
