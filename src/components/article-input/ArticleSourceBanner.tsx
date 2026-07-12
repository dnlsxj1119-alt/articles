import type { ArticleSourceMetadata, ExtractionMethod } from "@/types/url-extract";

interface ArticleSourceBannerProps {
  metadata: ArticleSourceMetadata;
}

const EXTRACTION_METHOD_LABEL: Record<ExtractionMethod, string> = {
  jsonld: "JSON-LD",
  readability: "Readability",
};

function formatPublishedAt(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString("ko-KR");
}

export default function ArticleSourceBanner({ metadata }: ArticleSourceBannerProps) {
  const linkUrl = metadata.finalUrl ?? metadata.sourceUrl;

  const fields: { label: string; value: string }[] = [];
  if (metadata.sourceName) fields.push({ label: "출처", value: metadata.sourceName });
  if (metadata.publishedAt) fields.push({ label: "발행일", value: formatPublishedAt(metadata.publishedAt) });
  if (metadata.author) fields.push({ label: "작성자", value: metadata.author });
  if (metadata.extractionMethod) {
    fields.push({ label: "추출 방식", value: EXTRACTION_METHOD_LABEL[metadata.extractionMethod] });
  }

  if (fields.length === 0 && !linkUrl) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
      {fields.map((field) => (
        <span key={field.label}>
          <span className="font-medium text-slate-600">{field.label}</span> {field.value}
        </span>
      ))}
      {linkUrl && (
        <a
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900"
        >
          원문 보기
        </a>
      )}
    </div>
  );
}
