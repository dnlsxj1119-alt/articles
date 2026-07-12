import type {
  CreateArticlePayload,
  SavedArticle,
  SavedArticleSummary,
  UpdateArticlePayload,
} from "@/types/saved-article";

export interface ApiError {
  code: string;
  message: string;
  existingId?: string;
}

export type ApiResult<T> = { data: T; error?: undefined } | { data?: undefined; error: ApiError };

async function parseResponse<T>(res: Response): Promise<ApiResult<T>> {
  const json = await res.json().catch(() => null);

  if (!res.ok || !json) {
    const error: ApiError = json?.error ?? {
      code: "unknown",
      message: "요청이 실패했습니다. 잠시 후 다시 시도해주세요.",
    };
    return { error };
  }

  return { data: json.data as T };
}

function networkErrorResult<T>(): ApiResult<T> {
  return { error: { code: "network_error", message: "네트워크 연결을 확인해주세요." } };
}

export async function createArticle(payload: CreateArticlePayload): Promise<ApiResult<SavedArticle>> {
  try {
    const res = await fetch("/api/articles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await parseResponse<SavedArticle>(res);
  } catch {
    return networkErrorResult();
  }
}

export async function listArticles(query?: {
  title?: string;
  keyword?: string;
}): Promise<ApiResult<SavedArticleSummary[]>> {
  try {
    const params = new URLSearchParams();
    if (query?.title) params.set("title", query.title);
    if (query?.keyword) params.set("keyword", query.keyword);
    const qs = params.toString();

    const res = await fetch(`/api/articles${qs ? `?${qs}` : ""}`);
    return await parseResponse<SavedArticleSummary[]>(res);
  } catch {
    return networkErrorResult();
  }
}

export async function getArticle(id: string): Promise<ApiResult<SavedArticle>> {
  try {
    const res = await fetch(`/api/articles/${id}`);
    return await parseResponse<SavedArticle>(res);
  } catch {
    return networkErrorResult();
  }
}

export async function updateArticle(
  id: string,
  payload: UpdateArticlePayload,
): Promise<ApiResult<SavedArticle>> {
  try {
    const res = await fetch(`/api/articles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await parseResponse<SavedArticle>(res);
  } catch {
    return networkErrorResult();
  }
}

export async function deleteArticle(id: string): Promise<ApiResult<{ id: string }>> {
  try {
    const res = await fetch(`/api/articles/${id}`, { method: "DELETE" });
    return await parseResponse<{ id: string }>(res);
  } catch {
    return networkErrorResult();
  }
}
