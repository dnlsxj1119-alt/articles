import { getSupabaseServerClient } from "./server-client";
import {
  articleRowSchema,
  type ArticleRow,
  type CreateArticleRequest,
  type UpdateArticleRequest,
} from "./article-schema";
import {
  ArticleNotFoundError,
  DuplicateArticleError,
  SupabaseRequestError,
  SupabaseValidationError,
} from "./errors";
import { hashArticleContent } from "./hash";

const TABLE = "articles";

function parseRow(raw: unknown): ArticleRow {
  const parsed = articleRowSchema.safeParse(raw);
  if (!parsed.success) {
    throw new SupabaseValidationError(`Row validation failed: ${parsed.error.message}`);
  }
  return parsed.data;
}

export async function createArticleRow(input: CreateArticleRequest): Promise<ArticleRow> {
  const client = getSupabaseServerClient();
  const contentHash = hashArticleContent(input.originalContent);

  // 저장 전 선제 확인 (일반적인 중복 저장 케이스를 빠르게 안내).
  const { data: existing, error: selectError } = await client
    .from(TABLE)
    .select("id")
    .eq("content_hash", contentHash)
    .maybeSingle();

  if (selectError) {
    throw new SupabaseRequestError(`Select failed: ${selectError.message}`);
  }
  if (existing) {
    throw new DuplicateArticleError(existing.id as string);
  }

  const { data, error } = await client
    .from(TABLE)
    .insert({
      title: input.analysis.title,
      original_content: input.originalContent,
      summary: input.analysis.summary,
      five_line_summary: input.analysis.fiveLineSummary,
      importance: input.analysis.importance,
      keywords: input.analysis.keywords,
      companies: input.analysis.companies,
      technologies: input.analysis.technologies,
      article_counter_perspective: input.analysis.counterPerspective,
      personal_impact: input.analysis.personalImpact,
      user_opinion: input.opinion ?? null,
      expansion_questions: input.expandQuestions ?? null,
      opinion_counter_result: input.counterResult ?? null,
      source_url: input.sourceUrl ?? null,
      final_url: input.finalUrl ?? null,
      source_name: input.sourceName ?? null,
      published_at: input.publishedAt ?? null,
      author: input.author ?? null,
      input_type: input.inputType,
      extraction_method: input.extractionMethod ?? null,
      content_hash: contentHash,
    })
    .select()
    .single();

  if (error) {
    // 동시 요청 등으로 선제 확인 이후 레이스가 발생한 경우 unique 제약(23505)이 최종 방어선이 된다.
    if (error.code === "23505") {
      const { data: race } = await client
        .from(TABLE)
        .select("id")
        .eq("content_hash", contentHash)
        .maybeSingle();
      if (race) throw new DuplicateArticleError(race.id as string);
    }
    throw new SupabaseRequestError(`Insert failed: ${error.message}`);
  }

  return parseRow(data);
}

export async function listArticleRows(query: {
  title?: string;
  keyword?: string;
}): Promise<ArticleRow[]> {
  const client = getSupabaseServerClient();
  const { data, error } = await client.from(TABLE).select().order("created_at", { ascending: false });

  if (error) {
    throw new SupabaseRequestError(`List failed: ${error.message}`);
  }

  let rows = (data ?? []).map(parseRow);

  const titleQuery = query.title?.trim().toLowerCase();
  if (titleQuery) {
    rows = rows.filter((row) => row.title.toLowerCase().includes(titleQuery));
  }

  const keywordQuery = query.keyword?.trim().toLowerCase();
  if (keywordQuery) {
    rows = rows.filter((row) =>
      row.keywords.some((k) => k.name.toLowerCase().includes(keywordQuery)),
    );
  }

  return rows;
}

export async function getArticleRowById(id: string): Promise<ArticleRow> {
  const client = getSupabaseServerClient();
  const { data, error } = await client.from(TABLE).select().eq("id", id).maybeSingle();

  if (error) {
    throw new SupabaseRequestError(`Get failed: ${error.message}`);
  }
  if (!data) {
    throw new ArticleNotFoundError(id);
  }

  return parseRow(data);
}

export async function updateArticleRow(id: string, input: UpdateArticleRequest): Promise<ArticleRow> {
  const client = getSupabaseServerClient();

  const patch: Record<string, unknown> = {};
  if (input.analysis) {
    patch.title = input.analysis.title;
    patch.summary = input.analysis.summary;
    patch.five_line_summary = input.analysis.fiveLineSummary;
    patch.importance = input.analysis.importance;
    patch.keywords = input.analysis.keywords;
    patch.companies = input.analysis.companies;
    patch.technologies = input.analysis.technologies;
    patch.article_counter_perspective = input.analysis.counterPerspective;
    patch.personal_impact = input.analysis.personalImpact;
  }
  if (input.originalContent !== undefined) {
    patch.original_content = input.originalContent;
    patch.content_hash = hashArticleContent(input.originalContent);
  }
  if (input.opinion !== undefined) patch.user_opinion = input.opinion;
  if (input.expandQuestions !== undefined) patch.expansion_questions = input.expandQuestions;
  if (input.counterResult !== undefined) patch.opinion_counter_result = input.counterResult;
  if (input.inputType !== undefined) patch.input_type = input.inputType;
  if (input.sourceUrl !== undefined) patch.source_url = input.sourceUrl;
  if (input.finalUrl !== undefined) patch.final_url = input.finalUrl;
  if (input.sourceName !== undefined) patch.source_name = input.sourceName;
  if (input.publishedAt !== undefined) patch.published_at = input.publishedAt;
  if (input.author !== undefined) patch.author = input.author;
  if (input.extractionMethod !== undefined) patch.extraction_method = input.extractionMethod;

  const { data, error } = await client.from(TABLE).update(patch).eq("id", id).select().maybeSingle();

  if (error) {
    if (error.code === "23505" && typeof patch.content_hash === "string") {
      const { data: conflict } = await client
        .from(TABLE)
        .select("id")
        .eq("content_hash", patch.content_hash)
        .neq("id", id)
        .maybeSingle();
      throw new DuplicateArticleError((conflict?.id as string | undefined) ?? id);
    }
    throw new SupabaseRequestError(`Update failed: ${error.message}`);
  }
  if (!data) {
    throw new ArticleNotFoundError(id);
  }

  return parseRow(data);
}

export async function deleteArticleRow(id: string): Promise<void> {
  const client = getSupabaseServerClient();
  const { data, error } = await client.from(TABLE).delete().eq("id", id).select("id").maybeSingle();

  if (error) {
    throw new SupabaseRequestError(`Delete failed: ${error.message}`);
  }
  if (!data) {
    throw new ArticleNotFoundError(id);
  }
}
